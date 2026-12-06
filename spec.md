# SPEC — DevBoard (Kanban minimalista para projetos de código)

## 1. Visão & Objetivo
Quadro Kanban pessoal, ultrarrápido e focado exclusivamente no fluxo de desenvolvimento de software (inspirado no OpenBoard, sem a burocracia do Jira). Permite visualizar o progresso real de cada repositório/projeto com atalhos de teclado e métricas claras de entrega.

Uso: **single-user, local** (sem autenticação). Roda em `localhost` contra um PostgreSQL local.

## 2. Anti-Escopo (NÃO implementar na v1)
- Multi-usuário, login, permissões, comentários longos, anexos, sprints, story points, notificações.
- Colunas customizáveis (as 4 são fixas).
- Electron. É Web App com atalhos de teclado e Optimistic UI.

## 3. Colunas (fixas, em todo projeto)
1. **`backlog`** — ideias, refatorações futuras, dívida técnica mapeada.
2. **`todo`** — escopo fechado da fatia atual, pronto para codar.
3. **`doing`** — em execução agora. Alerta visual quando `count(doing) > project.wipLimit` (default 2).
4. **`done`** — concluído, testado e commitado.

## 4. Funcionalidades

### 4.1. Projetos (Boards)
- Sidebar minimalista, recolhível com `[`, listando os projetos (ex: `fortaleza-bus-index`, `study-hub`, `tcc-gtfs`).
- Cada projeto mostra: barra de progresso `done / total (%)` (calculada, nunca armazenada), `repoUrl` opcional + `defaultBranch` (default `main`), contador por status (`backlog`, `todo`, `doing`, `done`).
- Criar, renomear, editar `repoUrl`/`defaultBranch`/`wipLimit` e excluir projeto (com confirmação).

### 4.2. Cards
- **`title`**: curto e acionável (ex: *"Implementar ingestão GTFS ETUFOR"*).
- **`type`**: `feature` | `bug` | `refactor` | `chore` | `docs` (tag visual discreta).
- **`priority`**: `low` | `medium` | `high`.
- **`branchName`** (opcional): botão de 1 clique (na face do card e no drawer) que copia `git checkout -b <branchName>`. Validar com regex de ref Git segura (`^[A-Za-z0-9._/-]+$`, sem `..`, sem começar com `-`) para o comando copiado nunca ser perigoso.
- **`checklist`**: sub-tasks `{ id, text, done }`; a face do card mostra `2/3`.
- **`notes`**: Markdown renderizado (sem HTML cru — sanitizar).
- **`completedAt`**: preenchido ao entrar em `done`, **limpo (`null`) ao sair de `done`**.

### 4.3. Interação (keyboard-first + drag & drop)
- Drag & drop entre colunas e reordenação vertical (`@dnd-kit/core` + `@dnd-kit/sortable`) com Optimistic UI (TanStack Query) e rollback em caso de erro.
- Atalhos (**ignorados quando o foco está em input/textarea/contenteditable**):
  - `C` ou `N`: modal rápido de criação (coluna `todo`). `Enter` salva e fecha; `Shift+Enter` salva e abre o próximo.
  - `1`/`2`/`3`/`4` com card selecionado ou sob hover: move para `backlog`/`todo`/`doing`/`done`.
  - `/`: foca o filtro de texto. `Esc`: fecha drawer/modal.
  - `[`: recolhe/expande a sidebar. `?`: ajuda de atalhos.
- Seleção de card por teclado (setas/`J`/`K`) é desejável para que `1–4` funcione sem mouse.

### 4.4. Header do board
- `14 / 20 tasks (70%)` + barra fina.
- Pills de filtro por tipo: `All`, `Feature`, `Bug`, `Refactor`, `Chore`, `Docs`.
- Toggle **"Hide Old Done"**: esconde cards `done` com `completedAt` há mais de 7 dias (não apaga nada). Ligado por padrão.
- O progresso do header considera **todos** os cards, independente de filtros/hide.

## 5. Modelo de Dados (Drizzle ORM + PostgreSQL)

### Enums (`pgEnum`)
- `card_status`: `backlog | todo | doing | done`
- `card_type`: `feature | bug | refactor | chore | docs`
- `card_priority`: `low | medium | high`

### `projects`
| coluna | tipo | regras |
|---|---|---|
| `id` | serial | PK |
| `name` | text | not null |
| `slug` | text | not null, unique (gerado do nome; sufixo `-2`, `-3`… em colisão) |
| `repo_url` | text | nullable, deve ser `http(s)` |
| `default_branch` | text | not null, default `'main'` |
| `wip_limit` | integer | not null, default `2`, `>= 1` |
| `created_at` | timestamp | not null, defaultNow |

### `cards`
| coluna | tipo | regras |
|---|---|---|
| `id` | serial | PK |
| `project_id` | integer | not null, FK → `projects.id` ON DELETE CASCADE |
| `title` | text | not null |
| `status` | card_status | not null, default `'todo'` |
| `type` | card_type | not null, default `'feature'` |
| `priority` | card_priority | not null, default `'medium'` |
| `position` | integer | not null; 0-based, contíguo dentro de `(project_id, status)` |
| `branch_name` | text | nullable |
| `notes` | text | nullable |
| `checklist` | jsonb | `Array<{id: string; text: string; done: boolean}>`, not null, default `[]` |
| `completed_at` | timestamp | nullable |
| `created_at` / `updated_at` | timestamp | not null, defaultNow (`updated_at` atualizado em todo PATCH) |

**Índice:** composto em `cards (project_id, status, position)`.

### Regras de posição
- Novo card entra no final da coluna (`max(position) + 1`).
- Mover/reordenar renumera `position` (0..n-1) das colunas de origem e destino dentro de **uma transação**. Sem posições fracionárias na v1 (boards pequenos).

## 6. API (Express + Zod)
Toda entrada validada com Zod; schemas compartilhados entre client e server (`shared/`). Erros: `{ error: { code, message } }` com status HTTP adequado (400 validação, 404 não encontrado).

- `GET /api/health` — healthcheck (`{ ok, db }`; 503 se o banco não responde).
- `GET /api/projects` — lista projetos com contadores (`total`, `backlog`, `todo`, `doing`, `done`).
- `POST /api/projects` — cria projeto (gera `slug`).
- `PATCH /api/projects/:id` — `name`, `repoUrl`, `defaultBranch`, `wipLimit`.
- `DELETE /api/projects/:id` — remove projeto e cards (cascade).
- `GET /api/projects/:slug/cards?type=&q=&hideOldDone=` — projeto + cards ordenados por `status, position`. `q` busca em título e notas (case-insensitive).
- `POST /api/projects/:slug/cards` — cria card no fim da coluna alvo.
- `PATCH /api/cards/reorder` — recebe o estado final desejado das colunas afetadas; atualiza `status`, `position` e `completedAt` em `db.transaction`. **Declarar esta rota antes de `/api/cards/:id`** para o Express não interpretar `reorder` como id.
- `PATCH /api/cards/:id` — `title`, `type`, `priority`, `branchName`, `notes`, `checklist`. (Mudança de status/posição só via `reorder`.)
- `DELETE /api/cards/:id` — exclui o card e renumera a coluna.

## 7. Stack
- **Frontend:** React, TypeScript (strict), Vite, Tailwind CSS, shadcn/ui (tema escuro minimalista estilo Linear/OpenBoard), `@dnd-kit/core` + `@dnd-kit/sortable`, TanStack Query v5.
- **Backend:** Node.js, Express, TypeScript (strict), Drizzle ORM (`pg`), Zod, drizzle-kit para migrations.
- **Banco:** PostgreSQL (`DATABASE_URL` via `.env`).
- **Testes:** Vitest.

## 8. Estrutura sugerida
Pacote único (um só `package.json`, para `npm test` rodar tudo):
```
client/   # app React (Vite)
server/   # Express, rotas, db (schema Drizzle, migrations)
shared/   # schemas Zod, tipos e regras puras (movimentação, progresso)
```
Regras de negócio (mover card, renumerar posições, `completedAt`, progresso, filtro Hide Old Done) vivem como **funções puras em `shared/`** para serem testadas sem banco.

## 9. Testes (Vitest)
- Unitários (funções puras): mover entre colunas, reordenar na mesma coluna, `completedAt` ao entrar/sair de `done`, renumeração contígua, cálculo de progresso, filtro Hide Old Done, geração de slug.
- Integração (PGlite em memória, aplicando as migrations reais — não precisa de Postgres): `reorder` é atômico (falha no meio → nada muda), cascade ao deletar projeto.

## 10. Marcos sugeridos
1. Scaffold (Vite + Express + Drizzle + Vitest) e schema/migrations.
2. Regras puras + testes.
3. API de projetos e cards.
4. Board estático (colunas, cards, header de progresso).
5. Drag & drop + Optimistic UI.
6. Atalhos de teclado, filtros, Hide Old Done.
7. Polimento (sidebar, WIP alert, copiar branch).

# DevBoard

Kanban pessoal, minimalista e keyboard-first para gerenciar projetos de código. Single-user, roda local contra um PostgreSQL. Sem login, sem sprints, sem frufru.

- **Colunas fixas:** `backlog` → `todo` → `doing` → `done` (alerta de WIP no `doing`).
- **Cards de dev:** tipo, prioridade, branch (copia `git checkout -b …`), checklist com progresso `2/3`, notas em Markdown, `completedAt` automático.
- **Progresso por projeto:** `done / total (%)`, contadores por status, filtro por tipo e texto, "Hide old done" (> 7 dias).
- **Rápido:** drag & drop + atalhos de teclado, Optimistic UI.

> Documentos do projeto: [spec.md](spec.md) (produto), [CLAUDE.md](CLAUDE.md) (regras para desenvolvimento), [REVIEW.md](REVIEW.md) (estado e backlog).

## Stack
React + TypeScript + Vite + Tailwind + shadcn/ui (Radix, lucide, sonner; Inter + JetBrains Mono) · `@dnd-kit` · TanStack Query v5 · Express · Drizzle ORM (`pg`) · Zod · PostgreSQL · Vitest.

## Como rodar

Pré-requisitos: Node 20+ e PostgreSQL local.

```bash
npm install
cp .env.example .env     # ajuste DATABASE_URL (usuário/senha)
createdb devboard        # ou crie o banco pelo pgAdmin
npm run db:migrate
npm run dev              # API :3001 + client :5173
```

Abra http://localhost:5173. Build de produção local: `npm run build && npm start` (a API serve o client em `dist/client`).

## Atalhos

| Tecla | Ação |
|---|---|
| `C` / `N` | Novo card em `To Do` (`Enter` salva e fecha, `Shift+Enter` salva e abre outro) |
| `1` `2` `3` `4` | Move o card selecionado/sob o mouse para Backlog / To Do / Doing / Done |
| `J` `K` `H` `L` ou setas | Navega entre cards |
| `Enter` | Abre o card selecionado |
| `/` | Foca o filtro de texto |
| `[` | Recolhe/expande a sidebar |
| `?` | Mostra a ajuda de atalhos |
| `Esc` | Fecha drawer/modal |

Atalhos são ignorados enquanto você digita em um campo.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | API + client em modo dev |
| `npm test` | Vitest (unitários + integração com PGlite em memória) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` / `npm start` | Build do client / sobe a API (serve o build) |
| `npm run db:generate` | Gera migration a partir de `server/db/schema.ts` |
| `npm run db:migrate` | Aplica migrations em `DATABASE_URL` |

## Estrutura

```
client/   app React (Vite)
server/   Express, rotas, Drizzle (schema + migrations)
shared/   schemas Zod, tipos e regras puras (mover, reordenar, progresso, filtros)
```

As regras de negócio vivem em `shared/rules.ts` como funções puras, testadas sem banco.

## API

Erros: `{ "error": { "code", "message" } }`.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | Healthcheck (API + banco); 503 se o banco cair |
| GET | `/api/projects` | Lista projetos com contadores por status |
| POST | `/api/projects` | Cria projeto (slug único automático) |
| PATCH | `/api/projects/:id` | Edita `name`, `repoUrl`, `defaultBranch`, `wipLimit` |
| DELETE | `/api/projects/:id` | Remove projeto e cards (cascade) |
| GET | `/api/projects/:slug/cards?type=&q=&hideOldDone=` | Projeto + cards ordenados; `counts` ignora filtros |
| POST | `/api/projects/:slug/cards` | Cria card no fim da coluna |
| PATCH | `/api/cards/reorder` | Move/reordena em transação única (`{ columns: [{ status, cardIds }] }`) |
| PATCH | `/api/cards/:id` | Edita título, tipo, prioridade, branch, notas, checklist |
| DELETE | `/api/cards/:id` | Exclui card e renumera a coluna |

## Fluxo de desenvolvimento

Ciclo por task: ler `spec.md`/`REVIEW.md` → escolher **uma** task → implementar ou corrigir → `npm run typecheck && npm test` → atualizar `REVIEW.md` → commit (Conventional Commits, em inglês) → push. Detalhes em [CLAUDE.md](CLAUDE.md).

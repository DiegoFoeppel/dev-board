# CLAUDE.md — DevBoard

Kanban pessoal, minimalista e keyboard-first para gerenciar projetos de código. Single-user, local, sem auth. A fonte da verdade do produto é [spec.md](spec.md): leia antes de implementar qualquer feature e atualize-o se uma decisão mudar.

## Stack

- **Client:** React + TypeScript (strict), Vite, Tailwind, shadcn/ui (tema escuro), `@dnd-kit/core` + `@dnd-kit/sortable`, TanStack Query v5.
- **Server:** Node + Express + TypeScript (strict), Drizzle ORM (`pg`), Zod, drizzle-kit.
- **DB:** PostgreSQL (`DATABASE_URL` no `.env`, `DATABASE_URL_TEST` para testes de integração).
- **Testes:** Vitest.

## Estrutura (pacote único)

```
client/   # app React (Vite)
server/   # Express, rotas, db (schema Drizzle, migrations)
shared/   # schemas Zod, tipos e regras puras (movimentação, progresso)
```

## Comandos

Setup: `cp .env.example .env` (ajuste `DATABASE_URL`), crie o banco (`createdb devboard`), `npm run db:migrate`, `npm run dev` (API :3001, client :5173). Produção local: `npm run build && npm start`. Mudou `server/db/schema.ts` → `npm run db:generate` e commite a migration.

Scripts:

- `npm run dev` — client + server em modo dev
- `npm test` — Vitest (obrigatório antes de todo commit)
- `npm run typecheck` — `tsc --noEmit` em todo o projeto
- `npm run db:generate` / `npm run db:migrate` — drizzle-kit

## Regras de domínio (não quebrar)

- 4 colunas fixas: `backlog`, `todo`, `doing`, `done`. Sem colunas customizáveis.
- `position` é 0-based e contíguo por `(project_id, status)`. Mover/reordenar renumera origem e destino numa única `db.transaction`.
- `completedAt` é preenchido ao entrar em `done` e **zerado ao sair**.
- Progresso (`done / total`) é sempre calculado, nunca armazenado, e ignora filtros/Hide Old Done.
- `PATCH /api/cards/reorder` deve ser declarada **antes** de `PATCH /api/cards/:id`. Status/posição só mudam via `reorder`.
- `branchName` validado (`^[A-Za-z0-9._/-]+$`, sem `..`, sem começar com `-`) porque vira o comando copiado `git checkout -b <branch>`.
- `notes` em Markdown: sanitizar, nunca renderizar HTML cru.
- Atalhos de teclado são ignorados quando o foco está em input/textarea/contenteditable.

## shadcn/ui
- Config em `components.json` (escrito à mão: o `shadcn init` não detecta o Vite porque o config fica em `client/`). Alias `@/` → `client/src`, `@shared/` → `shared`.
- Adicionar componente: `npx shadcn@latest add <nome>` (vai para `client/src/components/ui/`; não editar à toa, customize por `className` ou componentes próprios). Se o CLI importar `cn` de `"cn"`, trocar para `@/lib/utils`.
- Ícones: `lucide-react` com `size={16}`. Toasts: `sonner` via `showToast` (`@/lib/toast`).
- Cores só por tokens (`bg-background`, `bg-column`, `bg-card`, `text-muted-foreground`, `border-border`, `text-success`…) definidos em `client/src/index.css`; evitar hex solto nos componentes.

## Convenções de código

- TypeScript strict; sem `any` (use `unknown` + Zod).
- Validação de toda entrada da API com Zod; schemas ficam em `shared/` e são reutilizados no client.
- Regras de negócio como **funções puras em `shared/`**, testáveis sem banco. Rotas ficam finas.
- Optimistic UI via TanStack Query com rollback em erro.
- UI sem frufru: poucos elementos, dark, atalhos antes de botões. Evite adicionar features do anti-escopo (multi-usuário, sprints, story points, anexos, notificações).
- Erros da API: `{ error: { code, message } }`.

## Testes

- Unitários para regras puras: mover, reordenar, `completedAt`, renumeração, progresso, Hide Old Done, slug.
- Integração (`server/api.test.ts`, PGlite em memória com as migrations reais): atomicidade do `reorder`, cascade ao deletar projeto.
- Corrigir bug = escrever o teste que reproduz primeiro.

## Fluxo de trabalho em loop

Ciclo por task (uma por vez): 1) ler [spec.md](spec.md) e [REVIEW.md](REVIEW.md); 2) escolher a próxima task pendente; 3) implementar ou corrigir (endpoints e UI/UX); 4) `npm run typecheck && npm test`, e conferir UI no navegador quando mexer no client; 5) marcar a task em REVIEW.md (status, data, commit) e ajustar spec.md se algo mudou; 6) commit e push; 7) repetir até o backlog acabar. Nunca repetir task já marcada `[x]`; tarefas novas descobertas entram no REVIEW.md.
Autorização: o usuário pediu commit + push a cada task concluída neste fluxo (branch `main`, remote `origin`).

## Git workflow

- Write commit messages in English, following Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`), with an optional scope such as `fix(lpc): ...`.
- Keep commits small and focused: one logical change per commit, never one big commit. Split unrelated changes (code, tests, docs, config) into separate commits and stage only the files for that change.
- Use a short imperative subject line (about 50 characters or fewer). When the change isn't obvious, add a body that says what changed and why.
- Run `npm test` before every commit. If tests fail, don't commit: show the failing test and where the error is (file and line), then fix it or report it to the user.
- Don't commit `.env`, data dumps (`*.csv`, `*.json` in the repo root), or scratch scripts unless asked.
- Only commit or push when the user asks.

## Design System & Identidade Visual (OBRIGATÓRIO)

### Tipografia e Escala (Proibido fontes microscópicas)

- **Fontes:** `Inter` (sans-serif principal) e `JetBrains Mono` (monospace para branches Git, IDs, datas e contadores).
- **Tamanho base (`html`):** `16px`.
- **Escala mínima rígida:**
  - **PROIBIDO** usar `text-[10px]`, `text-[11px]` ou qualquer classe arbitrária menor que `12px`.
  - **Título da Página / Projeto (`h1`):** `text-2xl font-semibold tracking-tight` (`24px`).
  - **Título de Coluna / Seção (`h2`):** `text-sm font-semibold uppercase tracking-wider text-muted-foreground` (`14px`).
  - **Título do Card (`h3`):** `text-[15px] font-medium leading-snug text-foreground`.
  - **Texto de apoio / Descrição / Inputs:** `text-sm` (`14px`) — nunca `text-xs` em inputs ou textos longos.
  - **Badges / Tags / Branch (`JetBrains Mono`):** `text-xs font-medium` (`12px`).

### Identidade Estética (Estilo OpenBoard / Linear / Vercel Dark)

- **Paleta Dark Mode Refinada (não preto chapado `#000`):**
  - Fundo principal (`background`): `#09090B` (Zinc 950)
  - Fundo das colunas do Kanban: `#111114` com borda sutil `border-zinc-800/80`
  - Fundo dos Cards (`card`): `#18181B` (Zinc 900) com borda `border-zinc-800` e hover `hover:border-zinc-700 hover:bg-zinc-900/90`
  - Cor de destaque primária (ações principais e progresso): Indigo/Violeta técnico (`#6366F1` / `indigo-500`) ou Esmeralda (`#10B981`) para `Done`.
- **Espaçamento e Respiro:**
  - Cards com padding interno generoso (`p-3.5` ou `p-4`), `gap-3` entre cards e colunas com largura fixa confortável (`w-80` / `320px`).
  - Micro-interações: transição suave (`transition-all duration-150`), foco visível com `ring-1 ring-indigo-500`, e ícones `lucide-react` sempre em `size={16}` (`w-4 h-4`).

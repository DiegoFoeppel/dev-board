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

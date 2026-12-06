# REVIEW — estado do projeto e backlog

Arquivo vivo: **atualize a cada task concluída** (status + data + commit). Veja o fluxo em [CLAUDE.md](CLAUDE.md#fluxo-de-trabalho-em-loop).
Legenda: `[x]` feito · `[ ]` pendente · `[~]` em andamento · `[-]` descartado (com motivo).

## Cobertura do spec.md

| Área | Estado |
|---|---|
| Modelo de dados (enums, `projects`, `cards`, índice) | feito |
| API de projetos (GET/POST/PATCH/DELETE) | feito |
| API de cards (GET filtros, POST, PATCH, reorder transacional, DELETE) | feito |
| Board: 4 colunas, DnD, Optimistic UI, WIP alert | feito |
| Atalhos: `C/N`, `1-4`, `/`, `Esc`, `[`, `J/K/H/L`, `Enter` | feito |
| Header: progresso, pills de tipo, Hide Old Done, filtro de texto | feito |
| Drawer: tipo, prioridade, branch, checklist, notes (Markdown) | feito |
| Botão de copiar `git checkout -b` **na face do card** | feito |

## Backlog (uma task por ciclo)

### Docs / infra
- [x] **T1** README alinhado com spec/CLAUDE
- [x] **T2** `.gitattributes` para normalizar EOL (avisos de CRLF no commit)

### API (verificar / corrigir)
- [x] **T3** `GET /api/health` (útil para checar API + banco)
- [x] **T4a** Testes faltantes: `hideOldDone` com card antigo de verdade, POST card em slug inexistente (404), JSON inválido (400), reorder com card de outro projeto (409)
- [x] **T5** `PATCH /api/projects/:id` com `defaultBranch`/`wipLimit` inválidos e id inexistente: cobrir em teste
- [x] **T6** Reorder: rejeitar payload vazio de forma consistente (`columns` só com listas vazias) — hoje retorna 400, cobrir em teste

### UI / UX
- [x] **T4** Botão de copiar `git checkout -b <branch>` direto na face do card (1 clique)
- [x] **T7** Overlay de ajuda de atalhos (`?`)
- [x] **T8** Card recém-criado fica selecionado (feedback imediato + `1–4` funciona logo em seguida)
- [x] **T9** Estado vazio do board com dica de atalhos; seleção visível por teclado (foco)
- [x] **T10** Drawer: mostrar data de criação/conclusão e indicador "salvo"

- [x] **T11** (descoberta no loop) Refetch de projetos quando o slug da URL não está na lista
- [x] **T12** (auditoria) Modo produção verificado: `npm run build` + `npm start` serve client, fallback SPA, assets e `/api/*` corretamente (sem mudanças de código)
- [x] **T13** Design system shadcn: tokens em 3 camadas, Inter/JetBrains Mono, base 16px, escala tipográfica do CLAUDE.md, componentes migrados para shadcn/ui

## Ideias futuras (não priorizadas)
- [ ] Acessibilidade dos modais/drawer (`role=dialog`, foco preso, retorno de foco)
- [ ] Testes de componentes do client (Vitest + Testing Library) para atalhos e DnD
- [ ] Rodar migrations automaticamente em `npm start` (opcional)

## Descartado / fora de escopo
- [-] Tratar corrida de slug (violação de unique) — app single-user, sem concorrência real.

## Histórico
| Data | Task | Commit |
|---|---|---|
| 2026-12-06 | Implementação inicial (shared, server, client) | `e9d1416 e anteriores` |
| 2026-12-06 | T1 README alinhado | `86f23e7` |
| 2026-12-06 | T2 .gitattributes | `4462608` |
| 2026-12-06 | T3 GET /api/health | `3570c09` |
| 2026-12-06 | T4a testes: hideOldDone antigo, 404, JSON inválido, reorder cross-project | `5fb7f64` |
| 2026-12-06 | T5/T6 testes: PATCH projeto inválido, reorder vazio | `c187fcd` |
| 2026-12-06 | T4 botão copiar checkout na face do card | `8defcbd` |
| 2026-12-06 | T8 card criado fica selecionado | `117c953` |
| 2026-12-06 | T7 overlay de ajuda (tecla ?) | `590a02b` |
| 2026-12-06 | T10 drawer: datas e status de salvamento | `909bfa8` |
| 2026-12-06 | T9 dica de board vazio | `f27b637` |
| 2026-12-06 | T11 refetch de projetos com slug desconhecido | `d37fd1e` |
| 2026-12-06 | T12 auditoria do modo produção (sem código) | — |
| 2026-12-06 | T13 design system shadcn | `1c2dd06`, `7501242`, `8e62e05` |

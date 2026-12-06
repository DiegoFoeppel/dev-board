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
| Botão de copiar `git checkout -b` **na face do card** | pendente (T4) |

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
- [ ] **T4** Botão de copiar `git checkout -b <branch>` direto na face do card (1 clique)
- [ ] **T7** Overlay de ajuda de atalhos (`?`)
- [ ] **T8** Card recém-criado fica selecionado (feedback imediato + `1–4` funciona logo em seguida)
- [ ] **T9** Estado vazio do board com dica de atalhos; seleção visível por teclado (foco)
- [ ] **T10** Drawer: mostrar data de criação/conclusão e indicador "salvo"

## Descartado / fora de escopo
- [-] Tratar corrida de slug (violação de unique) — app single-user, sem concorrência real.

## Histórico
| Data | Task | Commit |
|---|---|---|
| 2026-12-06 | Implementação inicial (shared, server, client) | `e9d1416` e anteriores |
| 2026-12-06 | T2 .gitattributes | `4462608` |
| 2026-12-06 | T3 GET /api/health | `3570c09` |
| 2026-12-06 | T4a testes: hideOldDone antigo, 404, JSON inválido, reorder cross-project | `` |
| 2026-12-06 | T5/T6 testes: PATCH projeto inválido, reorder vazio | `c187fcd` |

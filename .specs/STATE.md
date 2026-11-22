# STATE

## Decisions

### AD-001

- **Decision**: O frontend usará somente Vitest e Vue Test Utils como testes automatizados; testes E2E ou executados em navegador não serão adicionados nem usados como gate.
- **Reason**: Decisão explícita do responsável pelo projeto para manter a suíte leve e concentrada em testes unitários e de componentes.
- **Trade-off**: Geometria real, overflow, contraste calculado e comportamento específico do navegador dependem de UAT manual e não possuem prova automatizada completa.
- **Scope**: Todo o projeto `estoque-veg-app`.
- **Date**: 2026-10-12
- **Status**: active

## Handoff

- **Feature**: política de senha 6–20 / frontend (+ backend commit 1d409b6)
- **Phase / Task**: Complete
- **Completed**: SignUpView, UsersView e OwnPasswordView com regra 6–20 e mensagens/hints "entre 6 e 20 caracteres."; specs cadastro-publico (UICAD-03) atualizadas; limites de teste 5/21 rejeitados; 212/212 + lint + build verdes.
- **In-progress**: none
- **Next step**: servidores locais parados no fechamento; ao subir, UAT visual rápido do hint nas três telas
- **Blockers**: none
- **Runtime**: nenhum servidor ativo no fechamento desta mudança
- **Branch**: none
- **Uncommitted files**: frontend sem repositório Git; alterações locais preservadas

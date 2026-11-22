# Detalhe de estoque na consulta

## Problem Statement

A listagem de `/estoques/consultar` mostra os registros, mas o operador não pode concentrar a leitura em um item: não há ação de detalhe. O endpoint individual por UUID existe (`GET /api/v1/estoques-liquidos/{id}`, BEST-18) e permanece sem uso na interface.

## Goals

- [ ] Abrir os detalhes de um estoque ao clicar no item da listagem, sem sair da tela de consulta.
- [ ] Oferecer a mesma ação por botão acessível por teclado em cada linha e card.
- [ ] Tratar carregamento, falha e nova tentativa dentro do diálogo.

## Out of Scope

| Funcionalidade | Motivo |
| -------------- | ------ |
| Edição ou exclusão do estoque | A solicitação cobre somente leitura. |
| Rota dedicada `/estoques/:id` | O padrão aprovado para sessões é o diálogo na própria tela. |
| Mudanças no backend | O contrato individual já existe e está coberto por teste de serviço. |
| Testes E2E ou executados em navegador | Decisão AD-001 do frontend. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Apresentação | Diálogo (`va-modal`) na própria tela, reusando `EstoqueResult` | Mesmo padrão escolhido pelo responsável para os detalhes de sessão. | Sim |
| Origem dos dados | Sempre `getEstoque(id)` no momento da abertura | Dado fresco e uso do endpoint mantido por compatibilidade. | Sim |
| Rótulo do botão | `Detalhes` na tabela, `Ver detalhes` no card, com `aria-label` `Ver detalhes do estoque de {mestrePreparo}` | Nome acessível único por item sem campo de nome próprio no estoque. | Sim |
| Clique no item | Linha e card inteiros clicáveis como atalho de ponteiro; teclado usa o botão | Mesmo padrão implementado em sessões. | Sim |
| Título do diálogo | `Detalhes do estoque` durante o carregamento e `mestrePreparo` após a resposta | Espelha o título por nome usado no diálogo de sessão. | Sim |

**Open questions:** none.

---

## User Stories

### P1: Ver os detalhes de um estoque pelo item da listagem ⭐ MVP

**User Story:** Como operador autenticado, quero clicar em um estoque da listagem para ver a ficha completa dele sem perder meus filtros e a página atual.

**Why P1:** É a solicitação da feature; hoje o dado só existe na forma tabular sem foco de leitura.

**Acceptance Criteria:**

1. **DETC-01** WHEN o operador clicar em uma linha da tabela THEN o frontend SHALL solicitar `getEstoque` com o UUID da linha e exibir o registro em um diálogo com `role="dialog"` e `aria-modal="true"`.
2. **DETC-02** WHILE a viewport tiver menos de 768 px WHEN o operador clicar em um card THEN o frontend SHALL abrir o mesmo diálogo de detalhes do estoque do card.
3. **DETC-03** The frontend SHALL oferecer, em cada linha e em cada card, um botão que abre o diálogo com `aria-label` `Ver detalhes do estoque de {mestrePreparo}` sem disparar solicitação duplicada.
4. **DETC-04** WHEN o diálogo exibir o registro THEN o frontend SHALL apresentar identificador, recipiente, quantidade de recipientes, volume total, mestre do preparo, local do preparo, observações e data de criação, com `Sem observações` quando nulas.
5. **DETC-05** WHILE a solicitação do detalhe estiver pendente THEN o frontend SHALL exibir `Carregando detalhes…` com `role="status"` dentro do diálogo.

**Independent Test:** Abrir `/estoques/consultar` autenticado, clicar em uma linha e em um card, e conferir a ficha com todos os campos.

### P1: Recuperar de falhas e fechar sem perder a consulta ⭐ MVP

**User Story:** Como operador autenticado, quero retentar uma falha de detalhe e fechar o diálogo mantendo a consulta como estava.

**Why P1:** Estados de erro e fechamento completos são exigência do padrão da tela.

**Acceptance Criteria:**

1. **DETC-06** IF a solicitação do detalhe falhar THEN o frontend SHALL exibir a mensagem de erro em `role="alert"` com a ação `Tentar novamente` que refaz a solicitação do mesmo UUID.
2. **DETC-07** WHEN o operador acionar Fechar no rodapé do diálogo THEN o frontend SHALL encerrar o diálogo preservando filtros, resultados e página corrente.
3. **DETC-08** IF o operador abrir o detalhe de outro estoque enquanto uma solicitação anterior estiver pendente THEN o frontend SHALL considerar somente a resposta mais recente.

**Independent Test:** Provocar falha com retentativa bem-sucedida, abrir dois detalhes em sequência rápida e fechar o diálogo conferindo a listagem intacta.

---

## Edge Cases

- **DETC-09** WHEN o estoque possuir observações nulas THEN o diálogo SHALL exibir `Sem observações`.
- **DETC-10** WHEN o diálogo for fechado durante uma solicitação pendente THEN o frontend SHALL descartar a resposta ao chegarem sem reabrir o diálogo.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| DETC-01 | Ver os detalhes pelo item | Execute | Verified |
| DETC-02 | Ver os detalhes pelo item | Execute | Verified |
| DETC-03 | Ver os detalhes pelo item | Execute | Verified |
| DETC-04 | Ver os detalhes pelo item | Execute | Verified |
| DETC-05 | Ver os detalhes pelo item | Execute | Verified |
| DETC-06 | Recuperar de falhas e fechar | Execute | Verified |
| DETC-07 | Recuperar de falhas e fechar | Execute | Verified |
| DETC-08 | Recuperar de falhas e fechar | Execute | Verified |
| DETC-09 | Edge cases | Execute | Verified |
| DETC-10 | Edge cases | Execute | Verified |

**Coverage:** 10 total, 10 covered by the inline execution plan (scope Medium, no formal tasks.md), 0 unmapped.

---

## Success Criteria

- [ ] Clique em linha, card e botão abre a ficha completa do estoque no diálogo.
- [ ] Carregamento, erro com retentativa, corrida de respostas e fechamento preservam a consulta.
- [ ] A ação é operável por teclado e nomeada por leitor de tela.

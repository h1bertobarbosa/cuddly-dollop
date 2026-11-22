# Gráfico de Estoque no Painel (Frontend) Specification

## Problem Statement

A tela inicial lista ações rápidas, mas não mostra o estado do inventário. O operador não
vê volumes nem a proporção entre preparações e saldos sem abrir consultas paginadas.

## Goals

- [ ] Exibir no painel um gráfico de barras (chart.js) com volumes atuais em litros:
  Preparações, Saldos e Total, com nº de registros como texto auxiliar.
- [ ] Tratar carregamento, erro com nova tentativa e inventário vazio.
- [ ] Não regredir o conteúdo atual do painel (ações rápidas).

## Out of Scope

| Feature | Reason |
| --- | --- |
| Série temporal, pizza, quebra por recipiente | Não solicitado; agregado único. |
| Interatividade de drill-down / clique | Sem requisito. |
| Testes E2E em navegador | Proibido pelo AGENTS.md do frontend; UAT visual é manual. |
| Gráficos em outras telas | Fora desta entrega. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Biblioteca | `chart.js` + `vue-chartjs` | Decisão explícita do responsável (planeja gráficos futuros). | y |
| Métrica principal | Volume em litros (Preparações / Saldos / Total) | Decisão do responsável; contagens como texto auxiliar. | y |
| Fonte de dados | Novo `GET /api/v1/estoques-liquidos/resumo` autenticado | Agregado único por tenant; detalhes na spec backend. | y |
| Estrutura | Componente filho `EstoqueChart.vue` recebendo o resumo; `DashboardView` busca e trata estados | Isola renderização do gráfico (stub em testes) da orquestração de dados. | n |
| Acessibilidade | Canvas com `role="img"` + `aria-label` resumindo os valores e valores também como texto visível | Canvas não é lido por leitores de tela; o texto visível serve de alternativa e de prova em teste. | n |
| Testes de componente | Stub do componente `Bar` do vue-chartjs; asserções sobre labels/dados passados e sobre o texto visível | jsdom não implementa canvas; chart.js não renderiza lá. Padrão recomendado do vue-chartjs. | n |
| Precisão exibida | Litros com até 3 casas, exibindo `1,5 L` no padrão pt-BR (vírgula) | Consistente com o restante do app (`2,5 L`). | n |

**Open questions:** none - todas resolvidas ou registradas acima.

---

## User Stories

### P1: Gráfico de volumes no painel ⭐ MVP

**User Story**: Como operador autenticado, quero ver no painel um gráfico com os volumes
atuais separados em preparações e saldos, para acompanhar o inventário de um olhar.

**Why P1**: É a entrega solicitada; depende do agregado backend.

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN o painel é aberto por usuário autenticado THEN o app SHALL buscar o resumo em `GET /api/v1/estoques-liquidos/resumo` e exibir a seção "Visão de estoque" com o gráfico de barras em litros das categorias Novo, Saldos e Total (rótulo de preparações alterado a pedido do responsável), mantendo as ações rápidas existentes. (URES-01)
2. WHEN o resumo retorna volumes (ex.: preparações 10 L, saldos 5 L, total 15 L) THEN o gráfico SHALL receber exatamente essas três categorias com esses valores e a seção SHALL exibir texto visível com os valores formatados (`10 L`, `5 L`, `15 L` até 3 casas, vírgula pt-BR) e as contagens de registros auxiliares. (URES-02)
3. The container do gráfico SHALL expor `role="img"` com `aria-label` que resume os três valores em texto, verificável no DOM pelos testes de componente. (URES-03)
4. WHILE a busca está em andamento THEN a seção SHALL exibir indicador de carregamento com `role="status"` e SHALL não renderizar barras parciais. (URES-04)
5. IF a busca falha THEN a seção SHALL exibir mensagem de erro com ação de nova tentativa e SHALL não remover as ações rápidas do painel. (URES-05)
6. IF o resumo retorna tudo zerado THEN a seção SHALL exibir o gráfico com barras zeradas e o texto "Nenhum estoque registrado ainda.". (URES-06)
7. WHEN a nova tentativa é acionada THEN o app SHALL repetir a busca e substituir o resultado anterior sem duplicar requisições concorrentes. (URES-07)

**Independent Test**: Montar o dashboard com API mockada (resumo, erro, zero), stub do
`Bar`, e verificar dados passados ao gráfico, textos, estados e presença das ações rápidas.

---

## Edge Cases

- IF o usuário desloga enquanto a busca ocorre THEN a resposta SHALL ser ignorada sem erro de renderização (guarda de unmount/requestId). (URES-07)
- WHEN valores têm fração (ex.: `1.234 L`) THEN a exibição SHALL usar vírgula (`1,234 L`) sem trailing zeros desnecessários. (URES-02)
- IF a resposta contém campos ausentes THEN o app SHALL tratar como erro de exibição em vez de renderizar `undefined`. (URES-05)

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| URES-01 | P1: Gráfico | Implement | Verified |
| URES-02 | P1: Gráfico | Implement | Verified |
| URES-03 | P1: Gráfico | Implement | Verified |
| URES-04 | P1: Gráfico | Implement | Verified |
| URES-05 | P1: Gráfico | Implement | Verified |
| URES-06 | P1: Gráfico | Implement | Verified |
| URES-07 | P1: Gráfico | Implement | Verified |

**Coverage:** 7 total, 7 mapped to tasks, 0 unmapped

---

## Success Criteria

- [ ] Painel exibe gráfico coerente com o inventário do tenant logado (UAT manual).
- [ ] `npm run build`, `npm run lint` e `npx vitest run` passam com as novas dependências.
- [ ] Nenhuma tela existente regride.

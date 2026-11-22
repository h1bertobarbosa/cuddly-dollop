# Busca e listagem de sessões

## Problem Statement

A consulta de sessões em `/sessoes/consultar` exige um UUID que não pode ser descoberto na
própria aplicação. O operador precisa listar as sessões existentes e filtrá-las por data,
equipe e identificação para localizar um registro.

## Goals

- [ ] Listar sessões autenticadas em `GET /api/v1/sessoes` sem exigir um UUID.
- [ ] Filtrar a listagem por data exata, intervalo de datas (inicial/final), nome da sessão,
  tipo de sessão, mestre dirigente e mestre assistente.
- [ ] Entregar resultados paginados e utilizáveis em desktop e celular.
- [ ] Preservar a consulta direta por UUID (`GET /api/v1/sessoes/{id}`) para compatibilidade.

## Out of Scope

| Funcionalidade | Motivo |
| -------------- | ------ |
| Edição, exclusão ou estorno de sessão | A solicitação cobre somente consulta. |
| Abertura do detalhe da sessão a partir da linha da listagem | Não solicitado; o detalhe permanece acessível pelo endpoint por UUID. |
| Ordenação escolhida pelo operador | A primeira versão usa uma ordem fixa e previsível. |
| Filtro por auxiliar, explanação ou leitura de documento | O usuário escolheu nome, tipo, datas, dirigente e mestre assistente. |
| Busca sem acentos equivalentes | Exigiria normalização ou extensão de banco fora do escopo. |
| Testes E2E ou executados em navegador | A decisão AD-001 do frontend limita a automação a Vitest e Vue Test Utils. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Estado inicial | Carregar a primeira página sem filtros | Resolve a impossibilidade atual de descobrir as sessões existentes. | Sim |
| Filtros entregues | `data` exata, `dataInicial`, `dataFinal`, `sessao`, `tipoSessao`, `dirigente`, `mestreAssistente` | Escolha explícita do usuário: data exata + intervalo, nome e tipo além dos mestres. | Sim |
| Correspondência textual | Buscar por trecho sem diferenciar maiúsculas e minúsculas, preservando a distinção de acentos | É tolerante para nomes sem exigir mudança de infraestrutura. | Sim |
| Formato de datas | `yyyy-MM-dd` nos três campos de data, igual ao contrato do `POST /api/v1/sessoes` | Mantém um único formato de data na API de sessões. | Sim |
| Semântica do intervalo | `dataInicial` e `dataFinal` inclusivos; com as duas presentes, `dataInicial` não pode exceder `dataFinal` | Intervalo fechado é o mais previsível para o operador. | Sim |
| Combinação de filtros | Aplicar `E` entre todos os filtros preenchidos, inclusive data exata e intervalo juntos | Produz refinamento previsível e evita resultados excessivamente amplos. | Sim |
| Ordenação | `data` decrescente, `criadoEm` decrescente e `id` decrescente como desempate | Escolha do usuário: sessões mais recentes primeiro; desempates mantêm a paginação determinística. | Sim |
| Paginação | 20 itens por página; backend aceita de 1 a 100 | Mantém a tela legível, limita o custo da consulta e segue o padrão da API. | Sim |
| Contrato do item da listagem | Resumo com id, sessão, data, tipo, dirigente, mestre assistente, filtrada, consumida, saldo, copos e criadoEm; sem `vegetal`, explanação, leitura, auxiliar e `estoqueSaldoId` | Evita ampliar a resposta com até 50 itens de débito e textos longos por sessão; o detalhe completo permanece no endpoint por UUID. | Sim |
| UUID | Exibir nos resultados e manter o endpoint direto, sem usá-lo como campo de busca | Escolha do usuário: a listagem substitui o formulário de UUID na tela; a rastreabilidade permanece. | Sim |
| Apresentação | Tabela no desktop e cards no celular | Mantém densidade no desktop e leitura confortável em telas pequenas. | Sim |
| Acionamento | Busca explícita pelos botões Buscar e Limpar filtros | Evita requisições a cada tecla e oferece comportamento previsível. | Sim |
| Estratégia de testes | xUnit no backend e Vitest com Vue Test Utils no frontend; sem E2E | Segue as regras vigentes dos dois projetos. | Sim |

**Open questions:** none. As decisões de produto foram confirmadas pelo usuário em discussão (ver `context.md`).

---

## User Stories

### P1: Listar sessões sem UUID ⭐ MVP

**User Story:** Como operador autenticado, quero visualizar as sessões existentes para localizar um registro sem conhecer seu UUID.

**Why P1:** A consulta atual não é utilizável quando o identificador não foi anotado fora do sistema.

**Acceptance Criteria:**

1. **BSES-01** WHEN o operador abrir `/sessoes/consultar` THEN o frontend SHALL solicitar a página 1 da coleção com 20 itens e sem filtros.
2. **BSES-02** WHEN o backend receber `GET /api/v1/sessoes` autenticado com parâmetros válidos THEN o backend SHALL retornar `200` com `items`, `page`, `pageSize`, `totalCount` e `totalPages`, e cada item SHALL conter `id`, `sessao`, `data`, `tipoSessao`, `dirigente`, `mestreAssistente`, `quantidadeFiltradaLitros`, `quantidadeConsumidaLitros`, `saldoLitros`, `copos` e `criadoEm`.
3. **BSES-03** The backend SHALL ordenar a coleção por `data` decrescente, depois por `criadoEm` decrescente e por `id` decrescente como desempate.
4. **BSES-04** WHILE a viewport tiver pelo menos 768 px THEN o frontend SHALL exibir os resultados em uma tabela com identificador, data, sessão, tipo, dirigente, mestre assistente, filtrada, consumida, saldo, copos e data de criação.
5. **BSES-05** WHILE a viewport tiver menos de 768 px THEN o frontend SHALL exibir os mesmos dados em cards de uma coluna sem rolagem horizontal da página.
6. **BSES-06** IF a página consultada não contiver itens THEN o frontend SHALL exibir o estado vazio `Nenhuma sessão encontrada` sem tratar a resposta como erro.

**Independent Test:** Criar mais de 20 sessões com datas distintas, abrir a rota autenticada e verificar a primeira página, a ordem, os metadados e as apresentações desktop/mobile.

### P1: Filtrar sessões por data e identificação ⭐ MVP

**User Story:** Como operador autenticado, quero pesquisar por data exata, intervalo de datas, nome, tipo, mestre dirigente e mestre assistente para reduzir a lista usando informações que conheço.

**Why P1:** Esses campos são reconhecíveis pelo operador e existem em toda sessão; foram escolhidos explicitamente.

**Acceptance Criteria:**

1. **BSES-07** WHEN o operador acionar Buscar THEN o frontend SHALL enviar os valores não vazios de `data`, `dataInicial`, `dataFinal`, `sessao`, `tipoSessao`, `dirigente` e `mestreAssistente`, após remover espaços nas extremidades, e retornar à página 1.
2. **BSES-08** WHEN um filtro textual estiver presente THEN o backend SHALL selecionar registros que contenham o trecho informado sem diferenciar maiúsculas e minúsculas.
3. **BSES-09** WHEN dois ou mais filtros estiverem presentes THEN o backend SHALL retornar somente registros que atendam a todos os filtros preenchidos.
4. **BSES-10** WHEN `data` estiver presente THEN o backend SHALL retornar somente sessões cuja data seja exatamente a informada.
5. **BSES-11** WHEN `dataInicial` ou `dataFinal` estiver presente THEN o backend SHALL limitar o resultado a datas maiores ou iguais a `dataInicial` e menores ou iguais a `dataFinal`; IF ambos estiverem presentes e `dataInicial` for posterior a `dataFinal` THEN o backend SHALL retornar `400 application/problem+json` apontando `dataInicial`.
6. **BSES-12** WHEN o operador acionar Limpar filtros THEN o frontend SHALL esvaziar os sete campos e solicitar a página 1 sem filtros.
7. **BSES-13** IF `sessao` ou `tipoSessao` exceder 100 caracteres, `dirigente` ou `mestreAssistente` exceder 200 caracteres, `page` for menor que 1 ou `pageSize` estiver fora de 1 a 100 THEN o backend SHALL retornar `400 application/problem+json` com erro associado ao parâmetro inválido.
8. **BSES-14** IF um filtro textual contiver apenas espaços THEN o backend SHALL tratá-lo como ausente.
9. **BSES-15** IF `data`, `dataInicial` ou `dataFinal` tiver formato diferente de `yyyy-MM-dd` THEN o backend SHALL retornar `400 application/problem+json` com erro associado ao parâmetro correspondente.

**Independent Test:** Cadastrar sessões com datas, nomes, tipos e equipes distintas; pesquisar cada filtro isoladamente e em conjunto; conferir busca parcial, caixa indiferente, intervalos e validações de limite e formato.

### P1: Navegar e recuperar de falhas ⭐ MVP

**User Story:** Como operador autenticado, quero navegar entre páginas e receber feedback claro para continuar trabalhando quando a consulta estiver vazia ou falhar.

**Why P1:** Uma listagem limitada a 20 registros precisa de navegação e estados operacionais completos.

**Acceptance Criteria:**

1. **BSES-16** WHEN existirem páginas adjacentes THEN o frontend SHALL oferecer ações Anterior e Próxima que preservem os filtros aplicados e solicitem a página correspondente.
2. **BSES-17** WHILE a consulta estiver pendente THEN o frontend SHALL desabilitar Buscar, Limpar filtros, Anterior e Próxima e exibir `Consultando sessões…`.
3. **BSES-18** IF a consulta falhar THEN o frontend SHALL remover resultados obsoletos, exibir uma mensagem acionável e manter os filtros para nova tentativa.
4. **BSES-19** IF a requisição não tiver bearer token válido THEN o backend SHALL retornar `401` e o frontend SHALL aplicar o fluxo global de encerramento da sessão.
5. **BSES-20** WHEN a resposta válida indicar a primeira ou a última página THEN o frontend SHALL desabilitar, respectivamente, Anterior ou Próxima.
6. **BSES-21** The endpoint `GET /api/v1/sessoes/{id}` SHALL continuar retornando o contrato individual existente, incluindo o array `vegetal`.

**Independent Test:** Navegar por uma resposta de duas páginas, provocar falha de transporte e 401 e confirmar preservação dos filtros, limpeza de resultados antigos e compatibilidade da rota por UUID.

---

## Edge Cases

- **BSES-22** WHEN `page` ultrapassar `totalPages` THEN o backend SHALL retornar `200` com `items` vazio e os metadados calculados da coleção filtrada.
- **BSES-23** IF ocorrerem duas ações de busca enquanto uma consulta estiver pendente THEN o frontend SHALL enviar somente a primeira requisição.
- **BSES-24** WHEN a coleção estiver vazia THEN o backend SHALL retornar `totalCount` igual a 0 e `totalPages` igual a 0.
- **BSES-25** WHEN `data` e pelo menos um limite do intervalo estiverem presentes THEN o backend SHALL aplicar as duas condições com `E`.
- **BSES-26** IF um filtro textual contiver `%`, `_` ou `\` THEN o backend SHALL tratá-los como caracteres literais na comparação.

---

## Implicit Requirement Dimensions

| Dimensão | Resolução |
| -------- | --------- |
| Validação e limites | Textos respeitam os limites persistidos (100/100/200/200); datas em `yyyy-MM-dd`; intervalo com inicial ≤ final; página mínima 1; tamanho entre 1 e 100. |
| Falhas e falhas parciais | Falha limpa itens obsoletos, preserva filtros e permite nova tentativa. |
| Idempotência e repetição | GET é seguro para repetição; a interface bloqueia ações concorrentes enquanto houver consulta pendente. |
| Autenticação e rate limit | A coleção exige o mesmo bearer JWT dos demais endpoints; rate limit novo é N/A porque a consulta é paginada e não existe política específica no recurso atual. |
| Concorrência e ordenação | Ordem fixa por data, instante e UUID impede resultados não determinísticos entre empates; alterações concorrentes podem deslocar itens entre páginas, comportamento aceito para paginação por deslocamento. |
| Ciclo de vida | N/A porque a feature não cria, altera, expira nem exclui dados. |
| Observabilidade | N/A porque a feature não introduz telemetria; falhas HTTP seguem o Problem Details e o tratamento global existentes. |
| Dependência externa | Falha do banco resulta no tratamento HTTP global; falha de transporte no cliente mostra erro e permite repetição manual. |
| Integridade de transição | Filtros novos e limpeza sempre retornam à página 1; paginação preserva os filtros efetivamente aplicados. |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| BSES-01 | Listar sessões sem UUID | Design | ✅ Verified |
| BSES-02 | Listar sessões sem UUID | Design | ✅ Verified |
| BSES-03 | Listar sessões sem UUID | Design | ✅ Verified |
| BSES-04 | Listar sessões sem UUID | Design | ✅ Verified |
| BSES-05 | Listar sessões sem UUID | Design | ✅ Verified |
| BSES-06 | Listar sessões sem UUID | Design | ✅ Verified |
| BSES-07 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-08 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-09 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-10 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-11 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-12 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-13 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-14 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-15 | Filtrar por data e identificação | Design | ✅ Verified |
| BSES-16 | Navegar e recuperar de falhas | Design | ✅ Verified |
| BSES-17 | Navegar e recuperar de falhas | Design | ✅ Verified |
| BSES-18 | Navegar e recuperar de falhas | Design | ✅ Verified |
| BSES-19 | Navegar e recuperar de falhas | Design | ✅ Verified |
| BSES-20 | Navegar e recuperar de falhas | Design | ✅ Verified |
| BSES-21 | Navegar e recuperar de falhas | Design | ✅ Verified |
| BSES-22 | Edge cases | Design | ✅ Verified |
| BSES-23 | Edge cases | Design | ✅ Verified |
| BSES-24 | Edge cases | Design | ✅ Verified |
| BSES-25 | Edge cases | Design | ✅ Verified |
| BSES-26 | Edge cases | Design | ✅ Verified |

**Coverage:** 26 total, 26 mapped to tasks, 0 unmapped.

---

## Success Criteria

- [ ] O operador encontra sessões sem informar UUID.
- [ ] Data exata, intervalo, nome, tipo, dirigente e mestre assistente funcionam isoladamente e combinados com semântica `E`.
- [ ] Todas as respostas da coleção são paginadas e limitadas a no máximo 100 itens.
- [ ] O fluxo possui estados de carregamento, vazio, erro e paginação acessíveis.
- [ ] O endpoint individual por UUID permanece compatível.

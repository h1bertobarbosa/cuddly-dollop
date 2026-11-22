# Busca e listagem de estoques

## Problem Statement

A consulta de estoque exige um UUID que não pode ser descoberto na própria aplicação.
O operador precisa listar os registros existentes e filtrá-los por informações conhecidas do preparo.

## Goals

- [x] Listar estoques líquidos autenticados sem exigir um UUID.
- [x] Filtrar a listagem por mestre do preparo, local do preparo e observações.
- [x] Entregar resultados paginados e utilizáveis em desktop e celular.
- [x] Preservar a consulta direta por UUID para compatibilidade.

## Out of Scope

| Funcionalidade | Motivo |
| -------------- | ------ |
| Edição ou exclusão de estoque | A solicitação cobre somente consulta. |
| Ordenação escolhida pelo operador | A primeira versão usa uma ordem fixa e previsível. |
| Busca sem acentos equivalentes | Exigiria normalização ou extensão de banco fora do escopo. |
| Autocomplete em outros formulários | É uma integração separada da tela de consulta. |
| Testes E2E ou executados em navegador | A decisão AD-001 do frontend limita a automação a Vitest e Vue Test Utils. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Estado inicial | Carregar a primeira página sem filtros | Resolve a impossibilidade atual de descobrir os estoques existentes. | Sim |
| Correspondência textual | Buscar por trecho sem diferenciar maiúsculas e minúsculas, preservando a distinção de acentos | É tolerante para nomes e locais sem exigir mudança de infraestrutura. | Sim |
| Combinação de filtros | Aplicar `E` entre todos os filtros preenchidos | Produz refinamento previsível e evita resultados excessivamente amplos. | Sim |
| Ordenação | `criadoEm` decrescente e `id` decrescente como desempate | Mostra primeiro o trabalho recente e mantém a paginação determinística. | Sim |
| Paginação | 20 itens por página; backend aceita de 1 a 100 | Mantém a tela legível e limita o custo da consulta. | Sim |
| UUID | Exibir nos resultados e manter o endpoint direto, sem usá-lo como campo principal de busca | Preserva rastreabilidade e compatibilidade sem transferir a descoberta ao operador. | Sim |
| Apresentação | Tabela no desktop e cards no celular | Mantém densidade no desktop e leitura confortável em telas pequenas. | Sim |
| Acionamento | Busca explícita pelos botões Buscar e Limpar filtros | Evita requisições a cada tecla e oferece comportamento previsível. | Sim |
| Estratégia de testes | xUnit no backend e Vitest com Vue Test Utils no frontend; sem E2E | Segue as regras vigentes dos dois projetos. | Sim |

**Open questions:** none. O usuário confirmou todos os padrões recomendados.

---

## User Stories

### P1: Listar estoques sem UUID ⭐ MVP

**User Story:** Como operador autenticado, quero visualizar os estoques existentes para localizar um registro sem conhecer seu UUID.

**Why P1:** A consulta atual não é utilizável quando o identificador não foi anotado fora do sistema.

**Acceptance Criteria:**

1. **BEST-01** WHEN o operador abrir `/estoques/consultar` THEN o frontend SHALL solicitar a página 1 da coleção com 20 itens e sem filtros textuais.
2. **BEST-02** WHEN o backend receber `GET /api/v1/estoques-liquidos` autenticado com parâmetros válidos THEN o backend SHALL retornar `200` com `items`, `page`, `pageSize`, `totalCount` e `totalPages`.
3. **BEST-03** The backend SHALL ordenar a coleção por `criadoEm` decrescente e por `id` decrescente como desempate.
4. **BEST-04** WHILE a viewport tiver pelo menos 768 px THEN o frontend SHALL exibir os resultados em uma tabela com UUID, mestre, local, observações, volume, recipiente, quantidade e data de criação.
5. **BEST-05** WHILE a viewport tiver menos de 768 px THEN o frontend SHALL exibir os mesmos dados em cards de uma coluna sem rolagem horizontal da página.
6. **BEST-06** IF a página consultada não contiver itens THEN o frontend SHALL exibir o estado vazio `Nenhum estoque encontrado` sem tratar a resposta como erro.

**Independent Test:** Abrir a rota autenticada com uma coleção contendo mais de 20 registros e verificar a primeira página, a ordem, os metadados e as apresentações desktop/mobile.

### P1: Filtrar estoques por dados do preparo ⭐ MVP

**User Story:** Como operador autenticado, quero pesquisar por mestre, local e observações para reduzir a lista usando informações que conheço.

**Why P1:** Esses campos são reconhecíveis pelo operador e já existem em todo estoque líquido.

**Acceptance Criteria:**

1. **BEST-07** WHEN o operador acionar Buscar THEN o frontend SHALL enviar os valores não vazios de `mestrePreparo`, `localPreparo` e `observacoes`, após remover espaços nas extremidades, e retornar à página 1.
2. **BEST-08** WHEN um filtro textual estiver presente THEN o backend SHALL selecionar registros que contenham o trecho informado sem diferenciar maiúsculas e minúsculas.
3. **BEST-09** WHEN dois ou três filtros textuais estiverem presentes THEN o backend SHALL retornar somente registros que atendam a todos os filtros preenchidos.
4. **BEST-10** WHEN o operador acionar Limpar filtros THEN o frontend SHALL esvaziar os três campos e solicitar a página 1 sem filtros textuais.
5. **BEST-11** IF `mestrePreparo` ou `localPreparo` exceder 200 caracteres, `observacoes` exceder 1000 caracteres, `page` for menor que 1 ou `pageSize` estiver fora de 1 a 100 THEN o backend SHALL retornar `400 application/problem+json` com erro associado ao parâmetro inválido.
6. **BEST-12** IF um filtro contiver apenas espaços THEN o backend SHALL tratá-lo como ausente.

**Independent Test:** Cadastrar estoques com combinações distintas de mestre, local e observações; pesquisar cada filtro isoladamente e em conjunto; conferir busca parcial, caixa indiferente e validações de limite.

### P1: Navegar e recuperar de falhas ⭐ MVP

**User Story:** Como operador autenticado, quero navegar entre páginas e receber feedback claro para continuar trabalhando quando a consulta estiver vazia ou falhar.

**Why P1:** Uma listagem limitada a 20 registros precisa de navegação e estados operacionais completos.

**Acceptance Criteria:**

1. **BEST-13** WHEN existirem páginas adjacentes THEN o frontend SHALL oferecer ações Anterior e Próxima que preservem os filtros aplicados e solicitem a página correspondente.
2. **BEST-14** WHILE a consulta estiver pendente THEN o frontend SHALL desabilitar Buscar, Limpar filtros, Anterior e Próxima e exibir `Consultando estoques…`.
3. **BEST-15** IF a consulta falhar THEN o frontend SHALL remover resultados obsoletos, exibir uma mensagem acionável e manter os filtros para nova tentativa.
4. **BEST-16** IF a requisição não tiver bearer token válido THEN o backend SHALL retornar `401` e o frontend SHALL aplicar o fluxo global de encerramento da sessão.
5. **BEST-17** WHEN a resposta válida indicar a primeira ou a última página THEN o frontend SHALL desabilitar, respectivamente, Anterior ou Próxima.
6. **BEST-18** The endpoint `GET /api/v1/estoques-liquidos/{id}` SHALL continuar retornando o contrato individual existente.

**Independent Test:** Navegar por uma resposta de duas páginas, provocar falha de transporte e 401 e confirmar preservação dos filtros, limpeza de resultados antigos e compatibilidade da rota por UUID.

---

## Edge Cases

- **BEST-19** WHEN `page` ultrapassar `totalPages` THEN o backend SHALL retornar `200` com `items` vazio e os metadados calculados da coleção filtrada.
- **BEST-20** IF ocorrerem duas ações de busca enquanto uma consulta estiver pendente THEN o frontend SHALL enviar somente a primeira requisição.
- **BEST-21** WHEN observações forem nulas THEN o frontend SHALL exibir `Sem observações` no resultado.
- **BEST-22** WHEN a coleção estiver vazia THEN o backend SHALL retornar `totalCount` igual a 0 e `totalPages` igual a 0.

---

## Implicit Requirement Dimensions

| Dimensão | Resolução |
| -------- | --------- |
| Validação e limites | Textos respeitam os limites persistidos; página mínima 1; tamanho entre 1 e 100. |
| Falhas e falhas parciais | Falha limpa itens obsoletos, preserva filtros e permite nova tentativa. |
| Idempotência e repetição | GET é seguro para repetição; a interface bloqueia ações concorrentes enquanto houver consulta pendente. |
| Autenticação e rate limit | A coleção exige o mesmo bearer JWT dos demais endpoints; rate limit novo é N/A porque a consulta é paginada e não existe política específica no recurso atual. |
| Concorrência e ordenação | Ordem fixa por instante e UUID impede resultados não determinísticos entre empates; alterações concorrentes podem deslocar itens entre páginas, comportamento aceito para paginação por deslocamento. |
| Ciclo de vida | N/A porque a feature não cria, altera, expira nem exclui dados. |
| Observabilidade | N/A porque a feature não introduz telemetria; falhas HTTP seguem o Problem Details e o tratamento global existentes. |
| Dependência externa | Falha do banco resulta no tratamento HTTP global; falha de transporte no cliente mostra erro e permite repetição manual. |
| Integridade de transição | Filtros novos e limpeza sempre retornam à página 1; paginação preserva os filtros efetivamente aplicados. |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| BEST-01 | Listar estoques sem UUID | Execute | Verified |
| BEST-02 | Listar estoques sem UUID | Execute | Verified |
| BEST-03 | Listar estoques sem UUID | Execute | Verified |
| BEST-04 | Listar estoques sem UUID | Execute | Verified |
| BEST-05 | Listar estoques sem UUID | Execute | Verified |
| BEST-06 | Listar estoques sem UUID | Execute | Verified |
| BEST-07 | Filtrar por dados do preparo | Execute | Verified |
| BEST-08 | Filtrar por dados do preparo | Execute | Verified |
| BEST-09 | Filtrar por dados do preparo | Execute | Verified |
| BEST-10 | Filtrar por dados do preparo | Execute | Verified |
| BEST-11 | Filtrar por dados do preparo | Execute | Verified |
| BEST-12 | Filtrar por dados do preparo | Execute | Verified |
| BEST-13 | Navegar e recuperar de falhas | Execute | Verified |
| BEST-14 | Navegar e recuperar de falhas | Execute | Verified |
| BEST-15 | Navegar e recuperar de falhas | Execute | Verified |
| BEST-16 | Navegar e recuperar de falhas | Execute | Verified |
| BEST-17 | Navegar e recuperar de falhas | Execute | Verified |
| BEST-18 | Navegar e recuperar de falhas | Execute | Verified |
| BEST-19 | Edge cases | Execute | Verified |
| BEST-20 | Edge cases | Execute | Verified |
| BEST-21 | Edge cases | Execute | Verified |
| BEST-22 | Edge cases | Execute | Verified |

**Coverage:** 22 total, 22 mapped to tasks, 22 verified.

---

## Success Criteria

- [x] O operador encontra estoques sem informar UUID.
- [x] Cada filtro funciona isoladamente e os filtros combinados usam semântica `E`.
- [x] Todas as respostas da coleção são paginadas e limitadas a no máximo 100 itens.
- [x] O fluxo possui estados de carregamento, vazio, erro e paginação acessíveis.
- [x] O endpoint individual por UUID permanece compatível.


# Integração do frontend com a API usando Vuestic UI

## Problem Statement

O frontend ainda é o template inicial do Vue e não consome a API de estoque vegetal.
O produto precisa expor todos os contratos atuais do backend em uma interface autenticada,
responsiva e consistente, sem inventar operações que a API não oferece.

## Goals

- [x] Integrar os seis endpoints atuais da API com tipos TypeScript e tratamento uniforme de erros.
- [x] Entregar login, identificação do usuário, cadastro e consulta de estoque e sessão.
- [x] Usar Vuestic UI 1.10.3 conforme a instalação manual oficial.
- [x] Cobrir os fluxos e falhas definidos nesta especificação com testes automatizados.

## Out of Scope

| Funcionalidade | Motivo |
| -------------- | ------ |
| Listagens de estoques ou sessões | A API atual oferece somente consulta por id. |
| Cadastro, recuperação de senha ou gestão de usuários | Não existem endpoints correspondentes. |
| Edição ou exclusão de estoque e sessão | Não existem endpoints correspondentes. |
| Alterações no backend | O contrato existente é a fonte de verdade desta feature. |
| Renovação de token | A API não expõe refresh token. |
| Testes E2E ou executados em navegador | Decisão do projeto: a automação usa somente Vitest e Vue Test Utils; navegador real fica para UAT manual. |

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Estrutura visual | Shell responsivo com barra lateral no desktop, menu compacto no mobile e páginas em cards | Padrão adequado a uma ferramenta operacional com poucos módulos | Sim, padrões recomendados |
| Persistência da autenticação | Salvar token e vencimento em localStorage; remover ao expirar, sair ou receber 401 | Mantém sessão entre recargas sem criar um contrato inexistente de refresh | Sim, padrões recomendados |
| URL da API | Ler `VITE_API_BASE_URL`, com `/api/v1` acrescentado pelo cliente | Permite ambientes distintos sem fixar host no bundle | Sim, padrões recomendados |
| Navegação inicial | Login público; após autenticar, abrir o painel com atalhos para estoque e sessões | Reduz passos e protege todo o restante da aplicação | Sim, padrões recomendados |
| Consulta sem listagens | Cada módulo terá busca direta por UUID e mostrará um único resultado | Reflete exatamente os GETs disponíveis | Sim, padrões recomendados |
| Feedback | Erros de campo ficam junto aos controles; falhas gerais usam alerta/toast; sucesso exibe o recurso e seu id | Mantém feedback acionável e preserva detalhes do Problem Details | Sim, padrões recomendados |
| Cadastro de sessão | Itens de vegetal são linhas dinâmicas com estoqueId e volume; o total usado é calculado pela soma | Evita divergência que o backend rejeitaria | Sim, padrões recomendados |
| Fontes do Vuestic | Carregar Source Sans Pro e Material Icons pelo `index.html` | Segue a instalação oficial indicada pelo usuário | Sim, padrões recomendados |
| Commits atômicos da skill | Não criar repositório Git no frontend; registrar as tarefas sem commits locais | `estoque-veg-app` não pertence ao repositório Git do backend e inicializar outro repositório mudaria a estrutura sem solicitação | Padrão técnico |
| Estratégia de testes | Somente Vitest e Vue Test Utils; sem Playwright, Cypress, Selenium ou gate E2E | Decisão explícita do usuário; geometria e contraste reais ficam em UAT manual | Sim |

**Open questions:** none. O usuário autorizou os padrões recomendados.

## User Stories

### P1: Autenticar e manter a sessão

**User Story:** Como operador, quero entrar com email e senha para acessar os recursos protegidos da API.

**Why P1:** Todos os endpoints de domínio exigem bearer token.

**Acceptance Criteria:**

1. WHEN o operador enviar email e senha válidos THEN o frontend SHALL chamar `POST /api/v1/auth/login`, persistir `accessToken` e seu vencimento e navegar para o painel.
2. IF o login retornar Validation Problem Details, 401, 413 ou 429 THEN o frontend SHALL permanecer no login e exibir a mensagem correspondente sem armazenar token.
3. WHILE existir token não expirado, WHEN a aplicação iniciar THEN o frontend SHALL chamar `GET /api/v1/auth/me` e mostrar o email do usuário autenticado.
4. IF o token estiver expirado ou qualquer requisição protegida retornar 401 THEN o frontend SHALL apagar a sessão e redirecionar para o login.
5. WHEN o operador acionar sair THEN o frontend SHALL apagar a sessão e redirecionar para o login.

**Independent Test:** Simular login 200 e `/me` 200, recarregar a aplicação e conferir email e rota protegida; repetir com 401 e conferir retorno ao login.

### P1: Cadastrar e consultar estoque líquido

**User Story:** Como operador autenticado, quero registrar e consultar estoque líquido para controlar as entradas disponíveis.

**Why P1:** Estoque é a entrada central consumida pelas sessões.

**Acceptance Criteria:**

1. WHEN o operador enviar tipo de recipiente, quantidade, volume, mestre, local e observações válidos THEN o frontend SHALL chamar `POST /api/v1/estoques-liquidos/` e exibir a representação criada e seu id.
2. IF o formulário de estoque violar os limites publicados pela API THEN o frontend SHALL bloquear o envio e indicar cada campo inválido.
3. IF a criação de estoque retornar Problem Details THEN o frontend SHALL preservar os valores preenchidos e exibir os erros recebidos.
4. WHEN o operador pesquisar um UUID de estoque existente THEN o frontend SHALL chamar `GET /api/v1/estoques-liquidos/{id}` e exibir todos os campos retornados.
5. IF a consulta de estoque receber UUID inválido ou resposta 404 THEN o frontend SHALL exibir um erro específico sem manter um resultado anterior na tela.

**Independent Test:** Simular criação 201 e consulta 200 do mesmo estoque, conferindo payloads, resultado e cenários 400/404.

### P1: Cadastrar e consultar sessão

**User Story:** Como operador autenticado, quero registrar e consultar uma sessão para controlar débitos e saldo do vegetal.

**Why P1:** Sessões representam o consumo do estoque registrado.

**Acceptance Criteria:**

1. WHEN o operador preencher dados válidos e ao menos um item vegetal THEN o frontend SHALL calcular `quantidadeUsadaLitros` pela soma dos itens e chamar `POST /api/v1/sessoes/` com o contrato completo.
2. WHEN o operador adicionar ou remover itens vegetais THEN o frontend SHALL manter de 1 a 50 linhas, impedir estoqueId repetido e recalcular o total usado com até 3 casas decimais.
3. IF os campos da sessão violarem os limites publicados pela API ou o saldo exceder o total usado THEN o frontend SHALL bloquear o envio e indicar cada campo inválido.
4. IF a criação retornar 422 por estoque inexistente ou insuficiente THEN o frontend SHALL preservar os valores e exibir o detalhe e o estoqueId rejeitado.
5. WHEN a criação retornar 201 THEN o frontend SHALL exibir quantidades filtrada, consumida e de saldo, itens vegetais e o estoque de saldo quando presente.
6. WHEN o operador pesquisar um UUID de sessão existente THEN o frontend SHALL chamar `GET /api/v1/sessoes/{id}` e exibir todos os campos retornados.
7. IF a consulta de sessão receber UUID inválido ou resposta 404 THEN o frontend SHALL exibir um erro específico sem manter um resultado anterior na tela.

**Independent Test:** Simular sessão 201 com dois itens e saldo, conferir soma e payload; consultar o id; repetir com validação local, 422 e 404.

### P1: Interface responsiva e estados operacionais

**User Story:** Como operador, quero entender o estado de cada operação em qualquer tamanho de tela para usar o sistema sem ambiguidade.

**Why P1:** Os formulários são extensos e precisam continuar utilizáveis em campo.

**Acceptance Criteria:**

1. WHILE uma requisição estiver em andamento THEN o frontend SHALL desabilitar a ação correspondente e mostrar indicador de carregamento.
2. IF uma requisição falhar sem Problem Details válido THEN o frontend SHALL exibir uma mensagem de indisponibilidade e permitir nova tentativa.
3. WHILE a largura da viewport for inferior a 768 px THEN o frontend SHALL apresentar navegação compacta e formulários em uma coluna sem rolagem horizontal da página.
4. The frontend SHALL usar componentes Vuestic UI para navegação, formulários, botões, cards, alertas e indicadores de progresso.
5. The frontend SHALL associar labels aos campos, indicar foco por teclado e manter contraste legível nos estados normal, erro e desabilitado.

**Independent Test:** Renderizar rotas em viewport desktop e mobile, percorrer controles por teclado e simular requisições pendente, concluída e falha.

## Edge Cases

- IF o backend responder 429 no login THEN o frontend SHALL mostrar o tempo de nova tentativa quando o cabeçalho `Retry-After` estiver presente.
- IF o corpo de erro contiver `errors` por campo THEN o frontend SHALL mapear chaves sem diferenciar maiúsculas de minúsculas.
- IF a resposta não contiver JSON válido THEN o frontend SHALL retornar um erro uniforme sem quebrar a renderização.
- IF duas submissões forem disparadas durante uma requisição pendente THEN o frontend SHALL enviar somente a primeira.
- WHEN valores em litros forem exibidos THEN o frontend SHALL preservar até 3 casas decimais e usar formatação `pt-BR`.
- WHEN datas e instantes forem exibidos THEN o frontend SHALL usar localidade `pt-BR`, mostrando `DateOnly` sem conversão de fuso.

## Implicit Requirement Dimensions

| Dimensão | Resolução |
| -------- | --------- |
| Validação e limites | Espelhar limites dos DTOs da API e validar UUID antes da consulta. |
| Falhas e falhas parciais | Preservar formulários em falha, limpar resultados obsoletos e normalizar Problem Details. |
| Idempotência e repetição | Bloquear envio duplicado enquanto a requisição estiver pendente; não repetir POST automaticamente. |
| Auth e rate limit | Bearer JWT em rotas protegidas; logout em 401; respeitar mensagem de 429 no login. |
| Concorrência e ordem | Cada tela controla seu estado pendente; respostas pertencem à ação que as iniciou. |
| Ciclo de vida | Token dura até `expiresIn`, logout ou 401; demais dados ficam apenas no estado da tela. |
| Observabilidade | N/A porque a feature não adiciona telemetria ou serviço de logs; erros permanecem visíveis ao operador sem expor token. |
| Dependência externa | Falhas HTTP, timeout de rede e resposta inválida produzem erro uniforme e permitem nova tentativa manual. |
| Transições de estado | Guardas separam rotas públicas e privadas; loading impede transições duplicadas; sucesso e falha encerram loading. |

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| FEUI-01 | Autenticar e persistir sessão | Execute | Verified |
| FEUI-02 | Restaurar usuário atual e encerrar sessão inválida | Execute | Verified |
| FEUI-03 | Cadastrar estoque líquido | Execute | Verified |
| FEUI-04 | Consultar estoque líquido por id | Execute | Verified |
| FEUI-05 | Cadastrar sessão com itens dinâmicos | Execute | Verified |
| FEUI-06 | Consultar sessão por id | Execute | Verified |
| FEUI-07 | Normalizar Problem Details e falhas de transporte | Execute | Verified |
| FEUI-08 | Proteger rotas e impedir envios duplicados | Execute | Verified |
| FEUI-09 | Entregar shell e componentes responsivos com Vuestic | Execute | Verified |
| FEUI-10 | Formatar volumes e datas em pt-BR | Execute | Verified |
| FEUI-11 | Cobrir acessibilidade básica e navegação por teclado | Execute | Verified |

**Coverage:** 11 total, 11 mapped to tasks, 11 verified.

## Success Criteria

- [x] Todos os seis endpoints atuais da API são acionáveis pela interface.
- [x] Fluxos felizes, validações, 401, 404, 422, 429 e falha de rede possuem testes.
- [x] Build, type-check, lint e testes unitários passam sem avisos introduzidos pela feature.
- [x] A interface não apresenta rolagem horizontal em 375 px de largura.


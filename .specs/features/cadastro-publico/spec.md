# Cadastro Público de Contas (Frontend) Specification

## Problem Statement

O frontend só oferece tela de login. Um visitante sem conta não tem onde criar sua
organização e seu usuário administrador, dependendo de provisionamento manual pelo
backend.

## Goals

- [ ] Oferecer tela pública em `/cadastro` que cria conta (organização + admin) via
  `POST /api/v1/contas`.
- [ ] Após sucesso, levar o usuário à tela de login com e-mail pré-preenchido e mensagem
  de confirmação.
- [ ] Tratar erros de campo, e-mail duplicado (409), cadastro desativado (403) e limite
  de requisições (429) com mensagens em português.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Login automático pós-cadastro | Decisão do responsável: redirecionar ao login. |
| Verificação de e-mail, CAPTCHA, recuperação de senha | Fluxos de produto não solicitados. |
| Testes E2E em navegador | Proibido pelo AGENTS.md do frontend; UAT visual é manual. |
| Seleção de tenant no login | Continua um tenant por usuário (spec multi-tenant). |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Rota | `/cadastro`, name `signup`, `meta.publicOnly` | Página pública; guard existente já redireciona autenticados ao painel. | n |
| Campos do formulário | Nome da organização (1–200 trim), seu nome (1–200 trim), e-mail (≤320), senha (6–20), confirmação de senha | Espelha exatamente as regras do endpoint e da tela de usuários. | n |
| Fluxo de sucesso | `router.replace` para `/login` com `query: { email, accountCreated: '1' }`; LoginView pré-preenche o e-mail e mostra "Conta criada. Entre para continuar." | Decisão do responsável confirmada em conversa; mesmo padrão de `passwordChanged=1`. | y |
| Erros de campo do backend | Mapear `organizationName`, `name`, `email`, `password` do problem details (chaves minúsculas) para mensagens por campo | `ApiError.fieldErrors` já lowercase; segue o padrão do LoginView. | n |
| 409/403/429/rede | 409 → "Não foi possível utilizar este e-mail."; 403 → mensagem do problem details; 429 → incluir tempo do `Retry-After`; falha de rede → mensagem genérica existente | Consistência com LoginView e UsersView. | n |
| Link entre telas | LoginView ganha link "Criar conta" → `/cadastro`; SignUpView ganha "Entrar" → `/login` | Descoberta mútua das telas públicas. | n |
| Acessibilidade | Labels acessíveis, `role="alert"` para erros, `role="status"` para progresso/sucesso, focus no título ao carregar | Exigência do AGENTS.md coberta em testes de componente. | n |

**Open questions:** none - todas resolvidas ou registradas acima.

---

## User Stories

### P1: Tela pública de cadastro ⭐ MVP

**User Story**: Como visitante sem conta, quero preencher meus dados de organização e
acesso em uma tela pública, para criar minha conta sem falar com ninguém.

**Why P1**: É a entrega solicitada; o endpoint de contas só é utilizável com esta tela.

**Acceptance Criteria** (each line is one EARS pattern):

1. WHEN um visitante não autenticado acessa `/cadastro` THEN o app SHALL exibir formulário com campos de nome da organização, nome, e-mail, senha e confirmação de senha, botão de envio e link para `/login`, sem exigir autenticação. (UICAD-01)
2. The tela SHALL renderizar labels acessíveis para todos os campos, erros com `role="alert"` e estado de envio com `role="status"`, verificáveis no DOM pelos testes de componente. (UICAD-02)
3. IF algum campo é inválido no cliente (organização/nome vazio ou > 200 após trim, e-mail inválido ou > 320, senha fora de 6–20, confirmação diferente da senha) THEN o app SHALL exibir a mensagem correspondente por campo e SHALL não chamar a API. (UICAD-03)
4. WHEN a API responde `201` THEN o app SHALL redirecionar para `/login` preservando o e-mail digitado como valor inicial do campo de e-mail e exibir a mensagem "Conta criada. Entre para continuar.". (UICAD-04)
5. IF a API responde `400` THEN o app SHALL exibir as mensagens por campo retornadas no problem details mantendo os dados digitados. (UICAD-05)
6. IF a API responde `409` THEN o app SHALL exibir "Não foi possível utilizar este e-mail." mantendo os demais dados do formulário. (UICAD-06)
7. IF a API responde `403` ou `429` ou a rede falha THEN o app SHALL exibir a mensagem do problem details, ou a mensagem com tempo de espera do `Retry-After`, ou a mensagem genérica de indisponibilidade, respectivamente, sem limpar o formulário. (UICAD-07)
8. WHILE o envio está em andamento THEN o botão de envio SHALL ficar desabilitado e o app SHALL ignorar envios adicionais. (UICAD-08)

**Independent Test**: Montar `SignUpView`, preencher formulário válido com API mockada em
`201`, verificar redirect para `/login` com query; repetir com `409` e verificar mensagem
e persistência dos dados.

---

### P1: Integração com o login

**User Story**: Como usuário recém-cadastrado, quero chegar ao login com meu e-mail pronto
e um convite claro para entrar, para completar o acesso em um passo.

**Why P1**: Sem isto o fluxo pós-cadastro quebra (decisão confirmada do responsável).

**Acceptance Criteria**:

1. WHEN o login é aberto com `query.accountCreated === '1'` THEN o LoginView SHALL exibir "Conta criada. Entre para continuar." com `role="status"` e SHALL pré-preencher o campo de e-mail com `query.email` quando presente e válido como e-mail. (UICAD-09)
2. WHEN o LoginView é renderizado THEN ele SHALL exibir link para `/cadastro`. (UICAD-10)
3. WHEN um usuário autenticado acessa `/cadastro` THEN o roteador SHALL redirecionar ao painel (comportamento `publicOnly` existente). (UICAD-11)

**Independent Test**: Navegar autenticado para `/cadastro` e verificar redirecionamento ao
painel; abrir `/login?accountCreated=1&email=a@b.co` e verificar mensagem e valor do campo.

---

## Edge Cases

- IF o e-mail digitado contém espaços nas bordas THEN o app SHALL enviar o valor com trim. (UICAD-03)
- IF a resposta de erro não contém `errors` por campo THEN o app SHALL exibir o `detail`/`title` como mensagem geral. (UICAD-07)
- IF o usuário já está autenticado e tenta abrir `/cadastro` THEN o app SHALL redirecionar ao painel sem renderizar o formulário. (UICAD-11)
- WHEN o redirecionamento pós-sucesso ocorre THEN a senha e a confirmação SHALL não permanecer em memória, histórico ou URL. (UICAD-04)

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| UICAD-01 | P1: Tela pública | Implement | Verified |
| UICAD-02 | P1: Tela pública | Implement | Verified |
| UICAD-03 | P1: Tela pública | Implement | Verified |
| UICAD-04 | P1: Tela pública | Implement | Verified |
| UICAD-05 | P1: Tela pública | Implement | Verified |
| UICAD-06 | P1: Tela pública | Implement | Verified |
| UICAD-07 | P1: Tela pública | Implement | Verified |
| UICAD-08 | P1: Tela pública | Implement | Verified |
| UICAD-09 | P1: Integração login | Implement | Verified |
| UICAD-10 | P1: Integração login | Implement | Verified |
| UICAD-11 | P1: Integração login | Implement | Verified |

**Coverage:** 11 total, 11 mapped to tasks, 0 unmapped

---

## Success Criteria

- [ ] Visitante cria conta em `/cadastro`, cai no login com e-mail pronto e entra na
  primeira tentativa (UAT manual em navegador).
- [ ] `npm run test` (Vitest), `npm run build`, lint e format passam.
- [ ] Nenhuma tela existente regride (suítes de LoginView, router e views verdes).

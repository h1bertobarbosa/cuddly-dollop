# Integração do frontend com a API usando Vuestic UI: design

**Spec:** `.specs/features/integracao-backend-vuestic/spec.md`
**Status:** Approved by recommended-default authorization

## Architecture Options

| Abordagem | Vantagens | Custos | Decisão |
| --------- | --------- | ------ | ------- |
| Cliente HTTP tipado, store apenas para autenticação e estado local nas páginas | Fronteiras simples, baixo acoplamento, testes diretos e pouco estado global | Alguma coordenação fica nas views | Escolhida |
| Uma store Pinia por domínio | Estado compartilhado e cache central | Complexidade desnecessária para consultas de um único recurso | Rejeitada |
| Cliente gerado pelo OpenAPI | Tipos derivados automaticamente | Exige geração, configuração e adaptação do contrato para uma API pequena | Rejeitada |

A primeira abordagem é a recomendada e foi selecionada pela autorização do usuário
para adotar os padrões recomendados.

## Architecture Overview

O Vue Router separa login, painel e quatro operações de domínio. Uma store Pinia
mantém somente identidade e credencial. Um cliente HTTP central adiciona o bearer token,
normaliza respostas e encerra a sessão em 401. Serviços tipados expõem cada endpoint.
As views controlam seus próprios formulários, loading, erros e resultado atual.

```mermaid
flowchart LR
    U[Operador] --> R[Vue Router]
    R --> L[LoginView]
    R --> A[AppShell]
    A --> D[DashboardView]
    A --> E[Views de estoque]
    A --> S[Views de sessão]
    L --> AS[Auth Store]
    A --> AS
    E --> ES[Estoque Service]
    S --> SS[Sessao Service]
    AS --> HC[HTTP Client]
    ES --> HC
    SS --> HC
    HC --> API[ASP.NET API /api/v1]
```

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| Bootstrap Vue | `src/main.ts` | Manter criação da aplicação e registrar Vuestic, Pinia e Router. |
| Router | `src/router/index.ts` | Substituir a tabela vazia por rotas nomeadas, lazy loading e guarda global. |
| Pinia | `src/stores/counter.ts` | Reutilizar a dependência e o padrão Composition Store; remover o store de exemplo. |
| Vitest + Vue Test Utils | `src/__tests__/App.spec.ts` | Manter stack de testes e migrar o smoke test para o novo shell. |
| Alias `@` | `vite.config.ts` | Usar imports estáveis entre camadas. |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| API ASP.NET Core | `fetch` via URL relativa `/api/v1` por padrão ou host de `VITE_API_BASE_URL`. |
| JWT | Cabeçalho `Authorization: Bearer`; token e expiração em localStorage. |
| Vuestic UI | Plugin global `createVuestic()`, `vuestic-ui/css`, Source Sans Pro e Material Icons. |
| Desenvolvimento local | Proxy do Vite para `/api` configurado por `VITE_API_PROXY_TARGET`; acesso direto somente quando o servidor permitir CORS. |

## Components

### API contracts

- **Purpose:** Declarar DTOs do backend, Problem Details e o erro uniforme do cliente.
- **Location:** `src/services/api/types.ts`
- **Interfaces:** `TokenResult`, `CurrentUser`, `EstoqueLiquido`, `CreateEstoqueLiquidoInput`, `Sessao`, `CreateSessaoInput`, `ProblemDetails`, `ApiError`.
- **Dependencies:** TypeScript.
- **Reuses:** Records de resposta em `estoqueVegetal/Features`.

### HTTP client

- **Purpose:** Montar URLs, serializar JSON, adicionar token, normalizar erros e tratar 401.
- **Location:** `src/services/api/http.ts`
- **Interfaces:** `request<T>(path, init): Promise<T>`, `setUnauthorizedHandler(handler)`.
- **Dependencies:** `fetch`, configuração Vite e token provider injetável.
- **Reuses:** Formato RFC 9457 produzido pelo backend.

### Domain services

- **Purpose:** Representar os seis endpoints com funções tipadas e sem estado.
- **Location:** `src/services/api/index.ts`
- **Interfaces:** `login`, `getCurrentUser`, `createEstoque`, `getEstoque`, `createSessao`, `getSessao`.
- **Dependencies:** HTTP client e contratos.
- **Reuses:** Rotas e DTOs da API.

### Auth store

- **Purpose:** Autenticar, restaurar e encerrar a sessão do operador.
- **Location:** `src/stores/auth.ts`
- **Interfaces:** `login(credentials)`, `restore()`, `logout()`, `isAuthenticated`, `user`, `loading`.
- **Dependencies:** Pinia, domain services e localStorage.
- **Reuses:** Instância Pinia já registrada.

### Validation and formatting utilities

- **Purpose:** Centralizar UUID, limites dos formulários e apresentação pt-BR.
- **Location:** `src/utils/forms.ts`
- **Interfaces:** `isUuid`, `validateEstoque`, `validateSessao`, `formatLiters`, `formatDate`, `formatDateTime`.
- **Dependencies:** APIs nativas `Intl`.
- **Reuses:** Limites publicados pelos endpoints.

### App shell

- **Purpose:** Renderizar identidade visual, navegação responsiva, usuário atual e logout.
- **Location:** `src/layouts/AppShell.vue`
- **Interfaces:** Slot `RouterView`; links para painel, estoques e sessões.
- **Dependencies:** Vuestic, Router e Auth store.
- **Reuses:** Estado global de autenticação.

### Login view

- **Purpose:** Coletar credenciais e iniciar a sessão.
- **Location:** `src/views/LoginView.vue`
- **Interfaces:** Formulário de email e senha, submit e erro geral.
- **Dependencies:** Vuestic e Auth store.
- **Reuses:** `ApiError` normalizado.

### Dashboard view

- **Purpose:** Mostrar contexto do usuário e atalhos operacionais.
- **Location:** `src/views/DashboardView.vue`
- **Interfaces:** Cards de navegação.
- **Dependencies:** Vuestic e Router.
- **Reuses:** App shell.

### Estoque create view

- **Purpose:** Validar e enviar o cadastro de estoque.
- **Location:** `src/views/estoques/EstoqueCreateView.vue`
- **Interfaces:** Formulário do `CreateEstoqueLiquidoInput` e card do recurso criado.
- **Dependencies:** Vuestic, domain service e utilities.
- **Reuses:** Componente de resultado.

### Estoque lookup view

- **Purpose:** Consultar e apresentar um estoque por UUID.
- **Location:** `src/views/estoques/EstoqueLookupView.vue`
- **Interfaces:** Campo UUID, busca e card do resultado.
- **Dependencies:** Vuestic, domain service e utilities.
- **Reuses:** Componente de resultado.

### Sessao create view

- **Purpose:** Gerenciar itens dinâmicos, validar e enviar o cadastro de sessão.
- **Location:** `src/views/sessoes/SessaoCreateView.vue`
- **Interfaces:** Formulário do `CreateSessaoInput`, `addItem`, `removeItem`, total calculado e card do resultado.
- **Dependencies:** Vuestic, domain service e utilities.
- **Reuses:** Componente de resultado.

### Sessao lookup view

- **Purpose:** Consultar e apresentar uma sessão por UUID.
- **Location:** `src/views/sessoes/SessaoLookupView.vue`
- **Interfaces:** Campo UUID, busca e card do resultado.
- **Dependencies:** Vuestic, domain service e utilities.
- **Reuses:** Componente de resultado.

### Resource result components

- **Purpose:** Apresentar respostas de estoque e sessão sem duplicar markup.
- **Location:** `src/components/EstoqueResult.vue`, `src/components/SessaoResult.vue`
- **Interfaces:** Props `estoque` e `sessao`.
- **Dependencies:** Vuestic e formatters.
- **Reuses:** Tipos da API.

## Data Models

```typescript
interface TokenResult {
  accessToken: string
  tokenType: string
  expiresIn: number
}

interface CurrentUser {
  id: string
  email: string
}

interface CreateEstoqueLiquidoInput {
  tipoRecipiente: 'pet' | 'vidro'
  quantidadeRecipientes: number
  volumeLitros: number
  mestrePreparo: string
  localPreparo: string
  observacoes: string | null
}

interface EstoqueLiquido extends CreateEstoqueLiquidoInput {
  id: string
  criadoEm: string
}

interface SessaoVegetalItem {
  estoqueId: string
  volumeLitros: number
}

interface CreateSessaoInput {
  sessao: string
  data: string
  tipoSessao: string
  dirigente: string
  mestreAssistente: string
  auxiliar: string
  explanacao: string | null
  leituraDocumento: string | null
  copos: number
  vegetal: SessaoVegetalItem[]
  quantidadeUsadaLitros: number
  saldoLitros: number
}

interface Sessao {
  id: string
  sessao: string
  data: string
  tipoSessao: string
  dirigente: string
  mestreAssistente: string
  auxiliar: string
  explanacao: string | null
  leituraDocumento: string | null
  quantidadeFiltradaLitros: number
  saldoLitros: number
  quantidadeConsumidaLitros: number
  copos: number
  vegetal: SessaoVegetalItem[]
  estoqueSaldoId: string | null
  criadoEm: string
}
```

## Routing

| Route | Access | View |
| ----- | ------ | ---- |
| `/login` | Public-only | `LoginView` |
| `/` | Authenticated | `DashboardView` in `AppShell` |
| `/estoques/novo` | Authenticated | `EstoqueCreateView` in `AppShell` |
| `/estoques/consultar` | Authenticated | `EstoqueLookupView` in `AppShell` |
| `/sessoes/nova` | Authenticated | `SessaoCreateView` in `AppShell` |
| `/sessoes/consultar` | Authenticated | `SessaoLookupView` in `AppShell` |

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Validação local | Não enviar; mapear erro por campo | Mensagem junto ao controle e foco preservado. |
| Validation Problem Details | Normalizar `errors` sem diferenciar caixa | Mensagens do servidor junto aos campos. |
| 401 | Apagar sessão via handler e redirecionar | Login reaparece com aviso de sessão encerrada. |
| 404 | Limpar resultado anterior | Alerta informa que o recurso não existe. |
| 413, 422 ou 429 | Preservar o formulário e expor `detail`; usar `Retry-After` em 429 | Operador corrige ou tenta novamente. |
| Falha de rede ou resposta inválida | Produzir `ApiError` com mensagem uniforme | Alerta de indisponibilidade e nova tentativa manual. |
| Requisição pendente | Ignorar nova submissão e desabilitar ação | Uma única chamada por ação. |

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| Backend não registra CORS | `estoqueVegetal/Program.cs:1` | Chamadas de outra origem serão bloqueadas pelo navegador | Usar URL relativa e proxy Vite no desenvolvimento; documentar que produção requer mesma origem ou proxy reverso. |
| API não oferece listagens | `Features/Estoque/EstoqueLiquidoEndpoints.cs:28`, `Features/Sessoes/SessaoEndpoints.cs:31` | A UI não pode oferecer seletores ou tabelas completas | Consultar por UUID e não inventar cache como listagem. |
| Token em localStorage fica acessível a JavaScript | `src/stores/auth.ts` | Uma vulnerabilidade XSS poderia ler a credencial | Não renderizar HTML não confiável, não registrar token e limpar no vencimento/401; cookies HttpOnly exigiriam mudança no backend. |
| Frontend tem apenas um smoke test | `src/__tests__/App.spec.ts:1` | Regressões em contratos e formulários passariam despercebidas | Criar testes unitários de serviços, store, validações, rotas e views. |
| Frontend não tem repositório Git | `estoque-veg-app/:1` | A regra de commit atômico da skill não pode ser executada | Usar gates por tarefa e registrar evidências; não inicializar repositório sem autorização. |

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Estado global | Somente autenticação em Pinia | Recursos são transitórios e pertencem às views. |
| Transporte | Wrapper pequeno sobre `fetch` | Evita dependência extra para seis endpoints. |
| Contratos | Tipos TypeScript manuais derivados dos records C# | O contrato é pequeno e estável; geração seria desproporcional. |
| Formulários | Estado local e validadores puros | Facilita isolamento e testes sem framework adicional. |
| CSS | Tokens do Vuestic mais CSS responsivo local | Mantém o design consistente sem adicionar Tailwind. |
| Ambiente | URL relativa por padrão e proxy Vite opcional | Funciona com mesma origem e contorna CORS no desenvolvimento. |

## Requirement Mapping

| Requirement | Components |
| ----------- | ---------- |
| FEUI-01, FEUI-02 | HTTP client, domain services, Auth store, Login view |
| FEUI-03, FEUI-04 | API contracts, Estoque service, estoque views, EstoqueResult |
| FEUI-05, FEUI-06 | API contracts, Sessao service, sessao views, SessaoResult |
| FEUI-07, FEUI-08 | HTTP client, router guards, all form views |
| FEUI-09, FEUI-11 | Vuestic plugin, AppShell, all views, global styles |
| FEUI-10 | Validation and formatting utilities, result components |

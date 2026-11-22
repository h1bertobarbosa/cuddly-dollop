# Contexto da integração do frontend

**Gathered:** 2026-10-11
**Spec:** `.specs/features/integracao-backend-vuestic/spec.md`
**Status:** Ready for design

## Feature Boundary

O frontend integrará os seis endpoints existentes de autenticação, estoque líquido
e sessões. Não haverá listagens, edição, exclusão ou mudanças no backend.

## Implementation Decisions

### Navegação e layout

- Usar um shell responsivo com identidade visual vegetal, barra lateral no desktop e menu compacto no mobile.
- Exibir um painel inicial com identidade do usuário e atalhos para criar ou consultar recursos.
- Separar cadastro e consulta em páginas dedicadas para reduzir a densidade dos formulários.

### Autenticação

- Persistir bearer token e instante de expiração no localStorage.
- Restaurar a sessão por `GET /auth/me` e apagar credenciais locais em token expirado, logout ou 401.
- Nunca exibir ou registrar o token na interface.

### Formulários e feedback

- Espelhar no cliente os limites de validação publicados pela API.
- Mostrar erros de campo junto aos controles e falhas gerais em alerta ou toast.
- Preservar dados preenchidos quando o backend rejeitar um POST.
- Desabilitar a ação que estiver pendente para impedir submissões duplicadas.

### Sessão vegetal

- Representar `vegetal` como linhas dinâmicas de estoqueId e volume.
- Calcular `quantidadeUsadaLitros` pela soma dos itens, sem campo editável paralelo.
- Permitir de 1 a 50 itens e rejeitar UUIDs repetidos antes do envio.

### Agent's Discretion

- Paleta, espaçamento, iconografia, texto auxiliar e composição exata dos cards.
- Organização interna de componentes, stores, serviços e tipos, desde que permaneçam simples e testáveis.

### Estratégia de testes

- Usar somente Vitest e Vue Test Utils para automação.
- Não adicionar testes E2E/browser nem torná-los gate.
- Reservar geometria real, overflow e contraste calculado para UAT manual.

### Declined / Undiscussed Gray Areas → Assumptions

- O usuário delegou todas as decisões de UX aos padrões recomendados. Os padrões adotados estão registrados na especificação.

## Specific References

- Instalação manual oficial do Vuestic UI: `https://ui.vuestic.dev/getting-started/installation/`.
- Contratos dos Minimal APIs em `estoqueVegetal/Features`.

## Deferred Ideas

- Listagens paginadas e seleção de estoque por autocomplete dependem de novos endpoints.
- Refresh token, cadastro de usuários e recuperação de senha dependem de novos contratos de autenticação.

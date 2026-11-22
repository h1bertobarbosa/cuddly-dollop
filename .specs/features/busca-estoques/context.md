# Contexto da busca e listagem de estoques

**Gathered:** 2026-10-15
**Spec:** `.specs/features/busca-estoques/spec.md`
**Status:** Approved

---

## Feature Boundary

A feature adiciona um endpoint autenticado e paginado de coleção no backend e substitui a busca obrigatória por UUID da tela `/estoques/consultar` por listagem e filtros de mestre do preparo, local do preparo e observações. A consulta individual por UUID permanece compatível.

---

## Implementation Decisions

### Descoberta e filtragem

- Carregar a página mais recente automaticamente quando a tela abrir.
- Usar correspondência parcial sem diferenciar maiúsculas e minúsculas.
- Combinar filtros preenchidos com `E`.
- Tratar campos vazios ou compostos somente de espaços como filtros ausentes.
- Executar a consulta pelos botões Buscar e Limpar filtros, sem buscar a cada tecla.

### Resultados e navegação

- Ordenar por criação decrescente, com UUID decrescente como desempate.
- Exibir 20 registros por página.
- Usar tabela no desktop e cards de uma coluna no celular.
- Mostrar o UUID em cada resultado, embora ele não seja necessário para pesquisar.
- Oferecer paginação Anterior e Próxima e preservar os filtros aplicados.

### Contrato e compatibilidade

- Criar `GET /api/v1/estoques-liquidos` com query parameters opcionais.
- Retornar envelope com `items`, `page`, `pageSize`, `totalCount` e `totalPages`.
- Manter `GET /api/v1/estoques-liquidos/{id}` sem alteração incompatível.
- Exigir bearer JWT no novo endpoint.

### Estratégia de testes

- Usar testes xUnit de serviço e integração do contrato HTTP no backend.
- Usar Vitest e Vue Test Utils no cliente.
- Não adicionar Playwright, Cypress, Selenium ou outro teste E2E/browser.

### Agent's Discretion

- Composição visual exata da tabela e dos cards dentro do design system existente.
- Organização interna dos tipos e componentes, mantendo os padrões atuais e evitando abstrações de uso único.

### Declined / Undiscussed Gray Areas → Assumptions

- Busca equivalente com e sem acentos não foi solicitada. A primeira versão mantém a semântica padrão do PostgreSQL para acentos.
- Ordenação configurável não foi solicitada. A ordem fixa mais recente primeiro evita ampliar o escopo.

---

## Specific References

- Tela atual: `src/views/estoques/EstoqueLookupView.vue`.
- Contrato atual: `estoqueVegetal/Features/Estoque/EstoqueLiquidoEndpoints.cs`.
- Design system já adotado: Vuestic UI.

---

## Deferred Ideas

- Autocomplete de estoque no cadastro de sessões.
- Busca indiferente a acentos.
- Ordenação e tamanho de página configuráveis na interface.

# Regras do frontend

## Testes automatizados

- Use Vitest e Vue Test Utils para testes unitários e de componentes.
- Não adicione Playwright, Cypress, Selenium ou outra suíte E2E/browser ao projeto.
- Não torne testes E2E um gate de build ou de entrega.
- Valide contratos HTTP com mocks determinísticos no frontend.
- Cubra semântica de acessibilidade no DOM renderizado pelos testes de componentes.
- Trate geometria real, overflow, contraste calculado e inspeção visual em navegador como UAT manual, fora do gate automatizado.


# Seleção de estoque na nova sessão

## Problem Statement

O campo Vegetal utilizado exige que o operador digite um UUID que não é reconhecível durante o cadastro da sessão. O formulário deve permitir escolher um estoque existente por informações conhecidas do preparo, mantendo o UUID apenas como valor enviado à API.

## Goals

- [x] Substituir a digitação do UUID por uma opção de estoque.
- [x] Identificar cada opção por litros, mestre, local e observações.
- [x] Carregar todos os estoques utilizáveis sem limitar a escolha à primeira página.

## Out of Scope

| Funcionalidade | Motivo |
| -------------- | ------ |
| Alterar o contrato de criação de sessão | O backend já recebe corretamente `estoqueId`. |
| Reservar estoque durante o preenchimento | A validação final de disponibilidade permanece transacional no backend. |
| Criar ou editar estoque dentro da sessão | São fluxos separados. |
| Testes E2E ou em navegador | AD-001 limita a automação a Vitest e Vue Test Utils. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| Abrangência da lista | Carregar sequencialmente todas as páginas, com 100 itens por página | Evita voltar ao problema de estoques não descobertos. | Sim |
| Estoques sem saldo | Omitir opções com `volumeLitros <= 0` | Um estoque vazio não pode atender a um débito positivo. | Sim |
| Observação nula ou vazia | Exibir `Sem observações` | Mantém o label completo e legível. | Sim |
| Falha ao listar | Exibir erro junto ao campo e ação `Tentar novamente` | Permite recuperação sem recarregar nem perder o formulário. | Sim |
| Repetição do mesmo estoque | Manter a validação existente ao enviar | Preserva o comportamento publicado sem ampliar o escopo. | Sim |

**Open questions:** none. O usuário confirmou todos os padrões propostos.

---

## User Stories

### P1: Escolher o vegetal utilizado ⭐ MVP

**User Story:** Como operador autenticado, quero escolher um estoque por dados reconhecíveis para cadastrar uma sessão sem descobrir ou digitar UUIDs.

**Why P1:** O UUID atual torna o fluxo impraticável para quem opera somente pela interface.

**Acceptance Criteria:**

1. **SSOPT-01** WHEN a tela `/sessoes/nova` for aberta THEN o frontend SHALL carregar todas as páginas de estoques com `pageSize` igual a 100.
2. **SSOPT-02** WHEN os estoques forem carregados THEN o campo Vegetal utilizado SHALL ser uma opção cujo valor seja o UUID e cujo label siga `Litros - Mestre - Local - Observações`.
3. **SSOPT-03** WHEN um estoque tiver observações nulas ou vazias THEN o label da opção SHALL usar `Sem observações` no segmento correspondente.
4. **SSOPT-04** WHEN um estoque tiver `volumeLitros` menor ou igual a zero THEN o frontend SHALL omiti-lo das opções.
5. **SSOPT-05** WHEN uma nova linha de vegetal for adicionada THEN o frontend SHALL disponibilizar nela as mesmas opções carregadas.
6. **SSOPT-06** WHEN o operador selecionar uma opção e cadastrar a sessão THEN o frontend SHALL enviar o UUID selecionado no `estoqueId` da linha sem alterar o restante do contrato.
7. **SSOPT-07** WHILE os estoques estiverem sendo carregados THEN o frontend SHALL desabilitar a seleção e indicar o carregamento.
8. **SSOPT-08** IF a listagem de estoques falhar THEN o frontend SHALL exibir `Não foi possível carregar os estoques.` e oferecer a ação `Tentar novamente` sem apagar os demais campos.
9. **SSOPT-09** IF nenhum estoque utilizável for retornado THEN o frontend SHALL desabilitar a seleção e exibir `Nenhum estoque disponível`.

**Independent Test:** Abrir a tela com mais de 100 estoques, selecionar uma opção identificada pelos quatro segmentos, adicionar outra linha e cadastrar verificando os UUIDs enviados.

---

## Edge Cases

- **SSOPT-10** IF a API retornar a mesma página ou metadados sem progresso THEN o frontend SHALL interromper a paginação sem repetir indefinidamente a requisição.
- **SSOPT-11** IF a sessão expirar durante a listagem THEN o frontend SHALL manter o tratamento global de `401` que encerra a sessão.
- **SSOPT-12** WHEN o operador tentar repetir um estoque em duas linhas THEN o frontend SHALL manter a validação existente que impede o envio.

## Implicit Requirement Dimensions

| Dimensão | Resolução |
| -------- | --------- |
| Falha de dependência externa | Erro de listagem aparece no próprio fluxo e permite nova tentativa. |
| Autenticação | A listagem reutiliza o cliente autenticado e o tratamento global de `401`. |
| Estado e transições | Carregamento, sucesso, vazio e falha têm estados explícitos; repetir a tentativa preserva o formulário. |
| Concorrência e ordenação | Uma segunda carga concorrente é ignorada; a ordem recebida do endpoint é preservada. |
| Demais dimensões | N/A para este escopo porque não há escrita nova, mudança de persistência, expiração própria ou integração externa adicional. |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| SSOPT-01 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-02 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-03 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-04 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-05 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-06 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-07 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-08 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-09 | Escolher o vegetal utilizado | Execute | Verified |
| SSOPT-10 | Edge cases | Execute | Verified |
| SSOPT-11 | Edge cases | Execute | Verified |
| SSOPT-12 | Edge cases | Execute | Verified |

**Coverage:** 12 total, 12 mapped to the inline execution task, 12 verified.

---

## Success Criteria

- [x] O cadastro de sessão não exige digitação de UUID de estoque.
- [x] Todas as opções utilizáveis são descobertas mesmo com mais de 100 estoques.
- [x] O contrato enviado à API de sessões permanece compatível.
- [x] O formulário permite recuperar uma falha de listagem sem perder dados.

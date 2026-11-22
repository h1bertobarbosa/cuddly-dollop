# Seleção de estoque na nova sessão: contexto

**Gathered:** 2026-10-15
**Spec:** `.specs/features/selecao-estoque-sessao/spec.md`
**Status:** Complete, Verifier iteration 2 PASS

---

## Feature Boundary

Substituir o UUID digitável de cada linha em Vegetal utilizado por uma seleção alimentada pela coleção autenticada de estoques, sem modificar o contrato da criação de sessão.

---

## Implementation Decisions

### Conteúdo da opção

- O valor interno é `estoque.id`.
- O texto segue `volume formatado - mestrePreparo - localPreparo - observações`.
- Observação ausente é apresentada como `Sem observações`.

### Disponibilidade

- Todas as páginas são carregadas em lotes de 100.
- Estoques com volume zero não aparecem como opção.
- A ordenação do endpoint é preservada.

### Estados operacionais

- A seleção fica desabilitada durante o carregamento e quando não existem opções.
- Uma falha mostra mensagem específica e botão `Tentar novamente`.
- A nova tentativa não limpa os dados já preenchidos no cadastro.

### Agent's Discretion

- Ajustes visuais mínimos necessários para encaixar o componente Vuestic no layout responsivo existente.

### Declined / Undiscussed Gray Areas → Assumptions

- Estoques repetidos continuam sendo bloqueados pela validação atual no envio; opções já selecionadas não serão removidas dinamicamente das outras linhas.

---

## Specific References

O label solicitado é a concatenação `Litros - Mestre - Local - Observações`.

---

## Deferred Ideas

- Reserva de volume durante o preenchimento.
- Criação ou edição de estoque a partir da sessão.

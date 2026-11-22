# Busca e listagem de sessões: contexto

**Gathered:** 2026-10-15
**Spec:** `.specs/features/busca-sessoes/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Listagem paginada e autenticada das sessões em `GET /api/v1/sessoes` com filtros por data
exata, intervalo de datas, nome da sessão, tipo de sessão, mestre dirigente e mestre
assistente; a tela `/sessoes/consultar` substitui o formulário de UUID por essa listagem.
Consulta, edição e estorno de sessões permanecem fora do escopo.

---

## Implementation Decisions

### Filtro de data

- Decisão do usuário: **data exata + intervalo** combináveis.
- Três campos independentes: `data` (dia exato), `dataInicial` e `dataFinal` (intervalo
  inclusivo); `dataInicial ≤ dataFinal` quando ambos presentes.
- Formato único `yyyy-MM-dd`, igual ao contrato do `POST /api/v1/sessoes`.

### Filtros de identificação e equipe

- Decisão do usuário: além de dirigente e mestre assistente, a busca também filtra por
  **nome da sessão** e **tipo de sessão**.
- Auxiliar, explanação e leitura de documento ficam de fora por escolha explícita.

### Destino da busca por UUID

- Decisão do usuário: **substituir** o formulário de UUID pela listagem, mesmo padrão de
  `/estoques/consultar`.
- O endpoint `GET /api/v1/sessoes/{id}` permanece na API para compatibilidade.

### Ordenação

- Decisão do usuário (recomendação aceita): **data da sessão decrescente**, com `criadoEm`
  e `id` decrescentes como desempate.

### Agent's Discretion

- Contrato do item da listagem como resumo sem `vegetal`, explanação, leitura, auxiliar e
  `estoqueSaldoId` (detalhe completo permanece no GET por id).
- Apresentação em tabela no desktop e cards no celular, botões Buscar/Limpar filtros e
  paginação 20/1..100, seguindo o padrão aprovado da feature `busca-estoques`.

### Declined / Undiscussed Gray Areas → Assumptions

- Nenhum: as quatro áreas de decisão foram discutidas e resolvidas com o usuário; o resto
  segue registrado como assumptions na spec.

---

## Specific References

- A tela de sessões deve espelhar a experiência de `/estoques/consultar` (feature
  `busca-estoques`): filtros explícitos, tabela/cards, paginação Anterior/Próxima e estados
  de carregamento, vazio e erro.
- Input de data usa `va-input type="date"`, padrão já adotado em `SessaoCreateView`.

---

## Deferred Ideas

- Nenhuma: a discussão permaneceu dentro do escopo da feature.

# Estoque Vegetal

Frontend operacional em Vue 3 e Vuestic UI para autenticação, cadastro e consulta de estoques líquidos e sessões.

## Requisitos

- Node.js 22.18 ou 24.12+
- Backend Estoque Vegetal em execução

## Instalação

```sh
npm install
```

Copie o arquivo de exemplo para configurar o ambiente local:

```sh
cp .env.example .env.local
```

## Ambiente

| Variável | Uso |
| --- | --- |
| `VITE_API_BASE_URL` | Origem completa da API quando o navegador acessa o backend diretamente. Deixe vazia para usar a mesma origem. |
| `VITE_API_PROXY_TARGET` | Destino do proxy `/api` do Vite durante o desenvolvimento, por exemplo `http://localhost:8080`. |

O cliente acrescenta as rotas `/api/v1` ao valor de `VITE_API_BASE_URL`. Para desenvolvimento sem CORS, deixe `VITE_API_BASE_URL` vazia e configure apenas `VITE_API_PROXY_TARGET`.

## Desenvolvimento

```sh
npm run dev
```

## Qualidade e produção

```sh
npm run type-check
npm run lint
npm run build
npm run test:unit -- --run
```

O build de produção é gerado em `dist/`. O servidor que publicar esses arquivos deve encaminhar `/api` ao backend ou permitir o acesso configurado em `VITE_API_BASE_URL`.

## Usuários e senhas

Administradores têm acesso ao menu **Usuários** (`/usuarios`), com busca por e-mail, filtro de estado, paginação, cadastro, edição de e-mail/perfil, ativação/desativação e redefinição de senha. As ações de acesso exigem confirmação. A própria conta não pode ser desativada nem perder seu perfil de administrador por essa tela.

Todos os usuários autenticados encontram **Minha senha** (`/minha-senha`). A troca exige a senha atual e confirmação da nova senha, de 12 a 128 caracteres. Depois da troca, a sessão é encerrada e o login apresenta a confirmação. Senhas não são persistidas no navegador.

Atualize também a API: a migration `AddUserAdministration` acrescenta o perfil e promove a conta ativa mais antiga de cada organização. Consulte `../estoqueVegetal/docs/multi-tenant.md` para os contratos e as regras de acesso.

O cadastro e a edição incluem **Nome**, obrigatório no formulário com até 200 caracteres. A listagem mostra nome e e-mail; contas antigas aparecem como “Nome não informado” até edição. O nome da pessoa logada também aparece na navegação. Atualize a API para aplicar `AddUserName`.

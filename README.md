# Credencia · Gestão de participantes

[![CI](https://github.com/ddcsilva/conference-attendees-api/actions/workflows/ci.yml/badge.svg)](https://github.com/ddcsilva/conference-attendees-api/actions/workflows/ci.yml)

Mini sistema para organizar as inscrições de uma conferência. A equipe pode localizar um participante pelo nome, conferir seus dados, imprimir o crachá e exportar uma lista filtrada para a recepção.

![Credencia com busca, filtros e inscrições fictícias](docs/participantes.png)

O projeto de estudo combina uma API REST em **C# e ASP.NET Core 10**, **Entity Framework Core 10**, SQL Server ou SQLite e uma interface em HTML, CSS e JavaScript. A aplicação serve os arquivos do navegador diretamente, sem exigir Node.js. O console técnico e o Swagger continuam disponíveis para testar os 21 endpoints.

## Executar localmente

Com o [SDK do .NET 10](https://dotnet.microsoft.com/download/dotnet/10.0) instalado, execute na pasta em que deseja clonar o projeto.

```bash
git clone https://github.com/ddcsilva/conference-attendees-api.git
cd conference-attendees-api
dotnet run --project ConferenceAttendees.API --launch-profile http
```

Abra o [Credencia](http://localhost:5176/). O perfil `http` usa o ambiente `Development`. Sem uma conexão SQL Server configurada, a primeira execução cria o arquivo local `ConferenceAttendees.API/conference.db` com dez opções distribuídas pelos três catálogos.

> O perfil de desenvolvimento permite acesso anônimo. Mantenha-o em localhost e use dados fictícios. O arquivo SQLite fica fora do Git e conserva os dados entre execuções.

## Gerenciar inscrições

1. Em **Participantes**, escolha **Novo participante** para preencher os dados de contato, a empresa, o cargo, o gênero e a origem da inscrição.
2. Use a busca por nome, e-mail, telefone ou empresa. Combine os filtros de cargo e origem. **Exportar CSV** inclui todas as páginas que atendem aos filtros.
3. Clique no nome para abrir a ficha. **Imprimir crachá** imprime somente o nome, a empresa e o cargo, sem dados de contato.
4. Use os botões de edição e exclusão na linha do participante. O sistema pede confirmação antes de excluir.
5. Em **Cargos**, **Gêneros** e **Origens**, mantenha as opções do formulário. Cada item indica quantas inscrições dependem dele. A interface traduz os valores iniciais para português sem alterar os nomes armazenados na API.

Com a lista vazia, **Carregar exemplos** grava 12 inscrições fictícias no banco selecionado. Para removê-las, use **Opções → Remover exemplos** no mesmo navegador e endereço. O navegador guarda os identificadores e os valores de referência desses exemplos no armazenamento local. A limpeza preserva registros modificados e cadastros manuais.

A interface foi pensada para conferências pequenas. Ela carrega as páginas da API em lotes de até 100 registros e faz a busca e a exportação no navegador. Use **Opções → Atualizar dados** após mudanças em outra janela.

## Testar a API

Abra **Opções → Testar API** para acessar o [console](http://localhost:5176/console.html). Também é possível abrir o [Swagger UI](http://localhost:5176/swagger) e o [documento OpenAPI](http://localhost:5176/swagger/v1/swagger.json).

![Console com a consulta de cargos e o JSON retornado pela API](docs/console.png)

O console consulta os cargos e exibe o status HTTP, a duração e o corpo da resposta. Para testar um cadastro, siga estes passos.

1. Escolha **Participantes → Cadastrar participante**. Revise os dados fictícios, selecione as opções dos catálogos e clique em **Enviar**. Para testar entradas inválidas, alterne de **Formulário** para **JSON**.
2. Na resposta `201 Created`, abra **Tabela**. Os ícones da linha permitem consultar, editar ou excluir o registro. A aba **Cabeçalhos** mostra o endereço em `Location`.
3. Em **Listar participantes**, ajuste a página e a quantidade por página. Nas operações por ID, escolha um dos primeiros 100 participantes ou cole o identificador desejado.
4. Ao terminar, exclua o cadastro de teste. O painel pede confirmação antes de enviar a exclusão.

Use a busca para localizar operações pelo verbo HTTP, caminho ou nome. **Início → Identificar serviço** consulta `GET /api/Home`.

### Experimentar o cadastro no Swagger

![Swagger UI com as cinco operações de participantes](docs/swagger.png)

1. Em `POST /api/Attendees`, clique em **Try it out** e depois em **Execute**. O exemplo já usa IDs da base inicial.
2. Copie o endereço do cabeçalho `Location` na resposta `201 Created` e abra-o para consultar o participante.
3. Tente excluir o cargo associado em `DELETE /api/JobRoles/{id}`. A API retorna `409 Conflict` e preserva o participante.
4. Use `DELETE /api/Attendees/{id}` com o ID criado no primeiro passo para limpar o exemplo.

![Resposta real do cadastro com ID gerado e cabeçalho Location](docs/created.png)

O [arquivo de requisições HTTP](ConferenceAttendees.API/ConferenceAttendees.API.http) traz a mesma sequência de cadastro, consulta, edição e exclusão para uso no editor.

## Rotas e regras

| Recurso | Finalidade |
| --- | --- |
| `/api/Attendees` | Participantes em ordem de nome, sobrenome e ID |
| `/api/Genders` | Opções de gênero |
| `/api/JobRoles` | Cargos |
| `/api/ReferralSources` | Canais pelos quais os participantes conheceram o evento |

Os quatro recursos aceitam `GET` e `POST` na coleção e `GET`, `PUT` e `DELETE` em `/{id}`. A rota `GET /api/Home` identifica o serviço.

- A listagem de participantes é paginada. `GET /api/Attendees?page=1&pageSize=25` usa os valores padrão. O limite é de 100 registros por página.
- O servidor gera o ID. No `PUT`, envie o cadastro completo. Se o corpo incluir um ID, ele deve coincidir com o da rota.
- E-mail, telefone, campos obrigatórios e referências são validados antes da gravação. Entradas inválidas retornam `400` com os erros por campo. Um registro inexistente retorna `404`.
- Os catálogos aceitam um campo `name` com até 50 caracteres. Para excluir uma opção em uso, primeiro altere os vínculos dos participantes.

## Usar SQL Server

A conexão `ConnectionStrings__ConferenceAttendeeDatabaseConnection` tem prioridade sobre o SQLite. Defina-a no ambiente do processo com uma conexão válida de um usuário autorizado. No Bash, use a sequência abaixo para evitar gravar a conexão no histórico do terminal.

```bash
read -rs -p 'Conexão SQL Server: ' ConnectionStrings__ConferenceAttendeeDatabaseConnection
echo
export ConnectionStrings__ConferenceAttendeeDatabaseConnection
dotnet tool restore
dotnet ef database update --project ConferenceAttendees.API
dotnet run --project ConferenceAttendees.API --launch-profile http
```

As [migrações](ConferenceAttendees.API/Migrations) são específicas para SQL Server. A primeira cria o esquema e os dados iniciais. A segunda substitui a exclusão em cascata pelas restrições de integridade. Aplique ambas antes de usar a API. Para voltar ao SQLite, remova a variável com `unset ConnectionStrings__ConferenceAttendeeDatabaseConnection` e reinicie o serviço.

O SQLite de desenvolvimento usa `EnsureCreated` e não recebe as migrações do SQL Server. Se o esquema local mudar, faça uma cópia do arquivo antes de recriar a base.

### Fora de Development

Configure SQL Server, HTTPS e um provedor de identidade OpenID Connect. A API exige um token de acesso JWT em `Authorization: Bearer <token>` em todos os controllers. O sistema web, o console e o Swagger ficam desativados.

| Variável | Valor esperado |
| --- | --- |
| `ConnectionStrings__ConferenceAttendeeDatabaseConnection` | Conexão SQL Server fornecida pelo ambiente ou por um gerenciador de segredos |
| `Jwt__Authority` | URL HTTPS do emissor com descoberta OpenID Connect |
| `Jwt__Audience` | Identificador da API esperado no campo `aud` do token |

O emissor é externo. A API não emite tokens e todos os usuários autenticados têm as mesmas permissões. Os logs usam Serilog com saída no console.

## Verificar a aplicação

```bash
dotnet build -c Release -warnaserror
dotnet test -c Release --no-build
dotnet list package --include-transitive --vulnerable
```

Os [testes de integração](ConferenceAttendees.API.Tests) usam xUnit e `WebApplicationFactory` com bases SQLite temporárias. Cobrem o ciclo de vida dos quatro recursos, integridade dos vínculos, validação, paginação, o exemplo do Swagger e autenticação com tokens de teste. O [GitHub Actions](.github/workflows/ci.yml) também verifica se o modelo do EF Core está alinhado à última migração SQL Server.

## Origem e créditos

Os [três commits iniciais](https://github.com/ddcsilva/conference-attendees-api/commits/55426c57ab2d63b07ee87d299d0ce3ecb4da07f2) foram registrados por Danilo Silva em 22 de março de 2025. Eles contêm uma API em .NET 8 com SQL Server. Os três arquivos de configuração dos catálogos coincidem, inclusive nos dez identificadores, com o [exemplo educacional publicado por Trevoir Williams em 2024](https://github.com/trevoirwilliams/ConferenceAttendees.CloudNativeDevelopment/tree/095eb489942b6860842ddb2ff8f213003078c270/ConferenceAttendees.Api/Data/Configurations).

O [README do exemplo](https://github.com/trevoirwilliams/ConferenceAttendees.CloudNativeDevelopment/blob/095eb489942b6860842ddb2ff8f213003078c270/README.md) o associa ao curso [ASP.NET Core – Cloud-Native App Development](https://www.udemy.com/course/aspnet-core-cloud-native-app-development/). Este repositório se concentra na API. A atualização para .NET 10, a execução local com SQLite, os contratos de entrada e saída, as proteções de integridade, a autenticação, os testes, o console e a interface de gestão fazem parte da revisão posterior.

O histórico original deste repositório não inclui um arquivo de licença.

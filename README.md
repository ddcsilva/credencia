# Credencia

[![CI](https://github.com/ddcsilva/conference-attendees-api/actions/workflows/ci.yml/badge.svg)](https://github.com/ddcsilva/conference-attendees-api/actions/workflows/ci.yml)
![ASP.NET Core 10](https://img.shields.io/badge/ASP.NET%20Core%2010-57606A?style=flat)
![EF Core 10](https://img.shields.io/badge/EF%20Core%2010-57606A?style=flat)
![JavaScript](https://img.shields.io/badge/JavaScript-57606A?style=flat)

Credencia helps registration teams at small conferences find attendees, print badges without exposing contact details, and export filtered lists for the front desk.

[Getting started](#getting-started) · [Usage](#usage) · [REST API](#rest-api) · [Origin and credits](#origin-and-credits)

![Credencia attendee list with fictional registrations, search, job role and referral source filters, and badge actions](docs/participantes.png)

## Features

- Register attendees, update their details, and confirm deletions before removing a record.
- Search by name, email, phone number, or company. Filter by job role and referral source, then export matching rows across all pages to CSV.
- Print a badge with the attendee's name, job role, and company.
- Manage the options for job roles, genders, and referral sources. Each option shows how many registrations use it.

## Tech stack

| Component | Technology | Role |
| --- | --- | --- |
| Web app | HTML, CSS, JavaScript | Registration forms, search, printing, and CSV export |
| REST API | C#, ASP.NET Core 10 | Controllers, request validation, and HTTP responses |
| Storage | Entity Framework Core 10, SQLite, SQL Server | Local persistence, relationships, and SQL Server migrations |
| API tools | OpenAPI, Swagger UI, Serilog | Interactive requests and console logs |
| Verification | xUnit, WebApplicationFactory, GitHub Actions | HTTP integration tests and migration checks |

## Getting started

Install the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0). ASP.NET Core serves the web app directly, so you can try it with SQLite without installing Node.js or SQL Server.

From the directory where you want to clone the project, run the following commands.

```bash
git clone https://github.com/ddcsilva/conference-attendees-api.git
cd conference-attendees-api
dotnet run --project ConferenceAttendees.API --launch-profile http
```

Open [Credencia](http://localhost:5176/). The interface is in Brazilian Portuguese. On a fresh database, **Participantes** starts empty and the three catalogs contain ten options in total. Choose **Carregar exemplos** to add 12 fictional registrations and try printing a badge.

> The `http` profile runs in `Development` and allows anonymous access. Keep it on localhost and use fictional data. Unless you configure SQL Server, the app creates `ConferenceAttendees.API/conference.db`. Git ignores this SQLite file, which persists across restarts.

## Usage

1. Select **Participantes → Novo participante**. Enter contact details and a company, then choose a job role, gender, and referral source. Click **Cadastrar** to save.
2. Find an attendee and select their name to open the registration. Choose **Imprimir crachá** for a print preview. The email address and phone number stay off the badge.
3. Use the edit and delete buttons in the attendee's row. If someone updates the data in another window, choose **Opções → Atualizar dados** to refresh the list.
4. Apply filters and choose **Exportar CSV** to download the matching registrations.
5. Open **Cargos**, **Gêneros**, or **Origens** to manage the form options. The web app displays the original seed values in Portuguese while the API retains the stored names.

**Cleaning up sample data.** Loading examples writes to the selected database. The browser keeps the sample IDs and original values in local storage. Use **Opções → Remover exemplos** in the same browser at the same address to remove unchanged examples. Edited examples and manually created registrations remain.

### REST API

With the app running, try `GET /api/Attendees?page=1&pageSize=25` in another terminal.

```sh
curl -i "http://localhost:5176/api/Attendees?page=1&pageSize=25"
```

Expect `200 OK` and a JSON array ordered by first name, last name, then ID. A fresh database returns `[]`. The request uses the default page and page size. Pages start at 1 and accept up to 100 attendees each.

| Collection | Records |
| --- | --- |
| `/api/Attendees` | Registrations and contact details |
| `/api/JobRoles` | Job roles |
| `/api/Genders` | Gender options |
| `/api/ReferralSources` | How attendees heard about the conference |

Each collection supports `GET` and `POST`. Append `/{id}` for `GET`, `PUT`, or `DELETE`. The remaining endpoint, `GET /api/Home`, returns `Conference Attendees API`. The [HTTP request file](ConferenceAttendees.API/ConferenceAttendees.API.http) walks through creation, lookup, update, and deletion in an editor.

- The server generates IDs. Send the complete record on `PUT`. If the body includes an ID, it must match the route.
- The API validates required fields, email, phone, and catalog references. Invalid fields return `400` with validation details. Missing records return `404`.
- Catalog entries require a `name` of up to 50 characters. Reassign linked attendees before deleting an option.

<details>
<summary>Explore all 21 endpoints in the built-in console</summary>

Choose **Opções → Testar API** to open the [request console](http://localhost:5176/console.html). It starts by listing job roles and shows the HTTP status, elapsed time, and response body. Search by method, path, or operation name. **Início → Identificar serviço** calls `GET /api/Home`.

![Request console showing the JSON response for GET /api/JobRoles](docs/console.png)

1. Choose **Participantes → Cadastrar participante**. Review the fictional values, select catalog options, and click **Enviar**. Switch from **Formulário** to **JSON** to try invalid input.
2. After `201 Created`, open **Tabela** to view, edit, or delete the record. **Cabeçalhos** shows the new resource URL in `Location`.
3. In **Listar participantes**, adjust the page and page size. For requests by ID, select one of the first 100 attendees or paste an ID.
4. Delete your test registration when you finish. The console asks for confirmation before sending the request.

</details>

<details>
<summary>Use Swagger UI to verify that the API returns 409 when a job role is in use</summary>

Open [Swagger UI](http://localhost:5176/swagger) or inspect the [OpenAPI document](http://localhost:5176/swagger/v1/swagger.json).

![Swagger UI listing the five attendee operations](docs/swagger.png)

1. Expand `POST /api/Attendees`, select **Try it out**, then **Execute**. The example references the initial catalog IDs.
2. Open the URL in the `Location` header of the `201 Created` response to retrieve the attendee.
3. Use the returned `jobRoleId` in `DELETE /api/JobRoles/{id}`. Expect `409 Conflict`. The attendee and job role both remain in the database.
4. Clean up with `DELETE /api/Attendees/{id}`, using the attendee's `id` from step 2.

![201 Created response with the generated attendee ID and Location header](docs/created.png)

</details>

## Technical decisions

**Protect registrations when a catalog changes.** A job role can belong to many attendees. The [data model](ConferenceAttendees.API/Data/ApplicationDbContext.cs) restricts deletion on all three catalog relationships. The [catalog controller](ConferenceAttendees.API/Controllers/CatalogController.cs) checks for references before deleting an option and reports a conflict if any remain.

**Keep search and export consistent.** The [web app](ConferenceAttendees.API/wwwroot/registry.js) loads all attendee pages in batches of up to 100. Search and CSV export operate on the same records in the browser. The browser holds the full list in memory, so this approach works best for small conferences.

<details>
<summary>Switch between SQLite and SQL Server</summary>

The `ConnectionStrings__ConferenceAttendeeDatabaseConnection` environment variable takes precedence over SQLite. Use a SQL Server account authorized to apply schema changes. The [SQL Server migrations](ConferenceAttendees.API/Migrations) create the schema and initial catalog entries, then replace cascading deletes with restrictive foreign keys. Apply both before using the API.

Stop the app first. From the repository root, use Bash to enter the connection string without putting its value in shell history.

```bash
read -rs -p 'SQL Server connection string: ' ConnectionStrings__ConferenceAttendeeDatabaseConnection
echo
export ConnectionStrings__ConferenceAttendeeDatabaseConnection
dotnet tool restore
dotnet ef database update --project ConferenceAttendees.API
dotnet run --project ConferenceAttendees.API --launch-profile http
```

To return to SQLite, stop the app, run `unset ConnectionStrings__ConferenceAttendeeDatabaseConnection`, and restart with the `http` profile.

SQLite uses `EnsureCreated` in development. SQL Server migrations do not apply to this file. If the local schema changes, back up the SQLite file before recreating it.

</details>

<details>
<summary>Configure the API outside Development</summary>

Configure SQL Server, HTTPS, and an external OpenID Connect provider. All controllers require a JWT access token in `Authorization: Bearer <token>`. The web app, request console, and Swagger are disabled.

| Environment variable | Expected value |
| --- | --- |
| `ConnectionStrings__ConferenceAttendeeDatabaseConnection` | SQL Server connection string supplied through the environment or a secret manager |
| `Jwt__Authority` | HTTPS issuer URL with OpenID Connect discovery |
| `Jwt__Audience` | API identifier expected in the token's `aud` claim |

The identity provider issues tokens. All authenticated users have the same permissions. Serilog writes application logs to the console.

</details>

## Tests

Run these commands from the repository root.

```sh
dotnet build -c Release -warnaserror
dotnet test -c Release --no-build
dotnet list package --include-transitive --vulnerable
```

The [integration tests](ConferenceAttendees.API.Tests) use xUnit and `WebApplicationFactory` with temporary SQLite databases and locally signed test tokens. They cover the four resources, relationship constraints, validation, pagination, the Swagger example, web asset availability, and authentication. The tests run without a SQL Server instance or an external identity provider.

[GitHub Actions](.github/workflows/ci.yml) also audits dependencies and checks the EF Core model against the latest SQL Server migration.

## Origin and credits

[Danilo Silva](https://github.com/ddcsilva) recorded the [first three commits](https://github.com/ddcsilva/conference-attendees-api/commits/55426c57ab2d63b07ee87d299d0ce3ecb4da07f2) on March 22, 2025. They contain a .NET 8 API backed by SQL Server.

The three original catalog configuration files match [Trevoir Williams's 2024 educational example](https://github.com/trevoirwilliams/ConferenceAttendees.CloudNativeDevelopment/tree/095eb489942b6860842ddb2ff8f213003078c270/ConferenceAttendees.Api/Data/Configurations), including all ten seed IDs. The [example's README](https://github.com/trevoirwilliams/ConferenceAttendees.CloudNativeDevelopment/blob/095eb489942b6860842ddb2ff8f213003078c270/README.md) ties it to the course [ASP.NET Core – Cloud-Native App Development](https://www.udemy.com/course/aspnet-core-cloud-native-app-development/).

Later work in this repository upgraded the API to .NET 10 and added local SQLite support, separate request and response models, deletion safeguards, JWT authentication, integration tests, the API console, and the Credencia registration interface.

The original repository history contains no license file.

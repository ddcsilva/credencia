using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using ConferenceAttendees.Api.Contracts;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace ConferenceAttendees.API.Tests;

public sealed class ApiTests : IDisposable
{
    private readonly DirectoryInfo temp = Directory.CreateTempSubdirectory("conference-tests-");
    private readonly WebApplicationFactory<Program> factory;
    private readonly HttpClient client;

    public ApiTests()
    {
        factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:ConferenceAttendeeDatabaseConnection", "");
            builder.UseSetting("ConnectionStrings:Sqlite", $"Data Source={temp.FullName}/test.db;Pooling=False;Foreign Keys=True");
        });
        client = factory.CreateClient();
    }

    private static AttendeeRequest Sample => new()
    {
        FirstName = "Ana",
        LastName = "Costa",
        EmailAddress = "ana@example.org",
        PhoneNumber = "11955550101",
        CompanyName = "Exemplo",
        GenderId = Guid.Parse("b66910d4-f789-473d-b997-16efabdcb5d3"),
        JobRoleId = Guid.Parse("14c05cd3-7064-46b4-9d61-d003942d4c05"),
        ReferralSourceId = Guid.Parse("f2118fcd-7413-42f7-b4cc-a2f6089145c4")
    };

    [Fact]
    public async Task Attendee_CompleteLifecycle_ReturnsLocationAndPersistsChanges()
    {
        var response = await client.PostAsJsonAsync("/api/Attendees", Sample);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var location = Assert.IsType<Uri>(response.Headers.Location);
        var created = await response.Content.ReadFromJsonAsync<AttendeeResponse>();
        Assert.NotNull(created);
        Assert.NotEqual(Guid.Empty, created.Id);
        Assert.Equal(created, await client.GetFromJsonAsync<AttendeeResponse>(location));

        var update = Sample with { FirstName = "  Paula ", Id = created.Id };
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync(location, update)).StatusCode);
        Assert.Equal("Paula", (await client.GetFromJsonAsync<AttendeeResponse>(location))!.FirstName);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(location)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(location)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync(location, update)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync(location)).StatusCode);
    }

    [Theory]
    [InlineData("Genders", 2)]
    [InlineData("JobRoles", 4)]
    [InlineData("ReferralSources", 4)]
    public async Task Catalog_CompleteLifecycle_PreservesInitialOptions(string catalog, int count)
    {
        var path = $"/api/{catalog}";
        var response = await client.PostAsJsonAsync(path, new { name = " Nova " });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var location = Assert.IsType<Uri>(response.Headers.Location);
        Assert.Equal("Nova", (await client.GetFromJsonAsync<CatalogItemResponse>(location))!.Name);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsJsonAsync(location, new { name = "Outra" })).StatusCode);
        Assert.Equal("Outra", (await client.GetFromJsonAsync<CatalogItemResponse>(location))!.Name);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(location)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(location)).StatusCode);
        Assert.Equal(count, (await client.GetFromJsonAsync<CatalogItemResponse[]>(path))!.Length);
    }

    [Fact]
    public async Task DeleteCatalogItem_InUse_ReturnsConflictAndPreservesAttendee()
    {
        var created = await client.PostAsJsonAsync("/api/Attendees", Sample);
        var paths = new[] { $"Genders/{Sample.GenderId}", $"JobRoles/{Sample.JobRoleId}", $"ReferralSources/{Sample.ReferralSourceId}" };
        foreach (var path in paths)
        {
            var response = await client.DeleteAsync($"/api/{path}");
            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
            Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        }
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(created.Headers.Location)).StatusCode);
    }

    [Theory]
    [InlineData("emailAddress", "invalido")]
    [InlineData("firstName", "   ")]
    [InlineData("phoneNumber", "abc")]
    [InlineData("phoneNumber", "123456789012345")]
    [InlineData("genderId", "00000000-0000-0000-0000-000000000000")]
    [InlineData("jobRoleId", "00000000-0000-0000-0000-000000000000")]
    [InlineData("referralSourceId", "00000000-0000-0000-0000-000000000000")]
    [InlineData("id", "00000000-0000-0000-0000-000000000001")]
    public async Task Create_InvalidField_ReturnsValidationProblemWithoutWriting(string field, string value)
    {
        var body = JsonSerializer.SerializeToNode(Sample, JsonSerializerOptions.Web)!;
        body[field] = value;
        var response = await client.PostAsJsonAsync("/api/Attendees", body);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.NotNull((await response.Content.ReadFromJsonAsync<JsonObject>())!["errors"]);
        Assert.Empty((await client.GetFromJsonAsync<AttendeeResponse[]>("/api/Attendees"))!);
    }

    [Fact]
    public async Task Update_InvalidReferenceOrMismatchedId_LeavesRecordUntouched()
    {
        var created = await client.PostAsJsonAsync("/api/Attendees", Sample);
        var location = created.Headers.Location;
        var invalid = Sample with { FirstName = "Paula", JobRoleId = Guid.NewGuid() };
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(location, invalid)).StatusCode);
        var mismatch = Sample with { FirstName = "Paula", Id = Guid.NewGuid() };
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(location, mismatch)).StatusCode);
        Assert.Equal(Sample.FirstName, (await client.GetFromJsonAsync<AttendeeResponse>(location))!.FirstName);
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=101")]
    [InlineData("pageSize=0")]
    [InlineData("page=2147483647&pageSize=100")]
    public async Task List_InvalidPagination_ReturnsBadRequest(string query)
    {
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync($"/api/Attendees?{query}")).StatusCode);
    }

    [Fact]
    public async Task List_SecondPage_ReturnsNextNameInOrder()
    {
        foreach (var name in new[] { "Carlos", "Ana", "Bruna" })
            (await client.PostAsJsonAsync("/api/Attendees", Sample with { FirstName = name })).EnsureSuccessStatusCode();

        var page = await client.GetFromJsonAsync<AttendeeResponse[]>("/api/Attendees?page=2&pageSize=1");
        Assert.Equal("Bruna", Assert.Single(page!).FirstName);
    }

    [Theory]
    [InlineData("/", "text/html")]
    [InlineData("/app.js", "text/javascript")]
    [InlineData("/app.css", "text/css")]
    [InlineData("/registry.js", "text/javascript")]
    [InlineData("/examples.js", "text/javascript")]
    [InlineData("/console.html", "text/html")]
    [InlineData("/console.js", "text/javascript")]
    [InlineData("/console.css", "text/css")]
    public async Task Development_WebAssets_AreServed(string path, string mediaType)
    {
        using var response = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(mediaType, response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Swagger_InitialDatabase_AcceptsPublishedExample()
    {
        var document = await client.GetFromJsonAsync<JsonObject>("/swagger/v1/swagger.json");
        var example = document!["components"]!["schemas"]!["AttendeeRequest"]!["example"];
        var result = await client.PostAsJsonAsync("/api/Attendees", example);
        Assert.Equal(HttpStatusCode.Created, result.StatusCode);
    }

    public void Dispose()
    {
        client.Dispose();
        factory.Dispose();
        temp.Delete(recursive: true);
    }
}

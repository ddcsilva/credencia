using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace ConferenceAttendees.API.Tests;

public class AuthenticationTests
{
    private const string Issuer = "https://issuer.example.org";
    private const string Audience = "conference-api";
    private readonly SymmetricSecurityKey signingKey = new(RandomNumberGenerator.GetBytes(32));

    private WebApplicationFactory<Program> CreateFactory() =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Production");
            builder.UseSetting("ConnectionStrings:ConferenceAttendeeDatabaseConnection", "Server=localhost;Database=Unused");
            builder.UseSetting("Jwt:Authority", Issuer);
            builder.UseSetting("Jwt:Audience", Audience);
            builder.ConfigureServices(services =>
                services.Configure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, options =>
                {
                    options.Configuration = new OpenIdConnectConfiguration
                    {
                        Issuer = Issuer,
                        SigningKeys = { signingKey }
                    };
                }));
        });

    [Fact]
    public async Task Production_AnonymousRequest_RequiresBearerTokenAndHidesSwagger()
    {
        using var factory = CreateFactory();
        using var client = factory.CreateClient(new() { BaseAddress = new Uri("https://localhost") });

        var response = await client.GetAsync("/api/Attendees");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Bearer", Assert.Single(response.Headers.WwwAuthenticate).Scheme);
        foreach (var path in new[] { "/", "/index.html", "/app.js", "/console.html", "/console.js", "/swagger/index.html" })
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(path)).StatusCode);
    }

    [Theory]
    [InlineData(Audience, HttpStatusCode.OK)]
    [InlineData("other-api", HttpStatusCode.Unauthorized)]
    public async Task Production_SignedToken_ChecksAudience(string audience, HttpStatusCode expected)
    {
        using var factory = CreateFactory();
        using var client = factory.CreateClient(new() { BaseAddress = new Uri("https://localhost") });
        var token = new JwtSecurityToken(Issuer, audience, expires: DateTime.UtcNow.AddMinutes(5),
            signingCredentials: new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            new JwtSecurityTokenHandler().WriteToken(token));

        Assert.Equal(expected, (await client.GetAsync("/api/Home")).StatusCode);
    }
}

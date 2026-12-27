using ConferenceAttendees.Api.Contracts;
using ConferenceAttendees.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSerilog(log => log.ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext().WriteTo.Console());

var sqlServer = builder.Configuration.GetConnectionString("ConferenceAttendeeDatabaseConnection");
var useSqlite = string.IsNullOrWhiteSpace(sqlServer);
if (useSqlite && !builder.Environment.IsDevelopment())
{
    throw new InvalidOperationException("Configure ConnectionStrings:ConferenceAttendeeDatabaseConnection for SQL Server.");
}

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    if (useSqlite)
    {
        options.UseSqlite(builder.Configuration.GetConnectionString("Sqlite")
            ?? "Data Source=conference.db;Foreign Keys=True");
    }
    else
    {
        options.UseSqlServer(sqlServer);
    }
});

if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.Authority = builder.Configuration["Jwt:Authority"];
            options.Audience = builder.Configuration["Jwt:Audience"];
        });
    builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
        .Validate(options => !string.IsNullOrWhiteSpace(options.Authority) &&
            !string.IsNullOrWhiteSpace(options.Audience), "Configure Jwt:Authority and Jwt:Audience.")
        .ValidateOnStart();
    builder.Services.AddAuthorization();
}

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<DatabaseConflictHandler>();
builder.Services.AddSwaggerGen(options =>
{
    options.SchemaFilter<ExampleSchemaFilter>();
    options.SwaggerDoc("v1", new()
    {
        Title = "Conference Attendees API",
        Version = "v1",
        Description = "Cadastro de participantes de conferências, cargos, gêneros e origens de indicação."
    });
});

var app = builder.Build();

if (useSqlite)
{
    await using var scope = app.Services.CreateAsyncScope();
    var database = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    await database.Database.EnsureCreatedAsync();
}

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});
app.UseExceptionHandler();
app.UseStatusCodePages();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.DocumentTitle = "Conference Attendees API";
        options.DisplayRequestDuration();
    });
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}
else
{
    app.UseHttpsRedirection();
    app.UseAuthentication();
    app.UseAuthorization();
}

var controllers = app.MapControllers();
if (!app.Environment.IsDevelopment())
    controllers.RequireAuthorization();
app.Run();

public partial class Program;

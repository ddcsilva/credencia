using System.Text.Json.Nodes;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace ConferenceAttendees.Api.Contracts;

public sealed class ExampleSchemaFilter : ISchemaFilter
{
    public void Apply(IOpenApiSchema schema, SchemaFilterContext context)
    {
        if (schema is not OpenApiSchema model)
            return;

        if (context.Type == typeof(AttendeeRequest))
        {
            model.Example = new JsonObject
            {
                ["firstName"] = "Ana",
                ["lastName"] = "Costa",
                ["emailAddress"] = "ana@example.org",
                ["phoneNumber"] = "11955550101",
                ["companyName"] = "Exemplo",
                ["genderId"] = "b66910d4-f789-473d-b997-16efabdcb5d3",
                ["jobRoleId"] = "14c05cd3-7064-46b4-9d61-d003942d4c05",
                ["referralSourceId"] = "f2118fcd-7413-42f7-b4cc-a2f6089145c4"
            };
        }
        else if (context.Type == typeof(CatalogItemRequest))
        {
            model.Example = new JsonObject { ["name"] = "Nova opção" };
        }
    }
}

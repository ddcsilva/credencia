using System.ComponentModel.DataAnnotations;

namespace ConferenceAttendees.Api.Contracts;

public sealed record CatalogItemRequest
{
    [Required, StringLength(50)]
    public required string Name { get; init; }
    public Guid? Id { get; init; }
}

public sealed record CatalogItemResponse(Guid Id, string Name);

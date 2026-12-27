using ConferenceAttendees.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Controllers;

public class GendersController(ApplicationDbContext db) : CatalogController<Gender>(db)
{
    protected override Task<bool> IsInUse(Guid id, CancellationToken ct) =>
        Attendees.AnyAsync(a => a.GenderId == id, ct);
}

using ConferenceAttendees.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Controllers;

public class ReferralSourcesController(ApplicationDbContext db) : CatalogController<ReferralSource>(db)
{
    protected override Task<bool> IsInUse(Guid id, CancellationToken ct) =>
        Attendees.AnyAsync(a => a.ReferralSourceId == id, ct);
}

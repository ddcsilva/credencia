using ConferenceAttendees.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Controllers;

public class JobRolesController(ApplicationDbContext db) : CatalogController<JobRole>(db)
{
    protected override Task<bool> IsInUse(Guid id, CancellationToken ct) =>
        Attendees.AnyAsync(a => a.JobRoleId == id, ct);
}

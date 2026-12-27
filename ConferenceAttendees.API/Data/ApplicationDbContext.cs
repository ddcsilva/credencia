using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<Attendee> Attendees => Set<Attendee>();
    public DbSet<Gender> Genders => Set<Gender>();
    public DbSet<JobRole> JobRoles => Set<JobRole>();
    public DbSet<ReferralSource> ReferralSources => Set<ReferralSource>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

        var attendee = modelBuilder.Entity<Attendee>();
        attendee.HasOne(a => a.Gender).WithMany().HasForeignKey(a => a.GenderId)
            .OnDelete(DeleteBehavior.Restrict);
        attendee.HasOne(a => a.JobRole).WithMany().HasForeignKey(a => a.JobRoleId)
            .OnDelete(DeleteBehavior.Restrict);
        attendee.HasOne(a => a.ReferralSource).WithMany().HasForeignKey(a => a.ReferralSourceId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

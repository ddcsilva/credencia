using System.ComponentModel.DataAnnotations;

namespace ConferenceAttendees.Api.Data;

public class JobRole : BaseEntity, ICatalogItem
{
    [StringLength(50)]
    public string Name { get; set; } = null!;
}

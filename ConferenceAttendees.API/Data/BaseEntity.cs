namespace ConferenceAttendees.Api.Data;

public abstract class BaseEntity
{
    public Guid Id { get; set; }
}

public interface ICatalogItem
{
    string Name { get; set; }
}

using System.ComponentModel.DataAnnotations;
using ConferenceAttendees.Api.Data;

namespace ConferenceAttendees.Api.Contracts;

public sealed record AttendeeRequest
{
    [Required, StringLength(50)]
    public required string FirstName { get; init; }
    [Required, StringLength(50)]
    public required string LastName { get; init; }
    [Required, EmailAddress, StringLength(150)]
    public required string EmailAddress { get; init; }
    [Required, Phone, StringLength(14)]
    public required string PhoneNumber { get; init; }
    [Required, StringLength(150)]
    public required string CompanyName { get; init; }

    public required Guid GenderId { get; init; }
    public required Guid JobRoleId { get; init; }
    public required Guid ReferralSourceId { get; init; }
    public Guid? Id { get; init; }

    public Attendee ToEntity(Guid id = default) => new()
    {
        Id = id,
        FirstName = FirstName.Trim(),
        LastName = LastName.Trim(),
        EmailAddress = EmailAddress.Trim(),
        PhoneNumber = PhoneNumber.Trim(),
        CompanyName = CompanyName.Trim(),
        GenderId = GenderId,
        JobRoleId = JobRoleId,
        ReferralSourceId = ReferralSourceId
    };
}

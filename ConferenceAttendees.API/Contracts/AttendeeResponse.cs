using ConferenceAttendees.Api.Data;

namespace ConferenceAttendees.Api.Contracts;

public sealed record AttendeeResponse(
    Guid Id, string FirstName, string LastName, string EmailAddress, string PhoneNumber,
    string CompanyName, Guid GenderId, Guid JobRoleId, Guid ReferralSourceId)
{
    public static AttendeeResponse From(Attendee attendee) => new(
        attendee.Id, attendee.FirstName, attendee.LastName, attendee.EmailAddress,
        attendee.PhoneNumber, attendee.CompanyName, attendee.GenderId,
        attendee.JobRoleId, attendee.ReferralSourceId);
}

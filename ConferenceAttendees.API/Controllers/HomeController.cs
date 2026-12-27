using Microsoft.AspNetCore.Mvc;

namespace ConferenceAttendees.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HomeController : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Identifica a API")]
    public string Get() => "Conference Attendees API";
}

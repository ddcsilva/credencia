using System.ComponentModel.DataAnnotations;
using ConferenceAttendees.Api.Contracts;
using ConferenceAttendees.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AttendeesController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Lista participantes em ordem alfabética")]
    public async Task<ActionResult<IEnumerable<AttendeeResponse>>> List(
        CancellationToken ct, [Range(1, int.MaxValue)] int page = 1, [Range(1, 100)] int pageSize = 25)
    {
        var offset = (long)(page - 1) * pageSize;
        if (offset > int.MaxValue)
            return BadRequest();

        var attendees = await db.Attendees.AsNoTracking()
            .OrderBy(a => a.FirstName).ThenBy(a => a.LastName).ThenBy(a => a.Id)
            .Skip((int)offset).Take(pageSize)
            .Select(a => AttendeeResponse.From(a)).ToListAsync(ct);

        return Ok(attendees);
    }

    [HttpGet("{id}")]
    [EndpointSummary("Consulta um participante pelo identificador")]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AttendeeResponse>> Get(Guid id, CancellationToken ct)
    {
        var attendee = await db.Attendees.AsNoTracking().SingleOrDefaultAsync(a => a.Id == id, ct);
        return attendee is null ? NotFound() : AttendeeResponse.From(attendee);
    }

    [HttpPost]
    [EndpointSummary("Cadastra um participante")]
    [ProducesResponseType<AttendeeResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AttendeeResponse>> Create(AttendeeRequest request, CancellationToken ct)
    {
        await ValidateReferences(request, ct);
        if (request.Id is Guid id && id != Guid.Empty)
            ModelState.AddModelError(nameof(request.Id), "O identificador é gerado pelo servidor.");
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var attendee = request.ToEntity();
        db.Attendees.Add(attendee);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { attendee.Id }, AttendeeResponse.From(attendee));
    }

    [HttpPut("{id}")]
    [EndpointSummary("Atualiza o cadastro de um participante")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Update(Guid id, AttendeeRequest request, CancellationToken ct)
    {
        if (request.Id.HasValue && request.Id != id)
        {
            ModelState.AddModelError(nameof(request.Id), "O identificador deve coincidir com o da rota.");
            return ValidationProblem(ModelState);
        }

        var attendee = await db.Attendees.FindAsync([id], ct);
        if (attendee is null)
            return NotFound();

        await ValidateReferences(request, ct);
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        db.Entry(attendee).CurrentValues.SetValues(request.ToEntity(id));
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id}")]
    [EndpointSummary("Remove um participante")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var count = await db.Attendees.Where(a => a.Id == id).ExecuteDeleteAsync(ct);
        return count == 0 ? NotFound() : NoContent();
    }

    private async Task ValidateReferences(AttendeeRequest request, CancellationToken ct)
    {
        if (!await db.Genders.AnyAsync(g => g.Id == request.GenderId, ct))
            ModelState.AddModelError(nameof(request.GenderId), "Gênero não encontrado.");
        if (!await db.JobRoles.AnyAsync(j => j.Id == request.JobRoleId, ct))
            ModelState.AddModelError(nameof(request.JobRoleId), "Cargo não encontrado.");
        if (!await db.ReferralSources.AnyAsync(r => r.Id == request.ReferralSourceId, ct))
            ModelState.AddModelError(nameof(request.ReferralSourceId), "Origem de indicação não encontrada.");
    }
}

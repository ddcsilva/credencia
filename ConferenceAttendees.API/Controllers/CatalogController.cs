using ConferenceAttendees.Api.Contracts;
using ConferenceAttendees.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public abstract class CatalogController<T>(ApplicationDbContext db) : ControllerBase
    where T : BaseEntity, ICatalogItem, new()
{
    protected DbSet<Attendee> Attendees => db.Attendees;
    private readonly DbSet<T> items = db.Set<T>();

    protected abstract Task<bool> IsInUse(Guid id, CancellationToken ct);

    [HttpGet]
    [EndpointSummary("Lista as opções disponíveis")]
    public async Task<ActionResult<IEnumerable<CatalogItemResponse>>> List(CancellationToken ct) =>
        await items.AsNoTracking().OrderBy(item => item.Name).ThenBy(item => item.Id)
            .Select(item => new CatalogItemResponse(item.Id, item.Name)).ToListAsync(ct);

    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CatalogItemResponse>> Get(Guid id, CancellationToken ct)
    {
        var item = await items.FindAsync([id], ct);
        return item is null ? NotFound() : new CatalogItemResponse(item.Id, item.Name);
    }

    [HttpPost]
    [ProducesResponseType<CatalogItemResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CatalogItemResponse>> Create(CatalogItemRequest request, CancellationToken ct)
    {
        if (request.Id is Guid id && id != Guid.Empty)
        {
            ModelState.AddModelError(nameof(request.Id), "O identificador é gerado pelo servidor.");
            return ValidationProblem(ModelState);
        }

        var item = new T { Name = request.Name.Trim() };
        items.Add(item);
        await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get), new { item.Id }, new CatalogItemResponse(item.Id, item.Name));
    }

    [HttpPut("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Update(Guid id, CatalogItemRequest request, CancellationToken ct)
    {
        if (request.Id.HasValue && request.Id != id)
        {
            ModelState.AddModelError(nameof(request.Id), "O identificador deve coincidir com o da rota.");
            return ValidationProblem(ModelState);
        }

        var item = await items.FindAsync([id], ct);
        if (item is null)
            return NotFound();

        item.Name = request.Name.Trim();
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        if (await IsInUse(id, ct))
            return Problem(statusCode: 409, title: "Há participantes vinculados a esta opção.");

        var count = await items.Where(item => item.Id == id).ExecuteDeleteAsync(ct);
        return count == 0 ? NotFound() : NoContent();
    }
}

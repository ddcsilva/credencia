using Microsoft.AspNetCore.Diagnostics;
using Microsoft.Data.SqlClient;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace ConferenceAttendees.Api.Data;

// A concurrent request may change a relationship between validation and the write.
public sealed class DatabaseConflictHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is not DbUpdateConcurrencyException &&
            exception.GetBaseException() is not (SqlException { Number: 547 } or
                SqliteException { SqliteExtendedErrorCode: 787 or 1811 }))
        {
            return false;
        }

        await Results.Problem(statusCode: StatusCodes.Status409Conflict,
            title: "Os dados vinculados mudaram. Consulte o registro e tente novamente.")
            .ExecuteAsync(context);
        return true;
    }
}

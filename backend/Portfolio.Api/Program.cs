using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Data;
using Portfolio.Api.Models;

var builder = WebApplication.CreateBuilder(args);

var databasePath = builder.Configuration["Database:Path"]
    ?? Path.Combine(builder.Environment.ContentRootPath, "data", "portfolio.db");
var databaseDirectory = Path.GetDirectoryName(databasePath);
if (!string.IsNullOrWhiteSpace(databaseDirectory))
    Directory.CreateDirectory(databaseDirectory);

builder.Services.AddDbContext<PortfolioDbContext>(options =>
    options.UseSqlite($"Data Source={databasePath}"));

var configuredOrigins = builder.Configuration["Cors:AllowedOrigins"];
var allowedOrigins = (configuredOrigins ?? string.Empty)
    .Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

if (builder.Environment.IsDevelopment())
{
    allowedOrigins = allowedOrigins
        .Concat(["http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:3000"])
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToArray();
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        if (allowedOrigins.Length > 0)
            policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("contact", limiter =>
    {
        limiter.PermitLimit = 5;
        limiter.Window = TimeSpan.FromMinutes(10);
        limiter.QueueLimit = 0;
        limiter.AutoReplenishment = true;
    });
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<PortfolioDbContext>();
    await db.Database.EnsureCreatedAsync();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("Frontend");
app.UseRateLimiter();

app.MapGet("/health", () => Results.Ok(new { status = "healthy" }))
    .WithName("HealthCheck")
    .WithTags("Health");

app.MapPost("/api/contact", async (
    ContactRequest request,
    PortfolioDbContext db,
    CancellationToken cancellationToken) =>
{
    var message = new ContactMessage
    {
        Name = request.Name?.Trim() ?? string.Empty,
        Email = request.Email?.Trim() ?? string.Empty,
        Subject = request.Subject?.Trim() ?? string.Empty,
        Message = request.Message?.Trim() ?? string.Empty,
        CreatedAtUtc = DateTime.UtcNow
    };

    var validationResults = new List<System.ComponentModel.DataAnnotations.ValidationResult>();
    var validationContext = new System.ComponentModel.DataAnnotations.ValidationContext(message);
    if (!System.ComponentModel.DataAnnotations.Validator.TryValidateObject(
        message, validationContext, validationResults, validateAllProperties: true))
    {
        return Results.ValidationProblem(validationResults
            .Where(result => result.MemberNames.Any())
            .SelectMany(result => result.MemberNames.Select(member => new
            {
                Member = member,
                Error = result.ErrorMessage ?? "Valor inválido."
            }))
            .GroupBy(item => item.Member)
            .ToDictionary(group => group.Key, group => group.Select(item => item.Error).ToArray()));
    }

    db.ContactMessages.Add(message);
    await db.SaveChangesAsync(cancellationToken);

    return Results.Created("/api/contact", new
    {
        message = "Mensagem recebida com sucesso. Obrigado pelo contato!"
    });
})
    .WithName("SendContactMessage")
    .WithTags("Contact")
    .RequireRateLimiting("contact")
    .Produces(StatusCodes.Status201Created)
    .ProducesValidationProblem();

app.Run();

public sealed record ContactRequest(
    string Name,
    string Email,
    string Subject,
    string Message);

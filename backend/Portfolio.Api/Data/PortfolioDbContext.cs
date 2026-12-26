using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Models;

namespace Portfolio.Api.Data;

public sealed class PortfolioDbContext(DbContextOptions<PortfolioDbContext> options)
    : DbContext(options)
{
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ContactMessage>(entity =>
        {
            entity.HasKey(message => message.Id);
            entity.Property(message => message.Name).HasMaxLength(80).IsRequired();
            entity.Property(message => message.Email).HasMaxLength(160).IsRequired();
            entity.Property(message => message.Subject).HasMaxLength(120).IsRequired();
            entity.Property(message => message.Message).HasMaxLength(2000).IsRequired();
            entity.HasIndex(message => message.CreatedAtUtc);
        });
    }
}


using BankingApp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace BankingApp.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // Database tables
    public DbSet<User> Users => Set<User>();
    public DbSet<CustomerProfile> CustomerProfiles => Set<CustomerProfile>();
    public DbSet<BankingProduct> BankingProducts => Set<BankingProduct>();
    public DbSet<Application> Applications => Set<Application>();
    public DbSet<KycDocument> KYCDocuments => Set<KycDocument>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();
    public DbSet<SupportTicketMessage> SupportTicketMessages =>
        Set<SupportTicketMessage>();
    public DbSet<AiResponse> AIResponses => Set<AiResponse>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User - CustomerProfile (one-to-one)
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<User>()
            .HasOne(u => u.Profile)
            .WithOne(p => p.User)
            .HasForeignKey<CustomerProfile>(p => p.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<CustomerProfile>()
            .HasIndex(p => p.UserId)
            .IsUnique();

        // BankingProduct - Application (one-to-many)
        modelBuilder.Entity<BankingProduct>()
            .HasIndex(p => p.ProductCode)
            .IsUnique();

        modelBuilder.Entity<Application>()
            .HasOne(a => a.BankingProduct)
            .WithMany(p => p.Applications)
            .HasForeignKey(a => a.ProductId)
            .OnDelete(DeleteBehavior.NoAction);

        // User - Application (one-to-many)
        modelBuilder.Entity<Application>()
            .HasOne(a => a.User)
            .WithMany()
            .HasForeignKey(a => a.UserId)
            .OnDelete(DeleteBehavior.NoAction);

        // User - KYC Document (one-to-many)
        modelBuilder.Entity<KycDocument>()
            .HasOne(k => k.User)
            .WithMany()
            .HasForeignKey(k => k.UserId)
            .OnDelete(DeleteBehavior.NoAction);

        // Application - KYC Document (one-to-many, optional)
        modelBuilder.Entity<KycDocument>()
            .HasOne(k => k.Application)
            .WithMany()
            .HasForeignKey(k => k.ApplicationId)
            .OnDelete(DeleteBehavior.NoAction);

        // User - Notification (one-to-many)
        modelBuilder.Entity<Notification>()
            .HasOne(n => n.User)
            .WithMany()
            .HasForeignKey(n => n.UserId)
            .OnDelete(DeleteBehavior.NoAction);

        // Application - Notification (one-to-many, optional)
        modelBuilder.Entity<Notification>()
            .HasOne(n => n.Application)
            .WithMany()
            .HasForeignKey(n => n.ApplicationId)
            .OnDelete(DeleteBehavior.NoAction);

        // User - SupportTicket (customer relationship)
        modelBuilder.Entity<SupportTicket>()
            .HasOne(t => t.User)
            .WithMany()
            .HasForeignKey(t => t.UserId)
            .OnDelete(DeleteBehavior.NoAction);

        // User - SupportTicket (assigned agent relationship)
        modelBuilder.Entity<SupportTicket>()
            .HasOne(t => t.AssignedAgent)
            .WithMany()
            .HasForeignKey(t => t.AssignedAgentId)
            .OnDelete(DeleteBehavior.NoAction);

        // Application - SupportTicket (optional)
        modelBuilder.Entity<SupportTicket>()
            .HasOne(t => t.Application)
            .WithMany()
            .HasForeignKey(t => t.ApplicationId)
            .OnDelete(DeleteBehavior.NoAction);

        // SupportTicket - AIResponse (one-to-many)
        modelBuilder.Entity<AiResponse>()
            .HasOne(a => a.SupportTicket)
            .WithMany(t => t.AIResponses)
            .HasForeignKey(a => a.TicketId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SupportTicketMessage>()
            .HasOne(m => m.SupportTicket)
            .WithMany(t => t.Messages)
            .HasForeignKey(m => m.TicketId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SupportTicketMessage>()
            .HasOne(m => m.SenderAgent)
            .WithMany()
            .HasForeignKey(m => m.SenderAgentId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}

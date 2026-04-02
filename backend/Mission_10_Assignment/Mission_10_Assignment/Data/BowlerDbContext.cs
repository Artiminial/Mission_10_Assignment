using Microsoft.EntityFrameworkCore;

namespace Mission_10_Assignment.Data
{
    public class BowlerDbContext : DbContext
    {
        public BowlerDbContext(DbContextOptions<BowlerDbContext> options) : base(options)
        {
        }

        public DbSet<Bowlers> Bowlers { get; set; }
        public DbSet<Teams> Teams { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Bowlers>()
                .HasOne(b => b.Team)
                .WithMany()
                .HasForeignKey(b => b.TeamId);
        }
    }
}

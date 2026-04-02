using System.ComponentModel.DataAnnotations;

namespace Mission_10_Assignment.Data
{
    public class Bowlers
    {
        [Key]
        public int BowlerId { get; set; }

        [Required]
        public string BowlerFirstName { get; set; }

        public string? BowlerMiddleInit { get; set; }

        [Required]
        public string BowlerLastName { get; set; }

        public int TeamId { get; set; }
        public Teams Team { get; set; } = null!;

        public string? BowlerAddress { get; set; }

        public string? BowlerCity { get; set; }

        public string? BowlerState { get; set; }

        public string? BowlerZip { get; set; }

        public string? BowlerPhoneNumber { get; set; }

    }
}

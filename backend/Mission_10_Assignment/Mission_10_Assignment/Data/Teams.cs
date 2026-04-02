using System.ComponentModel.DataAnnotations;

namespace Mission_10_Assignment.Data
{
    public class Teams
    {
        [Key]
        public int TeamId { get; set; }

        [Required]
        public string TeamName { get; set; } = string.Empty;

        public int? CaptainId { get; set; }
    }
}

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mission_10_Assignment.Data;

namespace Mission_10_Assignment.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BowlerController : ControllerBase
    {
        private readonly BowlerDbContext _context;

        public BowlerController(BowlerDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Bowlers>>> GetBowlers()
        {
            var bowlers = await _context.Bowlers
                .Include(b => b.Team)
                .Where(b => b.Team!.TeamName == "Marlins" || b.Team!.TeamName == "Sharks")
                .ToListAsync();

            return Ok(bowlers);
        }
    }
}

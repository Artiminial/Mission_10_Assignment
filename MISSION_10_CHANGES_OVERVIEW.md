# Mission 10 Assignment - Code Changes Overview

This document provides a step-by-step refresher of all changes made to fulfill the Bowling League assignment requirements. Each change follows the layout: file location, code diff, assignment fulfillment, simple breakdown, and detailed breakdown.

---

## Assignment Requirements (Reference)

- Build a website listing bowler info from the Bowling League Database
- ASP.NET API consumed by React app
- Display: Bowler Name (First, Middle, Last), Team Name, Address, City, State, Zip, Phone Number
- Heading component describing the page
- Table component listing bowlers
- Both components used in App.tsx
- **Filter: Only Marlins and Sharks teams**

---

## Change 1: Teams Entity (NEW FILE)

### File Location
`backend/Mission_10_Assignment/Mission_10_Assignment/Data/Teams.cs`

### Code (New File - All Green)

```csharp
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
```

### Assignment Fulfillment
The database has Bowlers and Teams in separate tables. The assignment requires displaying **Team Name**. This entity maps to the `Teams` table so we can join Bowlers with Teams and show the team name.

### Simple Breakdown
A `Teams` class represents one row in the Teams table. It has an ID, a name, and an optional captain ID. Entity Framework uses this to read team data from the database.

### Detailed Breakdown
`Teams` is an EF Core entity that maps to the existing `Teams` table in the Bowling League database. `[Key]` marks `TeamId` as the primary key. `[Required]` enforces that `TeamName` is non-null. `CaptainId` is nullable (`int?`) because not every team has a captain. The `= string.Empty` initializer satisfies C# nullable reference types. This entity is required because Bowlers reference Teams via `TeamId`; we need the Teams entity to perform joins and retrieve team names.

---

## Change 2: Bowlers Entity (MODIFIED)

### File Location
`backend/Mission_10_Assignment/Mission_10_Assignment/Data/Bowlers.cs`

### Code Changes (Red = Removed, Green = Added)

```diff
         [Required]
         public string BowlerLastName { get; set; }

-        [Required]
-        public string TeamName { get; set; } /*in a different table (Teams connected via TeamID) */
+        public int TeamId { get; set; }
+        public Teams Team { get; set; } = null!;

         public string? BowlerAddress { get; set; }
```

### Assignment Fulfillment
The real database stores `TeamID` on Bowlers, not `TeamName`. This change aligns the model with the database so we can join Bowlers and Teams and display the team name from the Teams table.

### Simple Breakdown
`TeamName` was removed because it does not exist in the database. `TeamId` and `Team` were added so each bowler points to a team. The `Team` property lets EF load the related team in one query.

### Detailed Breakdown
The Bowling League database uses a normalized schema: `Bowlers` has `TeamID` (foreign key) and `Teams` has `TeamID` and `TeamName`. The old model assumed a denormalized `TeamName` column on Bowlers. Replacing it with `TeamId` and `Team` creates a proper one-to-many relationship (many bowlers per team). The `Team` navigation property enables EF Core's `Include(b => b.Team)` to load team data with bowlers in a single query, avoiding N+1 queries. The `= null!` tells the compiler we will always set `Team` when loading from the database.

---

## Change 3: BowlerDbContext (MODIFIED)

### File Location
`backend/Mission_10_Assignment/Mission_10_Assignment/Data/BowlerDbContext.cs`

### Code Changes (Red = Removed, Green = Added)

```diff
- using Microsoft.EntityFrameworkCore;
- using System.Security.Cryptography.X509Certificates;
+ using Microsoft.EntityFrameworkCore;

 namespace Mission_10_Assignment.Data
 {
     public class BowlerDbContext : DbContext
     {
         public BowlerDbContext(DbContextOptions<BowlerDbContext> options) : base(options)
         {
         }

         public DbSet<Bowlers> Bowlers { get; set; }
+        public DbSet<Teams> Teams { get; set; }
+
+        protected override void OnModelCreating(ModelBuilder modelBuilder)
+        {
+            modelBuilder.Entity<Bowlers>()
+                .HasOne(b => b.Team)
+                .WithMany()
+                .HasForeignKey(b => b.TeamId);
+        }
     }
 }
```

### Assignment Fulfillment
Adding `DbSet<Teams>` and the relationship configuration lets EF Core query both Bowlers and Teams together. Without this, we could not join the tables or filter by team name.

### Simple Breakdown
`DbSet<Teams>` exposes the Teams table for queries. `OnModelCreating` tells EF that each Bowler has one Team and each Team has many Bowlers, linked by `TeamId`.

### Detailed Breakdown
`DbSet<Teams>` registers the Teams entity so EF can query it. The `OnModelCreating` override configures the relationship: `HasOne(b => b.Team)` means each Bowler has one Team; `WithMany()` means a Team can have many Bowlers (no inverse collection is needed); `HasForeignKey(b => b.TeamId)` sets the foreign key. This lets EF generate correct JOINs when using `Include(b => b.Team)`. The unused `X509Certificates` import was removed.

---

## Change 4: BowlerController (NEW FILE)

### File Location
`backend/Mission_10_Assignment/Mission_10_Assignment/Controllers/BowlerController.cs`

### Code (New File - All Green)

```csharp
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
```

### Assignment Fulfillment
This controller exposes the bowler data to the React app and applies the required filter: only Marlins and Sharks. It also loads Team data so the frontend can display team names.

### Simple Breakdown
The controller defines a `GET /api/bowler` endpoint. It loads bowlers with their teams, keeps only Marlins and Sharks, and returns them as JSON for the React app.

### Detailed Breakdown
`[ApiController]` and `[Route("api/[controller]")]` make this an API controller at `/api/bowler`. `BowlerDbContext` is injected for database access. `Include(b => b.Team)` loads the related Team for each Bowler in one query (eager loading). `Where(b => b.Team!.TeamName == "Marlins" || b.Team!.TeamName == "Sharks")` filters to the two required teams. The `!` after `Team` tells the compiler that Team is non-null after the Include. `ToListAsync()` runs the query asynchronously. `Ok(bowlers)` returns HTTP 200 with JSON. ASP.NET Core serializes with camelCase by default, matching the frontend's expected property names.

---

## Change 5: Program.cs - CORS (MODIFIED)

### File Location
`backend/Mission_10_Assignment/Mission_10_Assignment/Program.cs`

### Code Changes (Red = Removed, Green = Added)

```diff
 builder.Services.AddControllers();
-builder.Services.AddOpenApi();
+builder.Services.AddOpenApi();
+builder.Services.AddCors();


 builder.Services.AddDbContext<BowlerDbContext>(options =>
 options.UseSqlite(builder.Configuration.GetConnectionString("BallConnection")));

 var app = builder.Build();

 // Configure the HTTP request pipeline.
 if (app.Environment.IsDevelopment())
 {
     app.MapOpenApi();
 }

 app.UseHttpsRedirection();
+app.UseCors(policy => policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
 app.UseAuthorization();
```

### Assignment Fulfillment
The React app runs on a different port (5173) than the API (5264). Browsers block cross-origin requests by default. CORS allows the frontend to call the API and receive bowler data.

### Simple Breakdown
`AddCors()` registers CORS support. `UseCors(...)` enables it in the pipeline. `AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()` permits requests from any origin (e.g., localhost:5173) so the React app can fetch from the API.

### Detailed Breakdown
Browsers enforce the Same-Origin Policy: a page on `http://localhost:5173` cannot call `http://localhost:5264` unless the server sends CORS headers. `AddCors()` adds the CORS services to DI. `UseCors()` adds the CORS middleware to the request pipeline. The policy `AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()` sends `Access-Control-Allow-Origin: *` and related headers, allowing any origin, HTTP method, and header. This is acceptable for local development; production would typically restrict origins. The middleware must run before `UseAuthorization()` so preflight OPTIONS requests are handled correctly.

---

## Change 6: Heading Component (NEW FILE)

### File Location
`frontend/src/Heading.tsx`

### Code (New File - All Green)

```tsx
function Heading() {
  return (
    <h1>Bowling League - Marlins & Sharks</h1>
  )
}

export default Heading
```

### Assignment Fulfillment
The assignment requires a heading component that describes what the page is about. This component provides that heading.

### Simple Breakdown
A React component that renders an `<h1>` with the page title. It is exported so `App.tsx` can import and use it.

### Detailed Breakdown
A functional React component with no props or state. It returns JSX: a single `<h1>` element. The text "Bowling League - Marlins & Sharks" describes the page (bowler list for those two teams). `export default Heading` makes it the default export for `import Heading from './Heading'`. This satisfies the requirement for a reusable heading component.

---

## Change 7: BowlerTable Component (NEW FILE)

### File Location
`frontend/src/BowlerTable.tsx`

### Code (New File - All Green)

```tsx
interface Team {
  teamId: number
  teamName: string
}

interface Bowler {
  bowlerId: number
  bowlerFirstName: string
  bowlerMiddleInit: string | null
  bowlerLastName: string
  teamId: number
  team: Team
  bowlerAddress: string | null
  bowlerCity: string | null
  bowlerState: string | null
  bowlerZip: string | null
  bowlerPhoneNumber: string | null
}

interface BowlerTableProps {
  bowlers: Bowler[]
}

function BowlerTable({ bowlers }: BowlerTableProps) {
  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Team Name</th>
          <th>Address</th>
          <th>City</th>
          <th>State</th>
          <th>Zip</th>
          <th>Phone Number</th>
        </tr>
      </thead>
      <tbody>
        {bowlers.map((bowler) => (
          <tr key={bowler.bowlerId}>
            <td>
              {bowler.bowlerFirstName} {bowler.bowlerMiddleInit ? bowler.bowlerMiddleInit + '. ' : ''}{bowler.bowlerLastName}
            </td>
            <td>{bowler.team.teamName}</td>
            <td>{bowler.bowlerAddress ?? ''}</td>
            <td>{bowler.bowlerCity ?? ''}</td>
            <td>{bowler.bowlerState ?? ''}</td>
            <td>{bowler.bowlerZip ?? ''}</td>
            <td>{bowler.bowlerPhoneNumber ?? ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default BowlerTable
```

### Assignment Fulfillment
The assignment requires a table component that lists bowlers with Name (First, Middle, Last), Team Name, Address, City, State, Zip, and Phone Number. This component renders that table.

### Simple Breakdown
`BowlerTable` receives an array of bowlers and renders an HTML table. Each row shows one bowler's data. The name is built from first, middle initial (if present), and last name. `?? ''` handles null values.

### Detailed Breakdown
The `Team` and `Bowler` interfaces match the API response shape (camelCase). `BowlerTableProps` defines the component's props: `bowlers: Bowler[]`. The table has seven columns matching the assignment. `bowlers.map` creates one row per bowler. `key={bowler.bowlerId}` gives React a stable key for list rendering. The name cell: `{bowler.bowlerFirstName} {bowler.bowlerMiddleInit ? bowler.bowlerMiddleInit + '. ' : ''}{bowler.bowlerLastName}` formats "First M. Last" or "First Last" when middle is null. `bowler.team.teamName` uses the nested Team from the API. `?? ''` (nullish coalescing) converts null to empty string.

---

## Change 8: App.tsx (MODIFIED)

### File Location
`frontend/src/App.tsx`

### Code Changes (Red = Removed, Green = Added)

```diff
- import { useState } from 'react'
- import reactLogo from './assets/react.svg'
- import viteLogo from './assets/vite.svg'
- import heroImg from './assets/hero.png'
+ import { useState, useEffect } from 'react'
+ import Heading from './Heading'
+ import BowlerTable from './BowlerTable'
  import './App.css'

  function App() {
-   const [count, setCount] = useState(0)
+   const [bowlers, setBowlers] = useState<Bowler[]>([])
+
+   useEffect(() => {
+     fetch('/api/bowler')
+       .then((res) => res.json())
+       .then((data) => setBowlers(data))
+   }, [])

    return (
      <>
-       <section id="center">
-         <div className="hero">
-           ... (entire default Vite template removed)
-       </section>
-       ...
+       <Heading />
+       <BowlerTable bowlers={bowlers} />
+     </>
    )
  }
```

*(The full App.tsx also includes the `Team` and `Bowler` interfaces; those are new additions.)*

### Assignment Fulfillment
App.tsx is the main component. It must use the Heading and BowlerTable components and display bowler data. This change fetches data from the API, stores it in state, and passes it to BowlerTable.

### Simple Breakdown
App fetches bowlers from `/api/bowler` when the page loads, stores them in state, and renders the Heading and BowlerTable with that data.

### Detailed Breakdown
`useState<Bowler[]>([])` holds the bowler list; it starts empty. `useEffect` runs after the first render. The empty dependency array `[]` means it runs once on mount. `fetch('/api/bowler')` calls the API (proxied by Vite to the backend). `.then((res) => res.json())` parses the JSON. `.then((data) => setBowlers(data))` updates state, triggering a re-render. `Heading` and `BowlerTable` are rendered; `bowlers` is passed to BowlerTable. The Vite proxy forwards `/api` to `http://localhost:5264`, so the same-origin fetch works during development.

---

## Change 9: App.css - Table Styling (MODIFIED)

### File Location
`frontend/src/App.css`

### Code Changes (Red = Removed, Green = Added)

```diff
+ table {
+   border-collapse: collapse;
+   width: 100%;
+   margin-top: 1rem;
+ }
+
+ table th,
+ table td {
+   border: 1px solid var(--border);
+   padding: 0.5rem 0.75rem;
+   text-align: left;
+ }
+
+ table th {
+   background: var(--social-bg);
+ }
+
  .counter {
```

### Assignment Fulfillment
The assignment requires a table that lists bowlers. These styles make the table readable with borders, padding, and header styling.

### Simple Breakdown
CSS rules for the table: collapse borders, full width, padding, and a background on header cells so the table is easy to read.

### Detailed Breakdown
`border-collapse: collapse` merges adjacent borders. `width: 100%` makes the table span the container. `var(--border)` and `var(--social-bg)` use existing theme variables for consistency. `padding` adds space in cells. `text-align: left` aligns text. `table th` gives the header row a distinct background.

---

## Change 10: Vite Proxy (MODIFIED)

### File Location
`frontend/vite.config.ts`

### Code Changes (Red = Removed, Green = Added)

```diff
 export default defineConfig({
   plugins: [react()],
+  server: {
+    proxy: {
+      '/api': 'http://localhost:5264',
+    },
+  },
 })
```

### Assignment Fulfillment
The React app runs on port 5173; the API runs on 5264. The proxy lets the frontend use `fetch('/api/bowler')` and have the request forwarded to the backend.

### Simple Breakdown
The Vite dev server proxies requests to `/api` to the backend at `http://localhost:5264`. So `fetch('/api/bowler')` goes to the API without CORS issues.

### Detailed Breakdown
The `server.proxy` option configures Vite's dev server. When the browser requests `http://localhost:5173/api/bowler`, Vite forwards it to `http://localhost:5264/api/bowler`. The browser sees a same-origin request, so no CORS preflight is needed. The backend must be running on 5264 for this to work. This matches the port in `launchSettings.json` (`applicationUrl: "http://localhost:5264"`).

---

## Change 11: Migrations Removed (DELETED FILES)

### File Location
`backend/Mission_10_Assignment/Mission_10_Assignment/Migrations/`

### Files Deleted
- `20260314035102_First.cs`
- `20260314035102_First.Designer.cs`
- `BowlerDbContextModelSnapshot.cs`

### What Was Removed
The original migration created a `Bowlers` table with a `TeamName` column. The actual Bowling League database has `Bowlers` with `TeamID` and a separate `Teams` table. The migration did not match the real schema.

### Assignment Fulfillment
Removing the migration lets the app use the existing database as-is. The models now match the real schema, so we can query Bowlers and Teams correctly.

### Simple Breakdown
The old migration described the wrong schema. Deleting it prevents EF from trying to change the database. The app now uses the existing BowlingLeague.sqlite file without running migrations.

### Detailed Breakdown
EF Core migrations record schema changes. The original migration would create a Bowlers table with TeamName. The provided database already has Bowlers (with TeamID) and Teams. Running that migration would fail or overwrite data. By removing the migration, we avoid `Database.Migrate()` applying incorrect changes. The app connects to the existing database and uses the updated models (Bowlers + Teams) that match the real schema. No migration is needed because we are mapping to an existing database, not creating a new one.

---

## Summary: File Checklist

| Action | File Path |
|--------|-----------|
| **Created** | `backend/.../Data/Teams.cs` |
| **Modified** | `backend/.../Data/Bowlers.cs` |
| **Modified** | `backend/.../Data/BowlerDbContext.cs` |
| **Created** | `backend/.../Controllers/BowlerController.cs` |
| **Modified** | `backend/.../Program.cs` |
| **Deleted** | `backend/.../Migrations/20260314035102_First.cs` |
| **Deleted** | `backend/.../Migrations/20260314035102_First.Designer.cs` |
| **Deleted** | `backend/.../Migrations/BowlerDbContextModelSnapshot.cs` |
| **Created** | `frontend/src/Heading.tsx` |
| **Created** | `frontend/src/BowlerTable.tsx` |
| **Modified** | `frontend/src/App.tsx` |
| **Modified** | `frontend/src/App.css` |
| **Modified** | `frontend/vite.config.ts` |

---

## How to Run

1. **Backend:** `cd backend/Mission_10_Assignment/Mission_10_Assignment` → `dotnet run`
2. **Frontend:** `cd frontend` → `npm run dev`
3. Open http://localhost:5173 in your browser

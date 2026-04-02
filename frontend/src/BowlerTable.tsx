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

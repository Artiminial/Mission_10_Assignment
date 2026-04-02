import { useState, useEffect } from 'react'
import Heading from './Heading'
import BowlerTable from './BowlerTable'
import './App.css'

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

function App() {
  const [bowlers, setBowlers] = useState<Bowler[]>([])

  useEffect(() => {
    fetch('/api/bowler')
      .then((res) => res.json())
      .then((data) => setBowlers(data))
  }, [])

  return (
    <>
      <Heading />
      <BowlerTable bowlers={bowlers} />
    </>
  )
}

export default App

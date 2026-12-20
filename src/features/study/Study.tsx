import { useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import type { Session } from '../../data/model'
import { StudySetup } from './StudySetup'
import { StudyPlayer } from './StudyPlayer'

// Hand the initial draw across the route change without writing it to browser history.
export function Study() {
  const { id } = useParams()
  const { state } = useLocation()
  const [draw, setDraw] = useState<Session>()
  // Reloading a temporary run returns to its setup, with no stale queue to resume.
  if (id && draw?.id !== id && typeof state?.freeSetup === 'string') {
    return <Navigate replace to={{ pathname: '/study', search: state.freeSetup }} />
  }
  return id
    ? <StudyPlayer key={id} initialReview={draw?.id === id ? draw : undefined} />
    : <StudySetup onFreeReview={setDraw} />
}

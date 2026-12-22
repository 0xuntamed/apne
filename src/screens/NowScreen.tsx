import { useLiveQuery } from 'dexie-react-hooks'
import { Navigate } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { useToday } from '@/app/useToday'
import { Page } from '@/components/Page'
import { getMeta, META, repo } from '@/db'
import { currentMoment } from '@/domain/moment'
import { DayScreen } from './moments/DayScreen'
import { EveScreen } from './moments/EveScreen'
import { RoomScreen } from './moments/RoomScreen'
import { WelcomeScreen } from './WelcomeScreen'

/** The opening page: whatever suits today. */
export function NowScreen() {
  const { loading, me } = useData()
  const now = useToday()
  const state = useLiveQuery(async () => ({
    visits: await repo.visits.listVisits(),
    notNow: await getMeta<string>(META.notNow),
  }), [])

  if (loading || !state) return <Page />
  if (!me) return <WelcomeScreen />

  const moment = currentMoment(state.visits, now)
  if (moment.kind === 'eve') return <EveScreen visit={moment.visit} />
  if (moment.kind === 'room') return <RoomScreen visit={moment.visit} />
  if (moment.kind === 'home' && state.notNow !== now)
    return <Navigate to={`/visit/${moment.visit.id}/home`} replace />
  return <DayScreen visits={state.visits} />
}

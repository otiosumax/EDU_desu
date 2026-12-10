import { useParams } from 'react-router'
import { ScheduleScreen } from '../features/schedule/ScheduleScreen'

export default function ProgramSchedule() {
  const { id } = useParams()
  return <ScheduleScreen programId={id ?? ''} />
}

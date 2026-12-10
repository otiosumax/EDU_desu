import { useParams } from 'react-router'
import { StructureScreen } from '../features/structure/StructureScreen'

export default function ProgramStructure() {
  const { id } = useParams()
  return <StructureScreen programId={id ?? ''} />
}

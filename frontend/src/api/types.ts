export type Role = 'admin' | 'viewer'

export interface SessionUser {
  id: string
  login: string
  role: Role
  expiresAt: string
}

export interface HealthResponse {
  status: string
}

export type VersionState = 'draft' | 'approved' | 'archived'

export interface VersionRef {
  state: VersionState
  updatedAt: string
}

export interface Program {
  id: string
  title: string
  direction: string
  year: number
  structure: VersionRef | null
  schedule: VersionRef | null
  updatedAt: string
}

export interface ProgramList {
  items: Program[]
  total: number
  page: number
  limit: number
}

export interface ProgramInput {
  title: string
  direction: string
  year: number
}

export type CatalogKind = 'disciplines' | 'teachers' | 'groups' | 'rooms' | 'time-slots'

export type CatalogValue = string | number | string[]

export interface CatalogItem {
  id: string
  [key: string]: CatalogValue
}

export interface JobError {
  row: number
  column: string
  message: string
}

export interface JobResult {
  rows: number
  imported: number
  errors: JobError[]
}

export type JobStatus = 'queued' | 'running' | 'done' | 'failed'

export interface Job<T = JobResult> {
  id: string
  status: JobStatus
  result?: T
  message?: string
}

export type LoadType = 'lecture' | 'seminar' | 'practice'

export interface PlanHours {
  lecture: number
  seminar: number
  practice: number
  independent: number
}

export interface Topic {
  id: string
  name: string
  weight: number
  lecture: number
  seminar: number
  practice: number
  independent: number
  hours: number
}

export interface Discipline {
  id: string
  name: string
  code: string
  plan: PlanHours
  topics: Topic[]
}

export interface StructureWarning {
  id: string
  severity: 'hard' | 'soft'
  disciplineId: string | null
  topicId: string | null
  text: string
}

export interface StructureVersion {
  id: string
  programId: string
  state: 'draft' | 'approved' | 'archived'
  updatedAt: string
  disciplines: Discipline[]
  warnings: StructureWarning[]
}

export interface TopicPatch {
  id: string
  weight: number
  lecture: number
  seminar: number
  practice: number
}

export interface DisciplinePatch {
  id: string
  topics: TopicPatch[]
}

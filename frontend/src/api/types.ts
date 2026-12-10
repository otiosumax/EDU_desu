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

export type TopicSource = 'program' | 'model' | 'manual'

export interface Topic {
  id: string
  name: string
  weight: number
  lecture: number
  seminar: number
  practice: number
  independent: number
  hours: number
  source: TopicSource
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

export interface ProposalTopic {
  topicId: string
  weight: number
  rationale: string
}

export interface Proposal {
  id: string
  disciplineId: string
  model: string
  promptVersion: string
  remark: string | null
  createdAt: string
  topics: ProposalTopic[]
}

export interface StructureVersion {
  id: string
  programId: string
  state: 'draft' | 'approved' | 'archived'
  updatedAt: string
  disciplines: Discipline[]
  warnings: StructureWarning[]
  proposals: Proposal[]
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

export type WeekParity = 'odd' | 'even'
export type ScheduleDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'
export type LessonKind = 'lecture' | 'seminar' | 'practice'
export type SolverStatus = 'optimal' | 'feasible' | 'infeasible' | 'unknown'

export interface Assignment {
  id: string
  disciplineId: string
  disciplineName: string
  topicName: string
  kind: LessonKind
  groupIds: string[]
  groupNames: string[]
  teacherId: string
  teacherName: string
  roomId: string | null
  roomName: string | null
  week: WeekParity
  day: ScheduleDay
  slot: number
  pinned: boolean
}

export interface UnplacedLesson {
  id: string
  disciplineName: string
  topicName: string
  kind: LessonKind
  groupNames: string[]
  reason: string
}

export interface ScheduleWarning {
  id: string
  severity: 'hard' | 'soft'
  text: string
  assignmentId: string | null
}

export interface ScheduleVersion {
  id: string
  programId: string
  structureId: string
  state: 'draft' | 'approved' | 'archived'
  status: SolverStatus
  updatedAt: string
  assignments: Assignment[]
  unplaced: UnplacedLesson[]
  warnings: ScheduleWarning[]
}

export interface ScheduleCell {
  day: ScheduleDay
  slot: number
}

export interface ScheduleRule {
  kind: 'teacher_unavailable'
  teacherId: string
  teacherName: string
  day: ScheduleDay
  slot: number
}

export interface RemarkResult {
  text: string
  rule: ScheduleRule | null
  reason?: string
}

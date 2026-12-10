import type { JobStatus } from '../api/types'

/**
 * Фоновые задачи для моков. Задача «работает» по времени: queued → running → done,
 * а результат и побочный эффект появляются один раз, при первом опросе после порога.
 */
interface JobRecord {
  id: string
  startedAt: number
  threshold: number
  run?: () => unknown
  result?: unknown
  failed?: string
  settled: boolean
}

const jobs = new Map<string, JobRecord>()
let sequence = 0

export function startJob(options: { run?: () => unknown; thresholdMs?: number }): string {
  const id = `job-${++sequence}`
  jobs.set(id, {
    id,
    startedAt: Date.now(),
    threshold: options.thresholdMs ?? 1800,
    run: options.run,
    result: undefined,
    settled: false,
  })
  return id
}

export interface JobSnapshot {
  id: string
  status: JobStatus
  result?: unknown
  message?: string
}

export function pollJob(id: string): JobSnapshot | null {
  const job = jobs.get(id)
  if (!job) return null

  const elapsed = Date.now() - job.startedAt
  if (elapsed < 500) return { id: job.id, status: 'queued' }
  if (elapsed < job.threshold) return { id: job.id, status: 'running' }

  if (!job.settled) {
    job.settled = true
    try {
      job.result = job.run?.()
    } catch (error) {
      job.failed = error instanceof Error ? error.message : 'job failed'
    }
  }

  if (job.failed) return { id: job.id, status: 'failed', message: job.failed }
  return { id: job.id, status: 'done', result: job.result }
}

export function resetJobs() {
  jobs.clear()
  sequence = 0
}

import { delay, http, HttpResponse } from 'msw'
import type { Discipline, DisciplinePatch, Proposal, StructureVersion } from '../api/types'
import { applyProposal, buildDiscipline, computeWarnings, redistributeDiscipline, topicHours } from '../domain/structure'
import { plans } from './plans'
import { startJob } from './jobs'
import { programs } from './programs'

const versions = new Map<string, StructureVersion>()
let sequence = 0
let proposalSequence = 0

const reasons = [
  'тема опирается на предыдущую и требует разбора на семинаре',
  'ключевая тема модуля, вес выше среднего',
  'материал обзорный, хватает одной пары',
  'тема практическая, нужен тренажёр на занятии',
]

/** Ответ модели: веса по темам и обоснование. Мок детерминирован, кроме замечания. */
function propose(discipline: Discipline, remark: string | null): Proposal {
  const topics = discipline.topics.map((topic, index) => {
    const stem = topic.name.toLowerCase().slice(0, 4)
    const named = remark ? remark.toLowerCase().includes(stem) : false
    const weight = remark
      ? named
        ? topic.weight + 2
        : topic.weight
      : Math.max(1, topic.weight + (index % 2 === 0 ? 1 : 0))

    const rationale = remark
      ? named
        ? `Тема упомянута в замечании: вес увеличен до ${weight}.`
        : `Замечание тему не касается: вес остаётся ${weight}.`
      : `«${topic.name}»: ${reasons[index % reasons.length]}.`

    return { topicId: topic.id, weight: Math.max(1, weight), rationale }
  })

  return {
    id: `pr-${++proposalSequence}`,
    disciplineId: discipline.id,
    model: 'deepseek-v4.1-flash',
    promptVersion: 'v3',
    remark,
    createdAt: new Date().toISOString(),
    topics,
  }
}

function syncProgram(programId: string, version: StructureVersion) {
  const program = programs.find((entry) => entry.id === programId)
  if (!program) return
  program.structure = { state: version.state, updatedAt: version.updatedAt }
  program.updatedAt = version.updatedAt
}

function makeVersion(programId: string): StructureVersion {
  const plan = plans[programId]
  if (!plan) throw new Error('plan is missing')

  const disciplines = plan.map(buildDiscipline)
  return {
    id: `st-${++sequence}`,
    programId,
    state: 'draft',
    updatedAt: new Date().toISOString(),
    disciplines,
    warnings: computeWarnings(disciplines),
    proposals: [],
  }
}

// Демо-состояния: p-1 утверждена, p-3 — черновик с ручной правкой и нарушением.
function seed() {
  const approved = makeVersion('p-1')
  approved.state = 'approved'
  approved.updatedAt = '2026-12-08T10:20:00Z'
  versions.set('p-1', approved)

  const business = makeVersion('p-6')
  business.state = 'approved'
  business.updatedAt = '2026-12-01T08:15:00Z'
  versions.set('p-6', business)

  const draft = makeVersion('p-3')
  draft.updatedAt = '2026-12-09T18:12:00Z'
  const topic = draft.disciplines[0].topics[0]
  topic.lecture = Math.max(0, topic.lecture - 1)
  topic.hours = topicHours(topic)
  draft.warnings = computeWarnings(draft.disciplines)
  versions.set('p-3', draft)
}
seed()

function findByVersion(id: string): StructureVersion | undefined {
  for (const version of versions.values()) {
    if (version.id === id) return version
  }
  return undefined
}

export const structureById = (id: string) => findByVersion(id)
export const structureByProgram = (programId: string) => versions.get(programId)

function applyPatches(disciplines: Discipline[], patches: DisciplinePatch[]) {
  for (const patch of patches) {
    const discipline = disciplines.find((entry) => entry.id === patch.id)
    if (!discipline) continue
    for (const topicPatch of patch.topics) {
      const topic = discipline.topics.find((entry) => entry.id === topicPatch.id)
      if (!topic) continue
      const changed =
        topic.weight !== topicPatch.weight ||
        topic.lecture !== topicPatch.lecture ||
        topic.seminar !== topicPatch.seminar ||
        topic.practice !== topicPatch.practice

      topic.weight = Math.max(1, Math.round(topicPatch.weight))
      topic.lecture = Math.max(0, Math.round(topicPatch.lecture))
      topic.seminar = Math.max(0, Math.round(topicPatch.seminar))
      topic.practice = Math.max(0, Math.round(topicPatch.practice))
      topic.hours = topicHours(topic)
      if (changed) topic.source = 'manual'
    }
  }
}

export const structureHandlers = [
  http.get('/api/programs/:id', ({ params }) => {
    const program = programs.find((entry) => entry.id === params.id)
    if (!program) return HttpResponse.json({ message: 'not found' }, { status: 404 })
    return HttpResponse.json(program)
  }),

  http.get('/api/programs/:id/structure', async ({ params }) => {
    await delay(180)
    const version = versions.get(String(params.id)) ?? null
    return HttpResponse.json({ version })
  }),

  http.post('/api/programs/:id/structures', async ({ params }) => {
    const programId = String(params.id)
    if (!plans[programId]) {
      return HttpResponse.json({ message: 'no plan for this program' }, { status: 409 })
    }
    if (versions.has(programId)) {
      return HttpResponse.json({ message: 'structure already exists' }, { status: 409 })
    }

    const jobId = startJob({
      thresholdMs: 2200,
      run: () => {
        const version = makeVersion(programId)
        versions.set(programId, version)
        syncProgram(programId, version)
        return { versionId: version.id }
      },
    })

    return HttpResponse.json({ jobId }, { status: 202 })
  }),

  http.patch('/api/structures/:id', async ({ params, request }) => {
    const version = findByVersion(String(params.id))
    if (!version) return HttpResponse.json({ message: 'not found' }, { status: 404 })
    if (version.state !== 'draft') {
      return HttpResponse.json({ message: 'approved version is read-only' }, { status: 409 })
    }

    const body = (await request.json()) as {
      disciplines?: DisciplinePatch[]
      redistribute?: boolean
      applyProposal?: string
    }

    if (body.redistribute) {
      version.disciplines = version.disciplines.map(redistributeDiscipline)
    } else if (body.disciplines) {
      applyPatches(version.disciplines, body.disciplines)
    } else if (body.applyProposal) {
      const proposal = version.proposals.find((entry) => entry.id === body.applyProposal)
      if (!proposal) return HttpResponse.json({ message: 'proposal not found' }, { status: 404 })
      version.disciplines = version.disciplines.map((discipline) =>
        discipline.id === proposal.disciplineId ? applyProposal(discipline, proposal) : discipline,
      )
    }

    version.warnings = computeWarnings(version.disciplines)
    version.updatedAt = new Date().toISOString()
    syncProgram(version.programId, version)

    await delay(200)
    return HttpResponse.json(version)
  }),

  http.post('/api/structures/:id/disciplines/:disciplineId/proposals', async ({ params, request }) => {
    const version = findByVersion(String(params.id))
    if (!version) return HttpResponse.json({ message: 'not found' }, { status: 404 })
    if (version.state !== 'draft') {
      return HttpResponse.json({ message: 'approved version is read-only' }, { status: 409 })
    }

    const discipline = version.disciplines.find((entry) => entry.id === params.disciplineId)
    if (!discipline) return HttpResponse.json({ message: 'discipline not found' }, { status: 404 })

    const body = (await request.json().catch(() => ({}))) as { remark?: string }
    const remark = body.remark?.trim() || null

    const jobId = startJob({
      thresholdMs: 2400,
      run: () => {
        if (localStorage.getItem('msw:scenario') === 'llm-fail') {
          throw new Error('model unavailable')
        }
        const proposal = propose(discipline, remark)
        version.proposals = [
          ...version.proposals.filter((entry) => entry.disciplineId !== discipline.id),
          proposal,
        ]
        version.updatedAt = new Date().toISOString()
        return { proposalId: proposal.id }
      },
    })

    return HttpResponse.json({ jobId }, { status: 202 })
  }),

  http.post('/api/structures/:id/approve', async ({ params }) => {
    const version = findByVersion(String(params.id))
    if (!version) return HttpResponse.json({ message: 'not found' }, { status: 404 })
    if (version.state !== 'draft') {
      return HttpResponse.json({ message: 'already approved' }, { status: 409 })
    }
    if (version.warnings.some((warning) => warning.severity === 'hard')) {
      return HttpResponse.json({ message: 'hard warnings' }, { status: 409 })
    }

    version.state = 'approved'
    version.updatedAt = new Date().toISOString()
    syncProgram(version.programId, version)

    await delay(240)
    return HttpResponse.json(version)
  }),
]

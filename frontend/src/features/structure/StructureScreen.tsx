import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import {
  useApplyProposal,
  useApproveStructure,
  useGenerateStructure,
  useProgram,
  usePropose,
  useRedistribute,
  useSaveStructure,
  useStructure,
  structureKey,
} from '../../api/queries/structures'
import { useJob } from '../../api/queries/jobs'
import type { Discipline, DisciplinePatch, Topic } from '../../api/types'
import { useAuth } from '../../auth/context'
import { isBalanced, reconcile, topicHours, totals, type ReconcileType } from '../../domain/structure'
import { EmptyState, VersionTag } from '../../shared/Surfaces'
import { Key, KeyLink } from '../../shared/Key'
import { PageHead } from '../../shared/PageHead'
import { TableSkeleton } from '../programs/TableSkeleton'
import { ApproveDialog } from './ApproveDialog'
import { ProposalPanel } from './ProposalPanel'
import { TopicTable } from './TopicTable'

const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' })

export function StructureScreen({ programId }: { programId: string }) {
  const { t } = useTranslation('structure')
  const { t: tc } = useTranslation()
  const { can } = useAuth()
  const queryClient = useQueryClient()

  const program = useProgram(programId)
  const structure = useStructure(programId)
  const generate = useGenerateStructure(programId)

  const [jobId, setJobId] = useState<string | null>(null)
  const job = useJob<{ versionId: string }>(jobId)
  const jobStatus = job.data?.status
  const running = jobId !== null && (generate.isPending || jobStatus === 'queued' || jobStatus === 'running' || job.isPending)

  const [generateError, setGenerateError] = useState<'noPlan' | 'failed' | null>(null)

  useEffect(() => {
    if (jobStatus === 'done') void queryClient.invalidateQueries({ queryKey: structureKey(programId) })
  }, [jobStatus, programId, queryClient])

  const version = structure.data ?? null

  const [selected, setSelected] = useState<string | null>(null)
  const [edit, setEdit] = useState<Discipline[] | null>(null)
  const [approving, setApproving] = useState(false)

  const disciplines = edit ?? version?.disciplines ?? []
  const current = disciplines.find((discipline) => discipline.id === selected) ?? disciplines[0] ?? null

  const save = useSaveStructure(version?.id ?? '')
  const redistribute = useRedistribute(version?.id ?? '')
  const approve = useApproveStructure(version?.id ?? '')
  const propose = usePropose(version?.id ?? '', current?.id ?? '')
  const applyProposalRequest = useApplyProposal(version?.id ?? '')

  const [proposalJobId, setProposalJobId] = useState<string | null>(null)
  const [proposalOpen, setProposalOpen] = useState(false)
  const [proposalError, setProposalError] = useState(false)

  const proposalJob = useJob<{ proposalId: string }>(proposalJobId)
  const proposalStatus = proposalJob.data?.status
  const proposalRunning =
    proposalJobId !== null && (proposalStatus === 'queued' || proposalStatus === 'running' || proposalJob.isPending)
  const proposalFailed = proposalError || proposalJob.data?.status === 'failed' || proposalJob.isError

  useEffect(() => {
    if (proposalStatus === 'done') void queryClient.invalidateQueries({ queryKey: structureKey(programId) })
  }, [proposalStatus, programId, queryClient])

  const proposal = version?.proposals.find((entry) => entry.disciplineId === current?.id) ?? null
  const showProposal = proposalOpen || proposalJobId !== null
  const hardWarnings = version?.warnings.filter((warning) => warning.severity === 'hard') ?? []
  const editable = version?.state === 'draft' && can('edit')
  const canEdit = version?.state === 'draft' && can('edit')

  const title = program.data?.title ?? t('title')
  const meta = [
    program.data ? `${program.data.direction}, ${program.data.year}` : null,
    version ? tc(`version.${version.state}`) : null,
  ]
    .filter(Boolean)
    .join(', ')

  const start = async () => {
    setGenerateError(null)
    try {
      const response = await generate.mutateAsync()
      setJobId(response.jobId)
    } catch (error) {
      setGenerateError(error instanceof ApiError && error.status === 409 ? 'noPlan' : 'failed')
    }
  }

  const updateTopic = (disciplineId: string, topicId: string, patch: Partial<Topic>) => {
    if (!version) return
    const base = edit ?? version.disciplines
    const next = base.map((discipline) =>
      discipline.id !== disciplineId
        ? discipline
        : {
            ...discipline,
            topics: discipline.topics.map((topic) => {
              if (topic.id !== topicId) return topic
              const merged = { ...topic, ...patch }
              return { ...merged, hours: topicHours(merged) }
            }),
          },
    )
    setEdit(next)
  }

  const saveEdits = async () => {
    if (!version) return
    const payload: DisciplinePatch[] = disciplines.map((discipline) => ({
      id: discipline.id,
      topics: discipline.topics.map((topic) => ({
        id: topic.id,
        weight: topic.weight,
        lecture: topic.lecture,
        seminar: topic.seminar,
        practice: topic.practice,
      })),
    }))
    await save.mutateAsync(payload)
    setEdit(null)
  }

  const doRedistribute = async () => {
    if (!version) return
    await redistribute.mutateAsync()
    setEdit(null)
  }

  const confirmApprove = async () => {
    await approve.mutateAsync()
    setApproving(false)
  }

  const requestProposal = async (remark: string) => {
    if (!version || !current) return
    setProposalError(false)
    setProposalOpen(true)
    try {
      const response = await propose.mutateAsync(remark.trim() || null)
      setProposalJobId(response.jobId)
    } catch {
      setProposalError(true)
    }
  }

  const applyProposalNow = async () => {
    if (!proposal) return
    await applyProposalRequest.mutateAsync({ proposalId: proposal.id })
    setProposalOpen(false)
    setProposalJobId(null)
  }

  const closeProposal = () => {
    setProposalOpen(false)
    setProposalJobId(null)
    setProposalError(false)
  }

  return (
    <>
      <PageHead
        title={title}
        meta={meta}
        actions={
          version ? (
            <>
              <KeyLink to={`/programs/${programId}/schedule`}>{t('toSchedule')}</KeyLink>
              {version.state === 'draft' && can('approve') ? (
                <Key variant="primary" disabled={hardWarnings.length > 0} onClick={() => setApproving(true)}>
                  {t('approve.action')}
                </Key>
              ) : null}
            </>
          ) : undefined
        }
      />

      {structure.isPending ? <TableSkeleton label={t('loading')} /> : null}

      {structure.isError ? (
        <div role="alert">
          <EmptyState
            title={t('error.title')}
            line={t('error.line')}
            action={<Key onClick={() => void structure.refetch()}>{t('error.action')}</Key>}
          />
        </div>
      ) : null}

      {structure.isSuccess && !version && !running ? (
        <>
          <EmptyState
            title={t('empty.title')}
            line={t('empty.line')}
            action={
              can('generate') ? (
                <Key variant="primary" onClick={() => void start()}>
                  {t('empty.action')}
                </Key>
              ) : null
            }
          />
          {generateError ? (
            <p className="form-error" role="alert">
              {generateError === 'noPlan' ? t('error.noPlan') : t('error.generate')}
            </p>
          ) : null}
        </>
      ) : null}

      {running ? (
        <div className="job" role="status">
          <span className="job__line">{t('generating')}</span>
          <span className="job__bar" aria-hidden="true" />
          <span className="job__hint">{t('generatingHint')}</span>
        </div>
      ) : null}

      {version && !running ? (
        <div className="structure">
          <nav className="structure__list" aria-label={t('disciplines')}>
            {disciplines.map((discipline) => {
              const active = current?.id === discipline.id
              return (
                <button
                  key={discipline.id}
                  type="button"
                  className={active ? 'discipline discipline--active' : 'discipline'}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => setSelected(discipline.id)}
                >
                  <span className="discipline__name">{discipline.name}</span>
                  <span className="discipline__meta">
                    <span className="mono">{totals([discipline]).distributed}</span>
                    <span>{discipline.code}</span>
                    {isBalanced(discipline) ? null : (
                      <span className="discipline__flag" aria-label={t('unbalanced')}>
                        !
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </nav>

          <div className="structure__main">
            {current ? (
              <>
                <div className="structure__head">
                  <div>
                    <h2 className="structure__title">{current.name}</h2>
                    <p className="structure__sub">
                      {current.code}. {t('planLine', {
                        lecture: current.plan.lecture,
                        seminar: current.plan.seminar,
                        practice: current.plan.practice,
                        independent: current.plan.independent,
                      })}
                    </p>
                  </div>
                  {canEdit ? (
                    <Key
                      size="sm"
                      onClick={() => {
                        if (proposal) setProposalOpen(true)
                        else void requestProposal('')
                      }}
                    >
                      {proposal ? t('proposal.show') : t('proposal.ask')}
                    </Key>
                  ) : null}
                </div>

                <TopicTable
                  topics={current.topics}
                  editable={editable}
                  onChange={(topicId, patch) => updateTopic(current.id, topicId, patch)}
                />

                <ReconcileBar discipline={current} />

                {showProposal ? (
                  <ProposalPanel
                    proposal={proposal}
                    discipline={current}
                    running={proposalRunning}
                    failed={proposalFailed}
                    applying={applyProposalRequest.isPending}
                    onApply={applyProposalNow}
                    onRegenerate={requestProposal}
                    onClose={closeProposal}
                  />
                ) : null}

                {canEdit && edit === null ? (
                  <p className="structure__hint">{t('editHint')}</p>
                ) : null}
              </>
            ) : null}
          </div>

          <aside className="structure__side">
            <section className="version-panel cut cut--pad" aria-label={t('version.title')}>
              <div className="version-panel__row">
                <VersionTag state={version.state} label={tc(`version.${version.state}`)} />
                <span className="version-panel__date mono">{dateFormat.format(new Date(version.updatedAt))}</span>
              </div>

              <dl className="version-panel__totals">
                <div>
                  <dt>{t('totals.planned')}</dt>
                  <dd className="mono">{totals(disciplines).planned}</dd>
                </div>
                <div>
                  <dt>{t('totals.distributed')}</dt>
                  <dd className="mono">{totals(disciplines).distributed}</dd>
                </div>
              </dl>

              {version.state === 'approved' ? (
                <p className="version-panel__note">{t('version.approvedNote')}</p>
              ) : null}

              {edit !== null ? (
                <div className="version-panel__actions">
                  <Key loading={save.isPending} onClick={() => void saveEdits()}>
                    {t('actions.save')}
                  </Key>
                  <Key variant="quiet" onClick={() => setEdit(null)} disabled={save.isPending}>
                    {t('actions.cancel')}
                  </Key>
                </div>
              ) : null}

              {canEdit && edit === null ? (
                <div className="version-panel__actions">
                  <Key loading={redistribute.isPending} onClick={() => void doRedistribute()}>
                    {t('actions.redistribute')}
                  </Key>
                </div>
              ) : null}

              {hardWarnings.length > 0 ? (
                <p className="version-panel__blocked" role="status">
                  {t('approve.blocked')}
                </p>
              ) : null}

              <div className="version-panel__warn">
                <h3 className="version-panel__subtitle">{t('warnings.title')}</h3>
                {version.warnings.length === 0 ? (
                  <p className="warnings-block__empty">{t('warnings.empty')}</p>
                ) : (
                  <div className="warnings">
                    {version.warnings.map((warning) => (
                      <div
                        key={warning.id}
                        className={warning.severity === 'hard' ? 'warning warning--hard' : 'warning'}
                      >
                        <span className="warning__sev">
                          {warning.severity === 'hard' ? t('warnings.hard') : t('warnings.soft')}
                        </span>
                        <span className="warning__text">{warning.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>
      ) : null}

      {approving && version ? (
        <ApproveDialog
          programTitle={title}
          hours={totals(disciplines).distributed}
          pending={approve.isPending}
          onCancel={() => setApproving(false)}
          onConfirm={confirmApprove}
        />
      ) : null}

    </>
  )
}

function ReconcileBar({ discipline }: { discipline: Discipline }) {
  const { t } = useTranslation('structure')
  const values = reconcile(discipline)
  const types: ReconcileType[] = ['lecture', 'seminar', 'practice', 'independent']

  return (
    <dl className="reconcile">
      {types.map((type) => {
        const value = values[type]
        return (
          <div key={type} className={value.diff === 0 ? 'reconcile__cell' : 'reconcile__cell reconcile__cell--off'}>
            <dt className="reconcile__label">{t(`load.${type}`)}</dt>
            <dd className="reconcile__value mono">
              {value.distributed}
              <span className="reconcile__plan"> / {value.planned}</span>
            </dd>
            <span className="reconcile__diff">
              {value.diff === 0 ? null : value.diff > 0 ? `+${value.diff}` : value.diff}
            </span>
          </div>
        )
      })}
    </dl>
  )
}


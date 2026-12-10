import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Segmented } from 'antd'
import type { Assignment, RemarkResult, ScheduleDay, WeekParity } from '../../api/types'
import { useJob } from '../../api/queries/jobs'
import { useProgram, useStructure } from '../../api/queries/structures'
import {
  exportSchedule,
  useBuildSchedule,
  useMoveAssignment,
  useRecognizeRemark,
  useRegenerate,
  useSchedule,
  scheduleKey,
} from '../../api/queries/schedules'
import { useAuth } from '../../auth/context'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { EmptyState, StatusText, VersionTag } from '../../shared/Surfaces'
import { Key, KeyLink } from '../../shared/Key'
import { PageHead } from '../../shared/PageHead'
import { MoveDialog } from './MoveDialog'
import { ScheduleAgenda } from './ScheduleAgenda'
import { ScheduleGrid } from './ScheduleGrid'

const statusTone = { optimal: 'ok', feasible: 'neutral', infeasible: 'hard', unknown: 'neutral' } as const

export function ScheduleScreen({ programId }: { programId: string }) {
  const { t } = useTranslation('schedule')
  const { t: tc } = useTranslation()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const compact = useMediaQuery('(max-width: 60rem)')

  const program = useProgram(programId)
  const structure = useStructure(programId)
  const schedule = useSchedule(programId)

  const week: WeekParity = params.get('week') === 'even' ? 'even' : 'odd'
  const focus = params.get('focus') ?? ''

  const [jobId, setJobId] = useState<string | null>(null)
  const job = useJob<{ scheduleId: string }>(jobId)
  const jobStatus = job.data?.status

  useEffect(() => {
    if (jobStatus === 'done') void queryClient.invalidateQueries({ queryKey: scheduleKey(programId) })
  }, [jobStatus, programId, queryClient])

  const version = schedule.data ?? null
  const building = jobId !== null && (jobStatus === 'queued' || jobStatus === 'running' || job.isPending)

  const build = useBuildSchedule(structure.data?.id ?? '')
  const move = useMoveAssignment(version?.id ?? '')

  const [moving, setMoving] = useState<Assignment | null>(null)
  const [moveError, setMoveError] = useState<string | null>(null)

  const [remark, setRemark] = useState('')
  const [recognized, setRecognized] = useState<RemarkResult | null>(null)
  const [remarkError, setRemarkError] = useState<'noRule' | 'failed' | null>(null)
  const [regenJobId, setRegenJobId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const recognize = useRecognizeRemark(version?.id ?? '')
  const regenerate = useRegenerate(version?.id ?? '')
  const regenJob = useJob<{ scheduleId: string }>(regenJobId)
  const regenStatus = regenJob.data?.status
  const regenerating = regenJobId !== null && (regenStatus === 'queued' || regenStatus === 'running' || regenJob.isPending)

  useEffect(() => {
    if (regenStatus === 'done') void queryClient.invalidateQueries({ queryKey: scheduleKey(programId) })
  }, [regenStatus, programId, queryClient])

  const setWeek = useCallback(
    (next: WeekParity) => {
      setParams(
        (previous) => {
          const copy = new URLSearchParams(previous)
          copy.set('week', next)
          return copy
        },
        { replace: true },
      )
    },
    [setParams],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.key === '[') setWeek('odd')
      if (event.key === ']') setWeek('even')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setWeek])

  const focusOptions = useMemo(() => {
    if (!version) return { groups: [], teachers: [], rooms: [] }
    const groups = new Map<string, string>()
    const teachers = new Map<string, string>()
    const rooms = new Map<string, string>()

    for (const assignment of version.assignments) {
      assignment.groupIds.forEach((id, index) => groups.set(id, assignment.groupNames[index] ?? id))
      teachers.set(assignment.teacherId, assignment.teacherName)
      if (assignment.roomId && assignment.roomName) rooms.set(assignment.roomId, assignment.roomName)
    }

    return {
      groups: [...groups].sort((a, b) => a[1].localeCompare(b[1])),
      teachers: [...teachers].sort((a, b) => a[1].localeCompare(b[1])),
      rooms: [...rooms].sort((a, b) => a[1].localeCompare(b[1])),
    }
  }, [version])

  const conflictAt = (assignment: Assignment, day: ScheduleDay, slot: number) =>
    version?.assignments.find(
      (other) =>
        other.id !== assignment.id &&
        other.week === assignment.week &&
        other.day === day &&
        other.slot === slot &&
        (other.teacherId === assignment.teacherId ||
          other.roomId === assignment.roomId ||
          other.groupIds.some((group) => assignment.groupIds.includes(group))),
    ) ?? null

  const start = async () => {
    if (!structure.data) return
    try {
      const response = await build.mutateAsync()
      setJobId(response.jobId)
    } catch {
      setMoveError(t('error.build'))
    }
  }

  const drop = async (assignmentId: string, day: ScheduleDay, slot: number) => {
    const assignment = version?.assignments.find((entry) => entry.id === assignmentId)
    if (!assignment) return
    if (assignment.day === day && assignment.slot === slot) return
    if (conflictAt(assignment, day, slot)) {
      setMoveError(t('move.conflictShort'))
      return
    }
    setMoveError(null)
    try {
      await move.mutateAsync({ assignmentId, day, slot })
    } catch {
      setMoveError(t('move.failed'))
    }
  }

  const confirmMove = async (day: ScheduleDay, slot: number, pinned: boolean) => {
    if (!moving) return
    await move.mutateAsync({ assignmentId: moving.id, day, slot, pinned })
    setMoving(null)
  }

  const parseRemark = async () => {
    setRemarkError(null)
    try {
      const result = await recognize.mutateAsync(remark)
      if (!result.rule) {
        setRemarkError('noRule')
        return
      }
      setRecognized(result)
    } catch {
      setRemarkError('failed')
    }
  }

  const confirmRule = async () => {
    if (!recognized?.rule) return
    try {
      const response = await regenerate.mutateAsync(recognized.rule)
      setRegenJobId(response.jobId)
      setRecognized(null)
      setRemark('')
    } catch {
      setRemarkError('failed')
    }
  }

  const doExport = async () => {
    if (!version) return
    setExporting(true)
    try {
      await exportSchedule(version.id)
    } catch {
      setMoveError(t('export.failed'))
    } finally {
      setExporting(false)
    }
  }

  const title = program.data?.title ?? t('title')
  const meta = [program.data ? `${program.data.direction}, ${program.data.year}` : null, version ? tc(`version.${version.state}`) : null]
    .filter(Boolean)
    .join(', ')

  const approved = structure.data?.state === 'approved'
  const canBuild = approved && !version && can('generate')

  return (
    <>
      <PageHead
        title={title}
        meta={meta}
        actions={
          version || canBuild ? (
            <>
              {version ? <KeyLink to={`/programs/${programId}/versions`}>{t('toVersions')}</KeyLink> : null}
              {canBuild ? (
                <Key variant="primary" onClick={() => void start()} loading={build.isPending || building}>
                  {t('empty.action')}
                </Key>
              ) : null}
            </>
          ) : undefined
        }
      />

      {schedule.isPending ? (
        <div className="job" role="status">
          <span className="job__line">{t('loading')}</span>
          <span className="job__bar" aria-hidden="true" />
        </div>
      ) : null}

      {schedule.isError ? (
        <div role="alert">
          <EmptyState
            title={t('error.title')}
            line={t('error.line')}
            action={<Key onClick={() => void schedule.refetch()}>{t('error.action')}</Key>}
          />
        </div>
      ) : null}

      {structure.isSuccess && !version && !building ? (
        canBuild ? (
          <EmptyState title={t('empty.waitingTitle')} line={t('empty.waitingLine')} />
        ) : (
          <EmptyState
            title={t('blocked.title')}
            line={structure.data ? t('blocked.draft') : t('blocked.none')}
            action={<KeyLink to={`/programs/${programId}/structure`}>{t('blocked.action')}</KeyLink>}
          />
        )
      ) : null}

      {building ? (
        <div className="job" role="status">
          <span className="job__line">{t('building')}</span>
          <span className="job__bar" aria-hidden="true" />
          <span className="job__hint">{t('buildingHint')}</span>
        </div>
      ) : null}

      {version && !building && version.status === 'infeasible' ? (
        <div className="schedule__infeasible">
          <EmptyState
            title={t('status.infeasible.title')}
            line={t('status.infeasible.line')}
            action={<KeyLink to={`/programs/${programId}/structure`}>{t('blocked.action')}</KeyLink>}
          />
          <div className="warnings">
            {version.warnings.map((warning) => (
              <div key={warning.id} className="warning warning--hard">
                <span className="warning__sev">{t('warnings.hard')}</span>
                <span className="warning__text">{warning.text}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {version && !building && version.status !== 'infeasible' ? (
        <div className="schedule">
          <div className="schedule__main">
            <div className="schedule__toolbar">
              <Segmented
                aria-label={t('week.label')}
                value={week}
                options={[
                  { label: t('week.odd'), value: 'odd' },
                  { label: t('week.even'), value: 'even' },
                ]}
                onChange={(value) => setWeek(value === 'even' ? 'even' : 'odd')}
              />

              <select
                className="input schedule__focus"
                aria-label={t('focus.label')}
                value={focus}
                onChange={(event) => {
                  setParams(
                    (previous) => {
                      const copy = new URLSearchParams(previous)
                      if (event.target.value) copy.set('focus', event.target.value)
                      else copy.delete('focus')
                      return copy
                    },
                    { replace: true },
                  )
                }}
              >
                <option value="">{t('focus.all')}</option>
                {focusOptions.groups.length ? (
                  <optgroup label={t('focus.groups')}>
                    {focusOptions.groups.map(([id, name]) => (
                      <option key={id} value={`group:${id}`}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {focusOptions.teachers.length ? (
                  <optgroup label={t('focus.teachers')}>
                    {focusOptions.teachers.map(([id, name]) => (
                      <option key={id} value={`teacher:${id}`}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {focusOptions.rooms.length ? (
                  <optgroup label={t('focus.rooms')}>
                    {focusOptions.rooms.map(([id, name]) => (
                      <option key={id} value={`room:${id}`}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>

              {moveError ? (
                <span className="schedule__error" role="alert">
                  {moveError}
                </span>
              ) : null}
            </div>

            <p className="grid__legend">{t('legend')}</p>

            {compact ? (
              <ScheduleAgenda
                version={version}
                week={week}
                focus={focus}
                onOpen={(assignment) => setMoving(assignment)}
              />
            ) : (
              <div className="gridwrap">
                <ScheduleGrid
                version={version}
                week={week}
                focus={focus}
                onOpen={(assignment) => setMoving(assignment)}
                  onDrop={(assignmentId, day, slot) => void drop(assignmentId, day, slot)}
                />
              </div>
            )}
          </div>

          <aside className="schedule__side">
            <section className="cut cut--pad schedule__panel" aria-labelledby="solver-title">
              <div className="schedule__panel-head">
                <h2 className="panel-title" id="solver-title">
                  {t('status.title')}
                </h2>
                <VersionTag state={version.state} label={tc(`version.${version.state}`)} />
              </div>

              <StatusText tone={statusTone[version.status]}>{t(`status.${version.status}.title`)}</StatusText>
              <p className="schedule__statusline">{t(`status.${version.status}.line`)}</p>

              <dl className="schedule__totals">
                <div>
                  <dt>{t('totals.placed')}</dt>
                  <dd className="mono">{version.assignments.length}</dd>
                </div>
                <div>
                  <dt>{t('totals.unplaced')}</dt>
                  <dd className="mono">{version.unplaced.length}</dd>
                </div>
              </dl>

              <div className="schedule__actions">
                <Key size="sm" loading={exporting} onClick={() => void doExport()}>
                  {t('export.action')}
                </Key>
              </div>
            </section>

            <section className="schedule__panel" aria-labelledby="unplaced-title">
              <h2 className="panel-title" id="unplaced-title">
                {t('unplaced.title')}
              </h2>
              {version.unplaced.length === 0 ? (
                <p className="schedule__empty">{t('unplaced.empty')}</p>
              ) : (
                <ul className="unplaced">
                  {version.unplaced.map((lesson) => (
                    <li key={lesson.id} className="unplaced__item">
                      <span className="unplaced__title">
                        {lesson.disciplineName}, {lesson.topicName}
                      </span>
                      <span className="unplaced__meta">
                        {t(`kinds.${lesson.kind}`)}, {lesson.groupNames.join(', ')}
                      </span>
                      <span className="unplaced__reason">{lesson.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="schedule__panel" aria-labelledby="warnings-title">
              <h2 className="panel-title" id="warnings-title">
                {t('warnings.title')}
              </h2>
              {version.warnings.length === 0 ? (
                <p className="schedule__empty">{t('warnings.empty')}</p>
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
            </section>

            <section className="schedule__panel" aria-labelledby="remark-title">
              <h2 className="panel-title" id="remark-title">
                {t('remark.title')}
              </h2>

              {recognized?.rule ? (
                <div className="remark">
                  <p className="remark__rule">
                    {t('remark.rule', {
                      teacher: recognized.rule.teacherName,
                      day: t(`days.${recognized.rule.day}`),
                      slot: recognized.rule.slot,
                    })}
                  </p>
                  <div className="remark__actions">
                    <Key size="sm" loading={regenerating} onClick={() => void confirmRule()}>
                      {t('remark.confirm')}
                    </Key>
                    <Key size="sm" variant="quiet" onClick={() => setRecognized(null)}>
                      {t('remark.cancel')}
                    </Key>
                  </div>
                </div>
              ) : (
                <div className="remark">
                  <label className="field__label" htmlFor="schedule-remark">
                    {t('remark.label')}
                  </label>
                  <textarea
                    id="schedule-remark"
                    className="input remark__input"
                    rows={3}
                    value={remark}
                    placeholder={t('remark.placeholder')}
                    onChange={(event) => setRemark(event.target.value)}
                  />
                  {remarkError ? (
                    <p className="form-error" role="alert">
                      {remarkError === 'noRule' ? t('remark.noRule') : t('remark.failed')}
                    </p>
                  ) : null}
                  <div className="remark__actions">
                    <Key
                      size="sm"
                      loading={recognize.isPending}
                      disabled={!remark.trim()}
                      onClick={() => void parseRemark()}
                    >
                      {t('remark.parse')}
                    </Key>
                  </div>
                </div>
              )}

              {regenerating ? (
                <div className="job" role="status">
                  <span className="job__line">{t('remark.rebuilding')}</span>
                  <span className="job__bar" aria-hidden="true" />
                </div>
              ) : null}

              {regenStatus === 'failed' || regenJob.isError ? (
                <p className="form-error" role="alert">
                  {t('remark.rebuildFailed')}
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      ) : null}

      {moving ? (
        <MoveDialog
          assignment={moving}
          conflictAt={(day, slot) => conflictAt(moving, day, slot)}
          pending={move.isPending}
          onCancel={() => setMoving(null)}
          onConfirm={confirmMove}
        />
      ) : null}
    </>
  )
}

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import type { Assignment, ScheduleVersion } from '../api/types'
import { exportSchedule, useScheduleVersions } from '../api/queries/schedules'
import { useProgram, useStructure } from '../api/queries/structures'
import { totals } from '../domain/structure'
import { EmptyState } from '../shared/Surfaces'
import { Key, KeyLink } from '../shared/Key'
import { PageHead } from '../shared/PageHead'
import { diffAssignments } from '../features/versions/diff'

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

export default function Versions() {
  const { id } = useParams()
  const programId = id ?? ''
  const { t } = useTranslation('versions')
  const { t: ts } = useTranslation('schedule')

  const program = useProgram(programId)
  const structure = useStructure(programId)
  const versions = useScheduleVersions(programId)

  const [selected, setSelected] = useState<string[]>([])
  const [exporting, setExporting] = useState<string | null>(null)

  const pair = useMemo(() => {
    if (selected.length !== 2 || !versions.data) return null
    const [a, b] = selected.map((versionId) => versions.data.find((entry) => entry.id === versionId))
    if (!a || !b) return null
    const [before, after] = a.updatedAt <= b.updatedAt ? [a, b] : [b, a]
    return { before, after }
  }, [selected, versions.data])

  const diff = pair ? diffAssignments(pair.before.assignments, pair.after.assignments) : []

  const toggle = (versionId: string) => {
    setSelected((current) => {
      if (current.includes(versionId)) return current.filter((entry) => entry !== versionId)
      return [...current, versionId].slice(-2)
    })
  }

  const doExport = async (versionId: string) => {
    setExporting(versionId)
    try {
      await exportSchedule(versionId)
    } finally {
      setExporting(null)
    }
  }

  const structureVersion = structure.data ?? null

  const spot = (assignment: Assignment) =>
    t('compare.spot', {
      week: ts(`week.short.${assignment.week}`),
      day: ts(`days.${assignment.day}`),
      slot: assignment.slot,
    })

  return (
    <>
      <PageHead
        title={t('title')}
        meta={program.data ? `${program.data.title}, ${program.data.direction}, ${program.data.year}` : t('meta')}
      />

      <section className="versions__section" aria-labelledby="versions-structure">
        <h2 className="panel-title" id="versions-structure">
          {t('structure.title')}
        </h2>
        {structureVersion ? (
          <div className="versions__structure">
            <span>{t('structure.line', {
              disciplines: structureVersion.disciplines.length,
              hours: totals(structureVersion.disciplines).planned,
            })}</span>
            <span className="versions__date mono">{dateFormat.format(new Date(structureVersion.updatedAt))}</span>
            <KeyLink to={`/programs/${programId}/structure`} size="sm">
              {t('structure.link')}
            </KeyLink>
          </div>
        ) : (
          <p className="schedule__empty">{t('structure.none')}</p>
        )}
      </section>

      <section className="versions__section" aria-labelledby="versions-schedules">
        <h2 className="panel-title" id="versions-schedules">
          {t('schedules.title')}
        </h2>

        {versions.isPending ? <p className="schedule__empty">{t('loading')}</p> : null}

        {versions.isError ? (
          <div role="alert">
            <EmptyState
              title={t('error.title')}
              line={t('error.line')}
              action={<Key onClick={() => void versions.refetch()}>{t('error.action')}</Key>}
            />
          </div>
        ) : null}

        {versions.isSuccess && versions.data.length === 0 ? (
          <p className="schedule__empty">{t('schedules.empty')}</p>
        ) : null}

        {versions.isSuccess && versions.data.length > 0 ? (
          <>
            {versions.data.length > 1 ? (
              <p className="schedule__empty">{t('schedules.hint')}</p>
            ) : (
              <p className="schedule__empty">{t('schedules.single')}</p>
            )}
            <div className="table-skin">
              <table className="versions__table">
                <thead>
                  <tr>
                    <th scope="col">{t('schedules.columns.date')}</th>
                    <th scope="col">{t('schedules.columns.status')}</th>
                    <th scope="col">{t('schedules.columns.placed')}</th>
                    <th scope="col">{t('schedules.columns.unplaced')}</th>
                    <th scope="col">{t('schedules.columns.export')}</th>
                    <th scope="col">
                      <span className="visually-hidden">{t('schedules.compare')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {versions.data.map((version: ScheduleVersion) => (
                    <tr key={version.id}>
                      <td className="mono">{dateFormat.format(new Date(version.updatedAt))}</td>
                      <td>{ts(`status.${version.status}.title`)}</td>
                      <td className="mono">{version.assignments.length}</td>
                      <td className="mono">{version.unplaced.length}</td>
                      <td>
                        <Key size="sm" variant="quiet" loading={exporting === version.id} onClick={() => void doExport(version.id)}>
                          {t('schedules.export')}
                        </Key>
                      </td>
                      <td>
                        {versions.data.length > 1 ? (
                          <label className="versions__check">
                            <input
                              type="checkbox"
                              checked={selected.includes(version.id)}
                              onChange={() => toggle(version.id)}
                            />
                            <span>{t('schedules.compare')}</span>
                          </label>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </section>

      {pair ? (
        <section className="versions__section" aria-labelledby="versions-diff">
          <div className="versions__diff-head">
            <div>
              <h2 className="panel-title" id="versions-diff">
                {t('compare.title')}
              </h2>
              <p className="versions__date">
                {t('compare.before')}: {dateFormat.format(new Date(pair.before.updatedAt))}.{' '}
                {t('compare.after')}: {dateFormat.format(new Date(pair.after.updatedAt))}.
              </p>
            </div>
            <Key size="sm" variant="quiet" onClick={() => setSelected([])}>
              {t('compare.clear')}
            </Key>
          </div>

          {diff.length === 0 ? (
            <p className="schedule__empty">{t('compare.empty')}</p>
          ) : (
            <div className="table-skin">
              <table className="versions__table">
                <thead>
                  <tr>
                    <th scope="col">{t('compare.columns.change')}</th>
                    <th scope="col">{t('compare.columns.lesson')}</th>
                    <th scope="col">{t('compare.columns.from')}</th>
                    <th scope="col">{t('compare.columns.to')}</th>
                  </tr>
                </thead>
                <tbody>
                  {diff.map((row) => (
                    <tr key={row.key}>
                      <td>
                        <span className={`diff diff--${row.kind}`}>{t(`compare.kinds.${row.kind}`)}</span>
                      </td>
                      <td>{row.label}</td>
                      <td className="mono">{row.from ? spot(row.from) : '—'}</td>
                      <td className="mono">{row.to ? spot(row.to) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </>
  )
}

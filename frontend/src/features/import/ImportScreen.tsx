import { useState } from 'react'
import { Table } from 'antd'
import { useTranslation } from 'react-i18next'
import type { CatalogKind, JobError } from '../../api/types'
import { uploadImport } from '../../api/imports'
import { useJob } from '../../api/queries/jobs'
import { useAuth } from '../../auth/context'
import { kinds } from '../catalog/config'
import { EmptyState } from '../../shared/Surfaces'
import { Key, KeyLink } from '../../shared/Key'
import { PageHead } from '../../shared/PageHead'

type Mode = 'check' | 'commit'

export function ImportScreen() {
  const { t } = useTranslation('import')
  const { can } = useAuth()
  const canImport = can('import')

  const [kind, setKind] = useState<CatalogKind>('disciplines')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [jobId, setJobId] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(false)

  const job = useJob(jobId)
  const status = job.data?.status
  const result = job.data?.result
  const busy = uploading || status === 'queued' || status === 'running'
  const failed = uploadError || job.isError || status === 'failed'

  const pick = (next: File | null) => {
    setJobId(null)
    setMode(null)
    setUploadError(false)
    if (!next) {
      setFile(null)
      return
    }
    if (!next.name.toLowerCase().endsWith('.xlsx')) {
      setFileError(t('error.type'))
      setFile(null)
      return
    }
    setFileError(null)
    setFile(next)
  }

  const start = async (nextMode: Mode) => {
    if (!file) return
    setUploading(true)
    setUploadError(false)
    try {
      const response = await uploadImport(kind, file, nextMode === 'check')
      setMode(nextMode)
      setJobId(response.jobId)
    } catch {
      setUploadError(true)
    } finally {
      setUploading(false)
    }
  }

  const reset = () => {
    setFile(null)
    setJobId(null)
    setMode(null)
    setUploadError(false)
    setFileError(null)
  }

  const progressLine =
    status === 'queued' ? t('queued') : mode === 'commit' ? t('importing') : t('checking')

  return (
    <>
      <PageHead
        title={t('title')}
        meta={canImport ? t('meta') : t('noRights')}
      />

      {canImport ? (
        <section aria-busy={busy}>
          <div className="import__kind">
            <label className="field__label" htmlFor="import-kind">
              {t('kind')}
            </label>
            <select
              id="import-kind"
              className="input"
              value={kind}
              disabled={busy}
              onChange={(event) => {
                setKind(event.target.value as CatalogKind)
                reset()
              }}
            >
              {kinds.map((value) => (
                <option key={value} value={value}>
                  {t(`catalog:kinds.${value}`)}
                </option>
              ))}
            </select>
          </div>

          {!result && !busy && !failed ? (
            <>
              <label
                className={file ? 'dropzone dropzone--filled' : 'dropzone'}
                htmlFor="import-file"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  pick(event.dataTransfer.files?.[0] ?? null)
                }}
              >
                <span className="dropzone__title">{file ? file.name : t('choose')}</span>
                <span className="dropzone__hint">{t('chooseHint')}</span>
              </label>
              <input
                id="import-file"
                className="visually-hidden"
                type="file"
                accept=".xlsx"
                onChange={(event) => pick(event.target.files?.[0] ?? null)}
              />

              {fileError ? (
                <p className="form-error" role="alert">
                  {fileError}
                </p>
              ) : null}

              {file ? (
                <div className="import__actions">
                  <Key variant="primary" onClick={() => void start('check')}>
                    {t('check')}
                  </Key>
                </div>
              ) : null}
            </>
          ) : null}

          {busy ? (
            <div className="job" role="status">
              <span className="job__line">{progressLine}</span>
              <span className="job__bar" aria-hidden="true" />
            </div>
          ) : null}

          {failed && !busy ? (
            <div role="alert">
              <EmptyState
                title={t('error.title')}
                line={t('error.line')}
                action={
                  <div className="import__actions">
                    <Key onClick={() => (file ? void start(mode ?? 'check') : reset())}>
                      {t('error.action')}
                    </Key>
                    <Key variant="quiet" onClick={reset}>
                      {t('another')}
                    </Key>
                  </div>
                }
              />
            </div>
          ) : null}

          {result && !busy && mode === 'check' ? (
            <div className="import__report">
              <div className="import__summary">
                <span>{t('rows', { count: result.rows })}</span>
                <span>{t('errorsCount', { count: result.errors.length })}</span>
                <span className="import__ready">{t('readyCount', { count: result.rows - result.errors.length })}</span>
              </div>

              <div className="table-skin">
                <Table<JobError>
                  size="small"
                  pagination={false}
                  rowKey={(row) => `${row.row}-${row.column}`}
                  dataSource={result.errors}
                  columns={[
                    { title: t('report.columns.row'), dataIndex: 'row', width: 100, className: 'mono-cell' },
                    { title: t('report.columns.column'), dataIndex: 'column', width: 180 },
                    { title: t('report.columns.problem'), dataIndex: 'message' },
                  ]}
                />
              </div>

              <div className="import__actions">
                <Key variant="primary" onClick={() => void start('commit')}>
                  {t('commit')}
                </Key>
                <Key variant="quiet" onClick={reset}>
                  {t('another')}
                </Key>
              </div>
            </div>
          ) : null}

          {result && !busy && mode === 'commit' ? (
            <EmptyState
              title={t('done.title')}
              line={t('done.line', { imported: result.imported, rows: result.rows })}
              action={
                <div className="import__actions">
                  <KeyLink to={`/catalogs/${kind}`}>{t('done.action')}</KeyLink>
                  <Key variant="quiet" onClick={reset}>
                    {t('another')}
                  </Key>
                </div>
              }
            />
          ) : null}
        </section>
      ) : null}
    </>
  )
}

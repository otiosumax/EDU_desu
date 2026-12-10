import { useMemo, useState } from 'react'
import { Table, Tabs } from 'antd'
import type { TableColumnsType } from 'antd'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import type { CatalogItem, CatalogKind } from '../../api/types'
import { useCatalog, useCatalogMutations } from '../../api/queries/catalogs'
import { EmptyState } from '../../shared/Surfaces'
import { Key } from '../../shared/Key'
import { PageHead } from '../../shared/PageHead'
import { TableSkeleton } from '../programs/TableSkeleton'
import { AvailabilityPanel } from './AvailabilityPanel'
import { DeleteCatalogDialog } from './DeleteCatalogDialog'
import { catalogFields, kinds, type CatalogField } from './config'

type Editing = { id: string; isNew: boolean } | null

const EMPTY: CatalogItem[] = []

export function CatalogScreen({ kind, canEdit }: { kind: CatalogKind; canEdit: boolean }) {
  const { t } = useTranslation('catalog')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const search = params.get('search') ?? ''

  const fields = catalogFields[kind]
  const query = useCatalog(kind)
  const mutations = useCatalogMutations(kind)

  const [editing, setEditing] = useState<Editing>(null)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<CatalogItem | null>(null)
  const [availabilityFor, setAvailabilityFor] = useState<string | null>(null)

  const items = query.data ?? EMPTY

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return items
    return items.filter((item) => String(item.name ?? '').toLowerCase().includes(needle))
  }, [items, search])

  const startEdit = (item: CatalogItem | null) => {
    setError(null)
    if (!item) {
      const empty: Record<string, string> = {}
      for (const field of fields) {
        const options = field.optionsKey
          ? (t(field.optionsKey, { returnObjects: true }) as unknown as string[])
          : []
        empty[field.key] = options[0] ?? ''
      }
      setDraft(empty)
      setEditing({ id: 'new', isNew: true })
      return
    }
    const next: Record<string, string> = {}
    for (const field of fields) {
      const value = item[field.key]
      next[field.key] = Array.isArray(value) ? '' : String(value ?? '')
    }
    setDraft(next)
    setEditing({ id: item.id, isNew: false })
  }

  const save = async () => {
    const payload: Record<string, string | number> = {}
    for (const field of fields) {
      const raw = (draft[field.key] ?? '').trim()
      if (field.type === 'number') {
        const number = Number(raw.replace(',', '.'))
        if (!raw || Number.isNaN(number)) {
          setError(t('validation.number'))
          return
        }
        payload[field.key] = number
      } else {
        if (!raw) {
          setError(t('validation.name'))
          return
        }
        payload[field.key] = raw
      }
    }

    setError(null)
    try {
      if (editing?.isNew) await mutations.create.mutateAsync(payload)
      else if (editing) await mutations.update.mutateAsync({ id: editing.id, patch: payload })
      setEditing(null)
    } catch {
      setError(t('error.line'))
    }
  }

  const renderEditor = (field: CatalogField) => {
    const value = draft[field.key] ?? ''
    if (field.type === 'select' && field.optionsKey) {
      const options = t(field.optionsKey, { returnObjects: true }) as unknown as string[]
      return (
        <select
          className="input input--cell"
          value={value}
          aria-label={t(field.labelKey)}
          onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      )
    }
    return (
      <input
        className="input input--cell"
        type={field.type === 'number' ? 'number' : 'text'}
        inputMode={field.type === 'number' ? 'numeric' : undefined}
        value={value}
        aria-label={t(field.labelKey)}
        onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}
      />
    )
  }

  const columns: TableColumnsType<CatalogItem> = fields.map((field, index) => ({
    title: t(field.labelKey),
    dataIndex: field.key,
    width: index === 0 ? undefined : field.width,
    className: field.mono ? 'mono-cell' : undefined,
    render: (_value, item) => {
      if (editing?.id === item.id) return renderEditor(field)
      const value = item[field.key]
      if (Array.isArray(value)) return null
      return <span>{String(value ?? '')}</span>
    },
  }))

  if (canEdit) {
    columns.push({
      title: t('columns.actions'),
      key: 'actions',
      width: 320,
      render: (_value, item) => {
        const isEditing = editing?.id === item.id
        if (isEditing) {
          return (
            <div className="row-actions">
              <Key size="sm" loading={mutations.create.isPending || mutations.update.isPending} onClick={() => void save()}>
                {t('actions.save')}
              </Key>
              <Key size="sm" variant="quiet" onClick={() => setEditing(null)}>
                {t('actions.cancel')}
              </Key>
            </div>
          )
        }
        return (
          <div className="row-actions">
            <Key size="sm" variant="quiet" onClick={() => startEdit(item)}>
              {t('actions.edit')}
            </Key>
            {kind === 'teachers' ? (
              <Key
                size="sm"
                variant="quiet"
                aria-pressed={availabilityFor === item.id}
                onClick={() => setAvailabilityFor(availabilityFor === item.id ? null : item.id)}
              >
                {t('actions.availability')}
              </Key>
            ) : null}
            <Key size="sm" variant="quiet" className="key--danger" onClick={() => setDeleting(item)}>
              {t('actions.delete')}
            </Key>
          </div>
        )
      },
    })
  }

  const dataSource: CatalogItem[] = editing?.isNew
    ? [{ id: 'new', name: '' }, ...filtered]
    : filtered

  const availabilityTeacher =
    kind === 'teachers' && availabilityFor ? items.find((item) => item.id === availabilityFor) ?? null : null

  return (
    <>
      <PageHead
        title={t(`kinds.${kind}`)}
        meta={t('meta')}
        actions={
          canEdit ? (
            <Key variant="primary" onClick={() => startEdit(null)} disabled={editing !== null}>
              {t('add')}
            </Key>
          ) : undefined
        }
      />

      <Tabs
        activeKey={kind}
        onChange={(key) => navigate(`/catalogs/${key}`)}
        items={kinds.map((value) => ({ key: value, label: t(`kinds.${value}`) }))}
        className="catalogs__tabs"
      />

      <section aria-busy={query.isFetching}>
        <div className="toolbar">
          <input
            className="input toolbar__search"
            type="search"
            value={search}
            placeholder={t('search')}
            aria-label={t('search')}
            autoComplete="off"
            onChange={(event) => {
              const next = new URLSearchParams(params)
              if (event.target.value) next.set('search', event.target.value)
              else next.delete('search')
              setParams(next, { replace: true })
            }}
          />
        </div>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

      {query.isPending ? <TableSkeleton label={t('loading')} /> : null}

      {query.isError ? (
        <div role="alert">
          <EmptyState
            title={t('error.title')}
            line={t('error.line')}
            action={<Key onClick={() => void query.refetch()}>{t('error.action')}</Key>}
          />
        </div>
      ) : null}

      {query.isSuccess && dataSource.length === 0 ? (
        <EmptyState
          title={search ? t('filtered.title') : t('empty.title')}
          line={search ? t('filtered.line') : t('empty.line')}
          action={
            search ? (
              <Key onClick={() => setParams({}, { replace: true })}>{t('filtered.action')}</Key>
            ) : canEdit ? (
              <Key onClick={() => startEdit(null)}>{t('empty.action')}</Key>
            ) : null
          }
        />
      ) : null}

      {query.isSuccess && dataSource.length > 0 ? (
        <div className="table-skin">
          <Table<CatalogItem>
            rowKey="id"
            size="middle"
            dataSource={dataSource}
            columns={columns}
            pagination={false}
            scroll={{ x: 720 }}
          />
        </div>
      ) : null}

      {availabilityTeacher ? (
        <AvailabilityPanel
          teacher={availabilityTeacher}
          onClose={() => setAvailabilityFor(null)}
        />
      ) : null}

      </section>

      {deleting ? (
        <DeleteCatalogDialog
          name={String(deleting.name ?? '')}
          pending={mutations.remove.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            await mutations.remove.mutateAsync(deleting.id)
            setDeleting(null)
          }}
        />
      ) : null}
    </>
  )
}

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Pagination, Segmented } from 'antd'
import { usePrograms } from '../../api/queries/programs'
import { useMediaQuery } from '../../shared/useMediaQuery'
import { EmptyState } from '../../shared/Surfaces'
import { Key } from '../../shared/Key'
import { ProgramsList } from './ProgramsList'
import { ProgramsTable } from './ProgramsTable'
import { TableSkeleton } from './TableSkeleton'

export function ProgramsScreen({ canCreate, onCreate }: { canCreate: boolean; onCreate: () => void }) {
  const { t } = useTranslation('programs')
  const [params, setParams] = useSearchParams()

  const search = params.get('search') ?? ''
  const state = params.get('state') ?? 'all'
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1)

  const compact = useMediaQuery('(max-width: 40rem)')
  const [draft, setDraft] = useState(search)

  // Адрес — источник истины: ввод пишется в него с задержкой, а «назад» возвращает текст в поле.
  useEffect(() => {
    if (draft === search) return
    const id = window.setTimeout(() => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          if (draft.trim()) next.set('search', draft.trim())
          else next.delete('search')
          next.delete('page')
          return next
        },
        { replace: true },
      )
    }, 350)
    return () => window.clearTimeout(id)
  }, [draft, search, setParams])

  const query = usePrograms({ search, state, page })
  const hasFilters = search !== '' || state !== 'all'
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  const updateParam = (key: string, value: string | null) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value && value !== 'all') next.set(key, value)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  return (
    <section aria-busy={query.isFetching}>
      <div className="toolbar">
        <input
          id="program-search"
          className="input toolbar__search"
          type="search"
          value={draft}
          placeholder={t('search')}
          aria-label={t('search')}
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
        />
        <Segmented
          aria-label={t('filters.label')}
          value={state}
          options={[
            { label: t('filters.all'), value: 'all' },
            { label: t('filters.draft'), value: 'draft' },
            { label: t('filters.approved'), value: 'approved' },
          ]}
          onChange={(value) => updateParam('state', String(value))}
        />
      </div>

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

      {query.isSuccess && items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title={t('filtered.title')}
            line={t('filtered.line')}
            action={
              <Key
                onClick={() => {
                  setDraft('')
                  setParams({}, { replace: true })
                }}
              >
                {t('filtered.action')}
              </Key>
            }
          />
        ) : (
          <EmptyState
            title={t('empty.title')}
            line={t('empty.line')}
            action={
              canCreate ? (
                <Key onClick={onCreate}>
                  {t('empty.action')}
                </Key>
              ) : null
            }
          />
        )
      ) : null}

      {query.isSuccess && items.length > 0 ? (
        <>
          {compact ? <ProgramsList items={items} /> : <ProgramsTable items={items} />}
          <div className="registry__foot">
            <span className="registry__count">{t('count', { count: total })}</span>
            {total > 20 ? (
              <Pagination
                current={page}
                pageSize={20}
                total={total}
                showSizeChanger={false}
                onChange={(next) => updateParam('page', String(next))}
              />
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  )
}

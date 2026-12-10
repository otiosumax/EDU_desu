import { useTranslation } from 'react-i18next'
import { Table } from 'antd'
import { PageHead } from '../shared/PageHead'
import { Key } from '../shared/Key'
import { TextField } from '../shared/Field'
import { CutPanel, EmptyState, StatusText, VersionTag } from '../shared/Surfaces'
import { WarningList } from '../shared/WarningList'

type KeyVariant = 'primary' | 'paper' | 'quiet'
type KeyState = 'default' | 'hover' | 'focus' | 'active' | 'disabled' | 'loading'

const keyStates: KeyState[] = ['default', 'hover', 'focus', 'active', 'disabled', 'loading']
const swatches = ['paper', 'paper-2', 'paper-3', 'ink', 'muted', 'rule', 'accent', 'error'] as const

const typeRows = [
  { key: 'display', cls: 't-display', size: '1.728rem', sample: 'sampleDisplay' },
  { key: 'section', cls: 't-section', size: '1.2rem', sample: 'sampleSection' },
  { key: 'title', cls: 't-title', size: '1rem', sample: 'sampleTitle' },
  { key: 'body', cls: 't-body', size: '1rem', sample: 'sampleBody' },
  { key: 'label', cls: 't-label', size: '0.875rem', sample: 'sampleLabel' },
  { key: 'mono', cls: 't-mono', size: '0.875rem', sample: 'sampleMono' },
] as const

export default function StyleGuide() {
  const { t } = useTranslation('styleguide')
  const { t: tc } = useTranslation()

  const renderKey = (variant: KeyVariant, label: string, state: KeyState) => {
    const props = {
      'disabled': state === 'disabled',
      'loading': state === 'loading',
      'className': state === 'default' || state === 'disabled' || state === 'loading' ? undefined : `is-${state}`,
    }
    return (
      <Key variant={variant} {...props}>
        {label}
      </Key>
    )
  }

  return (
    <div className="guide">
      <PageHead title={t('title')} meta={t('meta')} />

      <section className="guide__section" aria-labelledby="guide-type">
        <h2 id="guide-type">{t('sections.type.title')}</h2>
        <p className="guide__note">{t('sections.type.note')}</p>

        <div className="type-list">
          {typeRows.map((row) => (
            <div className="type-row" key={row.key}>
              <span className="type-row__role">{t(`type.roles.${row.key}`)}</span>
              <span className={`type-row__sample ${row.cls}`}>{t(`type.${row.sample}`)}</span>
              <span className="type-row__value">{row.size}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="guide__section" aria-labelledby="guide-color">
        <h2 id="guide-color">{t('sections.color.title')}</h2>
        <p className="guide__note">{t('sections.color.note')}</p>

        <div className="swatches">
          {swatches.map((name) => (
            <div className="swatch" key={name}>
              <div className={`swatch__chip sw--${name}`} />
              <div className="swatch__body">
                <span className="swatch__name">{`--color-${name}`}</span>
                <span className="swatch__role">{t(`color.roles.${name}`)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="guide__section" aria-labelledby="guide-keys">
        <h2 id="guide-keys">{t('sections.keys.title')}</h2>
        <p className="guide__note">{t('sections.keys.note')}</p>

        <div className="states">
          {keyStates.map((state) => (
            <div className="state-row" key={state}>
              <span className="state-row__label">
                {t(`states.${state === 'default' ? 'default' : state}`)}
              </span>
              {renderKey('primary', t('keys.labels.primary'), state)}
              {renderKey('paper', t('keys.labels.paper'), state)}
              {renderKey('quiet', t('keys.labels.quiet'), state)}
            </div>
          ))}
        </div>
      </section>

      <section className="guide__section" aria-labelledby="guide-fields">
        <h2 id="guide-fields">{t('sections.fields.title')}</h2>
        <p className="guide__note">{t('sections.fields.note')}</p>

        <div className="fields-grid">
          <TextField
            id="f-default"
            label={t('fields.login')}
            placeholder={t('fields.placeholder')}
            autoComplete="username"
            help={t('fields.help')}
          />
          <TextField
            id="f-focus"
            label={t('fields.login')}
            defaultValue={t('fields.value')}
            className="is-focus"
            help={t('fields.help')}
          />
          <TextField
            id="f-error"
            label={t('fields.login')}
            defaultValue={t('fields.value')}
            error={t('fields.error')}
          />
          <TextField
            id="f-disabled"
            label={t('fields.login')}
            defaultValue={t('fields.disabledValue')}
            disabled
            help={t('fields.help')}
          />
          <TextField
            id="f-loading"
            label={t('fields.login')}
            defaultValue={t('fields.loadingValue')}
            slot={<span className="spinner" />}
            help={t('fields.help')}
          />
          <TextField
            id="f-success"
            label={t('fields.login')}
            defaultValue={t('fields.value')}
            slot={<span className="field__slot--ok">✓</span>}
            help={t('fields.successHelp')}
          />
        </div>
      </section>

      <section className="guide__section" aria-labelledby="guide-panels">
        <h2 id="guide-panels">{t('sections.panels.title')}</h2>
        <p className="guide__note">{t('sections.panels.note')}</p>

        <div className="panels">
          <CutPanel>
            <p className="panel__title">{t('panels.cut')}</p>
            <p className="t-body">{t('panels.cutLine')}</p>
          </CutPanel>

          <CutPanel graphite>
            <div className="graphite__meta">
              <span>{t('panels.graphiteTitle')}</span>
              <span>{t('panels.graphiteMeta')}</span>
            </div>
            <pre className="proposal-code">{(t('panels.proposal', { returnObjects: true }) as string[]).join('\n')}</pre>
          </CutPanel>
        </div>
      </section>

      <section className="guide__section" aria-labelledby="guide-table">
        <h2 id="guide-table">{t('sections.table.title')}</h2>
        <p className="guide__note">{t('sections.table.note')}</p>

        <div className="table-skin">
          <Table
            size="small"
            pagination={false}
            rowKey="key"
            dataSource={typeRows.map((row) => ({ ...row }))}
            columns={[
              {
                title: t('table.columns.role'),
                dataIndex: 'key',
                render: (_value: string, row: (typeof typeRows)[number]) => t(`type.roles.${row.key}`),
              },
              {
                title: t('table.columns.value'),
                dataIndex: 'size',
                className: 'num',
                width: 120,
              },
              {
                title: t('table.columns.sample'),
                dataIndex: 'sample',
                render: (_value: string, row: (typeof typeRows)[number]) => (
                  <span className={row.cls}>{t(`type.${row.sample}`)}</span>
                ),
              },
            ]}
          />
        </div>
      </section>

      <section className="guide__section" aria-labelledby="guide-status">
        <h2 id="guide-status">{t('sections.status.title')}</h2>
        <p className="guide__note">{t('sections.status.note')}</p>

        <div className="statuses">
          <StatusText tone="hard">{t('status.hard')}</StatusText>
          <StatusText>{t('status.soft')}</StatusText>
          <StatusText tone="ok">{t('status.ok')}</StatusText>
          <VersionTag state="draft" label={tc('version.draft')} />
          <VersionTag state="approved" label={tc('version.approved')} />
          <VersionTag state="archived" label={tc('version.archived')} />
        </div>
      </section>

      <section className="guide__section" id="warnings" aria-labelledby="guide-warnings">
        <h2 id="guide-warnings">{t('sections.warnings.title')}</h2>
        <p className="guide__note">{t('sections.warnings.note')}</p>

        <WarningList
          labels={{ hard: t('status.hard'), soft: t('status.soft'), open: t('warnings.link') }}
          items={[
            { id: 'w-1', severity: 'hard', text: t('warnings.one'), href: '#warnings' },
            { id: 'w-2', severity: 'soft', text: t('warnings.two'), href: '#warnings' },
          ]}
        />
      </section>

      <section className="guide__section" aria-labelledby="guide-empty">
        <h2 id="guide-empty">{t('sections.empty.title')}</h2>
        <p className="guide__note">{t('sections.empty.note')}</p>

        <EmptyState
          title={t('empty.title')}
          line={t('empty.line')}
          action={
            <Key variant="primary" disabled>
              {t('empty.action')}
            </Key>
          }
        />
      </section>
    </div>
  )
}

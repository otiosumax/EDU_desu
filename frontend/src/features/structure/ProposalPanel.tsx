import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Discipline, Proposal } from '../../api/types'
import { Key } from '../../shared/Key'

export function ProposalPanel({
  proposal,
  discipline,
  running,
  failed,
  applying,
  onApply,
  onRegenerate,
  onClose,
}: {
  proposal: Proposal | null
  discipline: Discipline
  running: boolean
  failed: boolean
  applying: boolean
  onApply: () => Promise<void>
  onRegenerate: (remark: string) => Promise<void>
  onClose: () => void
}) {
  const { t } = useTranslation('structure')
  const [remarkOpen, setRemarkOpen] = useState(false)
  const [remark, setRemark] = useState(proposal?.remark ?? '')

  return (
    <section className="proposal cut cut--pad graphite" aria-labelledby="proposal-title">
      <div className="graphite__meta">
        <h2 className="proposal__title" id="proposal-title">
          {t('proposal.title')}
        </h2>
        {proposal ? (
          <span>{t('proposal.meta', { model: proposal.model, prompt: proposal.promptVersion })}</span>
        ) : (
          <span>{discipline.code}</span>
        )}
      </div>

      {proposal?.remark ? <p className="proposal__remark">{t('proposal.remarkLine', { remark: proposal.remark })}</p> : null}

      {running ? (
        <div className="proposal__state" role="status">
          <span>{t('proposal.running')}</span>
          <span className="proposal__bar" aria-hidden="true" />
          <span className="proposal__hint">{t('proposal.runningHint')}</span>
        </div>
      ) : null}

      {failed && !running ? (
        <div className="proposal__state" role="alert">
          <span className="proposal__failed">{t('proposal.failed')}</span>
          <span className="proposal__hint">{t('proposal.failedHint')}</span>
          <div className="proposal__actions">
            <Key onClick={() => void onRegenerate(proposal?.remark ?? remark)}>{t('proposal.retry')}</Key>
            <Key variant="quiet" onClick={onClose}>
              {t('proposal.close')}
            </Key>
          </div>
        </div>
      ) : null}

      {proposal && !running && !failed ? (
        <>
          <table className="proposal__table">
            <thead>
              <tr>
                <th scope="col">{t('proposal.columns.topic')}</th>
                <th scope="col" className="proposal__num">
                  {t('proposal.columns.current')}
                </th>
                <th scope="col" className="proposal__num">
                  {t('proposal.columns.proposed')}
                </th>
                <th scope="col">{t('proposal.columns.rationale')}</th>
              </tr>
            </thead>
            <tbody>
              {discipline.topics.map((topic) => {
                const proposed = proposal.topics.find((entry) => entry.topicId === topic.id)
                const weight = proposed?.weight ?? topic.weight
                const tone = weight > topic.weight ? 'up' : weight < topic.weight ? 'down' : 'same'
                return (
                  <tr key={topic.id}>
                    <td>{topic.name}</td>
                    <td className="proposal__num">{topic.weight}</td>
                    <td className={`proposal__num proposal__num--${tone}`}>{weight}</td>
                    <td className="proposal__rationale">{proposed?.rationale}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {remarkOpen ? (
            <div className="proposal__remark-form">
              <label className="proposal__label" htmlFor="proposal-remark">
                {t('proposal.remarkLabel')}
              </label>
              <textarea
                id="proposal-remark"
                className="input proposal__textarea"
                rows={2}
                value={remark}
                placeholder={t('proposal.remarkPlaceholder')}
                onChange={(event) => setRemark(event.target.value)}
              />
              <div className="proposal__actions">
                <Key
                  onClick={() => {
                    void onRegenerate(remark.trim())
                    setRemarkOpen(false)
                  }}
                >
                  {t('proposal.send')}
                </Key>
                <Key variant="quiet" onClick={() => setRemarkOpen(false)}>
                  {t('proposal.cancel')}
                </Key>
              </div>
            </div>
          ) : (
            <div className="proposal__actions">
              <Key loading={applying} onClick={() => void onApply()}>
                {t('proposal.apply')}
              </Key>
              <Key variant="quiet" onClick={() => setRemarkOpen(true)}>
                {t('proposal.remark')}
              </Key>
              <Key variant="quiet" onClick={onClose}>
                {t('proposal.close')}
              </Key>
            </div>
          )}
        </>
      ) : null}

      {!proposal && !running && !failed ? (
        <div className="proposal__state">
          <span className="proposal__hint">{t('proposal.empty')}</span>
          <div className="proposal__actions">
            <Key onClick={() => void onRegenerate('')}>{t('proposal.ask')}</Key>
          </div>
        </div>
      ) : null}
    </section>
  )
}

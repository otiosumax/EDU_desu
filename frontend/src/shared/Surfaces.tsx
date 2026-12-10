import type { ReactNode } from 'react'

export function CutPanel({
  children,
  padded = true,
  className,
  graphite = false,
}: {
  children: ReactNode
  padded?: boolean
  className?: string
  graphite?: boolean
}) {
  const cls = ['cut', padded && 'cut--pad', graphite && 'graphite', className].filter(Boolean).join(' ')
  return <section className={cls}>{children}</section>
}

export function StatusText({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'hard' | 'ok'
  children: ReactNode
}) {
  return (
    <span className={tone === 'neutral' ? 'status' : `status status--${tone}`}>
      {tone === 'hard' ? (
        <span className="status__mark" aria-hidden="true">
          !
        </span>
      ) : null}
      {tone === 'ok' ? (
        <span className="status__mark" aria-hidden="true">
          ✓
        </span>
      ) : null}
      {children}
    </span>
  )
}

export function VersionTag({ state, label }: { state: 'draft' | 'approved' | 'archived'; label: string }) {
  return (
    <span className="version">
      <span className={state === 'approved' ? 'version__tag version__tag--approved' : 'version__tag'}>{label}</span>
    </span>
  )
}

export function EmptyState({
  title,
  line,
  action,
}: {
  title: string
  line: string
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <p className="empty__title">{title}</p>
      <p className="empty__line">{line}</p>
      {action}
    </div>
  )
}

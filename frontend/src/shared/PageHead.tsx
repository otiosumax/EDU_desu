import type { ReactNode } from 'react'

export interface PageHeadProps {
  title: ReactNode
  meta?: ReactNode
  actions?: ReactNode
}

export function PageHead({ title, meta, actions }: PageHeadProps) {
  return (
    <div className="pagehead">
      <div>
        <h1>{title}</h1>
        {meta ? <p className="pagehead__meta">{meta}</p> : null}
      </div>
      {actions ? <div className="pagehead__actions">{actions}</div> : null}
    </div>
  )
}

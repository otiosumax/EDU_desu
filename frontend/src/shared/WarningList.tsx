import { Link } from 'react-router'

export interface WarningItem {
  id: string
  severity: 'hard' | 'soft'
  text: string
  href: string
}

export function WarningList({
  items,
  labels,
}: {
  items: WarningItem[]
  labels: { hard: string; soft: string; open: string }
}) {
  return (
    <div className="warnings">
      {items.map((item) => (
        <div key={item.id} className={item.severity === 'hard' ? 'warning warning--hard' : 'warning'}>
          <span className="warning__sev">{labels[item.severity]}</span>
          <span className="warning__text">{item.text}</span>
          <Link className="link" to={item.href}>
            {labels.open}
          </Link>
        </div>
      ))}
    </div>
  )
}

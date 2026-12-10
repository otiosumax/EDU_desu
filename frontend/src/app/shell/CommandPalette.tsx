import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { devDestinations, destinations } from '../nav'

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const items = useMemo(
    () => [...destinations, ...devDestinations].map((item) => ({ ...item, label: t(item.labelKey) })),
    [t],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return items
    return items.filter((item) => item.label.toLowerCase().includes(needle))
  }, [items, query])

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    inputRef.current?.focus()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    const current = filtered[active]
    if (!current) return
    document.getElementById(`palette-item-${current.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, filtered])

  const select = (index: number) => {
    const item = filtered[index]
    if (!item) return
    onClose()
    navigate(item.to)
  }

  return (
    <dialog
      ref={dialogRef}
      className="palette"
      aria-label={t('palette.title')}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <div className="palette__inner">
        <div className="palette__field">
          <input
            ref={inputRef}
            className="input"
            type="text"
            value={query}
            placeholder={t('palette.placeholder')}
            aria-label={t('palette.placeholder')}
            aria-controls="palette-list"
            aria-activedescendant={filtered[active] ? `palette-item-${filtered[active].id}` : undefined}
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((index) => Math.min(index + 1, filtered.length - 1))
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((index) => Math.max(index - 1, 0))
              }
              if (event.key === 'Enter') {
                event.preventDefault()
                select(active)
              }
            }}
          />
        </div>
        {filtered.length > 0 ? (
          <ul className="palette__list" id="palette-list" role="listbox" aria-label={t('palette.title')}>
            {filtered.map((item, index) => (
              <li
                key={item.id}
                id={`palette-item-${item.id}`}
                role="option"
                aria-selected={index === active}
                className="palette__item"
                onMouseMove={() => setActive(index)}
                onClick={() => select(index)}
              >
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="palette__empty">{t('palette.empty')}</p>
        )}
        <p className="palette__hint">{t('palette.hint')}</p>
      </div>
    </dialog>
  )
}

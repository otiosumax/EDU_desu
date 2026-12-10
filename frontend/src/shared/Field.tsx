import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'slot'> {
  id: string
  label: string
  help?: string
  error?: string
  slot?: ReactNode
  inputRef?: Ref<HTMLInputElement>
}

export function TextField({ id, label, help, error, slot, inputRef, className, ...rest }: TextFieldProps) {
  const describedBy = help || error ? `${id}-help` : undefined
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="field__control">
        <input
          {...rest}
          ref={inputRef}
          id={id}
          className={['input', className].filter(Boolean).join(' ')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        {slot ? (
          <span className={error ? 'field__slot field__slot--error' : 'field__slot'} aria-hidden="true">
            {slot}
          </span>
        ) : null}
      </div>
      <p id={`${id}-help`} className={error ? 'field__help field__help--error' : 'field__help'}>
        {error ?? help}
      </p>
    </div>
  )
}

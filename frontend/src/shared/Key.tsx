import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

type Variant = 'paper' | 'primary' | 'quiet'
type Size = 'md' | 'sm'

const classes = (variant: Variant, size: Size, extra?: string) =>
  ['key', variant !== 'paper' && `key--${variant}`, size === 'sm' && 'key--sm', extra]
    .filter(Boolean)
    .join(' ')

export interface KeyProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
}

export function Key({
  variant = 'paper',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: KeyProps) {
  return (
    <button
      {...rest}
      type={type}
      className={classes(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {children}
    </button>
  )
}

export interface KeyLinkProps extends LinkProps {
  variant?: Variant
  size?: Size
  children: ReactNode
}

export function KeyLink({ variant = 'paper', size = 'md', className, children, ...rest }: KeyLinkProps) {
  return (
    <Link {...rest} className={classes(variant, size, className)}>
      {children}
    </Link>
  )
}

import type { ComponentProps, ReactNode } from 'react'
import { buttonClass, type Variant } from './buttonClass'

interface ButtonProps extends ComponentProps<'button'> {
  readonly variant?: Variant
  /** Square icon-only button. Give it an aria-label. */
  readonly iconOnly?: boolean
  readonly icon?: ReactNode
}

export function Button({ variant = 'secondary', iconOnly = false, icon, className = '', type = 'button', children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={`${buttonClass(variant, iconOnly ? 'icon' : 'text')} ${className}`} {...rest}>
      {icon}
      {children}
    </button>
  )
}

import { cn } from './cn'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'dangerSoft'
  | 'accent'
export type ButtonSize = 'sm' | 'md' | 'lg'

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-primary bg-primary text-on-primary hover:-translate-y-px hover:bg-primary-hover hover:shadow-[0_4px_12px_rgba(74,124,89,0.3)]',
  secondary:
    'border border-line-strong bg-surface text-fg hover:bg-surface-2',
  ghost:
    'border border-transparent bg-transparent text-fg hover:bg-surface-2',
  danger:
    'border border-danger bg-danger text-on-danger hover:bg-danger-hover',
  dangerSoft:
    'border border-danger/30 bg-danger-soft text-danger hover:bg-danger hover:text-on-danger',
  accent:
    'border border-accent/30 bg-accent-soft text-accent-ink hover:bg-accent hover:text-on-accent',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 gap-1.5 px-3 text-xs',
  md: 'min-h-11 gap-2 px-4 text-sm',
  lg: 'min-h-12 gap-2 px-5 text-base',
}

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(
    'inline-flex cursor-pointer items-center justify-center rounded-lg font-medium tracking-[0.02em] transition-[background-color,box-shadow,transform,color] duration-150 select-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
    variants[variant],
    sizes[size],
    className,
  )
}

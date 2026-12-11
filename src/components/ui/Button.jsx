const variantClasses = {
  primary:
    'button-primary inline-flex items-center justify-center gap-2 rounded-full bg-btn-primary text-brand-white font-semibold transition-colors duration-150 hover:bg-btn-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-btn-focus disabled:opacity-50 disabled:cursor-not-allowed',
  secondary:
    'inline-flex items-center justify-center gap-2 rounded-full border border-btn-secondary-border bg-brand-white text-brand-ink font-semibold transition-colors duration-150 hover:bg-btn-secondary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-btn-focus disabled:opacity-50 disabled:cursor-not-allowed',
  dark:
    'button-dark inline-flex items-center justify-center gap-2 rounded-full bg-btn-dark text-brand-white font-semibold transition-colors duration-150 hover:bg-btn-dark-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-btn-dark-focus disabled:opacity-50 disabled:cursor-not-allowed',
  outline:
    'button-outline inline-flex items-center justify-center gap-2 rounded-full border border-btn-primary bg-transparent text-btn-primary font-semibold transition-colors duration-150 hover:bg-btn-outline-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-btn-focus disabled:opacity-50 disabled:cursor-not-allowed',
  ghost:
    'inline-flex items-center justify-center gap-2 rounded-full bg-transparent text-brand-ink font-semibold transition-colors duration-150 hover:bg-btn-outline-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-btn-focus disabled:opacity-50 disabled:cursor-not-allowed',
  link: 'text-link',
}

const sizeClasses = {
  sm: 'min-h-[34px] px-3.5 text-[length:var(--type-caption)] leading-[var(--type-caption-lh)]',
  md: 'min-h-[40px] px-5 text-[length:var(--type-button)] leading-[var(--type-button-lh)]',
  lg: 'min-h-[46px] px-6 text-[length:var(--type-body)] leading-[var(--type-card-lh)]',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon = null,
  rightIcon = null,
  className = '',
  type = 'button',
  disabled = false,
  children,
  ...props
}) {
  const isLink = variant === 'link'
  const classes = [
    variantClasses[variant] || variantClasses.primary,
    !isLink ? sizeClasses[size] || sizeClasses.md : '',
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...props}>
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  )
}
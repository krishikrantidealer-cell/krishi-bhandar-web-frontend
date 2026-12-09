const variantClasses = {
  primary:
    'button-primary inline-flex items-center justify-center gap-2 rounded-full bg-[#1d422f] text-white font-semibold transition-colors duration-150 hover:bg-[#28543b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d422f] disabled:opacity-50 disabled:cursor-not-allowed',
  secondary:
    'inline-flex items-center justify-center gap-2 rounded-full border border-[#c8d3ca] bg-white text-[#123b2a] font-semibold transition-colors duration-150 hover:bg-[#f3f5f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d422f] disabled:opacity-50 disabled:cursor-not-allowed',
  dark:
    'button-dark inline-flex items-center justify-center gap-2 rounded-full bg-[#123b2a] text-white font-semibold transition-colors duration-150 hover:bg-[#1d422f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123b2a] disabled:opacity-50 disabled:cursor-not-allowed',
  outline:
    'button-outline inline-flex items-center justify-center gap-2 rounded-full border border-[#1d422f] bg-transparent text-[#1d422f] font-semibold transition-colors duration-150 hover:bg-[#ecf6ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d422f] disabled:opacity-50 disabled:cursor-not-allowed',
  ghost:
    'inline-flex items-center justify-center gap-2 rounded-full bg-transparent text-[#123b2a] font-semibold transition-colors duration-150 hover:bg-[#ecf6ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d422f] disabled:opacity-50 disabled:cursor-not-allowed',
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
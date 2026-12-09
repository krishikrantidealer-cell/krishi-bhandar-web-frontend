const variantClasses = {
  discount: 'bg-[#9c412b] text-white',
  category: 'bg-[#d6e7d8] text-[#2b4e38]',
  success: 'bg-[#e6f4ec] text-[#1e7a44]',
  warning: 'bg-[#fef5e7] text-[#b4690e]',
  neutral: 'bg-[#f3f5f0] text-[#4b5c56]',
}

const sizeClasses = {
  sm: 'px-2 py-0.5 text-[length:var(--type-label)] leading-[var(--type-label-lh)] tracking-[var(--type-label-ls)]',
  md: 'px-2.5 py-0.5 text-[length:var(--type-label)] leading-[var(--type-label-lh)] tracking-[var(--type-label-ls)]',
}

export default function Badge({
  variant = 'neutral',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const classes = [
    'inline-flex w-fit max-w-full items-center rounded-full font-semibold uppercase leading-tight whitespace-nowrap',
    variantClasses[variant] || variantClasses.neutral,
    sizeClasses[size] || sizeClasses.md,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} {...props}>
      {children}
    </span>
  )
}
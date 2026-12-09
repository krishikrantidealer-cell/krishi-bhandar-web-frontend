const variantClasses = {
  product: 'border border-[#a8d5ad] bg-[#ecf6ec]',
  elevated: 'border border-[#e2e8df] bg-white shadow-[0_2px_8px_rgba(18,59,42,0.04)]',
  tinted: 'border border-[#d5e6d7] bg-[#f2f9f2]',
}

const paddingClasses = {
  none: '',
  sm: 'p-3',
  md: 'p-4 sm:p-5',
}

export default function Card({
  as: Component = 'div',
  variant = 'elevated',
  padding = 'none',
  interactive = false,
  className = '',
  children,
  ...props
}) {
  const classes = [
    'rounded-[16px] transition-all duration-200',
    variantClasses[variant] || variantClasses.elevated,
    paddingClasses[padding] ?? paddingClasses.none,
    interactive ? 'hover:-translate-y-0.5 hover:border-[#7cc084] hover:shadow-[0_10px_24px_rgba(29,66,47,0.10)]' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  )
}

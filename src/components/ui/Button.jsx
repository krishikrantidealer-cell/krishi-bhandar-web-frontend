const variantClasses = {
  primary: 'button-primary',
  dark: 'button-dark',
  outline: 'button-outline',
  link: 'text-link',
}

export default function Button({ variant = 'primary', className = '', type = 'button', children, ...props }) {
  const classes = [variantClasses[variant] || variantClasses.primary, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props}>{children}</button>
}

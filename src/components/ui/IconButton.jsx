export default function IconButton({ className = '', type = 'button', children, ...props }) {
  const classes = ['icon-button', className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props}>{children}</button>
}

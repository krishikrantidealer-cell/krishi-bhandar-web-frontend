export default function SectionHeader({
  as: Component = 'div',
  eyebrow,
  title,
  description,
  action = null,
  headingId,
  className = '',
  copyClassName = '',
}) {
  return (
    <Component className={`section-heading ${className}`.trim()}>
      <div className={copyClassName || undefined}>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 id={headingId}>
          {typeof title === 'string' ? (
            <>
              {title}
              <span>.</span>
            </>
          ) : (
            title
          )}
        </h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </Component>
  )
}

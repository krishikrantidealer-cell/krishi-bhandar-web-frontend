import { useId } from 'react'

export default function Input({
  id: providedId,
  label,
  error,
  helperText,
  leftIcon = null,
  rightElement = null,
  variant = 'default',
  className = '',
  wrapperClassName = '',
  required = false,
  ...props
}) {
  const generatedId = useId()
  const inputId = providedId || generatedId
  const radiusClass = variant === 'pill' ? 'rounded-full' : 'rounded-[8px]'
  const borderClass = error
    ? 'border-[#9c412b] focus-within:ring-2 focus-within:ring-[#9c412b]/20'
    : 'border-[#c8d3ca] focus-within:border-[#1d422f] focus-within:ring-2 focus-within:ring-[#1d422f]/15'

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`.trim()}>
      {label && (
        <label htmlFor={inputId} className="text-[length:var(--type-body-sm)] leading-[var(--type-body-sm-lh)] font-semibold text-[#123b2a]">
          {label}
          {required && <span className="ml-0.5 text-[#9c412b]" aria-hidden="true">*</span>}
        </label>
      )}
      <div
        className={`flex min-h-[40px] items-center gap-2 border bg-white px-3 transition-colors duration-150 ${radiusClass} ${borderClass}`}
      >
        {leftIcon && <span className="shrink-0 text-[#4b5c56]">{leftIcon}</span>}
        <input
          id={inputId}
          required={required}
          aria-invalid={Boolean(error)}
          className={`w-full min-w-0 bg-transparent text-[length:var(--type-support)] leading-[var(--type-support-lh)] text-[#123b2a] placeholder:text-[#8a9891] focus:outline-none ${className}`.trim()}
          {...props}
        />
        {rightElement && <span className="shrink-0">{rightElement}</span>}
      </div>
      {error ? (
        <p className="text-[length:var(--type-caption)] leading-[var(--type-caption-lh)] font-medium text-[#9c412b]" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-[length:var(--type-caption)] leading-[var(--type-caption-lh)] text-[#4b5c56]">{helperText}</p>
      ) : null}
    </div>
  )
}
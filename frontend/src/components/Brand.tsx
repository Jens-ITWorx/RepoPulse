type BrandMarkProps = {
  size?: number
  label?: string
  className?: string
}

/**
 * RepoPulse's mark combines a bounded repository topology with a measured
 * signal. It is deliberately geometric so it stays legible at favicon size.
 */
export function BrandMark({ size = 32, label = 'RepoPulse', className = '' }: BrandMarkProps) {
  return (
    <svg className={`brand-svg ${className}`} width={size} height={size} viewBox="0 0 32 32" role={label ? 'img' : undefined} aria-label={label || undefined} xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" fill="currentColor" opacity=".14" />
      <path d="M7 9.5h5.1l2.2 2.2H25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 22.5h5.1l2.2-2.2H25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.8 16h2.1l1.55-3.1 2.15 6.2 1.35-3.1H25" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="7" cy="9.5" r="2" fill="currentColor" />
      <circle cx="7" cy="22.5" r="2" fill="currentColor" />
      <circle cx="25" cy="16" r="2" fill="currentColor" />
    </svg>
  )
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-lockup-copy">
      <BrandMark size={compact ? 28 : 32} label="RepoPulse mark" />
      {!compact && <span><strong>RepoPulse</strong><small>repository intelligence</small></span>}
    </span>
  )
}

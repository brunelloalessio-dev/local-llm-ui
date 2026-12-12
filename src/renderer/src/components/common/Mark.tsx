/**
 * The candle flame, the mark of the app.
 *
 * @param props.size width and height in pixels
 * @param props.lit whether it is lit: with halo and animated parts (see the candela classes)
 * @returns a decorative SVG
 * @example <Mark size={26} lit />
 */
export function Mark({ size = 16, lit = false }: { size?: number; lit?: boolean }) {
  if (!lit) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <path style={{ fill: 'rgb(var(--cream))' }} d="M32 7.7 44.5 32a14.1 14.1 0 1 1-25 0Z" />
        <ellipse cx="32" cy="40.3" rx="4.6" ry="7" fill="#e7a33a" />
      </svg>
    )
  }

  return (
    <span className="candela-soffio" style={{ width: size, height: size }}>
      <svg className="candela" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <filter id="lume-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>
        <ellipse
          className="candela-alone"
          cx="32"
          cy="40"
          rx="13"
          ry="15"
          fill="#e7a33a"
          opacity="0.28"
          filter="url(#lume-glow)"
        />
        <path style={{ fill: 'rgb(var(--cream))' }} d="M32 7.7 44.5 32a14.1 14.1 0 1 1-25 0Z" />
        <path className="candela-lingua" fill="#f2c98a" d="M32 18.5 38.2 33.2a7.2 7.2 0 1 1-12.4 0Z" />
        <ellipse className="candela-cuore" cx="32" cy="40.3" rx="4.6" ry="7" fill="#e7a33a" />
        <ellipse className="candela-punta" cx="32" cy="37.2" rx="1.7" ry="2.6" fill="#fff6e4" />
      </svg>
    </span>
  )
}

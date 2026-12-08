/**
 * The candle shown when the computer does not answer: wax, glowing wick and rising smoke.
 *
 * @returns a decorative drawing, hidden from screen readers
 */
export function CandelaSpenta() {
  return (
    <svg width="112" height="140" viewBox="0 0 120 150" aria-hidden="true">
      <ellipse cx="60" cy="138" rx="34" ry="5" fill="#1d1b19" />
      <path d="M44 86q0-6 6-6h20q6 0 6 6v50H44Z" fill="#a8a299" />
      {/* The dripped wax */}
      <path d="M44 86q0-6 6-6h20q6 0 6 6v3q-4 0-4 8t-5 6q-4 0-4-9t-6-4H44Z" fill="#c9c3b8" />
      <path d="M60 80q0-6 3-10" fill="none" stroke="#4a443d" strokeWidth="2.4" strokeLinecap="round" />
      <circle className="spenta-brace" cx="63" cy="70" r="2.4" fill="#e7a33a" />
      <path className="spenta-fumo" d="M63 66C54 54 72 46 63 34S58 16 66 4" />
      <path className="spenta-fumo spenta-fumo-dopo" d="M63 66C70 52 55 46 65 30S70 16 61 6" />
    </svg>
  )
}

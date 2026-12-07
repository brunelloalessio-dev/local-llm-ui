export function Mark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path fill="#f4efe6" d="M32 7.7 44.5 32a14.1 14.1 0 1 1-25 0Z" />
      <ellipse cx="32" cy="40.3" rx="4.6" ry="7" fill="#e7a33a" />
    </svg>
  )
}

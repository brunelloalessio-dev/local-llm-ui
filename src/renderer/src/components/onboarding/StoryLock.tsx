import { type CSSProperties } from 'react'
import { RECOVERY_WORDS } from '../../../../shared/recoveryWords'

/** Twelve words of the list, always the same: a picture, never a real phrase. */
const WORDS = [3, 41, 77, 102, 150, 188, 230, 271, 305, 342, 380, 420].map(
  (n) => RECOVERY_WORDS[n % RECOVERY_WORDS.length]
)

/**
 * The picture of the second card of the 2.0 story: twelve words fall one by one, then gather into
 * the middle and a lock closes over them. With «Less motion» only the lock is shown.
 *
 * @returns the picture
 */
export function StoryLock() {
  return (
    <div className="relative grid min-h-36 place-items-center" aria-hidden="true">
      <div className="grid grid-cols-4 gap-x-2.5 gap-y-1.5 font-mono text-xs">
        {WORDS.map((word, i) => (
          <span
            key={word}
            className="storia-parola rounded-lg border border-white/10 bg-overlay px-2 py-0.5 text-white/70"
            style={
              {
                '--i': i,
                '--gx': `${(1.5 - (i % 4)) * 60}px`,
                '--gy': `${(1 - Math.floor(i / 4)) * 28}px`
              } as CSSProperties
            }
          >
            {word}
          </span>
        ))}
      </div>
      <svg className="storia-lucchetto absolute" width="70" height="80" viewBox="0 0 70 80">
        <path
          d="M18 36 V24 a17 17 0 0 1 34 0 V36"
          fill="none"
          stroke="rgb(var(--ink) / 0.8)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <rect x="10" y="34" width="50" height="40" rx="10" fill="rgb(var(--ink) / 0.9)" />
        <circle cx="35" cy="52" r="5" fill="rgb(var(--accent))" />
      </svg>
    </div>
  )
}

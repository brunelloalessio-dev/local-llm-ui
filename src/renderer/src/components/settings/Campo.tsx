import type { ReactNode } from 'react'

/**
 * A setting with a wide control: name above, explanation below.
 *
 * @param props.label name of the setting
 * @param props.hint explanation under the control
 * @param props.conta character count shown next to the name, e.g. "12 / 8000"
 * @param props.children the control
 * @returns the labelled block
 */
export function Campo({ label, hint, conta, children }: { label: string; hint?: string; conta?: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <label className="block">
        <span className="mb-2 flex items-baseline justify-between gap-3">
          {label}
          {conta && <span className="text-[11px] text-white/35">{conta}</span>}
        </span>
        {children}
      </label>
      {hint && <p className="mt-1 text-xs leading-5 text-white/45">{hint}</p>}
    </div>
  )
}

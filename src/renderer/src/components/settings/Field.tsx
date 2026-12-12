import type { ReactNode } from 'react'

/**
 * A setting with a wide control: name above, explanation below.
 *
 * @param props.label name of the setting, with a `CharacterCount` next to it if the text has a limit
 * @param props.hint explanation under the control
 * @param props.children the control
 * @returns the labelled block
 */
export function Field({ label, hint, children }: { label: ReactNode; hint?: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <label className="block">
        <span className="mb-2 flex items-baseline justify-between gap-3">{label}</span>
        {children}
      </label>
      {hint && <p className="mt-1 text-xs leading-5 text-white/50">{hint}</p>}
    </div>
  )
}

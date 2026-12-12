import type { ToolTrace } from '../../../../shared/types'

/**
 * One tool call, closed on its label and open on the details.
 *
 * @param props.trace the call
 * @returns the expandable row
 */
export function Trace({ trace }: { trace: ToolTrace }) {
  return (
    <details className="group rounded-xl bg-white/[0.04] px-3 py-2 text-sm text-white/70">
      <summary className="flex cursor-pointer list-none items-center gap-2">
        <svg className="h-3 w-3 shrink-0 transition group-open:rotate-90" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <span className="truncate">{trace.label}</span>
      </summary>
      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs leading-5 text-white/60">
        {trace.detail}
      </pre>
    </details>
  )
}

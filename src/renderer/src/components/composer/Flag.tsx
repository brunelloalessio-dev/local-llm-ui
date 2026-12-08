import type { ReactNode } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'

/**
 * An on/off button of the composer, with a tooltip.
 *
 * @param props.pressed whether it is on
 * @param props.disabled whether it can be pressed
 * @param props.label name read by screen readers
 * @param props.hint text of the tooltip
 * @param props.onClick toggles it
 * @param props.children icon and short name
 * @returns the button with its tooltip
 */
export function Flag({
  pressed,
  disabled,
  label,
  hint,
  onClick,
  children
}: {
  pressed: boolean
  disabled: boolean
  label: string
  hint: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-pressed={pressed}
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
          className={`flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs disabled:opacity-50 md:h-auto md:w-auto md:px-2.5 md:py-1.5 ${
            pressed ? 'tono' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={8}
          className="tono z-30 max-w-[220px] rounded-lg px-2.5 py-1.5 text-xs shadow-lg"
        >
          {hint}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

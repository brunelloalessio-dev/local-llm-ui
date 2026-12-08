import type { ReactElement } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'

/**
 * A tooltip of the composer, above the button it explains.
 *
 * @param props.text what the tooltip says
 * @param props.children the button; it must be a single element that accepts a ref
 * @returns the button with its tooltip
 */
export function Hint({ text, children }: { text: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={8}
          className="tono z-30 max-w-[220px] rounded-lg px-2.5 py-1.5 text-xs shadow-lg"
        >
          {text}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

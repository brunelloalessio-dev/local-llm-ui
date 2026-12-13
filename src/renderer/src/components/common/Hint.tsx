import type { ReactElement } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { hintEscapes } from './hintEscape'

/**
 * A tooltip above the button it explains, for the buttons that show only an icon. It shows on hover
 * and with the keyboard; a finger never opens it.
 *
 * @param props.text what the tooltip says; without it the button is shown alone
 * @param props.keys the keyboard shortcut of the button, when it has one
 * @param props.children the button; it must be a single element that accepts a ref
 * @returns the button with its tooltip
 */
export function Hint({ text, keys, children }: { text: string | undefined; keys?: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        asChild
        // ! A menu or a sheet hands the focus back to its button: after a mouse click that must not open the tooltip.
        onFocus={(event) => {
          if (!event.currentTarget.matches(':focus-visible')) event.preventDefault()
        }}
      >
        {children}
      </Tooltip.Trigger>
      {text && (
        <Tooltip.Portal>
          <Tooltip.Content
            side="top"
            sideOffset={8}
            collisionPadding={8}
            onEscapeKeyDown={(event) => hintEscapes.add(event)}
            className="tono z-60 flex max-w-[260px] items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs shadow-xl"
          >
            {text}
            {keys && (
              <kbd className="shrink-0 rounded-md border border-current/30 px-1 font-sans text-micro">{keys}</kbd>
            )}
          </Tooltip.Content>
        </Tooltip.Portal>
      )}
    </Tooltip.Root>
  )
}

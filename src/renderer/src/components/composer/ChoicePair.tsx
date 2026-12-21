import { ModelMenu } from './ModelMenu'
import { ModeMenu } from './ModeMenu'

/**
 * The pill with the two menus that say where and how the message goes: mode (chat, …) and model.
 * No props. It sits above the text on a phone and in the bottom row on a computer, so `Composer`
 * draws it twice and shows one.
 *
 * @returns the pill
 */
export function ChoicePair() {
  return (
    <div className="flex h-9 w-fit min-w-0 max-w-full items-center rounded-full bg-white/[0.05]">
      <ModeMenu />
      <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />
      <ModelMenu />
    </div>
  )
}

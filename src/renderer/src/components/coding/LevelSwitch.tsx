import { CODING_LEVELS, type CodingLevel } from '../../../../shared/coding'
import { useLanguage } from '../../language'
import { useCoding } from './codingState'

/**
 * The three-position switch of a coding chat: always ask, once per session, act alone in this chat.
 * From the phone the level only goes down: the computer says so if one tries.
 *
 * @param props.conversationId the coding chat
 * @param props.level its level now
 * @param props.onProblem shows why the level did not change, or clears it
 * @returns the switch
 */
export function LevelSwitch({
  conversationId,
  level,
  onProblem
}: {
  conversationId: string
  level: CodingLevel
  onProblem: (text: string) => void
}) {
  const words = useLanguage().testi.coding.header
  const { run } = useCoding()

  /** Asks the computer for the new level. @param next the level picked */
  const pick = async (next: CodingLevel) => onProblem(await run(() => window.lume.livelloCoding(conversationId, next)))

  return (
    <div
      role="radiogroup"
      aria-label={words.levelNote}
      title={words.levelNote}
      className="app-no-drag flex shrink-0 rounded-full border border-white/20 p-0.5 text-xs"
    >
      {CODING_LEVELS.map((item) => (
        <button
          key={item}
          type="button"
          role="radio"
          aria-checked={item === level}
          title={`${words.levels[item]}. ${words.levelNote}`}
          onClick={() => item !== level && void pick(item)}
          className={`press whitespace-nowrap rounded-full px-2.5 py-1 ${
            item === level
              ? item === 'chat'
                ? 'bg-accent/20 text-white'
                : 'bg-white/15 text-white'
              : 'text-white/60 hover:text-white'
          }`}
        >
          {words.levelsShort[item]}
        </button>
      ))}
    </div>
  )
}

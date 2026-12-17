import { dayLabel } from '../../../../shared/messageDay'
import { useLanguage } from '../../language'

/**
 * The line between two days of a chat: «Ieri», «lunedì 14».
 *
 * @param props.at a moment of the day it names
 * @returns the heading
 */
export function DayHeading({ at }: { at: number }) {
  const { lingua, testi } = useLanguage()
  return (
    <p className="text-center text-xs text-white/70" role="separator">
      {dayLabel(at, Date.now(), lingua, testi.chat.dayWords)}
    </p>
  )
}

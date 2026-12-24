import { useState } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { daysToExam, todayCards } from '../../../../shared/studyReview'
import { useSheetActions, useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'

/**
 * The exams under the cards of today: a line for each chat that has one, saying how far off it is and whether today is
 * done, and the button that opens the dates of every chat with cards.
 *
 * @param props.onChange reads the cards of today again, once a date has changed
 * @returns the lines, the button and the date fields; nothing without cards
 */
export function ExamDays({ onChange }: { onChange: () => void }) {
  const t = useLanguage().testi.study
  const { mergeSnapshot } = useSheetActions()
  const { conversations } = useSheetData().state
  const [picking, setPicking] = useState(false)
  const [now] = useState(() => Date.now())
  const chats = conversations.filter((chat) => !chat.temporary && chat.messages.some((one) => one.studyCards?.length))
  if (!chats.length) return null
  const left = todayCards(conversations, now)

  /** Writes the date and reads the cards again. A computer that does not answer leaves it as it was. */
  async function choose(chat: string, day: string): Promise<void> {
    // ! Typed by hand, the year arrives a digit at a time («0002»): only a day still to come is saved.
    if (day && day < localDay(new Date(now))) return
    const result = await window.lume.dataEsame(chat, day).catch(() => null)
    if (!result?.ok) return
    mergeSnapshot(result.state)
    onChange()
  }

  return (
    <div className="mt-4 space-y-2">
      {chats.map((chat) => {
        const days = daysToExam(chat, now)
        const waiting = left.filter((card) => card.conversationId === chat.id).length
        if (days === null && !picking) return null
        return (
          <div key={chat.id} className="space-y-1">
            <p className="truncate text-xs text-white/70">{chat.title}</p>
            {days !== null && <p>{t.examLine(days, waiting)}</p>}
            {picking && (
              <input
                type="date"
                aria-label={t.examOf(chat.title)}
                min={localDay(new Date(now))}
                // ! Left to itself while typed: the saved value comes back only after the computer answers.
                defaultValue={chat.examDay ?? ''}
                onChange={(event) => void choose(chat.id, event.target.value)}
                className="field"
              />
            )}
          </div>
        )
      })}
      <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className="btn btn-ghost">
        {t.exam}
      </button>
    </div>
  )
}

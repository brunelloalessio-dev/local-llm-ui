import { useState } from 'react'
import type { MeetingLine } from '../../../../shared/meetings'
import { useLanguage } from '../../language'
import { useMeetingPlayback } from './meetingPlayback'

/**
 * The day and time written in the file name, shown in the language of the screen.
 * The numbers stay as they were saved: the file name is not a timezone.
 *
 * @param at - `yyyy-MM-dd HH:mm`
 * @param lingua - the language code
 * @returns the date and the time
 */
function whenOf(at: string, lingua: string): string {
  const [date, time] = at.split(' ')
  const [year, month, day] = date.split('-').map(Number)
  const label = new Date(year, month - 1, day).toLocaleDateString(lingua, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
  return `${label} · ${time}`
}

/**
 * One meeting: when, which chat, the start of the text, and replay.
 * The recording it plays is the file already kept for that message.
 *
 * @param props.line the meeting
 * @returns the row
 */
export function MeetingRow({ line }: { line: MeetingLine }) {
  const { lingua, testi } = useLanguage()
  const words = testi.meeting
  const { current, play } = useMeetingPlayback()
  const [note, setNote] = useState('')
  const key = `${line.messageId}:${line.index}`
  return (
    <li>
      <p className="text-sm text-white">
        {whenOf(line.at, lingua)} · {line.chat}
      </p>
      {line.text && <p className="mt-1 text-sm text-white">{line.text}</p>}
      {note ? (
        <p className="mt-1 text-xs text-white/70">{note}</p>
      ) : (
        <button
          type="button"
          className="btn btn-ghost mt-1"
          onClick={() =>
            void play(line).then((answer) => {
              if (answer === 'gone') setNote(words.missing)
              if (answer === 'failed') setNote(words.replayFailed)
            })
          }
        >
          {current === key ? words.playing : words.play}
        </button>
      )}
    </li>
  )
}

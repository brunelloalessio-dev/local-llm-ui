import { useState } from 'react'
import { dayWords, daysTo } from '../../../../shared/deadlines'
import { useLanguage } from '../../language'
import { DoubtPick } from './DoubtPick'
import { PhotoCrop } from './PhotoCrop'
import { usePaperView } from './paperView'

/**
 * By when, on the card of a paper: the bit of the photo with the date, and the day to check or to write. No props.
 *
 * @returns the piece of the card
 */
export function PaperWhen() {
  const { paper: words, week } = useLanguage().testi
  const { card, form, change, doubts, photo } = usePaperView()
  const [now] = useState(() => new Date())
  // Where the Mac did not find the date there is no crop: the whole top of the photo is shown, to look for it.
  const note = !form.day
    ? words.noDay
    : daysTo(form.day, now) < 0
      ? words.past
      : doubts.day?.length === 1 && !card.box
        ? words.notSeen
        : words.sameDay
  return (
    <div className="mt-3 text-sm">
      <p className="text-xs text-white/70">{words.byWhen}</p>
      {!card.day && card.words && <p className="mt-1">«{card.words}»</p>}
      {photo && card.day && (
        <div className="mt-1">
          <PhotoCrop src={photo} box={card.box} />
        </div>
      )}
      <input
        type="date"
        aria-label={words.byWhen}
        className={`field mt-2 ${doubts.day ? 'border-accent text-accent' : ''}`}
        value={form.day}
        onChange={(event) => change({ day: event.target.value })}
      />
      <p className={`mt-1 text-xs ${doubts.day || !form.day ? 'text-amber-100/80' : 'text-white/70'}`}>{note}</p>
      {doubts.day && (
        <DoubtPick
          values={doubts.day.map((day) => dayWords(day, week.deadlines.locale, now))}
          onPick={(index) => change({ day: doubts.day?.[index] ?? '' })}
        />
      )}
    </div>
  )
}

import { useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'
import type { PaperPage } from '../../../../shared/paperPage'
import { useLanguage } from '../../language'
import { PrintButton } from '../common/PrintButton'
import { CodeBlock } from './CodeBlock'
import { MenuDayRow } from './MenuDayRow'
import { RecipePeople } from './RecipePeople'
import { useWeekMenu } from './useWeekMenu'

/**
 * A «menu» block of an answer (proposal B of 22/12/2026): a short line for each day, which opens to change its
 * dishes and their ingredients; the number of people; and the shopping, added up by Fioca, to put in the list.
 *
 * @param props.code the JSON the model wrote
 * @returns the card, or plain code when it cannot be read
 */
export function MenuBlock({ code }: { code: string }) {
  const { menu: words, recipe } = useLanguage().testi
  const card = useWeekMenu(code)
  const [open, setOpen] = useState<number | null>(null)
  if (!card) return <CodeBlock code={code} lang="json" />
  const { days, people, counted, shopping } = card

  /** The menu for the fridge: a line for each day, then what to buy. */
  const paper = (): PaperPage => ({
    title: words.title,
    note: counted ? recipe.people(people) : '',
    parts: [
      {
        kind: 'table',
        rows: days.map(({ day, dishes }) => [words.days[day], ...dishes.map(({ name }) => name.trim()).filter(Boolean)])
      },
      { kind: 'heading', text: words.shopping },
      { kind: 'checks', items: shopping }
    ]
  })

  return (
    <section className="answer-card not-prose" aria-label={words.title}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <p className="card-head">
          <UtensilsCrossed size={14} aria-hidden="true" />
          {words.title}
        </p>
        <RecipePeople people={people} counted={counted} onChange={card.setPeople} />
      </div>
      <ul className="mt-1 divide-y divide-white/10 text-sm">
        {days.map((day, index) => (
          <MenuDayRow
            key={index}
            day={day}
            onToggle={() => setOpen(open === index ? null : index)}
            onChange={open === index ? (place, part) => card.change(index, place, part) : undefined}
          />
        ))}
      </ul>
      <p className="mt-2 text-xs text-white/70">{words.hint}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-solid"
          disabled={card.listed || !shopping.length}
          onClick={() => void card.toList()}
        >
          {card.listed ? recipe.listed(card.list) : recipe.toList}
        </button>
        <PrintButton page={paper} />
      </div>
      <p className="mt-2 text-xs text-white/70">{words.things(shopping.length)}</p>
      {card.problem && (
        <p role="alert" className="mt-1 text-xs text-red-300">
          {card.problem}
        </p>
      )}
    </section>
  )
}

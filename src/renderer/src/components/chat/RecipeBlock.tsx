import { useState } from 'react'
import { ChefHat } from 'lucide-react'
import { ingredientFor, parseRecipe, stepTimes } from '../../../../shared/recipe'
import { TIMER_TEXT_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { useTickLists } from '../lists/tickListsState'
import { PrintButton } from '../common/PrintButton'
import { CodeBlock } from './CodeBlock'
import { RecipePeople } from './RecipePeople'
import { recipePaper } from './recipePaper'
import { RecipeTimer } from './RecipeTimer'

/**
 * A «ricetta» block of an answer (proposal A of 22/12/2026): the amounts follow the number of people, the times of
 * the steps start a timer, and the ingredients go into the shopping list. All the sums are Fioca's.
 *
 * @param props.code the JSON the model wrote
 * @returns the card, or plain code when it cannot be read
 */
export function RecipeBlock({ code }: { code: string }) {
  const { lingua, testi } = useLanguage()
  const words = testi.recipe
  const { run } = useTickLists()
  const recipe = parseRecipe(code)
  // Without a number of people the amounts are made once, twice, three times.
  const base = recipe?.people ?? 1
  const [people, setPeople] = useState(base)
  const [listed, setListed] = useState(false)
  // What this card put in the list last: for another number of people the new amounts take its place.
  const [sent, setSent] = useState<string[]>([])
  const [problem, setProblem] = useState('')
  if (!recipe) return <CodeBlock code={code} lang="json" />
  const ingredients = recipe.ingredients.map((line) => ingredientFor(line, people / base, lingua))
  const list = testi.lists.defaultName

  /** Another number of people: the list has the amounts of before. */
  const change = (next: number) => {
    setPeople(next)
    setListed(false)
  }

  /** Puts the ingredients, with their amounts, in the shopping list. */
  async function toList() {
    // Sugar for the base and sugar for the cream are one thing to buy, with both amounts.
    const amounts = new Map<string, string[]>()
    for (const { amount, name } of ingredients)
      amounts.set(name, [...(amounts.get(name) ?? []), ...(amount ? [amount] : [])])
    const things = [...amounts].map(([name, all]) => (all.length ? `${name}, ${all.join(' + ')}` : name))
    const failed = await run(() => window.lume.mettiInLista(list, things, sent))
    setProblem(failed)
    setListed(!failed)
    if (!failed) setSent(things)
  }

  return (
    <section className="answer-card not-prose" aria-label={recipe.title || words.title}>
      <p className="card-head">
        <ChefHat size={14} aria-hidden="true" />
        {words.title}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="min-w-0 flex-1 text-ui font-semibold">{recipe.title}</h3>
        <RecipePeople people={people} counted={recipe.people !== null} onChange={change} />
      </div>
      <h4 className="mt-3 text-xs text-white/70">{words.ingredients}</h4>
      <ul className="mt-1 text-sm">
        {ingredients.map(({ amount, name }, index) => (
          <li key={index} className="flex justify-between gap-3 border-b border-white/10 py-1.5 last:border-0">
            <span className="min-w-0 break-words">{name}</span>
            <span className="shrink-0 tabular-nums">{amount}</span>
          </li>
        ))}
      </ul>
      {recipe.steps.length > 0 && (
        <>
          <h4 className="mt-3 text-xs text-white/70">{words.steps}</h4>
          <ol className="mt-1 list-decimal space-y-2 pl-5 text-sm leading-6">
            {recipe.steps.map((text, index) => (
              <li key={index}>
                {text}
                {stepTimes(text).map((minutes) => (
                  <RecipeTimer
                    key={minutes}
                    minutes={minutes}
                    // The minutes too: a step may have two times, and each knows its own timer by this text.
                    label={`${recipe.title || words.title}, ${words.minutes(minutes)}: ${text}`
                      .slice(0, TIMER_TEXT_MAX)
                      .trim()}
                  />
                ))}
              </li>
            ))}
          </ol>
        </>
      )}
      {people !== base && <p className="mt-3 text-xs text-white/70">{words.scaled}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-solid" disabled={listed} onClick={() => void toList()}>
          {listed ? words.listed(list) : words.toList}
        </button>
        <PrintButton page={() => recipePaper({ ...recipe, people: recipe.people && people }, ingredients, words)} />
        {problem && <p className="text-xs text-red-300">{problem}</p>}
      </div>
    </section>
  )
}

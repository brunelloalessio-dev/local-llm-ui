import type { Testi } from '../../../../shared/lingue/index'
import type { PaperPage } from '../../../../shared/paperPage'
import type { Recipe } from '../../../../shared/recipe'

/**
 * A recipe as a page for paper.
 *
 * @param recipe - the recipe, for the people chosen on the card
 * @param ingredients - the ingredients with their amounts for those people
 * @param words - the texts of the card
 * @returns the page: the ingredients to tick, then the steps
 */
export function recipePaper(
  { title, people, steps }: Recipe,
  ingredients: { amount: string; name: string }[],
  words: Testi['recipe']
): PaperPage {
  const parts: PaperPage['parts'] = [
    { kind: 'heading', text: words.ingredients },
    { kind: 'checks', items: ingredients.map(({ amount, name }) => (amount ? `${name}, ${amount}` : name)) }
  ]
  if (steps.length) parts.push({ kind: 'heading', text: words.steps }, { kind: 'steps', items: steps })
  return { title: title || words.title, note: people ? words.people(people) : '', parts }
}

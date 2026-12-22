// The card of a recipe.
import type { Testi } from '../it'

export const recipe: Testi['recipe'] = {
  title: 'Recipe',
  people: (people) => (people === 1 ? '1 person' : `${people} people`),
  times: (times) => `amounts × ${times}`,
  fewer: 'Fewer people',
  more: 'More people',
  ingredients: 'Ingredients',
  steps: 'Method',
  minutes: (minutes) => (minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`),
  start: (minutes) => `Start a timer of ${minutes} minutes`,
  left: (minutes) => `${minutes} min left`,
  toList: 'Add to the list',
  listed: (list) => `In the list “${list}”`,
  scaled: 'Amounts worked out by Fioca: cooking times and the size of the tin are up to you.',
  failed: 'The computer does not answer: try again.'
}

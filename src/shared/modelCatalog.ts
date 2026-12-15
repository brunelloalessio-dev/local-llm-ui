/**
 * The models offered by «Download a model» in the model menu: a few good ones for Fioca, from the
 * smallest to the largest. Weights read from Ollama's registry on 15/12/2026.
 */
import { isInstalled } from './recommendedModel'

/** What a model is good for, as the sheet says it in one line. */
export type ModelUse = 'small' | 'balanced' | 'daily' | 'best' | 'light' | 'code'

/** One model of the list: its name in Ollama, its download weight in bytes and what it is for. */
export type CatalogModel = { name: string; bytes: number; use: ModelUse }

export const MODEL_CATALOG: CatalogModel[] = [
  { name: 'gemma4:e2b-it-qat', bytes: 4.3e9, use: 'small' },
  { name: 'qwen3.5:9b', bytes: 6.6e9, use: 'light' },
  { name: 'gemma4:12b-it-qat', bytes: 7.2e9, use: 'balanced' },
  { name: 'qwen2.5-coder:14b', bytes: 9.0e9, use: 'code' },
  { name: 'gemma4:26b-a4b-it-qat', bytes: 15.6e9, use: 'daily' },
  { name: 'gemma4:31b-it-qat', bytes: 18.9e9, use: 'best' }
]

/**
 * The list the sheet shows: the one suggested for this computer first, then the others by weight;
 * the ones already on the computer are left out.
 *
 * @param suggested - the name `recommendedModel` gives for this computer
 * @param installed - the models Ollama already has
 * @returns the models to offer
 * @example catalogFor('gemma4:12b-it-qat', ['gemma4:e2b-it-qat'])[0].name // 'gemma4:12b-it-qat'
 */
export function catalogFor(suggested: string, installed: string[]): CatalogModel[] {
  const missing = MODEL_CATALOG.filter((model) => !isInstalled(installed, model.name))
  const first = missing.filter((model) => model.name === suggested)
  return [...first, ...missing.filter((model) => model.name !== suggested)]
}

/**
 * Whether a name typed by hand can be asked of Ollama: the same rule the computer checks.
 *
 * @param name - what was typed
 * @returns true for a name like `llama3.2:3b` or `user/model:tag`
 */
export const validModelName = (name: string): boolean => /^[\w.:/-]{1,120}$/.test(name)

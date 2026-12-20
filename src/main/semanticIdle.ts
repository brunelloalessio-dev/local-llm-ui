// Prepares the search-by-meaning index while Fioca is not writing, so a later reply can use it.
import { SEMANTIC_IDLE_DELAY_MS, SEMANTIC_IDLE_EVERY_MS } from '../shared/limits'
import { refreshDocumentMeaning } from './documentMeaning'
import { refreshMeaningIndex } from './semanticSearch'

/**
 * Starts the calm refresh of the search index: once a few minutes after open, then every so often.
 * Each pass decides for itself whether there is anything to do.
 *
 * @returns nothing
 */
export function startMeaningIndex(): void {
  const later = (): void => void refreshMeaningIndex().then(refreshDocumentMeaning)
  setTimeout(() => {
    later()
    setInterval(later, SEMANTIC_IDLE_EVERY_MS).unref()
  }, SEMANTIC_IDLE_DELAY_MS).unref()
}

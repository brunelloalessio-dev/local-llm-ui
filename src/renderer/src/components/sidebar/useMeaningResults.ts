import { useEffect, useState } from 'react'

/** How long to wait after the last key before asking: the search by meaning is not free. */
const WAIT_MS = 700

/** The shortest search worth asking by meaning. */
const MIN_CHARS = 4

/**
 * The ids of the chats that are about the same as the searched words, found by meaning.
 * Empty while typing, when the computer cannot do it (no Ollama here, model not installed) or on a failure.
 *
 * @param words the free words of the search
 * @returns the chat ids, best first
 */
export function useMeaningResults(words: string): string[] {
  const [found, setFound] = useState<{ words: string; ids: string[] }>({ words: '', ids: [] })
  useEffect(() => {
    if (words.length < MIN_CHARS) return
    let current = true
    const timer = setTimeout(() => {
      void Promise.resolve(window.lume.cercaPerSignificato(words))
        .then((answer) => {
          if (current) setFound({ words, ids: 'ids' in answer ? answer.ids : [] })
        })
        .catch(() => undefined)
    }, WAIT_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [words])
  return found.words === words ? found.ids : []
}

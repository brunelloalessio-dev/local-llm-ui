/**
 * The words typed in the quick jump, found inside the documents of the projects: one line per document, with the
 * page of the first match. Logic only, with no Electron and no DOM.
 */
import { findAll } from './findText'
import { PALETTE_DOCUMENT_HITS, PALETTE_QUERY_MIN } from './limits'
import type { ProjectDocument } from './projectDocuments'

/** A document that holds the words, and where. */
export type DocumentMatch = {
  projectId: string
  name: string
  /** The page of a PDF or the chapter of a book; null when the text has neither. */
  page: number | null
  chapter?: true
  /** A little of the text around the first match. */
  snippet: string
}

/** A mark of page or chapter, as the readers write it. */
const MARK = /\[(pagina|capitolo) (\d+)\]/g

/** How much text is kept before and after the match. */
const BEFORE = 40
const AFTER = 80

/**
 * Looks in every document, the newest first.
 *
 * @param projects - the projects with their documents
 * @param query - what was typed; too short finds nothing
 * @returns at most `PALETTE_DOCUMENT_HITS` documents
 * @example findInDocuments([{ id: 'p', documents }], 'franchigia')
 */
export function findInDocuments(
  projects: { id: string; documents: ProjectDocument[] }[],
  query: string
): DocumentMatch[] {
  if (query.trim().length < PALETTE_QUERY_MIN) return []
  const out: DocumentMatch[] = []
  const all = projects
    .flatMap(({ id, documents }) => documents.map((doc) => ({ projectId: id, doc })))
    .sort((a, b) => b.doc.addedAt - a.doc.addedAt)
  for (const { projectId, doc } of all) {
    const [match] = findAll(doc.text, query, 1)
    if (!match) {
      // Not in its words, but the paper may be where the words say.
      if (doc.place && findAll(doc.place, query, 1).length)
        out.push({ projectId, name: doc.name, page: null, snippet: doc.place })
      if (out.length === PALETTE_DOCUMENT_HITS) break
      continue
    }
    const mark = [...doc.text.slice(0, match.start).matchAll(MARK)].at(-1)
    const around = doc.text.slice(Math.max(0, match.start - BEFORE), match.end + AFTER)
    out.push({
      projectId,
      name: doc.name,
      page: mark ? Number(mark[2]) : null,
      ...(mark?.[1] === 'capitolo' && { chapter: true as const }),
      // The cut may fall inside a mark: what is left of it at the start goes too.
      snippet: around
        .replace(/^[^[\]]{0,14}\]/, ' ')
        .replace(MARK, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    })
    if (out.length === PALETTE_DOCUMENT_HITS) break
  }
  return out
}

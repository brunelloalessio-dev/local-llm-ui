import { useEffect, useMemo, useState } from 'react'
import {
  ledgerLines,
  ledgerThings,
  ledgerYear,
  ledgerYears,
  type LedgerDocument,
  type LedgerFilter
} from '../../../../shared/ledger'
import { useDocumentReading } from '../dossier/useDocumentReading'

/** A document to open, at its page. */
export type LedgerPlace = { projectId: string; name: string; page: number | null }

/**
 * What was spent and bought, from the documents of every project.
 *
 * @returns the year on screen with its filter, the things, the reading of the documents never read, and what is open
 */
export function useLedger() {
  const [documents, setDocuments] = useState<LedgerDocument[] | null>(null)
  const [now] = useState(() => new Date())
  const [filter, setFilter] = useState<LedgerFilter>({ year: now.getFullYear() })
  const [opened, setOpened] = useState<LedgerPlace | null>(null)
  /** Reads the list again from the computer. */
  const load = () => void window.lume.ledger?.read().then(setDocuments, () => setDocuments((before) => before ?? []))
  useEffect(load, [])

  const lines = useMemo(() => ledgerLines(documents ?? [], now), [documents, now])
  const reading = useDocumentReading(
    (documents ?? []).filter(({ money }) => money).map(({ projectId, name }) => ({ projectId, name })),
    load
  )
  return {
    ready: documents !== null,
    now,
    filter,
    /** Changes what is shown; another year starts from the whole of it. */
    choose: (part: Partial<LedgerFilter>) =>
      setFilter((before) => (part.year ? { year: part.year } : { ...before, ...part })),
    lines,
    year: useMemo(() => ledgerYear(lines, filter), [lines, filter]),
    years: useMemo(() => ledgerYears(lines, now), [lines, now]),
    things: useMemo(() => ledgerThings(documents ?? []), [documents]),
    reading,
    opened,
    open: setOpened
  }
}

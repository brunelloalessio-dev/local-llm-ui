import { useLanguage } from '../../language'

/**
 * What was said after files were added: for a folder the line on top («Aggiunti 28 file. Saltati 5.»)
 * with the list of what stayed out kept closed until asked for; for single files the lines as they are.
 *
 * @param props.notes the lines about files that were cut or left out
 * @param props.summary the line on top, only when a folder was added
 * @returns the notes, or nothing when there are none
 */
export function AddNotes({ notes, summary }: { notes: string[]; summary?: string }) {
  const texts = useLanguage().testi.projectDocuments
  if (!summary && !notes.length) return null
  const list = (
    <ul className="space-y-1 text-xs text-amber-100/80">
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  )
  if (!summary) return list
  return (
    <div className="space-y-1 text-xs">
      <p role="status" className="text-white">
        {summary}
      </p>
      {notes.length > 0 && (
        <details>
          <summary className="cursor-pointer text-white/70">{texts.showSkipped}</summary>
          <div className="mt-1">{list}</div>
        </details>
      )}
    </div>
  )
}

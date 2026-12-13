/**
 * The twelve words of a recovery phrase, numbered, in three columns. It is also what gets printed:
 * the class `print-phrase` keeps only this on the page while printing.
 *
 * @param props.words the words, in order
 * @returns the numbered list
 */
export function PhraseWords({ words }: { words: string[] }) {
  return (
    <ol className="print-phrase selezionabile grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl border border-white/10 bg-surface p-3 sm:grid-cols-3">
      {words.map((word, at) => (
        <li key={at} className="flex items-baseline gap-2 text-ui">
          <span className="w-5 text-right text-xs tabular-nums text-white/70">{at + 1}</span>
          <span className="font-medium text-white">{word}</span>
        </li>
      ))}
    </ol>
  )
}

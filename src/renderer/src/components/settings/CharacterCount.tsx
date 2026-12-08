/**
 * How much of a limited text is used, shown next to its name.
 *
 * @param props.text what has been written
 * @param props.max most characters allowed
 * @returns the count
 * @example <CharacterCount text="ciao" max={20} /> // 4 / 20
 */
export function CharacterCount({ text, max }: { text: string; max: number }) {
  return <span className="text-[11px] text-white/35">{`${text.length} / ${max}`}</span>
}

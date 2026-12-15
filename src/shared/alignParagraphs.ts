/**
 * Pairs the paragraphs of two versions of the same answer, so a translation can sit next to its original.
 * Only works when both have the same number of paragraphs and neither has a code block
 * (a blank line inside code would split it wrongly); otherwise the versions are not paired.
 *
 * @param left - the earlier version
 * @param right - the version now in the chat
 * @returns one `[left, right]` pair per paragraph, or null when they cannot be paired
 * @example alignParagraphs('Ciao\n\nMondo', 'Hello\n\nWorld') // [['Ciao', 'Hello'], ['Mondo', 'World']]
 */
export function alignParagraphs(left: string, right: string): [string, string][] | null {
  if (left.includes('```') || right.includes('```')) return null
  const split = (text: string) =>
    text
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .filter(Boolean)
  const a = split(left)
  const b = split(right)
  if (a.length < 2 || a.length !== b.length) return null
  return a.map((part, index) => [part, b[index]])
}

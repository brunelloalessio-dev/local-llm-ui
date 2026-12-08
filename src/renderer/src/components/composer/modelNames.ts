/**
 * Turns the technical name of a model into a readable one.
 *
 * @param name name with its tag
 * @returns first word and version
 * @example shortName('qwen3.6:27b') // 'Qwen 3.6'
 */
function shortName(name: string): string {
  const base = name.split(':')[0] || name
  const match = base.match(/^([A-Za-z]+)(\d+(?:\.\d+)?)?/)
  if (!match) return base
  const word = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase()
  return match[2] ? `${word} ${match[2]}` : word
}

/**
 * The name to show for a model: the short one, plus the size when two models would look alike.
 *
 * @param name name with its tag
 * @param all every model in the list
 * @returns the label, or the full name if it has no tag to tell it apart
 * @example modelLabel('qwen3:8b', ['qwen3:8b', 'qwen3:27b']) // 'Qwen 3 8b'
 */
export function modelLabel(name: string, all: string[]): string {
  const short = shortName(name)
  const alike = all.filter((item) => shortName(item) === short)
  if (alike.length < 2) return short
  const tag = name.split(':')[1]?.split('-')[0]
  return tag ? `${short} ${tag}` : name
}

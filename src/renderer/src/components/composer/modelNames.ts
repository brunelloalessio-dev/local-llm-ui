/**
 * Turns the technical name of a model into a readable one.
 *
 * @param name name with its tag
 * @returns first word and version
 * @example nomeCorto('qwen3.6:27b') // 'Qwen 3.6'
 */
function nomeCorto(name: string): string {
  const base = name.split(':')[0] || name
  const match = base.match(/^([A-Za-z]+)(\d+(?:\.\d+)?)?/)
  if (!match) return base
  const parola = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase()
  return match[2] ? `${parola} ${match[2]}` : parola
}

/**
 * The name to show for a model: the short one, plus the size when two models would look alike.
 *
 * @param name name with its tag
 * @param tutti every model in the list
 * @returns the label, or the full name if it has no tag to tell it apart
 * @example etichettaModello('qwen3:8b', ['qwen3:8b', 'qwen3:27b']) // 'Qwen 3 8b'
 */
export function etichettaModello(name: string, tutti: string[]): string {
  const corto = nomeCorto(name)
  const uguali = tutti.filter((item) => nomeCorto(item) === corto)
  if (uguali.length < 2) return corto
  const tag = name.split(':')[1]?.split('-')[0]
  return tag ? `${corto} ${tag}` : name
}

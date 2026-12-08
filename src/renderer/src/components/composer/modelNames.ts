function nomeCorto(name: string): string {
  const base = name.split(':')[0] || name
  const match = base.match(/^([A-Za-z]+)(\d+(?:\.\d+)?)?/)
  if (!match) return base
  const parola = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase()
  return match[2] ? `${parola} ${match[2]}` : parola
}

export function etichettaModello(name: string, tutti: string[]): string {
  const corto = nomeCorto(name)
  const uguali = tutti.filter((item) => nomeCorto(item) === corto)
  if (uguali.length < 2) return corto
  const tag = name.split(':')[1]?.split('-')[0]
  return tag ? `${corto} ${tag}` : name
}

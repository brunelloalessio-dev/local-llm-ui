import type { Quaderno } from './types'

const NOTA_MAX = 20000
const CONSEGNA_MAX = 8000
const FONTI_MAX = 2000
const NOME_MAX = 40
export const MAX_PROGETTI = 19
/** Quello base più i progetti. */
const MAX = MAX_PROGETTI + 1

function campo(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export function normalizzaQuaderni(input: {
  quaderni?: unknown
  quadernoId?: unknown
  nota?: unknown
}): { quaderni: Quaderno[]; quadernoId: string; nota: string } {
  const notaIniziale = typeof input.nota === 'string' ? input.nota.trim().slice(0, NOTA_MAX) : ''
  const grezzi = Array.isArray(input.quaderni) ? input.quaderni : []
  const visti = new Set<string>()
  const quaderni: Quaderno[] = []
  for (const item of grezzi) {
    if (!item || typeof item !== 'object') continue
    const row = item as { id?: unknown; nome?: unknown; nota?: unknown; consegna?: unknown; fonti?: unknown }
    const id = String(row.id || '').trim().slice(0, 80)
    if (!id || visti.has(id)) continue
    visti.add(id)
    const nome = String(row.nome || '').replace(/\s+/g, ' ').trim().slice(0, NOME_MAX) || 'Progetto'
    const nota = String(row.nota || '').trim().slice(0, NOTA_MAX)
    const consegna = campo(row.consegna, CONSEGNA_MAX)
    const fonti = campo(row.fonti, FONTI_MAX)
    quaderni.push({
      id,
      nome,
      nota,
      consegna: consegna || undefined,
      fonti: fonti || undefined
    })
    if (quaderni.length === MAX) break
  }
  if (quaderni.length === 0) quaderni.push({ id: 'personale', nome: 'Personale', nota: notaIniziale })
  const chiesto = String(input.quadernoId || '')
  const quadernoId = quaderni.some((quaderno) => quaderno.id === chiesto) ? chiesto : quaderni[0].id
  const nota = quaderni.find((quaderno) => quaderno.id === quadernoId)?.nota || ''
  return { quaderni, quadernoId, nota }
}

/** Il quaderno delle chat fuori dai progetti. Tutti gli altri sono progetti, mostrati come cartelle. */
export function quadernoBase(quaderni: Quaderno[]): Quaderno {
  return quaderni.find((quaderno) => quaderno.id === 'personale') ?? quaderni[0]
}

export function progettiDi(quaderni: Quaderno[]): Quaderno[] {
  const base = quadernoBase(quaderni)
  return quaderni.filter((quaderno) => quaderno !== base)
}

export function notaQuaderno(settings: { quaderni: Quaderno[]; quadernoId: string; nota: string }, id?: string): string {
  const scelto = id || settings.quadernoId
  return settings.quaderni.find((quaderno) => quaderno.id === scelto)?.nota ?? settings.nota
}

export function quadernoDi(
  settings: { quaderni: Quaderno[]; quadernoId: string },
  id?: string
): Quaderno | undefined {
  const scelto = id || settings.quadernoId
  return settings.quaderni.find((quaderno) => quaderno.id === scelto)
}

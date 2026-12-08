import type { Quaderno } from './types'

// Longest note, instructions, sources and name of a project, in characters.
const NOTA_MAX = 20000
const CONSEGNA_MAX = 8000
const FONTI_MAX = 2000
const NOME_MAX = 40
/** How many projects can be created. */
export const MAX_PROGETTI = 19
/** The base project plus the others. */
const MAX = MAX_PROGETTI + 1

/** A trimmed string cut to `max`; '' for anything that is not text. */
function campo(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/**
 * Cleans the list of projects coming from disk, a backup or the network.
 *
 * @param input The list, the active id and the old single note.
 * @returns At least one project, a valid active id and that project's note.
 */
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
  // With no project at all, the base one is created and takes over the note saved before projects existed.
  if (quaderni.length === 0) quaderni.push({ id: 'personale', nome: 'Personale', nota: notaIniziale })
  const chiesto = String(input.quadernoId || '')
  const quadernoId = quaderni.some((quaderno) => quaderno.id === chiesto) ? chiesto : quaderni[0].id
  const nota = quaderni.find((quaderno) => quaderno.id === quadernoId)?.nota || ''
  return { quaderni, quadernoId, nota }
}

/** The project of chats outside projects. All the others are projects, shown as folders. */
export function quadernoBase(quaderni: Quaderno[]): Quaderno {
  return quaderni.find((quaderno) => quaderno.id === 'personale') ?? quaderni[0]
}

/** The projects shown as folders: all but the base one. */
export function progettiDi(quaderni: Quaderno[]): Quaderno[] {
  const base = quadernoBase(quaderni)
  return quaderni.filter((quaderno) => quaderno !== base)
}

/**
 * The note to use for a chat.
 *
 * @param settings Projects, active id and the active note.
 * @param id The chat's project; the active one if missing.
 */
export function notaQuaderno(settings: { quaderni: Quaderno[]; quadernoId: string; nota: string }, id?: string): string {
  const scelto = id || settings.quadernoId
  return settings.quaderni.find((quaderno) => quaderno.id === scelto)?.nota ?? settings.nota
}

/**
 * Finds a project.
 *
 * @param settings Projects and active id.
 * @param id The wanted project; the active one if missing.
 * @returns The project, or undefined if the id no longer exists.
 */
export function quadernoDi(
  settings: { quaderni: Quaderno[]; quadernoId: string },
  id?: string
): Quaderno | undefined {
  const scelto = id || settings.quadernoId
  return settings.quaderni.find((quaderno) => quaderno.id === scelto)
}

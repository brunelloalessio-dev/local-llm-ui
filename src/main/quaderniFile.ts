import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { cartellaQuaderni } from './percorsi'
import type { Notebook } from '../shared/types'

/** Longest note read from a file. */
const NOTA_MAX = 20000

/** Project id to file name. */
type Indice = Record<string, string>

/**
 * A file-name version of a project name.
 *
 * @param nome - the project name
 * @returns lowercase ASCII with dashes, `quaderno` if nothing is left
 * @example slug('Casa è mia') // 'casa-e-mia'
 */
function slug(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return base || 'quaderno'
}

/**
 * The hidden index file.
 *
 * @returns its path
 */
function indicePath(): string {
  return join(cartellaQuaderni(), '.lume.json')
}

/**
 * Reads the index, dropping names that could point outside the folder.
 *
 * @returns the valid entries; empty if unreadable
 */
function leggiIndice(): Indice {
  try {
    const raw = JSON.parse(readFileSync(indicePath(), 'utf8')) as { file?: unknown }
    if (!raw.file || typeof raw.file !== 'object') return {}
    const out: Indice = {}
    for (const [id, name] of Object.entries(raw.file as Record<string, unknown>)) {
      if (typeof name !== 'string' || !name.endsWith('.md')) continue
      if (name.includes('/') || name.includes('\\') || name.includes('..')) continue
      out[id] = name
    }
    return out
  } catch {
    return {}
  }
}

/**
 * Chooses a distinct file name for every project.
 *
 * @param quaderni - the projects
 * @returns id to file name, numbering duplicates
 */
function nomeFile(quaderni: Notebook[]): Map<string, string> {
  const assegnati = new Map<string, string>()
  const presi = new Set<string>()
  for (const quaderno of quaderni) {
    const base = `${slug(quaderno.nome)}.md`
    let file = base
    let n = 2
    while (presi.has(file)) {
      file = `${base.slice(0, -3)}-${n}.md`
      n += 1
    }
    presi.add(file)
    assegnati.set(quaderno.id, file)
  }
  return assegnati
}

/**
 * If the file exists, its note replaces the one in memory.
 *
 * @param quaderni - the projects
 * @returns them with the notes read from disk
 */
export function leggiNoteDaFile(quaderni: Notebook[]): Notebook[] {
  const dir = cartellaQuaderni()
  if (!existsSync(dir)) return quaderni
  const indice = leggiIndice()
  return quaderni.map((quaderno) => {
    const nome = indice[quaderno.id]
    if (!nome) return quaderno
    const percorso = join(dir, nome)
    if (!existsSync(percorso)) return quaderno
    try {
      // Windows Notepad ends lines with \r\n: the note stays the same on every computer.
      const nota = readFileSync(percorso, 'utf8').replace(/\u0000/g, '').replace(/\r\n/g, '\n').trim().slice(0, NOTA_MAX)
      return nota === quaderno.nota ? quaderno : { ...quaderno, nota }
    } catch {
      return quaderno
    }
  })
}

/**
 * Whether any project has no note file.
 *
 * @param quaderni - the projects
 * @returns true if one is missing
 */
export function mancaQualcheFile(quaderni: Notebook[]): boolean {
  const dir = cartellaQuaderni()
  const indice = leggiIndice()
  return quaderni.some((quaderno) => {
    const nome = indice[quaderno.id]
    return !nome || !existsSync(join(dir, nome))
  })
}

/**
 * Writes the files and removes those of projects that no longer exist.
 *
 * @param quaderni - the current projects
 * @throws if a file cannot be written
 */
export function scriviQuaderni(quaderni: Notebook[]): void {
  const dir = cartellaQuaderni()
  mkdirSync(dir, { recursive: true })
  const indice = leggiIndice()
  const assegnati = nomeFile(quaderni)
  for (const quaderno of quaderni) {
    const file = assegnati.get(quaderno.id)
    if (!file) continue
    const precedente = indice[quaderno.id]
    if (precedente && precedente !== file) {
      const da = join(dir, precedente)
      const a = join(dir, file)
      if (existsSync(da) && !existsSync(a)) {
        try {
          renameSync(da, a)
        } catch {
          /* the content is written below under the new name */
        }
      }
    }
    const corpo = quaderno.nota.trim()
    writeFileSync(join(dir, file), corpo ? `${corpo}\n` : '', 'utf8')
  }
  for (const [id, name] of Object.entries(indice)) {
    if (assegnati.has(id)) continue
    try {
      unlinkSync(join(dir, name))
    } catch {
      /* the file stays on disk */
    }
  }
  writeFileSync(indicePath(), `${JSON.stringify({ file: Object.fromEntries(assegnati) }, null, 2)}\n`, 'utf8')
}

/**
 * The note file of a project.
 *
 * @param id - the project
 * @returns its path, or null if there is none
 */
export function percorsoQuaderno(id: string): string | null {
  const nome = leggiIndice()[id]
  if (!nome) return null
  const percorso = join(cartellaQuaderni(), nome)
  return existsSync(percorso) ? percorso : null
}

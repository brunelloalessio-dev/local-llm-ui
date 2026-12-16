/**
 * The file format of a procedure: a Markdown file with a short header (`name`, `description`) and
 * the instructions below it, the same shape as a `SKILL.md`. Logic only, with no Electron and no DOM.
 * ! Only text is read. A skill folder may hold scripts: they are never opened and never run.
 */
import { PROCEDURE_DESCRIPTION_MAX, PROMPT_NAME_MAX, PROMPT_TEXT_MAX } from './limits'
import type { SavedPrompt } from './prompts'
import { oneLine } from './validate'

/** What a read file gives, or why it cannot be used. */
export type ProcedureFile =
  { ok: true; nome: string; description: string; testo: string } | { ok: false; why: 'empty' | 'long' }

/** A header value without the quotes some writers put around it. */
function unquoted(value: string): string {
  const text = value.trim()
  if (text.startsWith('"') && text.endsWith('"') && text.length >= 2) {
    try {
      const parsed: unknown = JSON.parse(text)
      if (typeof parsed === 'string') return parsed
    } catch {
      // Not valid JSON inside the quotes: it is kept as written.
    }
  }
  return text.replace(/^'(.*)'$/s, '$1')
}

/**
 * Reads a procedure from the text of a file. Without a header, the first line names it.
 *
 * @param source The text of the file.
 * @returns The name, the one-line description and the instructions; or `empty` if there is nothing
 *   to follow, `long` if the instructions do not fit (they are refused, not cut).
 * @example readProcedureFile('---\nname: chiusura-mese\ndescription: Chiude il mese\n---\n1. Leggi')
 */
export function readProcedureFile(source: string): ProcedureFile {
  const clean = source.replace(/^﻿/, '').replace(/\r\n?/g, '\n')
  const header = /^---\n(?:([\s\S]*?)\n)?---[ \t]*(?:\n|$)/.exec(clean)
  const fields = new Map<string, string>()
  const lines = (header?.[1] ?? '').split('\n')
  for (let at = 0; at < lines.length; at += 1) {
    const match = /^([A-Za-z-]+):\s*(.*)$/.exec(lines[at])
    if (!match) continue
    let value = match[2]
    // `description: >` or `|`: the text is on the indented lines that follow.
    if (/^[>|][+-]?$/.test(value.trim())) {
      const folded: string[] = []
      while (at + 1 < lines.length && /^\s+\S/.test(lines[at + 1])) folded.push(lines[(at += 1)].trim())
      value = folded.join(' ')
    }
    fields.set(match[1].toLowerCase(), unquoted(value))
  }
  const body = (header ? clean.slice(header[0].length) : clean).trim()
  if (!body) return { ok: false, why: 'empty' }
  if (body.length > PROMPT_TEXT_MAX) return { ok: false, why: 'long' }
  const named = fields.get('name') ?? ''
  // «chiusura-del-mese» reads better as «Chiusura del mese».
  const spaced = named.replace(/[-_]+/g, ' ').trim()
  const name = oneLine(spaced ? spaced[0].toLocaleUpperCase() + spaced.slice(1) : body.split('\n')[0], PROMPT_NAME_MAX)
  return {
    ok: true,
    nome: name,
    description: oneLine(fields.get('description'), PROCEDURE_DESCRIPTION_MAX),
    testo: body
  }
}

/**
 * The file for a procedure, to give to someone or to another tool.
 *
 * @param procedure A saved procedure.
 * @returns The file name to propose and its text.
 * @example writeProcedureFile({ id: '1', nome: 'Chiusura del mese', testo: '1. Leggi', procedure: true })
 */
export function writeProcedureFile(procedure: SavedPrompt): { name: string; content: string } {
  const slug =
    procedure.nome
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'procedura'
  const lines = ['---', `name: ${slug}`]
  if (procedure.description) lines.push(`description: ${JSON.stringify(procedure.description)}`)
  lines.push('---', '', procedure.testo, '')
  return { name: slug, content: lines.join('\n') }
}

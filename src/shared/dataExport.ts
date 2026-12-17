// «Export my data»: everything Fioca keeps, as a folder anyone can open without Fioca. One Markdown
// file per chat, the projects with their notes, the saved prompts, the automations and the settings
// without the secrets. The copy for Fioca (`.json`) stays a separate thing.
import type { Automation } from './automations'
import type { MonthDay } from './monthDay'
import type { ProjectDocument } from './projectDocuments'
import type { PersistedState } from './types'

/** One file of the folder: where, relative to it, and its text. */
export type ExportFile = { path: string; text: string }

/** The words the files use, in the language of the screen. */
export type ExportWords = {
  you: string
  readme: string
  instructions: string
  note: string
  automationsTitle: string
  /** @param time the hour, @param days the days already written */
  when: (time: string, days: string) => string
  on: string
  off: string
  /** Names of the days, Sunday first as in `Date.getDay()`. */
  days: string[]
  /** How a monthly automation repeats, in the middle of a sentence. Missing: only the weekdays are written. */
  monthDay?: (monthDay: MonthDay) => string
  /** Names of the files and folders. */
  names: {
    readme: string
    chats: string
    projects: string
    prompts: string
    automations: string
    settings: string
    /** Folder of a project's documents, next to its page. Missing: the documents are not written. */
    documents?: string
  }
}

/** Settings that are secrets: never written into the folder. */
const SECRET_FIELDS = ['apiKey', 'extraHeaders', 'calendarUrl', 'telegramToken', 'telegramUsers'] as const

/**
 * A name a file can have on Mac and Windows: no separators or reserved signs, not too long.
 *
 * @param name - the title
 * @param fallback - used when nothing is left
 * @returns the safe name
 * @example safeName('Viaggio: Roma/Napoli?', 'chat') // 'Viaggio Roma Napoli'
 */
export function safeName(name: string, fallback: string): string {
  const clean = name
    .replace(/[\u0000-\u001f<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 80)
    .trim()
  return clean || fallback
}

/**
 * Gives each name a number when it is already taken, ignoring case (as Mac and Windows do).
 *
 * @returns a function that makes a name unique
 */
function uniqueNames(): (name: string) => string {
  const taken = new Set<string>()
  return (name) => {
    let candidate = name
    for (let count = 2; taken.has(candidate.toLowerCase()); count += 1) candidate = `${name} (${count})`
    taken.add(candidate.toLowerCase())
    return candidate
  }
}

/**
 * Writes the files of the folder.
 *
 * @param state - the chats, settings, prompts and automations as saved
 * @param words - the words in the language of the screen
 * @param documents - the documents of each project, by project id: their text goes next to the project's page
 * @returns the files, the read-me first
 */
export function exportFiles(
  state: PersistedState,
  words: ExportWords,
  documents: Record<string, ProjectDocument[]> = {}
): ExportFile[] {
  const names = words.names
  const files: ExportFile[] = [{ path: `${names.readme}.md`, text: words.readme }]
  const chatName = uniqueNames()
  for (const chat of state.conversations) {
    if (chat.temporary || chat.messages.length === 0) continue
    const day = new Date(chat.createdAt).toISOString().slice(0, 10)
    const lines = [`# ${chat.title}`, '', `_${day}${chat.model ? ` · ${chat.model}` : ''}_`, '']
    for (const message of chat.messages) {
      if (!message.content.trim()) continue
      lines.push(`**${message.role === 'user' ? words.you : 'Fioca'}**`, '', message.content.trim(), '')
    }
    files.push({
      path: `${names.chats}/${chatName(`${day} ${safeName(chat.title, 'chat')}`)}.md`,
      text: lines.join('\n')
    })
  }
  const projectName = uniqueNames()
  for (const project of state.settings.quaderni) {
    const text = [`# ${project.nome}`, '', `## ${words.note}`, '', project.nota.trim()]
    if (project.consegna?.trim()) text.push('', `## ${words.instructions}`, '', project.consegna.trim())
    const name = projectName(safeName(project.nome, names.projects))
    files.push({ path: `${names.projects}/${name}.md`, text: text.join('\n') })
    const documentName = uniqueNames()
    for (const doc of names.documents ? (documents[project.id] ?? []) : [])
      files.push({
        path: `${names.projects}/${name} - ${names.documents}/${documentName(safeName(doc.name, names.documents ?? ''))}.txt`,
        text: doc.text
      })
  }
  const promptName = uniqueNames()
  for (const prompt of state.prompts ?? [])
    files.push({
      path: `${names.prompts}/${promptName(safeName(prompt.nome, names.prompts))}.md`,
      text: `# ${prompt.nome}\n\n${prompt.testo.trim()}\n`
    })
  if (state.automazioni?.length)
    files.push({ path: `${names.automations}.md`, text: automationsText(state.automazioni, words) })
  const settings: Record<string, unknown> = { ...state.settings }
  for (const field of SECRET_FIELDS) delete settings[field]
  delete settings.quaderni
  files.push({ path: `${names.settings}.json`, text: `${JSON.stringify(settings, null, 2)}\n` })
  return files
}

/**
 * The automations as one readable list.
 *
 * @param automations - the saved ones
 * @param words - the words of the screen
 * @returns the Markdown text
 */
function automationsText(automations: Automation[], words: ExportWords): string {
  const lines = [`# ${words.automationsTitle}`, '']
  for (const automation of automations) {
    const days =
      automation.monthDay !== undefined && words.monthDay
        ? words.monthDay(automation.monthDay)
        : automation.giorni.map((day) => words.days[day] ?? '').join(', ')
    lines.push(
      `## ${automation.nome}`,
      '',
      `${words.when(automation.ora, days)} · ${automation.attiva ? words.on : words.off}`,
      '',
      automation.richiesta.trim(),
      ''
    )
  }
  return lines.join('\n')
}

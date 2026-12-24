/**
 * «Il fascicolo» of a project: one page for a thing of the house (23/12/2026). On top the answers one looks for, below
 * documents, days, spending, people, letters and chats. The program puts it together without a model, and every figure
 * says which document it comes from. Logic only.
 */
import { localDay } from './dayKey'
import type { CallFacts } from './phoneCall'
import { parseContact } from './contact'
import type { Deadline, DeadlineKind } from './deadlines'
import type { DocumentFacts, FactKind } from './documentFacts'
import { openBlocks, wholeBlocks } from './drawnBlocks'
import { parseLetter } from './letter'
import { DOSSIER_CHATS_MAX } from './limits'
import type { Conversation } from './types'

/** A document of the project; `facts` is missing until it was read for the dossier. */
export type DossierDocument = { name: string; addedAt: number; place?: string; facts?: DocumentFacts }

/** What the computer gives, only to its window: like the texts of the documents, it does not travel. */
export type DossierData = { documents: DossierDocument[]; deadlines: Deadline[] }

/** Why a document could not be read. */
export type DossierProblem = 'online' | 'busy' | 'model' | 'unread' | 'gone'

export type DossierApi = {
  dossier?: {
    read: (projectId: string) => Promise<DossierData>
    /** Reads one document with the model of the project, for its facts. Called only by the button. */
    learn: (projectId: string, name: string) => Promise<DossierData & { problem?: DossierProblem }>
    /** What the bills of the project say, for the sheet of a phone call. */
    callFacts: (projectId: string) => Promise<CallFacts>
    /** Keeps the sheet of a phone call among the documents. */
    keepCall: (projectId: string, text: string) => Promise<boolean>
  }
}

/** Where something is written. */
export type Source = { document: string; page: number | null }
/** A day of the dossier. `kind` is set for one the program found by itself: its words are those of the deadlines. */
export type DossierDay = Source & { day: string; what: string; kind?: DeadlineKind }
export type DossierSum = Source & { cents: number; what: string; day: string }
/** Someone to call. The document is empty for one found in a chat. */
export type DossierPerson = Source & { name: string; phone: string; email: string; chatId?: string }
/** A letter written in a chat of the project. */
export type DossierLetter = { chatId: string; subject: string; to: string }

/** The dossier as it is shown. */
export type Dossier = {
  /** Until when the insurance, or the contract, is good: the latest day of one. */
  cover: (DossierDay & { of: 'policy' | 'contract' }) | null
  /** The nearest day to come, other than `cover`. */
  next: DossierDay | null
  /** `undated` counts the sums left out because their paper does not say when. */
  spent: { year: number; cents: number; documents: string[]; undated: number }
  /** The year before, when something was spent. */
  before: { year: number; cents: number } | null
  documents: { kind: FactKind | 'unread'; names: string[] }[]
  /** Where the paper of a document is, by name, for those that say it. */
  places: Record<string, string>
  /** Those to come, from the nearest, then those past, from the latest. */
  days: DossierDay[]
  sums: DossierSum[]
  people: DossierPerson[]
  letters: DossierLetter[]
  chats: { id: string; title: string }[]
  /** The documents never read for this. */
  unread: string[]
}

/** The kinds of papers that say until when something is good, the best first. */
const COVERS = ['policy', 'contract'] as const
const ORDER: (FactKind | 'unread')[] = ['policy', 'contract', 'bill', 'receipt', 'letter', 'other', 'unread']

/** Days of a policy that do not say until when it is good, and those that do. */
const NOT_COVER =
  /\brat[ae]\b|\bpremio\b|\bpagament|\bpagare\b|\brevisione\b|\bdisdetta\b|\btagliando\b|\bbollo\b|\bpayment\b|\binstal/i
const COVER =
  /\bassicura|\bcopertura\b|\bpolizza\b|\bscad|\bcontratto\b|\bfine\b|\bvalid|\bdurata\b|\brc\b|\binsur|\bcover|\bexpir|\bends?\b/i

/** Words that name nothing: with one of these the document says better what it is. */
const VAGUE =
  /^(?:(?:data|giorno)(?: di)? )?(?:scadenza|totale|importo|pagamento|data|spesa|termine|fine|deadline|total|amount|payment|due date)(?: (?:pagamento|totale|copertura|contratto|pagato|da pagare))?$/i

/** What a figure is about: the word of the model, or the name of its document. @example nameFor('Totale', 'gomme.txt') // 'Gomme' */
export const nameFor = (what: string, document: string): string => {
  const name = what && !VAGUE.test(what.trim()) ? what : document.replace(/\.[a-z\d]{2,5}$/i, '').replace(/[_-]+/g, ' ')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Those of a list, each once. */
const once = <T>(all: T[], key: (item: T) => string): T[] => {
  const seen = new Set<string>()
  return all.filter((item) => !seen.has(key(item)) && Boolean(seen.add(key(item))))
}

/** Every day of the documents: the words of the model («Assicurazione») say more than those of the program. */
function daysOf({ documents, deadlines }: DossierData): DossierDay[] {
  const read: DossierDay[] = documents.flatMap(({ name, facts }) =>
    (facts?.days ?? []).map((day) => ({ ...day, what: nameFor(day.what, name), document: name }))
  )
  const found = deadlines.map(({ day, what, kind, document, page }) => ({ day, what, kind, document, page }))
  // ! The last day to cancel is not the end of the contract: it stays, whatever the model said of that day.
  const kept = found.filter(
    (one) => one.kind === 'cancel' || !read.some((other) => other.day === one.day && other.document === one.document)
  )
  return once([...read, ...kept], ({ day, document, what, kind }) => `${day} ${document} ${what} ${kind ?? ''}`)
}

/** The letters and the contacts written in the chats of a project. */
function fromChats(chats: Conversation[]): { people: DossierPerson[]; letters: DossierLetter[] } {
  const people: DossierPerson[] = []
  const letters: DossierLetter[] = []
  for (const { id, messages } of chats)
    for (const { role, content } of messages) {
      if (role !== 'assistant' || !content.includes('```')) continue
      for (const { kind, code } of wholeBlocks(openBlocks(content))) {
        const contact = kind === 'contatto' ? parseContact(code) : null
        const letter = kind === 'lettera' ? parseLetter(code) : null
        if (contact)
          people.push({
            name: contact.name || contact.company,
            phone: contact.phones[0] ?? '',
            email: contact.email,
            document: '',
            page: null,
            chatId: id
          })
        if (letter) letters.push({ chatId: id, subject: letter.subject, to: letter.recipient.split('\n')[0] })
      }
    }
  return { people, letters }
}

/**
 * Puts the dossier together.
 *
 * @param data - what is known of the documents; on another device only their names, without facts or deadlines
 * @param chats - the chats of the project
 * @param now - today
 * @returns the page
 */
export function dossierOf(data: DossierData, chats: Conversation[], now: Date): Dossier {
  const today = localDay(now)
  const days = daysOf(data)
  const kindOf = new Map(data.documents.map(({ name, facts }) => [name, facts?.kind ?? ('unread' as const)]))
  // A last day to cancel, or to pay, is not how long a policy is good.
  const covers = COVERS.map((of) => {
    const some = days
      .filter((one) => kindOf.get(one.document) === of && one.kind !== 'cancel' && one.kind !== 'payment')
      .filter((one) => !NOT_COVER.test(one.what))
      .map((one) => ({ one, of }))
    const said = some.filter(({ one }) => one.kind === 'expiry' || one.kind === 'renewal' || COVER.test(one.what))
    return said.length ? said : some
  }).find((some) => some.length)
  const latest = covers?.reduce((last, item) => (item.one.day > last.one.day ? item : last))
  const coming = days.filter(({ day }) => day >= today).sort((a, b) => a.day.localeCompare(b.day))
  const past = days.filter(({ day }) => day < today).sort((a, b) => b.day.localeCompare(a.day))
  // The same receipt may be there twice, as a photo and as a file. ! With another name it stays: two equal sums of one
  // day may both be true, and one too many on the page is seen, one that is missing is not.
  const sums = once(
    data.documents.flatMap(({ name, facts }) =>
      (facts?.sums ?? []).map((sum) => ({ ...sum, what: nameFor(sum.what, name), document: name }))
    ),
    ({ cents, day, document, what }) => `${cents} ${day || document} ${what.toLowerCase()}`
  ).sort((a, b) => b.day.localeCompare(a.day))
  /** What was spent in a year, up to today: a bill still to pay is not money gone. */
  const spentIn = (year: number) => sums.filter(({ day }) => day.startsWith(`${year}-`) && day <= today)
  const total = (some: DossierSum[]) => some.reduce((sum, { cents }) => sum + cents, 0)
  const [thisYear, lastYear] = [spentIn(now.getFullYear()), spentIn(now.getFullYear() - 1)]
  const written = fromChats(chats)
  const people = data.documents.flatMap(({ name, facts }) =>
    (facts?.people ?? []).map((person): DossierPerson => ({ ...person, document: name }))
  )
  return {
    cover: latest ? { ...latest.one, of: latest.of } : null,
    next: coming.find((one) => one !== latest?.one) ?? null,
    spent: {
      year: now.getFullYear(),
      cents: total(thisYear),
      documents: [...new Set(thisYear.map(({ document }) => document))],
      undated: sums.filter(({ day }) => !day).length
    },
    before: lastYear.length ? { year: now.getFullYear() - 1, cents: total(lastYear) } : null,
    documents: ORDER.flatMap((kind) => {
      const names = data.documents.map(({ name }) => name).filter((name) => kindOf.get(name) === kind)
      return names.length ? [{ kind, names }] : []
    }),
    places: Object.fromEntries(data.documents.flatMap(({ name, place }) => (place ? [[name, place]] : []))),
    days: [...coming, ...past],
    sums,
    people: once([...people, ...written.people], ({ phone, email, name }) =>
      (phone.replace(/\D/g, '') || email || name).toLowerCase()
    ),
    letters: written.letters,
    chats: [...chats]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, DOSSIER_CHATS_MAX)
      .map(({ id, title }) => ({ id, title })),
    unread: data.documents.filter(({ facts }) => !facts).map(({ name }) => name)
  }
}

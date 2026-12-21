/**
 * The «contatto» block of an answer: a business card, or the details in a text, as a contact to correct and save as
 * a .vcf file that phones and address books open. The model only writes the data. Logic only.
 */
import { CONTACT_FIELD_MAX, CONTACT_PHONES_MAX } from './limits'
import { boundedText, isObject, isText, oneLine } from './validate'

/** A contact. An empty text is a field nobody filled. */
export type Contact = {
  name: string
  company: string
  role: string
  phones: string[]
  email: string
  address: string
  site: string
}

/** Two numbers written as one: «02 1234 / 333 5555». ! In «02/1234567» the slash only parts the prefix. */
const splitPhones = (text: string): string[] => text.split(/\s+\/\s+|\s*[;,|]\s*|(?<=\d{6})\/(?=\d{6})/)

/**
 * Reads a «contatto» block.
 *
 * @param source - the JSON the model wrote
 * @returns the contact, or null when it names nobody and there is no way to reach them
 * @example parseContact('{"nome":"Anna Verdi","telefono":"333 1234567"}')
 */
export function parseContact(source: string): Contact | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed)) return null
  const field = (value: unknown) => oneLine(value, CONTACT_FIELD_MAX)
  const phones = (Array.isArray(parsed.telefono) ? parsed.telefono : [parsed.telefono])
    .filter(isText)
    .flatMap(splitPhones)
    .map(field)
    .filter(Boolean)
    .slice(0, CONTACT_PHONES_MAX)
  const contact = {
    name: field(parsed.nome),
    company: field(parsed.azienda),
    role: field(parsed.ruolo),
    phones,
    email: field(parsed.email),
    address: boundedText(parsed.indirizzo, CONTACT_FIELD_MAX).trim(),
    site: field(parsed.sito)
  }
  return contact.name || contact.company || phones.length || contact.email ? contact : null
}

/** Whether a field can be what it says; an empty one can. */
export const wellWritten = (field: 'email', value: string): boolean =>
  field !== 'email' || !value || /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;.]{2,}$/.test(value.trim())

/** Words that begin a surname: «De Luca», «Dalla Costa». */
const PARTICLES = /^(d[aeio]|de[il]|del|dell[aeo]?|dal|dalla|la|lo|li|van|von|mc)$/i

/** Splits a full name. @returns surname and name, as address books keep them */
function nameParts(full: string): [string, string] {
  const words = full.split(/\s+/)
  if (words.length < 2) return ['', full]
  const particle = words.findIndex((word, index) => index > 0 && index < words.length - 1 && PARTICLES.test(word))
  const at = particle > 0 ? particle : words.length - 1
  return [words.slice(at).join(' '), words.slice(0, at).join(' ')]
}

const escaped = (text: string): string => text.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n')

/** Folds a line at 75 bytes, as the format wants, never in the middle of a letter. */
function folded(line: string): string {
  const encoder = new TextEncoder()
  const out: string[] = []
  let row = ''
  let size = 0
  for (const letter of line) {
    const bytes = encoder.encode(letter).length
    if (size + bytes > 75) {
      out.push(row)
      row = ' '
      size = 1
    }
    row += letter
    size += bytes
  }
  return [...out, row].join('\r\n')
}

/**
 * The contact as a .vcf file.
 *
 * @param contact - the contact as corrected on the card
 * @returns the text of the file
 */
export function contactFile(contact: Contact): string {
  const { name, company, role, phones, email, address, site } = contact
  const [surname, first] = nameParts(name.trim())
  const line = (label: string, value: string) => (value.trim() ? [`${label}:${escaped(value.trim())}`] : [])
  const web = site.trim()
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escaped(surname)};${escaped(first)};;;`,
    ...line('FN', name.trim() || company.trim() || email.trim() || (phones[0] ?? '')),
    ...line('ORG', company),
    // Without a person, address books file it under the company.
    ...(!name.trim() && company.trim() ? ['X-ABSHOWAS:COMPANY'] : []),
    ...line('TITLE', role),
    ...phones.flatMap((phone) => line(/^(\+39\s*)?3/.test(phone.trim()) ? 'TEL;TYPE=CELL' : 'TEL;TYPE=WORK', phone)),
    ...line('EMAIL;TYPE=INTERNET', email),
    ...(address.trim() ? [`ADR;TYPE=WORK:;;${escaped(address.trim())};;;;`] : []),
    ...line('URL', web && !/^https?:\/\//i.test(web) ? `https://${web}` : web),
    'END:VCARD',
    ''
  ]
    .map(folded)
    .join('\r\n')
}

/** The name of the file, without the signs a disk refuses. */
export const contactFileName = ({ name, company }: Pick<Contact, 'name' | 'company'>): string =>
  `${
    (name || company)
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'contatto'
  }.vcf`

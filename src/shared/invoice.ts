/**
 * An Italian e-invoice (FatturaPA, XML or signed `.p7m`) written as a few readable lines: who sent
 * it, the lines, taxable amount, VAT, total and when to pay. Numbers are those of the file.
 */
import { INVOICE_LINES_MAX } from './limits'
import { p7mContent } from './p7m'
import { xmlPieces } from './office/xml'

/** The words of the summary, in the language of the screen. */
export type InvoiceWords = {
  title: (number: string, date: string) => string
  creditNote: (number: string, date: string) => string
  supplier: string
  customer: string
  vatNumber: string
  lines: string
  taxable: string
  vat: string
  total: string
  due: string
}

/** A node of the file: its name, its text and what is inside. */
type Node = { name: string; text: string; children: Node[] }

/**
 * The file as a tree.
 *
 * @param xml the file
 * @returns a root holding what the file holds
 */
function tree(xml: string): Node {
  const root: Node = { name: '', text: '', children: [] }
  const open = [root]
  for (const piece of xmlPieces(xml)) {
    const current = open[open.length - 1]
    if (piece.kind === 'text') current.text += piece.text.trim()
    else if (piece.kind === 'open') {
      const node = { name: piece.name, text: '', children: [] }
      current.children.push(node)
      open.push(node)
    } else if (open.length > 1) open.pop()
  }
  return root
}

/** Every node found by following the names, one level each. */
const all = (node: Node, ...path: string[]): Node[] =>
  path.reduce((nodes, name) => nodes.flatMap((item) => item.children.filter((child) => child.name === name)), [node])

/** The text of the first node found, or empty. */
const one = (node: Node, ...path: string[]): string => all(node, ...path)[0]?.text ?? ''

/** A sum with its sign, as the month-end closing reads it. */
const euro = (value: string): string => (value ? `€ ${value}` : '—')

/**
 * Who a party is: name and VAT number.
 *
 * @param node `CedentePrestatore` or `CessionarioCommittente`
 * @param vatNumber the word before the number
 * @returns for example `Acme Srl (P.IVA 01234567890)`
 */
function party(node: Node | undefined, vatNumber: string): string {
  if (!node) return '—'
  const name =
    one(node, 'DatiAnagrafici', 'Anagrafica', 'Denominazione') ||
    [one(node, 'DatiAnagrafici', 'Anagrafica', 'Nome'), one(node, 'DatiAnagrafici', 'Anagrafica', 'Cognome')].join(' ')
  const code = one(node, 'DatiAnagrafici', 'IdFiscaleIVA', 'IdCodice') || one(node, 'DatiAnagrafici', 'CodiceFiscale')
  return code ? `${name.trim()} (${vatNumber} ${code})` : name.trim() || '—'
}

/**
 * One invoice of the file: a file may hold several of the same supplier.
 *
 * @param body its `FatturaElettronicaBody`
 * @param parties the lines naming supplier and customer
 * @param words the words
 * @returns its lines
 */
function invoiceLines(body: Node, parties: string[], words: InvoiceWords): string[] {
  const document = ['DatiGenerali', 'DatiGeneraliDocumento']
  const rows = all(body, 'DatiBeniServizi', 'DettaglioLinee')
    .slice(0, INVOICE_LINES_MAX)
    .map((row) => {
      const quantity = one(row, 'Quantita')
      const parts = [one(row, 'Descrizione'), quantity && `× ${quantity}`, euro(one(row, 'PrezzoTotale'))]
      return `- ${parts.filter(Boolean).join(' · ')}`
    })
  const rates = all(body, 'DatiBeniServizi', 'DatiRiepilogo')
  /** The sum of one field over the VAT rates, in cents so nothing is lost. */
  const sum = (field: string): number =>
    rates.reduce((total, rate) => total + Math.round(Number(one(rate, field)) * 100), 0) / 100
  const taxable = sum('ImponibileImporto')
  const vat = sum('Imposta')
  const total = one(body, ...document, 'ImportoTotaleDocumento') || (rates.length ? (taxable + vat).toFixed(2) : '')
  // TD04 is money coming back: nothing to pay, and it must not read as a cost.
  const credit = one(body, ...document, 'TipoDocumento') === 'TD04'
  const title = credit ? words.creditNote : words.title
  return [
    title(one(body, ...document, 'Numero'), one(body, ...document, 'Data')),
    ...parties,
    ...(rows.length ? [`${words.lines}:`, ...rows] : []),
    `${words.taxable}: ${euro(rates.length ? taxable.toFixed(2) : '')}`,
    ...rates.map((rate) => `${words.vat} ${Number(one(rate, 'AliquotaIVA'))}%: ${euro(one(rate, 'Imposta'))}`),
    `${words.total}: ${euro(total)}`,
    ...(credit ? [] : all(body, 'DatiPagamento', 'DettaglioPagamento')).flatMap((payment) => {
      const date = one(payment, 'DataScadenzaPagamento')
      return date ? [`${words.due} ${date}: ${euro(one(payment, 'ImportoPagamento'))}`] : []
    })
  ]
}

/**
 * The text of a file, in the encoding its first line declares.
 *
 * @param bytes the XML
 * @returns the text
 */
function decodeXml(bytes: Uint8Array): string {
  const head = new TextDecoder().decode(bytes.subarray(0, 200))
  const encoding = /encoding=["']([\w-]+)["']/i.exec(head)?.[1]
  try {
    return new TextDecoder(encoding || 'utf-8').decode(bytes)
  } catch {
    return new TextDecoder().decode(bytes)
  }
}

/**
 * The invoice in a file, ready to be read by a person and a model.
 *
 * @param file the XML, or the signed `.p7m`
 * @param signed whether it is a `.p7m`
 * @param words the words of the summary
 * @returns the lines, or null when the file is not an e-invoice
 */
export function invoiceText(file: Uint8Array, signed: boolean, words: InvoiceWords): string | null {
  const bytes = signed ? p7mContent(file) : file
  if (!bytes) return null
  const root = tree(decodeXml(bytes)).children.find((node) => node.name === 'FatturaElettronica')
  if (!root) return null
  const header = all(root, 'FatturaElettronicaHeader')[0]
  const named = (name: string) => party(header && all(header, name)[0], words.vatNumber)
  const parties = [
    `${words.supplier}: ${named('CedentePrestatore')}`,
    `${words.customer}: ${named('CessionarioCommittente')}`
  ]
  const invoices = all(root, 'FatturaElettronicaBody').map((body) => invoiceLines(body, parties, words).join('\n'))
  return invoices.length ? invoices.join('\n\n') : null
}

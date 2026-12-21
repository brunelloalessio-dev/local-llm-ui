/**
 * The page a letter is printed from: A4, with the recipient on the right where the window of an envelope is, and the
 * signature under the closing. Logic only.
 */
import { placeAndDate, signerOf, subjectLine, type Letter } from './letter'

// Paper, not the dark window. Points and millimetres, as on a sheet.
const CSS = `
@page { size: A4; margin: 25mm 22mm; }
body { font: 11.5pt/1.5 "Times New Roman", "Liberation Serif", Georgia, serif; color: #000; margin: 0; }
p { margin: 0; }
.to { margin: 14mm 0 0 55%; }
.when { margin-top: 12mm; }
.subject { margin-top: 9mm; font-weight: bold; }
.body { margin-top: 7mm; }
.body p { margin-bottom: 3mm; text-align: justify; hyphens: auto; }
.end { margin: 9mm 0 0 55%; break-inside: avoid; }
.end img { display: block; max-width: 55mm; max-height: 24mm; margin: 3mm 0 1mm; }
`

/** Turns the characters that would start a tag into text. */
const safe = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Lines one under the other, in one paragraph. */
const stacked = (text: string): string => safe(text.trim()).replace(/\n/g, '<br>')

/**
 * The whole page of a letter. ! Everything of the letter is escaped, and the page is loaded with scripts off.
 *
 * @param letter - the letter
 * @param word - «Oggetto» in the language of the screen
 * @param signature - the signature as a PNG data URL, already checked with `isSignatureImage`
 * @returns the HTML document
 */
export function letterHtml(letter: Letter, word: string, signature?: string): string {
  /** One part of the page, or nothing when it is empty. */
  const part = (name: string, content: string) => (content ? `<div class="${name}">${content}</div>` : '')
  const body = letter.body
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${stacked(paragraph)}</p>`)
    .join('')
  const end = [
    letter.closing.trim() && `<p>${stacked(letter.closing)}</p>`,
    signature ? `<img alt="" src="${safe(signature)}">` : '<br><br>',
    signerOf(letter) && `<p>${safe(signerOf(letter))}</p>`
  ]
  return (
    `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><style>${CSS}</style></head><body>` +
    part('from', stacked(letter.sender)) +
    part('to', stacked(letter.recipient)) +
    part('when', safe(placeAndDate(letter))) +
    part('subject', safe(subjectLine(letter, word))) +
    part('body', body) +
    part('end', end.filter(Boolean).join('')) +
    '</body></html>'
  )
}

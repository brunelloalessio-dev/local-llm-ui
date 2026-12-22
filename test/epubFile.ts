// A small made-up book in the ePub format, as publishers write it. Not a test file.
import { zipOf } from '../src/shared/office/zipWrite'

const page = (title: string, body: string) =>
  `<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${title}</title><style>p{color:red}</style></head><body>${body}</body></html>`

/** What a book may have that is not usual. */
type BookOptions = { protectedBy?: string; untitled?: boolean }

/**
 * A book with a cover, a preface, three chapters (the second in two files) and a note at the end.
 *
 * @param options `protectedBy` adds the file that says how it is locked; `untitled` leaves the table of contents out
 * @returns the bytes of the `.epub`
 */
export function makeEpub({ protectedBy, untitled }: BookOptions = {}): Uint8Array {
  const files: [string, string][] = [
    ['mimetype', 'application/epub+zip'],
    [
      'META-INF/container.xml',
      '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
    ],
    [
      'OEBPS/content.opf',
      '<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Il guardiano del faro</dc:title><dc:creator>Livia Marini</dc:creator></metadata><manifest>' +
        ['cover', 'preface', 'c1', 'c2', 'c2b', 'c3', 'notes']
          .map((id) => `<item id="${id}" href="text/${id}.xhtml" media-type="application/xhtml+xml"/>`)
          .join('') +
        (untitled ? '' : '<item id="toc" href="toc.ncx" media-type="application/x-dtbncx+xml"/>') +
        '</manifest><spine>' +
        ['cover', 'preface', 'c1', 'c2', 'c2b', 'c3', 'notes'].map((id) => `<itemref idref="${id}"/>`).join('') +
        '</spine></package>'
    ],
    ['OEBPS/text/cover.xhtml', page('Copertina', '<img src="cover.jpg" alt=""/>')],
    ['OEBPS/text/preface.xhtml', page('x', '<h1>Prefazione</h1><p>Questo libro parla di un faro.</p>')],
    [
      'OEBPS/text/c1.xhtml',
      page('x', '<h1>Capitolo I</h1><p>Pietro&nbsp;arriv&ograve; all&rsquo;isola nel <b>1874</b>.</p><p>Pioveva.</p>')
    ],
    ['OEBPS/text/c2.xhtml', page('x', '<h1>Capitolo II</h1><p>La lanterna si ruppe.</p>')],
    ['OEBPS/text/c2b.xhtml', page('x', '<p>La riparò con lo spago.</p><script>alert(1)</script>')],
    ['OEBPS/text/c3.xhtml', page('x', '<h1>Capitolo III</h1><p>Il gatto si chiamava Nostromo.</p>')],
    ['OEBPS/text/notes.xhtml', page('x', '<h1>Ringraziamenti</h1><p>Grazie a tutti.</p>')]
  ]
  if (!untitled)
    files.push([
      'OEBPS/toc.ncx',
      '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap>' +
        [
          ['Prefazione', 'preface'],
          ['Capitolo I', 'c1'],
          ['Capitolo II', 'c2'],
          ['Capitolo III', 'c3'],
          ['Ringraziamenti', 'notes']
        ]
          .map(
            ([title, id]) =>
              `<navPoint><navLabel><text>${title}</text></navLabel><content src="text/${id}.xhtml#top"/></navPoint>`
          )
          .join('') +
        '</navMap></ncx>'
    ])
  if (protectedBy)
    files.push([
      'META-INF/encryption.xml',
      `<encryption><EncryptedData><EncryptionMethod Algorithm="${protectedBy}"/><CipherData><CipherReference URI="OEBPS/text/c1.xhtml"/></CipherData></EncryptedData></encryption>`
    ])
  return zipOf(files)
}

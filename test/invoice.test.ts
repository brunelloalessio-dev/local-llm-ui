import assert from 'node:assert/strict'
import { test } from 'node:test'
import { invoiceText } from '../src/shared/invoice'
import { TESTI } from '../src/shared/lingue/index'
import { p7mContent } from '../src/shared/p7m'

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica xmlns:p="x" versione="FPR12">
<FatturaElettronicaHeader>
<CedentePrestatore><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>0123</IdCodice></IdFiscaleIVA>
<Anagrafica><Denominazione>Acme Srl</Denominazione></Anagrafica></DatiAnagrafici></CedentePrestatore>
<CessionarioCommittente><DatiAnagrafici><Anagrafica><Nome>Ada</Nome><Cognome>Rossi</Cognome></Anagrafica></DatiAnagrafici></CessionarioCommittente>
</FatturaElettronicaHeader>
<FatturaElettronicaBody>
<DatiGenerali><DatiGeneraliDocumento><Data>2026-12-01</Data><Numero>12</Numero></DatiGeneraliDocumento></DatiGenerali>
<DatiBeniServizi><DettaglioLinee><Descrizione>Gasolio</Descrizione><Quantita>2.00</Quantita><PrezzoTotale>100.00</PrezzoTotale></DettaglioLinee>
<DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>100.00</ImponibileImporto><Imposta>22.00</Imposta></DatiRiepilogo></DatiBeniServizi>
<DatiPagamento><DettaglioPagamento><DataScadenzaPagamento>2026-12-31</DataScadenzaPagamento><ImportoPagamento>122.00</ImportoPagamento></DettaglioPagamento></DatiPagamento>
</FatturaElettronicaBody>
</p:FatturaElettronica>`
const bytes = new TextEncoder().encode(xml)

test('an e-invoice becomes its parties, amounts and due date', () => {
  const text = invoiceText(bytes, false, TESTI.it.allegati.invoice) ?? ''
  for (const line of [
    'Fornitore: Acme Srl (P.IVA 0123)',
    'Cliente: Ada Rossi',
    '- Gasolio · × 2.00 · € 100.00',
    'Imponibile: € 100.00',
    'IVA 22%: € 22.00',
    'Totale: € 122.00',
    'Da pagare entro il 2026-12-31: € 122.00'
  ])
    assert.ok(text.includes(line), line)
  assert.equal(invoiceText(new TextEncoder().encode('<a/>'), false, TESTI.it.allegati.invoice), null)
})

/** A DER element with a length of one or two bytes. */
const der = (tag: number, ...parts: Uint8Array[]): Uint8Array => {
  const body = Buffer.concat(parts)
  const length = body.length < 128 ? [body.length] : [0x82, body.length >> 8, body.length & 0xff]
  return Buffer.concat([Buffer.from([tag, ...length]), body])
}
const oid = Buffer.from('06092a864886f70d010701', 'hex')

test('a signed invoice is taken out of its envelope, in one piece or many, binary or base64', () => {
  const half = bytes.length >> 1
  const whole = der(0x30, oid, der(0xa0, der(0x04, bytes)))
  const pieces = der(
    0x30,
    oid,
    der(0xa0, der(0x24, der(0x04, bytes.subarray(0, half)), der(0x04, bytes.subarray(half))))
  )
  for (const envelope of [whole, pieces, new TextEncoder().encode(Buffer.from(whole).toString('base64'))])
    assert.equal(new TextDecoder().decode(p7mContent(envelope) ?? new Uint8Array()), xml)
  assert.equal(p7mContent(new TextEncoder().encode('not a signed file')), null)
})

test('a credit note is named as one, with nothing to pay', () => {
  const note = new TextEncoder().encode(xml.replace('<Data>', '<TipoDocumento>TD04</TipoDocumento><Data>'))
  const text = invoiceText(note, false, TESTI.it.allegati.invoice) ?? ''
  assert.match(text, /Nota di credito/)
  assert.doesNotMatch(text, /Da pagare/)
})

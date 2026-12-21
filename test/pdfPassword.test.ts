// A PDF locked by a password (`main/pdfText.ts`): it asks, tries again when it is wrong, and gives up when told to.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { pdfPlainText } from '../src/main/pdfText'

/** A PDF of one page that opens only with its password. */
async function locked(password: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.addPage().drawText('Referto del 3 marzo', { font: await pdf.embedFont(StandardFonts.Helvetica) })
  pdf.encrypt({ userPassword: password, ownerPassword: 'altro' })
  return pdf.save()
}

test('it asks until the password is right, and says when the one before was wrong', async () => {
  const asked: boolean[] = []
  const text = await pdfPlainText(await locked('gatto nero'), async (wrong) => {
    asked.push(wrong)
    return wrong ? 'gatto nero' : 'gatto'
  })
  assert.deepEqual(asked, [false, true])
  assert.match(text, /Referto del 3 marzo/)
})

test('without an answer it does not open, and nobody waits for ever', async () => {
  await assert.rejects(pdfPlainText(await locked('gatto'), async () => null))
  await assert.rejects(pdfPlainText(await locked('gatto')))
})

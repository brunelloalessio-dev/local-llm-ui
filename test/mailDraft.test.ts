// The «mail» block and the link that opens it in the mail program (`shared/mailDraft.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clipboard, shell } from 'electron'
import { openMail } from '../src/main/mailWindow'
import { mailLink, mailRequest, parseMail } from '../src/shared/mailDraft'

test('a draft is read from what the model wrote, and needs a text', () => {
  assert.deepEqual(parseMail('{"a":"anna@esempio.it","oggetto":"Re: Tende","testo":"Gentile Anna,\\ngrazie."}'), {
    to: 'anna@esempio.it',
    subject: 'Re: Tende',
    body: 'Gentile Anna,\ngrazie.'
  })
  // «Anna <anna@…>» is written as in the mail it answers; more than one goes in a row.
  assert.equal(parseMail('{"a":"Anna Verdi <anna@esempio.it>, b@c.it","testo":"x"}')?.to, 'anna@esempio.it, b@c.it')
  assert.equal(parseMail('{"a":["a@b.it","c@d.it"],"testo":"x"}')?.to, 'a@b.it, c@d.it')
  assert.equal(parseMail('{"a":"Anna","testo":"x"}')?.to, '')
  // Never a piece of an address: it would be someone else's.
  assert.equal(parseMail('{"a":"niccolò.rossi@x.it, mario rossi@gmail.com","testo":"x"}')?.to, '')
  assert.equal(parseMail('{"a":"a@b.it","oggetto":"solo oggetto"}'), null)
  assert.equal(parseMail('{"testo":'), null)
})

test('the link carries the text whole, accents and lines too, and nothing but these three things', () => {
  const link = mailLink({ to: 'anna@esempio.it, b@c.it', subject: 'Perché & come?', body: 'Ciao,\nè 50% + IVA' })
  assert.equal(
    link,
    'mailto:anna@esempio.it,b@c.it?subject=Perch%C3%A9%20%26%20come%3F&body=Ciao%2C%0D%0A%C3%A8%2050%25%20%2B%20IVA'
  )
  // An address cannot bring a hidden copy with it, nor a subject another line.
  const sly = mailLink({ to: 'a@b.it?bcc=spia@x.it', subject: 'x\r\nBcc: spia@x.it', body: 'y&bcc=spia@x.it' })
  assert.equal(new URL(sly).searchParams.has('bcc'), false)
  assert.ok(!/%0D|%0A/.test(sly.split('body=')[0]))
  assert.ok(sly.startsWith('mailto:?'))
})

test('what the page asks to open is checked again', () => {
  assert.deepEqual(mailRequest({ to: 'a@b.it', subject: 's', body: 'b', cc: 'x@y.it' }), {
    to: 'a@b.it',
    subject: 's',
    body: 'b'
  })
  assert.equal(mailRequest({ to: 'a@b.it', subject: 's' }), null)
  assert.equal(mailRequest('mailto:a@b.it'), null)
  assert.equal(mailRequest({ to: 'a@b.it', subject: 's', body: 'x'.repeat(200_000) }), null)
})

test('a text too long for the link goes on the clipboard, and the mail opens without it', async () => {
  const opened: string[] = []
  const before = shell.openExternal
  shell.openExternal = async (url: string) => void opened.push(url)
  const draft = { to: 'a@b.it', subject: 'Lunga', body: 'parola '.repeat(400) }
  assert.equal(await openMail(draft, 'win32'), 'pasted')
  assert.equal(opened[0], 'mailto:a@b.it?subject=Lunga')
  assert.equal(await clipboard.readText(), draft.body)
  assert.equal(await openMail(draft, 'darwin'), 'opened')
  assert.ok(opened[1].includes('body=parola'))
  assert.equal(await openMail({ to: 1 }), 'failed')
  shell.openExternal = async () => {
    throw new Error('no program')
  }
  assert.equal(await openMail(draft, 'darwin'), 'failed')
  shell.openExternal = before
  assert.equal(opened.length, 2)
})

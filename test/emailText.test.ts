import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emailText } from '../src/shared/emailText'

const labels = { from: 'Da', to: 'A', cc: 'Cc', date: 'Data', subject: 'Oggetto' }

test('a plain e-mail keeps its headers and body', () => {
  const out = emailText(
    'From: Anna <a@b.it>\nTo: c@d.it\nDate: Mon, 1 Dec 2026 10:00:00 +0100\nSubject: Ciao\n\nCome stai?',
    labels
  )
  assert.equal(out, 'Da: Anna <a@b.it>\nA: c@d.it\nData: Mon, 1 Dec 2026 10:00:00 +0100\nOggetto: Ciao\n\nCome stai?')
})

test('encoded words, folded lines and quoted-printable are decoded', () => {
  const raw =
    'From: a@b.it\nSubject: =?UTF-8?B?Q2lhbyDDqA==?=\nContent-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: quoted-printable\n\nCaff=C3=A8 e=\n tutto'
  const out = emailText(raw, labels) ?? ''
  assert.match(out, /Oggetto: Ciao è/)
  assert.match(out, /Caffè e tutto/)
})

test('multipart takes the plain text and falls back to HTML', () => {
  const both =
    'From: a@b.it\nContent-Type: multipart/alternative; boundary="X"\n\n--X\nContent-Type: text/html\n\n<p>Html</p>\n--X\nContent-Type: text/plain\n\nSolo testo\n--X--'
  assert.match(emailText(both, labels) ?? '', /Solo testo/)
  const html = both.replace('text/plain', 'application/pdf')
  assert.match(emailText(html, labels) ?? '', /Html/)
})

test('something that is not an e-mail gives null', () => {
  assert.equal(emailText('just some words', labels), null)
})

test('a part without headers keeps its body, and attachments are not the body', () => {
  const raw =
    'From: a@b.it\nContent-Type: multipart/mixed; boundary="X"\n\n--X\n\nCorpo\n--X\nContent-Type: text/plain\nContent-Disposition: attachment\n\nAllegato\n--X--'
  const out = emailText(raw, labels) ?? ''
  assert.match(out, /Corpo/)
  assert.doesNotMatch(out, /Allegato/)
})

test('&amp;lt; stays as text instead of becoming a tag', () => {
  const raw = 'From: a@b.it\nContent-Type: text/html\n\n<p>a &amp;lt; b</p>'
  assert.match(emailText(raw, labels) ?? '', /a &lt; b/)
})

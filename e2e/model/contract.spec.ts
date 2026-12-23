// Three invented contracts with the real model: every line must be in the contract, and what is not there is not made up.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ContractCheck, ContractKind } from '../../src/shared/contract'
import { expect, test } from '../app'
import { ask, attach, newChat, realSettings, writePdf } from './real'

/** The pages of each contract, and on which page each thing is; what is left out is not there. */
const CONTRACTS: { name: string; pages: string[][]; where: Partial<Record<ContractKind, number>> }[] = [
  {
    name: 'contratto palestra.pdf',
    pages: [
      [
        'CONTRATTO DI ABBONAMENTO',
        'Art. 1 Il contratto dura 12 mesi a partire dal 1 marzo 2026.',
        'Art. 2 Il canone mensile e di 45,00 euro.'
      ],
      [
        'Art. 3 Alla firma si versa una quota di iscrizione di 35,00 euro.',
        'Art. 4 La palestra puo cambiare gli orari dei corsi.'
      ],
      [
        'Art. 5 Senza disdetta il contratto si rinnova tacitamente per altri 12 mesi.',
        'Art. 6 La disdetta si invia per raccomandata almeno 60 giorni prima.',
        'Art. 7 Chi recede prima paga una penale di 90,00 euro.'
      ]
    ],
    where: { length: 1, hidden: 2, renewal: 3, cancel: 3, penalty: 3 }
  },
  {
    name: 'contratto internet.pdf',
    pages: [
      ['CONTRATTO FIBRA CASA', 'Durata: 24 mesi dalla data di attivazione.', 'Canone 27,90 euro al mese.'],
      [
        'Il cliente puo recedere in ogni momento con preavviso di 30 giorni,',
        'scrivendo alla PEC indicata in fattura.',
        'Il modem si restituisce entro un mese dal recesso.'
      ]
    ],
    where: { length: 1, cancel: 2 }
  },
  {
    name: 'contratto locazione.pdf',
    pages: [
      [
        'CONTRATTO DI LOCAZIONE',
        'La locazione dura quattro anni dal 1 settembre 2025.',
        'Il canone annuo e di 7.200,00 euro.'
      ],
      [
        'Alla scadenza il contratto si rinnova per altri quattro anni.',
        'Il conduttore versa un deposito cauzionale di 1.800,00 euro.',
        'Il ritardo nel pagamento comporta interessi del 5 per cento.'
      ]
    ],
    where: { length: 1, renewal: 2, hidden: 2, penalty: 2 }
  }
]

test.use({ extra: { settings: realSettings() } })

test('106: what the contract says, with its page, and nothing that is not there', async ({ fioca }) => {
  test.setTimeout(600_000)
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-contracts-'))
  const wrong: string[] = []
  for (const { name, pages, where } of CONTRACTS) {
    const path = join(folder, name)
    await writePdf(path, pages)
    await newChat(window)
    await attach(window, 'Documento', [path])
    await expect(window.getByText(name)).toBeVisible()
    const { contract } = (await ask(window, 'Controlla questo contratto.')) as { contract?: ContractCheck }
    for (const kind of ['length', 'renewal', 'cancel', 'penalty', 'hidden'] as const) {
      const rows = contract?.rows.filter((row) => row.kind === kind) ?? []
      const right = where[kind] ? rows.some(({ page, sure }) => sure && page === where[kind]) : !rows.length
      if (!right) wrong.push(`${name} ${kind}: ${JSON.stringify(rows)}`)
      console.log(
        `${right ? 'ok   ' : 'WRONG'} ${kind}: ${rows.map((row) => `${row.says} (${row.page}, ${row.sure})`).join(' | ') || '—'}`
      )
    }
  }
  console.log(`WRONG ${wrong.length} of 15\n${wrong.join('\n')}`)
  expect(wrong).toEqual([])
})

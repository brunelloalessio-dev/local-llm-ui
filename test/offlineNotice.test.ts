// Checks the sentence shown when the model server is off (`shared/offlineNotice.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { offlineNotice } from '../src/shared/offlineNotice'
import { TESTI } from '../src/shared/lingue/index'

test('the notice for a server that is off has a single full stop', () => {
  assert.equal(
    offlineNotice({ error: 'Ollama non è attivo su questo indirizzo.' }, TESTI.it.chat),
    "Ollama non è attivo su questo indirizzo. Avvialo e controlla l'URL nelle impostazioni."
  )
  assert.equal(offlineNotice({}, TESTI.it.chat), "Ollama non è attivo. Avvialo e controlla l'URL nelle impostazioni.")
  // An error reported by the server can arrive without a full stop: it is added anyway.
  assert.equal(
    offlineNotice(
      { gestisceMemoria: false, error: 'Il server ha risposto con un errore (500): guasto' },
      TESTI.it.chat
    ),
    "Il server non risponde: Il server ha risposto con un errore (500): guasto. Controlla l'URL nelle impostazioni."
  )
})

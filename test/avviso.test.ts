// Checks the sentence shown when the model server is off (`shared/avviso.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avvisoSpento } from '../src/shared/avviso'

test('nell’avviso del server spento il punto è uno solo', () => {
  assert.equal(
    avvisoSpento({ error: 'Ollama non è attivo su questo indirizzo.' }),
    "Ollama non è attivo su questo indirizzo. Avvialo e controlla l'URL nelle impostazioni."
  )
  assert.equal(avvisoSpento({}), "Ollama non è attivo. Avvialo e controlla l'URL nelle impostazioni.")
  // An error reported by the server can arrive without a full stop: it is added anyway.
  assert.equal(
    avvisoSpento({ gestisceMemoria: false, error: 'Il server ha risposto con un errore (500): guasto' }),
    "Il server non risponde: Il server ha risposto con un errore (500): guasto. Controlla l'URL nelle impostazioni."
  )
})

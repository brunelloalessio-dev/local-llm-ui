import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avvisoSpento } from '../src/shared/avviso'

test('nell’avviso del server spento il punto è uno solo', () => {
  assert.equal(
    avvisoSpento({ error: 'Ollama non è attivo su questo indirizzo.' }),
    "Ollama non è attivo: Ollama non è attivo su questo indirizzo. Avvialo e controlla l'URL nelle impostazioni."
  )
  assert.equal(avvisoSpento({}), "Ollama non è attivo. Avvialo e controlla l'URL nelle impostazioni.")
  // Un errore riportato dal server può arrivare senza punto: va aggiunto lo stesso.
  assert.equal(
    avvisoSpento({ gestisceMemoria: false, error: 'Il server ha risposto con un errore (500): guasto' }),
    "Il server non risponde: Il server ha risposto con un errore (500): guasto. Controlla l'URL nelle impostazioni."
  )
})

import { useState, type FormEvent } from 'react'
import { erroreAccesso, salvaCredenziali } from '../remoteClient'

export function Accesso() {
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [errore, setErrore] = useState(erroreAccesso)

  function entra(event: FormEvent) {
    event.preventDefault()
    const indirizzo = url.trim()
    const codice = token.trim()
    if (!indirizzo.startsWith('http://') && !indirizzo.startsWith('https://')) {
      setErrore('L’indirizzo deve iniziare con http:// o https://')
      return
    }
    if (codice.length < 16) {
      setErrore('Il codice è quello che mostra Lume sul Mac.')
      return
    }
    salvaCredenziali(indirizzo, codice)
    window.location.reload()
  }

  return (
    <div className="grid h-full place-items-center px-6">
      <form onSubmit={entra} className="w-full max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">Collega questo browser al Mac</h1>
        <p className="mt-2 text-sm leading-6 text-white/50">
          Lume deve essere aperto sul Mac. Se hai il link completo, aprilo: i campi si compilano da soli. Altrimenti copia
          indirizzo e codice dalla barra di Lume.
        </p>
        {errore && <p className="mt-4 text-sm text-red-300">{errore}</p>}
        <label className="mt-5 block text-sm text-white/70">
          Indirizzo del Mac
          <input
            className="field mt-1"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://….trycloudflare.com"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <label className="mt-3 block text-sm text-white/70">
          Codice
          <input
            className="field mt-1"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <button type="submit" className="mt-5 rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
          Entra
        </button>
      </form>
    </div>
  )
}

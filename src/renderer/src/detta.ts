/** Dettatura con il riconoscimento del browser. Su Chromium la voce può uscire dal computer. */
import type { Testi } from '../../shared/lingue/index'

type Frase = { transcript: string }
type Risultato = ArrayLike<Frase> & { isFinal: boolean }
type Evento = { resultIndex: number; results: ArrayLike<Risultato> }
type Errore = { error: string }

type Riconoscimento = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: Evento) => void) | null
  onerror: ((event: Errore) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

function costruttore(): (new () => Riconoscimento) | null {
  const w = window as Window & {
    SpeechRecognition?: new () => Riconoscimento
    webkitSpeechRecognition?: new () => Riconoscimento
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

export function dettaturaDisponibile(): boolean {
  return costruttore() !== null
}

/** Chiama onFrase con tutto quello detto da quando è partita. Ritorna la funzione che la ferma. */
export function avviaDettatura(
  onFrase: (testo: string) => void,
  onFine: (errore?: string) => void,
  testi: Testi['dettatura']
): () => void {
  const Crea = costruttore()
  if (!Crea) {
    onFine(testi.assente)
    return () => undefined
  }
  const voce = new Crea()
  voce.lang = testi.codice
  voce.continuous = true
  voce.interimResults = true
  let chiusa = false
  const chiudi = (errore?: string) => {
    if (chiusa) return
    chiusa = true
    onFine(errore)
  }
  voce.onresult = (event) => {
    let testo = ''
    for (let i = 0; i < event.results.length; i += 1) {
      testo += event.results[i][0]?.transcript || ''
    }
    onFrase(testo)
  }
  voce.onerror = (event) => {
    if (event.error === 'aborted' || event.error === 'no-speech') {
      chiudi()
      return
    }
    if (event.error === 'not-allowed') {
      chiudi(testi.bloccato)
      return
    }
    // Nella finestra del Mac manca il servizio di riconoscimento: si ferma sempre qui.
    if (event.error === 'network' && navigator.userAgent.includes('Electron')) {
      chiudi(/Windows/.test(navigator.userAgent) ? testi.usaWindows : testi.usaMac)
      return
    }
    chiudi(testi.nonPartita)
  }
  voce.onend = () => chiudi()
  try {
    voce.start()
  } catch {
    chiudi(testi.nonPartita)
    return () => undefined
  }
  return () => {
    try {
      voce.stop()
    } catch {
      chiudi()
    }
  }
}

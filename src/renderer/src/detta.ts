/** Dettatura con il riconoscimento del browser. Su Chromium la voce può uscire dal computer. */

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
export function avviaDettatura(onFrase: (testo: string) => void, onFine: (errore?: string) => void): () => void {
  const Crea = costruttore()
  if (!Crea) {
    onFine('La dettatura non è disponibile in questo browser.')
    return () => undefined
  }
  const voce = new Crea()
  voce.lang = 'it-IT'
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
      chiudi('Il microfono è bloccato. Consenti l’uso nelle impostazioni del browser.')
      return
    }
    // Nella finestra del Mac manca il servizio di riconoscimento: si ferma sempre qui.
    if (event.error === 'network' && navigator.userAgent.includes('Electron')) {
      chiudi(
        /Windows/.test(navigator.userAgent)
          ? 'Qui il microfono non funziona: usa la dettatura di Windows (tasto Windows + H).'
          : 'Qui il microfono non funziona: usa la dettatura di macOS (Impostazioni di Sistema › Tastiera › Dettatura).'
      )
      return
    }
    chiudi('La dettatura non è partita.')
  }
  voce.onend = () => chiudi()
  try {
    voce.start()
  } catch {
    chiudi('La dettatura non è partita.')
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

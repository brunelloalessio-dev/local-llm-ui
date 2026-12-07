import { powerMonitor, powerSaveBlocker } from 'electron'
import { digestDaFare, giornoLocale, restanoTentativi, richiestaDigest } from '../shared/digest'
import { quadernoBase, quadernoDi } from '../shared/quaderni'
import { rispostaInCorso, startChat } from './chat'
import { pubblica } from './flusso'
import { ollamaStatus } from './ollama'
import {
  createConversation,
  deleteConversation,
  getConversation,
  getDigest,
  getSettings,
  saveConversation,
  segnaDigest
} from './store'

let lavorando = false

/** Prepara il digest del giorno, se è l'ora e il modello è libero. `pronto` serve ad avvisare. */
export async function controllaDigest(adesso = new Date(), pronto: () => void = () => {}): Promise<void> {
  const settings = getSettings()
  if (lavorando || rispostaInCorso() || !digestDaFare(settings.digestOra, adesso, getDigest())) return
  lavorando = true
  let sveglio: number | undefined
  try {
    // Se il modello non risponde non conta come tentativo: si riprova al prossimo giro.
    if (!(await ollamaStatus(settings)).online || rispostaInCorso()) return
    sveglio = powerSaveBlocker?.start('prevent-app-suspension')
    const oggi = giornoLocale(adesso)
    const tentativi = (getDigest()?.giorno === oggi ? getDigest()!.tentativi : 0) + 1

    // La chat nuova non ruba il posto a quella che si sta guardando.
    const chat = createConversation({ attiva: false, quadernoId: quadernoBase(settings.quaderni).id })
    chat.title = `Digest del ${oggi.slice(8)}/${oggi.slice(5, 7)}`
    chat.mode = 'digest'
    chat.webSearch = true
    chat.digestDel = oggi
    saveConversation(chat)
    segnaDigest({ giorno: oggi, tentativi, fatto: false, quando: adesso.getTime() })

    const fonti = quadernoDi(settings, chat.quadernoId)?.fonti?.trim()
    await startChat(
      pubblica,
      {
        conversationId: chat.id,
        userId: crypto.randomUUID(),
        assistantId: crypto.randomUUID(),
        text: richiestaDigest(Boolean(fonti)),
        mode: 'digest',
        model: chat.model,
        webSearch: true
      },
      { automatico: true }
    )

    const risposta = getConversation(chat.id)?.messages.at(-1)
    if (risposta && !risposta.error) {
      segnaDigest({ giorno: oggi, tentativi, fatto: true, quando: adesso.getTime() })
      // Fermato a mano prima di scrivere: non c'è niente da annunciare.
      if (risposta.content.trim()) pronto()
    } else if (restanoTentativi(tentativi)) {
      // Si riproverà: la chat andata male non resta in elenco.
      deleteConversation(chat.id)
      pubblica({ type: 'risincronizza' })
    }
  } catch (error) {
    console.error('Digest non riuscito:', error instanceof Error ? error.message : error)
  } finally {
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
    lavorando = false
  }
}

export function avviaDigest(pronto?: () => void): void {
  const controlla = () => void controllaDigest(new Date(), pronto)
  setInterval(controlla, 60_000)
  setTimeout(controlla, 15_000)
  // Al risveglio la rete torna dopo qualche secondo.
  powerMonitor.on('resume', () => setTimeout(controlla, 20_000))
}

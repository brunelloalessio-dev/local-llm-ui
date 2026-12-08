import { powerSaveBlocker } from 'electron'
import { calcola } from '../shared/calcolatrice'
import { leggiCoda } from '../shared/coda'
import { caratteri, tokenDa } from '../shared/contesto'
import { caratteriPagina, DOCUMENTO_MAX, dividi, grandezzaParte, spazioDocumenti, troppoLunghi } from '../shared/documenti'
import { leggiAParti } from './documenti'
import { modelloCloud, servizioEsterno } from '../shared/modello'
import { sitoDi } from '../shared/siti'
import { compattaPagine } from '../shared/archivio'
import { conDocumenti } from '../shared/allegati'
import { notaQuaderno, quadernoDi } from '../shared/quaderni'
import { testoPerRiassunto, turniDalRiassunto } from '../shared/riassunto'
import { LIMITS, type ChatEvent, type ChatStart, type Conversation, type Documento, type InCorso, type OllamaMessage, type Settings, type ToolTrace, type UiMessage, type Versione } from '../shared/types'
import { askOnce, modelIsLoaded, ollamaStatus, streamChat, toolsFor } from './ollama'
import { NUDGE, NUDGE_SENZA_WEB, oraAdesso, systemPrompt } from './prompts'
import { allineaQuaderni, getConversation, getSettings, saveConversation, setActive } from './store'
import { ToolError, runTool, type ToolPayload } from './tools'

type Emit = (event: ChatEvent) => void

let current: AbortController | null = null
/** Compatta in corso: Stop ferma anche quello. */
let riassumendo: AbortController | null = null
/** La risposta in scrittura. Dopo, mentre si preparano i suggerimenti, è già null. */
let scrivendo: (InCorso & { controller: AbortController }) | null = null

export const OCCUPATO = 'Il computer sta già rispondendo. Aspetta che finisca, oppure premi Stop.'

export function rispostaInCorso(): InCorso | null {
  if (!scrivendo || scrivendo.controller.signal.aborted) return null
  return { conversationId: scrivendo.conversationId, messageId: scrivendo.messageId }
}

export function staScrivendo(): boolean {
  return rispostaInCorso() !== null
}

function finita(controller: AbortController): void {
  if (scrivendo?.controller === controller) scrivendo = null
}

function titleFrom(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return 'Nuova chat'
  return clean.length > 48 ? `${clean.slice(0, 48).trimEnd()}…` : clean
}

function traceFrom(name: 'web_search' | 'fetch_page', args: Record<string, unknown>, payload: ToolPayload): ToolTrace {
  if (payload.error) {
    const subject = name === 'web_search' ? String(args.query || 'ricerca') : String(args.url || 'pagina')
    return {
      id: crypto.randomUUID(),
      name,
      label: name === 'web_search' ? `Ricerca non riuscita: ${subject}` : `Lettura non riuscita: ${subject}`,
      detail: payload.error
    }
  }
  if (name === 'web_search') {
    const query = payload.query || String(args.query || '')
    const results = payload.results || []
    const lines = results.map((result, index) => {
      const title = result.title || result.url || 'Senza titolo'
      const quando = [result.source, result.date].filter(Boolean).join(' · ')
      return [`${index + 1}. ${title}`, quando, result.url, result.snippet].filter(Boolean).join('\n')
    })
    if (payload.nota) lines.push(payload.nota)
    if (!lines.length) lines.push('Nessun risultato.')
    return {
      id: crypto.randomUUID(),
      name,
      label: `Ho cercato: ${query || 'query vuota'}`,
      detail: lines.join('\n\n'),
      sources: fonti(results)
    }
  }
  const url = payload.url || String(args.url || '')
  let host = url
  try {
    host = new URL(url).hostname
  } catch {
    /* url già usato come etichetta */
  }
  const preview = (payload.content || '').slice(0, 700)
  return {
    id: crypto.randomUUID(),
    name,
    label: `Ho letto: ${payload.title || host}`,
    detail: [url, preview].filter(Boolean).join('\n\n'),
    sources: fonti([{ title: payload.title || host, url }])
  }
}

/** Il conto si mostra tra i passi, così chi legge può controllare i numeri entrati. */
function contoFatto(args: Record<string, unknown>): { risposta: string; trace: ToolTrace } {
  const espressione = String(args.espressione ?? '').trim()
  const conto = calcola(espressione)
  const breve = espressione.length > 60 ? `${espressione.slice(0, 60)}…` : espressione
  return {
    risposta: JSON.stringify(conto),
    trace: {
      id: crypto.randomUUID(),
      name: 'calcola',
      label: 'errore' in conto ? `Conto da rifare: ${breve}` : `Ho calcolato: ${breve}`,
      detail: 'errore' in conto ? conto.errore : `${espressione}\n= ${conto.risultato}`
    }
  }
}

function fonti(results: { title?: string; url?: string }[]): { title: string; url: string }[] {
  const seen = new Set<string>()
  const out: { title: string; url: string }[] = []
  for (const result of results) {
    const url = (result.url || '').trim()
    if (!url.startsWith('http') || seen.has(url)) continue
    seen.add(url)
    out.push({ title: (result.title || url).trim(), url })
  }
  return out
}

function base64Foto(dataUrl: string | undefined): string | null {
  if (!dataUrl) return null
  const match = dataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([a-z0-9+/=\s]+)$/i)
  if (!match) return null
  const raw = match[1].replace(/\s/g, '')
  if (raw.length < 32 || raw.length > 1_800_000) return null
  return raw
}

function documentoPulito(input: Documento | undefined): Documento | null {
  if (!input) return null
  const nome = input.nome.replace(/[\r\n]/g, ' ').trim().slice(0, 120)
  const testo = input.testo.replace(/\u0000/g, '').trim().slice(0, DOCUMENTO_MAX)
  if (!nome || !testo) return null
  return { nome, testo, tagliato: Boolean(input.tagliato) || input.testo.trim().length > DOCUMENTO_MAX }
}

function documentiRichiesta(request: ChatStart): Documento[] {
  const grezzi = request.documenti?.length ? request.documenti : request.documento ? [request.documento] : []
  const out: Documento[] = []
  for (const item of grezzi) {
    const pulito = documentoPulito(item)
    if (pulito) out.push(pulito)
    if (out.length === 2) break
  }
  return out
}

function versioniRichiesta(input: Versione[] | undefined): Versione[] | undefined {
  if (!Array.isArray(input)) return undefined
  const out: Versione[] = []
  for (const item of input) {
    if (!item || typeof item !== 'object') continue
    const content = String(item.content || '').slice(0, 200_000)
    const error = typeof item.error === 'string' ? item.error.slice(0, 2000) : undefined
    if (!content && !error) continue
    out.push({
      content,
      thinking: typeof item.thinking === 'string' ? item.thinking.slice(0, 100_000) : undefined,
      traces: Array.isArray(item.traces) ? item.traces.slice(0, 20) : undefined,
      ragionato: typeof item.ragionato === 'number' && item.ragionato > 0 ? Math.round(item.ragionato) : undefined,
      error
    })
    if (out.length === 2) break
  }
  return out.length ? out : undefined
}

function assistantMessage(conversation: Conversation, id: string): UiMessage {
  return (
    conversation.messages.find((message) => message.id === id) ?? {
      id,
      role: 'assistant',
      content: '',
      traces: []
    }
  )
}

export function stopChat(): void {
  current?.abort()
  riassumendo?.abort()
}

/** `automatico`: la chat non l'ha scritta nessuno, quindi non diventa quella aperta. */
export async function startChat(emit: Emit, request: ChatStart, { automatico = false } = {}): Promise<void> {
  current?.abort()
  const controller = new AbortController()
  current = controller
  // Una domanda dal telefono non deve restare a metà perché il computer si addormenta.
  const sveglio = powerSaveBlocker?.start('prevent-app-suspension')
  try {
    if (!automatico && getConversation(request.conversationId)) setActive(request.conversationId)
    await scrivi(emit, request, controller)
  } catch (error) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: error instanceof Error ? error.message : String(error)
    })
  } finally {
    // Qualunque cosa succeda, il Mac non resta segnato come occupato.
    finita(controller)
    if (current === controller) current = null
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
  }
}

async function scrivi(emit: Emit, request: ChatStart, controller: AbortController): Promise<void> {
  const conversation = getConversation(request.conversationId)
  if (!conversation) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: 'Conversazione non trovata.'
    })
    return
  }

  const text = request.text.trim()
  const foto = base64Foto(request.image)
  const documenti = documentiRichiesta(request)
  const corpo = [text, ...documenti.map((doc) => `Documento «${doc.nome}»:\n${doc.testo}`)].filter(Boolean).join('\n\n')
  const perIlModello = corpo || (foto ? 'Guarda questa foto.' : '')
  if (!perIlModello) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: 'Scrivi un messaggio, oppure allega una foto o un documento.'
    })
    return
  }

  conversation.mode = request.mode
  conversation.model = request.model
  conversation.webSearch = request.webSearch
  if (conversation.title === 'Nuova chat') conversation.title = titleFrom(text || documenti[0]?.nome || 'Foto')

  const userMessage: UiMessage = {
    id: request.userId,
    role: 'user',
    content: text,
    image: foto ? request.image : undefined,
    ...conDocumenti(documenti)
  }
  const draft: UiMessage = {
    id: request.assistantId,
    role: 'assistant',
    content: '',
    traces: [],
    versioni: versioniRichiesta(request.versioni)
  }
  conversation.messages.push(userMessage, draft)
  for (const message of conversation.transcript) {
    if (message.images) delete message.images
  }
  const spazio = spazioDocumenti(getSettings().numCtx, getSettings().provider === 'openai')
  const aParti = troppoLunghi(documenti, spazio)
  const richiestaBreve = text || 'Dimmi cosa contiene.'
  // Un documento lungo non entra mai intero: finché non è letto, resta solo il suo nome.
  const turno: OllamaMessage = {
    role: 'user',
    content: aParti
      ? [richiestaBreve, ...documenti.map((doc) => `Documento «${doc.nome}»: non ancora letto.`)].join('\n\n')
      : perIlModello,
    ora: oraAdesso()
  }
  if (foto) turno.images = [foto]
  conversation.transcript.push(turno)
  saveConversation(conversation)
  scrivendo = { conversationId: conversation.id, messageId: draft.id, controller }

  /** Dove comincia, nel testo a schermo, quello del giro in corso. */
  let inizioGiro = 0
  /** Dove comincia, nel contesto, un giro di ricerca non ancora finito. */
  let giroAperto: number | null = null
  // Conta solo il tempo in cui arriva il ragionamento, non il caricamento del modello né le ricerche.
  let pensaDa = 0
  let pensato = 0
  const chiudiPensiero = () => {
    if (!pensaDa) return
    pensato += Date.now() - pensaDa
    pensaDa = 0
    draft.ragionato = Math.max(1, Math.round(pensato / 1000))
  }
  // Quello che si vede resta anche al modello, altrimenti «continua» non ha da dove partire.
  // Un giro di ricerca a metà esce: ogni chiamata vuole il suo risultato.
  const tieniParziale = () => {
    chiudiPensiero()
    if (giroAperto !== null) conversation.transcript.length = giroAperto
    giroAperto = null
    const parziale = draft.content.slice(inizioGiro)
    if (parziale.trim()) conversation.transcript.push({ role: 'assistant', content: parziale })
    inizioGiro = draft.content.length
  }
  // Stop chiude la risposta nello stesso istante, prima che arrivi un altro messaggio:
  // quello che finisce dopo non tocca più la chat.
  const interrompi = () => {
    tieniParziale()
    compattaPagine(conversation.transcript)
    aborted(emit, conversation)
  }
  controller.signal.addEventListener('abort', interrompi, { once: true })
  const chiusa = () => controller.signal.removeEventListener('abort', interrompi)
  const fallita = (message: string) => {
    chiusa()
    finishError(emit, conversation, draft.id, message)
  }

  emit({ type: 'inizio', conversation: structuredClone(conversation), messageId: draft.id })

  compattaPagine(conversation.transcript)
  allineaQuaderni()
  const settings = getSettings()
  const status = await ollamaStatus(settings)
  if (controller.signal.aborted) return
  const openai = settings.provider === 'openai'
  // Un modello di Ollama Cloud non si carica qui: niente avviso di attesa su questo computer.
  const coldStart =
    status.gestisceMemoria !== false && !modelloCloud(request.model, status.remoti) && !modelIsLoaded(status, request.model)
  if (!status.online) {
    fallita(status.error || (openai ? 'Il server non risponde.' : 'Ollama non è attivo.'))
    return
  }
  if (request.model && status.models.length > 0 && !status.models.includes(request.model)) {
    fallita(
      openai
        ? `Il modello «${request.model}» non risulta su questo server.`
        : `Il modello «${request.model}» non risulta installato. Scaricalo con: ollama pull ${request.model}`
    )
    return
  }
  if (coldStart) {
    emit({
      type: 'activity',
      conversationId: conversation.id,
      text: `Il modello «${request.model}» non è in memoria. Lo carico adesso: su questo computer può volerci un minuto.`
    })
  } else {
    emit({ type: 'activity', conversationId: conversation.id, text: 'Scrivo…' })
  }

  let web = request.webSearch
  let pythonBroken = false
  let emptyReplies = 0
  const quaderno = quadernoDi(settings, conversation.quadernoId)
  const system = systemPrompt(
    request.mode,
    request.webSearch,
    quaderno ? quaderno.nota : notaQuaderno(settings, conversation.quadernoId),
    quaderno?.consegna,
    quaderno?.fonti,
    // Dipende solo da server e modello, quindi nella stessa chat le istruzioni non cambiano.
    servizioEsterno(settings, request.model, status.remoti) !== null
  )

  try {
    if (aParti) {
      const appunti = await leggiAParti(settings, request.model, richiestaBreve, documenti, spazio, controller.signal, (testo) =>
        emit({ type: 'activity', conversationId: conversation.id, text: testo })
      )
      if (controller.signal.aborted) return
      turno.content = appunti
      saveConversation(conversation)
    }
    for (let round = 1; round <= LIMITS.maxRounds; round += 1) {
      if (controller.signal.aborted) return
      inizioGiro = draft.content.length
      if (!(coldStart && round === 1)) {
        emit({
          type: 'activity',
          conversationId: conversation.id,
          text: web && round > 1 ? `Passaggio ${round} di ${LIMITS.maxRounds}…` : 'Scrivo…'
        })
      }

      const result = await streamChat(
        settings,
        request.model,
        system,
        conversation.transcript,
        toolsFor(settings.maxResults, web),
        {
          signal: controller.signal,
          onContent: (delta) => {
            if (controller.signal.aborted) return
            chiudiPensiero()
            if (!draft.content) {
              emit({ type: 'activity', conversationId: conversation.id, text: 'Scrivo…' })
            }
            const da = draft.content.length
            draft.content += delta
            emit({ type: 'token', conversationId: conversation.id, messageId: draft.id, delta, da })
          },
          onThinking: (delta) => {
            if (controller.signal.aborted) return
            pensaDa ||= Date.now()
            const da = draft.thinking?.length ?? 0
            draft.thinking = `${draft.thinking || ''}${delta}`
            emit({ type: 'thinking', conversationId: conversation.id, messageId: draft.id, delta, da })
          }
        }
      )
      if (controller.signal.aborted) return
      chiudiPensiero()

      if (result.toolCalls.length && round < LIMITS.maxRounds) {
        giroAperto = conversation.transcript.length
        conversation.transcript.push({
          role: 'assistant',
          content: result.content,
          thinking: result.thinking || undefined,
          tool_calls: result.toolCalls
        })
        for (const call of result.toolCalls) {
          const args = call.function.arguments || {}
          const aggiungi = (trace: ToolTrace, risposta: string) => {
            const indice = draft.traces?.length ?? 0
            draft.traces = [...(draft.traces || []), trace]
            emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice })
            conversation.transcript.push({ role: 'tool', tool_name: trace.name, content: risposta })
          }
          if (call.function.name === 'calcola') {
            emit({ type: 'activity', conversationId: conversation.id, text: 'Faccio i conti…' })
            const { trace, risposta } = contoFatto(args)
            aggiungi(trace, risposta)
            continue
          }
          const known = call.function.name === 'fetch_page' || call.function.name === 'web_search'
          const name = call.function.name === 'fetch_page' ? 'fetch_page' : 'web_search'
          emit({
            type: 'activity',
            conversationId: conversation.id,
            text: !known
              ? 'Strumento sconosciuto…'
              : name === 'web_search'
                ? `Cerco: ${String(args.query || '')}`
                : `Leggo ${sitoDi(String(args.url || 'la pagina'))}…`
          })
          let payload: ToolPayload
          try {
            if (!known) throw new ToolError(`Strumento sconosciuto: ${call.function.name}`, false)
            // Il modello può chiedere una ricerca anche quando non gliel'abbiamo offerta.
            if (!web) throw new ToolError('La ricerca web è spenta.', false)
            const pagina = caratteriPagina(settings.numCtx, settings.provider === 'openai')
            payload = await runTool(settings.pythonPath, name, args, settings.maxResults, controller.signal, pagina)
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            payload = { error: message }
            if (error instanceof ToolError && error.missingPython) pythonBroken = true
          }
          if (controller.signal.aborted) return
          aggiungi(traceFrom(name, args, payload), JSON.stringify(payload))
        }
        giroAperto = null
        inizioGiro = draft.content.length
        saveConversation(conversation)
        // Una volta sola: senza strumenti di ricerca il modello va avanti con la calcolatrice.
        if (pythonBroken && web) {
          web = false
          conversation.transcript.push({
            role: 'user',
            hidden: true,
            content:
              'Gli strumenti di ricerca non sono disponibili su questo computer. ' +
              'Scrivi ora la risposta con quello che sai e di\' all\'utente che la ricerca web non è partita, spiegando l\'errore.'
          })
        }
        continue
      }

      if (result.content.trim()) {
        chiusa()
        conversation.transcript.push({
          role: 'assistant',
          content: result.content,
          thinking: result.thinking || undefined
        })
        const pieno = caratteri(conversation.transcript)
        compattaPagine(conversation.transcript)
        // Le pagine accorciate non occuperanno più posto al prossimo messaggio.
        conversation.contestoToken = result.token
          ? Math.max(1, result.token - tokenDa(pieno - caratteri(conversation.transcript)))
          : undefined
        saveConversation(conversation)
        finita(controller)
        emit({ type: 'done', conversation })
        await proponi(emit, conversation, draft.id, perIlModello, result.content, controller.signal)
        return
      }

      emptyReplies += 1
      if (emptyReplies > 2 || round === LIMITS.maxRounds) break
      conversation.transcript.push({ role: 'user', hidden: true, content: web ? NUDGE : NUDGE_SENZA_WEB })
      emit({
        type: 'activity',
        conversationId: conversation.id,
        text: 'Il modello non ha ancora scritto: gli chiedo la risposta finale…'
      })
    }

    const visible = assistantMessage(conversation, draft.id)
    if (!visible.content.trim()) {
      fallita('Il modello ha chiuso senza scrivere la risposta. Riprova, oppure spegni «Ragiona», se è acceso.')
      return
    }
    chiusa()
    saveConversation(conversation)
    finita(controller)
    emit({ type: 'done', conversation })
    await proponi(emit, conversation, draft.id, perIlModello, visible.content, controller.signal)
  } catch (error) {
    if (controller.signal.aborted) return
    tieniParziale()
    fallita(error instanceof Error ? error.message : String(error))
  }
}

const CODA = `Rispondi soltanto con un oggetto JSON, senza testo intorno.
Forma: {"memoria":[],"seguiti":[],"titolo":""}
memoria: zero, una o due frasi nuove e stabili sull'utente (dove vive, gusti, lavoro, progetti). Niente notizie, niente fatti del giorno, niente cose già scritte nella nota. Ogni frase sta in 140 caratteri. Se non c'è niente, array vuoto.
seguiti: tre messaggi brevi che l'utente potrebbe scrivere adesso per continuare, concreti, in italiano, massimo 90 caratteri. Non scrivere "dimmi di più".
titolo: di che cosa parla questo scambio, da 2 a 6 parole in italiano, senza virgolette e senza punto.`

async function proponi(
  emit: Emit,
  conversation: Conversation,
  messageId: string,
  domanda: string,
  risposta: string,
  signal: AbortSignal
): Promise<void> {
  const vuota = { type: 'coda' as const, conversationId: conversation.id, messageId, seguiti: [], memoria: [] }
  if (signal.aborted || !risposta.trim()) {
    emit(vuota)
    return
  }
  try {
    const settings = getSettings()
    const nota = notaQuaderno(settings, conversation.quadernoId).trim().slice(0, 3000)
    const raw = await askOnce(
      settings,
      conversation.model,
      CODA,
      `Nota già salvata:\n${nota || '(vuota)'}\n\nMessaggio:\n${domanda.slice(0, 1000)}\n\nRisposta:\n${risposta.slice(0, 2500)}`,
      signal
    )
    if (signal.aborted) return
    const fresco = getConversation(conversation.id)
    const message = fresco?.messages.find((item) => item.id === messageId)
    const ultimo = fresco?.messages[fresco.messages.length - 1]
    if (!fresco || !message || ultimo?.id !== messageId) {
      emit(vuota)
      return
    }
    const coda = leggiCoda(raw)
    message.seguiti = coda.seguiti
    if (coda.memoria.length) message.memoria = { righe: coda.memoria, stato: 'proposta' }
    // Il titolo si sceglie al primo scambio e solo al posto di quello provvisorio: uno scritto a mano resta.
    const primo = fresco.messages[0]
    const provvisorio = titleFrom(primo.content || primo.documenti?.[0]?.nome || 'Foto')
    const titolo = fresco.messages.length === 2 && fresco.title === provvisorio ? coda.titolo : undefined
    if (titolo) fresco.title = titolo
    saveConversation(fresco)
    emit({ ...vuota, seguiti: coda.seguiti, memoria: coda.memoria, ...(titolo ? { titolo } : {}) })
  } catch {
    if (!signal.aborted) emit(vuota)
  }
}

function finishError(emit: Emit, conversation: Conversation, messageId: string, message: string): void {
  const visible = assistantMessage(conversation, messageId)
  visible.error = message
  saveConversation(conversation)
  emit({
    type: 'error',
    conversationId: conversation.id,
    messageId,
    message,
    conversation
  })
}

function aborted(emit: Emit, conversation: Conversation): void {
  try {
    saveConversation(conversation)
  } catch (error) {
    console.error('Chat interrotta non salvata:', error instanceof Error ? error.message : error)
  }
  // Una foto del momento: chi la legge dopo non deve vederci il messaggio successivo.
  emit({ type: 'aborted', conversation: structuredClone(conversation) })
}

const RIASSUNTO = `Riassumi la chat in italiano, così un assistente può continuare senza i messaggi originali.
Tieni decisioni, fatti, nomi, numeri e il contenuto utile dei documenti.
Niente preamboli e niente elenchi di fonti.`

/** Una chat che non entra intera si riassume a parti: nessuna resta fuori. */
async function riassumi(
  settings: Settings,
  model: string,
  testo: string,
  signal: AbortSignal,
  avanzamento: (testo: string) => void
): Promise<string> {
  const parti = dividi(testo, grandezzaParte(spazioDocumenti(settings.numCtx, settings.provider === 'openai')))
  const perParte = Math.max(600, Math.min(2000, Math.floor(4000 / parti.length)))
  const riassunti: string[] = []
  for (const [indice, parte] of parti.entries()) {
    signal.throwIfAborted()
    const piu = parti.length > 1
    if (piu) avanzamento(`Riassumo la chat: parte ${indice + 1} di ${parti.length}…`)
    const raw = await askOnce(
      settings,
      model,
      `${RIASSUNTO} Massimo ${perParte} caratteri.`,
      piu ? `Parte ${indice + 1} di ${parti.length} della chat:\n\n${parte}` : parte,
      AbortSignal.any([signal, AbortSignal.timeout(180_000)])
    )
    const pulito = raw.replace(/\s+\n/g, '\n').trim().slice(0, perParte * 2)
    if (!pulito) throw new Error('Il modello non ha scritto il riassunto. Controlla che risponda e riprova.')
    riassunti.push(pulito)
  }
  return riassunti.join('\n\n')
}

/** Sostituisce il contesto del modello con un riassunto. I messaggi in chat restano. */
export async function compattaConversazione(
  id: string,
  avanzamento: (testo: string) => void = () => {}
): Promise<{ ok: true } | { ok: false; errore: string }> {
  if (staScrivendo()) return { ok: false, errore: 'Aspetta che finisca la risposta.' }
  if (riassumendo) return { ok: false, errore: 'Sto già riassumendo una chat.' }
  const conversation = getConversation(id)
  if (!conversation || conversation.messages.length < 2) {
    return { ok: false, errore: 'Servono almeno un paio di messaggi.' }
  }
  const turni = conversation.transcript
  const quanti = turni.length
  const testo = testoPerRiassunto(turni)
  if (testo.length < 40) return { ok: false, errore: 'C’è poco da riassumere.' }
  const settings = getSettings()
  const controller = new AbortController()
  riassumendo = controller
  const sveglio = powerSaveBlocker?.start('prevent-app-suspension')
  let riassunto = ''
  try {
    riassunto = await riassumi(settings, conversation.model || settings.defaultModel, testo, controller.signal, avanzamento)
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, errore: 'Riassunto interrotto.' }
    const message = error instanceof Error ? error.message : ''
    return { ok: false, errore: message || 'Non riesco a riassumere adesso.' }
  } finally {
    riassumendo = null
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
  }
  const fresco = getConversation(id)
  if (!fresco) return { ok: false, errore: 'Chat non trovata.' }
  // Un messaggio arrivato intanto da un altro dispositivo non deve sparire dal contesto.
  if (fresco.transcript !== turni || fresco.transcript.length !== quanti) {
    return { ok: false, errore: 'Intanto la chat è cambiata. Riprova.' }
  }
  fresco.transcript = turniDalRiassunto(riassunto)
  fresco.contestoCompatto = true
  delete fresco.contestoToken
  saveConversation(fresco)
  return { ok: true }
}

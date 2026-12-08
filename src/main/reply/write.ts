import { charCount, tokensFrom } from '../../shared/context'
import { pageChars, documentBudget, tooLong } from '../../shared/documentParts'
import { leggiAParti } from '../documenti'
import { isCloudModel, externalService } from '../../shared/modelLocation'
import { siteOf } from '../../shared/workSummary'
import { compactPages } from '../../shared/retention'
import { withAttachments } from '../../shared/attachments'
import { notebookNote, notebookOf } from '../../shared/notebooks'
import { LIMITS, type ChatStart, type OllamaMessage, type ToolTrace, type UiMessage } from '../../shared/types'
import { modelIsLoaded, ollamaStatus, streamChat, toolsFor } from '../ollama'
import { NUDGE, NUDGE_SENZA_WEB, oraAdesso, systemPrompt } from '../prompts'
import { allineaQuaderni, getConversation, getSettings, saveConversation } from '../store'
import { ToolError, runTool, type ToolPayload } from '../tools'
import { type Emit, finishReply, setWriting } from './running'
import { titleFrom, base64Foto, documentiRichiesta, versioniRichiesta, assistantMessage } from './request'
import { traceFrom, contoFatto } from './traces'
import { proponi } from './suggestions'
import { finishError, aborted } from './outcome'

/**
 * Writes one reply: adds the two messages, checks the server, streams the answer, runs the
 * tools the model asks for (up to `LIMITS.maxRounds` rounds) and saves the chat as it goes.
 * On Stop the abort listener closes the reply at once and this function just returns.
 *
 * @param emit - sends the events to the clients
 * @param request - the message to answer
 * @param controller - aborting it stops the reply
 */
export async function scrivi(emit: Emit, request: ChatStart, controller: AbortController): Promise<void> {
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
    ...withAttachments(documenti)
  }
  const draft: UiMessage = {
    id: request.assistantId,
    role: 'assistant',
    content: '',
    traces: [],
    versioni: versioniRichiesta(request.versioni)
  }
  conversation.messages.push(userMessage, draft)
  // Only the latest photo goes to the model: older ones are dropped from its context.
  for (const message of conversation.transcript) {
    if (message.images) delete message.images
  }
  const spazio = documentBudget(getSettings().numCtx, getSettings().provider === 'openai')
  const aParti = tooLong(documenti, spazio)
  const richiestaBreve = text || 'Dimmi cosa contiene.'
  // A long document never goes in whole: until it has been read, only its name is there.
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
  setWriting({ conversationId: conversation.id, messageId: draft.id, controller })

  /** Where the current round starts in the text on screen. */
  let inizioGiro = 0
  /** Where an unfinished search round starts in the model's context. */
  let giroAperto: number | null = null
  // Only the time the reasoning is arriving counts, not model loading or searches.
  let pensaDa = 0
  let pensato = 0
  /** Stops the reasoning timer and adds the elapsed time to the draft. */
  const chiudiPensiero = () => {
    if (!pensaDa) return
    pensato += Date.now() - pensaDa
    pensaDa = 0
    draft.ragionato = Math.max(1, Math.round(pensato / 1000))
  }
  // ! What is on screen stays in the model's context too, or «continue» has nothing to start from.
  // ! A half-done search round is removed: every tool call needs its result.
  /** Moves the partial answer of the current round into the model's context. */
  const tieniParziale = () => {
    chiudiPensiero()
    if (giroAperto !== null) conversation.transcript.length = giroAperto
    giroAperto = null
    const parziale = draft.content.slice(inizioGiro)
    if (parziale.trim()) conversation.transcript.push({ role: 'assistant', content: parziale })
    inizioGiro = draft.content.length
  }
  // Stop closes the reply in the same instant, before another message can arrive:
  // whatever finishes afterwards no longer touches the chat.
  /** Abort listener: keeps the partial answer, saves and reports the interruption. */
  const interrompi = () => {
    tieniParziale()
    compactPages(conversation.transcript)
    aborted(emit, conversation)
  }
  controller.signal.addEventListener('abort', interrompi, { once: true })
  /** Removes the abort listener: from here on, Stop no longer rewrites this reply. */
  const chiusa = () => controller.signal.removeEventListener('abort', interrompi)
  /** Closes the reply with an error. @param message - what the user reads */
  const fallita = (message: string) => {
    chiusa()
    finishError(emit, conversation, draft.id, message)
  }

  emit({ type: 'inizio', conversation: structuredClone(conversation), messageId: draft.id })

  compactPages(conversation.transcript)
  allineaQuaderni()
  const settings = getSettings()
  const status = await ollamaStatus(settings)
  if (controller.signal.aborted) return
  const openai = settings.provider === 'openai'
  // An Ollama Cloud model is not loaded here: no warning about waiting for this computer.
  const coldStart =
    status.gestisceMemoria !== false && !isCloudModel(request.model, status.remoti) && !modelIsLoaded(status, request.model)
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
  const quaderno = notebookOf(settings, conversation.quadernoId)
  const system = systemPrompt(
    request.mode,
    request.webSearch,
    quaderno ? quaderno.nota : notebookNote(settings, conversation.quadernoId),
    quaderno?.consegna,
    quaderno?.fonti,
    // Depends only on server and model, so the instructions do not change within one chat.
    externalService(settings, request.model, status.remoti) !== null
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
          /** Records a step on screen and its result in the model's context. */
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
                : `Leggo ${siteOf(String(args.url || 'la pagina'))}…`
          })
          let payload: ToolPayload
          try {
            if (!known) throw new ToolError(`Strumento sconosciuto: ${call.function.name}`, false)
            // The model can ask for a search even when we did not offer it.
            if (!web) throw new ToolError('La ricerca web è spenta.', false)
            const pagina = pageChars(settings.numCtx, settings.provider === 'openai')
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
        // Only once: without the search tools the model carries on with the calculator.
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
        const pieno = charCount(conversation.transcript)
        compactPages(conversation.transcript)
        // The shortened pages will no longer take up room at the next message.
        conversation.contestoToken = result.token
          ? Math.max(1, result.token - tokensFrom(pieno - charCount(conversation.transcript)))
          : undefined
        saveConversation(conversation)
        finishReply(controller)
        emit({ type: 'done', conversation })
        await proponi(emit, conversation, draft.id, perIlModello, result.content, controller.signal)
        return
      }

      // No text and no tool call left to run: nudge it a couple of times before giving up.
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
    finishReply(controller)
    emit({ type: 'done', conversation })
    await proponi(emit, conversation, draft.id, perIlModello, visible.content, controller.signal)
  } catch (error) {
    if (controller.signal.aborted) return
    tieniParziale()
    fallita(error instanceof Error ? error.message : String(error))
  }
}

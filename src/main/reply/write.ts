import { charCount, tokensFrom } from '../../shared/context'
import { pageChars, documentBudget, tooLong } from '../../shared/documentParts'
import { readInParts } from '../documentReader'
import { isCloudModel, externalService } from '../../shared/modelLocation'
import { siteOf } from '../../shared/workSummary'
import { compactPages } from '../../shared/retention'
import { photosOf, withAttachments, withPhotos } from '../../shared/attachments'
import { notebookNote, notebookOf } from '../../shared/notebooks'
import { PROPOSAL_TOOL, proposalFromArgs } from '../../shared/automationProposal'
import { LIMITS, type ChatStart, type OllamaMessage, type ToolTrace, type UiMessage } from '../../shared/types'
import { modelIsLoaded, ollamaStatus, streamChat, toolsFor } from '../ollama'
import { NO_SEARCH_NOTICE, NUDGE, NUDGE_NO_WEB, timeNow, systemPrompt } from '../prompts'
import { syncNotebooks, getConversation, getSettings, saveConversation } from '../store'
import { ToolError, runTool, type ToolPayload } from '../tools'
import { type Emit, finishReply, setWriting } from './running'
import { titleFrom, photoBase64, requestDocuments, requestVersions, assistantMessage } from './request'
import { traceFrom, runCalculation } from './traces'
import { suggest } from './suggestions'
import { finishError, aborted } from './outcome'
import { computerTexts } from '../language'
import { recordError } from '../errorLog'

/**
 * Writes one reply: adds the two messages, checks the server, streams the answer, runs the
 * tools the model asks for (up to `LIMITS.maxRounds` rounds) and saves the chat as it goes.
 * On Stop the abort listener closes the reply at once and this function just returns.
 *
 * @param emit - sends the events to the clients
 * @param request - the message to answer
 * @param controller - aborting it stops the reply
 */
export async function writeReply(emit: Emit, request: ChatStart, controller: AbortController): Promise<void> {
  const conversation = getConversation(request.conversationId)
  if (!conversation) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: computerTexts().errors.conversationNotFound
    })
    return
  }

  const text = request.text.trim()
  // Each photo must be a valid data URL; an invalid one is dropped, not the whole message.
  const sentPhotos = photosOf(request).filter((url) => photoBase64(url))
  const photos = sentPhotos.map((url) => photoBase64(url) as string)
  const photo = photos[0] ?? null
  const documents = requestDocuments(request)
  const body = [text, ...documents.map((doc) => `Documento «${doc.nome}»:\n${doc.testo}`)].filter(Boolean).join('\n\n')
  const forModel = body || (photo ? computerTexts().computer.onYourBehalf.photo : '')
  if (!forModel) {
    emit({
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: computerTexts().errors.emptyMessage
    })
    return
  }

  conversation.mode = request.mode
  conversation.model = request.model
  conversation.webSearch = request.webSearch
  if (conversation.title === 'Nuova chat')
    conversation.title = titleFrom(text || documents[0]?.nome || computerTexts().computer.photoTitle)

  const userMessage: UiMessage = {
    id: request.userId,
    role: 'user',
    content: text,
    ...withPhotos(sentPhotos),
    ...withAttachments(documents)
  }
  const draft: UiMessage = {
    id: request.assistantId,
    role: 'assistant',
    content: '',
    traces: [],
    modello: request.model,
    versioni: requestVersions(request.versioni)
  }
  conversation.messages.push(userMessage, draft)
  // Only the latest photos go to the model: older ones are dropped from its context.
  for (const message of conversation.transcript) {
    if (message.images) delete message.images
  }
  const budget = documentBudget(getSettings().numCtx, getSettings().provider === 'openai')
  const inParts = tooLong(documents, budget)
  const shortRequest = text || computerTexts().computer.onYourBehalf.document
  // A long document never goes in whole: until it has been read, only its name is there.
  const turn: OllamaMessage = {
    role: 'user',
    content: inParts
      ? [shortRequest, ...documents.map((doc) => `Documento «${doc.nome}»: non ancora letto.`)].join('\n\n')
      : forModel,
    ora: timeNow()
  }
  if (photos.length) turn.images = photos
  conversation.transcript.push(turn)
  saveConversation(conversation)
  setWriting({ conversationId: conversation.id, messageId: draft.id, controller })

  /** Where the current round starts in the text on screen. */
  let roundStart = 0
  /** Where an unfinished search round starts in the model's context. */
  let openRound: number | null = null
  // Only the time the reasoning is arriving counts, not model loading or searches.
  let thinkingSince = 0
  let thoughtMs = 0
  /** Stops the reasoning timer and adds the elapsed time to the draft. */
  const endThinking = () => {
    if (!thinkingSince) return
    thoughtMs += Date.now() - thinkingSince
    thinkingSince = 0
    draft.ragionato = Math.max(1, Math.round(thoughtMs / 1000))
  }
  // ! What is on screen stays in the model's context too, or «continue» has nothing to start from.
  // ! A half-done search round is removed: every tool call needs its result.
  /** Moves the partial answer of the current round into the model's context. */
  const keepPartial = () => {
    endThinking()
    if (openRound !== null) conversation.transcript.length = openRound
    openRound = null
    const partial = draft.content.slice(roundStart)
    if (partial.trim()) conversation.transcript.push({ role: 'assistant', content: partial })
    roundStart = draft.content.length
  }
  // Stop closes the reply in the same instant, before another message can arrive:
  // whatever finishes afterwards no longer touches the chat.
  /** Abort listener: keeps the partial answer, saves and reports the interruption. */
  const interrupt = () => {
    keepPartial()
    compactPages(conversation.transcript)
    aborted(emit, conversation)
  }
  controller.signal.addEventListener('abort', interrupt, { once: true })
  /** Removes the abort listener: from here on, Stop no longer rewrites this reply. */
  const detach = () => controller.signal.removeEventListener('abort', interrupt)
  /** Closes the reply with an error. @param message - what the user reads */
  const fail = (message: string) => {
    detach()
    recordError('modello', message)
    finishError(emit, conversation, draft.id, message)
  }

  emit({ type: 'inizio', conversation: structuredClone(conversation), messageId: draft.id })

  compactPages(conversation.transcript)
  syncNotebooks()
  const settings = getSettings()
  const status = await ollamaStatus(settings)
  if (controller.signal.aborted) return
  const openai = settings.provider === 'openai'
  // An Ollama Cloud model is not loaded here: no warning about waiting for this computer.
  const coldStart =
    status.gestisceMemoria !== false &&
    !isCloudModel(request.model, status.remoti) &&
    !modelIsLoaded(status, request.model)
  if (!status.online) {
    fail(status.error || (openai ? computerTexts().errors.serverSilent : computerTexts().errors.ollamaOff))
    return
  }
  if (request.model && status.models.length > 0 && !status.models.includes(request.model)) {
    fail(
      openai
        ? computerTexts().errors.modelNotOnServer(request.model)
        : computerTexts().errors.modelNotInstalled(request.model)
    )
    return
  }
  if (coldStart) {
    emit({
      type: 'activity',
      conversationId: conversation.id,
      text: computerTexts().activity.loading(request.model)
    })
  } else {
    emit({ type: 'activity', conversationId: conversation.id, text: 'Scrivo…' })
  }

  let web = request.webSearch
  // A chat written by an automation must not create more of them.
  const canPropose = request.mode === 'chat' && !conversation.automatic
  let pythonBroken = false
  let emptyReplies = 0
  const notebook = notebookOf(settings, conversation.quadernoId)
  const system = systemPrompt(
    request.mode,
    request.webSearch,
    notebook ? notebook.nota : notebookNote(settings, conversation.quadernoId),
    notebook?.consegna,
    notebook?.fonti,
    // Depends only on server and model, so the instructions do not change within one chat.
    externalService(settings, request.model, status.remoti) !== null,
    canPropose
  )

  try {
    if (inParts) {
      const notes = await readInParts(
        settings,
        request.model,
        shortRequest,
        documents,
        budget,
        controller.signal,
        (text) => emit({ type: 'activity', conversationId: conversation.id, text: text })
      )
      if (controller.signal.aborted) return
      turn.content = notes
      saveConversation(conversation)
    }
    for (let round = 1; round <= LIMITS.maxRounds; round += 1) {
      if (controller.signal.aborted) return
      roundStart = draft.content.length
      if (!(coldStart && round === 1)) {
        emit({
          type: 'activity',
          conversationId: conversation.id,
          text: web && round > 1 ? computerTexts().activity.round(round, LIMITS.maxRounds) : 'Scrivo…'
        })
      }

      const result = await streamChat(
        settings,
        request.model,
        system,
        conversation.transcript,
        toolsFor(settings.maxResults, web, canPropose),
        {
          signal: controller.signal,
          onContent: (delta) => {
            if (controller.signal.aborted) return
            endThinking()
            if (!draft.content) {
              emit({ type: 'activity', conversationId: conversation.id, text: 'Scrivo…' })
            }
            const from = draft.content.length
            draft.content += delta
            emit({ type: 'token', conversationId: conversation.id, messageId: draft.id, delta, da: from })
          },
          onThinking: (delta) => {
            if (controller.signal.aborted) return
            thinkingSince ||= Date.now()
            const from = draft.thinking?.length ?? 0
            draft.thinking = `${draft.thinking || ''}${delta}`
            emit({ type: 'thinking', conversationId: conversation.id, messageId: draft.id, delta, da: from })
          }
        }
      )
      if (controller.signal.aborted) return
      endThinking()

      if (result.toolCalls.length && round < LIMITS.maxRounds) {
        openRound = conversation.transcript.length
        conversation.transcript.push({
          role: 'assistant',
          content: result.content,
          thinking: result.thinking || undefined,
          tool_calls: result.toolCalls
        })
        for (const call of result.toolCalls) {
          const args = call.function.arguments || {}
          /** Records a step on screen and its result in the model's context. */
          const addTrace = (trace: ToolTrace, answer: string) => {
            const index = draft.traces?.length ?? 0
            draft.traces = [...(draft.traces || []), trace]
            emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: index })
            conversation.transcript.push({ role: 'tool', tool_name: trace.name, content: answer })
          }
          if (call.function.name === 'calcola') {
            emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.maths })
            const { trace, risposta: answer } = runCalculation(args)
            addTrace(trace, answer)
            continue
          }
          if (call.function.name === PROPOSAL_TOOL && canPropose) {
            // Only a card under the answer: the user decides, nothing is created here.
            const parsed = proposalFromArgs(args)
            if ('proposta' in parsed) draft.automazione = { proposta: parsed.proposta, stato: 'proposta' }
            const answer =
              'proposta' in parsed
                ? 'Proposta mostrata all’utente: aspetta la sua conferma. Non è ancora attiva.'
                : `Non riuscito: ${parsed.errore}`
            conversation.transcript.push({ role: 'tool', tool_name: PROPOSAL_TOOL, content: answer })
            continue
          }
          const known = call.function.name === 'fetch_page' || call.function.name === 'web_search'
          const name = call.function.name === 'fetch_page' ? 'fetch_page' : 'web_search'
          emit({
            type: 'activity',
            conversationId: conversation.id,
            text: !known
              ? computerTexts().activity.unknownTool
              : name === 'web_search'
                ? computerTexts().activity.searching(String(args.query || ''))
                : computerTexts().activity.reading(siteOf(String(args.url || computerTexts().activity.thePage)))
          })
          let payload: ToolPayload
          try {
            if (!known) throw new ToolError(computerTexts().errors.unknownTool(call.function.name), false)
            // The model can ask for a search even when we did not offer it.
            if (!web) throw new ToolError(computerTexts().errors.searchOff, false)
            const pageLimit = pageChars(settings.numCtx, settings.provider === 'openai')
            payload = await runTool(settings.pythonPath, name, args, settings.maxResults, controller.signal, pageLimit)
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            payload = { error: message }
            if (name === 'web_search' || name === 'fetch_page') recordError('ricerca', message)
            if (error instanceof ToolError && error.missingPython) pythonBroken = true
          }
          if (controller.signal.aborted) return
          addTrace(traceFrom(name, args, payload), JSON.stringify(payload))
        }
        openRound = null
        roundStart = draft.content.length
        saveConversation(conversation)
        // Only once: without the search tools the model carries on with the calculator.
        if (pythonBroken && web) {
          web = false
          conversation.transcript.push({
            role: 'user',
            hidden: true,
            content: NO_SEARCH_NOTICE
          })
        }
        continue
      }

      if (result.content.trim()) {
        detach()
        conversation.transcript.push({
          role: 'assistant',
          content: result.content,
          thinking: result.thinking || undefined
        })
        const fullChars = charCount(conversation.transcript)
        compactPages(conversation.transcript)
        // The shortened pages will no longer take up room at the next message.
        conversation.contestoToken = result.token
          ? Math.max(1, result.token - tokensFrom(fullChars - charCount(conversation.transcript)))
          : undefined
        saveConversation(conversation)
        finishReply(controller)
        emit({ type: 'done', conversation })
        await suggest(emit, conversation, draft.id, forModel, result.content, controller.signal)
        return
      }

      // No text and no tool call left to run: nudge it a couple of times before giving up.
      emptyReplies += 1
      if (emptyReplies > 2 || round === LIMITS.maxRounds) break
      conversation.transcript.push({ role: 'user', hidden: true, content: web ? NUDGE : NUDGE_NO_WEB })
      emit({
        type: 'activity',
        conversationId: conversation.id,
        text: computerTexts().activity.askingAgain
      })
    }

    const visible = assistantMessage(conversation, draft.id)
    if (!visible.content.trim()) {
      fail(computerTexts().errors.noReply)
      return
    }
    detach()
    saveConversation(conversation)
    finishReply(controller)
    emit({ type: 'done', conversation })
    await suggest(emit, conversation, draft.id, forModel, visible.content, controller.signal)
  } catch (error) {
    if (controller.signal.aborted) return
    keepPartial()
    fail(error instanceof Error ? error.message : String(error))
  }
}

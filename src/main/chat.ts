import type { BrowserWindow } from 'electron'
import { LIMITS, type ChatEvent, type ChatStart, type Conversation, type OllamaMessage, type ToolTrace, type UiMessage } from '../shared/types'
import { modelIsLoaded, ollamaStatus, streamChat } from './ollama'
import { NUDGE, systemPrompt } from './prompts'
import { getConversation, getSettings, saveConversation } from './store'
import { ToolError, runTool, type ToolPayload } from './tools'

let current: AbortController | null = null

function send(win: BrowserWindow, event: ChatEvent): void {
  if (win.isDestroyed()) return
  win.webContents.send('chat:event', event)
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
      return `${index + 1}. ${title}\n${result.url || ''}\n${result.snippet || ''}`.trim()
    })
    if (payload.nota) lines.push(payload.nota)
    if (!lines.length) lines.push('Nessun risultato.')
    return {
      id: crypto.randomUUID(),
      name,
      label: `Ho cercato: ${query || 'query vuota'}`,
      detail: lines.join('\n\n')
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
    detail: [url, preview].filter(Boolean).join('\n\n')
  }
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
}

export async function startChat(win: BrowserWindow, request: ChatStart): Promise<void> {
  current?.abort()
  const controller = new AbortController()
  current = controller

  const conversation = getConversation(request.conversationId)
  if (!conversation) {
    send(win, {
      type: 'error',
      conversationId: request.conversationId,
      messageId: request.assistantId,
      message: 'Conversazione non trovata.'
    })
    return
  }

  const text = request.text.trim()
  if (!text) return

  conversation.mode = request.mode
  conversation.model = request.model
  conversation.webSearch = request.webSearch
  if (conversation.title === 'Nuova chat') conversation.title = titleFrom(text)

  const userMessage: UiMessage = { id: request.userId, role: 'user', content: text }
  const draft: UiMessage = { id: request.assistantId, role: 'assistant', content: '', traces: [] }
  conversation.messages.push(userMessage, draft)
  conversation.transcript.push({ role: 'user', content: text })
  saveConversation(conversation)

  const settings = getSettings()
  const status = await ollamaStatus(settings.ollamaUrl)
  const coldStart = !modelIsLoaded(status, request.model)
  if (!status.online) {
    finishError(win, conversation, draft.id, status.error || 'Ollama non è attivo.')
    return
  }
  if (request.model && !status.models.includes(request.model)) {
    finishError(
      win,
      conversation,
      draft.id,
      `Il modello «${request.model}» non risulta installato. Scaricalo con: ollama pull ${request.model}`
    )
    return
  }
  if (coldStart) {
    send(win, {
      type: 'activity',
      conversationId: conversation.id,
      text: `Il modello «${request.model}» non è in memoria. Lo carico adesso: su questo Mac può volerci un minuto.`
    })
  } else {
    send(win, { type: 'activity', conversationId: conversation.id, text: 'Scrivo…' })
  }

  let toolsEnabled = request.webSearch
  let pythonBroken = false
  let emptyReplies = 0
  const system = systemPrompt(request.mode, request.webSearch)

  try {
    for (let round = 1; round <= LIMITS.maxRounds; round += 1) {
      if (controller.signal.aborted) {
        aborted(win, conversation)
        return
      }
      if (!(coldStart && round === 1)) {
        send(win, {
          type: 'activity',
          conversationId: conversation.id,
          text: toolsEnabled && round > 1 ? `Passaggio ${round} di ${LIMITS.maxRounds}…` : 'Scrivo…'
        })
      }

      const result = await streamChat(
        settings,
        request.model,
        system,
        conversation.transcript,
        toolsEnabled,
        {
          signal: controller.signal,
          onContent: (delta) => {
            if (!draft.content) {
              send(win, { type: 'activity', conversationId: conversation.id, text: 'Scrivo…' })
            }
            draft.content += delta
            send(win, { type: 'token', conversationId: conversation.id, messageId: draft.id, delta })
          },
          onThinking: (delta) => {
            draft.thinking = `${draft.thinking || ''}${delta}`
            send(win, { type: 'thinking', conversationId: conversation.id, messageId: draft.id, delta })
          }
        }
      )

      if (result.toolCalls.length && toolsEnabled && round < LIMITS.maxRounds) {
        conversation.transcript.push({
          role: 'assistant',
          content: result.content,
          thinking: result.thinking || undefined,
          tool_calls: result.toolCalls
        })
        for (const call of result.toolCalls) {
          const known = call.function.name === 'fetch_page' || call.function.name === 'web_search'
          const name = call.function.name === 'fetch_page' ? 'fetch_page' : 'web_search'
          const args = call.function.arguments || {}
          send(win, {
            type: 'activity',
            conversationId: conversation.id,
            text: !known
              ? 'Strumento sconosciuto…'
              : name === 'web_search'
                ? `Cerco: ${String(args.query || '')}`
                : 'Leggo la pagina…'
          })
          let payload: ToolPayload
          try {
            if (!known) throw new ToolError(`Strumento sconosciuto: ${call.function.name}`, false)
            payload = await runTool(settings.pythonPath, name, args, settings.maxResults)
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error)
            payload = { error: message }
            if (error instanceof ToolError && error.missingPython) pythonBroken = true
          }
          const trace = traceFrom(name, args, payload)
          draft.traces = [...(draft.traces || []), trace]
          send(win, { type: 'trace', conversationId: conversation.id, messageId: draft.id, trace })
          conversation.transcript.push({
            role: 'tool',
            tool_name: name,
            content: JSON.stringify(payload)
          })
          if (pythonBroken) break
        }
        saveConversation(conversation)
        if (pythonBroken) {
          toolsEnabled = false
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
        conversation.transcript.push({
          role: 'assistant',
          content: result.content,
          thinking: result.thinking || undefined
        })
        saveConversation(conversation)
        send(win, { type: 'done', conversation })
        return
      }

      emptyReplies += 1
      if (emptyReplies > 2 || round === LIMITS.maxRounds) break
      conversation.transcript.push({ role: 'user', hidden: true, content: NUDGE })
      send(win, {
        type: 'activity',
        conversationId: conversation.id,
        text: 'Il modello non ha ancora scritto: gli chiedo la risposta finale…'
      })
    }

    const visible = assistantMessage(conversation, draft.id)
    if (!visible.content.trim()) {
      finishError(
        win,
        conversation,
        draft.id,
        'Il modello ha chiuso senza scrivere la risposta. Riprova, oppure nelle impostazioni disattiva «think» se è acceso.'
      )
      return
    }
    saveConversation(conversation)
    send(win, { type: 'done', conversation })
  } catch (error) {
    if (controller.signal.aborted) {
      aborted(win, conversation)
      return
    }
    const message = error instanceof Error ? error.message : String(error)
    finishError(win, conversation, draft.id, message)
  } finally {
    if (current === controller) current = null
  }
}

function finishError(win: BrowserWindow, conversation: Conversation, messageId: string, message: string): void {
  const visible = assistantMessage(conversation, messageId)
  visible.error = message
  saveConversation(conversation)
  send(win, {
    type: 'error',
    conversationId: conversation.id,
    messageId,
    message,
    conversation
  })
}

function aborted(win: BrowserWindow, conversation: Conversation): void {
  saveConversation(conversation)
  send(win, { type: 'aborted', conversation })
}

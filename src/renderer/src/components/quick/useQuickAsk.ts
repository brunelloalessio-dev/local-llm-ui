import { useEffect, useRef, useState } from 'react'
import { linguaDa, type Lingua } from '../../../../shared/lingue/index'
import { quickMessage, type QuickKind } from '../../../../shared/quickPage'
import { baseNotebook } from '../../../../shared/notebooks'
import { newId } from '../../newId'

/** What the small window shows of the question being answered. */
type Phase = 'idle' | 'waiting' | 'writing' | 'done' | 'error'

/**
 * The state of the small window: the text being typed, the answer coming in and what to do with it.
 * ! It sends one message in a new chat of the base project; the answer also lands in that chat.
 *
 * @returns the text and its setter, the answer, the phase, an error text and the actions
 */
export function useQuickAsk() {
  const [text, setText] = useState('')
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const [language, setLanguage] = useState<Lingua>(() => linguaDa('auto', navigator.language))
  const chatId = useRef('')
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const typing = text.length > 0
  const [resets, setResets] = useState(0)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    field.current?.focus()
    /** The language may have changed in the settings while the window was put away. */
    const readLanguage = () =>
      void window.lume.getState().then((state) => setLanguage(linguaDa(state.settings.lingua, navigator.language)))
    readLanguage()
    /** What was copied before the window came up. */
    const readCopied = () => void window.lume.quick.copied().then(setCopied)
    readCopied()
    // Whenever the window is brought forward, the cursor goes to the line.
    const focusLine = () => field.current?.focus()
    window.addEventListener('focus', focusLine)
    const offCommand = window.lume.onCommand((command) => {
      if (command !== 'quick-reset') return
      readLanguage()
      readCopied()
      setResets((count) => count + 1)
      chatId.current = ''
      setText('')
      setAnswer('')
      setError('')
      setPhase('idle')
      field.current?.focus()
    })
    const offEvent = window.lume.onChatEvent((event) => {
      if (!chatId.current) return
      if (event.type === 'token' && event.conversationId === chatId.current) {
        setAnswer((current) => current + event.delta)
        setPhase('writing')
      } else if (event.type === 'done' && event.conversation.id === chatId.current) setPhase('done')
      else if (event.type === 'error' && event.conversationId === chatId.current) {
        setError(event.message)
        setPhase('error')
      }
    })
    return () => {
      window.removeEventListener('focus', focusLine)
      offCommand()
      offEvent()
    }
  }, [])

  // The window is as tall as its content, up to a limit the computer sets.
  useEffect(() => {
    // Its own box plus the margin around it: the page itself is never shorter than the window. 24 is the margin for the shadow.
    if (box.current) window.lume.quick.size(box.current.offsetHeight + 24)
  }, [answer, phase, error, resets, typing, copied])

  /**
   * Sends the first message of a new chat.
   *
   * @param question what to send: by default what was typed
   */
  async function send(question = text.trim()) {
    if (!question || phase === 'waiting' || phase === 'writing') return
    setAnswer('')
    setError('')
    setPhase('waiting')
    const id = await startInNewChat(question)
    if (!id) {
      setPhase('error')
      return
    }
    chatId.current = id
  }

  return {
    language,
    text,
    setText,
    answer,
    phase,
    error,
    // Offered only before anything is typed or asked.
    copied: !text && phase === 'idle' ? copied : '',
    field,
    box,
    send: () => send(),
    /** Sends the copied text with a button's instruction. */
    sendCopied: (kind: QuickKind) => send(quickMessage(kind, copied)),
    openChat: () => chatId.current && window.lume.quick.open(chatId.current),
    close: () => window.lume.quick.close(),
    stop: () => window.lume.stopChat()
  }
}

/**
 * Makes a new chat in the base project and sends the question there, without external tools.
 *
 * @param question - what was typed
 * @returns the id of the chat, or null if it could not be made
 */
async function startInNewChat(question: string): Promise<string | null> {
  const before = await window.lume.getState()
  const created = await window.lume.createConversation(baseNotebook(before.settings.quaderni).id)
  const chat = created.conversations.find((item) => item.id === created.activeId)
  if (!chat) return null
  window.lume.quick.start({
    conversationId: chat.id,
    userId: newId(),
    assistantId: newId(),
    text: question,
    mode: chat.mode ?? 'chat',
    model: chat.model || created.settings.defaultModel,
    webSearch: Boolean(chat.webSearch)
  })
  return chat.id
}

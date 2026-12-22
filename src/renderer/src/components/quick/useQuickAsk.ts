import { useEffect, useRef, useState } from 'react'
import { linguaDa, TESTI, type Lingua } from '../../../../shared/lingue/index'
import { quickMessage, type QuickKind } from '../../../../shared/quickPage'
import { baseNotebook } from '../../../../shared/notebooks'
import { newId } from '../../newId'
import { useLatest } from '../../app/useLatest'
import { useQuickAnswer } from './useQuickAnswer'
import { useQuickGuide } from './useQuickGuide'

/**
 * The state of the small window: the text being typed, the answer coming in and what to do with it.
 * ! It sends one message in a new chat of the base project; the answer also lands in that chat.
 *
 * @returns the text and its setter, the answer, the phase, an error text and the actions
 */
export function useQuickAsk() {
  const [text, setText] = useState('')
  const [language, setLanguage] = useState<Lingua>(() => linguaDa('auto', navigator.language))
  const [resets, setResets] = useState(0)
  const [copied, setCopied] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const reply = useQuickAnswer()
  const { answer, phase, error, chatRef } = reply
  const guide = useQuickGuide(language, () => chatRef.current)
  const latest = useLatest({ guide, empty: reply.empty })
  const typing = text.length > 0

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
    // On the window: after a button that goes away the focus is on nothing, and Escape must still close.
    const onEscape = (event: KeyboardEvent) => event.key === 'Escape' && window.lume.quick.close()
    window.addEventListener('keydown', onEscape)
    const offCommand = window.lume.onCommand((command) => {
      if (command !== 'quick-reset') return
      setResets((count) => count + 1)
      field.current?.focus()
      // Half way through a guide it comes back as it was left: the step was made in the other window.
      if (latest.current.guide.underWay()) return
      latest.current.guide.drop()
      latest.current.empty()
      readLanguage()
      readCopied()
      setText('')
    })
    return () => {
      window.removeEventListener('focus', focusLine)
      window.removeEventListener('keydown', onEscape)
      offCommand()
    }
  }, [latest])

  // The window is as tall as its content, up to a limit the computer sets.
  useEffect(() => {
    // Its own box plus the margin around it: the page itself is never shorter than the window. 24 is the margin for the shadow.
    if (box.current) window.lume.quick.size(box.current.offsetHeight + 24)
  }, [answer, phase, error, resets, typing, copied, guide.shot, guide.problem])

  /**
   * Sends the first message of a new chat; during a guide, the next one of its chat.
   *
   * @param question what to send: by default what was typed
   * @param photo a new picture of the window, for the next step
   */
  async function send(question = text.trim(), photo?: string) {
    if (!question || reply.busy) return
    const { shot } = guide
    const images = photo ? [photo] : shot?.state === 'ready' ? [shot.photo] : []
    reply.start()
    const id = await startChat(question, { images, chatId: shot?.state === 'sent' ? chatRef.current : '' })
    if (!id) return reply.fail()
    chatRef.current = id
    if (!images.length) return
    guide.sent()
    setText('')
  }

  return {
    language,
    text,
    setText,
    answer,
    phase,
    error,
    // Offered only before anything is typed or asked.
    copied: !text && phase === 'idle' && !guide.shot ? copied : '',
    field,
    box,
    send: () => send(),
    guide,
    /** Photographs the window of the guide again and asks for the next step. */
    nextStep: async () => {
      const photo = await guide.again()
      if (photo) await send(TESTI[language].chat.guide.next, photo)
    },
    /** Photographs the window in front, and begins the question. */
    photograph: async () => {
      await guide.pick(0)
      setText((now) => now || TESTI[language].casella.windowPhoto.ask)
      field.current?.focus()
    },
    /** Sends the copied text with a button's instruction. */
    sendCopied: (kind: QuickKind) => send(quickMessage(kind, copied)),
    openChat: () => chatRef.current && window.lume.quick.open(chatRef.current),
    stop: () => window.lume.stopChat()
  }
}

/**
 * Sends a question without external tools: in a new chat of the base project, or in the one of the guide.
 *
 * @param question - what was typed
 * @param options.images - the picture of a window, when there is one
 * @param options.chatId - the chat to go on in; empty for a new one
 * @returns the id of the chat, or null if it could not be made
 */
async function startChat(question: string, options: { images: string[]; chatId: string }): Promise<string | null> {
  const { images, chatId } = options
  const before = await window.lume.getState()
  // The chat of the guide may have been deleted meanwhile: then it goes on in a new one.
  const known = before.conversations.find((item) => item.id === chatId)
  const state = known ? before : await window.lume.createConversation(baseNotebook(before.settings.quaderni).id)
  const chat = known ?? state.conversations.find((item) => item.id === state.activeId)
  if (!chat) return null
  window.lume.quick.start({
    conversationId: chat.id,
    userId: newId(),
    assistantId: newId(),
    text: question,
    ...(images.length ? { image: images[0], images } : {}),
    mode: chat.mode ?? 'chat',
    model: chat.model || state.settings.defaultModel,
    webSearch: Boolean(chat.webSearch)
  })
  return chat.id
}

// A text open beside the chat: its name, whether it is saved, and the changes the model proposes.
import { useEffect, useReducer, useState } from 'react'
import type { KeptThing } from '../../../../shared/kept'
import { changesIn, markChanges, rebase } from '../../../../shared/writingDiff'
import { useWideScreen } from '../../app/useWideScreen'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { useSaveOnLeaving } from './useSaveOnLeaving'
import { useWritingEditor } from './useWritingEditor'
import { decideIn, showBlocks } from './writingChange'
import { blocksFrom, wordsIn, writingSaver } from './writingSaver'
import { useOpenWriting } from './writingStore'

/**
 * Everything the sheet shows and does.
 *
 * @param thing the text as it was opened
 * @returns the editor, its name, whether it is saved, what went wrong, how many changes wait, and what decides them
 */
export function useWriting(thing: KeptThing) {
  const { writing: labels, kept } = useLanguage().testi
  const { conversation, streamingMessageId } = useOpenChat()
  const asked = useOpenWriting()?.asked
  const wide = useWideScreen()
  const [name, setName] = useState(thing.name)
  const [saved, setSaved] = useState(true)
  const [notice, setNotice] = useState('')
  const [waiting, setWaiting] = useState(() => changesIn(blocksFrom(thing.writing!)))
  const [blank, setBlank] = useState(!thing.writing!.text && !waiting)
  const [saver] = useState(() =>
    writingSaver(thing, { saved: setSaved, notice: setNotice, name: setName }, { ...labels, notSaved: kept.notSaved })
  )
  const editor = useWritingEditor(thing, (now) => {
    const words = wordsIn(now)
    setWaiting(words.waiting)
    setBlank(!words.now && !words.waiting)
    saver.change(words)
  })

  // On a narrow window the text is read and decided, not written.
  useEffect(() => editor.setEditable(wide, false), [editor, wide])

  useSaveOnLeaving(saver)

  // An answer that proposed something, its card pressed, or the window back in front: what is new is taken from the
  // computer, where a phone may have decided or written meanwhile.
  const answered = conversation?.messages.findLast((message) => message.role === 'assistant' && message.writing)?.id
  const [looked, look] = useReducer((times: number) => times + 1, 0)
  useEffect(() => {
    const back = () => document.visibilityState === 'visible' && look()
    window.addEventListener('focus', back)
    document.addEventListener('visibilitychange', back)
    return () => {
      window.removeEventListener('focus', back)
      document.removeEventListener('visibilitychange', back)
    }
  }, [])
  useEffect(() => {
    if (streamingMessageId) return
    let gone = false
    void window.lume
      .apriTenuta(saver.session.id)
      .then((found) => {
        const kept = found?.writing
        if (gone || !kept) return
        if (saver.behind(kept)) {
          Object.assign(saver.session, { rev: kept.rev, known: kept.proposal?.id ?? saver.session.known })
          setName(found.name)
          showBlocks(editor, blocksFrom(kept))
        } else if (kept.proposal && kept.proposal.id !== saver.session.known) {
          saver.session.known = kept.proposal.id
          const { now } = wordsIn(editor)
          showBlocks(editor, markChanges(now, rebase(kept.proposal.base, kept.proposal.revised, now)))
        }
      })
      .catch(() => undefined)
    return () => {
      gone = true
    }
  }, [answered, asked, looked, streamingMessageId, editor, saver])

  return {
    editor,
    name,
    saved,
    notice,
    waiting,
    blank,
    wide,
    decideAll: (accept: boolean) => decideIn(editor, null, accept),
    rename: (value: string) => {
      if (!value.trim() || value === name) return
      setName(value.trim())
      void window.lume.rinominaTenuta(saver.session.id, value).catch(() => setNotice(kept.failed))
    },
    /** Saves a file with the text as it is: what nobody has decided stays out. */
    save: async (as: 'docx' | 'pdf') => {
      const { now } = wordsIn(editor)
      const result = await (as === 'docx' ? window.lume.exportDocx : window.lume.exportPdf)(name, now, 'writing')
      setNotice(result.ok ? labels.exported : result.canceled ? '' : labels.exportFailed)
    }
  }
}

export type Writing = ReturnType<typeof useWriting>

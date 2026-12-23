// How a text is saved while it is written, and how what is on disk becomes what is on screen.
import type { Editor } from '@tiptap/react'
import type { KeptThing } from '../../../../shared/kept'
import { changesIn, markChanges, rebase, textNow, textThen } from '../../../../shared/writingDiff'
import { newId } from '../../newId'
import { keptSaver } from '../sheet/keptSaver'
import { blocksOf } from './writingDoc'
import { writingMoved } from './writingStore'

/** What is saved: the text as it is, and as it would be with every change. */
type Words = { now: string; after: string }

/** @param editor the editor @returns both texts and how many changes wait */
export function wordsIn(editor: Editor): Words & { waiting: number } {
  const blocks = blocksOf(editor.getJSON())
  return { now: textNow(blocks), after: textThen(blocks), waiting: changesIn(blocks) }
}

/** The text with the proposal left on it, as blocks. @param thing the text as kept */
export function blocksFrom({ text, proposal }: NonNullable<KeptThing['writing']>) {
  return markChanges(text, proposal ? rebase(proposal.base, proposal.revised, text) : text)
}

/**
 * Saves a text while it is written.
 *
 * @param thing the text as it was opened
 * @param say told when it is being saved, when it is not, and when the name changes
 * @returns `change` takes the newest words, `flush` saves them now, `seen` notes the proposal on screen
 */
export function writingSaver(
  thing: KeptThing,
  say: { saved: (saved: boolean) => void; notice: (text: string) => void; name: (name: string) => void },
  words: { notSaved: string; elsewhere: string; copyOf: (name: string) => string }
) {
  const writing = thing.writing!
  /** ! A name for every opening: the computer tells by it whether somebody else wrote meanwhile. */
  const session = { id: thing.id, rev: writing.rev, by: newId(), known: writing.proposal?.id ?? newId() }
  const send = async ({ now, after }: Words): Promise<{ ok: boolean }> => {
    const { id, rev, by, known } = session
    const result = await window.lume.salvaTesto({
      id,
      text: now,
      rev,
      by,
      known,
      ...(after !== now && { revised: after })
    })
    if (result.elsewhere) {
      // Both texts stay: this one goes on under another name.
      const name = words.copyOf(thing.name)
      const copy = await window.lume.tieni({ kind: 'text', name, writing: { text: now, named: true } })
      if (!copy.id) throw new Error('copy')
      Object.assign(session, { id: copy.id, rev: 0 })
      writingMoved(copy.id)
      say.name(name)
      say.notice(words.elsewhere)
      return send({ now, after })
    }
    if (result.ok) {
      session.rev = result.rev ?? rev
      if (result.name) say.name(result.name)
      say.saved(true)
    } else say.notice(result.errore ?? words.notSaved)
    return { ok: result.ok }
  }
  let last: Words = { now: writing.text, after: textThen(blocksFrom(writing)) }
  const saver = keptSaver(last, send, {
    pause: 400,
    onProblem: (problem) => say.notice(problem ? words.notSaved : '')
  })
  return {
    session,
    change: ({ now, after }: Words) => {
      if (now === last.now && after === last.after) return
      last = { now, after }
      say.saved(false)
      saver.change(last)
    },
    flush: saver.flush,
    /**
     * Whether what the computer has now takes the place of what is on screen: somebody else changed it, and here
     * nothing waits to be saved.
     */
    behind: (found: NonNullable<KeptThing['writing']>) => saver.idle() && found.rev > session.rev
  }
}

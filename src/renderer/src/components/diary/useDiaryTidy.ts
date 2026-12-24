import { useState } from 'react'
import { lastRemoteModels } from '../../app/knownRemoteModels'
import { useSheetData } from '../../app/sheetState'
import type { DiaryTidyAnswer } from '../../../../shared/diary'
import { canTidy } from '../../../../shared/dictationTidy'
import { externalService } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import type { DiaryDraft } from './diaryStore'

/**
 * «Metti in ordine»: asks the model of this computer for the told words with punctuation and without hesitations.
 *
 * @param draft what is still to keep
 * @returns whether it can be offered, whether it is working, the tidied text to compare (empty when there is none), what
 * went wrong, `ask`, and `leave`, which forgets the answer
 */
export function useDiaryTidy(draft: DiaryDraft | null) {
  const { diary: words, dettatura } = useLanguage().testi
  const { settings, busy } = useSheetData()
  const [working, setWorking] = useState(false)
  const [came, setCame] = useState<{ asked: string; answer: DiaryTidyAnswer } | null>(null)
  const online = externalService(settings, settings.defaultModel, lastRemoteModels()) !== null
  // An answer about words that were corrected meanwhile is about another text.
  const answer = came && came.asked === draft?.text ? came.answer : null
  const problems = { online: words.tidyOnline, busy: words.tidyBusy, failed: dettatura.tidyFailed }

  /** Asks, and keeps the answer next to the words it is about. */
  async function ask() {
    if (!draft || working) return
    setWorking(true)
    setCame(null)
    const asked = draft.text
    const got = await window.lume.diary?.tidy(asked).catch(() => null)
    setCame({ asked, answer: got ?? { ok: false, reason: 'failed' } })
    setWorking(false)
  }
  return {
    offered: Boolean(draft?.told) && canTidy(draft?.text ?? '') && !online && !busy,
    working,
    after: answer?.ok ? answer.text : '',
    problem: answer && !answer.ok ? problems[answer.reason] : '',
    ask: () => void ask(),
    leave: () => setCame(null)
  }
}

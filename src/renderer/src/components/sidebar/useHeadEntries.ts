import {
  BookMarked,
  CalendarDays,
  Clock,
  FolderInput,
  GraduationCap,
  Library,
  ListChecks,
  NotebookPen,
  Sunrise,
  Wallet,
  type LucideIcon
} from 'lucide-react'
import { HEAD_ENTRY_IDS, type HeadEntryId } from '../../../../shared/topEntries'
import { useLanguage } from '../../language'
import { showDiary } from '../diary/diaryStore'
import { showKept } from '../kept/keptStore'
import { showLedger } from '../ledger/ledgerStore'
import { showLists } from '../lists/listsSheetStore'
import { showMorning } from '../morning/morningStore'
import { usePrompts } from '../prompts/promptsState'
import { showStudy } from '../study/studyStore'
import { showTidy } from '../tidy/tidyStore'
import { useStudyCount } from '../study/useStudyCount'
import { useChatList, useSidebarCommands } from './sidebarState'
import { showWeek } from './weekSheetStore'

/** One entry at the top of the sidebar, in sight or in the menu. */
export type HeadEntry = {
  id: HeadEntryId
  icon: LucideIcon
  label: string
  /** How many things wait there; absent when nothing does. */
  count?: number
  run: () => void
}

/**
 * The entries this device has, in the order they are shown. The morning sheet, the diary, the spending and the
 * Downloads are only in the window (the Calendar, what the documents say and the names of the files do not travel), the cards only for who has some.
 *
 * @returns the entries
 */
export function useHeadEntries(): HeadEntry[] {
  const { testi } = useLanguage()
  const { onAutomations } = useSidebarCommands()
  const { onManage } = usePrompts()
  const cards = useStudyCount()
  const { automationsWaiting } = useChatList()
  const entries: Record<HeadEntryId, Omit<HeadEntry, 'id'> | false | undefined> = {
    morning: Boolean(window.lume.morning) && {
      icon: Sunrise,
      label: testi.morning.menu,
      run: () => showMorning(true)
    },
    week: { icon: CalendarDays, label: testi.week.menu, run: () => showWeek(true) },
    study: cards !== null && {
      icon: GraduationCap,
      label: testi.study.today,
      count: cards || undefined,
      run: () => showStudy(true)
    },
    diary: Boolean(window.lume.diary) && { icon: NotebookPen, label: testi.diary.title, run: () => showDiary(true) },
    lists: { icon: ListChecks, label: testi.lists.menu, run: () => showLists(true) },
    automations: onAutomations && {
      icon: Clock,
      label: testi.barra.automazioni,
      count: automationsWaiting || undefined,
      run: onAutomations
    },
    kept: { icon: Library, label: testi.kept.menu, run: () => showKept(true) },
    ledger: Boolean(window.lume.ledger) && {
      icon: Wallet,
      label: testi.ledger.menu,
      run: () => showLedger(true)
    },
    tidy: Boolean(window.lume.tidy) && { icon: FolderInput, label: testi.tidy.menu, run: () => showTidy(true) },
    prompts: { icon: BookMarked, label: testi.prompts.title, run: onManage }
  }
  return HEAD_ENTRY_IDS.flatMap((id) => {
    const entry = entries[id]
    return entry ? [{ id, ...entry }] : []
  })
}

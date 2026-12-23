import {
  BookMarked,
  Clock,
  FilePenLine,
  Keyboard,
  Languages,
  Library,
  ListChecks,
  Plus,
  Settings,
  Sparkles
} from 'lucide-react'
import type { Testi } from '../../../../shared/lingue'
import { showFace } from '../face/faceStore'
import { showKept } from '../kept/keptStore'
import { showLists } from '../lists/listsSheetStore'
import { OPEN_SHORTCUTS_EVENT } from './ShortcutsDialog'
import { newWriting } from '../writing/writingStore'
import type { PaletteItem } from './paletteItems'

/**
 * The commands the quick jump can reach, in the order they are shown.
 *
 * @param testi - the texts of the current language
 * @param run - what the sidebar, the prompts and the footer do; without `onAutomations` that line is left out
 * @returns one line per command
 */
export function paletteCommands(
  testi: Testi,
  run: {
    onNew: () => void
    onAutomations?: () => void
    onManage: () => void
    onOpenSettings: () => void
    onFirstTries: () => void
  }
): PaletteItem[] {
  const { onNew, onAutomations, onManage, onOpenSettings, onFirstTries } = run
  const labels = testi.barra
  return [
    { id: 'new', kind: 'command', label: labels.nuovaChat, icon: Plus, run: onNew },
    ...(onAutomations
      ? [{ id: 'automations', kind: 'command' as const, label: labels.automazioni, icon: Clock, run: onAutomations }]
      : []),
    {
      id: 'writing',
      kind: 'command',
      label: testi.writing.item,
      icon: FilePenLine,
      run: () => void newWriting().then((problem) => problem && window.alert(problem))
    },
    { id: 'lists', kind: 'command', label: testi.lists.menu, icon: ListChecks, run: () => showLists(true) },
    { id: 'kept', kind: 'command', label: testi.kept.menu, icon: Library, run: () => showKept(true) },
    { id: 'face', kind: 'command', label: testi.face.title, icon: Languages, run: () => showFace(true) },
    { id: 'prompts', kind: 'command', label: testi.prompts.title, icon: BookMarked, run: onManage },
    { id: 'settings', kind: 'command', label: labels.impostazioni, icon: Settings, run: onOpenSettings },
    { id: 'tries', kind: 'command', label: labels.primeProve, icon: Sparkles, run: onFirstTries },
    {
      id: 'shortcuts',
      kind: 'command',
      label: testi.palette.scorciatoie.titolo,
      icon: Keyboard,
      run: () => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))
    }
  ]
}

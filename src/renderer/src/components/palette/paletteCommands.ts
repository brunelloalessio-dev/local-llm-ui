import { FilePenLine, Keyboard, Languages, Plus, Settings, Sparkles } from 'lucide-react'
import type { Testi } from '../../../../shared/lingue'
import { showFace } from '../face/faceStore'
import type { HeadEntry } from '../sidebar/useHeadEntries'
import { OPEN_SHORTCUTS_EVENT } from './ShortcutsDialog'
import { newWriting } from '../writing/writingStore'
import type { PaletteItem } from './paletteItems'

/**
 * The commands the quick jump can reach, in the order they are shown.
 *
 * @param testi - the texts of the current language
 * @param run - what the sidebar and the footer do
 * @param entries - the entries at the top of the sidebar, in sight or in its menu
 * @returns one line per command
 */
export function paletteCommands(
  testi: Testi,
  run: {
    onNew: () => void
    onOpenSettings: () => void
    onFirstTries: () => void
  },
  entries: HeadEntry[]
): PaletteItem[] {
  const { onNew, onOpenSettings, onFirstTries } = run
  const labels = testi.barra
  return [
    { id: 'new', kind: 'command', label: labels.nuovaChat, icon: Plus, run: onNew },
    {
      id: 'writing',
      kind: 'command',
      label: testi.writing.item,
      icon: FilePenLine,
      run: () => void newWriting().then((problem) => problem && window.alert(problem))
    },
    ...entries.map(({ id, label, icon, run }) => ({ id, kind: 'command' as const, label, icon, run })),
    { id: 'face', kind: 'command', label: testi.face.title, icon: Languages, run: () => showFace(true) },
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

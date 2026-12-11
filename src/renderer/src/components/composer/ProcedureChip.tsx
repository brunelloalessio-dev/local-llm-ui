import { ListChecks } from 'lucide-react'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { RemoveButton } from './RemoveButton'

/**
 * The procedure chosen for the next message, with the cross that takes it off. No props.
 *
 * @returns the small tag, or nothing when no procedure is chosen
 */
export function ProcedureChip() {
  const texts = useLanguage().testi.prompts
  const { procedure, onProcedure } = useMessageBox()
  if (!procedure) return null
  return (
    <div className="flex items-center gap-1 px-3 pt-2">
      <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-white/[0.07] py-1 pl-3 pr-3 text-xs text-white/80">
        <ListChecks size={14} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{texts.chosen(procedure.nome)}</span>
      </span>
      <RemoveButton label={texts.removeProcedure} onClick={() => onProcedure(null)} />
    </div>
  )
}

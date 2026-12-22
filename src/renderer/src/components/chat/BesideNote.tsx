import { externalService, isHomeAddress } from '../../../../shared/modelLocation'
import { useReadyFrame } from '../../app/appFrame'
import { lastRemoteModels } from '../../app/knownRemoteModels'
import { useLanguage } from '../../language'
import { useOpenChat } from './conversation'

/**
 * The line under the message box of a chat opened to the side: where its questions go, if Web is on, and that
 * it has another model than the open chat, because the computer then loads one and drops the other.
 *
 * @returns the line, or nothing without a chat
 */
export function BesideNote() {
  const { side, settings, active } = useReadyFrame()
  const { status } = useOpenChat()
  const { besidePanel: words } = useLanguage().testi.chat
  const box = useLanguage().testi.casella
  if (!side.chat) return null
  const model = side.chat.model || settings.defaultModel
  const external = externalService(settings, model, status ? status.remoti : lastRemoteModels())
  const where = !external
    ? window.lume.kind === 'remote'
      ? box.restaACasa
      : box.restaQui
    : isHomeAddress(external)
      ? box.staysAtHome(external)
      : box.vaOnline(external)
  const other = active && (active.model || settings.defaultModel) !== model
  return (
    <p className="text-xs text-white/70">
      {[where, side.chat.webSearch && box.ricercheEscono, other && words.otherModel(model)].filter(Boolean).join(' · ')}
    </p>
  )
}

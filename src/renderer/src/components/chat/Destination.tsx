import { Globe, House, Laptop } from 'lucide-react'
import { isHomeAddress } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { useOpenChat } from './conversation'

/**
 * Always visible under the composer, on the phone too: whether the chat stays here, stays on the home
 * network or goes online.
 *
 * @param props.external name of whoever else receives the chat, null if it stays here
 * @param props.percent how full the context is, null if unknown
 * @param props.web whether web search is on
 * @returns the small line with the icon
 */
export function Destination({
  external,
  percent,
  web
}: {
  external: string | null
  percent: number | null
  web: boolean
}) {
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.casella
  const open = useOpenChat().conversation
  const temporary = open?.temporary === true
  const coding = Boolean(open?.repoId)
  // On the phone "this computer" would sound like the phone itself.
  const staysLabel = window.lume.kind === 'remote' ? labels.restaACasa : labels.restaQui
  const home = external !== null && isHomeAddress(external)
  const online = external !== null && !home
  const Icon = online ? Globe : home ? House : Laptop
  const text = !external ? staysLabel : home ? labels.staysAtHome(external) : labels.vaOnline(external)
  return (
    <p
      lang={language}
      className="flex items-center justify-center gap-1.5 px-3 py-1 text-center text-micro leading-4 text-white/70 sm:pb-0 sm:pt-2"
    >
      <Icon size={12} className={`shrink-0 ${online ? 'text-accent' : ''}`} aria-hidden="true" />
      <span className="min-w-0">
        {temporary && <span className="text-ghost">{labels.temporanea} · </span>}
        <span className={online ? 'text-accent' : undefined}>{text}</span>
        {/* Searches leave even when the model is here: the phone says so only with Web on. */}
        {web && <span className="sm:hidden"> · {labels.ricercheEscono}</span>}
        <span className="hidden sm:inline">
          {percent == null ? '' : ` · ${labels.contesto(percent)}`} ·{' '}
          {coding ? labels.comeSiScriveCodice : labels.comeSiScrive}
        </span>
      </span>
    </p>
  )
}

import type { CSSProperties } from 'react'
import { Globe, House, Laptop } from 'lucide-react'
import { isHomeAddress } from '../../../../shared/modelLocation'
import { useLanguage } from '../../language'
import { useOpenChat } from './conversation'
import { useModelWarming } from '../../app/modelWarming'
import { Hint } from '../common/Hint'
import { Mark } from '../common/Mark'
import { ContextFigure } from './ContextFigure'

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
  // While the message is written the model may be coming into memory: a faint candle says so.
  const warming = useModelWarming()
  const loading = Boolean(warming && warming === open?.model)
  // What the icon explains: where searches go, and how Enter works.
  const tip = coding || !web ? labels.comeSiScriveCodice : labels.comeSiScrive
  return (
    <p
      lang={language}
      // * On the phone the line costs a row: it shows only with something to say.
      className={`flex items-center justify-center gap-1.5 px-3 py-1 text-center text-micro leading-4 text-white/70 sm:pb-0 sm:pt-2 ${loading || temporary || online || web ? '' : 'max-sm:hidden'}`}
    >
      {loading ? (
        <span className="candela-attesa candela-fioca shrink-0" style={{ '--passo': '2.6s' } as CSSProperties}>
          <Mark size={14} lit />
        </span>
      ) : (
        <Hint text={tip}>
          <span tabIndex={0} role="img" aria-label={tip} className="inline-flex shrink-0">
            <Icon size={12} className={online ? 'text-accent' : ''} aria-hidden="true" />
          </span>
        </Hint>
      )}
      <span className="min-w-0" role={loading ? 'status' : undefined}>
        {loading && <span>{labels.loadingModel(warming ?? '')} · </span>}
        {temporary && <span className="text-ghost">{labels.temporanea} · </span>}
        <span className={online ? 'text-accent' : undefined}>{text}</span>
        {/* Searches leave even when the model is here: the phone says so only with Web on. */}
        {web && <span className="sm:hidden"> · {labels.ricercheEscono}</span>}
      </span>
      {percent != null && (
        <span className="hidden sm:inline-flex">
          <ContextFigure percent={percent} />
        </span>
      )}
    </p>
  )
}

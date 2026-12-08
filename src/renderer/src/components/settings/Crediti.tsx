import type { Testi } from '../../../../shared/lingue/index'

const PROGETTO = 'https://github.com/brunelloalessio-dev/local-llm-ui'

/** Chi l'ha fatta, con licenza e garanzia: NOTICE chiede di tenerlo in vista anche a chi modifica Fioca. */
export function Crediti({ testi }: { testi: Testi['impostazioni']['crediti'] }) {
  const carte = [
    [testi.licenza, `${PROGETTO}/blob/main/LICENSE`],
    [testi.condizioni, `${PROGETTO}/blob/main/NOTICE`],
    [testi.sorgente, PROGETTO]
  ]
  return (
    <div className="mt-5 border-t border-white/10 pt-3 text-center text-xs leading-5 text-white/45">
      <p className="text-white/60">{testi.creata}</p>
      <p>{testi.licenzaBreve}</p>
      <p className="flex flex-wrap justify-center gap-x-3">
        {carte.map(([nome, url]) => (
          <button
            key={nome}
            type="button"
            onClick={() => void window.lume.openExternal(url)}
            className="underline decoration-white/20 underline-offset-2 hover:text-white/80"
          >
            {nome}
          </button>
        ))}
      </p>
    </div>
  )
}

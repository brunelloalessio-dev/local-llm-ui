import type { Testi } from '../../../../shared/lingue/index'

const REPOSITORY = 'https://github.com/brunelloalessio-dev/local-llm-ui'

/**
 * Who made the app, with licence and warranty.
 *
 * ! NOTICE asks that this stays visible, also for whoever modifies Fioca: do not remove it.
 *
 * @param props.labels credit texts in the chosen language
 * @returns the footer of Settings, with links to licence, conditions and source
 */
export function Credits({ labels }: { labels: Testi['impostazioni']['crediti'] }) {
  const links = [
    [labels.licenza, `${REPOSITORY}/blob/main/LICENSE`],
    [labels.condizioni, `${REPOSITORY}/blob/main/NOTICE`],
    [labels.sorgente, REPOSITORY]
  ]
  return (
    <div className="mt-5 border-t border-white/10 pt-3 text-center text-xs leading-5 text-white/50">
      <p className="text-white/60">{labels.creata}</p>
      <p>{labels.licenzaBreve}</p>
      <p className="flex flex-wrap justify-center gap-x-3">
        {links.map(([name, url]) => (
          <button
            key={name}
            type="button"
            onClick={() => void window.lume.openExternal(url)}
            className="underline decoration-white/20 underline-offset-2 hover:text-white/70"
          >
            {name}
          </button>
        ))}
      </p>
    </div>
  )
}

import { isInstalled } from '../../../../shared/recommendedModel'
import { formatSize } from '../../../../shared/modelSize'
import type { ModelList } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useSettingsForm } from './settingsState'
import { useModelAsk } from './modelAsk'

/** One model as the list of installed models reports it. */
type ListedModel = ModelList['modelli'][number]

/**
 * One model on this computer: its size, and a way to use or delete it.
 * Asks "Delete? Yes / No" on the row itself. The model for new chats cannot be deleted.
 *
 * @param props.model the model, as the list reported it
 * @returns the row
 */
export function InstalledModelRow({ model }: { model: ListedModel }) {
  const { form, set } = useSettingsForm()
  const { lingua, testi } = useLanguage()
  const decimal = lingua === 'it' ? ',' : '.'
  const t = testi.impostazioni.modelli
  const { asking, setAsking, remove } = useModelAsk()
  // In use in the form (not yet saved) or already saved: either way it must stay.
  const inUse = model.inUso || isInstalled([model.nome], form.defaultModel)

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="min-w-0 flex-1 break-all">{model.nome}</span>
      <span className="text-xs text-white/70">{model.nuvola ? t.nuvola : formatSize(model.byte, decimal)}</span>
      {inUse ? (
        <span className="text-xs text-white/70">{t.inUso}</span>
      ) : asking === model.nome ? (
        <span className="flex items-center gap-2 text-xs">
          {t.eliminare}
          <button
            type="button"
            className="min-h-9 py-1 text-sm rounded-lg px-2 text-red-300 hover:bg-white/10"
            onClick={() => remove(model.nome)}
          >
            {t.si}
          </button>
          <button
            type="button"
            className="min-h-9 py-1 text-sm rounded-lg px-2 hover:bg-white/10"
            onClick={() => setAsking('')}
          >
            {t.no}
          </button>
        </span>
      ) : (
        <span className="flex gap-1 text-xs">
          {!model.nuvola && (
            <button
              type="button"
              className="min-h-9 py-1 text-sm rounded-lg px-2 hover:bg-white/10"
              onClick={() => set('defaultModel', model.nome)}
            >
              {t.usa}
            </button>
          )}
          <button
            type="button"
            className="min-h-9 py-1 text-sm rounded-lg px-2 hover:bg-white/10"
            onClick={() => setAsking(model.nome)}
          >
            {t.elimina}
          </button>
        </span>
      )}
    </li>
  )
}

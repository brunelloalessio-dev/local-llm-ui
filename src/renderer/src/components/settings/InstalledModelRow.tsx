import { isInstalled } from '../../../../shared/recommendedModel'
import { formatSize, modelFit } from '../../../../shared/modelSize'
import type { ModelList } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useSettingsForm } from './settingsState'
import { useModelAsk } from './modelAsk'
import { useToolTrial } from './useToolTrial'
import { Hint } from '../common/Hint'

/** One model as the list of installed models reports it. */
type ListedModel = ModelList['modelli'][number]

/**
 * One model on this computer: its size, and a way to use or delete it.
 * Asks "Delete? Yes / No" on the row itself. The model for new chats cannot be deleted.
 *
 * @param props.model the model, as the list reported it
 * @param props.memory the memory a model must fit in, in bytes, or null when unknown
 * @returns the row
 */
export function InstalledModelRow({ model, memory }: { model: ListedModel; memory?: number | null }) {
  const { form, set } = useSettingsForm()
  const { lingua, testi } = useLanguage()
  const decimal = lingua === 'it' ? ',' : '.'
  const t = testi.impostazioni.modelli
  const { asking, setAsking, remove } = useModelAsk()
  const trial = useToolTrial(model.nome)
  // In use in the form (not yet saved) or already saved: either way it must stay.
  const inUse = model.inUso || isInstalled([model.nome], form.defaultModel)
  // * Only a hint, never a block: online models take no memory here and are not judged.
  const fit = model.nuvola ? null : modelFit(model.byte, memory)
  const fitWord = fit === 'fits' ? t.entra : fit === 'tight' ? t.alLimite : fit === 'tooBig' ? t.troppoGrande : ''

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="min-w-0 flex-1 break-all">{model.nome}</span>
      <span className="text-xs text-white/70">{model.nuvola ? t.nuvola : formatSize(model.byte, decimal)}</span>
      {fitWord && <span className="text-xs text-white/70">{fitWord}</span>}
      {trial.triedAt > 0 && !trial.line && (
        <span className="text-xs text-white/70">
          {t.provatoIl(new Date(trial.triedAt).toLocaleDateString(lingua, { day: 'numeric', month: 'numeric' }))}
        </span>
      )}
      {!model.nuvola && trial.available && (
        <Hint text={t.provaNota}>
          <button
            type="button"
            disabled={trial.busy}
            className="min-h-9 py-1 text-sm rounded-lg px-2 hover:bg-white/10 disabled:opacity-50"
            onClick={() => void trial.start()}
          >
            {t.prova}
          </button>
        </Hint>
      )}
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
      {trial.line && (
        <span className={`basis-full text-xs ${trial.failed ? 'text-red-300' : 'text-white/70'}`} role="status">
          {trial.line}
        </span>
      )}
    </li>
  )
}

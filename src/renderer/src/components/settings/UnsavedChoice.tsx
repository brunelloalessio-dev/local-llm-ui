import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'

/** The id of the Settings form, so a button outside it can submit it. */
export const SETTINGS_FORM_ID = 'settings-form'

/**
 * Asked when Settings is closed with fields that were typed and not saved: save them, drop them or go back.
 *
 * @param props.onDiscard closes the sheet and forgets the changes
 * @param props.onBack goes back to the sheet
 * @returns the question, as a small window over the sheet
 */
export function UnsavedChoice({ onDiscard, onBack }: { onDiscard: () => void; onBack: () => void }) {
  const t = useLanguage().testi.impostazioni
  return (
    <Modal label={t.nonSalvatiTitolo} onClose={onBack}>
      <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-raised p-5 shadow-2xl">
          <h3 className="text-lg font-semibold">{t.nonSalvatiTitolo}</h3>
          <p className="mt-1 text-sm text-white">{t.nonSalvatiTesto}</p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onBack} className="btn btn-outline">
              {t.nonSalvatiTorna}
            </button>
            <button type="button" onClick={onDiscard} className="btn btn-outline">
              {t.nonSalvatiScarta}
            </button>
            <button type="submit" form={SETTINGS_FORM_ID} className="btn btn-solid">
              {t.salva}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

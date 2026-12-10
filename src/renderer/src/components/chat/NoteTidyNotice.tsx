import { baseNotebook } from '../../../../shared/notebooks'
import { externalService } from '../../../../shared/modelLocation'
import { noteTidyDue } from '../../../../shared/noteTidy'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useNow } from '../common/useNow'

/**
 * Once a month, above the chat: the notes are long enough to tidy, and the model stays on this
 * computer. «Tidy» opens Settings on the notes and asks; «Not now» waits another month.
 * No props: it reads the screen.
 *
 * @returns the notice, or nothing
 */
export function NoteTidyNotice() {
  const texts = useLanguage().testi.noteTidy
  const frame = useReadyFrame()
  const now = useNow(60_000)
  const { settings } = frame
  const note = settings.quaderni.length > 0 ? baseNotebook(settings.quaderni).nota : ''
  if (externalService(settings, settings.defaultModel) || !noteTidyDue(note, settings.noteTidyAt, now)) {
    return null
  }

  /** Remembers that the offer was declined, and hides the notice. */
  function later() {
    frame.applySettings({ noteTidyAt: Date.now() })
  }

  /** Opens the notes and starts the suggestions. The month starts now, even if the model fails. */
  function tidy() {
    frame.overlays.prepareTidy()
    frame.setMenu(false)
    frame.setSheet(null)
    void window.lume.saveSettings({ noteTidyAt: Date.now() }).then((snapshot) => {
      frame.mergeSnapshot(snapshot)
      frame.overlays.setSettingsOpen(true)
    })
  }

  return (
    <section aria-label={texts.region} className="entra mx-auto w-full max-w-[760px] shrink-0 px-4 pt-2">
      <div className="rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3">
        <p className="text-sm text-white/85">{texts.text}</p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={tidy} className="tono press rounded-full px-3 py-1.5 text-xs font-medium">
            {texts.tidy}
          </button>
          <button
            type="button"
            onClick={later}
            className="press rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10"
          >
            {texts.later}
          </button>
        </div>
      </div>
    </section>
  )
}

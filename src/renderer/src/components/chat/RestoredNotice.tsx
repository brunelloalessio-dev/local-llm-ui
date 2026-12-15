import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'

/**
 * Above the chat, after a startup that found dati.json damaged: the chats came back from a daily
 * copy (and the last part may be missing), or no copy could be read. «Got it» hides it for good.
 * No props: it reads the settings.
 *
 * @returns the notice, or nothing
 */
export function RestoredNotice() {
  const { lingua, testi } = useLanguage()
  const texts = testi.restored
  const frame = useReadyFrame()
  const from = frame.settings.restoredFrom
  if (!from) return null
  const text =
    from === 'none'
      ? texts.noCopy
      : texts.fromCopy(new Date(`${from}T12:00`).toLocaleDateString(lingua, { day: 'numeric', month: 'long' }))
  return (
    <section aria-label={texts.region} className="entra mx-auto w-full max-w-[760px] shrink-0 px-4 pt-2">
      <div className="rounded-2xl border border-white/20 bg-white/[0.04] px-4 py-3" role="status">
        <p className="text-sm text-white">{text}</p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => frame.applySettings({ restoredFrom: '' })}
            className="btn btn-outline press"
          >
            {texts.ok}
          </button>
        </div>
      </div>
    </section>
  )
}

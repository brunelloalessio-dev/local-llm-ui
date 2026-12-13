import { useLanguage } from '../../language'
import { EncryptionSheet } from './EncryptionSheet'
import { PhraseForm } from './PhraseForm'
import { PhraseWords } from './PhraseWords'
import { SavePhraseButton } from './SavePhraseButton'
import { SettingsGroup } from './SettingsGroup'
import { isOnServer } from './settingsState'
import { useEncryptionState } from './useEncryptionState'

/**
 * The block «Encrypt the chats» of the Security tab: what it protects, the switch that opens the sheet of
 * the phrase, «I already have a phrase», and once on, the phrase shown again or encryption taken away.
 * Only the computer that holds the chats changes it; the phone reads why. No props.
 *
 * @returns the block
 */
export function EncryptionBlock() {
  const words = useLanguage().testi.encryption
  const onServer = isOnServer()
  const { status, sheet, setSheet, typing, setTyping, shown, setShown, notice, error, finished, turnOff } =
    useEncryptionState()

  const on = status?.on === true
  return (
    <SettingsGroup>
      <div className="px-4 py-3">
        <span className="block">{words.title}</span>
        <p className="mb-2 text-xs leading-5 text-white/70">
          {on ? words.onNote : words.note} {onServer ? words.phoneNote : words.onlyComputer}
        </p>
        {onServer && status && !status.available && <p className="text-xs text-white/70">{words.unavailable}</p>}
        {onServer && status?.available && (
          <div className="flex flex-wrap gap-2">
            {on ? (
              <>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => (shown ? setShown(null) : void window.lume.encryption.showPhrase().then(setShown))}
                >
                  {shown ? words.hidePhrase : words.showPhrase}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => void turnOff()}>
                  {words.turnOff}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-outline" onClick={() => setSheet(true)}>
                  {words.turnOn}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setTyping(!typing)}>
                  {words.havePhrase}
                </button>
              </>
            )}
          </div>
        )}
        {shown && (
          <div className="mt-3">
            <PhraseWords words={shown} />
            <div className="mt-2 flex flex-wrap gap-2">
              <SavePhraseButton words={shown} />
            </div>
          </div>
        )}
        {typing && !on && (
          <div className="mt-3">
            <p className="mb-2 text-xs leading-5 text-white/70">{words.useNote}</p>
            <PhraseForm label={words.usePhrase} onDone={() => finished(words.done)} />
          </div>
        )}
        {notice && <p className="mt-2 text-xs text-emerald-400">{notice}</p>}
        {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
      </div>
      {sheet && <EncryptionSheet onClose={() => setSheet(false)} onDone={() => finished(words.done)} />}
    </SettingsGroup>
  )
}

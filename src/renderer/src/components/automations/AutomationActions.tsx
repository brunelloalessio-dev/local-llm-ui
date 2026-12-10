import { lastRunLabel, shownName } from '../../../../shared/automations'
import { useNow } from '../common/useNow'
import { useAutomationSheetState } from './automationSheet'

/**
 * Save, try now and remove, under the form of an automation.
 *
 * @returns the buttons and when it last ran
 */
export function AutomationActions() {
  const { readOnly, busy, texts, changed, saved, show, tryNow, ask } = useAutomationSheetState()
  const now = new Date(useNow(60_000))
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {!readOnly && (
          <button type="submit" className="tono press rounded-full px-5 py-2 font-medium">
            {texts.save}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          title={busy ? texts.waitForReply : undefined}
          onClick={() => void tryNow()}
          className="press rounded-full border border-white/20 px-4 py-2 hover:bg-white/10 disabled:opacity-40"
        >
          {!readOnly && changed ? texts.saveAndTry : texts.tryNow}
        </button>
        {!readOnly && saved && (
          <button
            type="button"
            onClick={() => {
              if (!window.confirm(texts.confirmRemove(shownName(saved, texts)))) return
              void ask(() => window.lume.eliminaAutomazione(saved.id)).then((result) => result && show(null))
            }}
            className="ml-auto rounded-full px-3 py-2 text-red-300 hover:bg-white/10"
          >
            {texts.remove}
          </button>
        )}
      </div>
      {saved && <p className="text-xs text-white/45">{lastRunLabel(saved, now, texts)}</p>}
    </>
  )
}

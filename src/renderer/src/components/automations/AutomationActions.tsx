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
          <button type="submit" className="btn btn-solid btn-lg press">
            {texts.save}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          title={busy ? texts.waitForReply : undefined}
          onClick={() => void tryNow()}
          className="min-h-9 py-1 text-sm press rounded-full border border-white/20 px-4 hover:bg-white/10 disabled:opacity-40"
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
            className="min-h-9 py-1 text-sm ml-auto rounded-full px-3 text-red-300 hover:bg-white/10"
          >
            {texts.remove}
          </button>
        )}
      </div>
      {saved && <p className="text-xs text-white/70">{lastRunLabel(saved, now, texts)}</p>}
    </>
  )
}

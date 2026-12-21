import type { OperationName } from '../../shared/operations'
import { receivedSettings } from '../../shared/requests'
import { MODEL_NAME_MAX } from '../../shared/limits'
import { SECRET_FIELDS } from '../../shared/devices'
import { forgetLockedForms } from '../storage/disk'
import { boundedText } from '../../shared/validate'
import { setOpenAtLogin } from '../loginItem'
import { languageMayHaveChanged } from '../language'
import { ollamaStatus, unloadModel } from '../ollama'
import { warmModel } from '../modelWarm'
import { checkAutoCopy } from '../autoCopy'
import { proposeNoteCleanup } from '../noteCleanup'
import { getSettings, updateSettings } from '../store'
import { automationsLocked, lockedFields, snapshot, type Handler } from './common'

/**
 * The operations on the state, the model server and the settings.
 *
 * @param afterSettings - called after the settings are saved
 * @returns the handlers by operation name
 */
export function settingsOps(afterSettings: () => void): Partial<Record<OperationName, Handler>> {
  return {
    getState: (_body, caller) => snapshot(caller),

    ollamaStatus: () => ollamaStatus(getSettings()),

    unloadModel: async (body) => {
      const settings = getSettings()
      try {
        await unloadModel(settings, boundedText(body.model, MODEL_NAME_MAX) || settings.defaultModel)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ...(await ollamaStatus(settings)), error: message }
      }
      return ollamaStatus(settings)
    },

    scaldaModello: async (body) => {
      const settings = getSettings()
      return { loaded: await warmModel(settings, boundedText(body.model, MODEL_NAME_MAX) || settings.defaultModel) }
    },

    propostePulizia: () => proposeNoteCleanup(),

    saveSettings: (body, caller) => {
      const partial = receivedSettings(body)
      for (const field of lockedFields(caller)) delete partial[field]
      // ! A paired computer never sees the secrets, so its form sends them empty: that is not a wish to clear them.
      if (caller.device) for (const field of SECRET_FIELDS) if (!partial[field]) delete partial[field]
      // ! And a key is good for one address: sent on to a new one, it would be a way to read it.
      const { openaiBaseUrl } = partial
      if (caller.device && openaiBaseUrl !== undefined && openaiBaseUrl !== getSettings().openaiBaseUrl) {
        Object.assign(partial, { apiKey: '', extraHeaders: '', ...partial })
        forgetLockedForms(['apiKey', 'extraHeaders'])
      }
      // The digest time is an automation: the same rule applies.
      if (automationsLocked(caller)) {
        delete partial.digestOra
        delete partial.automationsPausedUntil
      }
      const before = getSettings().apriAllAvvio
      updateSettings(partial)
      if (getSettings().apriAllAvvio !== before) setOpenAtLogin(getSettings().apriAllAvvio)
      // A folder just chosen gets its first copy now, not in an hour.
      if (partial.autoCopyFolder !== undefined) checkAutoCopy()
      afterSettings()
      languageMayHaveChanged()
      return snapshot(caller)
    }
  }
}

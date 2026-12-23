import type { OperationName } from '../../shared/operations'
import { transcribeVoiceNote } from '../audioText'
import { translateLine } from '../faceToFace'
import { holdHeard } from '../storage/heldVoice'
import { keepThing, keptEntries, keptThing, renameKept, saveKeptSheet, takeAwayKept } from '../kept'
import { computerTexts } from '../language'
import { saveWriting } from '../writing'
import type { Handler } from './common'

/**
 * The collection of kept sheets, tables and charts, the translator for two and voice notes, from any device.
 *
 * @returns those handlers
 */
export function keptOps(): Partial<Record<OperationName, Handler>> {
  return {
    // Reads and writes nothing: a sentence in, its translation out.
    traduciFrase: (body) => translateLine(body.text, body.from, body.to),
    // The same: a recording in, its words out. The sound waits in memory for the message, if it is to be kept.
    trascriviVocale: async (body) =>
      holdHeard(body.audio, await transcribeVoiceNote(body.audio, body.extension, body.locale)),
    leggiRaccolta: () => keptEntries(),
    apriTenuta: (body) => keptThing(body.id),
    tieni: (body) => {
      const kept = keepThing(body)
      return 'id' in kept ? { ok: true, id: kept.id } : { ok: false, errore: computerTexts().kept.problems[kept.error] }
    },
    salvaTenuta: (body) => {
      const ok = saveKeptSheet(body.id, body.grid, body.doubts)
      return { ok, errore: ok ? undefined : computerTexts().kept.notSaved }
    },
    salvaTesto: (body) => saveWriting(body),
    rinominaTenuta: (body) => {
      renameKept(body.id, body.name)
      return keptEntries()
    },
    togliTenuta: (body) => {
      takeAwayKept(body.id)
      return keptEntries()
    }
  }
}

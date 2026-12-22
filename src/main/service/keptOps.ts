import type { OperationName } from '../../shared/operations'
import { translateLine } from '../faceToFace'
import { keepThing, keptEntries, keptThing, renameKept, saveKeptSheet, takeAwayKept } from '../kept'
import { computerTexts } from '../language'
import type { Handler } from './common'

/**
 * The collection of kept sheets, tables and charts, and the translator for two, from any device.
 *
 * @returns those handlers
 */
export function keptOps(): Partial<Record<OperationName, Handler>> {
  return {
    // Reads and writes nothing: a sentence in, its translation out.
    traduciFrase: (body) => translateLine(body.text, body.from, body.to),
    leggiRaccolta: () => keptEntries(),
    apriTenuta: (body) => keptThing(body.id),
    tieni: (body) => {
      const kept = keepThing(body)
      return 'id' in kept ? { ok: true, id: kept.id } : { ok: false, errore: computerTexts().kept.problems[kept.error] }
    },
    salvaTenuta: (body) => {
      const ok = saveKeptSheet(body.id, body.grid)
      return { ok, errore: ok ? undefined : computerTexts().kept.notSaved }
    },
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

import type { OperationName } from '../../shared/operations'
import { computerTexts } from '../language'
import { putInOrder } from '../reorder'
import { addListItem, addListItems, clearListTicked, restartList, tickListItem } from '../tickLists'
import { snapshot, type Handler } from './common'

/**
 * The lists to tick, from any device, with every order put by hand.
 *
 * @returns those handlers
 */
export function listOps(): Partial<Record<OperationName, Handler>> {
  return {
    spuntaLista: (body, caller) => {
      tickListItem(body.listId, body.itemId, body.fatto === true)
      return { ok: true, state: snapshot(caller) }
    },

    aggiungiLista: (body, caller) => {
      const ok = addListItem(body.nome, body.testo)
      return { ok, errore: ok ? undefined : computerTexts().lists.full, state: snapshot(caller) }
    },

    mettiInLista: (body, caller) => {
      const ok = addListItems(body.nome, body.cose, body.instead)
      return { ok, errore: ok ? undefined : computerTexts().lists.full, state: snapshot(caller) }
    },

    togliFatteLista: (body, caller) => {
      clearListTicked(body.listId)
      return { ok: true, state: snapshot(caller) }
    },

    rimettiLista: (body, caller) => {
      restartList(body.listId)
      return { ok: true, state: snapshot(caller) }
    },

    riordina: (body, caller) => {
      putInOrder(body.kind, body.ids, body.listId)
      return { ok: true, state: snapshot(caller) }
    }
  }
}

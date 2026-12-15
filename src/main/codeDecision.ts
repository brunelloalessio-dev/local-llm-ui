import { ipcMain } from 'electron'
import type { CodeOnMessage } from '../shared/codeRun'
import { codeRunOn } from './reply/codeCall'
import { computerTexts } from './language'
import { runCode } from './codeRunner'
import { runJavaScriptCard } from './javascriptRunner'
import { snapshot } from './service/common'
import { getConversation, getSettings, saveConversation } from './store'

/** Scripts running right now, by message: a second click on the same card waits for the first. */
const running = new Set<string>()

/**
 * Applies the answer to the card of a proposed script: runs it, or drops the card.
 *
 * ! This is the only place that runs the model's code (Python, or JavaScript inside QuickJS), and only on a click on the card in the
 * computer's window. The model's call never gets here: it only draws the card. It is not in
 * `operations.ts`, so no other device can ask this computer to run anything.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param choice - `esegui` runs the code, `no` drops the card
 * @returns whether it went well, and why not
 */
async function decideCode(
  conversationId: string,
  messageId: string,
  choice: 'esegui' | 'no'
): Promise<{ ok: boolean; errore?: string }> {
  const words = computerTexts().code
  if (running.has(messageId)) return { ok: true }
  const conversation = getConversation(conversationId)
  const card = conversation?.messages.find((item) => item.id === messageId)?.codeRun
  if (!conversation || !card) return { ok: false, errore: words.gone }
  // Answered already, maybe from another screen: nothing to run twice.
  if (card.state !== 'proposed') return { ok: true }
  const settings = getSettings()
  if (choice === 'esegui') {
    if (!codeRunOn(settings)) return { ok: false, errore: words.off }
    running.add(messageId)
    const run = card.language === 'javascript' ? runJavaScriptCard(card.code) : runCode(settings.pythonPath, card.code)
    const result = await run.finally(() => running.delete(messageId))
    if (typeof result === 'string') {
      return {
        ok: false,
        errore: result === 'busy' ? words.busy : result === 'no-sandbox' ? words.noSandbox : words.noPython
      }
    }
    mark(conversationId, messageId, { state: 'done', result })
    return { ok: true }
  }
  mark(conversationId, messageId, { state: 'dropped' })
  return { ok: true }
}

/**
 * Changes the card of a message, reading the chat again first: it may have changed while the script ran.
 *
 * @param conversationId - the chat
 * @param messageId - the answer carrying the card
 * @param change - what to put on the card
 */
function mark(conversationId: string, messageId: string, change: Partial<CodeOnMessage>): void {
  const fresh = getConversation(conversationId)
  const target = fresh?.messages.find((item) => item.id === messageId)
  if (!fresh || !target?.codeRun) return
  target.codeRun = { ...target.codeRun, ...change }
  saveConversation(fresh)
}

// Only the window asks: the code of a card runs here, so another device must not be able to ask.
ipcMain.handle('code:run', async (_event, conversationId: unknown, messageId: unknown, choice: unknown) => {
  const valid =
    typeof conversationId === 'string' && typeof messageId === 'string' && (choice === 'esegui' || choice === 'no')
  const result = valid
    ? await decideCode(conversationId, messageId, choice)
    : { ok: false, errore: computerTexts().code.gone }
  return { ...result, state: snapshot({ remoto: false }) }
})

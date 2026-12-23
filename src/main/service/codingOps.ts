// The Coding operations the window and the phone share: the repositories, branches and worktrees,
// the cards of a coding chat, its level, the undo of a step and «back to here».
// ! Adding or forgetting a repository is not here: it needs the folder dialog, so only the window does it (IPC `coding`).
import { CODING_LEVELS, codingLevel, validBranch, type CodingLevel } from '../../shared/coding'
import type { DiffReview } from '../../shared/diffReview'
import type { OperationName } from '../../shared/operations'
import { boundedText, oneLine } from '../../shared/validate'
import { insideRepo } from '../coding/confine'
import { undoChange } from '../coding/files'
import { addWorktree, checkout, newBranch, removeWorktree } from '../coding/git'
import { forgetSession, answerCard } from '../coding/grants'
import { addRepo, findRepo, forgetRepo, repoViews } from '../coding/repos'
import { rewindTo } from '../coding/rewind'
import { codingChanges, undoFile } from '../coding/changes'
import { reviewChanges } from '../coding/review'
import { isWriting } from '../reply/running'
import { computerTexts } from '../language'
import { createConversation, getConversation, saveConversation } from '../store'
import { automationsLocked, snapshot, type Caller, type Handler } from './common'

/** The answer of an operation that may fail, with the state to show. */
type Done = { ok: boolean; error?: string; state: ReturnType<typeof snapshot> }

/**
 * The words for why a git step did not happen.
 *
 * @param why - the short reason, or git's own message
 * @returns the line to show
 */
function gitError(why: string): string {
  const texts = computerTexts().coding
  if (why === 'name' || why === 'unknown') return texts.header.badName
  if (why === 'dirty') return texts.header.dirty
  if (why === 'exists') return texts.worktree.exists
  if (why === 'missing') return texts.sidebar.missing
  return oneLine(why, 300)
}

/**
 * Whether a caller may change something in a repository: the window always, another device only with the code.
 *
 * @param caller - who asks
 * @returns the refusal, or null when allowed
 */
function changeRefused(caller: Caller): string | null {
  return automationsLocked(caller) ? computerTexts().coding.card.needsCode : null
}

/**
 * Runs a git step on a repository of the list, after the checks every one of them needs.
 *
 * @param body - the request, with `repoId`
 * @param caller - who asks
 * @param step - what to do with the repository's folder
 * @returns ok, or the error, with the state
 */
async function onRepo(
  body: Record<string, unknown>,
  caller: Caller,
  step: (path: string, id: string) => Promise<{ ok: true } | { ok: false; why: string }>
): Promise<Done> {
  const refused = changeRefused(caller)
  const repo = findRepo(boundedText(body.repoId, 80))
  if (refused || !repo)
    return { ok: false, error: refused ?? computerTexts().coding.errors.noRepo, state: snapshot(caller) }
  const result = await step(repo.path, repo.id)
  return { ok: result.ok, ...(result.ok ? {} : { error: gitError(result.why) }), state: snapshot(caller) }
}

/**
 * A worktree made here becomes an entry of its own, under the repository it came from.
 *
 * @param path - the repository's folder
 * @param id - its id
 * @param from - the branch to start from
 * @param branch - the new branch
 * @returns done, or why not
 */
async function makeWorktree(
  path: string,
  id: string,
  from: string,
  branch: string
): Promise<{ ok: true } | { ok: false; why: string }> {
  const made = await addWorktree(path, from, branch)
  if (!made.ok) return made
  const parent = findRepo(id)?.worktreeOf ?? id
  await addRepo(made.path, parent)
  return { ok: true }
}

/**
 * Takes away a worktree made here, and its entry.
 *
 * @param id - the worktree's entry
 * @returns done, or why not
 */
async function dropWorktree(id: string): Promise<{ ok: true } | { ok: false; why: string }> {
  const repo = findRepo(id)
  const parent = repo?.worktreeOf ? findRepo(repo.worktreeOf) : undefined
  if (!repo || !parent) return { ok: false, why: 'missing' }
  const result = await removeWorktree(parent.path, repo.path)
  if (result.ok) forgetRepo(repo.id)
  return result
}

/**
 * Changes how much a coding chat may do alone. From another device the level only goes down.
 *
 * @param body - `conversationId` and `livello`
 * @param caller - who asks
 * @returns ok, or the error, with the state
 */
function setLevel(body: Record<string, unknown>, caller: Caller): Done {
  const conversation = getConversation(boundedText(body.conversationId, 80))
  const wanted: CodingLevel = codingLevel(body.livello)
  if (!conversation?.repoId) return { ok: false, state: snapshot(caller) }
  /** Position of a permission level in the order from strictest to loosest. */
  const rank = (level: CodingLevel | undefined) => CODING_LEVELS.indexOf(level ?? 'ask')
  if (caller.remoto && rank(wanted) > rank(conversation.codingLevel))
    return { ok: false, error: computerTexts().coding.header.levelPhone, state: snapshot(caller) }
  conversation.codingLevel = wanted
  forgetSession(conversation.id)
  // «Always ask» means always: what was remembered in the chat goes too.
  if (wanted === 'ask') delete conversation.codingAllowed
  saveConversation(conversation)
  return { ok: true, state: snapshot(caller) }
}

/**
 * Puts a file back as it was before a step of the chat, if nothing changed it since.
 *
 * @param body - `conversationId` and `actionId`
 * @param caller - who asks
 * @returns ok, or the error, with the state
 */
function undoStep(body: Record<string, unknown>, caller: Caller): Done {
  const texts = computerTexts().coding
  const refused = changeRefused(caller)
  const conversation = getConversation(boundedText(body.conversationId, 80))
  const action = conversation?.codingLog?.find((item) => item.id === body.actionId)
  const repo = findRepo(conversation?.repoId)
  if (refused || !conversation || !action?.backup || action.undone || !repo)
    return { ok: false, error: refused ?? texts.errors.noRepo, state: snapshot(caller) }
  // ! The path is confined again: the record names a file, never where to write.
  const place = insideRepo(repo.path, action.target, true)
  if (!place) return { ok: false, error: texts.errors.path, state: snapshot(caller) }
  const result = undoChange(conversation.id, place.full, action.backup, action.after ?? '')
  if (result !== 'ok') return { ok: false, error: texts.log[result], state: snapshot(caller) }
  action.undone = true
  saveConversation(conversation)
  return { ok: true, state: snapshot(caller) }
}

/**
 * Goes back to just after a step of the chat: puts back, from the most recent, the files changed later.
 * It stops at the first one changed since and says which are left; the chat itself stays.
 *
 * @param body - `conversationId` and `actionId`
 * @param caller - who asks; another device needs the code
 * @returns ok, or the error, with the state
 */
function rewindStep(body: Record<string, unknown>, caller: Caller): Done {
  const texts = computerTexts().coding
  const refused = changeRefused(caller)
  const conversation = getConversation(boundedText(body.conversationId, 80))
  const repo = findRepo(conversation?.repoId)
  if (refused || !conversation?.codingLog || !repo)
    return { ok: false, error: refused ?? texts.errors.noRepo, state: snapshot(caller) }
  // The model may be writing the very files that would be put back.
  if (isWriting()) return { ok: false, error: computerTexts().errors.waitForReply, state: snapshot(caller) }
  const result = rewindTo(conversation.id, repo.path, conversation.codingLog, boundedText(body.actionId, 80))
  // Even when it stops halfway, what was put back is marked in the record.
  saveConversation(conversation)
  if (result.ok) return { ok: true, state: snapshot(caller) }
  const error =
    result.why === 'nothing'
      ? texts.log.nothingLater
      : result.why === 'path'
        ? texts.errors.path
        : texts.log.stopped(result.at, result.left)
  return { ok: false, error, state: snapshot(caller) }
}

/**
 * Puts one file of the chat back as it was before it.
 *
 * @param body - `conversationId` and `path`
 * @param caller - who asks; another device needs the code
 * @returns ok, or the error, with the state
 */
function undoFileStep(body: Record<string, unknown>, caller: Caller): Done {
  const texts = computerTexts().coding
  const refused = changeRefused(caller)
  const conversation = getConversation(boundedText(body.conversationId, 80))
  const repo = findRepo(conversation?.repoId)
  if (refused || !conversation?.codingLog || !repo)
    return { ok: false, error: refused ?? texts.errors.noRepo, state: snapshot(caller) }
  // The model may be writing the very file that would be put back.
  if (isWriting()) return { ok: false, error: computerTexts().errors.waitForReply, state: snapshot(caller) }
  const result = undoFile(conversation.id, repo.path, conversation.codingLog, boundedText(body.path, 1000))
  // Even when it stops halfway, what was put back is marked in the record.
  saveConversation(conversation)
  if (result === 'ok') return { ok: true, state: snapshot(caller) }
  const error = result === 'path' ? texts.errors.path : texts.log[result]
  return { ok: false, error, state: snapshot(caller) }
}

/**
 * The files the chat changed, for the review sheet.
 *
 * @param body - `conversationId`
 * @param caller - who asks; another device needs the code
 * @returns one entry per file, none for a chat without a repository
 */
function chatChanges(body: Record<string, unknown>, caller: Caller) {
  // ! It shows what the files hold now, edits made by hand included: not for a device without the code.
  const refused = changeRefused(caller)
  if (refused) return { files: [], error: refused }
  const conversation = getConversation(boundedText(body.conversationId, 80))
  const repo = findRepo(conversation?.repoId)
  if (!conversation?.codingLog || !repo) return { files: [] }
  return { files: codingChanges(conversation.id, repo.path, conversation.codingLog) }
}

/**
 * Has the model read again what a chat changed. ! Like the changes themselves, not for a device without the code.
 *
 * @param body - `conversationId`
 * @param caller - who asks
 * @returns the doubts, or why there are none
 */
function readAgain(body: Record<string, unknown>, caller: Caller): Promise<DiffReview> | DiffReview {
  const refused = changeRefused(caller)
  if (refused) return { doubts: [], error: refused }
  const conversation = getConversation(boundedText(body.conversationId, 80))
  const repo = findRepo(conversation?.repoId)
  if (!conversation?.codingLog || !repo) return { doubts: [] }
  const { id, model, codingLog: log } = conversation
  return reviewChanges({ id, model, log }, repo.path)
}

/**
 * The Coding operations.
 *
 * @returns those handlers
 */
export function codingOps(): Partial<Record<OperationName, Handler>> {
  return {
    leggiRepo: () => repoViews(),

    creaChatCoding: (body, caller) => {
      const repo = findRepo(boundedText(body.repoId, 80))
      if (!repo) return snapshot(caller)
      const conversation = createConversation()
      conversation.repoId = repo.id
      conversation.webSearch = false
      conversation.codingLevel = 'ask'
      saveConversation(conversation)
      return snapshot(caller)
    },

    cambiaRamo: (body, caller) => onRepo(body, caller, (path) => checkout(path, boundedText(body.ramo, 200))),

    nuovoRamo: (body, caller) => onRepo(body, caller, (path) => newBranch(path, boundedText(body.ramo, 200))),

    creaWorktree: (body, caller) => {
      const from = boundedText(body.da, 200)
      const branch = boundedText(body.ramo, 200)
      if (!validBranch(from) || !validBranch(branch))
        return { ok: false, error: computerTexts().coding.header.badName, state: snapshot(caller) }
      return onRepo(body, caller, (path, id) => makeWorktree(path, id, from, branch))
    },

    rimuoviWorktree: (body, caller) => onRepo(body, caller, (_path, id) => dropWorktree(id)),

    decidiCoding: (body, caller) => {
      // Saying no needs no code: it only stops the step.
      const refused = body.scelta === 'no' ? null : changeRefused(caller)
      if (refused) return { ok: false, error: refused, state: snapshot(caller) }
      const ok = answerCard(
        boundedText(body.conversationId, 80),
        boundedText(body.askId, 80),
        body.scelta,
        caller.remoto
      )
      return { ok, state: snapshot(caller) }
    },

    livelloCoding: (body, caller) => setLevel(body, caller),

    annullaCoding: (body, caller) => undoStep(body, caller),

    tornaCoding: (body, caller) => rewindStep(body, caller),

    modificheCoding: (body, caller) => chatChanges(body, caller),

    rileggiModifiche: (body, caller) => readAgain(body, caller),

    annullaFileCoding: (body, caller) => undoFileStep(body, caller)
  }
}

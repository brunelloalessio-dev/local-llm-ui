// What the interface asks of the computer for the Coding mode. Part of `LumeApi`.
import type { DiffReview } from './diffReview'
import type { WorkSave } from './workSave'
import type { CodingChange } from './codingRewind'
import type { CodingChoice, CodingLevel, RepoInstructions, RepoSettings, RepoView } from './coding'
import type { PersistedState } from './types'

/** The answer of a Coding step that may fail: the line to show, and the state. */
export type CodingResult = { ok: boolean; error?: string; state: PersistedState }

/** The Coding operations. The phone has them too; what changes a repository needs the access code there. */
export type CodingApi = {
  /** The repositories, with branch and changes read now. Names only, never paths. */
  leggiRepo: () => Promise<RepoView[]>
  /** Opens a new coding chat on a repository. */
  creaChatCoding: (repoId: string) => Promise<PersistedState>
  /** Moves a repository to another branch, only with nothing changed. */
  cambiaRamo: (repoId: string, ramo: string) => Promise<CodingResult>
  /** Makes a branch from the current one and moves to it. */
  nuovoRamo: (repoId: string, ramo: string) => Promise<CodingResult>
  /** Makes a worktree next to the repository, on a new branch. */
  creaWorktree: (repoId: string, da: string, ramo: string) => Promise<CodingResult>
  /** Takes away a worktree made here, only with nothing changed in it. */
  rimuoviWorktree: (repoId: string) => Promise<CodingResult>
  /** Answers the card of a step. From another device «remember» counts as once. */
  decidiCoding: (conversationId: string, askId: string, scelta: CodingChoice) => Promise<CodingResult>
  /** How much a coding chat may do alone. From another device it only goes down. */
  livelloCoding: (conversationId: string, livello: CodingLevel) => Promise<CodingResult>
  /** Puts a file back as it was before a step. */
  annullaCoding: (conversationId: string, actionId: string) => Promise<CodingResult>
  /** Puts back, from the most recent, the files changed after a step; commands run stay done. */
  tornaCoding: (conversationId: string, actionId: string) => Promise<CodingResult>
  /** Every file the chat changed, from how it was before the chat to how it is now. */
  modificheCoding: (conversationId: string) => Promise<{ files: CodingChange[]; error?: string }>
  /** Has the model read those changes again, looking for mistakes. It writes nothing. */
  rileggiModifiche: (conversationId: string) => Promise<DiffReview>
  /** Puts one of those files back as it was before the chat. */
  annullaFileCoding: (conversationId: string, path: string) => Promise<CodingResult>
  /** Only in the window: picks a folder with the dialog, or forgets a repository. */
  repoFolder?: {
    add: () => Promise<{ ok: boolean; id?: string; error?: string }>
    forget: (repoId: string) => Promise<void>
    /** The notes and the check command of a repository, or null if it is not in the list. */
    settings: (repoId: string) => Promise<RepoSettings | null>
    /** Saves them; false if the repository is not in the list. */
    saveSettings: (repoId: string, notes: string, check: string) => Promise<boolean>
    /** The repository's `AGENTS.md` (or the like) as it would become its notes; null if it has none. */
    instructions: (repoId: string) => Promise<RepoInstructions | null>
    /** Makes those instructions the notes, read again from disk; false if they are gone. */
    useInstructions: (repoId: string) => Promise<boolean>
  }
  /** Only in the window: «Save the work», a commit with a message the model proposes, made by the click. */
  saveWork?: {
    propose: (conversationId: string) => Promise<{ ok: true; save: WorkSave } | { ok: false; error: string }>
    commit: (conversationId: string, files: string[], message: string) => Promise<{ ok: boolean; error?: string }>
  }
}

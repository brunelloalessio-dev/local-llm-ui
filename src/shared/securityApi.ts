// What the window of the computer can ask about locking and encrypting. Only through IPC: no other device reaches it.
import type { EncryptionResult, EncryptionStatus, NewPhrase } from './encryption'
import type { LockState } from './lock'

/** The lock with Touch ID and the encryption of the chats, as `window.lume` offers them. */
export type SecurityApi = {
  /** The lock with Touch ID: only the window of the computer, never the network. */
  lock?: {
    state: () => Promise<LockState>
    unlock: () => Promise<boolean>
    lockNow: () => Promise<void>
    onChange: (callback: (locked: boolean) => void) => () => void
  }
  /** Encryption of the chats: only the window of the computer reaches it, never the network. */
  encryption: {
    status: () => Promise<EncryptionStatus>
    newPhrase: () => Promise<NewPhrase>
    enable: (answers: [string, string]) => Promise<EncryptionResult>
    usePhrase: (phrase: string) => Promise<EncryptionResult>
    showPhrase: () => Promise<string[] | null>
    disable: () => Promise<EncryptionResult>
    openPasswords: () => Promise<boolean>
  }
}

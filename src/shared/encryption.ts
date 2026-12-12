// The shapes of the encryption of the chats, shared by the computer and the window.

/**
 * A file encrypted by Fioca (see `main/storage/sealing.ts`): dati.json, its copies and the copies of
 * the chats when encryption is on. `chiave` names the key, so a file of another key is told apart
 * from a damaged one.
 */
export type SealedFile = {
  cifrato: 'fioca-aes-256-gcm'
  v: 2
  chiave: string
  nonce: string
  tag: string
  dati: string
}

/**
 * Where the encryption of the chats stands, for Settings › Data.
 * `available` is false where the system has no keychain (Linux without one); `locked` means the chats
 * on disk are encrypted and this computer does not have their key: only the phrase opens them.
 */
export type EncryptionStatus = { available: boolean; on: boolean; locked: boolean }

/** A new recovery phrase, shown before encrypting, and the two words to write again. */
export type NewPhrase = { words: string[]; check: [number, number] }

/** How an encryption step went: done, or the reason in the words of the computer. */
export type EncryptionResult = { ok: true } | { ok: false; errore: string }

/**
 * The password of a locked PDF, on its way from who types it to who opens the file. Logic only, for the page and for
 * the main process. ! It is used and forgotten: never on disk, in a chat, in the log or in what the model reads.
 */

/** Asks for the password. `wrong` is true when the one before did not open the file; null means «leave it». */
export type AskPassword = (wrong: boolean) => Promise<string | null>

/** A loading of pdf.js, which types what it calls for a locked file only as «a function». */
type LockedLoading = { onPassword?: unknown }
/** What pdf.js gives to answer with: a password, or an error to give up. */
type Give = (password: string | Error) => void

/** How pdf.js says that a password was given and is wrong (`PasswordResponses.INCORRECT_PASSWORD`). */
const WRONG = 2

/** What the window is asked, when it is the main process that opens the file. */
export type PasswordQuestion = { id: string; name: string; wrong: boolean }

/** Only in the window: the questions of the main process, and their answer. */
export type PdfPasswordApi = {
  onAsk: (listener: (question: PasswordQuestion) => void) => () => void
  answer: (id: string, password: string | null) => Promise<void>
}

/**
 * Lets a PDF ask for its password while it opens.
 *
 * @param loading - what `getDocument` gave
 * @param ask - asks whoever is there
 */
export function askWhenLocked(loading: LockedLoading, ask: AskPassword): void {
  loading.onPassword = (give: Give, reason: number) => {
    const leave = () => give(new Error('locked'))
    ask(reason === WRONG).then((password) => (password === null ? leave() : give(password)), leave)
  }
}

/**
 * Whether a PDF did not open because of its password.
 *
 * @param error - what the opening threw
 * @returns true for a locked file, not for a broken one
 */
export const isLockedPdf = (error: unknown): boolean => error instanceof Error && error.name === 'PasswordException'

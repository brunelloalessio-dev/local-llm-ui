// What the interface asks of the computer for the cards under an answer. Part of `LumeApi`.
import type { RemindOutcome } from './deadlines'
import type { BundlePick } from './bundle'
import type { Purchase } from './warranty'
import type { ReminderAsked } from './answerReminder'
import type { MinutesDecision } from './minutes'
import type { PaperDecision } from './paper'
import type { Letter } from './letter'
import type { MailDraft } from './mailDraft'
import type { PatchChoice } from './patch'
import type { PdfEdit } from './pdfCard'
import type { RevisionDecision } from './revision'
import type { TodayCard } from './studyReview'
import type { AutomationResult } from './types'

/** Answers to the cards a model can draw under its answer. Each gives back the state, as the other cards do. */
export type CardApi = {
  /** Cancels a timer still running. */
  annullaTimer: (conversationId: string, messageId: string) => Promise<AutomationResult>
  /** Starts a timer from a step of a recipe, on a line of its own in the chat. */
  avviaTimer: (conversationId: string, minutes: number, text: string) => Promise<AutomationResult>
  /** Answers the card of a proposed Calendar event: add it or drop it. */
  decidiEvento: (
    conversationId: string,
    messageId: string,
    scelta: 'aggiungi' | 'no',
    repeat?: string,
    /** Minutes before the start, as on the card's menu; `none` for no alert. */
    alert?: string,
    /** The calendar, or reminder list, picked on the card; missing for the default one. */
    calendarId?: string,
    /** On a card with more than one event, the ticked ones with their repetition (`eventPicksText`). */
    events?: string,
    /** On a card that can go either way: `reminder` or `event`. */
    kind?: string
  ) => Promise<AutomationResult>
  decidiPiano: (conversationId: string, messageId: string, scelta: 'vai' | 'no') => Promise<AutomationResult>
  /** The study cards of today from all the chats, each with the days it stays away if known. */
  carteDiOggi: () => Promise<(TodayCard & { days: number })[]>
  /** Sets the day of the exam for the cards of a chat; empty takes it away. */
  dataEsame: (conversationId: string, giorno: string) => Promise<AutomationResult>
  /** Remembers whether a study card was known: it decides when it comes back. */
  rispondiCarta: (
    conversationId: string,
    messageId: string,
    indice: number,
    saputa: boolean
  ) => Promise<AutomationResult>
  /** The same as pages before 3.7.0 send it: the indexes of the missed cards, as `1,4`. */
  segnaStudio: (
    conversationId: string,
    messageId: string,
    mancate: string,
    sbagliata?: string
  ) => Promise<AutomationResult>
  /** Decides one change of a revised text (`indice` -1 for all of them). Writes nothing outside the chat. */
  decidiRevisione: (
    conversationId: string,
    messageId: string,
    indice: number,
    scelta: RevisionDecision
  ) => Promise<AutomationResult>
  /** Runs, or drops, the script of a card. Only in the window: never from another device. */
  runCode?: (conversationId: string, messageId: string, choice: 'esegui' | 'no') => Promise<AutomationResult>
  /** Answers the card «Add to the list»: the things it proposed go in, or the card is dropped. */
  decidiLista: (conversationId: string, messageId: string, scelta: 'aggiungi' | 'no') => Promise<AutomationResult>
  /** Answers the card of a warranty: the receipt goes in the project, or with null the card is dropped. */
  decidiGaranzia: (
    conversationId: string,
    messageId: string,
    purchase: (Purchase & { projectId: string }) | null
  ) => Promise<AutomationResult>
  /** The card of a photographed paper: puts it in a project, or adds the reminder shown on it. */
  decidiCarta: (conversationId: string, messageId: string, decision: PaperDecision) => Promise<AutomationResult>
  /** The card of a meeting: puts its ticked tasks in the list, or in the Reminders some days before. */
  decidiVerbale: (conversationId: string, messageId: string, decision: MinutesDecision) => Promise<AutomationResult>
  /** The card of «Do it all»: does the ticked things, with their corrections; none drops the card. */
  decidiTutto: (conversationId: string, messageId: string, decision: BundlePick[]) => Promise<AutomationResult>
  /** Adds the reminder shown under an answer. Called only by the click on «Add». */
  ricordaRisposta: (conversationId: string, messageId: string, reminder: ReminderAsked) => Promise<RemindOutcome>
  /** Ticks or unticks one thing of a list, from any device. */
  spuntaLista: (listId: string, itemId: string, fatto: boolean) => Promise<AutomationResult>
  /** Adds a thing written by hand to a list, making it if needed. */
  aggiungiLista: (nome: string, testo: string) => Promise<AutomationResult>
  /** Adds several things to a list at once, making it if needed; those in `instead` still to do go. */
  mettiInLista: (nome: string, cose: string[], instead?: string[]) => Promise<AutomationResult>
  /** Puts every ticked thing of a list back to do. */
  rimettiLista: (listId: string) => Promise<AutomationResult>
  /** Takes away the ticked things of a list. */
  togliFatteLista: (listId: string) => Promise<AutomationResult>
  /** Applies, undoes or drops the changes of a card. Only in the window: never from another device. */
  decidePatch?: (conversationId: string, messageId: string, choice: PatchChoice) => Promise<AutomationResult>
  /**
   * Saves the PDF of a card as a new file, where the person says, or drops the card. Only in the window. `edit` is
   * the card as it is on screen. `canceled` when the person closed the save dialog: the card stays.
   */
  decidePdf?: (
    conversationId: string,
    messageId: string,
    choice: 'salva' | 'no',
    edit?: PdfEdit
  ) => Promise<AutomationResult & { canceled?: boolean }>
  /** Prints a letter to PDF: the file in base64. The signature is a PNG data URL, and only the window has one. */
  pdfLettera: (letter: Letter, signature?: string) => Promise<{ ok: boolean; pdf?: string; errore?: string }>
  /** Opens a draft in the computer's mail program; Fioca never sends it. Only in the window. */
  openMail?: (draft: MailDraft) => Promise<'opened' | 'pasted' | 'failed'>
  /** The drawn signature kept on this computer for the next PDF. Only in the window. */
  signature?: {
    read: () => Promise<string | null>
    /** False when the computer cannot lock it: then it is not kept. */
    keep: (image: string) => Promise<boolean>
    forget: () => Promise<void>
  }
  /** Name and address kept on this computer for the next letter. Only in the window. */
  sender?: {
    read: () => Promise<string | null>
    /** False when the computer cannot lock it: then it is not kept. */
    keep: (sender: string) => Promise<boolean>
    forget: () => Promise<void>
  }
}

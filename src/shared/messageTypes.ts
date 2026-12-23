// A message of a chat: as shown on screen, and as sent to the model. Part of `types.ts`, which re-exports it.
import type { TraceName } from './traceName'
import type { RecurringSpending } from './recurring'
import type { SheetChart } from './sheetChart'
import type { ContractCheck } from './contract'
import type { Bundle } from './bundle'
import type { Minutes } from './minutes'
import type { PaperCard } from './paper'
import type { PhotoTable } from './photoTable'
import type { WarrantyCard } from './warranty'
import type { BillsFound } from './billsCompare'
import type { Exercise } from './exercise'
import type { StudyCard } from './studyCards'
import type { StudyDue, StudyMemory } from './studyReview'
import type { CodingAsk } from './coding'
import type { TimerOnMessage } from './timer'
import type { CodeOnMessage } from './codeRun'
import type { PatchOnMessage } from './patch'
import type { PdfOnMessage } from './pdfCard'
import type { RevisionOnMessage } from './revision'
import type { ProposalOnMessage } from './automationProposal'
import type { EventOnMessage } from './calendarEvent'
import type { McpAsk } from './mcp'
import type { ReplyPlan } from './plan'
import type { FeedbackReason } from './feedback'
import type { Attachment } from './types'
import type { ReplySpeed } from './speed'
import type { CitedPage } from './documentCitations'
import type { ChoiceQuestion } from './choiceQuestion'
import type { ListProposal } from './tickList'
import type { WritingOnMessage } from './writing'

/** One tool step shown above an answer: a search, a page read or a calculation. */
export type ToolTrace = {
  id: string
  name: TraceName
  label: string
  detail: string
  sources?: { title: string; url: string }[]
  /** A search in the project documents: the pages it found, so «[pagina N]» in the answer opens the right one. */
  pages?: CitedPage[]
  /** The search or the reading did not work. Older chats do not have it: see `workSummary`. */
  failed?: boolean
}

/** An answer already replaced by redo. Two are kept, plus the one in the chat. */
export type ReplyVersion = {
  content: string
  thinking?: string
  traces?: ToolTrace[]
  plan?: ReplyPlan
  ragionato?: number
  error?: string
  /** Model that wrote it. */
  modello?: string
  /** The language it was translated into by «Traduci». ! Stored on disk and sent: the name does not change. */
  translatedTo?: string
  /** The answer said a file was changed, and that turn wrote none. */
  unwritten?: true
  /** Numbers and dates of the answer that its document does not hold. */
  unchecked?: string[]
}

/** A message as shown on screen. */
export type UiMessage = {
  id: string
  role: 'user' | 'assistant'
  /** When it was sent, in milliseconds since 1970. Missing on messages written before it was kept. */
  at?: number
  content: string
  /** JPEG or PNG as a data URL, already shrunk. The first of `images`, kept for chats saved earlier. */
  image?: string
  /** Up to four photos on the same message. */
  images?: string[]
  /** Text extracted from a PDF or a text file, on this message only. */
  documento?: Attachment
  /** Up to four documents on the same message. The first is also in `documento`. */
  documenti?: Attachment[]
  thinking?: string
  traces?: ToolTrace[]
  /** Steps the model wrote for this answer, ticked while it worked. */
  plan?: ReplyPlan
  /** Seconds spent reasoning, for the line above the answer. */
  ragionato?: number
  /** How fast the last round was written, shown inside the steps. */
  speed?: ReplySpeed
  error?: string
  /** The answer was cut short and can be carried on: by Stop, by the limit of rounds, or by an error. */
  paused?: 'stopped' | 'limit' | 'error'
  /** Three possible follow-ups, on the last answer. */
  seguiti?: string[]
  /** Facts proposed for memory, and what was decided about them. */
  memoria?: {
    righe: string[]
    /** Lines to rewrite and lines to take away, when the model proposed more than new notes. */
    change?: { from: string; to: string }[]
    remove?: string[]
    stato: 'proposta' | 'tenuta' | 'scartata'
  }
  /** An automation the model proposed in this answer, and what was decided. */
  automazione?: ProposalOnMessage
  /** An event the model proposed for the Calendar in this answer, and what was decided. */
  calendarEvent?: EventOnMessage
  /**
   * The events after the first, when the answer proposed more than one, all of the same kind (events or
   * reminders). The first stays in `calendarEvent`, so a page older than the list still shows it.
   */
  moreEvents?: EventOnMessage[]
  /** A timer the model set in this answer. */
  timer?: TimerOnMessage
  /** A script the model proposed to run in this answer, and what came out. */
  codeRun?: CodeOnMessage
  /** Changes to files the model proposed in this answer, and what was decided. */
  patch?: PatchOnMessage
  /** A PDF the model proposed to make from the attached ones, and what was decided. */
  pdf?: PdfOnMessage
  /** A revised text the model proposed in this answer, and what was decided for each change. */
  revision?: RevisionOnMessage
  /** The text open beside the chat with this message, or the one this answer proposed changes to. */
  writing?: WritingOnMessage
  /** Things the model proposed for a list to tick; they go in only with the click. */
  listProposal?: ListProposal
  /** A question the model asked with buttons; a tap sends the choice as the next message. */
  choice?: ChoiceQuestion
  /** Study cards the model drew from a document in this answer. */
  studyCards?: StudyCard[]
  /** The charges that come back in a bank statement, found by the program. */
  recurring?: RecurringSpending
  /** The charts Fioca drew from a spreadsheet, with the rows behind each bar. */
  sheetCharts?: SheetChart[]
  /** This answer is the message that replies to a voice note, to copy. */
  voiceReply?: true
  /** Something bought, read from its receipt, to keep in a project with its warranty. */
  warranty?: WarrantyCard
  /** What a contract says, each thing with its words and its page. */
  contract?: ContractCheck
  /** A letter or a bill photographed: what it says, by when and what to do. */
  paper?: PaperCard
  /** Everything a request needs, to confirm with one click, and what became of each thing. */
  bundle?: Bundle
  /** What a meeting decided and left to do. */
  minutes?: Minutes
  /** An exercise photographed, with its hints: the result stays hidden until it is asked for. */
  exercise?: Exercise
  /** A table photographed, to open as a sheet, with the cells to check. */
  photoTable?: PhotoTable
  /** The bills of light and gas side by side, read and compared by the program. */
  bills?: BillsFound
  /**
   * Indexes of the cards marked «review again». Saved on the message, so they come back with the
   * chat and with its copies.
   */
  studyMissed?: number[]
  /** When each missed card came back (1, 3, 7 days), before 3.7.0. Read still: it becomes `studyPlan` one card at a time. */
  studyDue?: StudyDue[]
  /** What is remembered of each card answered, to know when it comes back. Saved on the message with the copies. */
  studyPlan?: StudyMemory[]
  /** A call to an external program waiting for a yes, while the answer is being written. */
  toolAsk?: McpAsk
  /** A step of a coding chat waiting for a yes: a file to write or a command to run. */
  codingAsk?: CodingAsk
  /** Earlier answers to the same turn, most recent last. */
  versioni?: ReplyVersion[]
  /** The language this answer was translated into by «Traduci»: it can be set beside the original. */
  translatedTo?: string
  /** The answer said a file was changed, and this turn wrote none. Coding chats only. */
  unwritten?: true
  /** Numbers and dates of the answer that its document does not hold. */
  unchecked?: string[]
  /** Model that wrote the answer. */
  modello?: string
  /** What the person thought of this answer; kept only on this computer, never sent anywhere. */
  feedback?: 'good' | 'bad'
  /** Why an answer marked `bad` was not good, if the person said it. Only with `feedback: 'bad'`. */
  feedbackReason?: FeedbackReason
  /** A bookmark: the person marked this message to find it again from any chat. */
  starred?: boolean
  /** The procedure the user chose with this message (user messages only). */
  procedure?: { id: string; nome: string }
}

/** A tool call as the model asks for it, in Ollama's format. */
export type OllamaToolCall = {
  id?: string
  function: {
    name: string
    arguments: Record<string, unknown>
  }
}

/** A turn as sent to the model: the `transcript`, as opposed to what is on screen. */
export type OllamaMessage = {
  role: 'user' | 'assistant' | 'tool'
  content: string
  thinking?: string
  tool_calls?: OllamaToolCall[]
  tool_name?: string
  /** Base64 without prefix, only on the last message that has a photo. */
  images?: string[]
  /** Internal message (a nudge): it goes to the model, not into the chat. */
  hidden?: boolean
  /** When it was written (HH:MM). It goes to the model at the end of the message. */
  ora?: string
  /** On a `cerca_ricordi` result: it holds pieces of this same chat only, nothing read elsewhere. */
  ownChat?: boolean
}

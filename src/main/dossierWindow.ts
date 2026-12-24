// The dossier of a project: what is known of its documents, and the reading of a new one with the model.
// ! Only the window asks (IPC), never `operations.ts`: like the texts of the documents, what they say does not travel.
import { randomUUID } from 'crypto'
import { ipcMain } from 'electron'
import type { DossierData, DossierProblem } from '../shared/dossier'
import { factsRead, FACTS_SCHEMA, FACTS_SYSTEM, joinedFacts } from '../shared/documentFactsRead'
import type { DocumentFacts } from '../shared/documentFacts'
import { documentBudget, partSize, splitIntoParts } from '../shared/documentParts'
import {
  CALL_TEXT_MAX,
  DOCUMENT_NAME_MAX,
  DOSSIER_PARTS_MAX,
  DOSSIER_TIMEOUT_MS,
  PROJECT_DOCUMENTS_MAX
} from '../shared/limits'
import { callFacts, type CallFacts } from '../shared/phoneCall'
import { newDocumentName, type ProjectDocument } from '../shared/projectDocuments'
import type { Settings } from '../shared/types'
import { boundedText, isText, oneLine } from '../shared/validate'
import { replyInProgress } from './chat'
import { externalDestination } from './computerFiles'
import { listedDeadlines } from './deadlinesWindow'
import { askOnce } from './ollama'
import { projectDocuments, saveProjectDocuments } from './projectDocuments'
import { knownProject } from './projectPhotos'
import { isLocked } from './storage/dataKey'
import { getSettings } from './store'
import { publish } from './eventStream'
import { computerTexts } from './language'

/** Whether a document is being read: one at a time, whatever the window asks. */
let reading = false

/**
 * What is known of the documents of a project.
 *
 * @param projectIdValue - the project, not trusted
 * @returns the documents without their text, and their deadlines
 */
function dossierData(projectIdValue: unknown): DossierData {
  const projectId = knownProject(projectIdValue)
  if (!projectId) return { documents: [], deadlines: [] }
  return {
    documents: projectDocuments(projectId).map(({ name, addedAt, place, facts }) => ({
      name,
      addedAt,
      ...(place && { place }),
      ...(facts && { facts })
    })),
    // Without those the person took away because they were wrong.
    deadlines: listedDeadlines().filter((item) => item.projectId === projectId)
  }
}

/** Asks the model about one document. @returns its facts, or why there are none */
async function read(
  { text }: ProjectDocument,
  settings: Settings,
  model: string
): Promise<DocumentFacts | DossierProblem> {
  const parts = splitIntoParts(text, partSize(documentBudget(settings.numCtx))).slice(0, DOSSIER_PARTS_MAX)
  const found: DocumentFacts[] = []
  for (const part of parts) {
    const raw = await askOnce(
      settings,
      model,
      FACTS_SYSTEM,
      part,
      AbortSignal.timeout(DOSSIER_TIMEOUT_MS),
      FACTS_SCHEMA
    ).catch(() => '')
    // Nothing at all is a model that is off.
    if (!raw.trim()) return 'model'
    const facts = factsRead(raw, text)
    // ! Half a document kept as read would leave its spending out, and nobody would know.
    if (!facts) return 'unread'
    found.push(facts)
  }
  return joinedFacts(found)
}

/**
 * Reads one document for the dossier, and keeps what it says beside its text.
 *
 * ! Only with a model on this computer, and never while an answer is being written: the model does one thing at a time.
 *
 * @param projectIdValue - the project, not trusted
 * @param nameValue - the document, not trusted
 * @returns why it was not read, or undefined
 */
async function learn(projectIdValue: unknown, nameValue: unknown): Promise<DossierProblem | undefined> {
  const projectId = knownProject(projectIdValue)
  const name = oneLine(nameValue, DOCUMENT_NAME_MAX)
  const document = projectId && !isLocked() && projectDocuments(projectId).find((doc) => doc.name === name)
  if (!document) return 'gone'
  if (reading || replyInProgress()) return 'busy'
  reading = true
  try {
    const settings = getSettings()
    const model = settings.quaderni.find(({ id }) => id === projectId)?.model || settings.defaultModel
    if (await externalDestination(model)) return 'online'
    const facts = await read(document, settings, model)
    if (isText(facts)) return facts
    // ! Looked at again after the wait: the document may have been removed, or replaced by a new version.
    if (isLocked()) return 'gone'
    const now = projectDocuments(projectId)
    if (!now.some((doc) => doc.id === document.id && doc.text === document.text)) return 'gone'
    saveProjectDocuments(
      projectId,
      now.map((doc) => (doc.id === document.id ? { ...doc, facts } : doc))
    )
    return undefined
  } finally {
    reading = false
  }
}

ipcMain.handle('dossier:read', (_event, projectId: unknown) => dossierData(projectId))
ipcMain.handle('dossier:learn', async (_event, projectId: unknown, name: unknown) => {
  const problem = await learn(projectId, name)
  return { ...dossierData(projectId), ...(problem && { problem }) }
})

ipcMain.handle('dossier:call-facts', (_event, projectId: unknown): CallFacts => {
  const id = knownProject(projectId)
  return id ? callFacts(projectDocuments(id)) : { firm: '' }
})

// ! Only the window: the sheet becomes a document of the project, with no facts to read and no sum to count.
ipcMain.handle('dossier:keep-call', (_event, projectId: unknown, value: unknown): boolean => {
  const id = knownProject(projectId)
  const text = boundedText(value, CALL_TEXT_MAX).trim()
  if (!id || !text || isLocked()) return false
  const documents = projectDocuments(id)
  if (documents.length >= PROJECT_DOCUMENTS_MAX) return false
  const words = computerTexts()
  const day = new Date().toLocaleDateString(words.week.deadlines.locale)
  const name = newDocumentName(
    words.dossier.call.name(day.replace(/\//g, '-')),
    documents.map((doc) => doc.name)
  )
  saveProjectDocuments(id, [
    ...documents,
    {
      id: randomUUID(),
      name,
      text,
      addedAt: Date.now(),
      facts: { kind: 'other', days: [], sums: [], people: [] }
    }
  ])
  publish({ type: 'cambiato' })
  return true
})

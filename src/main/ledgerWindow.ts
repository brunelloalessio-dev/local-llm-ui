// The ledger of what was spent and bought: what is already known of the documents of every project, put in one list.
// ! Only the window asks (IPC), never `operations.ts`: what the documents say does not travel. No model is used here.
import { ipcMain } from 'electron'
import { documentWarranty } from '../shared/deadlines'
import { amountsIn } from '../shared/doubleReading'
import type { LedgerDocument } from '../shared/ledger'
import { isSheetFile } from '../shared/sheetSum'
import { projectDocuments } from './projectDocuments'
import { getSettings } from './store'

/** A spreadsheet or a book is not the paper of something bought: nobody is asked to have it read for this. */
const isPaper = (name: string, text: string): boolean => !/\.epub$/i.test(name) && !isSheetFile(name, text)

/** @returns every document of every project, without its text */
const ledgerDocuments = (): LedgerDocument[] =>
  getSettings().quaderni.flatMap(({ id, nome }) =>
    projectDocuments(id).map(({ name, text, facts }): LedgerDocument => {
      const paper = isPaper(name, text)
      const warranty = paper ? documentWarranty(text) : null
      return {
        projectId: id,
        project: nome,
        name,
        ...(facts && { facts }),
        ...(warranty && { warranty }),
        ...(!facts && paper && amountsIn(text).size > 0 && { money: true as const })
      }
    })
  )

ipcMain.handle('ledger:read', ledgerDocuments)

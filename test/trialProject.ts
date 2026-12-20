// Not a test file: the fake project of the tool trial. A policy and a spreadsheet, invented, in
// `test/fixtures/trial-project/`, saved as the documents of `TRIAL_PROJECT` so that the trial offers the
// tools that search them and add up their columns.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { saveProjectDocuments } from '../src/main/projectDocuments'
import { TRIAL_PROJECT } from '../src/main/modelTrial'

// ! `fileURLToPath`, not `.pathname`: on Windows that gives `/D:/a/…` and the folder is not found.
const FOLDER = fileURLToPath(new URL('./fixtures/trial-project/', import.meta.url))

/** Saves the trial's documents in the project. Called once before the trial, and before measuring its tools. */
export function saveTrialProject(): void {
  saveProjectDocuments(
    TRIAL_PROJECT,
    readdirSync(FOLDER).map((name, index) => ({
      id: `trial-${index}`,
      name,
      text: readFileSync(join(FOLDER, name), 'utf8'),
      addedAt: 1
    }))
  )
}

/** Empties the project again, so that another test of the same process does not find it. */
export function dropTrialProject(): void {
  saveProjectDocuments(TRIAL_PROJECT, [])
}

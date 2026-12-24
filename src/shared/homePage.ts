/**
 * «Se non ci sono io» (127), the first step: one page for who stays at home, with whom to call, what falls due and which
 * contracts there are, from the dossiers of all the projects. Each line says its document. Logic only, without a model.
 */
import { dayWords } from './deadlines'
import type { Dossier, DossierDay } from './dossier'
import { localDay } from './dayKey'
import type { Testi } from './lingue/index'
import type { PaperPage, PaperPart } from './paperPage'

/** A project with its dossier. */
export type HomeProject = { name: string; dossier: Dossier }

/**
 * @param projects - every project with its dossier
 * @param words - the texts, today and the names of the days
 * @returns the page, or null when the documents say none of these things yet
 */
export function homePage(
  projects: HomeProject[],
  { testi, now, nameOf }: { testi: Testi; now: Date; nameOf: (day: DossierDay) => string }
): PaperPage | null {
  const words = testi.dossier
  const home = words.home
  const today = localDay(now)
  const from = (project: string, document: string, page: number | null = null) =>
    [project, document && `${document}${page === null ? '' : `, ${words.page(page)}`}`].filter(Boolean).join(' · ')
  const people = projects.flatMap(({ name, dossier }) =>
    dossier.people.map((one) => [one.name, one.phone, one.email, from(name, one.document, one.page)])
  )
  const days = projects
    .flatMap(({ name, dossier }) =>
      dossier.days.filter(({ day }) => day >= today).map((one) => ({ one, project: name }))
    )
    .sort((a, b) => a.one.day.localeCompare(b.one.day))
    .map(({ one, project }) => [
      dayWords(one.day, testi.week.deadlines.locale, now),
      nameOf(one),
      from(project, one.document, one.page)
    ])
  const contracts = projects.flatMap(({ name, dossier }) =>
    dossier.documents
      .filter(({ kind }) => kind === 'policy' || kind === 'contract')
      .flatMap(({ kind, names }) =>
        names.map((document) => [words.kinds[kind], from(name, document), dossier.places[document] ?? ''])
      )
  )
  /** A part with its heading, when it has lines. */
  const table = (title: string, rows: string[][]): PaperPart[] =>
    // The first row of a table is its heading: here every line is a thing, and the title stands above.
    rows.length
      ? [
          { kind: 'heading', text: title },
          { kind: 'table', rows: [rows[0].map(() => ' '), ...rows] }
        ]
      : []
  const parts = [...table(home.call, people), ...table(home.due, days), ...table(home.contracts, contracts)]
  return parts.length ? { title: home.title, note: home.note, parts } : null
}

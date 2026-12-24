import { dayWords, daysTo } from '../../../../shared/deadlines'
import type { Dossier, DossierDay } from '../../../../shared/dossier'
import { eurosText } from '../../../../shared/expenses'
import type { Testi } from '../../../../shared/lingue/index'
import { titledTable, type PaperPage } from '../../../../shared/paperPage'

/**
 * The dossier for paper: the answers on top, then a table for each part.
 *
 * @param name - the project
 * @param dossier - the page on screen
 * @param words - the texts, the language of the money, today and the names of the days
 * @returns what is printed
 */
export function dossierPage(
  name: string,
  dossier: Dossier,
  { testi, language, now, nameOf }: { testi: Testi; language: string; now: Date; nameOf: (day: DossierDay) => string }
): PaperPage {
  const words = testi.dossier
  const say = (day: string) => (day ? dayWords(day, testi.week.deadlines.locale, now) : words.noDay)
  const from = ({ document, page }: { document: string; page: number | null }) =>
    `${document}${page === null ? '' : `, ${words.page(page)}`}`
  const { cover, spent, sums } = dossier
  const top = [
    cover &&
      `${(daysTo(cover.day, now) < 0 ? words.untilPast : words.until)(words.covers[cover.of])} ${say(cover.day)}`,
    sums.length > 0 && `${words.spent(spent.year)}: ${eurosText(spent.cents, language)}`
  ].filter(Boolean)
  return {
    title: name,
    note: top.join(' · ') || undefined,
    parts: [
      ...titledTable(
        words.days,
        dossier.days.map((day) => [say(day.day), nameOf(day), from(day)])
      ),
      ...titledTable(
        words.sums,
        sums.map((sum) => [say(sum.day), sum.what, eurosText(sum.cents, language), from(sum)])
      ),
      ...titledTable(
        words.people,
        dossier.people.map(({ name: who, phone, email }) => [who, phone, email])
      ),
      ...titledTable(
        words.documents,
        dossier.documents.flatMap(({ kind, names }) =>
          names.map((name) => [words.kinds[kind], [name, dossier.places[name]].filter(Boolean).join(' · ')])
        )
      )
    ]
  }
}

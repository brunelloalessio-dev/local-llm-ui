import { localDay } from '../../../../shared/dayKey'
import { sameDayBefore, type DiaryPage } from '../../../../shared/diary'
import { useLanguage } from '../../language'

/**
 * «Un mese fa, un anno fa» (132): what was written the same day then, above the pages.
 *
 * @param props.pages every page
 * @returns the pages found, or nothing
 */
export function DiaryMemories({ pages }: { pages: DiaryPage[] }) {
  const words = useLanguage().testi.diary
  return (
    <>
      {sameDayBefore(pages, localDay()).map(({ ago, page }) => (
        <section key={ago} aria-label={words.ago[ago]} className="rounded-xl border border-white/10 p-3">
          <h3 className="text-xs text-white/70">{words.ago[ago]}</h3>
          <p className="mt-1 line-clamp-4 whitespace-pre-wrap">{page.text}</p>
        </section>
      ))}
    </>
  )
}

import { CloseSheetContext } from '../components/common/closeSheet'
import { ReviewSheet } from '../components/review/ReviewSheet'
import { showReview, useOpenBook } from '../components/review/reviewStore'

/**
 * The review of a book over the chat, when one is open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function ReviewOverlay() {
  const book = useOpenBook()
  if (!book) return null
  return (
    <CloseSheetContext.Provider value={() => showReview(null)}>
      <ReviewSheet key={`${book.projectId}/${book.name}`} book={book} />
    </CloseSheetContext.Provider>
  )
}

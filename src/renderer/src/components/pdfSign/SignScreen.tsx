import { useLanguage } from '../../language'
import { usePdfCardState } from '../chat/usePdfCard'
import { usePdfFiles } from '../chat/usePdfFiles'
import { ViewerFrame } from '../viewer/ViewerFrame'
import { SignaturePad } from './SignaturePad'
import { SignPage } from './SignPage'

/**
 * The whole window for signing: first the sheet to draw the signature on, then the page to put it on.
 *
 * @param props.place the page of the card it is open on
 * @returns the window
 */
export function SignScreen({ place }: { place: number }) {
  const words = useLanguage().testi.pdf.sign
  const { card, pages, stamps } = usePdfCardState()
  const files = usePdfFiles(card.sources)
  return (
    <ViewerFrame title={words.title} onClose={() => stamps.show(null)}>
      {stamps.picture ? (
        <SignPage key={place} place={place} art={files?.[pages[place].source] ?? null} />
      ) : (
        <SignaturePad
          kept={stamps.isKept}
          onUse={(picture, { kept, refused }) => {
            stamps.setKeptNote(refused)
            stamps.setIsKept(kept)
            stamps.usePicture(picture)
          }}
        />
      )}
    </ViewerFrame>
  )
}

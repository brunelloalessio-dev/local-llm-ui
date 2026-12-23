import { cloneElement, type DragEvent, type ReactElement, type ButtonHTMLAttributes } from 'react'
import { useLanguage } from '../../language'
import { Hint } from './Hint'

/**
 * Lets a download button be dragged to a folder or a mail, and says so in its tooltip. Only the window of the
 * computer can: elsewhere it shows the button alone, which only downloads.
 *
 * @param props.name the name of the file
 * @param props.content gives the text or the bytes when the drag starts; null while there is nothing to drag
 * @param props.children the button
 * @returns the button with its tooltip
 * @example <DragHint name="a.docx" content={() => bytes}><button onClick={save}>Word</button></DragHint>
 */
export function DragHint({
  name,
  content,
  children
}: {
  name: string
  content: () => string | Uint8Array | null
  children: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>
}) {
  const words = useLanguage().testi.chat
  const start = window.lume.dragOut
  if (!start) return children
  /** Hands the file to the computer, which starts the drag. */
  const onDragStart = (event: DragEvent) => {
    // ! The computer starts its own drag: the page's one would carry only the text of the button.
    event.preventDefault()
    const file = content()
    if (file !== null) start(name, file)
  }
  return <Hint text={words.dragHint}>{cloneElement(children, { draggable: true, onDragStart })}</Hint>
}

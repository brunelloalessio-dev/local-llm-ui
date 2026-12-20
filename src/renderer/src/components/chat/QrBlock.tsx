import { parseQrBlock } from '../../../../shared/qrBlock'
import { useLanguage } from '../../language'
import { QrCode } from '../phone/QrCode'
import { CodeBlock } from './CodeBlock'

/**
 * A «qr» block of an answer drawn as a code a phone camera reads: a link, a text or a Wi-Fi network, with
 * what it holds written under it. When the block cannot be read it stays plain code.
 *
 * @param props.code the JSON the model wrote
 * @returns the code and its caption, or the plain block
 */
export function QrBlock({ code }: { code: string }) {
  const words = useLanguage().testi.chat
  const block = parseQrBlock(code)
  if (!block) return <CodeBlock code={code} lang="json" />
  const caption = block.wifi ? words.qrWifi(block.title) : block.title
  return (
    <figure className="not-prose my-3 flex max-w-[16rem] flex-col gap-2">
      <QrCode text={block.content} label={words.qrLabel(caption)} />
      <figcaption className="selezionabile break-words text-sm text-white/70">{caption}</figcaption>
    </figure>
  )
}

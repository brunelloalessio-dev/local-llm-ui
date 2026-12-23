import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { inFours, type PagoPaNotice } from '../../../../shared/pagoPa'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { copyText } from './share'

/**
 * The codes of a pagoPA notice, read from its QR code: to be copied in the bank's page or app. Nothing is paid here.
 *
 * @param props.notice the notice
 * @returns where the sum comes from, the notice code with its copy button, and who is paid
 */
export function PaperNotice({ notice }: { notice: PagoPaNotice }) {
  const words = useLanguage().testi.paper.notice
  const [copied, setCopied] = useState(false)
  const label = copied ? words.copied : words.copy
  // «Copied» goes back to the normal label after a moment.
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(timer)
  }, [copied])
  return (
    <div className="mt-1 text-sm">
      <p className="text-xs text-white/70">{words.exact}</p>
      <div className="mt-3 flex items-center gap-2">
        <p className="min-w-0 flex-1">
          <span className="block text-xs text-white/70">{words.code}</span>
          {inFours(notice.code)}
        </p>
        <Hint text={label}>
          <button
            type="button"
            className="btn-icon"
            aria-label={label}
            // Without the spaces: a form for payments may refuse them.
            onClick={() => setCopied(copyText(notice.code))}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        </Hint>
      </div>
      <p className="mt-3">
        <span className="block text-xs text-white/70">{words.creditor}</span>
        {notice.creditor}
      </p>
    </div>
  )
}

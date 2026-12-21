import { useState } from 'react'
import { useLanguage } from '../../language'

/**
 * Address and code of the computer to pair with, as they are on its screen.
 *
 * @param props.busy true while an answer is awaited
 * @param props.onPair takes what was written
 * @returns the two fields and the button
 */
export function PairForm({ busy, onPair }: { busy: boolean; onPair: (address: string, code: string) => void }) {
  const words = useLanguage().testi.devices
  const [address, setAddress] = useState('')
  const [code, setCode] = useState('')
  return (
    <div className="flex flex-wrap gap-2">
      <input
        className="field min-w-0 flex-1"
        aria-label={words.address}
        placeholder="192.168.1.20:8788"
        spellCheck={false}
        value={address}
        onChange={(event) => setAddress(event.target.value)}
      />
      <input
        className="field w-28"
        aria-label={words.code}
        placeholder="123 456"
        inputMode="numeric"
        autoComplete="off"
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      <button type="button" className="btn btn-outline" disabled={busy} onClick={() => onPair(address, code)}>
        {words.other.pair}
      </button>
    </div>
  )
}

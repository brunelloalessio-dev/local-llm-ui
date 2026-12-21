// Whether a phone number can exist, checked on the page with the same rules the model's tool uses.
import { useEffect, useState } from 'react'

/** What is known of a number: how it is written with its prefix, or that it cannot exist. */
export type PhoneCheck = { good: string } | { good: null }

/**
 * Checks a number as it is written. The rules of every country are heavy: they are loaded the first time.
 *
 * @param text - the number
 * @returns what is known of it, or nothing while it is empty or being checked
 */
export function usePhoneCheck(text: string): PhoneCheck | null {
  const [known, setKnown] = useState<{ text: string; check: PhoneCheck } | null>(null)
  useEffect(() => {
    if (!text.trim()) return
    let gone = false
    void import('../../../../shared/exact/phone')
      .then(({ checkPhone }) => {
        const answer = checkPhone(text)
        const good = answer.valido === true && typeof answer.internazionale === 'string' ? answer.internazionale : null
        if (!gone) setKnown({ text, check: { good } })
      })
      .catch(() => undefined)
    return () => {
      gone = true
    }
  }, [text])
  return known?.text === text ? known.check : null
}

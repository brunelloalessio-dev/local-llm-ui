import { useLanguage } from '../../language'

/**
 * The "fix it" link at the end of a notice.
 *
 * @param props.onClick opens what is needed to fix the problem
 * @returns the button
 */
export function FixLink({ onClick }: { onClick: () => void }) {
  const labels = useLanguage().testi.chat
  return (
    <button type="button" onClick={onClick} className="ml-2 underline decoration-current underline-offset-2">
      {labels.fixIt}
    </button>
  )
}

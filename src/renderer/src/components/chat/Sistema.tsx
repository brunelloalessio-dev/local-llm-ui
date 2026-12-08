/**
 * The "fix it" link at the end of a notice.
 *
 * @param props.onClick opens what is needed to fix the problem
 * @returns the button
 */
export function Sistema({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ml-2 underline decoration-current underline-offset-2">
      Sistemalo
    </button>
  )
}

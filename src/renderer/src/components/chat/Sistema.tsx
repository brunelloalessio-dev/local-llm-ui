export function Sistema({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ml-2 underline decoration-current underline-offset-2">
      Sistemalo
    </button>
  )
}

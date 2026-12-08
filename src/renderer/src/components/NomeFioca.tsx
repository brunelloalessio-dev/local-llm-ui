const LUCE = ['#f4efe6', '#dcd7cf', '#bcb8b1', '#9a968f', '#7d7a74']

/** Il nome accanto alla candela: la luce si fa fioca allontanandosi dalla fiamma. */
export function NomeFioca({ className }: { className: string }) {
  return (
    <span className={className}>
      <span className="sr-only">Fioca</span>
      {LUCE.map((colore, i) => (
        <span key={colore} aria-hidden="true" style={{ color: colore }}>
          {'Fioca'[i]}
        </span>
      ))}
    </span>
  )
}

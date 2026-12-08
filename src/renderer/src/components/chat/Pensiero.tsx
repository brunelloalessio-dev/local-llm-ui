/** Le ultime due righe di quello che il modello sta pensando. */
export function Pensiero({ testo }: { testo: string }) {
  // L'inizio avanza a scatti: se seguisse ogni parola, le righe andrebbero a capo di continuo in punti diversi.
  const da = Math.floor(Math.max(0, testo.length - 600) / 400) * 400
  return (
    <div className="pensiero ml-9 mt-1 text-xs leading-5 text-white/45" aria-hidden="true">
      <p>{testo.slice(da)}</p>
    </div>
  )
}

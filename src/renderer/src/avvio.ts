/** La schermata con le faville sta in index.html: qui si toglie, quando c'è qualcosa da mostrare. */

/** Il tempo perché le faville si raccolgano e compaia il nome. */
const DURATA = 2100

export function chiudiAvvio(): void {
  const velo = document.getElementById('avvio')
  if (!velo) return
  const fermo = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const manca = Math.max(0, (fermo ? 600 : DURATA) - performance.now())
  window.setTimeout(() => {
    velo.classList.add('via')
    window.setTimeout(() => velo.remove(), 400)
  }, manca)
}

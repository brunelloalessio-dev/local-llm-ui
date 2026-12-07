/**
 * Il telefono tiene la pagina, così si apre anche a computer spento.
 * Qui si capisce quando quella che ha è vecchia e quando si può cambiare.
 */

export type Chiedi = (url: string, opzioni: RequestInit) => Promise<Response>

/** I nomi dei file in assets/ cambiano a ogni versione: bastano a riconoscerla. */
export function firmeDa(html: string): string {
  return [...html.matchAll(/\/assets\/[^"'?\s]+/g)].map((trovata) => trovata[0]).sort().join('|')
}

/** Un indirizzo ogni volta diverso arriva per forza al computer, mai a una copia tenuta. */
export async function firmaRemota(chiedi: Chiedi): Promise<string | null> {
  const risposta = await chiedi(`/?v=${Date.now()}`, { cache: 'no-store' })
  if (!risposta.ok) return null
  return firmeDa(await risposta.text()) || null
}

/**
 * Rimette nella memoria del browser la pagina di adesso, quella che apre l'icona.
 * Falso se il computer non risponde: allora non si deve cancellare né ricaricare niente.
 *
 * `riquadro` è per Safari: una pagina chiesta con fetch prende il posto della copia, ma l'icona poi
 * non la apre e a computer spento resta nera. Va fatta ricaricare come pagina, e torna il suo testo.
 */
export async function rinfrescaCopia(chiedi: Chiedi, riquadro?: () => Promise<string>): Promise<boolean> {
  try {
    const remota = await firmaRemota(chiedi)
    if (!remota) return false
    let testo: string
    if (riquadro) {
      testo = await riquadro()
    } else {
      const copia = await chiedi('/', { cache: 'reload' })
      if (!copia.ok) return false
      // Il corpo va letto tutto: lasciato a metà, il browser può non tenerlo.
      testo = await copia.text()
    }
    // Il confronto scarta una copia vecchia data da un service worker.
    return firmeDa(testo) === remota
  } catch {
    return false
  }
}

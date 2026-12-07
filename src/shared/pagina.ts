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
 */
export async function rinfrescaCopia(chiedi: Chiedi): Promise<boolean> {
  try {
    const remota = await firmaRemota(chiedi)
    if (!remota) return false
    const copia = await chiedi('/', { cache: 'reload' })
    // Il corpo va letto tutto: lasciato a metà, il browser può non tenerlo.
    // Il confronto scarta una copia vecchia data da un service worker.
    return copia.ok && firmeDa(await copia.text()) === remota
  } catch {
    return false
  }
}

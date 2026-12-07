import { spawn, type ChildProcess } from 'child_process'
import { networkInterfaces, type NetworkInterfaceInfo } from 'os'

/**
 * lume.local: il nome si registra con l'indirizzo del momento, quindi va rifatto
 * quando il Mac cambia rete o si sveglia.
 */
const OGNI = 15_000

type Reti = NodeJS.Dict<NetworkInterfaceInfo[]>

/** L'indirizzo della Wi-Fi o del cavo (en…), prima di VPN e reti virtuali. */
export function indirizzoDiCasa(reti: Reti = networkInterfaces()): string | null {
  const trovati: { scheda: string; indirizzo: string }[] = []
  for (const [scheda, elenco] of Object.entries(reti)) {
    for (const rete of elenco || []) {
      if (rete.family !== 'IPv4' || rete.internal || rete.address.startsWith('169.254.')) continue
      trovati.push({ scheda, indirizzo: rete.address })
    }
  }
  trovati.sort((a, b) => Number(!a.scheda.startsWith('en')) - Number(!b.scheda.startsWith('en')) || a.scheda.localeCompare(b.scheda))
  return trovati[0]?.indirizzo ?? null
}

let processo: ChildProcess | null = null
let annunciato: string | null = null
let timer: NodeJS.Timeout | null = null
let portaAttuale = 0

function chiudi(): void {
  processo?.kill()
  processo = null
  annunciato = null
}

function allinea(): void {
  const indirizzo = indirizzoDiCasa()
  if (indirizzo === annunciato && processo) return
  chiudi()
  if (!indirizzo) return
  const figlio = spawn('dns-sd', ['-P', 'Lume', '_http._tcp', 'local', String(portaAttuale), 'lume.local', indirizzo], {
    stdio: 'ignore'
  })
  figlio.on('error', () => {
    if (processo === figlio) processo = null
  })
  figlio.on('exit', () => {
    if (processo === figlio) processo = null
  })
  processo = figlio
  annunciato = indirizzo
}

export function avviaAnnuncio(porta: number): void {
  if (process.platform !== 'darwin') return
  portaAttuale = porta
  allinea()
  timer ??= setInterval(allinea, OGNI)
  timer.unref?.()
}

/** Dopo lo stop del Mac la registrazione si rifà anche se l'indirizzo è lo stesso. */
export function rinnovaAnnuncio(): void {
  if (!timer) return
  chiudi()
  allinea()
}

export function fermaAnnuncio(): void {
  if (timer) clearInterval(timer)
  timer = null
  chiudi()
}

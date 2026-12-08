import { spawn } from 'child_process'
import { createSocket } from 'dgram'
import { networkInterfaces, type NetworkInterfaceInfo } from 'os'
import { chiedeIndirizzo, rispostaIndirizzo } from '../shared/mdns'

/**
 * lume.local: il nome si registra con l'indirizzo del momento, quindi va rifatto
 * quando il computer cambia rete o si sveglia. Il Mac lo fa con dns-sd; altrove
 * risponde Fioca.
 */
const OGNI = 15_000
const NOME = 'lume.local'
const GRUPPO = '224.0.0.251'
const PORTA_MDNS = 5353

type Reti = NodeJS.Dict<NetworkInterfaceInfo[]>
type Annuncio = { chiudi: () => void }

// Macchine virtuali, VPN e tunnel hanno un indirizzo, ma il telefono non ci arriva.
const NOMI_FINTI = /virtual|vethernet|vmware|vbox|wsl|hyper-v|docker|tailscale|zerotier|vpn|^(utun|tun|tap|bridge|awdl|llw)/i
// Su Windows la scheda di VirtualBox può chiamarsi «Ethernet 2»: la tradisce il MAC.
const MAC_FINTI = /^(0a:00:27|00:15:5d|00:50:56|00:0c:29|00:05:69)/i
const NOMI_VERI = /^(en|eth|wl|wi-?fi)|\blan\b/i

function peso(scheda: string, mac: string): number {
  if (NOMI_FINTI.test(scheda) || MAC_FINTI.test(mac)) return 2
  return NOMI_VERI.test(scheda) ? 0 : 1
}

/** L'indirizzo della Wi-Fi o del cavo, prima di VPN e reti virtuali. */
export function indirizzoDiCasa(reti: Reti = networkInterfaces()): string | null {
  const trovati: { scheda: string; indirizzo: string; peso: number }[] = []
  for (const [scheda, elenco] of Object.entries(reti)) {
    for (const rete of elenco || []) {
      if (rete.family !== 'IPv4' || rete.internal || rete.address.startsWith('169.254.')) continue
      trovati.push({ scheda, indirizzo: rete.address, peso: peso(scheda, rete.mac || '') })
    }
  }
  trovati.sort((a, b) => a.peso - b.peso || a.scheda.localeCompare(b.scheda))
  return trovati[0]?.indirizzo ?? null
}

/** Risponde a chi chiede «che indirizzo ha questo nome?» sulla rete di casa. */
export function rispondiComeNome(nome: string, indirizzo: string, caduto: () => void = () => undefined): Annuncio {
  const presa = createSocket({ type: 'udp4', reuseAddr: true })
  let aperta = true
  const chiudi = () => {
    if (!aperta) return
    aperta = false
    presa.close()
  }
  const cade = () => {
    chiudi()
    caduto()
  }
  const manda = () => {
    if (aperta) presa.send(rispostaIndirizzo(nome, indirizzo), PORTA_MDNS, GRUPPO, () => undefined)
  }
  presa.on('error', cade)
  presa.on('message', (pacchetto) => {
    if (chiedeIndirizzo(pacchetto, nome)) manda()
  })
  presa.bind(PORTA_MDNS, () => {
    try {
      presa.addMembership(GRUPPO, indirizzo)
      presa.setMulticastInterface(indirizzo)
      presa.setMulticastTTL(255)
      manda()
    } catch {
      cade()
    }
  })
  presa.unref()
  return { chiudi }
}

let annuncio: Annuncio | null = null
let annunciato: string | null = null
let timer: NodeJS.Timeout | null = null
let portaAttuale = 0

function chiudi(): void {
  annuncio?.chiudi()
  annuncio = null
  annunciato = null
}

function registra(indirizzo: string): Annuncio {
  // Se cade, al giro dopo si rifà.
  const caduto = () => {
    if (annuncio === nuovo) annuncio = null
  }
  let nuovo: Annuncio
  if (process.platform !== 'darwin') {
    nuovo = rispondiComeNome(NOME, indirizzo, caduto)
  } else {
    const figlio = spawn('dns-sd', ['-P', 'Fioca', '_http._tcp', 'local', String(portaAttuale), NOME, indirizzo], {
      stdio: 'ignore'
    })
    figlio.on('error', caduto)
    figlio.on('exit', caduto)
    nuovo = { chiudi: () => void figlio.kill() }
  }
  return nuovo
}

function allinea(): void {
  const indirizzo = indirizzoDiCasa()
  if (indirizzo === annunciato && annuncio) return
  chiudi()
  if (!indirizzo) return
  annuncio = registra(indirizzo)
  annunciato = indirizzo
}

export function avviaAnnuncio(porta: number): void {
  portaAttuale = porta
  allinea()
  timer ??= setInterval(allinea, OGNI)
  timer.unref?.()
}

/** Dopo lo stop del computer la registrazione si rifà anche se l'indirizzo è lo stesso. */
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

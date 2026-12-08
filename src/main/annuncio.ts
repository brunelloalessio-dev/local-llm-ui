import { spawn } from 'child_process'
import { createSocket } from 'dgram'
import { networkInterfaces, type NetworkInterfaceInfo } from 'os'
import { chiedeIndirizzo, rispostaIndirizzo } from '../shared/mdns'

/**
 * lume.local: the name is registered with the address of the moment, so it must be redone
 * when the computer changes network or wakes up. The Mac does it with dns-sd; elsewhere
 * Fioca answers by itself.
 */
// How often the address is checked, then the multicast DNS constants.
const OGNI = 15_000
const NOME = 'lume.local'
const GRUPPO = '224.0.0.251'
const PORTA_MDNS = 5353

type Reti = NodeJS.Dict<NetworkInterfaceInfo[]>
type Annuncio = { chiudi: () => void }

// Virtual machines, VPNs and tunnels have an address, but the phone cannot reach it.
const NOMI_FINTI = /virtual|vethernet|vmware|vbox|wsl|hyper-v|docker|tailscale|zerotier|vpn|^(utun|tun|tap|bridge|awdl|llw)/i
// On Windows the VirtualBox adapter may be called «Ethernet 2»: its MAC gives it away.
const MAC_FINTI = /^(0a:00:27|00:15:5d|00:50:56|00:0c:29|00:05:69)/i
const NOMI_VERI = /^(en|eth|wl|wi-?fi)|\blan\b/i

/**
 * Ranks a network adapter; lower is better.
 *
 * @param scheda - its name
 * @param mac - its MAC address
 * @returns 0 for Wi-Fi or cable, 1 unknown, 2 virtual
 */
function peso(scheda: string, mac: string): number {
  if (NOMI_FINTI.test(scheda) || MAC_FINTI.test(mac)) return 2
  return NOMI_VERI.test(scheda) ? 0 : 1
}

/**
 * The Wi-Fi or cable address, ahead of VPNs and virtual networks.
 *
 * @param reti - the adapters, injectable for tests
 * @returns an IPv4 address, or null when offline
 */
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

/**
 * Answers whoever asks «what address does this name have?» on the home network.
 *
 * @param nome - the name to answer for
 * @param indirizzo - the address to give
 * @param caduto - called if the socket fails
 * @returns `chiudi` stops answering
 */
export function rispondiComeNome(nome: string, indirizzo: string, caduto: () => void = () => undefined): Annuncio {
  const presa = createSocket({ type: 'udp4', reuseAddr: true })
  let aperta = true
  /** Closes the socket, once. */
  const chiudi = () => {
    if (!aperta) return
    aperta = false
    presa.close()
  }
  /** Closes and reports that the socket failed. */
  const cade = () => {
    chiudi()
    caduto()
  }
  /** Sends the name and address to the multicast group. */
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

/** The current announcement, the address it carries, the check timer and the port. */
let annuncio: Annuncio | null = null
let annunciato: string | null = null
let timer: NodeJS.Timeout | null = null
let portaAttuale = 0

/** Withdraws the current announcement, if any. */
function chiudi(): void {
  annuncio?.chiudi()
  annuncio = null
  annunciato = null
}

/**
 * Publishes the name for an address.
 *
 * @param indirizzo - this computer's address
 * @returns the announcement
 */
function registra(indirizzo: string): Annuncio {
  // If it dies, the next round redoes it.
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

/** Redoes the announcement if the address changed or the previous one died. */
function allinea(): void {
  const indirizzo = indirizzoDiCasa()
  if (indirizzo === annunciato && annuncio) return
  chiudi()
  if (!indirizzo) return
  annuncio = registra(indirizzo)
  annunciato = indirizzo
}

/**
 * Starts announcing and keeps checking the address.
 *
 * @param porta - the server's port
 */
export function avviaAnnuncio(porta: number): void {
  portaAttuale = porta
  allinea()
  timer ??= setInterval(allinea, OGNI)
  timer.unref?.()
}

/** After the computer sleeps, the registration is redone even if the address is the same. */
export function rinnovaAnnuncio(): void {
  if (!timer) return
  chiudi()
  allinea()
}

/** Stops announcing. */
export function fermaAnnuncio(): void {
  if (timer) clearInterval(timer)
  timer = null
  chiudi()
}

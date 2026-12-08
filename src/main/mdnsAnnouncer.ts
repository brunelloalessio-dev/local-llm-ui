import { spawn } from 'child_process'
import { createSocket } from 'dgram'
import { networkInterfaces, type NetworkInterfaceInfo } from 'os'
import { asksForAddress, addressReply } from '../shared/mdns'

/**
 * lume.local: the name is registered with the address of the moment, so it must be redone
 * when the computer changes network or wakes up. The Mac does it with dns-sd; elsewhere
 * Fioca answers by itself.
 */
// How often the address is checked, then the multicast DNS constants.
const EVERY_MS = 15_000
const NAME = 'lume.local'
const GROUP = '224.0.0.251'
const MDNS_PORT = 5353

type Networks = NodeJS.Dict<NetworkInterfaceInfo[]>
type Announcement = { chiudi: () => void }

// Virtual machines, VPNs and tunnels have an address, but the phone cannot reach it.
const VIRTUAL_NAMES =
  /virtual|vethernet|vmware|vbox|wsl|hyper-v|docker|tailscale|zerotier|vpn|^(utun|tun|tap|bridge|awdl|llw)/i
// On Windows the VirtualBox adapter may be called «Ethernet 2»: its MAC gives it away.
const VIRTUAL_MACS = /^(0a:00:27|00:15:5d|00:50:56|00:0c:29|00:05:69)/i
const REAL_NAMES = /^(en|eth|wl|wi-?fi)|\blan\b/i

/**
 * Ranks a network adapter; lower is better.
 *
 * @param adapter - its name
 * @param mac - its MAC address
 * @returns 0 for Wi-Fi or cable, 1 unknown, 2 virtual
 */
function weight(adapter: string, mac: string): number {
  if (VIRTUAL_NAMES.test(adapter) || VIRTUAL_MACS.test(mac)) return 2
  return REAL_NAMES.test(adapter) ? 0 : 1
}

/**
 * The Wi-Fi or cable address, ahead of VPNs and virtual networks.
 *
 * @param networks - the adapters, injectable for tests
 * @returns an IPv4 address, or null when offline
 */
export function homeAddress(networks: Networks = networkInterfaces()): string | null {
  const found: { scheda: string; indirizzo: string; peso: number }[] = []
  for (const [adapter, list] of Object.entries(networks)) {
    for (const network of list || []) {
      if (network.family !== 'IPv4' || network.internal || network.address.startsWith('169.254.')) continue
      found.push({ scheda: adapter, indirizzo: network.address, peso: weight(adapter, network.mac || '') })
    }
  }
  found.sort((a, b) => a.peso - b.peso || a.scheda.localeCompare(b.scheda))
  return found[0]?.indirizzo ?? null
}

/**
 * Answers whoever asks «what address does this name have?» on the home network.
 *
 * @param name - the name to answer for
 * @param address - the address to give
 * @param onFailure - called if the socket fails
 * @returns `chiudi` stops answering
 */
export function answerAsName(name: string, address: string, onFailure: () => void = () => undefined): Announcement {
  const socket = createSocket({ type: 'udp4', reuseAddr: true })
  let isOpen = true
  /** Closes the socket, once. */
  const close = () => {
    if (!isOpen) return
    isOpen = false
    socket.close()
  }
  /** Closes and reports that the socket failed. */
  const fail = () => {
    close()
    onFailure()
  }
  /** Sends the name and address to the multicast group. */
  const send = () => {
    if (isOpen) socket.send(addressReply(name, address), MDNS_PORT, GROUP, () => undefined)
  }
  socket.on('error', fail)
  socket.on('message', (packet) => {
    if (asksForAddress(packet, name)) send()
  })
  socket.bind(MDNS_PORT, () => {
    try {
      socket.addMembership(GROUP, address)
      socket.setMulticastInterface(address)
      socket.setMulticastTTL(255)
      send()
    } catch {
      fail()
    }
  })
  socket.unref()
  return { chiudi: close }
}

/** The current announcement, the address it carries, the check timer and the port. */
let announcement: Announcement | null = null
let announced: string | null = null
let timer: NodeJS.Timeout | null = null
let currentPort = 0

/** Withdraws the current announcement, if any. */
function close(): void {
  announcement?.chiudi()
  announcement = null
  announced = null
}

/**
 * Publishes the name for an address.
 *
 * @param address - this computer's address
 * @returns the announcement
 */
function register(address: string): Announcement {
  // If it dies, the next round redoes it.
  const onFailure = () => {
    if (announcement === created) announcement = null
  }
  let created: Announcement
  if (process.platform !== 'darwin') {
    created = answerAsName(NAME, address, onFailure)
  } else {
    const child = spawn('dns-sd', ['-P', 'Fioca', '_http._tcp', 'local', String(currentPort), NAME, address], {
      stdio: 'ignore'
    })
    child.on('error', onFailure)
    child.on('exit', onFailure)
    created = { chiudi: () => void child.kill() }
  }
  return created
}

/** Redoes the announcement if the address changed or the previous one died. */
function refresh(): void {
  const address = homeAddress()
  if (address === announced && announcement) return
  close()
  if (!address) return
  announcement = register(address)
  announced = address
}

/**
 * Starts announcing and keeps checking the address.
 *
 * @param port - the server's port
 */
export function startAnnouncing(port: number): void {
  currentPort = port
  refresh()
  timer ??= setInterval(refresh, EVERY_MS)
  timer.unref?.()
}

/** After the computer sleeps, the registration is redone even if the address is the same. */
export function renewAnnouncement(): void {
  if (!timer) return
  close()
  refresh()
}

/** Stops announcing. */
export function stopAnnouncing(): void {
  if (timer) clearInterval(timer)
  timer = null
  close()
}

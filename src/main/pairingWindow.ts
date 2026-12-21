/**
 * What the window of the server does with the paired computers: shows a code, lists them, takes one away.
 * ! Only the window (IPC), never `operations.ts`: no other device, not even a paired one, can pair another or see the
 * list.
 */
import { ipcMain } from 'electron'
import type { PairingScreen } from '../shared/devices'
import { boundedText } from '../shared/validate'
import { listDevices, revokeDevice } from './deviceKeys'
import { homeAddress } from './mdnsAnnouncer'
import { startPairing, stopPairing } from './pairing'
import { applyNetwork } from './remote'
import { getSettings } from './store'
import { fingerprintOf, markOf, serverIdentity } from './tlsCertificate'
import { onlyHere, tlsPort, tlsReady } from './tlsServer'

/**
 * Shows a new code and opens the door for it.
 *
 * @returns the code with where to use it, or why it cannot be done
 */
export async function showCode(): Promise<PairingScreen> {
  if (getSettings().soloMac && !onlyHere()) return { problem: 'closed' }
  const identity = serverIdentity()
  const host = onlyHere() ? '127.0.0.1' : homeAddress()
  if (!identity) return { problem: 'unsafe' }
  if (!host) return { problem: 'offline' }
  const { code, expires } = startPairing()
  applyNetwork()
  // ! A code that nobody can use is not shown: another program may have the port.
  if (!(await tlsReady())) {
    stopPairing()
    return { problem: 'busy' }
  }
  // Read out on both screens: who stands in the middle has another certificate.
  return { code, expires, address: `${host}:${tlsPort()}`, mark: markOf(fingerprintOf(identity.cert)) }
}

ipcMain.handle('devices:list', () => listDevices())
ipcMain.handle('devices:code', () => showCode())
ipcMain.handle('devices:stop', () => {
  stopPairing()
  applyNetwork()
})
ipcMain.handle('devices:revoke', (_event, id: unknown) => {
  revokeDevice(boundedText(id, 80))
  applyNetwork()
  return listDevices()
})

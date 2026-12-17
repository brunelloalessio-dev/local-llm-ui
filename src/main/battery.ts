// Reads the battery of this computer: `pmset` on the Mac, a CIM query on Windows. Never throws.
import { execFile } from 'node:child_process'
import { parsePmset, parseWindowsBattery, type Battery } from '../shared/battery'

/** Runs a program and gives back what it printed, or an empty text on any failure. */
function output(command: string, args: string[]): Promise<string> {
  return new Promise((resolve) => {
    execFile(command, args, { timeout: 5000, windowsHide: true }, (error, stdout) => resolve(error ? '' : stdout))
  })
}

/**
 * The battery now.
 *
 * @returns charge and plug, or null on a computer without a battery or when it cannot be read
 */
export async function readBattery(): Promise<Battery | null> {
  if (process.platform === 'darwin') return parsePmset(await output('pmset', ['-g', 'batt']))
  if (process.platform === 'win32') {
    const query =
      '$b = Get-CimInstance Win32_Battery | Select-Object -First 1; if ($b) { "$($b.EstimatedChargeRemaining) $($b.BatteryStatus)" }'
    return parseWindowsBattery(await output('powershell', ['-NoProfile', '-Command', query]))
  }
  return null
}

// The computers paired with this one: their list, and the code that adds one.
import { useEffect, useState } from 'react'
import type { DeviceKey, PairingScreen } from '../../../../shared/devices'

/**
 * Reads the paired computers, and follows the code while it is on screen.
 *
 * @returns the list, the code or why there is none, the seconds it is still good, and what adds, stops and removes
 */
export function useDevices() {
  const [list, setList] = useState<DeviceKey[]>([])
  const [screen, setScreen] = useState<PairingScreen | null>(null)
  const [now, setNow] = useState(0)
  const expires = screen && 'code' in screen ? screen.expires : 0

  useEffect(() => void window.lume.devices?.list().then(setList), [])
  // While the code is good the list is read every second: once it has been used, the new computer is there.
  useEffect(() => {
    if (!expires) return
    const before = list.length
    const timer = window.setInterval(() => {
      setNow(Date.now())
      void window.lume.devices?.list().then((next) => {
        if (next.length > before) setList(next)
        if (next.length > before || Date.now() > expires) setScreen(null)
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [expires, list.length])

  return {
    list,
    screen,
    left: Math.max(0, Math.ceil((expires - now) / 1000)),
    add: async () => {
      setNow(Date.now())
      setScreen((await window.lume.devices?.code()) ?? null)
    },
    stop: () => {
      setScreen(null)
      void window.lume.devices?.stop()
    },
    remove: async (id: string) => setList((await window.lume.devices?.revoke(id)) ?? [])
  }
}

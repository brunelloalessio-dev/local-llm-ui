import { Brain, Cpu, Database, Palette, ShieldCheck, SlidersHorizontal, Smartphone, Wrench } from 'lucide-react'
import type { Settings } from '../../../../shared/types'

/** The tabs of Settings, in the order shown: [id, icon]. */
export const TABS = [
  ['generali', SlidersHorizontal],
  ['aspetto', Palette],
  ['modello', Cpu],
  ['memoria', Brain],
  // Only in the computer's window: see `SettingsNav`.
  ['strumenti', Wrench],
  ['telefono', Smartphone],
  ['dati', Database],
  // Only in the computer's window: see `SettingsNav`.
  ['sicurezza', ShieldCheck]
] as const

/** Id of a tab of Settings. */
export type SettingsTab = (typeof TABS)[number][0]

/** Changes one setting in the form, keeping the value type of that setting. */
export type SetSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => void

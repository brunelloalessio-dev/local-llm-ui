import { Brain, Cpu, Database, SlidersHorizontal, Smartphone } from 'lucide-react'
import type { Settings } from '../../../../shared/types'

export const SCHEDE = [
  ['generali', SlidersHorizontal],
  ['modello', Cpu],
  ['memoria', Brain],
  ['telefono', Smartphone],
  ['dati', Database]
] as const

export type Scheda = (typeof SCHEDE)[number][0]

export type SetSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => void

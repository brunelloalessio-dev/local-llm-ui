import { createContext } from 'react'
import { useProvided } from '../components/chat/conversation'
import type { useBoundScreen } from './useBoundScreen'

/** The screen once the state has arrived. */
export type ReadyFrame = Extract<ReturnType<typeof useBoundScreen>, { ready: true }>

export const AppFrameContext = createContext<ReadyFrame | null>(null)

/** @returns the slices and the actions of the screen that is on */
export const useReadyFrame = () => useProvided(AppFrameContext)

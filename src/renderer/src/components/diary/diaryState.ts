import { createContext } from 'react'
import { useProvided } from '../chat/conversation'
import type { useDiary } from './useDiary'

/** What the pieces of the diary share: its pages and what changes them. */
export const DiaryContext = createContext<ReturnType<typeof useDiary> | null>(null)

/** @returns the diary around */
export const useDiaryState = () => useProvided(DiaryContext)

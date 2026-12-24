import { createContext } from 'react'
import { useProvided } from '../chat/conversation'
import type { useQuiz } from './useQuiz'

/** What the pieces of the voice round share. */
export const QuizContext = createContext<ReturnType<typeof useQuiz> | null>(null)

/** @returns the voice round around */
export const useQuizState = () => useProvided(QuizContext)

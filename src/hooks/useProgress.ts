import { useCallback, useEffect, useState } from 'react'
import type { ProgressState } from '../types/course'

const STORAGE_KEY = 'zero-to-computer-progress-v1'
const initialProgress: ProgressState = { visited: [], quizAnswers: {}, completedLabs: [], lastChapter: 1 }

const readProgress = (): ProgressState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...initialProgress, ...JSON.parse(saved) } : initialProgress
  } catch {
    return initialProgress
  }
}

export const useProgress = () => {
  const [progress, setProgress] = useState<ProgressState>(readProgress)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  const visitChapter = useCallback((id: number) => {
    setProgress((current) => ({ ...current, lastChapter: id, visited: current.visited.includes(id) ? current.visited : [...current.visited, id] }))
  }, [])

  const recordAnswer = useCallback((chapterId: number, questionIndex: number, answer: number) => {
    setProgress((current) => ({ ...current, quizAnswers: { ...current.quizAnswers, [`${chapterId}-${questionIndex}`]: answer } }))
  }, [])

  const completeLab = useCallback((id: number) => {
    setProgress((current) => ({ ...current, completedLabs: current.completedLabs.includes(id) ? current.completedLabs : [...current.completedLabs, id] }))
  }, [])

  const resetProgress = useCallback(() => setProgress(initialProgress), [])
  return { progress, visitChapter, recordAnswer, completeLab, resetProgress }
}

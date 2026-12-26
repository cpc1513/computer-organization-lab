import { readPapers, type Paper } from '../content/exams'
import { useCallback, useEffect, useState } from 'react'
import { chapters } from '../content/course'

const key = 'computer-guide-progress-v2'
export type StudyProgress = {
  papers: Record<string, Paper>
  completedSections: string[]
  lastChapter: number
  lastSection: string
  visited: boolean
  answers: Record<string, number>
  drafts: Record<string, string>
  ratings: Partial<Record<string, 'review' | 'understood'>>
  attempts: Record<string, number>
  predictions: Record<string, number>
  variants: Record<string, number>
}
const initial: StudyProgress = {
  papers: {},
  completedSections: [],
  lastChapter: 1,
  lastSection: 'ch1-s0',
  visited: false,
  answers: {},
  drafts: {},
  ratings: {},
  attempts: {},
  predictions: {},
  variants: {},
}
const sections = new Set(chapters.flatMap((c) => c.sections.map((s) => s.id)))
const read = (): StudyProgress => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    const entries = (value: unknown, valid: (v: unknown) => boolean) =>
      Object.fromEntries(
        Object.entries(value ?? {}).filter(([, v]) => valid(v)),
      )
    const validChoice = (v: unknown) =>
      Number.isInteger(v) && Number(v) >= 0 && Number(v) < 4
    const chapter = chapters.find((c) => c.id === data.lastChapter)
    if (!chapter || !Array.isArray(data.completedSections)) return initial
    const completedSections = [...sections].filter((id) =>
      data.completedSections.includes(id),
    )
    const lastSection =
      chapter.sections.find((s) => s.id === data.lastSection)?.id ??
      chapter.sections[0].id
    return {
      answers: Object.fromEntries(
        Object.entries(data.answers ?? {}).filter(
          ([, n]) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < 4,
        ),
      ) as Record<string, number>,
      drafts: entries(data.drafts, (v) => typeof v === 'string'),
      ratings: entries(
        data.ratings,
        (v) => v === 'review' || v === 'understood',
      ),
      attempts: entries(
        data.attempts,
        (v) => Number.isSafeInteger(v) && Number(v) > 0,
      ),
      predictions: entries(data.predictions, validChoice),
      variants: entries(data.variants, validChoice),
      papers: readPapers(data.papers),
      completedSections,
      lastSection,
      lastChapter: chapter.id,
      visited:
        data.visited === true ||
        lastSection !== initial.lastSection ||
        completedSections.length > 0,
    }
  } catch {
    return initial
  }
}

export function useStudyProgress() {
  const [progress, setProgress] = useState<StudyProgress>(read)
  const [temporary, setTemporary] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(progress))
    } catch {
      queueMicrotask(() => setTemporary(true))
    }
  }, [progress])
  const toggleSection = useCallback((sectionId: string) => {
    setProgress((current) => ({
      ...current,
      completedSections: current.completedSections.includes(sectionId)
        ? current.completedSections.filter((id) => id !== sectionId)
        : [...current.completedSections, sectionId],
    }))
  }, [])
  const visit = useCallback((chapterId: number, sectionId: string) => {
    setProgress((current) =>
      current.visited && current.lastSection === sectionId
        ? current
        : {
            ...current,
            lastChapter: chapterId,
            lastSection: sectionId,
            visited: true,
          },
    )
  }, [])
  const record = useCallback((id: string, event: PracticeEvent) => {
    setProgress((p) => {
      const { type, value } = event
      if (type === 'paper') {
        const papers = { ...p.papers, [id]: value }
        if (!value.submitted || p.papers[id]?.submitted) return { ...p, papers }
        const attempts = { ...p.attempts }
        for (const key of value.questions)
          attempts[key] =
            (attempts[key] ?? Number(p.answers[key] !== undefined)) + 1
        return {
          ...p,
          papers,
          attempts,
          answers: { ...p.answers, ...value.picks },
        }
      }
      if (type === 'draft') {
        const ratings = { ...p.ratings }
        delete ratings[id]
        return { ...p, ratings, drafts: { ...p.drafts, [id]: value } }
      }
      if (type === 'rate')
        return { ...p, ratings: { ...p.ratings, [id]: value } }
      if (type === 'predict')
        return { ...p, predictions: { ...p.predictions, [id]: value } }
      if (type === 'variant')
        return { ...p, variants: { ...p.variants, [id]: value } }
      const count = p.attempts[id] ?? Number(p.answers[id] !== undefined)
      return {
        ...p,
        answers: { ...p.answers, [id]: value },
        attempts: { ...p.attempts, [id]: count + 1 },
      }
    })
  }, [])
  const reset = useCallback(() => setProgress(initial), [])
  return { progress, toggleSection, visit, reset, temporary, record }
}
export type PracticeEvent =
  | { type: 'paper'; value: Paper }
  | { type: 'draft'; value: string }
  | { type: 'rate'; value: 'review' | 'understood' }
  | { type: 'answer' | 'variant' | 'predict'; value: number }
export type PracticeProps = {
  progress: StudyProgress
  record: (id: string, event: PracticeEvent) => void
}

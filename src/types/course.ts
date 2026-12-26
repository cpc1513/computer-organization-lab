export type Topic = {
  title: string
  english: string
  summary: string
  details: string[]
  formula?: string
  example?: string
  pages: string
}

export type QuizQuestion = {
  question: string
  options: string[]
  answer: number
  explanation: string
}

export type Chapter = {
  id: number
  slug: string
  title: string
  english: string
  subtitle: string
  description: string
  duration: string
  labName: string
  source: string
  objectives: string[]
  topics: Topic[]
  quiz: QuizQuestion[]
  mission: string
}

export type ProgressState = {
  visited: number[]
  quizAnswers: Record<string, number>
  completedLabs: number[]
  lastChapter: number
}

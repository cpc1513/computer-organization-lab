import { Check, X } from 'lucide-react'
import type { QuizQuestion } from '../types/course'

export function Quiz({ questions, chapterId, answers, onAnswer }: {
  questions: QuizQuestion[]
  chapterId: number
  answers: Record<string, number>
  onAnswer: (chapterId: number, questionIndex: number, answer: number) => void
}) {
  return (
    <div className="quiz-list">
      {questions.map((question, questionIndex) => {
        const key = `${chapterId}-${questionIndex}`
        const selected = answers[key]
        return (
          <fieldset className="quiz-question" key={question.question}>
            <legend><span>Q{String(questionIndex + 1).padStart(2, '0')}</span>{question.question}</legend>
            <div className="quiz-options">
              {question.options.map((option, optionIndex) => {
                const answered = selected !== undefined
                const correct = answered && optionIndex === question.answer
                const wrong = answered && optionIndex === selected && selected !== question.answer
                return <button type="button" key={option} className={`quiz-option${correct ? ' is-correct' : ''}${wrong ? ' is-wrong' : ''}${selected === optionIndex ? ' is-selected' : ''}`} onClick={() => onAnswer(chapterId, questionIndex, optionIndex)} aria-pressed={selected === optionIndex}>
                  <span>{String.fromCharCode(65 + optionIndex)}</span>{option}{correct && <Check size={17} />}{wrong && <X size={17} />}
                </button>
              })}
            </div>
            {selected !== undefined && <p className={selected === question.answer ? 'quiz-feedback correct' : 'quiz-feedback wrong'}>{selected === question.answer ? '回答正确。' : '再校准一下。'}{question.explanation}</p>}
          </fieldset>
        )
      })}
    </div>
  )
}

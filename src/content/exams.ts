import { bank, ids, chapterOf, isWritten } from './practice'
import { chapters } from './course'
export type Paper = {
  questions: string[]
  picks: Record<string, number>
  submitted: boolean
}
export const pool = (chapter: number) =>
  ids.filter((id) => chapterOf(id) === chapter && !isWritten(id))
export function createPaper(scope: string): Paper {
  const questions =
    scope === 'all'
      ? chapters.flatMap((c) => {
          const items = pool(c.id)
          for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[items[i], items[j]] = [items[j], items[i]]
          }
          return items.slice(0, 2)
        })
      : pool(Number(scope))
  return { questions, picks: {}, submitted: false }
}
export const score = (p: Paper) =>
  p.questions.filter((id) => p.picks[id] === bank[id][2]).length
export function readPapers(data: Record<string, Paper> | undefined) {
  const result: Record<string, Paper> = {}
  for (const [scope, p] of Object.entries(data ?? {})) {
    if (
      !p ||
      !Array.isArray(p.questions) ||
      !p.questions.length ||
      !p.picks ||
      typeof p.submitted !== 'boolean' ||
      !p.questions.every(
        (id) =>
          Object.hasOwn(bank, id) &&
          !isWritten(id) &&
          (scope === 'all' || chapterOf(id) === Number(scope)) &&
          (p.picks[id] === undefined ||
            (Number.isInteger(p.picks[id]) && !!bank[id][1][p.picks[id]])),
      )
    )
      continue
    result[scope] = p
  }
  return result
}

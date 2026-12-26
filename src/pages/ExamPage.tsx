import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { chapters } from '../content/course'
import { bank, chapterOf, sourceUnit, questionLink } from '../content/practice'
import { createPaper, pool, score } from '../content/exams'
import type { PracticeProps } from '../hooks/useStudyProgress'
export default function ExamPage({ progress, record }: PracticeProps) {
  const { scope = 'all' } = useParams()
  const chapter = chapters.find((c) => String(c.id) === scope)
  const title = chapter
    ? '第 ' + scope + ' 章 · ' + chapter.title
    : '综合模拟考试'
  const p = progress.papers[scope]
  useEffect(() => {
    document.title = title + ' · 计组实验室'
    window.scrollTo(0, 0)
  }, [title, p?.submitted])
  if (!chapter && scope !== 'all') return <Navigate replace to="/exam/all" />
  const count = p?.questions.length ?? (chapter ? pool(chapter.id).length : 14)
  const done = p ? Object.keys(p.picks).length : 0
  const start = () =>
    record(scope, { type: 'paper', value: createPaper(scope) })
  const misses = p?.questions.filter((k) => bank[k][2] !== p.picks[k]) ?? []
  return (
    <main className="wrap subpage papers">
      <div className="kicker">
        <i />
        SELF TEST
      </div>
      <h1>{title}</h1>
      <div className="filters">
        {['all', ...chapters.map((c) => String(c.id))].map((s) => (
          <Link
            key={s}
            aria-current={scope === s ? 'page' : undefined}
            to={'/exam/' + s}
          >
            {s === 'all' ? '综合卷' : '第 ' + s + ' 章'}
          </Link>
        ))}
      </div>
      {!p ? (
        <section className="bridge">
          <h2>{count} 道单选题 · 不限时</h2>
          <p>
            {chapter
              ? '覆盖本章随堂、重点和章末选择题。'
              : '从七章现有选择题中每章随机抽取两题。'}
            全部答完后统一判分，每题等权。离开后可在本浏览器继续。
          </p>
          <p>
            交卷将更新对应练习的最近答案。每种试卷保留最近一次记录，书面自评单独进行。
          </p>
          <div className="row-actions">
            <button className="start" onClick={start}>
              开始答题 →
            </button>
            <Link to="/practice">返回练习中心</Link>
          </div>
        </section>
      ) : (
        <>
          <section className="bridge">
            <h2>
              {p.submitted
                ? '答对 ' +
                  score(p) +
                  ' / ' +
                  count +
                  ' · ' +
                  Math.round((score(p) / count) * 100) +
                  '%'
                : '已作答 ' + done + ' / ' + count}
            </h2>
            <p>
              {p.submitted
                ? misses.length
                  ? '本次错题已加入待复习。订正后，试卷仍保留交卷时的结果。'
                  : '本次全部答对。试试换一章或再做一次。'
                : '选择题号跳转，交卷前可以修改答案。'}
            </p>
            <div className="row-actions">
              {p.questions.map((id, i) => (
                <button
                  key={id}
                  aria-label={'跳转第 ' + (i + 1) + ' 题'}
                  data-wrong={p.submitted && misses.includes(id)}
                  aria-pressed={p.picks[id] !== undefined}
                  onClick={() =>
                    document.getElementById('test-' + id)?.scrollIntoView()
                  }
                >
                  {i + 1}
                  {p.submitted ? (misses.includes(id) ? ' ×' : ' ✓') : ''}
                </button>
              ))}
            </div>
            {p.submitted && (
              <>
                <div className="row-actions">
                  <Link to="/practice?set=wrong">订正错题 →</Link>
                  <Link to="/map">返回知识地图</Link>
                  <button
                    onClick={() => {
                      if (confirm('重新开始将替换本次试卷，保留练习记录。'))
                        start()
                    }}
                  >
                    重新组卷
                  </button>
                </div>
                {chapters
                  .filter((c) =>
                    p.questions.some((id) => chapterOf(id) === c.id),
                  )
                  .map((c) => {
                    const qs = p.questions.filter(
                      (id) => chapterOf(id) === c.id,
                    )
                    return (
                      <p key={c.id}>
                        {c.title} ·{' '}
                        {qs.filter((id) => !misses.includes(id)).length} /{' '}
                        {qs.length}
                      </p>
                    )
                  })}
              </>
            )}
          </section>
          {p.questions.map((id, index) => {
            const [question, options, correct, why] = bank[id]
            return (
              <section key={id} className="practice" id={'test-' + id}>
                <small>
                  第 {index + 1} 题 · 第 {chapterOf(id)} 章
                </small>
                <h3>{question}</h3>
                {options.map((opt, i) => (
                  <button
                    key={i}
                    disabled={p.submitted}
                    aria-pressed={p.picks[id] === i}
                    className={
                      p.submitted
                        ? i === correct
                          ? 'right'
                          : p.picks[id] === i
                            ? 'wrong'
                            : ''
                        : p.picks[id] === i
                          ? 'chosen'
                          : ''
                    }
                    onClick={() =>
                      record(scope, {
                        type: 'paper',
                        value: { ...p, picks: { ...p.picks, [id]: i } },
                      })
                    }
                  >
                    <b>{'ABCD'[i]}</b>
                    {opt}
                    {p.picks[id] === i ? ' · 已选' : ''}
                  </button>
                ))}
                {p.submitted && (
                  <div className="reason">
                    <b>
                      {misses.includes(id) ? '答错' : '回答正确'} · 正确选项{' '}
                      {'ABCD'[correct]}
                    </b>
                    <p>{why}</p>
                    <div className="flowlinks">
                      <Link
                        to={'/chapter/' + chapterOf(id) + '#' + sourceUnit(id)}
                      >
                        回看推导
                      </Link>
                      <Link to={questionLink(id)}>单题重练</Link>
                    </div>
                  </div>
                )}
              </section>
            )
          })}
          <div className="row-actions">
            {!p.submitted && (
              <button
                disabled={done !== count}
                className="start"
                onClick={() =>
                  record(scope, {
                    type: 'paper',
                    value: { ...p, submitted: true },
                  })
                }
              >
                {done === count
                  ? '交卷并查看解析'
                  : '还有 ' + (count - done) + ' 题未答'}
              </button>
            )}
            <button onClick={() => window.scrollTo(0, 0)}>返回题号 ↑</button>
          </div>
        </>
      )}
    </main>
  )
}

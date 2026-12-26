import { score } from '../content/exams'
import { useEffect } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ChevronDown,
  RotateCcw,
} from 'lucide-react'
import {
  bank,
  ids,
  summary,
  lessonLink,
  questionLink,
} from '../content/practice'
import { chapters } from '../content/course'
import type { StudyProgress } from '../hooks/useStudyProgress'

export default function StudyReviewPage({
  progress,
  onReset,
}: {
  progress: StudyProgress
  onReset: () => void
}) {
  useEffect(() => {
    document.title = '我的进度 · 计组实验室'
  }, [])
  const {
    attempted,
    correct,
    auto,
    marked,
    wrong: missed,
    drafts,
    total: answered,
  } = summary(progress)
  const done = progress.completedSections.length
  const total = chapters.reduce((n, c) => n + c.sections.length, 0)
  return (
    <main className="wrap subpage">
      <div className="kicker">
        <i /> STUDY PROGRESS
      </div>
      <h1>我的进度</h1>
      <p>学习记录保存在当前浏览器中。展开章节可查看每个知识单元的完成情况。</p>
      <section className="graph overview">
        <div>
          <b>{Math.round((done / total) * 100)}%</b>已完成 {done} / {total}{' '}
          个知识单元
          <progress max={total} value={done} aria-label="课程完成进度" />
        </div>
        <Link
          className="primary"
          to={'/chapter/' + progress.lastChapter + '#' + progress.lastSection}
        >
          {progress.visited ? '继续学习' : '开始学习'}
          <ArrowRight />
        </Link>
      </section>
      <Link className="panel drill-link" to="/practice">
        <b>进入练习中心</b>
        <ArrowRight />
      </Link>
      <details className="review-checks" open={missed.length > 0}>
        <summary>
          练习记录 · 已作答 {answered} / {ids.length} · 待复习 {missed.length}
        </summary>
        <p>
          自动判分 {auto.length} 题，已答 {attempted.length} 题，答对{' '}
          {correct.length} 题。书面题 {ids.length - auto.length} 道，已自评{' '}
          {marked.length} 道。
        </p>
        <Link to="/practice?set=draft">继续草稿（{drafts.length}）→</Link>
        <Link to="/practice?set=wrong">集中复习（{missed.length}）→</Link>
        {missed.map((id) => (
          <Link
            key={id}
            to={id.endsWith('-exam') ? questionLink(id) : lessonLink(id)}
          >
            {bank[id][0]} →
          </Link>
        ))}
      </details>
      <section className="panel reports">
        <h2>测试与复盘</h2>
        <Link to="/map">查看知识地图 →</Link>
        <Link to="/exam/all">综合模拟考试 →</Link>
        {Object.entries(progress.papers).map(([scope, p]) => (
          <Link key={scope} to={'/exam/' + scope}>
            {scope === 'all' ? '综合卷' : '第 ' + scope + ' 章'} ·{' '}
            {p.submitted
              ? '答对 ' + score(p) + ' / ' + p.questions.length
              : '继续作答 ' +
                Object.keys(p.picks).length +
                ' / ' +
                p.questions.length}
          </Link>
        ))}
      </section>
      <div className="ledger">
        {chapters.map((c) => {
          const count = c.sections.filter((s) =>
            progress.completedSections.includes(s.id),
          ).length
          return (
            <details
              className="panel"
              key={c.id}
              open={progress.lastChapter === c.id}
            >
              <summary>
                <div>
                  <small>CHAPTER 0{c.id}</small>
                  {c.title}
                </div>
                <span>
                  {count} / {c.sections.length}
                </span>
                <ChevronDown />
              </summary>
              <div>
                {c.sections.map((s) => {
                  const complete = progress.completedSections.includes(s.id)
                  return (
                    <Link key={s.id} to={'/chapter/' + c.id + '#' + s.id}>
                      {complete ? (
                        <CheckCircle2 aria-label="已完成" />
                      ) : (
                        <Circle aria-label="未完成" />
                      )}
                      {s.title}
                      <ArrowRight />
                    </Link>
                  )
                })}
              </div>
            </details>
          )
        })}
      </div>
      <button
        className="clear"
        disabled={
          !Object.keys(progress.papers).length &&
          !progress.visited &&
          !done &&
          !answered &&
          !drafts.length &&
          !Object.keys(progress.predictions).length
        }
        onClick={() => {
          if (
            window.confirm(
              '确定清除本浏览器的全部学习进度、作答记录、草稿和阅读位置？此操作无法撤销。',
            )
          )
            onReset()
        }}
      >
        <RotateCcw />
        重置学习记录
      </button>
    </main>
  )
}

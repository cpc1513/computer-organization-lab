import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react'
import { exam } from '../content/checkpoints'
import { endQuestions } from '../content/endQuestions'
import { chapters } from '../content/course'
import {
  chapterOf,
  ids as all,
  kindOf,
  sourceUnit,
  status,
  summary,
} from '../content/practice'
import { Checkpoint } from '../components/LessonPractice'
import type { PracticeProps } from '../hooks/useStudyProgress'

const marks = {
  new: '',
  correct: '✓',
  review: '×',
  understood: '◎',
  draft: '✎',
}
export default function PracticePage({ progress, record }: PracticeProps) {
  const [params, change] = useSearchParams()
  const stats = summary(progress)
  const tabs = [
    ['exam', '重点题'],
    ...chapters.map((c) => [String(c.id), '第 ' + c.id + ' 章']),
    ['end', '章末自测'],
    ['wrong', '待复习 ' + stats.wrong.length],
    ['draft', '草稿 ' + stats.drafts.length],
  ]
  const mode = tabs.find(([key]) => key === params.get('set'))?.[0] ?? 'exam'
  const selected = params.get('q')
  const dynamic = mode === 'wrong' || mode === 'draft'
  const queue = mode === 'wrong' ? stats.wrong : stats.drafts
  const ids = dynamic
    ? all.filter((id) => queue.includes(id) || id === selected)
    : mode === 'exam'
      ? Object.keys(exam)
      : mode === 'end'
        ? Object.keys(endQuestions)
        : all.filter((id) => chapterOf(id) === Number(mode))
  const current = selected && ids.includes(selected) ? selected : ids[0]
  const i = ids.indexOf(current)
  const ch = chapterOf(current ?? '')
  const unit = current && sourceUnit(current)
  const source = chapters
    .find((c) => c.id === ch)
    ?.sections.find((s) => s.id === unit)
  const pilot = unit === 'ch2-s6' || unit === 'ch3-s5'
  const totals = summary(progress, ids)
  useEffect(() => {
    document.title = '练习中心 · 计组实验室'
  }, [])
  function go(q: string) {
    change({ set: mode, q }, { replace: true })
    window.scrollTo(0, 0)
  }
  return (
    <main className="wrap subpage study-drills">
      <div className="kicker">
        <i />
        PRACTICE
      </div>
      <h1>练习中心</h1>
      <p>
        全书 {all.length} 题 ·
        自动判分与书面自评分开统计。选择题答对或自评已理解后，移出待复习。
      </p>
      <nav className="study-strip panel">
        <Link to="/map">知识地图与术语 ↗</Link>
        <Link to="/exam/all">模拟考试与章节测试 ↗</Link>
      </nav>
      <div className="pilot-start">
        <span>从 C 到电路</span>
        <Link to="/chapter/2#ch2-s6-predict">条件选择 · MUX →</Link>
        <Link to="/chapter/3#ch3-s5-predict">状态更新 · FSM →</Link>
      </div>
      <div className="drill-summary panel">
        <div>
          <span>自动判分 · 答对</span>
          <strong>
            {stats.correct.length} <small>/ {stats.auto.length}</small>
          </strong>
        </div>
        <div>
          <span>书面题 · 已自评</span>
          <strong>
            {stats.marked.length}{' '}
            <small>/ {all.length - stats.auto.length}</small>
          </strong>
        </div>
        <Link to="/review">
          <span>作答进度 ↗</span>
          <strong>
            {stats.total} <small>/ {all.length}</small>
          </strong>
        </Link>
      </div>
      <div className="filters">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={mode === key}
            onClick={() => change({ set: key })}
          >
            {label}
          </button>
        ))}
      </div>
      {current ? (
        <>
          {Number(mode) > 0 && (
            <Link className="pilot-link" to={'/exam/' + mode}>
              开始第 {mode} 章测试 →
            </Link>
          )}
          <div className="question-nav">
            <strong>
              {dynamic
                ? '剩余 ' + queue.length + ' 题'
                : '已作答 ' + totals.total + ' / ' + ids.length}
            </strong>
            {ids.map((id, j) => (
              <button
                key={id}
                aria-label={'第 ' + (j + 1) + ' 题'}
                aria-pressed={id === current}
                data-result={status(id, progress)}
                onClick={() => go(id)}
              >
                {j + 1} {marks[status(id, progress)]}
              </button>
            ))}
          </div>
          <div className="drill-meta">
            <span>
              第 {ch} 章 · {kindOf(current)}
            </span>
            <span>✓ 答对 × 待复习 ◎ 已理解 ✎ 草稿</span>
          </div>
          {pilot && (
            <Link
              className="pilot-link"
              to={'/chapter/' + ch + '#' + unit + '-predict'}
            >
              从 C 到电路 · 先预测再验证 {ch === 2 ? 'MUX' : '交通灯'} →
            </Link>
          )}
          <Checkpoint
            key={current}
            id={current}
            progress={progress}
            center
            record={(id, event) => {
              if (dynamic && selected !== id)
                change({ set: mode, q: id }, { replace: true })
              record(id, event)
            }}
          />
          {dynamic && !queue.includes(current) && (
            <div className="queue-note">
              本题已移出{mode === 'wrong' ? '待复习' : '草稿'}。
              {queue.length ? (
                <button onClick={() => go(queue[0])}>继续下一题 →</button>
              ) : (
                <Link to="/practice">返回重点题 →</Link>
              )}
            </div>
          )}
          <nav className="lab-nav">
            <button disabled={i === 0} onClick={() => go(ids[i - 1])}>
              <ArrowLeft />
              上一题
            </button>
            <Link to={'/chapter/' + ch + '#' + unit} title={source?.title}>
              <BookOpen />
              复习原文
            </Link>
            <button
              disabled={i === ids.length - 1}
              onClick={() => go(ids[i + 1])}
            >
              下一题
              <ArrowRight />
            </button>
          </nav>
          {source && <p className="source-note">对应知识点 · {source.title}</p>}
        </>
      ) : (
        <div className="practice">
          {mode === 'draft' ? '暂无未自评的草稿。' : '当前没有待复习题目。'}
          <Link to="/practice?set=exam"> 前往重点题 →</Link>
        </div>
      )}
    </main>
  )
}

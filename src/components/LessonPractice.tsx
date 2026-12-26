import { Link } from 'react-router'
import { useState } from 'react'
import { origins, type Check } from '../content/checkpoints'
import type { GuideSection } from '../content/course'
import { RichParagraph } from './RichText'
import sources from '../content/sources.json'

export function References({ id }: { id: string }) {
  const rows = sources[id as keyof typeof sources]
  if (!rows) return null
  return (
    <details className="refs">
      <summary>
        课件对照 · 原版 {rows.map((r) => r[1] + '–' + r[2]).join('、')} 页
      </summary>
      {rows.map(([name, start, end, m1, m2]) => (
        <div key={start}>
          <b>{name}</b>
          <span>
            原版 {start}–{end}
          </span>
          <span>
            慕课堂 {m1}–{m2}
          </span>
        </div>
      ))}
      <p>按 PDF 阅读器的页序定位主题，可能与幻灯片页脚不同。</p>
    </details>
  )
}
import type { PracticeProps } from '../hooks/useStudyProgress'
import {
  anchorOf,
  bank,
  kindOf,
  variants,
  questionLink,
  chapterOf,
} from '../content/practice'
import { endQuestions } from '../content/endQuestions'

function Choice({
  item,
  selected,
  submit,
  title,
  attempts,
}: {
  item: Check
  selected?: number
  submit: (i: number) => void
  title: string
  attempts?: number
}) {
  const [retry, set] = useState(false)
  const [prompt, options, correct, explanation] = item
  const answered = selected !== undefined && !retry
  return (
    <>
      <small>{title}</small>
      <h3>{prompt}</h3>
      {options.map((opt, i) => (
        <button
          key={i}
          disabled={answered}
          className={
            answered
              ? i === correct
                ? 'right'
                : i === selected
                  ? 'wrong'
                  : ''
              : ''
          }
          onClick={() => {
            submit(i)
            set(false)
          }}
        >
          <b>{'ABCD'[i]}</b>
          {opt}
          {answered && i === correct
            ? ' ✓'
            : answered && i === selected
              ? ' ×'
              : ''}
        </button>
      ))}
      {answered && (
        <div className="reason" role="status">
          <b>
            {selected === correct ? '回答正确' : '再想一想'} · 正确选项{' '}
            {'ABCD'[correct]}
            {attempts ? ' · 已答 ' + attempts + ' 次' : ''}
          </b>
          <RichParagraph text={explanation} />
          <button onClick={() => set(true)}>重新作答</button>
        </div>
      )}
    </>
  )
}
type Props = PracticeProps & { id: string; center?: boolean }
function Written({ id, progress, record }: Props) {
  const [prompt, , , solution] = bank[id]
  const draft = progress.drafts[id] ?? ''
  const rating = progress.ratings[id]
  return (
    <>
      <small>章末自测 · 第 {Number(id.split('-q')[1]) + 1} 题 · 对照自评</small>
      <h3>{prompt}</h3>
      <textarea
        aria-label="写下解题过程"
        value={draft}
        placeholder="写下推导或计算过程，离开后可继续。"
        onChange={(e) => record(id, { type: 'draft', value: e.target.value })}
      />
      <p className="draft-state">
        {rating
          ? rating === 'review'
            ? '已加入待复习'
            : '自评已理解'
          : draft.trim()
            ? '草稿已记录 · 修改后需重新自评'
            : '对照解析后自行评价，不计入自动判分。'}
      </p>
      <details open={!!rating}>
        <summary>查看解析与自评</summary>
        <RichParagraph text={solution} />
        <div className="rating-actions">
          {(['review', 'understood'] as const).map((value) => (
            <button
              key={value}
              aria-pressed={rating === value}
              onClick={() => record(id, { type: 'rate', value })}
            >
              {value === 'review' ? '还需复习' : '已理解'}
            </button>
          ))}
        </div>
      </details>
    </>
  )
}
export function Checkpoint({ id, progress, record, center }: Props) {
  const item = bank[id]
  if (!item) return null
  const title = origins[id]
    ? '改编自 ' + origins[id]
    : kindOf(id) +
      (endQuestions[id]
        ? ' · 第 ' + (Number(id.split('-q')[1]) + 1) + ' 题'
        : '')
  const v = variants[id]
  const answered = progress.answers[id] !== undefined
  const body = (
    <section id={item[2] < 0 ? id : undefined} className="practice">
      {item[2] < 0 ? (
        <Written {...{ id, progress, record }} />
      ) : (
        <Choice
          item={item}
          title={title}
          selected={progress.answers[id]}
          attempts={answered ? (progress.attempts[id] ?? 1) : 0}
          submit={(value) => record(id, { type: 'answer', value })}
        />
      )}
      {answered &&
        (id === 'ch2-s6' || id === 'ch3-s5') &&
        progress.answers[id] !== item[2] && (
          <div className="mistake-hint">
            {id === 'ch2-s6'
              ? progress.answers[id] === 1
                ? '检查 ABC=010。此时 B=1 且 C=0，三项均为 0，D2 应接 0。'
                : '检查 ABC=000。B′C′ 为 1，所以 D0 不能漏掉。'
              : progress.answers[id] === 0
                ? '你提前更新了灯色。观察上升沿前后的状态寄存器。'
                : '当前状态不会立刻变化，但组合逻辑已经根据 TA 算出了次态。'}
            <Link
              to={
                '/chapter/' +
                chapterOf(id) +
                '#' +
                (id === 'ch2-s6' ? 'mux' : 'fsm')
              }
            >
              回电路核对 →
            </Link>
          </div>
        )}
      {answered && v && (
        <details className="variant">
          <summary>
            换一道验证{' '}
            {progress.variants[id] === undefined
              ? ''
              : progress.variants[id] === v[2]
                ? ' · 已答对'
                : ' · 再试一次'}
          </summary>
          <Choice
            item={v}
            title="变式练习 · 单独记录，不改变原题结果"
            selected={progress.variants[id]}
            submit={(value) => record(id, { type: 'variant', value })}
          />
        </details>
      )}
      {!center && (
        <Link className="go-question" to={questionLink(id)}>
          在练习中心打开此题 →
        </Link>
      )}
    </section>
  )
  return item[2] < 0 ? body : <div id={anchorOf(id)}>{body}</div>
}
export function EndQuiz({
  section,
  ...props
}: PracticeProps & { section: GuideSection }) {
  return (
    <div>
      {Object.keys(endQuestions)
        .filter((id) => id.startsWith(section.id + '-q'))
        .map((id) => (
          <Checkpoint key={id} id={id} {...props} />
        ))}
    </div>
  )
}
const pilots: Record<
  string,
  {
    id: string
    code: string
    prompt: string
    choices: string[]
    answer: number
    steps: string[]
    task: string
  }
> = {
  mux: {
    id: 'ch2-s6',
    code: 'int D0 = 0, D1 = 1, S = 0;\nint Y;\nif (S) Y = D1;\nelse   Y = D0;',
    prompt: '只把 S 从 0 改为 1，Y 会怎样变化？',
    choices: ['0 → 1', '1 → 0', '保持 0'],
    answer: 0,
    steps: [
      'S 为 0，条件不成立，选择 D0，输出 0。',
      'S 为 1，选择 D1，输出 1。',
    ],
    task: '下方选择「2 选 1」，保持 D0=0、D1=1。切换 S 后逐级单步，观察哪一路与门被选通。再用「8 选 1」验证随堂题。',
  },
  fsm: {
    id: 'ch3-s5',
    code: 'int state = 0, TA = 0;  // 当前为 S0\nint next = TA ? 0 : 1;\n// 到上升沿时才执行 state = next;',
    prompt: '在 S0 算完 next，还没到时钟沿。state 和 next 分别是多少？',
    choices: ['1，1', '0，1', '0，0'],
    answer: 1,
    steps: [
      'TA 为 0，组合逻辑选中 S1，next 变成 1。',
      '寄存器还没采样，state 仍是 0。到上升沿时 A 灯才从绿转黄。',
    ],
    task: '下方选择交通灯，复位并设 TA=0。先看当前状态和次态，再点「时钟 ↑ 单步」，核对灯色和转移记录。',
  },
}
export function Prediction({
  lab,
  progress,
  record,
}: PracticeProps & { lab: string }) {
  const pilot = pilots[lab]
  if (!pilot) return null
  const { id, code, prompt, choices, answer, steps, task } = pilot
  const choice = progress.predictions[id]
  return (
    <div className="predict" id={id + '-predict'}>
      <strong>从 C 到电路 · {lab === 'mux' ? '条件选择' : '状态更新'}</strong>
      <pre>{code}</pre>
      <h4>{prompt}</h4>
      <div>
        {choices.map((c, i) => (
          <button
            key={i}
            aria-pressed={choice === i}
            onClick={() => record(id, { type: 'predict', value: i })}
          >
            {c}
          </button>
        ))}
      </div>
      {choice !== undefined && (
        <div role="status">
          <b>{choice === answer ? '预测正确' : '再对照两步推导'}</b>
          <ol>
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p>{task}</p>
          <Link to={'/chapter/' + chapterOf(id) + '#' + lab}>动手验证 ↓</Link>
        </div>
      )}
    </div>
  )
}

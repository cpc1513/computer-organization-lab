import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { chapters, visualSectionMap, visualTitles } from '../content/course'
import { trail } from '../content/trail'
import { status, ids, isWritten, sourceUnit } from '../content/practice'
import type { PracticeProps, StudyProgress } from '../hooks/useStudyProgress'
import { Walkthrough } from './Walkthrough'
const goals: Record<number, string> = {
  1: '把数组元素写成二进制，判断同一位模式按不同规则解释时的值。',
  2: '把 C 条件改写成真值表，再用选择器搭出对应电路。',
  3: '区分当前值与次态，沿时钟边沿追踪循环变量的更新。',
  5: '逐位解释进位与溢出，并用存储芯片拼出指定容量的数组。',
  6: '将一次数组读取翻译成 MIPS 指令，算出它的字节地址。',
  7: '沿着加载指令追踪取指、读寄存器、计算地址、访存和写回。',
  8: '判断连续访问和跨步访问的缓存命中情况，估计平均耗时。',
}
const examples: Record<number, string> = {
  1: 'int a[3] = {17, 5, 42};',
  2: 'int x = take ? a[i] : 0;',
  3: 'int next = i + 1;',
  5: 'sum += a[i];',
  6: 'int x = a[1];  // lw $t0, 4($s1)',
  7: 'lw $t0, 4($s1)',
  8: 'for (int i=0; i<3; ++i) sum += a[i];',
}
export function ChapterStart({ id }: { id: number }) {
  return (
    <section className="bridge">
      <small>本章任务 · 从 C 到硬件</small>
      <pre>{examples[id]}</pre>
      <p>{goals[id]}</p>
      <div className="flowlinks">
        <Link to="/map">知识地图与术语</Link>
        <Link to={'/exam/' + id}>章节测试 →</Link>
      </div>
    </section>
  )
}
export function Entry({
  id,
  progress,
  record,
}: PracticeProps & { id: string }) {
  const item = trail[id]
  if (!item) return null
  const [before, term, def, code, prompt, a, b, answer, steps] = item
  const key = 'entry-' + id
  const chosen = progress.predictions[key]
  const lab = visualSectionMap[id]?.[0]
  return (
    <>
      <section className="bridge">
        <div className="flowlinks">
          <small>先想一想 · {term}</small>
          {before && (
            <Link
              to={'/chapter/' + before.split('-')[0].slice(2) + '#' + before}
            >
              先修 · {trail[before][1]} ↗
            </Link>
          )}
        </div>
        <pre>{code}</pre>
        <b>{prompt}</b>
        <div className="row-actions">
          {[a, b].map((v, i) => (
            <button
              key={i}
              aria-pressed={chosen === i}
              onClick={() => record(key, { type: 'predict', value: i })}
            >
              {v}
            </button>
          ))}
        </div>
        {chosen !== undefined && (
          <div role="status">
            <strong>
              {chosen === answer
                ? '预测正确'
                : '再推一次，答案是' + [a, b][answer]}
            </strong>
            <ol>
              {steps.split('|').map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
        )}
        <details>
          <summary>术语解释 · {term}</summary>
          {def}
        </details>
        <div className="flowlinks">
          {lab ? (
            <Link to={'#' + lab}>实验 · {visualTitles[lab]} ↓</Link>
          ) : (
            <Link to="/map">查看知识地图</Link>
          )}
          <Link to={'#' + id + '-check'}>随堂练习 →</Link>
        </div>
      </section>
      <Walkthrough id={id} />
    </>
  )
}
export default function TrailPage({ progress }: { progress: StudyProgress }) {
  const [search, set] = useState('')
  const [weak, filter] = useState(false)
  useEffect(() => {
    document.title = '知识地图 · 计组实验室'
  }, [])
  const graded = ids.filter((id) => !isWritten(id))
  const results = (unit: string) =>
    graded.filter((id) => sourceUnit(id) === unit)
  const missed = (unit: string) =>
    results(unit).filter((id) => status(id, progress) === 'review')
  const selected = Object.keys(trail).filter(
    (id) =>
      trail[id]
        .slice(1, 3)
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()) &&
      (!weak || missed(id).length > 0),
  )
  return (
    <main className="wrap subpage route-map">
      <div className="kicker">
        <i />
        LEARNING PATH
      </div>
      <h1>知识地图</h1>
      <section className="bridge">
        <small>从 C 语言到计算机硬件</small>
        <pre>
          {
            'int a[3] = {17, 5, 42}, sum = 0;\nfor (int i = 0; i < 3; ++i) {\n    sum += a[i];\n}'
          }
        </pre>
        <p>
          第二次循环开始时，sum 为 17。假设 int 占 4 字节，处理器从数组基址加 4
          的位置取出 5，加法器得到 22，寄存器保存结果。三次累加后得到 64。
        </p>
        <p>
          下面按知识点拆解这个例子。学完第 3 章的时序逻辑后，可直接进入第 5
          章学习数字构建模块。
        </p>
        <div className="flowlinks">
          <Link to="/chapter/1">从第一章开始 →</Link>
          <Link to="/exam/all">综合模拟考试 →</Link>
        </div>
      </section>
      <div className="map-tools">
        <input
          aria-label="搜索术语"
          placeholder="搜索术语或解释，如 Cache"
          value={search}
          onChange={(e) => set(e.target.value)}
        />
        <button aria-pressed={weak} onClick={() => filter(!weak)}>
          只看待订正
        </button>
      </div>
      <p>
        共 {selected.length} 个知识点 ·
        按关联选择题的最近答案统计，阅读与自评分开记录。
      </p>
      {chapters.map((c) => {
        const list = c.sections.filter((s) => selected.includes(s.id))
        if (!list.length) return null
        return (
          <section className="panel map-chapter" key={c.id}>
            <div className="flowlinks">
              <h2>
                0{c.id} {c.title}
              </h2>
              <Link to={'/exam/' + c.id}>章节测试 ↗</Link>
            </div>
            <p>{goals[c.id]}</p>
            {list.map(({ id }) => {
              const [pre, name, def] = trail[id]
              const state = status(id, progress)
              const questions = results(id)
              const right = questions.filter(
                (q) => status(q, progress) === 'correct',
              ).length
              const retry = missed(id)[0]
              return (
                <div className="topic-step" key={id}>
                  <Link to={'/chapter/' + c.id + '#' + id}>
                    <b>{name}</b>
                    <span>{def}</span>
                    <small>
                      {progress.completedSections.includes(id)
                        ? '已读'
                        : '未标记阅读'}{' '}
                      · 选择题答对 {right} / {questions.length}
                    </small>
                  </Link>
                  <div>
                    {pre && (
                      <Link
                        to={
                          '/chapter/' + pre.split('-')[0].slice(2) + '#' + pre
                        }
                      >
                        先修 · {trail[pre][1]}
                      </Link>
                    )}
                    <Link
                      to={
                        retry
                          ? '/practice?set=wrong&q=' + retry
                          : '/chapter/' + c.id + '#' + id + '-check'
                      }
                      data-status={retry ? 'review' : state}
                    >
                      {retry
                        ? '订正错题 →'
                        : state === 'correct'
                          ? '已答对 ✓'
                          : '去练习 →'}
                    </Link>
                  </div>
                </div>
              )
            })}
          </section>
        )
      })}
      {!selected.length && (
        <button
          onClick={() => {
            filter(false)
            set('')
          }}
        >
          查看全部知识点
        </button>
      )}
    </main>
  )
}

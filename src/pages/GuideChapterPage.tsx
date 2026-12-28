import { MipsBuild, MipsRoute } from '../diagrams/MipsBuild'
import { Entry, ChapterStart } from './TrailPage'
import type { PracticeProps } from '../hooks/useStudyProgress'
import { Checkpoint, EndQuiz, Prediction } from '../components/LessonPractice'
import { Fragment } from 'react'
import { useLayoutEffect, useState } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useParams,
  useNavigate,
} from 'react-router'
import { ArrowLeft, ArrowRight, Check, Circle } from 'lucide-react'
import {
  chapters,
  getChapter,
  visualSectionMap,
  type GuideBlock,
  type GuideChapter,
} from '../content/course'
import guide from '../content/guide.json'
import { DiagramLibrary } from '../diagrams/DiagramLibrary'
import { RichParagraph } from '../components/RichText'

// Place each experiment immediately after the relevant part of the guide.
const placements: Record<string, number> = {
  abstraction: 4,
  'number-base': 16,
  'signed-bits': 90,
  'sign-extension': 108,
  'noise-margin': 9,
  'cmos-not': 12,
  'cmos-nand': 16,
  'dynamic-power': 5,
  'logic-gates': 9,
  'boolean-algebra': 25,
  'truth-circuit': 5,
  kmap: 25,
  mux: 10,
  decoder: 16,
  'seven-segment': 21,
  'delay-glitch': 14,
  'sr-latch': 17,
  'd-flipflop': 25,
  'register-file': 5,
  'synchronous-loop': 4,
  fsm: 15,
  'setup-hold': 7,
  pipeline: 14,
  'full-adder': 7,
  'ripple-carry': 11,
  alu: 40,
  shifter: 66,
  ieee754: 21,
  'counter-shift': 8,
  'ram-cell': 8,
  'memory-array': 15,
  'mips-registers': 16,
  endian: 32,
  'instruction-encoding': 12,
  'compile-pipeline': 14,
  'branch-address': 18,
  'stack-frames': 45,
  'addressing-modes': 5,
  'implementation-levels': 7,
  'control-decoder': 16,
  'performance-equation': 12,
  'critical-path': 10,
  'memory-hierarchy': 10,
  amat: 9,
  'cache-mapping': 27,
  'set-associative': 46,
  lru: 62,
  'virtual-memory': 34,
  'page-replacement': 44,
  mmio: 9,
  'uart-spi-pwm': 10,
}

function GuideContent({
  block,
  lead = false,
}: {
  block: GuideBlock
  lead?: boolean
}) {
  if (block.type === 'mips')
    return block.lab === 'full' ? null : <MipsBuild lab={block.lab} />
  if (block.type === 'heading')
    return block.level === 3 ? <h3>{block.text}</h3> : <h4>{block.text}</h4>
  if (block.type === 'code')
    return <pre className="guide-code">{block.text}</pre>
  if (block.type === 'bullet') return <RichParagraph text={block.text} bullet />
  if (block.type === 'table') {
    const [header, ...rows] = block.rows
    return (
      <div className="guide-table-wrap">
        <table>
          <thead>
            <tr>
              {header.map((cell, index) => (
                <th key={index}>{cell}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  return <RichParagraph text={block.text} lead={lead} />
}

export default function GuideChapterPage({
  completedSections,
  onToggleSection,
  onVisit,
  progress,
  record,
}: PracticeProps & {
  completedSections: string[]
  onToggleSection: (sectionId: string) => void
  onVisit: (chapterId: number, sectionId: string) => void
}) {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const chapterId = getChapter(id)?.id
  const chapter = (guide.chapters as GuideChapter[]).find(
    (c) => c.id === chapterId,
  )
  const [active, setActive] = useState('')
  useLayoutEffect(() => {
    if (!chapter) return
    document.title = chapter.title + ' · 计组实验室'
    const sections = chapter.sections.map((s) => document.getElementById(s.id)!)
    const anchor = location.hash.slice(1)
    const target =
      anchor &&
      chapter.sections.some(
        (s) =>
          s.id === anchor ||
          s.blocks.some(
            (b) => b.type === 'mips' && 'mips-' + b.lab === anchor,
          ) ||
          s.id + '-walk' === anchor ||
          s.id + '-check' === anchor ||
          s.id + '-predict' === anchor ||
          anchor.startsWith(s.id + '-q') ||
          visualSectionMap[s.id]?.includes(anchor),
      )
        ? document.getElementById(anchor)
        : null
    let last = ''
    function track() {
      if (!sections[0].isConnected) return
      const current =
        sections.filter((el) => el.getBoundingClientRect().top <= 180).pop() ||
        sections[0]
      if (last === current.id) return
      last = current.id
      setActive(last)
      onVisit(chapter!.id, last)
    }
    const frame = requestAnimationFrame(() => {
      if (target) target.scrollIntoView()
      else window.scrollTo(0, 0)
      track()
      window.addEventListener('scroll', track, { passive: true })
    })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', track)
    }
  }, [chapter, location.hash, location.key, onVisit])
  if (!chapter) return <Navigate to="/" replace />
  const chapterIndex = chapters.findIndex((item) => item.id === chapter.id)
  const previous = chapters[chapterIndex - 1],
    next = chapters[chapterIndex + 1]
  const doneCount = chapter.sections.filter((section) =>
    completedSections.includes(section.id),
  ).length
  return (
    <main className="guide-page">
      <section className="guide-chapter-hero">
        <div>
          <span>
            CHAPTER {String(chapter.id).padStart(2, '0')} · {chapter.english}
          </span>
          <h1>{chapter.title}</h1>
          <p>{chapter.summary}</p>
        </div>
        <aside>
          <b>{chapter.sections.length}</b>
          <span>完整知识单元</span>
          <b>{doneCount}</b>
          <span>已完成</span>
        </aside>
      </section>
      <div className="mobile-toc">
        <select
          aria-label="跳转至小节"
          value={active}
          onChange={(e) => {
            navigate('#' + e.target.value)
          }}
        >
          {chapter.sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <Link to={'/library?chapter=' + chapter.id}>本章图库</Link>
      </div>
      <div className="guide-layout">
        <aside className="guide-sidebar">
          <nav className="guide-chapter-switch" aria-label="切换章节">
            {chapters.map((item) => (
              <Link
                className={item.id === chapter.id ? 'active' : ''}
                to={`/chapter/${item.id}`}
                key={item.id}
              >
                <i>{String(item.id).padStart(2, '0')}</i>
                {item.title}
              </Link>
            ))}
          </nav>
          <nav className="guide-section-toc" aria-label="本章目录">
            {chapter.sections.map((section) => (
              <Link
                aria-current={active === section.id ? 'location' : undefined}
                to={`#${section.id}`}
                key={section.id}
              >
                <span>
                  {completedSections.includes(section.id) ? (
                    <Check size={12} />
                  ) : (
                    <Circle size={10} />
                  )}
                </span>
                {section.title}
              </Link>
            ))}
          </nav>
        </aside>
        <article className="guide-article">
          <ChapterStart id={chapter.id} />
          <div className="guide-article-intro">
            <span>本章学习说明</span>
            <p>
              先预测输入变化，再动手验证。随堂练习自动保存，阅读完成后可手动标记。
            </p>
            <Link to={'/practice?set=' + chapter.id}>本章练习 →</Link>
          </div>
          {chapter.sections.map((section, sectionIndex) => {
            const visuals = visualSectionMap[section.id] ?? []

            const done = completedSections.includes(section.id)
            return (
              <section
                className="guide-section"
                id={section.id}
                key={section.id}
              >
                <div className="guide-section-heading">
                  <div>
                    <span>
                      UNIT {String(sectionIndex + 1).padStart(2, '0')} /{' '}
                      {String(chapter.sections.length).padStart(2, '0')}
                    </span>
                    <h2>{section.title}</h2>
                  </div>
                  <button
                    aria-pressed={done}
                    className={
                      done ? 'section-complete done' : 'section-complete'
                    }
                    onClick={() => onToggleSection(section.id)}
                  >
                    <Check size={15} />
                    {done ? '已完成' : '标记完成'}
                  </button>
                </div>
                {section.id==='ch7-s2'&&<MipsRoute/>}
                <Entry id={section.id} progress={progress} record={record} />
                {section.title === '自测题' ? (
                  <EndQuiz {...{ section, progress, record }} />
                ) : (
                  section.blocks.map((block, index) => (
                    <Fragment key={index}>
                      <GuideContent block={block} lead={index === 0} />
                      {visuals
                        .filter((v) =>
                          v === 'single-cycle'
                            ? block.type === 'mips' && block.lab === 'full'
                            : Math.min(
                                placements[v] ?? 2,
                                section.blocks.length,
                              ) ===
                              index + 1,
                        )
                        .map((v) => (
                          <div key={v} className="guide-visual-set">
                            <Prediction
                              lab={v}
                              progress={progress}
                              record={record}
                            />
                            <DiagramLibrary id={v} />
                            {v === 'single-cycle' && (
                              <Link className="pilot-link" to="/assemble">
                                亲手组装 CPU 并运行 C 程序 →
                              </Link>
                            )}
                            {[
                              'single-cycle',
                              'instruction-encoding',
                              'compile-pipeline',
                            ].includes(v) && (
                              <Link className="pilot-link" to="/program">
                                编写 C 程序并跟踪指令 →
                              </Link>
                            )}
                            {v === 'fsm' && (
                              <Link className="pilot-link" to="/fsm">
                                自己画状态图，推导次态方程 →
                              </Link>
                            )}
                            {[
                              'full-adder',
                              'd-flipflop',
                              'logic-gates',
                            ].includes(v) && (
                              <Link className="pilot-link" to="/circuit">
                                到自由电路实验室搭建电路 →
                              </Link>
                            )}
                            {(v === 'mux' || v === 'fsm') && (
                              <Link
                                className="pilot-link"
                                to={'#' + section.id + '-check'}
                              >
                                完成实验，做随堂题与变式 →
                              </Link>
                            )}
                          </div>
                        ))}
                    </Fragment>
                  ))
                )}
                <Checkpoint
                  id={section.id}
                  progress={progress}
                  record={record}
                />
                <div className="unit-end">
                  <button
                    aria-pressed={done}
                    className={
                      done ? 'section-complete done' : 'section-complete'
                    }
                    onClick={() => onToggleSection(section.id)}
                  >
                    <Check size={15} />
                    {done ? '已完成' : '标记完成'}
                  </button>
                  {chapter.sections[sectionIndex + 1] && (
                    <Link to={'#' + chapter.sections[sectionIndex + 1].id}>
                      下一单元
                      <ArrowRight size={16} />
                    </Link>
                  )}
                </div>
              </section>
            )
          })}
        </article>
      </div>
      <nav className="guide-pagination">
        {previous ? (
          <Link to={`/chapter/${previous.id}`}>
            <ArrowLeft size={17} />
            <span>
              <small>上一章</small>
              {previous.title}
            </span>
          </Link>
        ) : (
          <Link to="/">
            <ArrowLeft size={17} />
            <span>
              <small>返回</small>完整学习目录
            </span>
          </Link>
        )}
        <Link to={'/library?chapter=' + chapter.id}>查看本章图库</Link>
        {next ? (
          <Link to={`/chapter/${next.id}`}>
            <span>
              <small>下一章</small>
              {next.title}
            </span>
            <ArrowRight size={17} />
          </Link>
        ) : (
          <Link to="/review">
            <span>
              <small>学习完成</small>查看总进度
            </span>
            <ArrowRight size={17} />
          </Link>
        )}
      </nav>
    </main>
  )
}

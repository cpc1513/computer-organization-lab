import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Grid2X2,
  Layers3,
  Map,
  FlaskConical,
  BookOpenCheck,
  ListChecks,
  FilePenLine,
  History,
  Binary,
  Workflow,
  Activity,
  Cpu,
  CircuitBoard,
  HardDrive,
  Boxes,
  ChartNoAxesColumn,
  MemoryStick,
} from 'lucide-react'
import { allVisuals, chapters } from '../content/course'
import { summary } from '../content/practice'
import type { StudyProgress } from '../hooks/useStudyProgress'
import { CoverArt, LabArt } from './HomeArt'
import './home.css'

const total = chapters.reduce((n, c) => n + c.sections.length, 0)
const topics = [
  [Binary, '数制转换、补码、数字电平与 CMOS'],
  [Workflow, '逻辑门、布尔代数、卡诺图与选择器'],
  [Activity, '触发器、寄存器、有限状态机与流水线'],
  [Boxes, '加法器、ALU、浮点数与存储阵列'],
  [CircuitBoard, 'MIPS 汇编、指令编码、寻址与函数调用'],
  [Cpu, '单周期数据通路、控制信号与性能分析'],
  [HardDrive, 'Cache、虚拟内存、地址翻译与外设'],
] as const
const labs = [
  ['circuit', '自由电路', '/circuit'],
  ['fsm', 'FSM 设计', '/fsm'],
  ['code', '从 C 到 CPU', '/program'],
  ['cpu', '组装 CPU', '/assemble'],
] as const
const featured = ['kmap', 'single-cycle', 'cache-mapping', 'd-flipflop'].map(
  (id) => allVisuals.find((v) => v.id === id)!,
)
const tabs = ['学课程', '做实验', '去复习']

export default function CourseHome({ progress }: { progress: StudyProgress }) {
  useEffect(() => {
    document.title = '计算机组成原理 · 计组实验室'
  }, [])
  const [open, setOpen] = useState<number[]>([])
  const [params, changeTab] = useSearchParams()
  const tab =
    params.get('view') === 'labs' ? 1 : params.get('view') === 'review' ? 2 : 0
  const current =
    chapters.find((c) => c.id === progress.lastChapter) ?? chapters[0]
  const last =
    current.sections.find((s) => s.id === progress.lastSection) ??
    current.sections[0]
  const resume =
    '/chapter/' + current.id + (progress.visited ? '#' + last.id : '')
  const expanded = open.length === chapters.length
  const complete = new Set(progress.completedSections)
  const stats = summary(progress)
  const percent = Math.round((complete.size / total) * 100)
  return (
    <main className="wrap home landing">
      <section className="hero front-cover">
        <div className="cover-text">
          <div className="cover-label">
            <i />
            INTERACTIVE TEXTBOOK
          </div>
          <h1>
            计算机组成原理
            <span aria-hidden="true" />
          </h1>
          <p>
            {progress.visited ? (
              <Link className="last-unit" to={resume}>
                上次学到 · 第 {current.id} 章 ·{' '}
                {last.title.replace(/^\d+\.\s*/, '')}
              </Link>
            ) : (
              '从一行 C 代码出发，亲手搭出一台能运行它的 CPU。'
            )}
          </p>
          <div className="cover-stats">
            <span>
              <BookOpen />
              {chapters.length} 个章节
            </span>
            <span>
              <Layers3 />
              {total} 个知识单元
            </span>
            <Link to="/library">
              <Grid2X2 />
              {allVisuals.length} 张交互图
            </Link>
          </div>
          <div className="cover-links">
            <Link className="read-now" to={resume}>
              {progress.visited ? '继续学习' : '开始学习'}
              <ArrowRight />
            </Link>
            <Link to="/map">
              <Map />
              知识地图
            </Link>
          </div>
        </div>
        <CoverArt />
      </section>
      <nav className="phone-switch" aria-label="首页分区">
        {tabs.map((label, i) => (
          <button
            key={label}
            aria-pressed={i === tab}
            onClick={() =>
              changeTab(i ? { view: i === 1 ? 'labs' : 'review' } : {}, {
                replace: true,
                preventScrollReset: true,
              })
            }
          >
            {label}
          </button>
        ))}
      </nav>
      <div className={'front-columns tab-' + tab}>
        <section className="course-track">
          <div className="section-head shelf-title">
            <h2>
              <BookOpen />
              课程目录
            </h2>
            <button
              onClick={() => setOpen(expanded ? [] : chapters.map((c) => c.id))}
            >
              <ChevronsUpDown />
              {expanded ? '全部收起' : '全部展开'}
            </button>
          </div>
          <div className="book-list">
            {chapters.map((c, index) => {
              const [Icon, subtitle] = topics[index]
              const done = c.sections.filter((s) => complete.has(s.id)).length
              const active = c.id === current.id && done < c.sections.length
              const isOpen = open.includes(c.id)
              return (
                <article
                  key={c.id}
                  className={'chapter unit-card' + (active ? ' current' : '')}
                >
                  <div className="unit-row">
                    <Link to={'/chapter/' + c.id}>
                      <span className={'unit-symbol color' + index}>
                        <Icon />
                      </span>
                      <div className="unit-name">
                        <div>
                          <small>CHAPTER {String(c.id).padStart(2, '0')}</small>
                          {active && (
                            <em>
                              {progress.visited ? '上次学习' : '从这里开始'}
                            </em>
                          )}
                          {done === c.sections.length && (
                            <em>
                              <Check />
                              已完成
                            </em>
                          )}
                        </div>
                        <h3>{c.title}</h3>
                        <p>{subtitle}</p>
                      </div>
                      <div className="unit-count">
                        <span>{c.sections.length} 单元</span>
                        <span>
                          {
                            allVisuals.filter((v) => v.chapterId === c.id)
                              .length
                          }{' '}
                          图示
                        </span>
                      </div>
                    </Link>
                    <button
                      aria-expanded={isOpen}
                      aria-label={(isOpen ? '收起' : '展开') + c.title}
                      aria-controls={'list-' + c.id}
                      onClick={() =>
                        setOpen(
                          isOpen
                            ? open.filter((id) => id !== c.id)
                            : [...open, c.id],
                        )
                      }
                    >
                      <ChevronDown />
                    </button>
                  </div>
                  {done > 0 && (
                    <div className="unit-meter">
                      <i
                        style={{
                          width: (done / c.sections.length) * 100 + '%',
                        }}
                      />
                    </div>
                  )}
                  <div hidden={!isOpen} className="topics" id={'list-' + c.id}>
                    {isOpen && (
                      <>
                        <p>{c.summary}</p>
                        {c.sections.map((s) => (
                          <Link key={s.id} to={'/chapter/' + c.id + '#' + s.id}>
                            {complete.has(s.id) ? <Check /> : <ArrowRight />}
                            {s.title}
                          </Link>
                        ))}
                      </>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <aside className="side-shelf">
          <section className="lab-shelf">
            <div className="shelf-title">
              <h2>
                <FlaskConical />
                实验工坊
              </h2>
              <Link to="/library">
                交互图库
                <ArrowUpRight />
              </Link>
            </div>
            <div className="lab-tiles">
              {labs.map(([art, label, to]) => (
                <Link key={art} to={to} className={'lab-jump ' + art}>
                  <LabArt type={art} />
                  <b>{label}</b>
                  <ArrowUpRight />
                </Link>
              ))}
            </div>
            <Link className="memory-jump" to="/chapter/5#ch5-s4-walk">
              <MemoryStick />
              存储器扩展实验
              <ArrowRight />
            </Link>
          </section>
          <section className="revision-shelf">
            <div className="shelf-title">
              <h2>
                <BookOpenCheck />
                练习与复习
              </h2>
            </div>
            <div className="revision-box">
              <Link to="/practice">
                <ListChecks />
                练习中心<span>已作答 {stats.total} 题</span>
                <ArrowRight />
              </Link>
              <Link to="/practice?set=wrong">
                <History />
                待复习<span>{stats.wrong.length} 题</span>
                <ArrowRight />
              </Link>
              <Link to="/exam/all">
                <FilePenLine />
                综合模拟考试
                <span>
                  {progress.papers.all
                    ? progress.papers.all.submitted
                      ? '查看成绩'
                      : '继续作答'
                    : '14 题'}
                </span>
                <ArrowRight />
              </Link>
            </div>
          </section>
          <section className="progress-shelf">
            <div className="shelf-title">
              <h2>
                <ChartNoAxesColumn />
                学习进度
              </h2>
              <Link to="/review">
                查看详情
                <ArrowUpRight />
              </Link>
            </div>
            <div className="progress-summary">
              <div>
                <span>
                  已完成 {complete.size} / {total} 单元
                </span>
                <b>{percent}%</b>
              </div>
              <progress
                value={complete.size}
                max={total}
                aria-label="课程完成进度"
              />
            </div>
          </section>
        </aside>
      </div>
      <section className="diagram-shelf">
        <div className="shelf-title">
          <h2>
            <Grid2X2 />
            精选交互图
          </h2>
          <Link to="/library">
            浏览全部 {allVisuals.length} 张<ArrowRight />
          </Link>
        </div>
        <div>
          {featured.map((v) => (
            <Link key={v.id} to={'/chapter/' + v.chapterId + '#' + v.id}>
              <img src={'./previews/' + v.id + '.webp'} alt="" loading="lazy" />
              <b>{v.title}</b>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}

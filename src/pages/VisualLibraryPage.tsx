import { lazy, Suspense, useLayoutEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Play } from 'lucide-react'
import { allVisuals, chapters } from '../content/course'

const Experiment = lazy(() =>
  import('../diagrams/DiagramLibrary').then((m) => ({
    default: m.DiagramLibrary,
  })),
)

export default function VisualLibraryPage() {
  const [params, setParams] = useSearchParams()
  const current = chapters.find((c) => String(c.id) === params.get('chapter'))
  const visuals = allVisuals.filter(
    (v) => !current || v.chapterId === current.id,
  )
  const index = visuals.findIndex((v) => v.id === params.get('lab'))
  const selected = visuals[index]
  const chapterQuery = current ? 'chapter=' + current.id + '&' : ''
  const openLab = (id: string) => '/library?' + chapterQuery + 'lab=' + id
  const back = '/library' + (current ? '?chapter=' + current.id : '')
  const focus = params.get('focus')
  useLayoutEffect(() => {
    if (focus)
      document
        .getElementById('card-' + focus)
        ?.scrollIntoView({ block: 'center' })
    else window.scrollTo(0, 0)
    document.title = (selected?.title ?? '交互图库') + ' · 计组实验室'
  }, [selected, focus, current])
  if (selected)
    return (
      <main className="wrap lab-page">
        <nav className="lab-nav">
          <Link to={back + (current ? '&' : '?') + 'focus=' + selected.id}>
            ← 返回图库
          </Link>
          <span>
            {index + 1} / {visuals.length}
          </span>
          <Link to={'/chapter/' + selected.chapterId + '#' + selected.id}>
            查看教材 ↗
          </Link>
        </nav>
        <Suspense
          fallback={<div className="course-loading">正在加载电路…</div>}
        >
          <Experiment
            key={selected.id + (params.get('case') ?? '')}
            id={selected.id}
          />
        </Suspense>
        {selected.id === 'fsm' && (
          <Link className="pilot-link" to="/fsm">
            自己设计状态机 →
          </Link>
        )}
        <nav className="lab-nav">
          {index > 0 && (
            <Link replace to={openLab(visuals[index - 1].id)}>
              ← 上一张
            </Link>
          )}
          {index < visuals.length - 1 && (
            <Link
              replace
              style={{ marginLeft: 'auto' }}
              to={openLab(visuals[index + 1].id)}
            >
              下一张 →
            </Link>
          )}
        </nav>
      </main>
    )
  return (
    <main className="wrap subpage">
      <div className="kicker">
        <i /> VISUAL LIBRARY
      </div>
      <h1>交互图库</h1>
      <Link className="pilot-link" to="/fsm">
        FSM 设计工作台 ↗{' '}
      </Link>
      <Link className="pilot-link" to="/circuit">
        进入自由电路实验室 →
      </Link>
      <p>选择图示开始实验，修改输入，观察输出和信号路径。</p>
      <div className="filters" role="group" aria-label="按章节筛选">
        <button aria-pressed={!current} onClick={() => setParams({})}>
          全部 {allVisuals.length}
        </button>
        {chapters.map((c) => (
          <button
            key={c.id}
            aria-pressed={current === c}
            onClick={() => setParams({ chapter: String(c.id) })}
          >
            {c.title}
          </button>
        ))}
      </div>
      <div className="gallery">
        {visuals.map((v) => (
          <Link
            className="panel"
            key={v.id}
            id={'card-' + v.id}
            to={openLab(v.id)}
          >
            <img src={'./previews/' + v.id + '.webp'} alt="" loading="lazy" />
            <div>
              <small>CHAPTER 0{v.chapterId}</small>
              <h2>
                {v.title}
                <Play />
              </h2>
            </div>
          </Link>
        ))}
      </div>
    </main>
  )
}

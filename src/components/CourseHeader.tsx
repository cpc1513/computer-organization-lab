import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import {
  BookOpen,
  ListChecks,
  ChartNoAxesColumn,
  Grid2X2,
  Search,
  X,
  CircuitBoard,
} from 'lucide-react'
import { allVisuals, chapters } from '../content/course'

const items = [
  {
    title: '组装 CPU · 运行 C 程序',
    label: '综合实验',
    to: '/assemble',
    Icon: CircuitBoard,
  },
  {
    title: '从 C 到 CPU · 编程模拟器',
    label: 'MIPS 汇编与机器码',
    to: '/program',
    Icon: CircuitBoard,
  },
  {
    title: 'FSM 设计工作台 · 状态转移图',
    label: '有限状态机',
    to: '/fsm',
    Icon: CircuitBoard,
  },
  {
    title: '自由电路实验室 · 全加器与接线',
    label: '仿真',
    to: '/circuit',
    Icon: CircuitBoard,
  },
  { title: '知识地图与术语', label: '从 C 到硬件', to: '/map', Icon: BookOpen },
  {
    title: '综合模拟考试与章节测试',
    label: '练习中心',
    to: '/exam/all',
    Icon: ListChecks,
  },
  {
    title: '字扩展、位扩展与字位扩展',
    label: '存储器',
    to: '/chapter/5#ch5-s4-walk',
    Icon: CircuitBoard,
  },
  {
    title: '自动售糖机 · 余额与独热编码',
    label: 'FSM 设计',
    to: '/library?lab=fsm&case=candy',
    Icon: CircuitBoard,
  },
  {
    title: '8 选 1 MUX 接线实验',
    label: '组合逻辑',
    to: '/library?lab=mux&case=wide',
    Icon: CircuitBoard,
  },
  ...chapters.flatMap((c) =>
    c.sections.map((s) => ({
      title: s.title,
      label: c.title,
      to: '/chapter/' + c.id + '#' + s.id,
      Icon: BookOpen,
    })),
  ),
  ...allVisuals.map((v) => ({
    title: v.title,
    label: '交互图库',
    to: '/chapter/' + v.chapterId + '#' + v.id,
    Icon: CircuitBoard,
  })),
]
export function CourseHeader() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const term = query.trim().toLowerCase()
  const results = term
    ? items
        .filter(
          (i) => i.title.toLowerCase().includes(term) || i.label.includes(term),
        )
        .sort(
          (a, b) =>
            Number(b.title.toLowerCase().includes(term)) -
            Number(a.title.toLowerCase().includes(term)),
        )
    : items.filter((i) =>
        ['kmap', 'single-cycle', 'signed-bits', 'cache-mapping'].includes(
          i.to.split('#')[1],
        ),
      )
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        dialog.current?.showModal()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  function go(to: string) {
    dialog.current?.close()
    navigate(to)
  }
  return (
    <header className="topbar">
      <div className="wrap top-inner">
        <Link to="/" className="brand">
          <img src="../favicon.svg" width="36" height="36" alt="" />
          计组实验室
        </Link>
        <nav aria-label="主导航">
          <NavLink to="/" end>
            <BookOpen />
            学习目录
          </NavLink>
          <NavLink to="/library">
            <Grid2X2 />
            交互图库
          </NavLink>
          <NavLink to="/practice">
            <ListChecks />
            练习中心
          </NavLink>
          <NavLink to="/review">
            <ChartNoAxesColumn />
            我的进度
          </NavLink>
        </nav>
        <button
          className="search-trigger"
          aria-label="搜索课程"
          onClick={() => dialog.current?.showModal()}
        >
          <Search />
          <span>搜索知识点、图示…</span>
          <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
        </button>
      </div>
      <dialog
        ref={dialog}
        aria-label="课程搜索"
        onClose={() => setQuery('')}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="search-box">
          <div>
            <Search />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索知识点、指令或图示"
              aria-label="搜索关键词"
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.nativeEvent.isComposing &&
                  results[0]
                )
                  go(results[0].to)
              }}
            />
            <button
              aria-label="关闭搜索"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <p>
            {term
              ? results.length
                ? '找到 ' + results.length + ' 项结果'
                : '未找到结果，试试「补码」或「MIPS」'
              : '推荐图示'}
          </p>
          <section key={term}>
            {results.map(({ to, title, label, Icon }) => (
              <button key={to} onClick={() => go(to)}>
                <Icon />
                <span>
                  {title}
                  <small>{label}</small>
                </span>
              </button>
            ))}
          </section>
        </div>
      </dialog>
    </header>
  )
}

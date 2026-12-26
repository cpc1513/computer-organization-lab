import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { Menu, X, ArrowUpRight } from 'lucide-react'

export function SiteHeader({ visited, lastChapter }: { visited: number; lastChapter: number }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="site-header">
      <Link to="/" className="brand" aria-label="返回首页" onClick={() => setOpen(false)}>
        <span className="brand-mark"><i>0</i><b>→</b><i>1</i></span>
        <span className="brand-copy">ZERO TO COMPUTER<small>计算机组成原理实验室</small></span>
      </Link>
      <button className="icon-button menu-button" onClick={() => setOpen(!open)} aria-label={open ? '关闭导航' : '打开导航'} aria-expanded={open}>
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav className={open ? 'main-nav is-open' : 'main-nav'} aria-label="主导航">
        <Link to="/#path" onClick={() => setOpen(false)}>学习路径</Link>
        <Link to="/#labs" onClick={() => setOpen(false)}>实验索引</Link>
        <NavLink to="/review" onClick={() => setOpen(false)}>复习进度</NavLink>
      </nav>
      <Link className="header-progress" to={`/chapter/${lastChapter}`}>
        <span><b>{String(visited).padStart(2, '0')}</b> / 07 已探索</span>
        <ArrowUpRight size={17} />
      </Link>
    </header>
  )
}

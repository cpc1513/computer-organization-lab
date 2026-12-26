import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowRight, Binary, Network, Clock3, Cpu, Code2, MemoryStick, HardDrive, Check, Play, BookOpen, MoveDown } from 'lucide-react'
import { chapters } from '../content/chapters'
import type { ProgressState } from '../types/course'

const icons = [Binary, Network, Clock3, Cpu, Code2, MemoryStick, HardDrive]

function ProcessorIllustration() {
  return (
    <div className="processor-wrap" aria-label="计算机数据通路艺术化模型">
      <div className="orbit-label orbit-label-a">INSTRUCTION / 0x012A4020</div>
      <div className="orbit-label orbit-label-b">32 BIT · MIPS</div>
      <div className="processor-board">
        <div className="board-grid" />
        <div className="chip-pins chip-pins-top">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        <div className="chip-pins chip-pins-bottom">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        <div className="chip-pins chip-pins-left">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        <div className="chip-pins chip-pins-right">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        <div className="processor-chip">
          <div className="chip-core"><span>CPU</span><b>0→1</b><small>SINGLE CYCLE</small></div>
          <i className="chip-node node-a" /><i className="chip-node node-b" /><i className="chip-node node-c" />
        </div>
        <svg className="board-traces" viewBox="0 0 500 460" fill="none" aria-hidden="true">
          <path d="M0 100H90L135 145H190" /><path d="M0 340H115L165 290H190" /><path d="M310 155H370L420 105H500" /><path d="M310 295H365L425 355H500" />
          <path className="trace-active" d="M0 100H90L135 145H190" /><path className="trace-active delay" d="M310 295H365L425 355H500" />
        </svg>
      </div>
      <div className="floating-bit bit-a">1</div><div className="floating-bit bit-b">0</div><div className="floating-bit bit-c">1</div>
    </div>
  )
}

export default function Home({ progress }: { progress: ProgressState }) {
  const location = useLocation()
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [location.hash])
  const next = chapters.find((chapter) => chapter.id === progress.lastChapter) ?? chapters[0]

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="live-dot" />INTERACTIVE COMPUTER ARCHITECTURE</div>
          <h1>从一枚比特，<br />到<span>一台计算机。</span></h1>
          <p>沿着信号、逻辑、状态与指令的层次，亲手搭建你的理解。七个章节，一组可步进的数字实验，让每一条数据通路都有迹可循。</p>
          <div className="hero-actions">
            <Link className="button button-primary" to={`/chapter/${next.slug}`}><Play size={17} fill="currentColor" />{progress.visited.length ? '继续上次学习' : '从二进制开始'}<ArrowRight size={17} /></Link>
            <a className="text-link" href="#path">查看学习路径<MoveDown size={16} /></a>
          </div>
          <div className="hero-specs"><span><b>07</b> 章节</span><span><b>08</b> 核心实验</span><span><b>32</b> 位 MIPS</span></div>
        </div>
        <ProcessorIllustration />
        <div className="hero-index">SCROLL TO EXPLORE <i /></div>
      </section>

      <section className="learning-section" id="path">
        <div className="section-heading">
          <div><span className="section-code">SYSTEM MAP / 学习路径</span><h2>抽象层层向上，<br />理解环环相扣。</h2></div>
          <p>每个章节都从一个关键问题出发。先建立概念，再进入实验，最后用例题校准理解。课件页码保留在每个知识单元中。</p>
        </div>
        <div className="path-layout">
          <div className="chapter-path">
            {chapters.map((chapter, index) => {
              const Icon = icons[index]
              const visited = progress.visited.includes(chapter.id)
              const done = progress.completedLabs.includes(chapter.id)
              return (
                <Link to={`/chapter/${chapter.slug}`} className="chapter-row" key={chapter.id}>
                  <div className="chapter-node"><span>{String(chapter.id).padStart(2, '0')}</span><i /></div>
                  <div className="chapter-icon"><Icon size={23} strokeWidth={1.5} /></div>
                  <div className="chapter-main"><span>{chapter.english}</span><h3>{chapter.title}</h3><p>{chapter.subtitle}</p></div>
                  <div className="chapter-meta"><span>{chapter.topics.length} 个知识单元</span><span>{chapter.duration}</span></div>
                  <div className={done ? 'chapter-status done' : visited ? 'chapter-status active' : 'chapter-status'}>{done ? <><Check size={14} />实验完成</> : visited ? '继续学习' : '开始探索'}<ArrowRight size={18} /></div>
                </Link>
              )
            })}
          </div>
          <aside className="path-aside">
            <div className="aside-sticky">
              <span className="aside-label">YOUR CURRENT POSITION</span>
              <div className="progress-dial" style={{ '--progress': `${progress.visited.length / 7 * 360}deg` } as React.CSSProperties}><div><b>{Math.round(progress.visited.length / 7 * 100)}%</b><span>路径探索</span></div></div>
              <h3>{next.title}</h3><p>{next.mission}</p>
              <Link to={`/chapter/${next.slug}`} className="button button-outline">进入当前章节<ArrowRight size={16} /></Link>
              <div className="study-note"><BookOpen size={18} /><span>建议顺序学习。第 6、7 章的 MIPS 实验会复用前面所有层次。</span></div>
            </div>
          </aside>
        </div>
      </section>

      <section className="labs-section" id="labs">
        <div className="section-heading compact"><div><span className="section-code">VIRTUAL BENCH / 实验索引</span><h2>不是观看，而是操作。</h2></div><p>切换输入、推进时钟、构造缺失。所有画面由同一组计算状态驱动。</p></div>
        <div className="lab-grid">
          {chapters.map((chapter, index) => {
            const Icon = icons[index]
            return <Link to={`/chapter/${chapter.slug}#lab`} className="lab-card" key={chapter.id}><div className="lab-card-top"><Icon size={24} /><span>LAB {String(chapter.id).padStart(2, '0')}</span></div><h3>{chapter.labName}</h3><p>{chapter.mission}</p><div>进入实验<ArrowRight size={17} /></div></Link>
          })}
          <div className="lab-card lab-card-summary"><span className="section-code">ONE SOURCE OF TRUTH</span><strong>3D × 2D × 公式</strong><p>装置、波形、状态和讲解同步更新，让抽象关系变成可验证的因果。</p></div>
        </div>
      </section>
      <footer className="site-footer"><div className="brand-copy">ZERO TO COMPUTER<small>基于课程 Ch1–Ch8 课件重构</small></div><p>严谨概念 · 实时模拟 · 本地进度</p><a href="#top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>回到顶部 ↑</a></footer>
    </main>
  )
}

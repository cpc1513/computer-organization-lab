import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Target } from 'lucide-react'
import { chapters, getChapter } from '../content/chapters'
import { Formula } from '../components/Formula'
import { Quiz } from '../components/Quiz'
import { BinaryLab } from '../labs/BinaryLab'
import { LogicLab } from '../labs/LogicLab'
import { SequentialLab } from '../labs/SequentialLab'
import { AluLab } from '../labs/AluLab'
import { MipsEncodingLab } from '../labs/MipsEncodingLab'
import { CpuLab } from '../labs/CpuLab'
import { MemoryLab } from '../labs/MemoryLab'
import type { ProgressState } from '../types/course'

const labs = [BinaryLab, LogicLab, SequentialLab, AluLab, MipsEncodingLab, CpuLab, MemoryLab]

export default function ChapterPage({ progress, visitChapter, recordAnswer, completeLab }: {
  progress: ProgressState
  visitChapter: (id: number) => void
  recordAnswer: (chapterId: number, questionIndex: number, answer: number) => void
  completeLab: (id: number) => void
}) {
  const { id } = useParams()
  const chapter = getChapter(id)
  const location = useLocation()
  const [activeTopic, setActiveTopic] = useState(0)
  useEffect(() => {
    if (!chapter) return
    visitChapter(chapter.id)
    document.title = `${chapter.title} · 计算机组成原理实验室`
    if (location.hash === '#lab') window.setTimeout(() => document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' }), 80)
    else window.scrollTo({ top: 0 })
  }, [chapter, location.hash, visitChapter])
  if (!chapter) return <Navigate to="/" replace />
  const index = chapters.findIndex((item) => item.id === chapter.id)
  const previous = chapters[index - 1], next = chapters[index + 1]
  const topic = chapter.topics[activeTopic]
  const ActiveLab = labs[index]
  const answered = chapter.quiz.filter((_, questionIndex) => progress.quizAnswers[`${chapter.id}-${questionIndex}`] !== undefined).length
  return <main className="chapter-page">
    <section className="chapter-hero">
      <div className="chapter-breadcrumb"><Link to="/#path"><ArrowLeft size={15} />学习路径</Link><ChevronRight size={14} /><span>MODULE {String(chapter.id).padStart(2, '0')}</span></div>
      <div className="chapter-hero-grid">
        <div className="chapter-heading"><span className="section-code">{chapter.english.toUpperCase()}</span><h1>{chapter.title}</h1><p>{chapter.description}</p><div className="chapter-tags"><span>{chapter.duration}</span><span>{chapter.topics.length} 知识单元</span><span>1 交互实验</span></div></div>
        <div className="objective-panel"><div><Target size={19} /><span>完成本章后，你能够</span></div>{chapter.objectives.map((objective, objectiveIndex) => <p key={objective}><i>{String(objectiveIndex + 1).padStart(2, '0')}</i>{objective}</p>)}<a href="#concepts">开始学习<ArrowRight size={16} /></a></div>
      </div>
      <div className="chapter-watermark">{String(chapter.id).padStart(2, '0')}</div>
    </section>

    <section className="concept-section" id="concepts">
      <div className="concept-nav"><span className="section-code"><BookOpen size={15} />KNOWLEDGE UNITS</span><h2>概念地图</h2><div>{chapter.topics.map((item, topicIndex) => <button className={activeTopic === topicIndex ? 'active' : ''} onClick={() => setActiveTopic(topicIndex)} key={item.title}><i>{String(topicIndex + 1).padStart(2, '0')}</i><span>{item.title}<small>{item.english}</small></span><ArrowRight size={16} /></button>)}</div><p>内容依据 {chapter.source} 重构，页码对应原课件 PDF。</p></div>
        <article className="concept-content" key={topic.title}><div className="concept-content-head"><span>UNIT {String(activeTopic + 1).padStart(2, '0')} / {String(chapter.topics.length).padStart(2, '0')}</span><span>PDF · {topic.pages}</span></div><h2>{topic.title}</h2><h3>{topic.english}</h3><p className="concept-lead">{topic.summary}</p>{topic.details.map((detail) => <p key={detail}>{detail}</p>)}{topic.formula && <Formula>{topic.formula}</Formula>}{topic.example && <div className="concept-example"><span>EXAMPLE / 例题</span><p>{topic.example}</p></div>}<div className="unit-pagination"><button disabled={activeTopic === 0} onClick={() => setActiveTopic(activeTopic - 1)}><ArrowLeft size={15} />上一单元</button><button onClick={() => activeTopic < chapter.topics.length - 1 ? setActiveTopic(activeTopic + 1) : document.getElementById('lab')?.scrollIntoView({ behavior: 'smooth' })}>{activeTopic < chapter.topics.length - 1 ? '下一单元' : '进入实验'}<ArrowRight size={15} /></button></div></article>
    </section>

    <ActiveLab completed={progress.completedLabs.includes(chapter.id)} onComplete={() => completeLab(chapter.id)} />

    <section className="quiz-section" id="quiz"><div className="quiz-heading"><span className="section-code">KNOWLEDGE CHECK / 即时校准</span><h2>三个问题，检查理解。</h2><p>{answered} / {chapter.quiz.length} 已作答 · 作答后可随时修改，系统会保存当前选择。</p></div><Quiz questions={chapter.quiz} chapterId={chapter.id} answers={progress.quizAnswers} onAnswer={recordAnswer} /></section>

    <nav className="chapter-pagination" aria-label="章节导航">{previous ? <Link to={`/chapter/${previous.slug}`}><ArrowLeft size={18} /><span><small>上一章</small>{previous.title}</span></Link> : <Link to="/"><ArrowLeft size={18} /><span><small>返回</small>学习地图</span></Link>}<div><Check size={18} /><span>{progress.completedLabs.includes(chapter.id) ? '本章实验已完成' : '完成实验后进入下一章'}</span></div>{next ? <Link to={`/chapter/${next.slug}`}><span><small>下一章</small>{next.title}</span><ArrowRight size={18} /></Link> : <Link to="/review"><span><small>完成路径</small>查看复习进度</span><ArrowRight size={18} /></Link>}</nav>
  </main>
}

import { Link } from 'react-router'
import { ArrowRight, Check, RotateCcw } from 'lucide-react'
import { chapters } from '../content/chapters'
import type { ProgressState } from '../types/course'

export default function ReviewPage({ progress, onReset }: { progress: ProgressState; onReset: () => void }) {
  const answerKeys = Object.keys(progress.quizAnswers)
  const correct = chapters.reduce((total, chapter) => total + chapter.quiz.filter((question, index) => progress.quizAnswers[`${chapter.id}-${index}`] === question.answer).length, 0)
  return (
    <main className="review-page">
      <div className="review-hero"><span className="section-code">LEARNING LEDGER / 复习进度</span><h1>把理解变成<br />可以回看的轨迹。</h1><p>进度只保存在当前浏览器中。重新进入任意实验，随时修正你的答案与观察。</p></div>
      <section className="review-metrics"><div><b>{progress.visited.length}<small>/ 7</small></b><span>已探索章节</span></div><div><b>{progress.completedLabs.length}<small>/ 7</small></b><span>已完成实验</span></div><div><b>{correct}<small>/ {answerKeys.length || 21}</small></b><span>当前答对题目</span></div></section>
      <section className="review-list"><div className="review-list-head"><h2>章节记录</h2><button className="text-button" onClick={() => { if (window.confirm('确定清除本浏览器中的全部学习进度吗？')) onReset() }}><RotateCcw size={15} />重置进度</button></div>
        {chapters.map((chapter) => <Link to={`/chapter/${chapter.slug}`} className="review-row" key={chapter.id}><span className="review-number">{String(chapter.id).padStart(2, '0')}</span><div><h3>{chapter.title}</h3><p>{chapter.english}</p></div><span>{progress.completedLabs.includes(chapter.id) ? <><Check size={15} />实验完成</> : progress.visited.includes(chapter.id) ? '已打开，待完成实验' : '尚未开始'}</span><ArrowRight size={18} /></Link>)}
      </section>
    </main>
  )
}

import type { ReactNode } from 'react'
import { Check, FlaskConical } from 'lucide-react'

export function LabFrame({ title, mission, scene, children, footer, completed, onComplete }: {
  title: string
  mission: string
  scene: ReactNode
  children: ReactNode
  footer?: ReactNode
  completed: boolean
  onComplete: () => void
}) {
  return (
    <section className="lab-section" id="lab">
      <div className="lab-title-row"><div><span className="section-code"><FlaskConical size={15} />INTERACTIVE LAB</span><h2>{title}</h2></div><p>{mission}</p></div>
      <div className="lab-workbench">
        <div className="lab-visual">{scene}<div className="visual-status"><span className="live-dot" />LIVE SIMULATION</div></div>
        <div className="lab-panel">{children}</div>
      </div>
      <div className="lab-footer"><div>{footer}</div><button className={completed ? 'complete-button is-complete' : 'complete-button'} onClick={onComplete}><Check size={17} />{completed ? '实验已完成' : '标记实验完成'}</button></div>
    </section>
  )
}

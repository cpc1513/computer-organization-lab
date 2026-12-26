import { useEffect, useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { BitToggle } from '../components/BitToggle'
import { PlaybackControls } from '../components/PlaybackControls'
import { stepFlipFlop, timingViolation } from '../simulation/sequential'
import type { Bit } from '../simulation/logic'
import type { LabProps } from './types'

function Waveform({ d, clk, q }: { d: Bit; clk: Bit; q: Bit }) {
  const high = 25, low = 75
  const path = (value: Bit) => `M0 ${value ? high : low} H60 ${value ? high : low} L60 ${value ? low : high}`
  return <div className="waveform">{[['D', d], ['CLK', clk], ['Q', q]].map(([label, value]) => <div key={String(label)}><span>{label}</span><svg viewBox="0 0 60 100" preserveAspectRatio="none"><path d="M0 25H60M0 75H60" className="wave-grid" /><path d={path(value as Bit)} className={label === 'CLK' ? 'wave-line clock' : 'wave-line'} /><path d="M48 10V90" className="edge-line" /></svg><b>{value}</b></div>)}</div>
}

export function SequentialLab({ completed, onComplete }: LabProps) {
  const [d, setD] = useState<Bit>(1), [q, setQ] = useState<Bit>(0), [clk, setClk] = useState<Bit>(0)
  const [offset, setOffset] = useState(-3), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1)
  const violation = timingViolation(offset)
  const toggleClock = () => {
    const next = clk ? 0 : 1
    setQ((current) => stepFlipFlop(current, d, clk, next))
    setClk(next)
  }
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(toggleClock, 850 / speed)
    return () => window.clearInterval(timer)
  })
  const reset = () => { setPlaying(false); setClk(0); setQ(0); setOffset(-3) }
  return <LabFrame title="D 触发器与状态实验" mission="推进时钟，让 D 在上升沿被采样。移动数据变化时刻，观察建立/保持窗口内的采样风险。" completed={completed} onComplete={onComplete}
    scene={<DeviceScene kind="flipflop" signals={{ d, q, clk }} />}
    footer={<span><b>约束窗口：</b>建立时间 2 ns，保持时间 1 ns。实验使用理想边沿触发模型。</span>}>
    <div className="bit-controls"><BitToggle label="DATA D" value={d} onChange={setD} /><BitToggle label="CLOCK" value={clk} onChange={toggleClock} /></div>
    <PlaybackControls playing={playing} onToggle={() => setPlaying(!playing)} onStep={() => { setPlaying(false); toggleClock() }} onReset={reset} speed={speed} onSpeedChange={setSpeed} />
    <Waveform d={d} clk={clk} q={q} />
    <div className="timing-control"><label>数据变化相对上升沿 <b>{offset > 0 ? '+' : ''}{offset.toFixed(1)} ns</b><input type="range" min="-4" max="4" step="0.5" value={offset} onChange={(event) => setOffset(Number(event.target.value))} /></label><div className="timing-axis"><span>−4 ns</span><i className="setup-zone">SETUP</i><i className="hold-zone">HOLD</i><span>+4 ns</span></div></div>
    <p className={violation ? 'panel-note warning' : 'panel-note'}>{violation === 'setup' ? '建立时间违例：数据距离有效边沿太近，采样结果不可信。' : violation === 'hold' ? '保持时间违例：边沿后数据过早变化，采样结果不可信。' : '数据避开采样禁区，满足当前理想约束。'}</p>
  </LabFrame>
}

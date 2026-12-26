import { useEffect, useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { BitToggle } from '../components/BitToggle'
import { PlaybackControls } from '../components/PlaybackControls'
import { evaluateGates, truthTable } from '../simulation/logic'
import type { LabProps } from './types'

export function LogicLab({ completed, onComplete }: LabProps) {
  const [a, setA] = useState<0 | 1>(1), [b, setB] = useState<0 | 1>(1), [c, setC] = useState<0 | 1>(0)
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1), [stage, setStage] = useState(3)
  const result = evaluateGates(a, b, c)
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setStage((current) => current >= 3 ? 0 : current + 1), 700 / speed)
    return () => window.clearInterval(timer)
  }, [playing, speed])
  return <LabFrame title="门电路与传播延迟实验" mission="切换三个输入并单步传播，比较每一级门的输出。真值表当前行与 3D 电路保持同步。" completed={completed} onComplete={onComplete}
    scene={<DeviceScene kind="logic" signals={{ a, b, c }} />}
    footer={<span><b>当前功能：</b>Y = (A · B) + (B · C)。传播阶段仅揭示计算顺序，稳态真值表保持不变。</span>}>
    <div className="bit-controls"><BitToggle label="A" value={a} onChange={(value) => { setA(value); setStage(0) }} /><BitToggle label="B" value={b} onChange={(value) => { setB(value); setStage(0) }} /><BitToggle label="C" value={c} onChange={(value) => { setC(value); setStage(0) }} /></div>
    <PlaybackControls playing={playing} onToggle={() => setPlaying(!playing)} onStep={() => { setPlaying(false); setStage((stage + 1) % 4) }} onReset={() => { setPlaying(false); setStage(0) }} speed={speed} onSpeedChange={setSpeed} />
    <div className="propagation-track">{['输入变化', 'AND 级', 'OR 级', '输出稳定'].map((label, index) => <div className={index <= stage ? 'active' : ''} key={label}><i /><span>{label}</span><small>{index === 0 ? '0 ns' : `${index * 5} ns`}</small></div>)}</div>
    <div className="mini-truth-table"><div className="truth-head"><span>A</span><span>B</span><span>C</span><span>Y</span></div>{truthTable().map((row) => <div className={row.a === a && row.b === b && row.c === c ? 'current' : ''} key={`${row.a}${row.b}${row.c}`}><span>{row.a}</span><span>{row.b}</span><span>{row.c}</span><b>{row.y}</b></div>)}</div>
    <p className="panel-note">当前 A·B = {result.and}，B·C = {b & c}，所以 Y = <b>{result.y}</b>。当两条路径长度不同，过渡期间应等待传播延迟后再采样。</p>
  </LabFrame>
}

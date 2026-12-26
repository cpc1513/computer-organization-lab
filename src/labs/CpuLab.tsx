import { useCallback, useEffect, useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { PlaybackControls } from '../components/PlaybackControls'
import { executeMips, initialMipsState, registerName, type MipsInstruction } from '../simulation/mips'
import type { LabProps } from './types'

const program: { label: string; instruction: MipsInstruction }[] = [
  { label: 'lw $t0, 4($t1)', instruction: { kind: 'lw', rs: 9, rt: 8, immediate: 4 } },
  { label: 'add $t0, $t2, $t3', instruction: { kind: 'add', rs: 10, rt: 11, rd: 8 } },
  { label: 'sw $t2, 0($t1)', instruction: { kind: 'sw', rs: 9, rt: 10, immediate: 0 } },
  { label: 'beq $t2, $t3, 2', instruction: { kind: 'beq', rs: 10, rt: 11, immediate: 2 } },
]
const stages = ['取指', '译码与读寄存器', 'ALU 执行', '数据存储器访问', '写回与更新 PC']
const makeInitialState = () => {
  const state = initialMipsState()
  state.registers[9] = 0x1000
  state.registers[10] = 5
  state.registers[11] = 5
  return state
}

export function CpuLab({ completed, onComplete }: LabProps) {
  const [programIndex, setProgramIndex] = useState(0), [stage, setStage] = useState(0), [cpu, setCpu] = useState(makeInitialState)
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(1)
  const selected = program[programIndex]
  const reset = useCallback(() => { setCpu(makeInitialState()); setStage(0); setPlaying(false) }, [])
  const advance = useCallback(() => {
    if (stage < 4) setStage(stage + 1)
    else { setCpu((current) => executeMips(selected.instruction, current)); setStage(0) }
  }, [stage, selected.instruction])
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(advance, 900 / speed)
    return () => window.clearInterval(timer)
  }, [playing, speed, advance])
  const kind = selected.instruction.kind
  return <LabFrame title="单周期 MIPS 数据通路" mission="选择一条指令并单步执行。观察功能部件、控制信号、寄存器和存储器如何共同完成状态更新。" completed={completed} onComplete={onComplete}
    scene={<DeviceScene kind="mips" activeStage={stage} camera={[0, 3.8, 10.5]} />}
    footer={<span><b>当前动作：</b>{stages[stage]} · PC = <code>0x{cpu.pc.toString(16).toUpperCase()}</code></span>}>
    <label className="field-label">指令选择<select value={programIndex} onChange={(event) => { setProgramIndex(Number(event.target.value)); setStage(0); setPlaying(false) }}>{program.map((item, index) => <option value={index} key={item.label}>{item.label}</option>)}</select></label>
    <div className="assembly-line cpu-assembly"><span>CURRENT INSTRUCTION</span><code>{selected.label}</code></div>
    <PlaybackControls playing={playing} onToggle={() => setPlaying(!playing)} onStep={() => { setPlaying(false); advance() }} onReset={reset} speed={speed} onSpeedChange={setSpeed} />
    <div className="stage-steps">{stages.map((label, index) => <button className={index === stage ? 'active' : index < stage ? 'passed' : ''} onClick={() => { setPlaying(false); setStage(index) }} key={label}><i>{index + 1}</i><span>{label}</span></button>)}</div>
    <div className="register-monitor"><div className="monitor-head"><span>ARCHITECTURAL STATE</span><b>HEX / DECIMAL</b></div>{[8, 9, 10, 11].map((index) => <div key={index}><span>{registerName(index)}</span><code>0x{cpu.registers[index].toString(16).toUpperCase().padStart(8, '0')}</code><b>{cpu.registers[index]}</b></div>)}</div>
    <div className="control-word"><span>CONTROL</span><code>{kind === 'lw' ? 'RegWrite=1 · MemRead=1 · MemtoReg=1 · ALUSrc=1' : kind === 'sw' ? 'RegWrite=0 · MemWrite=1 · ALUSrc=1' : kind === 'add' ? 'RegWrite=1 · RegDst=1 · ALUSrc=0' : `RegWrite=0 · Branch=1 · Zero=${cpu.registers[10] === cpu.registers[11] ? 1 : 0}`}</code></div>
    <p className="panel-note">完成“写回与更新 PC”后再次单步，才会提交当前指令并取下一条。$zero 始终为 0。</p>
  </LabFrame>
}

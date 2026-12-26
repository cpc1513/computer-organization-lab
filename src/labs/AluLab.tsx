import { useMemo, useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { runAlu, type AluOperation } from '../simulation/alu'
import type { LabProps } from './types'

const operations: AluOperation[] = ['ADD', 'SUB', 'AND', 'OR', 'SLT']
const parse = (value: string) => Number.isFinite(Number(value)) ? Number(value) : 0

export function AluLab({ completed, onComplete }: LabProps) {
  const [a, setA] = useState('0x7FFFFFFF'), [b, setB] = useState('1'), [operation, setOperation] = useState<AluOperation>('ADD')
  const [floatInput, setFloatInput] = useState('1.0')
  const result = runAlu(parse(a), parse(b), operation)
  const floatBits = useMemo(() => {
    const buffer = new ArrayBuffer(4)
    const view = new DataView(buffer)
    view.setFloat32(0, Number(floatInput))
    return view.getUint32(0).toString(2).padStart(32, '0')
  }, [floatInput])
  return <LabFrame title="ALU 与进位链实验" mission="比较算术、逻辑和有符号比较操作。默认输入会展示最大正数加一后的补码溢出。" completed={completed} onComplete={onComplete}
    scene={<DeviceScene kind="alu" signals={{ a: parse(a) & 1, b: parse(b) & 1, result: result.unsigned & 1, zero: Number(result.zero), overflow: Number(result.overflow), operation: operations.indexOf(operation) }} />}
    footer={<span><b>浮点观察：</b><input className="inline-input" value={floatInput} onChange={(event) => setFloatInput(event.target.value)} aria-label="IEEE 754 浮点数值" /><span className="float-bits">S {floatBits[0]} · E {floatBits.slice(1, 9)} · F {floatBits.slice(9)}</span></span>}>
    <div className="operation-tabs">{operations.map((item) => <button className={operation === item ? 'active' : ''} onClick={() => setOperation(item)} key={item}>{item}</button>)}</div>
    <div className="number-inputs alu-inputs"><label>操作数 A<input value={a} onChange={(event) => setA(event.target.value)} spellCheck={false} /></label><span>{operation === 'ADD' ? '+' : operation === 'SUB' ? '−' : operation === 'SLT' ? '<' : operation === 'AND' ? '&' : '|'}</span><label>操作数 B<input value={b} onChange={(event) => setB(event.target.value)} spellCheck={false} /></label></div>
    <div className="alu-result"><span>RESULT / SIGNED</span><strong>{result.result}</strong><code>0x{result.unsigned.toString(16).toUpperCase().padStart(8, '0')}</code><div>{result.bits.replace(/(.{4})(?=.)/g, '$1 ')}</div></div>
    <div className="flag-grid three"><div className={result.zero ? 'flag active' : 'flag'}><span>ZERO</span><b>{Number(result.zero)}</b><small>结果全零</small></div><div className={result.carry ? 'flag active' : 'flag'}><span>CARRY</span><b>{Number(result.carry)}</b><small>无符号进位</small></div><div className={result.overflow ? 'flag warning' : 'flag'}><span>OVERFLOW</span><b>{Number(result.overflow)}</b><small>有符号溢出</small></div></div>
    <p className={result.overflow ? 'panel-note warning' : 'panel-note'}>{operation === 'SLT' ? 'SLT 按 32 位补码解释两个操作数；−1 会小于 1。' : result.overflow ? '两个正数相加得到负位模式，真实结果超出 32 位补码范围。' : '进位与溢出服务于不同解释：无符号看 Carry，有符号看 Overflow。'}</p>
  </LabFrame>
}

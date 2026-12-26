import { useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { BitToggle } from '../components/BitToggle'
import { addBinary } from '../simulation/bits'
import type { LabProps } from './types'

export function BinaryLab({ completed, onComplete }: LabProps) {
  const [mode, setMode] = useState<'bits' | 'cmos'>('bits')
  const [width, setWidth] = useState(4)
  const [a, setA] = useState(7)
  const [b, setB] = useState(1)
  const [input, setInput] = useState<0 | 1>(0)
  const result = addBinary(a, b, width)
  return <LabFrame title="比特与 CMOS 实验" mission="先构造一次补码溢出，再向下观察反相器怎样用晶体管产生相反逻辑电平。" completed={completed} onComplete={onComplete}
    scene={<DeviceScene kind="cmos" signals={{ a: mode === 'cmos' ? input : result.unsigned & 1 }} />}
    footer={<span><b>模型层级：</b>补码采用固定位宽整数；CMOS 采用理想开关级模型。</span>}>
    <div className="segmented"><button className={mode === 'bits' ? 'active' : ''} onClick={() => setMode('bits')}>补码运算器</button><button className={mode === 'cmos' ? 'active' : ''} onClick={() => setMode('cmos')}>CMOS 反相器</button></div>
    {mode === 'bits' ? <>
      <div className="panel-section"><label className="field-label">位宽<select value={width} onChange={(event) => setWidth(Number(event.target.value))}><option value={4}>4 bit</option><option value={8}>8 bit</option><option value={16}>16 bit</option><option value={32}>32 bit</option></select></label>
        <div className="number-inputs"><label>操作数 A<input type="number" value={a} onChange={(event) => setA(Number(event.target.value))} /></label><span>+</span><label>操作数 B<input type="number" value={b} onChange={(event) => setB(Number(event.target.value))} /></label></div>
      </div>
      <div className="binary-readout"><span>BINARY / {width} BIT</span><strong>{result.bits.replace(/(.{4})(?=.)/g, '$1 ')}</strong><div><span>无符号 <b>{result.unsigned}</b></span><span>补码 <b>{result.signed}</b></span><span>十六进制 <b>0x{result.unsigned.toString(16).toUpperCase().padStart(Math.ceil(width / 4), '0')}</b></span></div></div>
      <div className="flag-grid"><div className={result.carry ? 'flag active' : 'flag'}><span>CARRY</span><b>{Number(result.carry)}</b><small>无符号进位</small></div><div className={result.overflow ? 'flag warning' : 'flag'}><span>OVERFLOW</span><b>{Number(result.overflow)}</b><small>补码溢出</small></div></div>
      <p className={result.overflow ? 'panel-note warning' : 'panel-note'}>{result.overflow ? `真实结果 ${a} + ${b} 超出 ${width} 位补码范围，因此发生溢出。` : `当前结果在 ${width} 位补码范围内。尝试 4 位模式下的 7 + 1。`}</p>
    </> : <>
      <div className="panel-section"><span className="field-label">输入逻辑电平</span><BitToggle label="INPUT A" value={input} onChange={setInput} /></div>
      <div className="cmos-readout"><div><span>PMOS</span><b>{input ? '截止' : '导通'}</b></div><i>→</i><div><span>OUTPUT Y</span><b>{input ? 0 : 1}</b></div><i>←</i><div><span>NMOS</span><b>{input ? '导通' : '截止'}</b></div></div>
      <p className="panel-note">稳态下上拉与下拉不会同时导通。切换输入，观察输出节点被接到 VDD 或 GND。</p>
    </>}
  </LabFrame>
}

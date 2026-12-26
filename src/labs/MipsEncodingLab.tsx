import { useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { decodeFields, encodeMips, registerName, type MipsInstruction } from '../simulation/mips'
import type { LabProps } from './types'

const registerOptions = [8, 9, 10, 11, 12, 13, 14, 15]

function RegisterSelect({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  return <label>{label}<select value={value} onChange={(event) => onChange(Number(event.target.value))}>{registerOptions.map((index) => <option value={index} key={index}>{registerName(index)} / {index}</option>)}</select></label>
}

export function MipsEncodingLab({ completed, onComplete }: LabProps) {
  const [kind, setKind] = useState<MipsInstruction['kind']>('add')
  const [rs, setRs] = useState(9), [rt, setRt] = useState(10), [rd, setRd] = useState(8), [immediate, setImmediate] = useState(4)
  const instruction: MipsInstruction = { kind, rs, rt, rd, immediate }
  const encoded = encodeMips(instruction)
  const fields = decodeFields(encoded)
  const binary = encoded.toString(2).padStart(32, '0')
  const segments = kind === 'add' ? [{ name: 'op', bits: 6, value: 0 }, { name: 'rs', bits: 5, value: fields.rs }, { name: 'rt', bits: 5, value: fields.rt }, { name: 'rd', bits: 5, value: fields.rd }, { name: 'shamt', bits: 5, value: 0 }, { name: 'funct', bits: 6, value: 0x20 }] : [{ name: 'op', bits: 6, value: fields.opcode }, { name: 'rs', bits: 5, value: fields.rs }, { name: 'rt', bits: 5, value: fields.rt }, { name: 'immediate', bits: 16, value: fields.immediate }]
  return <LabFrame title="MIPS 指令编码实验" mission="切换指令和寄存器编号，观察固定 32 位机器码如何被划分为规整字段。" completed={completed} onComplete={onComplete}
    scene={<DeviceScene kind="mips" activeStage={1} />}
    footer={<span><b>当前机器码：</b><code>0x{encoded.toString(16).toUpperCase().padStart(8, '0')}</code><span className="byte-order">LE 字节：{[0, 8, 16, 24].map((shift) => ((encoded >>> shift) & 255).toString(16).padStart(2, '0').toUpperCase()).join(' ')}</span></span>}>
    <div className="operation-tabs"><button className={kind === 'add' ? 'active' : ''} onClick={() => setKind('add')}>ADD · R</button><button className={kind === 'lw' ? 'active' : ''} onClick={() => setKind('lw')}>LW · I</button><button className={kind === 'beq' ? 'active' : ''} onClick={() => setKind('beq')}>BEQ · I</button></div>
    <div className="register-selects"><RegisterSelect label="rs" value={rs} onChange={setRs} /><RegisterSelect label="rt" value={rt} onChange={setRt} />{kind === 'add' ? <RegisterSelect label="rd" value={rd} onChange={setRd} /> : <label>immediate<input type="number" value={immediate} onChange={(event) => setImmediate(Number(event.target.value))} /></label>}</div>
    <div className="assembly-line"><span>ASSEMBLY</span><code>{kind === 'add' ? `add ${registerName(rd)}, ${registerName(rs)}, ${registerName(rt)}` : kind === 'lw' ? `lw ${registerName(rt)}, ${immediate}(${registerName(rs)})` : `beq ${registerName(rs)}, ${registerName(rt)}, ${immediate}`}</code></div>
    <div className="instruction-fields">{segments.map((segment) => <div style={{ flexGrow: segment.bits }} key={segment.name}><span>{segment.name}</span><b>{segment.value.toString(2).padStart(segment.bits, '0')}</b><small>{segment.bits} bit</small></div>)}</div>
    <div className="machine-word">{binary.replace(/(.{4})(?=.)/g, '$1 ')}</div>
    <p className="panel-note">I 型 immediate 占低 16 位。LW 把它符号扩展后与 rs 相加；BEQ 把它作为相对 PC+4 的字偏移。</p>
  </LabFrame>
}

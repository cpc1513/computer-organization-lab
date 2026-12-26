import { Run, Wire } from './Signals'
import { useState } from 'react'
import { Block, DiagramCanvas, Flow, LogicGate } from './shared'
import { runAlu, type AluOperation } from '../simulation/alu'

export { FullAdderDiagram } from './CombinationalDiagrams'
export function RippleCarryDiagram() {
  const [a, setA] = useState(7),
    [b, setB] = useState(1)
  const [stage, advance] = useState(3)
  const sum = (a + b) & 15,
    carryOut = a + b > 15 ? 1 : 0
  const aBits = a.toString(2).padStart(4, '0'),
    bBits = b.toString(2).padStart(4, '0'),
    sumBits = sum.toString(2).padStart(4, '0')
  return (
    <div>
      <div className="diagram-controls">
        <label>
          A（0…15）
          <input
            type="number"
            min="0"
            max="15"
            value={a}
            onChange={(event) =>
              setA(Math.max(0, Math.min(15, Number(event.target.value))))
            }
          />
        </label>
        <label>
          B（0…15）
          <input
            type="number"
            min="0"
            max="15"
            value={b}
            onChange={(event) =>
              setB(Math.max(0, Math.min(15, Number(event.target.value))))
            }
          />
        </label>
        <button onClick={() => advance((stage + 1) % 4)}>下一位</button>
        <Run step={() => advance((stage + 1) % 4)} />
      </div>
      <DiagramCanvas viewBox="0 0 900 390" label="四位行波进位加法器">
        {[0, 1, 2, 3].map((index) => (
          <g key={index}>
            <Block
              x={95 + index * 195}
              y={130}
              width={140}
              height={100}
              title={`FA ${index}`}
              subtitle={`${aBits[3 - index]} + ${bBits[3 - index]} → ${sumBits[3 - index]}`}
              active={index === stage}
            />
            <text
              x={165 + 195 * index}
              y="260"
              textAnchor="middle"
              className="diagram-value"
            >
              Cin={((a % 2 ** index) + (b % 2 ** index)) >> index}
            </text>
            {index < 3 && (
              <Flow
                d={`M${235 + 195 * index} 180H${290 + 195 * index}`}
                control
                active={index <= stage}
              />
            )}
          </g>
        ))}
        <Flow d="M40 180H95" control />
        <Flow d="M820 180H870" control />
        <text x="450" y="80" textAnchor="middle" className="diagram-heading">
          {aBits} + {bBits} = {sumBits} · Cout={carryOut}
        </text>
        <text x="450" y="300" textAnchor="middle" className="diagram-value">
          C0 → FA0 → C1 → FA1 → C2 → FA2 → C3 → FA3 → C4
        </text>
        <text
          x="450"
          y="345"
          textAnchor="middle"
          className="diagram-small-label"
        >
          每一位的和可以局部计算，但最终进位必须穿过整条链。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function AluDiagram() {
  const [a, setA] = useState(7),
    [b, setB] = useState(1),
    [operation, setOperation] = useState<AluOperation>('ADD')
  const result = runAlu(a, b, operation, 4)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          A
          <input
            type="number"
            value={a}
            onChange={(event) => setA(Number(event.target.value))}
          />
        </label>
        <label>
          B
          <input
            type="number"
            value={b}
            onChange={(event) => setB(Number(event.target.value))}
          />
        </label>
        <label>
          ALUControl
          <select
            value={operation}
            onChange={(event) =>
              setOperation(event.target.value as AluOperation)
            }
          >
            {['ADD', 'SUB', 'AND', 'OR', 'SLT'].map((op) => (
              <option key={op}>{op}</option>
            ))}
          </select>
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 390" label="ALU 数据通路">
        <Block
          x={100}
          y={85}
          width={140}
          height={70}
          title={`A = ${a}`}
          subtitle={aBits(a)}
          active
        />
        <Block
          x={100}
          y={230}
          width={140}
          height={70}
          title={`B = ${b}`}
          subtitle={aBits(b)}
          active
        />
        <path
          d="M370 70L590 120L590 280L370 330L370 245L410 200L370 155Z"
          className="alu-outline"
        />
        <text x="480" y="185" textAnchor="middle" className="diagram-heading">
          ALU
        </text>
        <text x="480" y="220" textAnchor="middle" className="diagram-value">
          {operation}
        </text>
        <Flow d="M240 120H370" />
        <Flow d="M240 265H370" />
        <Flow d="M590 200H700" />
        <Block
          x={700}
          y={165}
          width={140}
          height={72}
          title={`结果 = ${result.signed}`}
          subtitle={result.bits}
          active
        />
        <Block
          x={300}
          y={330}
          width={100}
          height={45}
          title={`Z=${Number(result.zero)}`}
          active={result.zero}
        />
        <Block
          x={440}
          y={330}
          width={100}
          height={45}
          title={`C=${Number(result.carry)}`}
          active={result.carry}
        />
        <Block
          x={580}
          y={330}
          width={120}
          height={45}
          title={`V=${Number(result.overflow)}`}
          active={result.overflow}
        />
      </DiagramCanvas>
    </div>
  )
}

const aBits = (value: number) => value.toString(2).padStart(4, '0')
export function ShifterDiagram() {
  const [value, setValue] = useState(0b1010),
    [arithmetic, setArithmetic] = useState(false)
  const shifted = arithmetic
    ? ((value >> 1) | (value & 8 ? 8 : 0)) & 15
    : (value << 1) & 15
  return (
    <div>
      <div className="diagram-controls">
        <label>
          4 位输入
          <input
            type="number"
            min="0"
            max="15"
            value={value}
            onChange={(event) =>
              setValue(Math.max(0, Math.min(15, Number(event.target.value))))
            }
          />
        </label>
        <button
          className={!arithmetic ? 'active' : ''}
          onClick={() => setArithmetic(false)}
        >
          左移 · 乘 2
        </button>
        <button
          className={arithmetic ? 'active' : ''}
          onClick={() => setArithmetic(true)}
        >
          算术右移 · 除 2
        </button>
      </div>
      <DiagramCanvas viewBox="0 0 900 330" label="移位器">
        <text x="450" y="45" textAnchor="middle" className="diagram-heading">
          {aBits(value)} → {aBits(shifted)}
        </text>
        {aBits(value)
          .split('')
          .map((bit, index) => (
            <g key={index}>
              <rect
                x={200 + index * 110}
                y="95"
                width="80"
                height="70"
                className={bit === '1' ? 'bit-cell active' : 'bit-cell'}
              />
              <text
                x={240 + index * 110}
                y="140"
                textAnchor="middle"
                className="diagram-bit-value"
              >
                {bit}
              </text>
              <Flow
                d={`M${240 + 110 * index} 165L${240 + 110 * index + (arithmetic ? 110 : -110)} 219`}
                control
              />
              <Block
                x={200 + 110 * index}
                y={219}
                width={80}
                height={40}
                title={aBits(shifted)[index]}
                active={aBits(shifted)[index] === '1'}
              />
            </g>
          ))}
        <text x="450" y="306" textAnchor="middle" className="diagram-value">
          {arithmetic
            ? '复制符号位，右移保持补码符号。'
            : '低位补 0；若最高有效位丢失，固定字长下仍可能溢出。'}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function Ieee754Diagram() {
  const [value, setValue] = useState(-0.75)
  const view = new DataView(new ArrayBuffer(4))
  view.setFloat32(0, value)
  const bits = view.getUint32(0).toString(2).padStart(32, '0')
  const exponent = Number.parseInt(bits.slice(1, 9), 2)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          十进制数值
          <input
            type="number"
            step="0.25"
            value={value}
            onChange={(event) => setValue(Number(event.target.value))}
          />
        </label>
        <code>
          0x{view.getUint32(0).toString(16).toUpperCase().padStart(8, '0')}
        </code>
      </div>
      <DiagramCanvas viewBox="0 0 900 340" label="IEEE 754 单精度">
        <text x="450" y="45" textAnchor="middle" className="diagram-heading">
          正规数 N = (−1)^S × (1.F)₂ × 2^(E−127)
        </text>
        <rect x="100" y="90" width="70" height="90" className="ieee-sign" />
        <rect
          x="170"
          y="90"
          width="240"
          height="90"
          className="ieee-exponent"
        />
        <rect
          x="410"
          y="90"
          width="390"
          height="90"
          className="ieee-fraction"
        />
        <text x="135" y="140" textAnchor="middle" className="diagram-bit-value">
          {bits[0]}
        </text>
        <text x="290" y="140" textAnchor="middle" className="diagram-value">
          {bits.slice(1, 9)}
        </text>
        <text x="605" y="140" textAnchor="middle" className="diagram-value">
          {bits.slice(9)}
        </text>
        <text
          x="135"
          y="210"
          textAnchor="middle"
          className="diagram-small-label"
        >
          S · 1 bit
        </text>
        <text
          x="290"
          y="210"
          textAnchor="middle"
          className="diagram-small-label"
        >
          E · 8 bit = {exponent}
        </text>
        <text
          x="605"
          y="210"
          textAnchor="middle"
          className="diagram-small-label"
        >
          F · 23 bit
        </text>
        <text x="450" y="275" textAnchor="middle" className="diagram-heading">
          {exponent === 0
            ? bits.slice(9).includes('1')
              ? '次正规数 · 指数 −126 · 隐含前导 0'
              : '零 · 阶码和尾数均为 0'
            : exponent === 255
              ? '特殊值 · 无穷或 NaN'
              : (bits[0] === '1' ? '负数' : '正数') +
                ' · 实际指数 ' +
                (exponent - 127) +
                ' · 尾数隐含前导 1'}
        </text>
        <text
          x="450"
          y="310"
          textAnchor="middle"
          className="diagram-small-label"
        >
          阶码全 0 / 全 1 用于次正规数、零、无穷与 NaN，不能套普通公式。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function CounterShiftDiagram() {
  const [value, setValue] = useState(1)
  return (
    <div>
      <div className="diagram-controls">
        <button onClick={() => setValue((value + 1) & 15)}>计数 +1</button>
        <button onClick={() => setValue(((value << 1) & 15) | (value >> 3))}>
          循环左移
        </button>
        <button onClick={() => setValue(0)}>复位</button>
      </div>
      <DiagramCanvas viewBox="0 0 900 300" label="计数器与移位寄存器">
        {value
          .toString(2)
          .padStart(4, '0')
          .split('')
          .map((bit, index) => (
            <g key={index}>
              <Block
                x={180 + index * 145}
                y={85}
                width={105}
                height={90}
                title={`Q${3 - index} = ${bit}`}
                subtitle="D FLIP-FLOP"
                active={bit === '1'}
              />
              {index < 3 && (
                <Flow
                  d={`M${325 + 145 * index} 130H${285 + 145 * index}`}
                  control
                />
              )}
            </g>
          ))}
        <text x="450" y="235" textAnchor="middle" className="diagram-heading">
          当前状态 {value} · 下一状态由时钟统一更新
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function MemoryArrayDiagram() {
  const [address, setAddress] = useState(6)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          4 位地址
          <input
            type="range"
            min="0"
            max="15"
            value={address}
            onChange={(event) => setAddress(Number(event.target.value))}
          />
        </label>
        <span>
          地址 {address.toString(2).padStart(4, '0')} → 行{' '}
          {Math.floor(address / 4)} · 列 {address % 4}
        </span>
      </div>
      <DiagramCanvas viewBox="0 0 900 440" label="存储阵列地址译码">
        <Block
          x={50}
          y={150}
          width={150}
          height={110}
          title="ADDRESS"
          subtitle="译码器"
          active
        />
        <Flow
          d={`M200 205H255V${94 + Math.floor(address / 4) * 75}H310`}
          control
        />
        {Array.from({ length: 16 }, (_, index) => (
          <g key={index}>
            <rect
              x={310 + (index % 4) * 120}
              y={65 + Math.floor(index / 4) * 75}
              width="100"
              height="58"
              className={
                address === index ? 'memory-cell active' : 'memory-cell'
              }
            />
            <text
              x={360 + (index % 4) * 120}
              y={100 + Math.floor(index / 4) * 75}
              textAnchor="middle"
              className="diagram-value"
            >
              cell {index}
            </text>
          </g>
        ))}
        <text
          x="450"
          y="405"
          textAnchor="middle"
          className="diagram-small-label"
        >
          行译码选择字线，列选择把目标位单元接到数据线；地址不需要逐一比较所有单元。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function RamCellDiagram() {
  const [bit, set] = useState(1),
    [age, wait] = useState(0)
  return (
    <div>
      <div className="diagram-controls">
        {[0, 1].map((v) => (
          <button
            key={v}
            onClick={() => {
              set(v)
              wait(0)
            }}
          >
            写入 {v}
          </button>
        ))}
        <button onClick={() => wait(Math.min(age + 1, 4))}>等待一拍</button>
        <button disabled={age >= 4} onClick={() => wait(0)}>
          刷新
        </button>
      </div>
      <DiagramCanvas viewBox="0 0 840 378" label="SRAM 与 DRAM 保存一位数据">
        <text x="196" y="40" textAnchor="middle" className="diagram-heading">
          SRAM · 交叉反馈
        </text>
        <LogicGate type="NOT" x={160} y={80} active={!bit} />
        <g transform="rotate(180 197.5 228)">
          <LogicGate type="NOT" x={160} y={196} active={!!bit} />
        </g>
        <Wire d="M235 112H310V228H235" value={1 - bit} />
        <Wire d="M160 228H85V112H160" value={bit} />
        <text x="62" y="178" className="diagram-value">
          {bit}
        </text>
        <text x="328" y="178" className="diagram-value">
          {1 - bit}
        </text>
        <text x="196" y="319" textAnchor="middle" className="diagram-label">
          持续供电，保持 {bit}
        </text>
        <text x="618" y="40" textAnchor="middle" className="diagram-heading">
          DRAM · 电荷衰减示意
        </text>
        <Block x={537} y={71} width={162} height={58} title="访问晶体管" />
        <path
          d="M618 129V183M553 183H683M553 198H683M618 198V255M590 255H646M602 265H634"
          fill="none"
          stroke="#245642"
          strokeWidth="3"
        />
        <rect
          x="553"
          y="186"
          height="9"
          width={(130 * bit * (4 - age)) / 4}
          fill="#0b9068"
        />
        <text x="618" y="319" textAnchor="middle" className="diagram-label">
          {age >= 4
            ? '超过保持期，数据不可靠'
            : '第 ' + age + ' 拍 · 读出 ' + bit}
        </text>
      </DiagramCanvas>
      <div className="readout">
        示意保持期为 4 拍。请在数据失效前刷新 DRAM，对比 SRAM 的反馈保持。
      </div>
    </div>
  )
}

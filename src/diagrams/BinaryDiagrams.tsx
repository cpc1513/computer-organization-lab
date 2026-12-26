import { Explore } from './Signals'
import { useState } from 'react'
import { BitButton, Block, DiagramCanvas, Flow, StaticTable } from './shared'
import { toBits, toSigned } from '../simulation/bits'

export function AbstractionDiagram() {
  const layers = [
    ['应用程序', 'C = A × B'],
    ['指令集 ISA', 'add / lw / beq'],
    ['微体系结构', 'datapath + control'],
    ['数字逻辑', 'AND / register'],
    ['器件与物理', 'CMOS / electron'],
  ]
  return (
    <Explore
      steps={[
        ['应用', '描述要解决的任务，例如计算乘积。'],
        ['指令集', '将程序翻译为机器可以执行的指令。'],
        ['微体系结构', '控制器调度数据通路执行指令。'],
        ['逻辑', '逻辑门运算，寄存器保存结果。'],
        ['器件', '晶体管的导通与截止形成数字电平。'],
      ]}
    >
      {(active) => (
        <DiagramCanvas
          viewBox="0 0 900 440"
          label="计算机从程序到器件的抽象层次"
        >
          {layers.map(([title, subtitle], index) => (
            <g key={title}>
              <Block
                x={130 + index * 33}
                y={25 + index * 72}
                width={570 - index * 66}
                height={58}
                title={title}
                subtitle={subtitle}
                active={index === active}
              />
              {index < layers.length - 1 && (
                <Flow d={`M415 ${83 + index * 72}V${97 + index * 72}`} />
              )}
            </g>
          ))}
          <text x="720" y="215" className="diagram-value">
            隐藏细节
          </text>
          <text x="720" y="240" className="diagram-small-label">
            保留可靠接口
          </text>
          <text
            x="450"
            y="425"
            textAnchor="middle"
            className="diagram-small-label"
          >
            每一层只向上一层承诺功能；抽象隐藏细节，接口保留可靠约定。
          </text>
        </DiagramCanvas>
      )}
    </Explore>
  )
}

export function NumberBaseDiagram() {
  const [width, setWidth] = useState(8)
  const [value, setValue] = useState(172)
  const bits = toBits(value, width)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          位宽
          <select
            value={width}
            onChange={(event) => {
              const next = Number(event.target.value)
              setWidth(next)
              setValue((current) => current % 2 ** next)
            }}
          >
            <option value={4}>4 bit</option>
            <option value={8}>8 bit</option>
            <option value={16}>16 bit</option>
          </select>
        </label>
        <label>
          十进制数值
          <input
            type="number"
            min="0"
            max={2 ** width - 1}
            value={value}
            onChange={(event) =>
              setValue(
                Math.max(
                  0,
                  Math.min(2 ** width - 1, Number(event.target.value)),
                ),
              )
            }
          />
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 350" label="数制转换与位权">
        <text x="450" y="38" textAnchor="middle" className="diagram-heading">
          按位权展开，而不是“背进制”
        </text>
        {bits.split('').map((bit, index) => {
          const power = bits.length - index - 1
          return (
            <g key={index}>
              <rect
                x={65 + index * (770 / bits.length)}
                y="80"
                width={Math.min(62, 720 / bits.length)}
                height="70"
                rx="5"
                className={bit === '1' ? 'bit-cell active' : 'bit-cell'}
              />
              <text
                x={
                  65 +
                  index * (770 / bits.length) +
                  Math.min(62, 720 / bits.length) / 2
                }
                y="124"
                textAnchor="middle"
                className="diagram-bit-value"
              >
                {bit}
              </text>
              <text
                x={
                  65 +
                  index * (770 / bits.length) +
                  Math.min(62, 720 / bits.length) / 2
                }
                y="174"
                textAnchor="middle"
                className="diagram-small-label"
              >
                2^{power}
              </text>
            </g>
          )
        })}
        <text x="450" y="222" textAnchor="middle" className="diagram-value">
          {bits.replace(/(.{4})(?=.)/g, '$1 ')}₂ = {value}₁₀ = 0x
          {value.toString(16).toUpperCase()}₁₆
        </text>
        <text x="450" y="275" textAnchor="middle" className="diagram-label">
          无符号范围：0 … {2 ** width - 1}
        </text>
        <text
          x="450"
          y="307"
          textAnchor="middle"
          className="diagram-small-label"
        >
          当前位模式只描述信息；数值解释还取决于位宽与符号约定。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function SignedBitsDiagram() {
  const [bits, setBits] = useState<(0 | 1)[]>([1, 1, 1, 1])
  const value = Number.parseInt(bits.join(''), 2)
  const signed = toSigned(value, 4)
  return (
    <div>
      <DiagramCanvas viewBox="0 0 900 400" label="四位补码位权">
        <text x="450" y="40" textAnchor="middle" className="diagram-heading">
          最高位拥有负权：−2³
        </text>
        {bits.map((bit, index) => (
          <g
            key={index}
            onClick={() =>
              setBits(
                bits.map((item, itemIndex) =>
                  itemIndex === index ? (item ? 0 : 1) : item,
                ),
              )
            }
            className="clickable-cell"
          >
            <rect
              x={170 + index * 145}
              y="85"
              width="105"
              height="90"
              rx="6"
              className={bit ? 'bit-cell active' : 'bit-cell'}
            />
            <text
              x={222 + index * 145}
              y="140"
              textAnchor="middle"
              className="diagram-bit-value"
            >
              {bit}
            </text>
            <text
              x={222 + index * 145}
              y="202"
              textAnchor="middle"
              className="diagram-value"
            >
              {index === 0 ? '−8' : 2 ** (3 - index)}
            </text>
          </g>
        ))}
        <text x="450" y="260" textAnchor="middle" className="diagram-heading">
          无符号 {value} · 补码 {signed}
        </text>
        <text x="450" y="302" textAnchor="middle" className="diagram-label">
          {bits[0]
            ? `−8 + ${value - 8} = ${signed}`
            : `0 + ${value} = ${signed}`}
        </text>
        <text
          x="450"
          y="350"
          textAnchor="middle"
          className="diagram-small-label"
        >
          点击位模式 · 4 位补码范围 −8 … +7
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function SignExtensionDiagram() {
  const [value, setValue] = useState(-5)
  const source = toBits(value, 4)
  const extended = toBits(value, 8)
  const zero = toBits(value, 4).padStart(8, '0')
  return (
    <div>
      <div className="diagram-controls">
        <label>
          4 位补码数值
          <input
            type="number"
            min="-8"
            max="7"
            value={value}
            onChange={(event) =>
              setValue(Math.max(-8, Math.min(7, Number(event.target.value))))
            }
          />
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 360" label="符号扩展与零扩展">
        <text x="110" y="80" className="diagram-label">
          原值 4 bit
        </text>
        <text x="494" textAnchor="middle" y="80" className="diagram-value">
          {source} = {value}
        </text>
        <text x="110" y="155" className="diagram-label">
          符号扩展
        </text>
        {extended.split('').map((bit, index) => (
          <g key={index}>
            <rect
              x={310 + index * 48}
              y="120"
              width="40"
              height="55"
              className={
                index < 4
                  ? 'bit-cell extension'
                  : bit === '1'
                    ? 'bit-cell active'
                    : 'bit-cell'
              }
            />
            <text
              x={330 + index * 48}
              y="154"
              textAnchor="middle"
              className="diagram-value"
            >
              {bit}
            </text>
          </g>
        ))}
        <text
          x="494"
          y="205"
          textAnchor="middle"
          className="diagram-small-label"
        >
          高 4 位复制符号位
        </text>
        <text x="110" y="265" className="diagram-label">
          零扩展
        </text>
        <text x="494" y="270" textAnchor="middle" className="diagram-value">
          {zero} = {Number.parseInt(zero, 2)}
        </text>
        <text
          x="494"
          y="320"
          textAnchor="middle"
          className="diagram-small-label"
        >
          适合无符号量，不保持负数补码数值
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function NoiseMarginDiagram() {
  const [voltage, setVoltage] = useState(3.4)
  const state =
    voltage <= 1.5
      ? '合法 LOW 输入'
      : voltage >= 3.5
        ? '合法 HIGH 输入'
        : '非法 / 不确定区'
  return (
    <div>
      <div className="diagram-controls">
        <label>
          输入电压 {voltage.toFixed(1)} V
          <input
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={voltage}
            onChange={(event) => setVoltage(Number(event.target.value))}
          />
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 330" label="逻辑电平与噪声容限">
        <rect x="190" y="55" width="150" height="70" className="voltage-high" />
        <rect
          x="190"
          y="125"
          width="150"
          height="70"
          className="voltage-illegal"
        />
        <rect x="190" y="195" width="150" height="70" className="voltage-low" />
        <text x="110" y="95" className="diagram-label">
          HIGH
        </text>
        <text x="110" y="165" className="diagram-label">
          非法区
        </text>
        <text x="110" y="235" className="diagram-label">
          LOW
        </text>
        <text x="365" y="100" className="diagram-small-label">
          V_IH = 3.5 V
        </text>
        <text x="365" y="200" className="diagram-small-label">
          V_IL = 1.5 V
        </text>
        <Flow d={`M150 ${265 - voltage * 42}H530`} control />
        <circle cx="520" cy={265 - voltage * 42} r="10" fill="#4b64c4" />
        <text x="570" y={270 - voltage * 42} className="diagram-value">
          {voltage.toFixed(1)} V · {state}
        </text>
        <text
          x="450"
          y="305"
          textAnchor="middle"
          className="diagram-small-label"
        >
          数字抽象保留噪声容限，让再生后的 0/1 仍可被下一级可靠判断。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function CmosNotDiagram() {
  const [input, setInput] = useState<0 | 1>(0)
  return (
    <DiagramCanvas viewBox="0 0 900 430" label="CMOS 反相器">
      <text x="455" y="35" textAnchor="middle" className="diagram-heading">
        互补上拉与下拉网络
      </text>
      <BitButton label="A" value={input} onChange={setInput} x={90} y={175} />
      <Flow d="M156 208H245V140H330" control />
      <Flow d="M245 208V290H330" control />
      <circle cx="245" cy="208" r="4" fill="#5263c1" />
      <text x="385" y="65" className="diagram-value">
        VDD
      </text>
      <Flow d="M400 75V105" active={!input} />
      <Block
        x={330}
        y={105}
        width={140}
        height={70}
        title="PMOS"
        subtitle={input ? 'OFF · 截止' : 'ON · 导通'}
        active={!input}
      />
      <Block
        x={330}
        y={255}
        width={140}
        height={70}
        title="NMOS"
        subtitle={input ? 'ON · 导通' : 'OFF · 截止'}
        active={Boolean(input)}
      />
      <Flow d="M400 175V210" active={!input} />
      <Flow d="M400 210V255" active={Boolean(input)} />
      <Flow d="M400 325V365" active={Boolean(input)} />
      <text x="380" y="400" className="diagram-value">
        GND
      </text>
      <Flow d="M400 210H680" active={!input} />
      <Block
        x={680}
        y={175}
        width={105}
        height={70}
        title={`Y = ${input ? 0 : 1}`}
        subtitle={input ? 'LOW' : 'HIGH'}
        active={!input}
      />
      <text x="570" y="150" className="diagram-small-label">
        稳态不会同时导通
      </text>
    </DiagramCanvas>
  )
}

export function CmosNandDiagram() {
  const [a, setA] = useState<0 | 1>(1),
    [b, setB] = useState<0 | 1>(1)
  const y = a & b ? 0 : 1
  return (
    <div>
      <DiagramCanvas viewBox="0 0 900 415" label="CMOS NAND 串并联结构">
        <BitButton label="A" value={a} onChange={setA} x={55} y={100} />
        <BitButton label="B" value={b} onChange={setB} x={55} y={240} />
        <text x="400" y="28" className="diagram-value">
          VDD
        </text>
        {[a, b].map((v, i) => (
          <g key={i}>
            <Flow d={`M420 36H${300 + 240 * i}V68`} active={!v} />
            <Block
              x={230 + i * 240}
              y={68}
              width={140}
              height={58}
              title={'PMOS ' + (i ? 'B' : 'A')}
              subtitle={v ? '截止' : '导通'}
              active={!v}
            />
            <Flow d={`M${300 + 240 * i} 126V165H420`} active={!v} />
            <Block
              x={350}
              y={195 + 78 * i}
              width={140}
              height={55}
              title={'NMOS ' + (i ? 'B' : 'A')}
              subtitle={v ? '导通' : '截止'}
              active={!!v}
            />
          </g>
        ))}
        <Flow d="M420 165V195" active={!y} />
        <Flow d="M420 250V273" active={!y} />
        <Flow d="M420 328V360" active={!y} />
        <text x="400" y="385" className="diagram-value">
          GND
        </text>
        <Flow d="M420 165V175H723" active={!!y} />
        <Block
          x={723}
          y={145}
          width={120}
          height={60}
          title={'Y = ' + y}
          active={!!y}
        />
        <text x="560" y="250" className="diagram-label">
          上拉并联 · 下拉串联
        </text>
        <text x="560" y="290" className="diagram-value">
          Y = ¬(A·B) = {y}
        </text>
      </DiagramCanvas>
      <StaticTable
        headers={['A', 'B', 'Y']}
        rows={[
          [0, 0, 1],
          [0, 1, 1],
          [1, 0, 1],
          [1, 1, 0],
        ]}
        highlight={(a << 1) | b}
      />
    </div>
  )
}

export function DynamicPowerDiagram() {
  const [voltage, setVoltage] = useState(1.2),
    [frequency, setFrequency] = useState(1)
  const power = voltage ** 2 * frequency
  return (
    <div>
      <div className="diagram-controls">
        <label>
          VDD {voltage.toFixed(1)} V
          <input
            type="range"
            min="0.6"
            max="2"
            step="0.1"
            value={voltage}
            onChange={(event) => setVoltage(Number(event.target.value))}
          />
        </label>
        <label>
          频率 {frequency.toFixed(1)} GHz
          <input
            type="range"
            min="0.2"
            max="2"
            step="0.1"
            value={frequency}
            onChange={(event) => setFrequency(Number(event.target.value))}
          />
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 340" label="动态功耗">
        <text x="450" y="50" textAnchor="middle" className="diagram-heading">
          P_dynamic = α · C · V² · f
        </text>
        <rect
          x="180"
          y={245 - power * 45}
          width="160"
          height={power * 45}
          className="power-bar"
        />
        <text x="260" y="285" textAnchor="middle" className="diagram-value">
          相对功耗 {power.toFixed(2)}
        </text>
        <text x="500" y="130" className="diagram-label">
          电压从 1.2 V 降至 0.6 V
        </text>
        <text x="500" y="165" className="diagram-value">
          功耗因子 × 0.25
        </text>
        <text x="500" y="215" className="diagram-small-label">
          电压是平方项，频率是一阶项。
        </text>
        <text x="500" y="245" className="diagram-small-label">
          静态功耗则来自漏电流：P = I_leak · VDD。
        </text>
      </DiagramCanvas>
    </div>
  )
}

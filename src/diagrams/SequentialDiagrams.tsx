import { useState } from 'react'
import { Block, DiagramCanvas, Flow } from './shared'
import { Wire, Gate, Run } from './Signals'
import { timingViolation } from '../simulation/sequential'
export { FsmDiagram } from './StateMachine'

export function SrLatchDiagram() {
  const [gated, select] = useState(false)
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={!gated} onClick={() => select(false)}>
          SR 锁存器
        </button>
        <button aria-pressed={gated} onClick={() => select(true)}>
          门控 D 锁存器
        </button>
      </div>
      {gated ? <GatedLatch /> : <SrCore />}
    </div>
  )
}

function GatedLatch() {
  const [[d, en, q], update] = useState([1, 0, 0])
  const drive = (data: number, enable: number) =>
    update([data, enable, enable ? data : q])
  const r = (1 - d) & en,
    s = d & en
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={!!d} onClick={() => drive(1 - d, en)}>
          D = {d}
        </button>
        <button aria-pressed={!!en} onClick={() => drive(d, 1 - en)}>
          EN = {en}
        </button>
        <Run step={() => drive(en ? 1 - d : d, 1 - en)} />
      </div>
      <DiagramCanvas
        viewBox="0 0 890 374"
        label="反相器和两个与门控制 SR 锁存器"
      >
        <Wire d="M94 64H155" value={d} />
        <Wire d="M125 64V310H294" value={d} />
        <circle cx="125" cy="64" r="5" fill="#234839" />
        <Gate type="NOT" x={155} y={64} value={1 - d} />
        <Wire d="M255 64H294" value={1 - d} />
        <Wire d="M94 187H252V96H294" value={en} />
        <Wire d="M252 187V278H294" value={en} />
        <circle cx="252" cy="187" r="5" fill="#234839" />
        <Block
          x={8}
          y={40}
          width={86}
          height={48}
          title={'D = ' + d}
          active={!!d}
        />
        <Block
          x={8}
          y={163}
          width={86}
          height={48}
          title={'EN ' + en}
          active={!!en}
        />
        <Gate type="AND" x={294} y={80} value={r} />
        <Gate type="AND" x={294} y={294} value={s} />
        <Wire d="M394 80H568" value={r} />
        <Wire d="M394 294H568" value={s} />
        <text x="440" y="63" className="diagram-value">
          R = {r}
        </text>
        <text x="440" y="323" className="diagram-value">
          S = {s}
        </text>
        <Gate type="NOR" x={568} y={96} value={q} />
        <Gate type="NOR" x={568} y={278} value={1 - q} />
        <Wire d="M668 96H765" value={q} />
        <Wire d="M668 278H765" value={1 - q} />
        <Wire d="M714 96V148L490 226V262H568" value={q} />
        <Wire d="M714 278V226L490 148V112H568" value={1 - q} />
        <circle cx="714" cy="96" r="5" fill="#234839" />
        <circle cx="714" cy="278" r="5" fill="#234839" />
        <Block
          x={765}
          y={72}
          width={110}
          height={48}
          title={'Q = ' + q}
          active={!!q}
        />
        <Block
          x={765}
          y={254}
          width={110}
          height={48}
          title={'Q′ = ' + (1 - q)}
          active={!q}
        />
      </DiagramCanvas>
      <div className="readout">
        <b>{en ? '透明，Q 跟随 D' : '保持，改变 D 不会影响 Q'}</b>R = EN·¬D，S =
        EN·D
      </div>
    </div>
  )
}
function SrCore() {
  const [[s, r, q], update] = useState([0, 0, 1])
  const invalid = !!(s && r)
  const qb = invalid ? 0 : q < 0 ? -1 : 1 - q
  const drive = (a: number, b: number) =>
    update([a, b, b ? 0 : a ? 1 : invalid ? -1 : q])
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={!!s} onClick={() => drive(1 - s, r)}>
          S = {s}
        </button>
        <button aria-pressed={!!r} onClick={() => drive(s, 1 - r)}>
          R = {r}
        </button>
        {['保持', '复位', '置位', '非法输入'].map((name, i) => (
          <button key={i} onClick={() => drive(i >> 1, i % 2)}>
            {name}
          </button>
        ))}
      </div>
      <DiagramCanvas viewBox="0 0 810 350" label="交叉反馈 NOR 门">
        <Wire d="M130 69H340" value={r} />
        <Wire d="M130 281H340" value={s} />
        <Wire d="M440 85H665" value={q} />
        <Wire d="M440 265H665" value={qb} />
        <Wire d="M535 85V142L245 210V249H340" value={q} />
        <Wire d="M535 265V210L245 142V101H340" value={qb} />
        {[85, 265].map((y, i) => (
          <g key={y}>
            <circle cx="535" cy={y} r="5" fill="#173c31" />
            <Gate x={340} y={y} type="NOR" value={i ? qb : q} />
            <Block
              x={25}
              y={y + (i ? 16 : -16) - 24}
              width={105}
              height={48}
              title={i ? 'S = ' + s : 'R = ' + r}
              active={!!(i ? s : r)}
            />
            <Block
              x={665}
              y={y - 26}
              width={120}
              height={52}
              title={(i ? 'Q′' : 'Q') + ' = ' + (q < 0 ? 'X' : i ? qb : q)}
              active={(i ? qb : q) === 1}
            />
          </g>
        ))}
      </DiagramCanvas>
      <div className="readout">
        {invalid
          ? '非法输入使两个 NOR 输出同时为 0。同时撤销后结果不确定。'
          : q < 0
            ? 'X 表示不确定。请置位或复位后再保持。'
            : s
              ? 'S 拉高使 Q′ 变为 0，反馈使 Q 变为 1。'
              : r
                ? 'R 拉高使 Q 变为 0，反馈使 Q′ 变为 1。'
                : 'S、R 同为 0，反馈保持上一状态。'}
        <b>Q = ¬(R + Q′) Q′ = ¬(S + Q)</b>
      </div>
    </div>
  )
}
export function DFlipFlopDiagram() {
  const [history, set] = useState([[1, 0, 0]])
  const [d, c, q] = history.at(-1)!
  const master = c ? q : d
  function add(data: number, clock: number) {
    set([...history.slice(-11), [data, clock, !c && clock ? data : q]])
  }
  const toggle = () => add(d, 1 - c)
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={!!d} onClick={() => add(1 - d, c)}>
          D = {d}
        </button>
        <button onClick={toggle}>
          CLK = {c} · {c ? '下降沿' : '上升沿'}
        </button>
        <Run step={toggle} delay={1100} />
        <button onClick={() => set([[1, 0, 0]])}>复位</button>
      </div>
      <DiagramCanvas viewBox="0 0 840 490" label="主从锁存器与采样波形">
        <Wire d="M110 85H290" value={d} />
        <Wire d="M440 85H520" value={master} />
        <Wire d="M670 85H733" value={q} />
        <Wire d="M110 190H593V130" value={c} />
        <Wire d="M160 190V145H186" value={c} />
        <circle cx="160" cy="190" r="5" fill="#193d32" />
        <Gate type="NOT" x={186} y={145} value={1 - c} />
        <Wire d="M286 145H365V130" value={1 - c} />
        <Block
          x={15}
          y={60}
          width={95}
          height={50}
          title={'D = ' + d}
          active={!!d}
        />
        <Block
          x={15}
          y={165}
          width={95}
          height={50}
          title={'CLK ' + c}
          active={!!c}
        />
        <Block
          x={290}
          y={40}
          width={150}
          height={90}
          title={'主锁存器 ' + master}
          subtitle={c ? '保持' : '透明'}
          active={!c}
        />
        <Block
          x={520}
          y={40}
          width={150}
          height={90}
          title={'从锁存器 ' + q}
          subtitle={c ? '透明' : '保持'}
          active={!!c}
        />
        <Block
          x={733}
          y={60}
          width={90}
          height={50}
          title={'Q = ' + q}
          active={!!q}
        />
        {history.map((v, i) =>
          i > 0 && v[1] && !history[i - 1][1] ? (
            <path
              key={i}
              d={'M' + (100 + i * 59) + ' 235V465'}
              stroke="#cc7a22"
              strokeDasharray="4 4"
            />
          ) : null,
        )}
        {['D', 'CLK', 'Q'].map((name, i) => (
          <g key={name}>
            <text x="22" y={280 + 76 * i} className="diagram-value">
              {name}
            </text>
            <path
              d={
                'M100 ' +
                (294 + 76 * i - history[0][i] * 40) +
                history
                  .map((v) => 'V' + (294 + 76 * i - v[i] * 40) + 'h59')
                  .join('')
              }
              className={i === 1 ? 'timing-line control' : 'timing-line'}
            />
          </g>
        ))}
      </DiagramCanvas>
      <div className="readout">
        橙线标记上升沿。
        {c
          ? '主锁存器关闭，此时改变 D 不影响 Q。'
          : '主锁存器跟随 D，下次上升沿将采样 ' + d + '。'}
        <b>Q = {q}</b>
      </div>
    </div>
  )
}
export function RegisterFileDiagram() {
  const [addr, set] = useState([8, 9, 10])
  const [regs, write] = useState([17, 5, 42])
  const [data, input] = useState(23)
  const [we, enable] = useState(true)
  return (
    <div>
      <div className="diagram-controls">
        {addr.map((n, i) => (
          <label key={i}>
            {['读 A1', '读 A2', '写 A3'][i]}
            <select
              value={n}
              onChange={(e) =>
                set(addr.map((v, j) => (i === j ? +e.target.value : v)))
              }
            >
              {[8, 9, 10].map((k) => (
                <option key={k} value={k}>
                  r{k}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          WD
          <input
            type="number"
            value={data}
            onChange={(e) => input(+e.target.value | 0)}
          />
        </label>
        <button aria-pressed={we} onClick={() => enable(!we)}>
          WE = {+we}
        </button>
        <button
          onClick={() => {
            if (we) write(regs.map((v, i) => (addr[2] === 8 + i ? data : v)))
          }}
        >
          时钟 ↑ 写入
        </button>
      </div>
      <DiagramCanvas
        viewBox="0 0 840 338"
        label="寄存器堆两个异步读口与一个同步写口"
      >
        {regs.map((v, i) => (
          <Block
            key={i}
            x={300}
            y={36 + 96 * i}
            width={240}
            height={64}
            title={'r' + (8 + i) + ' = ' + v}
            active={we && addr[2] === 8 + i}
          />
        ))}
        {[0, 1].map((i) => (
          <g key={i}>
            <Flow
              d={
                'M540 ' +
                (54 + 96 * (addr[i] - 8) + i * 24) +
                'H' +
                (590 + i * 34) +
                'V' +
                (95 + i * 145) +
                'H665'
              }
            />
            <Block
              x={665}
              y={65 + i * 145}
              width={160}
              height={60}
              title={'RD' + (i + 1) + ' = ' + regs[addr[i] - 8]}
              active
            />
          </g>
        ))}
        <Block
          x={15}
          y={133}
          width={168}
          height={62}
          title={'WD = ' + data}
          subtitle={'A3 = r' + addr[2]}
          active={we}
        />
        <Flow
          d={'M183 164H234V' + (68 + (addr[2] - 8) * 96) + 'H300'}
          control
          active={we}
        />
      </DiagramCanvas>
      <div className="readout">
        读口立即响应地址变化。
        {we ? '时钟上升沿将写入 r' + addr[2] : '写使能关闭，时钟不会改写数据。'}
      </div>
    </div>
  )
}
export function SynchronousLoopDiagram() {
  const [q, set] = useState(0),
    [t, toggle] = useState(1)
  const tick = () => set(q ^ t)
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={!!t} onClick={() => toggle(1 - t)}>
          T = {t}
        </button>
        <button onClick={tick}>时钟 ↑ 单步</button>
        <Run step={tick} />
        <button onClick={() => set(0)}>复位</button>
      </div>
      <DiagramCanvas
        viewBox="0 0 800 300"
        label="异或门与 D 触发器构成可控翻转电路"
      >
        <Block
          x={45}
          y={40}
          width={110}
          height={50}
          title={'T = ' + t}
          active={!!t}
        />
        <Wire d="M155 65H230V104H315" value={t} />
        <Wire d="M415 120H530" value={q ^ t} />
        <Wire d="M680 120H735V245H230V136H315" value={q} />
        <Gate type="XOR" x={315} y={120} value={q ^ t} />
        <Block
          x={530}
          y={75}
          width={150}
          height={90}
          title="D 触发器"
          subtitle={'Q = ' + q}
          active={!!q}
        />
        <text x="445" y="104" className="diagram-value">
          D = {q ^ t}
        </text>
        <text x="380" y="230" className="diagram-value">
          反馈 Q = {q}
        </text>
      </DiagramCanvas>
      <div className="readout">
        D = T ⊕ Q。{t ? '每拍翻转' : '保持原值'}，上升沿才把 D 写回 Q。
      </div>
    </div>
  )
}

export function SetupHoldDiagram() {
  const [offset, setOffset] = useState(-1.5)
  const violation = timingViolation(offset, 2, 1)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          数据变化相对时钟边沿 {offset.toFixed(1)} ns
          <input
            type="range"
            min="-4"
            max="4"
            step="0.5"
            value={offset}
            onChange={(event) => setOffset(Number(event.target.value))}
          />
        </label>
        <span className={violation ? 'warning-text' : ''}>
          {violation
            ? `${violation === 'setup' ? '建立' : '保持'}时间违例`
            : '采样窗口外，数据稳定'}
        </span>
      </div>
      <DiagramCanvas viewBox="0 0 900 430" label="建立保持时间窗口">
        <rect
          x={450 - 2 * 65}
          y="45"
          width={2 * 65}
          height="230"
          className="setup-zone-svg"
        />
        <rect
          x="450"
          y="45"
          width={1 * 65}
          height="230"
          className="hold-zone-svg"
        />
        <Flow d="M450 30V310" control />
        <text x="330" y="330" className="diagram-small-label">
          SETUP 2 ns
        </text>
        <text x="465" y="330" className="diagram-small-label">
          HOLD 1 ns
        </text>
        <path
          d={`M110 250H${450 + offset * 65}V110H790`}
          className="timing-line"
        />
        <circle
          cx={450 + offset * 65}
          cy="110"
          r="9"
          fill={violation ? '#c65b4e' : '#0b8477'}
        />
        <text
          x={Math.max(120, Math.min(760, 450 + offset * 65))}
          y="85"
          textAnchor="middle"
          className="diagram-value"
        >
          {offset > 0 ? '+' : ''}
          {offset.toFixed(1)} ns
        </text>
        <text x="105" y="285" className="diagram-small-label">
          D
        </text>
        <text x="410" y="365" className="diagram-small-label">
          有效上升沿
        </text>
        <text x="450" y="406" textAnchor="middle" className="diagram-value">
          {violation
            ? '数据在采样禁区内变化，输出可能进入亚稳态。'
            : '数据在边沿前后都满足稳定时间，采样可靠。'}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function PipelineDiagram() {
  const [cycle, setCycle] = useState(3)
  const stages = ['IF', 'ID', 'EX', 'MEM', 'WB']
  return (
    <div>
      <div className="diagram-controls">
        <label>
          观察周期 {cycle}
          <input
            type="range"
            min="1"
            max="8"
            value={cycle}
            onChange={(event) => setCycle(Number(event.target.value))}
          />
        </label>
        <Run step={() => setCycle((cycle % 8) + 1)} />
        <button onClick={() => setCycle((cycle % 8) + 1)}>下一拍</button>
      </div>
      <DiagramCanvas viewBox="0 0 900 470" label="五级流水线时间图">
        <text x="110" y="55" className="diagram-small-label">
          指令 \ 周期
        </text>
        {Array.from({ length: 8 }, (_, index) => (
          <text
            key={index}
            x={250 + index * 85}
            y="55"
            textAnchor="middle"
            className="diagram-value"
          >
            {index + 1}
          </text>
        ))}
        {Array.from({ length: 4 }, (_, instruction) => (
          <g key={instruction}>
            <text x="100" y={115 + instruction * 75} className="diagram-label">
              I{instruction + 1}
            </text>
            {stages.map((stage, stageIndex) => {
              const currentCycle = instruction + stageIndex + 1
              return (
                <g key={stage}>
                  <rect
                    x={205 + (currentCycle - 1) * 85}
                    y={85 + instruction * 75}
                    width="75"
                    height="52"
                    className={
                      currentCycle === cycle
                        ? 'pipeline-cell active'
                        : 'pipeline-cell'
                    }
                  />
                  <text
                    x={242 + (currentCycle - 1) * 85}
                    y={117 + instruction * 75}
                    textAnchor="middle"
                    className="diagram-value"
                  >
                    {stage}
                  </text>
                </g>
              )
            })}
          </g>
        ))}
        <text
          x="450"
          y="440"
          textAnchor="middle"
          className="diagram-small-label"
        >
          第 {cycle} 周期有 {Math.min(cycle, 4, 9 - cycle)} 条指令在执行，4
          条指令共需 8 拍。
        </text>
      </DiagramCanvas>
    </div>
  )
}

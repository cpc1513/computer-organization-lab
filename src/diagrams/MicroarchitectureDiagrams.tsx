import { Explore } from './Signals'
import { useCallback, useEffect, useState } from 'react'
import { Block, DiagramCanvas, Flow, StaticTable } from './shared'
import { CircuitDiagram, type CircuitPart } from '../prototype/CircuitDiagram'
import {
  createDemoState,
  demoInstructions,
  runSingleCycle,
} from '../simulation/singleCycle'

export function ImplementationLevelsDiagram() {
  return (
    <Explore
      steps={[
        ['单周期', '一拍完成整条指令，最慢的指令限制时钟频率。'],
        ['多周期', '逐拍复用 ALU 等部件，由状态机选择操作。'],
        ['流水线', '多条指令重叠执行，需要处理数据和控制冒险。'],
      ]}
    >
      {(active) => (
        <DiagramCanvas viewBox="0 0 900 390" label="同一 ISA 三种实现">
          <Block
            x={270}
            y={30}
            width={360}
            height={65}
            title="MIPS ISA"
            subtitle="同一套指令、寄存器与可见状态"
            active
          />
          {[
            ['单周期', 'CPI=1 · 周期长'],
            ['多周期', '分步执行 · 部件复用'],
            ['流水线', '重叠执行 · 高吞吐'],
          ].map(([title, subtitle], index) => (
            <g key={title}>
              <Flow d={`M450 95L${180 + index * 270} 150`} control />
              <Block
                x={75 + index * 270}
                y={150}
                width={210}
                height={105}
                title={title}
                subtitle={subtitle}
                active={index === active}
              />
              <text
                x={180 + index * 270}
                y="300"
                textAnchor="middle"
                className="diagram-small-label"
              >
                {index === 0
                  ? '最适合先理解数据流'
                  : index === 1
                    ? '需要 FSM 控制'
                    : '需要处理冒险'}
              </text>
            </g>
          ))}
          <text x="450" y="365" textAnchor="middle" className="diagram-value">
            ISA 不变，微体系结构改变成本、周期与吞吐率。
          </text>
        </DiagramCanvas>
      )}
    </Explore>
  )
}

export function ControlDecoderDiagram() {
  const [kind, setKind] = useState<'lw' | 'sw' | 'add' | 'beq'>('lw')
  const rows: Record<typeof kind, (string | number)[]> = {
    lw: ['lw', '100011', 1, 0, 1, 0, 0, 1, '00', '010'],
    sw: ['sw', '101011', 0, '×', 1, 0, 1, '×', '00', '010'],
    add: ['add', '000000', 1, 1, 0, 0, 0, 0, '10', '010'],
    beq: ['beq', '000100', 0, '×', 0, 1, 0, '×', '01', '110'],
  }
  const current = rows[kind]
  return (
    <div>
      <div className="diagram-controls">
        {(['lw', 'sw', 'add', 'beq'] as const).map((item) => (
          <button
            key={item}
            className={kind === item ? 'active' : ''}
            onClick={() => setKind(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <DiagramCanvas viewBox="0 0 900 340" label="两级控制译码">
        <Block
          x={55}
          y={110}
          width={160}
          height={85}
          title={`Op=${current[1]}`}
          subtitle="Instr[31:26]"
        />
        <Block
          x={350}
          y={90}
          width={210}
          height={125}
          title="MAIN DECODER"
          subtitle={`ALUOp=${current[8]}`}
          active
        />
        <Block
          x={680}
          y={90}
          width={170}
          height={125}
          title="ALU DECODER"
          subtitle={`ALUControl=${current[9]}`}
          active
        />
        <Flow d="M215 152H350" control />
        <Flow d="M560 152H680" control />
        <text
          x="455"
          y="255"
          textAnchor="middle"
          className="diagram-small-label"
        >
          先看指令大类，再在 R 型内部查 Funct
        </text>
        <text x="450" y="305" textAnchor="middle" className="diagram-value">
          RegWrite={current[2]} · RegDst={current[3]} · ALUSrc={current[4]} ·
          Branch={current[5]} · MemWrite={current[6]} · MemtoReg={current[7]}
        </text>
      </DiagramCanvas>
      <StaticTable
        headers={[
          '指令',
          'Op',
          'RegWrite',
          'RegDst',
          'ALUSrc',
          'Branch',
          'MemWrite',
          'MemtoReg',
          'ALUOp',
        ]}
        rows={Object.values(rows).map((row) => row.slice(0, 9))}
        highlight={Object.keys(rows).indexOf(kind)}
      />
    </div>
  )
}

export function PerformanceEquationDiagram() {
  const [ic, setIc] = useState(1000000),
    [cpi, setCpi] = useState(1),
    [tc, setTc] = useState(0.92)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          IC
          <input
            type="number"
            min="1"
            value={ic}
            onChange={(event) => setIc(Math.max(1, Number(event.target.value)))}
          />
        </label>
        <label>
          CPI
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={cpi}
            onChange={(event) =>
              setCpi(Math.max(0.1, Number(event.target.value)))
            }
          />
        </label>
        <label>
          Tc / ns
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={tc}
            onChange={(event) =>
              setTc(Math.max(0.01, Number(event.target.value)))
            }
          />
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 320" label="CPU 时间三因子">
        <text x="450" y="65" textAnchor="middle" className="diagram-heading">
          T = IC × CPI × Tc
        </text>
        {[
          ['IC', '指令条数', ic.toLocaleString()],
          ['CPI', '每条指令周期', cpi],
          ['Tc', '每周期长度', `${tc} ns`],
        ].map(([symbol, meaning, value], index) => (
          <g key={String(symbol)}>
            <Block
              x={100 + index * 260}
              y={115}
              width={180}
              height={85}
              title={String(symbol)}
              subtitle={String(meaning)}
            />
            <text
              x={190 + index * 260}
              y="235"
              textAnchor="middle"
              className="diagram-value"
            >
              {value}
            </text>
          </g>
        ))}
        <text x="450" y="290" textAnchor="middle" className="diagram-heading">
          CPU 时间 = {((ic * cpi * tc) / 1e6).toFixed(3)} ms · 主频{' '}
          {(1000 / tc).toFixed(1)} MHz
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function CriticalPathDiagram() {
  const [showParallel, setShowParallel] = useState(true)
  const delays = [
    ['PC→IMEM', 280],
    ['RF read', 150],
    ['ALU', 200],
    ['DMEM', 250],
    ['MUX+setup', 40],
  ]
  return (
    <div>
      <div className="diagram-controls">
        <button
          className={showParallel ? 'active' : ''}
          onClick={() => setShowParallel(!showParallel)}
        >
          {showParallel ? '隐藏并行支路' : '显示并行支路'}
        </button>
        <span>并行取 max，串联才相加</span>
      </div>
      <DiagramCanvas viewBox="0 0 900 420" label="lw 关键路径">
        {delays.map(([name, delay], index) => (
          <g key={String(name)}>
            <Block
              x={40 + index * 165}
              y={150}
              width={140}
              height={85}
              title={String(name)}
              subtitle={`${delay} ps`}
              active={index > 0}
            />
            {index < delays.length - 1 && (
              <Flow d={`M${180 + index * 165} 192H${205 + index * 165}`} />
            )}
          </g>
        ))}
        {showParallel && (
          <>
            <Block
              x={210}
              y={40}
              width={220}
              height={60}
              title="SignExt + MUX"
              subtitle="与 RF read 并行"
            />
            <Flow d="M320 100V120H405V150" control />
            <text x="450" y="120" className="diagram-small-label">
              max(150, 40) = 150 ps
            </text>
          </>
        )}
        <text x="450" y="290" textAnchor="middle" className="diagram-heading">
          Tc ≥ 280 + 150 + 200 + 250 + 40 = 920 ps
        </text>
        <text x="450" y="335" textAnchor="middle" className="diagram-value">
          fmax ≈ 1.087 GHz · lw 比 R 型多一次数据存储访问
        </text>
        <text
          x="450"
          y="380"
          textAnchor="middle"
          className="diagram-small-label"
        >
          快指令也必须等待同样长的单周期，这就是单周期 CPI=1 的代价。
        </text>
      </DiagramCanvas>
    </div>
  )
}

const stageNames = ['取指', '译码', '执行', '访存', '写回']
const partSummaries: Record<CircuitPart, string> = {
  pc: 'PC 在时钟边沿更新，保存当前指令地址。',
  imem: '按 PC 组合读出 32 位指令。',
  rf: '两个组合读口、一个同步写口。',
  signext: '复制立即数符号位，将 16 位扩展为 32 位。',
  srcb: 'ALUSrc=0 选 RD2，=1 选 SignImm。',
  regdst: 'RegDst=0 写 rt，=1 写 rd。',
  alu: 'lw/sw 做加法算地址，beq 做减法产生 Zero。',
  dmem: 'lw 组合读，sw 在 MemWrite=1 时同步写。',
  memtoreg: '选择 ALUResult 或 ReadData 写回。',
  pcsourced: 'PCSrc 决定 PC+4 或分支目标。',
  and: '只有 Branch 与 Zero 同时为 1 才跳转。',
  control: '主译码器按 Op 分类，ALU 译码器结合 Funct。',
  branchadd: '并行计算 PC+4+(SignImm<<2)。',
  pcfour: '并行计算顺序下一地址 PC+4。',
}

export function SingleCycleDiagram() {
  const [instructionIndex, setInstructionIndex] = useState(0),
    [stage, setStage] = useState(0),
    [playing, setPlaying] = useState(false),
    [cpu, setCpu] = useState(createDemoState),
    [part, setPart] = useState<CircuitPart>('srcb')
  const instruction = demoInstructions[instructionIndex]
  const result = runSingleCycle(instruction, cpu)
  const advance = useCallback(() => {
    if (stage < 4) setStage(stage + 1)
    else {
      setCpu(result.nextState)
      setStage(0)
    }
  }, [stage, result.nextState])
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(advance, 1300)
    return () => window.clearInterval(timer)
  }, [playing, advance])
  return (
    <div className="single-cycle-visual">
      <div className="diagram-controls">
        <label>
          指令
          <select
            value={instructionIndex}
            onChange={(event) => {
              setInstructionIndex(Number(event.target.value))
              setStage(0)
              setPlaying(false)
            }}
          >
            {demoInstructions.map((item, index) => (
              <option key={index} value={index}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => setPlaying(!playing)}>
          {playing ? '暂停' : '播放'}
        </button>
        <button
          onClick={() => {
            setPlaying(false)
            advance()
          }}
        >
          单步
        </button>
        <button
          onClick={() => {
            setCpu(createDemoState())
            setStage(0)
            setPlaying(false)
          }}
        >
          复位
        </button>
        <span>当前：{stageNames[stage]}</span>
      </div>
      <div className="single-cycle-stage-track">
        {stageNames.map((name, index) => (
          <button
            key={index}
            className={stage === index ? 'active' : ''}
            onClick={() => {
              setStage(index)
              setPlaying(false)
            }}
          >
            {index + 1} · {name}
          </button>
        ))}
      </div>
      <CircuitDiagram
        result={result}
        stage={stage}
        playing={playing}
        speed={1}
        selected={part}
        onSelect={setPart}
        animate={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
        instructionLabel={instruction.label}
      />
      <div className="single-cycle-caption">
        <b>{partSummaries[part]}</b>
        <span>
          {instruction.label} · ALUResult=0x
          {result.aluResult.toString(16).toUpperCase()} · Zero={result.zero} ·
          PCSrc={result.pcSrc} · NextPC=0x
          {result.nextPc.toString(16).toUpperCase()}
        </span>
      </div>
    </div>
  )
}

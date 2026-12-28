import { useEffect, useState, useId, type ReactNode } from 'react'
import { Play, Pause, StepForward, RotateCcw } from 'lucide-react'
import {
  createDemoState,
  demoInstructions,
  runSingleCycle,
} from '../simulation/singleCycle'
import { registerName } from '../simulation/mips'
import './single-cycle.css'

const stages = ['取指', '译码', '执行', '访存', '写回']
const hex = (n: number) =>
  '0x' + (n >>> 0).toString(16).toUpperCase().padStart(8, '0')
const parts = {
  pc: ['PC', '保存当前指令的字节地址，在时钟沿装入下一地址。'],
  imem: ['指令存储器', '用 PC 取出指令，分出操作码、寄存器编号与立即数。'],
  rf: [
    '寄存器堆',
    'A1、A2 选择两个读口。RegWrite 有效时，时钟沿把 WD3 写入 A3 指定的寄存器。',
  ],
  sign: ['符号扩展', '复制立即数最高位，将 16 位补成 32 位，保持有符号数值。'],
  shift: ['左移两位', '分支偏移按字计数，乘 4 后得到字节偏移。'],
  dest: ['RegDst', '为写入端 A3 选寄存器编号。0 选 rt，1 选 rd。'],
  src: ['ALUSrc', '选择 ALU 第二个输入。0 选 RD2，1 选扩展后的立即数。'],
  alu: ['ALU', '加载与存储计算地址，add 计算和，beq 通过减法判断是否相等。'],
  mem: ['数据存储器', 'lw 按地址读出一个字，sw 在时钟沿写入来自 RD2 的数据。'],
  wb: ['MemtoReg', '选择写回数据。0 选 ALU 结果，1 选数据存储器读数。'],
  pcsel: ['PCSrc', '0 选择顺序地址 PC + 4，1 选择分支目标。'],
  branch: ['分支判断', 'Branch 和 Zero 同为 1 时，PCSrc 才为 1。'],
  ctrl: [
    '控制单元',
    '主译码器读取操作码。ALU 译码器结合 ALUOp 和功能码决定运算。',
  ],
  plus: ['顺序地址', '每条指令 4 字节，因此顺序执行时 PC 加 4。'],
  target: ['分支目标', '以 PC + 4 为基准，加上符号扩展并左移两位的分支偏移。'],
} as const
type Part = keyof typeof parts
type Trace = [
  path: string,
  stage: number,
  enabled: boolean,
  from: Part,
  to: Part,
  control?: boolean,
]
export function SingleCycleDiagram() {
  const uid = useId()
  const [zoom, scale] = useState(false)
  const [index, choose] = useState(0),
    [stage, focus] = useState(-1),
    [playing, play] = useState(false),
    [controls, toggle] = useState(false),
    [selected, inspect] = useState<Part | null>(null),
    [cpu, update] = useState(createDemoState)
  const ins = demoInstructions[index],
    r = runSingleCycle(ins, cpu),
    c = r.control
  const load = ins.kind === 'lw',
    store = ins.kind === 'sw',
    branch = ins.kind === 'beq',
    add = ins.kind === 'add',
    write = !!c.RegWrite,
    taken = !!r.pcSrc
  const destination = registerName(r.writeReg)
  const calculation =
    r.srcA +
    (branch ? ' − ' : ' + ') +
    r.srcB +
    ' = ' +
    (branch ? r.aluResult | 0 : r.aluResult)
  const action = write
    ? destination + ' ← ' + r.result
    : store
      ? 'M[' + hex(r.aluResult) + '] ← ' + r.rtValue
      : taken
        ? '相等，跳转'
        : '不等，顺序执行'
  const overview = load
    ? 'M[' + hex(r.aluResult) + '] → ' + destination + ' = ' + r.readData
    : add
      ? calculation + ' → ' + destination
      : branch
        ? 'Zero = ' + r.zero + '，' + action
        : action
  const messages = [
    'PC 指向 ' +
      hex(cpu.pc) +
      '，读出 ' +
      hex(r.instructionWord) +
      '。同时计算 PC + 4 = ' +
      hex(r.pcPlus4) +
      '。',
    '读取 ' +
      registerName(ins.rs) +
      ' = ' +
      r.rsValue +
      (load
        ? '，偏移量为 ' + r.signImm
        : '，' + registerName(ins.rt) + ' = ' + r.rtValue) +
      (store ? '，偏移量为 ' + r.signImm : '') +
      '。',
    (branch ? '比较两数，' : add ? '寄存器相加，' : '计算字节地址，') +
      calculation +
      (branch ? '，Zero = ' + r.zero + '。' : '。'),
    load
      ? '读取地址 ' + hex(r.aluResult) + '，得到 ' + r.readData + '。'
      : store
        ? '地址为 ' +
          hex(r.aluResult) +
          '，写入端接收 ' +
          r.rtValue +
          '，等待时钟沿。'
        : '本条指令不访问数据存储器。' +
          (add
            ? 'ALU 结果直接送往写回选择器。'
            : '分支由 Branch 和 Zero 共同决定。'),
    (write
      ? '时钟沿写回 ' + action
      : store
        ? '时钟沿写入内存，' + action
        : '不写寄存器。' + action) +
      '，PC ← ' +
      hex(r.nextPc) +
      '。',
  ]
  const detail: Record<Part, string> = {
    pc: hex(cpu.pc),
    imem: hex(r.instructionWord),
    rf: 'RD1 = ' + r.rsValue + ' · RD2 = ' + r.rtValue,
    sign: add ? '本条未使用' : String(r.signImm),
    shift: branch ? r.shiftedImmediate + ' 字节' : '本条未使用',
    dest: write ? destination : '不写寄存器',
    src: 'B = ' + r.srcB,
    alu: calculation,
    mem:
      load || store
        ? hex(r.aluResult) +
          ' · ' +
          (load ? '读 ' + r.readData : '写 ' + r.rtValue)
        : '本条未访问',
    wb: write ? 'WD3 = ' + r.result : '不写寄存器',
    pcsel: hex(r.nextPc),
    branch: c.Branch + ' ∧ ' + r.zero + ' = ' + r.pcSrc,
    ctrl: 'ALUOp ' + c.ALUOp + ' → ALUControl ' + c.ALUControl,
    plus: hex(r.pcPlus4),
    target: branch ? hex(r.pcBranch) : '本条未使用',
  }
  function jump(i: number) {
    play(false)
    inspect(null)
    focus(i)
  }
  function advance() {
    if (stage < 4) focus(stage + 1)
    else {
      update(r.nextState)
      focus(-1)
      play(false)
    }
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(advance, 1900)
    return () => clearTimeout(timer)
  })
  const traces: Trace[] = [
    ['M138 336H185', 0, true, 'pc', 'imem'],
    ['M162 336V76H211', 0, true, 'pc', 'plus'],
    ['M312 76H544', 0, true, 'plus', 'plus'],
    ['M544 76H1062', 0, !taken, 'plus', 'pcsel'],
    ['M544 76V121H774', 2, branch, 'plus', 'target'],
    ['M711 159H774', 2, branch, 'shift', 'target'],
    ['M875 140H1016V120H1062', 2, branch, 'target', 'pcsel'],
    ['M1106 98H1136V21H22V336H48', 4, true, 'pcsel', 'pc'],
    ['M315 281H337V159H368', 1, true, 'imem', 'ctrl'],
    ['M315 324H402V282H452', 1, true, 'imem', 'rf'],
    ['M315 364H337', 1, true, 'imem', 'rf'],
    ['M337 364H452', 1, !load, 'imem', 'rf'],
    ['M337 364V475H375', 1, load, 'imem', 'dest'],
    ['M315 406H324V516H375', 1, add, 'imem', 'dest'],
    ['M419 496H433V399H452', 1, write, 'dest', 'rf'],
    ['M250 442V548H474', 1, !add, 'imem', 'sign'],
    ['M606 548H628V415', 2, !add, 'sign', 'sign'],
    ['M628 415H666', 2, load || store, 'sign', 'src'],
    ['M628 415V159H643', 2, branch, 'sign', 'shift'],
    ['M602 290H756', 2, true, 'rf', 'alu'],
    ['M602 370H614', store ? 3 : 2, !load, 'rf', 'rf'],
    ['M614 370H666', 2, add || branch, 'rf', 'src'],
    ['M710 392H756', 2, true, 'src', 'alu'],
    ['M614 370V464H895V402H920', 3, store, 'rf', 'mem'],
    ['M858 332H883', add ? 4 : 3, !branch, 'alu', 'alu'],
    ['M883 332H920', 3, load || store, 'alu', 'mem'],
    ['M883 332V240H1076V332H1090', 4, add, 'alu', 'wb'],
    ['M1050 383H1090', 4, load, 'mem', 'wb'],
    ['M1134 358H1147V601H652V491H534V434', 4, write, 'wb', 'rf'],
    ['M858 277H901V186H939', 2, branch, 'alu', 'branch'],
    ['M1003 173H1084V136', 4, true, 'branch', 'pcsel', true],
    ['M470 124V100H918V158H939', 1, branch, 'ctrl', 'branch', true],
    ['M391 194V457', 1, write, 'ctrl', 'dest', true],
    ['M506 194V246', 1, write, 'ctrl', 'rf', true],
    ['M526 194V241H686V353', 1, true, 'ctrl', 'src', true],
    ['M546 194V233H795V259', 1, true, 'ctrl', 'alu', true],
    ['M566 194V224H982V267', 1, store, 'ctrl', 'mem', true],
    ['M586 194V211H1110V315', 1, write, 'ctrl', 'wb', true],
  ]
  const visible = traces.filter(
    (t) =>
      !t[5] ||
      controls ||
      t[3] === 'branch' ||
      (branch && t[4] === 'branch') ||
      selected === 'ctrl' ||
      selected === t[4],
  )
  function hot(t: Trace) {
    return selected
      ? t[3] === selected || t[4] === selected
      : t[2] && (stage === -1 || t[1] === stage)
  }
  const active = (id: Part) =>
    selected
      ? selected === id
      : visible.some((t) => hot(t) && (t[3] === id || t[4] === id))
  function part(id: Part, x: number, y: number, children: ReactNode) {
    const click = () => {
      play(false)
      inspect(selected === id ? null : id)
    }
    return (
      <g
        transform={'translate(' + x + ' ' + y + ')'}
        key={id}
        role="button"
        aria-label={'查看' + parts[id][0]}
        aria-pressed={selected === id}
        tabIndex={0}
        className={
          'dp-block ' +
          (id === 'ctrl' || id === 'branch' ? 'dp-blue ' : '') +
          (active(id) ? 'dp-on ' : '') +
          (selected === id ? 'dp-picked' : '')
        }
        onClick={click}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            click()
          }
        }}
      >
        <title>
          {parts[id][0]} · {detail[id]}
        </title>
        {children}
      </g>
    )
  }
  function box(
    id: Part,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    subtitle: string,
    extra?: ReactNode,
  ) {
    return part(
      id,
      x,
      y,
      <>
        <rect width={w} height={h} rx="10" />
        <text x={w / 2} y={h / 2 - (subtitle ? 4 : -6)}>
          {title}
        </text>
        {subtitle && (
          <text
            className="dp-sub"
            x={w / 2}
            y={h / 2 + (id === 'rf' ? 15 : 21)}
          >
            {subtitle}
          </text>
        )}
        {extra}
      </>,
    )
  }
  function mux(id: Part, x: number, y: number) {
    return part(
      id,
      x,
      y,
      <>
        <path d="M0 0L44 10V76L0 86Z" />
        <text x="18" y="29" className="dp-digit">
          0
        </text>
        <text x="18" y="72" className="dp-digit">
          1
        </text>
        <text
          className="dp-mux"
          x={id === 'wb' ? 0 : 22}
          y={id === 'pcsel' ? -12 : id === 'dest' ? 128 : 107}
        >
          {parts[id][0]}
        </text>
      </>,
    )
  }
  const signals = {
    RegDst: c.RegDst,
    ALUSrc: c.ALUSrc,
    ALUOp: c.ALUOp,
    ALUControl: c.ALUControl,
    MemWrite: c.MemWrite,
    MemtoReg: c.MemtoReg,
    RegWrite: c.RegWrite,
    Branch: c.Branch,
    Zero: r.zero,
    PCSrc: r.pcSrc,
  }
  return (
    <div className="single-cycle-visual dp-lab">
      <div className="dp-tools">
        <select
          aria-label="选择指令"
          value={index}
          onChange={(e) => {
            choose(+e.target.value)
            jump(-1)
          }}
        >
          {demoInstructions.map((v, i) => (
            <option key={v.kind} value={i}>
              {v.label}
            </option>
          ))}
        </select>
        <button
          className="dp-play"
          onClick={() => {
            inspect(null)
            if (!playing && stage < 0) focus(0)
            play(!playing)
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? '暂停' : '播放'}
        </button>
        <button
          onClick={() => {
            play(false)
            inspect(null)
            advance()
          }}
        >
          <StepForward />
          单步
        </button>
        <button
          title="恢复初始寄存器与内存"
          onClick={() => {
            update(createDemoState())
            jump(-1)
          }}
        >
          <RotateCcw />
          复位
        </button>
        {branch && (
          <button
            onClick={() => {
              const registers = cpu.registers.slice()
              registers[10] = r.zero ? 6 : 5
              update({ ...cpu, registers })
              jump(-1)
            }}
          >
            {r.zero ? '改为不相等' : '改为相等'}
          </button>
        )}
        <button
          className="dp-switch"
          aria-pressed={controls}
          onClick={() => toggle(!controls)}
        >
          控制线 <i />
        </button>
      </div>
      <div className="single-cycle-stage-track dp-steps">
        {['总览', ...stages].map((name, i) => (
          <button
            key={name}
            aria-pressed={stage === i - 1 && !selected}
            onClick={() => jump(i - 1)}
          >
            {i > 0 && <small>{i}</small>}
            {name}
          </button>
        ))}
      </div>
      <div className="dp-frame">
        <div className={zoom ? 'dp-scroll enlarged' : 'dp-scroll'}>
          <svg
            className="circuit-svg dp-svg"
            viewBox="0 0 1170 630"
            role="group"
            aria-label="单周期 MIPS 数据通路"
          >
            <defs>
              {['#b8c7c3', '#05845c', '#5264c4'].map((color, i) => (
                <marker
                  key={i}
                  id={uid + 'm' + i}
                  markerWidth="9"
                  markerHeight="10"
                  refX="8"
                  refY="5"
                  orient="auto"
                  markerUnits="userSpaceOnUse"
                >
                  <path d="M0 0L9 5L0 10Z" fill={color} />
                </marker>
              ))}
            </defs>
            <rect
              x="34"
              y="35"
              width="1091"
              height="169"
              rx="16"
              fill="#f0f5f3"
            />
            <text x="58" y="67" className="dp-region">
              下一地址
            </text>
            {visible
              .slice()
              .sort((a, b) => Number(hot(a)) - Number(hot(b)))
              .map((t) => {
                const tone = hot(t) ? (t[5] ? 2 : 1) : 0
                return (
                  <g
                    key={t[0]}
                    data-from={t[3]}
                    data-to={t[4]}
                    className={
                      'dp-track tone' + tone + (t[5] ? ' dp-control' : '')
                    }
                  >
                    <path d={t[0]} className="dp-gap" />
                    <path
                      d={t[0]}
                      className="dp-line"
                      markerEnd={
                        [
                          'M312 76H544',
                          'M315 364H337',
                          'M602 370H614',
                          'M606 548H628V415',
                          'M858 332H883',
                        ].includes(t[0])
                          ? undefined
                          : 'url(#' + uid + 'm' + tone + ')'
                      }
                    />
                    {tone > 0 && playing && (
                      <path d={t[0]} className="dp-pulse" />
                    )}
                  </g>
                )
              })}
            {[
              [162, 336],
              [544, 76],
              [337, 364],
              [628, 415],
              [614, 370],
              [883, 332],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="4.5" fill="#52746b" />
            ))}
            {part(
              'plus',
              211,
              48,
              <>
                <rect width="101" height="56" rx="10" />
                <text x="50" y="35">
                  PC + 4
                </text>
              </>,
            )}
            {box('target', 774, 106, 101, 68, '分支加法', '+')}
            {box('shift', 643, 137, 68, 44, '<< 2', '')}
            {part(
              'branch',
              939,
              145,
              <>
                <path d="M0 0H36A28 28 0 0 1 36 56H0Z" />
                <text x="29" y="34">
                  AND
                </text>
              </>,
            )}
            {mux('pcsel', 1062, 55)}
            {box('ctrl', 368, 124, 234, 70, '控制单元', 'Op + Funct')}
            {box('pc', 48, 299, 90, 74, 'PC', '地址')}
            {box('imem', 185, 250, 130, 192, '指令存储器', 'Instruction')}
            {box(
              'rf',
              452,
              246,
              150,
              188,
              '寄存器堆',
              '',
              <>
                <text className="dp-pin" x="20" y="42">
                  A1
                </text>
                <text className="dp-pin" x="20" y="128">
                  A2
                </text>
                <text className="dp-pin" x="20" y="159">
                  A3
                </text>
                <text className="dp-pin" x="123" y="50">
                  RD1
                </text>
                <text className="dp-pin" x="123" y="130">
                  RD2
                </text>
                <text className="dp-pin" x="82" y="179">
                  WD3
                </text>
              </>,
            )}
            {mux('dest', 375, 453)}
            {mux('src', 666, 348)}
            {part(
              'alu',
              756,
              248,
              <>
                <path d="M0 0L102 28V140L0 168V112L26 84L0 56Z" />
                <text x="62" y="79">
                  ALU
                </text>
                <text className="dp-sub" x="62" y="102">
                  {branch ? 'SUB' : 'ADD'}
                </text>
              </>,
            )}
            {box(
              'mem',
              920,
              267,
              130,
              164,
              '数据存储器',
              'Data Memory',
              <>
                <text x="27" y="142" className="dp-pin">
                  WD
                </text>
                <text x="104" y="122" className="dp-pin">
                  RD
                </text>
              </>,
            )}
            {mux('wb', 1090, 310)}
            {box('sign', 474, 516, 132, 64, '符号扩展', '16 → 32')}
            <g className="dp-labels">
              <text x="347" y="310">
                rs
              </text>
              <text x="348" y="353">
                rt
              </text>
              <text x="345" y="440">
                rd
              </text>
              <text x="153" y="501">
                imm[15:0]
              </text>
              <text x="827" y="254">
                Zero
              </text>
              <text x="684" y="589">
                Result · 写回总线
              </text>
              <text x="753" y="453">
                WriteData
              </text>
            </g>
          </svg>
        </div>
        <div className="dp-legend">
          <span>数据通路</span>
          <span>控制信号</span>
          <span>其他连线</span>
          <small>点击部件查看原理</small>
          <button aria-pressed={zoom} onClick={() => scale(!zoom)}>
            {zoom ? '适宽' : '放大图纸'}
          </button>
        </div>
      </div>
      <div className="dp-explain" aria-live="polite">
        <b>
          {selected
            ? parts[selected][0]
            : stage === -1
              ? ins.shortLabel
              : stages[stage]}
        </b>
        <span>
          {selected
            ? parts[selected][1] + ' · ' + detail[selected]
            : stage === -1
              ? overview + ' · PC ' + hex(cpu.pc) + ' → ' + hex(r.nextPc)
              : messages[stage]}
        </span>
        {selected && <button onClick={() => inspect(null)}>返回路径</button>}
      </div>
      <div className="dp-values">
        {Object.entries(signals).map(([key, value]) => (
          <code
            key={key}
            className={
              value === null ? 'unused' : Number(value) ? 'asserted' : ''
            }
          >
            {key} <b>{value ?? '×'}</b>
          </code>
        ))}
      </div>
      <p className="dp-foot">
        五步拆解同一时钟周期，播放结束时提交结果。再次播放将重复所选指令。×
        表示该信号不影响当前指令。
      </p>
    </div>
  )
}

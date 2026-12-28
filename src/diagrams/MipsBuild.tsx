import { useEffect, useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Pause,
  Play,
} from 'lucide-react'
import {
  createDemoState,
  demoInstructions,
  runSingleCycle,
} from '../simulation/singleCycle'
import { registerName } from '../simulation/mips'
import type { MipsLab } from '../content/course'
import './mips-build.css'

const titles: Record<MipsLab, string> = {
  parts: '四个基础部件 · 端口与时钟',
  fetch: '从指令地址取出机器码',
  pc: '顺序执行 · PC 加 4',
  extend: '把 16 位偏移扩展到 32 位',
  load: 'lw · 从内存读回寄存器',
  store: 'sw · 把寄存器数据写入内存',
  select: 'R 型 · 三个选择器怎样切换',
  branch: 'beq · 决定下一条指令地址',
}
type Lab = keyof typeof titles

export function MipsRoute() {
  const steps: [Lab, string][] = [
    ['parts', '认识部件'],
    ['fetch', '取指'],
    ['pc', 'PC + 4'],
    ['extend', '符号扩展'],
    ['load', 'lw 读取'],
    ['store', 'sw 存储'],
    ['select', 'R 型选择'],
    ['branch', 'beq 分支'],
  ]
  return (
    <nav className="mb-route" aria-label="单周期搭建图示">
      <b>按步骤看电路</b>
      <div>
        {steps.map(([id, label]) => (
          <Link key={id} to={'#mips-' + id}>
            {label}
          </Link>
        ))}
        <Link to="#single-cycle">
          完整图 <ArrowRight size={14} />
        </Link>
      </div>
    </nav>
  )
}
const hex = (n: number, w = 8) =>
  '0x' + (n >>> 0).toString(16).toUpperCase().padStart(w, '0')
const start = 0x400000
function Board({ children, h }: { children: ReactNode; h: number }) {
  const id = useId()
  return (
    <div className="mb-scroll">
      <svg
        viewBox={'0 0 900 ' + h}
        style={
          {
            '--data-tip': 'url(#' + id + 'd)',
            '--ctrl-tip': 'url(#' + id + 'c)',
            '--idle-tip': 'url(#' + id + 'x)',
          } as React.CSSProperties
        }
      >
        <defs>
          {['d', 'c', 'x'].map((s, i) => (
            <marker
              key={s}
              id={id + s}
              markerUnits="userSpaceOnUse"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="5"
              orient="auto"
            >
              <path
                d="M0 0L10 5L0 10Z"
                fill={['#07845d', '#5366bc', '#acbdb5'][i]}
              />
            </marker>
          ))}
        </defs>
        {children}
      </svg>
    </div>
  )
}
function Line({
  d,
  on = true,
  control = false,
}: {
  d: string
  on?: boolean
  control?: boolean
}) {
  return (
    <g className={'mb-wire ' + (!on ? 'idle' : control ? 'ctrl' : 'data')}>
      <path className="gap" d={d} />
      <path className="line" d={d} />
      {on && <path className="dot" d={d} />}
    </g>
  )
}
function Label({
  x,
  y,
  children,
}: {
  x: number
  y: number
  children: ReactNode
}) {
  return (
    <text x={x} y={y} className="mb-label">
      {children}
    </text>
  )
}
function Box({
  x,
  y,
  w = 164,
  h = 80,
  title,
  value,
  on = true,
  control = false,
}: {
  x: number
  y: number
  w?: number
  h?: number
  title: string
  value: string
  on?: boolean
  control?: boolean
}) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      className={'mb-box ' + (!on ? 'idle' : control ? 'ctrl' : 'data')}
    >
      <rect width={w} height={h} rx="10" />
      <text x={w / 2} y={h / 2 + (value ? -6 : 6)}>
        {title}
      </text>
      <text className="mb-value" key={value} x={w / 2} y={h / 2 + 21}>
        {value}
      </text>
    </g>
  )
}
function Mux({ x, y, sel }: { x: number; y: number; sel: number }) {
  return (
    <g className="mb-box data" transform={'translate(' + x + ' ' + y + ')'}>
      <path d="M0 -50L50 -35V35L0 50Z" />
      {[0, 1].map((i) => (
        <text key={i} x={20} y={i ? 32 : -18} opacity={i === sel ? 1 : 0.35}>
          {i}
        </text>
      ))}
    </g>
  )
}
function Note({ children }: { children: ReactNode }) {
  return (
    <div className="mb-note" aria-live="polite">
      {children}
    </div>
  )
}
function Pick({
  label,
  values,
  n,
  set,
}: {
  label: string
  values: number[]
  n: number
  set: (n: number) => void
}) {
  return (
    <div className="mb-controls">
      <b>{label}</b>
      {values.map((v) => (
        <button key={v} aria-pressed={v === n} onClick={() => set(v)}>
          {v}
        </button>
      ))}
    </div>
  )
}
function Parts() {
  const [which, set] = useState(0),
    [v, change] = useState(1),
    [saved, save] = useState(0),
    [we, enable] = useState(true)
  const names = ['PC 寄存器', '指令存储器', '寄存器堆', '数据存储器']
  const seq = which !== 1
  const output =
    which === 0
      ? hex(start + saved * 4)
      : which === 1
        ? hex(
            runSingleCycle(demoInstructions[v % 4], createDemoState())
              .instructionWord,
          )
        : String(saved)
  return (
    <>
      <div className="mb-controls">
        {names.map((name, i) => (
          <button
            key={i}
            aria-pressed={which === i}
            onClick={() => {
              set(i)
              change(1)
              save(0)
              enable(true)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <Board h={230}>
        <Line d="M208 97H350" />
        <Line d="M550 97H690" />
        <Label x={279} y={80}>
          {['PC′', 'A', 'WD3', 'WD'][which]}
        </Label>
        <Label x={620} y={80}>
          {['PC', 'RD', 'RD1', 'RD'][which]}
        </Label>
        <Box
          x={28}
          y={57}
          w={180}
          title={seq ? (which ? '待写数据' : '下一地址') : '取指地址'}
          value={
            which < 2 ? hex(start + (which === 1 ? v % 4 : v) * 4) : String(v)
          }
        />
        <Box
          x={350}
          y={37}
          w={200}
          h={120}
          title={names[which]}
          value={
            ['时钟沿更新', '按地址读取', 'A1 = A3 = 8', 'A = 0x1000'][which]
          }
          control
        />
        <Box
          x={690}
          y={57}
          w={180}
          title={which === 1 ? '指令字' : '当前输出'}
          value={output}
        />
        {seq && (
          <>
            <Line d="M450 194V157" control on={which === 0 || we} />
            <Label x={450} y={216}>
              {which === 0 ? 'CLK ↑' : 'CLK ↑  ·  WE = ' + Number(we)}
            </Label>
          </>
        )}
      </Board>
      <div className="mb-controls">
        <button onClick={() => change((v + 1) % (which === 1 ? 4 : 10))}>
          {which < 2 ? '更换地址' : '改变写入值'}
        </button>
        {which > 1 && (
          <button aria-pressed={we} onClick={() => enable(!we)}>
            写使能 {Number(we)}
          </button>
        )}
        {seq && (
          <button
            className="mb-main"
            onClick={() => {
              if (which === 0 || we) save(v)
            }}
          >
            时钟上升沿 ↑
          </button>
        )}
      </div>
      <Note>
        {
          [
            '改变 PC′ 后先看右侧。只有上升沿到来，PC 才接收新地址。',
            '这里预置了四条指令。地址变化后，组合读口直接给出对应机器码。',
            '演示一个写口与同址读口。另一个独立读口 A2 / RD2 也能同时读取其他寄存器。',
            '地址固定为 0x1000。写使能打开时，上升沿把 WD 写进该字，读口随后反映新值。',
          ][which]
        }
      </Note>
    </>
  )
}
function Fetch({ increment = false }: { increment?: boolean }) {
  const [i, set] = useState(0)
  const address = start + 4 * i,
    ins = demoInstructions[i],
    word = runSingleCycle(ins, createDemoState()).instructionWord >>> 0
  return (
    <>
      <div className="mb-controls">
        {increment ? (
          <>
            <button disabled={!i} onClick={() => set(i - 1)}>
              上一地址
            </button>
            <button
              className="mb-main"
              disabled={i === 3}
              onClick={() => set(i + 1)}
            >
              时钟上升沿 ↑
            </button>
            <span>连续四个字 · {i + 1} / 4</span>
          </>
        ) : (
          demoInstructions.map((_, j) => (
            <button key={j} aria-pressed={i === j} onClick={() => set(j)}>
              {hex(start + j * 4)}
            </button>
          ))
        )}
      </div>
      <Board h={increment ? 314 : 190}>
        <Line d="M212 98H373" />
        <Line d="M549 98H667" />
        <Box x={38} y={58} w={174} title="PC" value={hex(address)} />
        <Box
          x={373}
          y={58}
          w={176}
          title="指令存储器"
          value={'第 ' + (i + 1) + ' 个字'}
          control
        />
        <Box x={667} y={58} w={200} title="Instr [31:0]" value={hex(word)} />
        <Label x={294} y={81}>
          地址 A
        </Label>
        <Label x={610} y={81}>
          RD
        </Label>
        {increment && (
          <>
            <Line d="M278 98V211H373" />
            <circle cx="278" cy="98" r="5" fill="#167350" />
            <Line d="M278 257H373" control />
            <Label x={214} y={263}>
              常数 4
            </Label>
            <Box
              x={373}
              y={193}
              w={176}
              h={82}
              title="专用加法器"
              value="PC + 4"
            />
            <Line d="M549 234H667" />
            <Box x={667} y={194} w={200} title="PC′" value={hex(address + 4)} />
            <Line d="M767 274V298H16V98H38" />
          </>
        )}
      </Board>
      <Note>
        {increment
          ? '取指与计算下一地址同时进行。上升沿把 ' +
            hex(address + 4) +
            ' 写入 PC。这里只观察顺序地址，不执行指令语义。'
          : hex(address) +
            ' 处的 32 位指令为 ' +
            ins.label +
            '。相邻指令相隔 4 字节。'}
      </Note>
    </>
  )
}
function Extend() {
  const [n, set] = useState(-4),
    [zero, toggle] = useState(false)
  const low = n & 65535,
    high = !zero && n < 0 ? 65535 : 0,
    result = zero ? low : n
  return (
    <>
      <Pick
        label="16 位偏移"
        values={[-32768, -4, -1, 0, 4, 32767]}
        n={n}
        set={set}
      />
      <div className="mb-controls">
        {['符号扩展', '零扩展'].map((v, i) => (
          <button
            key={v}
            aria-pressed={Number(zero) === i}
            onClick={() => toggle(!!i)}
          >
            {v}
          </button>
        ))}
      </div>
      <Board h={205}>
        <Box x={25} y={58} w={168} title="Instr [15:0]" value={hex(low, 4)} />
        <Line d="M193 98H302" />
        <Label x={247} y={81}>
          16 位
        </Label>
        <Box
          x={302}
          y={58}
          title={zero ? '填入 0' : '复制最高位'}
          value={'bit 15 = ' + (low >>> 15)}
          control
        />
        <Line d="M466 98H573" />
        <Label x={520} y={81}>
          32 位
        </Label>
        <Box
          x={573}
          y={58}
          w={146}
          title="高 16 位"
          value={hex(high, 4)}
          control
        />
        <Box x={726} y={58} w={146} title="低 16 位" value={hex(low, 4)} />
        <Label x={722} y={175}>
          {hex(result)} = {result}
        </Label>
      </Board>
      <Note>
        {n < 0
          ? '负偏移的最高位是 1。零扩展得到 ' +
            low +
            '，符号扩展才保留 ' +
            n +
            '。'
          : '非负偏移的最高位是 0，两种扩展结果相同。'}{' '}
        lw 和 sw 都采用符号扩展。
      </Note>
    </>
  )
}

function Access({ store }: { store: boolean }) {
  const [offset, change] = useState(store ? 0 : 4),
    [cpu, update] = useState(() => {
      const s = createDemoState()
      s.registers[8] = store ? 23 : 0
      s.memory[0x0ffc] = 12
      return s
    })
  const [phase, set] = useState(0),
    [playing, play] = useState(false)
  const ins = { ...demoInstructions[store ? 1 : 0], immediate: offset }
  const r = runSingleCycle(ins, cpu)
  const done = phase === 4,
    addr = hex(r.aluResult, 4)
  // A step is a view of the same cycle. Seeking never commits another edge.
  const shown = done ? r.nextState : cpu
  const rt = registerName(ins.rt)
  function restart() {
    play(false)
    set(0)
  }
  function advance() {
    if (phase === 3) play(false)
    if (done) update(shown)
    set((phase + 1) % 5)
  }
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(advance, 1350)
    return () => clearTimeout(timer)
  })
  const steps = [
    '取指',
    '读寄存器',
    '算地址',
    store ? '准备写入' : '读内存',
    store ? '写入内存' : '写回',
  ]
  const notes = [
    'PC 将地址送入指令存储器，取出 ' + hex(r.instructionWord) + '。',
    'rs 选中 $s1，读出基址 0x1000。' +
      (store
        ? 'rt 还要接到 A2，由 RD2 读出待存值 ' + r.rtValue + '。'
        : 'rt 直接指定目的寄存器 $t0。'),
    '16 位偏移经符号扩展，ALU 计算 0x1000 ' +
      (offset < 0 ? '− ' : '+ ') +
      Math.abs(offset) +
      ' = ' +
      addr +
      '。',
    store
      ? 'RD2 把 ' +
        r.rtValue +
        ' 送到 WD，地址端 A 接收 ' +
        addr +
        '。上升沿前内存仍为 ' +
        r.readData +
        '。'
      : '地址端 A 选中 ' +
        addr +
        '，读口返回 ' +
        r.readData +
        '，尚未写入寄存器。',
    (store
      ? 'M[' +
        addr +
        '] 已更新为 ' +
        shown.memory[r.aluResult] +
        '，寄存器保持原值。'
      : 'WD3 写回完成，$t0 = ' + shown.registers[8] + '。') +
      'PC 已更新为 ' +
      hex(shown.pc) +
      '。',
  ]
  return (
    <>
      <div className="mb-controls">
        <strong>
          {ins.kind} {rt}, {offset}($s1)
        </strong>
        <Pick
          label="偏移"
          n={offset}
          values={[-4, 0, 4, 8]}
          set={(v) => {
            update(shown)
            change(v)
            restart()
          }}
        />
        {store && (
          <button
            onClick={() => {
              const registers = shown.registers.slice()
              registers[8] = r.rtValue === 23 ? 86 : 23
              update({ ...shown, registers })
              restart()
            }}
          >
            切换 $t0 · {r.rtValue}
          </button>
        )}
      </div>
      <div className="mb-track">
        {steps.map((s, i) => (
          <button
            key={s}
            aria-current={i === phase}
            onClick={() => {
              play(false)
              set(i)
            }}
          >
            {i + 1} {s}
          </button>
        ))}
      </div>
      <Board h={390}>
        <Line d="M153 78H214" on={phase === 0} />
        <Line d="M179 78V21H76V44" on={done} />
        <circle cx="179" cy="78" r="4" fill="#568174" />
        <g className="mb-box ctrl">
          <rect x="103" y="5" width="51" height="32" rx="7" />
          <text x="128" y="27">
            + 4
          </text>
        </g>
        <Box
          x={9}
          y={44}
          w={144}
          h={68}
          title="PC"
          value={hex(shown.pc)}
          on={phase === 0 || done}
        />
        <Box
          x={214}
          y={38}
          w={180}
          title="指令存储器"
          value={hex(r.instructionWord)}
          on={!phase}
        />
        <Line d="M368 118V202" on={phase === 1} />
        <Label x={410} y={161}>
          rs → A1
        </Label>
        <Line d="M303 118V202" on={phase === 1} />
        <Label x={249} y={161}>
          {store ? 'rt → A2' : 'rt → A3'}
        </Label>
        <Line d="M394 96H534" on={phase === 2} />
        <Label x={465} y={84}>
          offset
        </Label>
        <Box
          x={534}
          y={56}
          w={145}
          title="符号扩展"
          value={offset < 0 ? String(offset) : '+' + offset}
          on={phase === 2}
        />
        <Line d="M607 136V180H559V213" on={phase === 2} />
        <Box
          x={214}
          y={202}
          w={217}
          h={116}
          title="寄存器堆"
          value={'$t0 = ' + shown.registers[8]}
          on={phase === 1 || (!store && done)}
        />
        <Line d="M431 230H520" on={phase === 2} />
        <Label x={476} y={219}>
          0x1000
        </Label>
        <g
          transform="translate(520 202)"
          className={'mb-box ' + (phase === 2 ? 'data' : 'idle')}
        >
          <path d="M0 0L130 33V97L0 130V89L20 65L0 41Z" />
          <text x="70" y="60">
            ALU
          </text>
          <text x="70" y="85" className="mb-value">
            {addr}
          </text>
        </g>
        <Line d="M650 267H724" on={phase === 3} />
        <Label x={688} y={253}>
          地址
        </Label>
        <Box
          x={724}
          y={204}
          w={162}
          h={119}
          title="数据存储器"
          value={addr + ' → ' + shown.memory[r.aluResult]}
          on={phase === 3 || (store && done)}
        />
        <Label x={804} y={154}>
          MemWrite = {Number(store)}
        </Label>
        <Line d="M804 164V204" control on={store} />
        <Label x={102} y={234}>
          RegWrite = {Number(!store)}
        </Label>
        <Line d="M54 258H214" control on={!store} />
        {store ? (
          <>
            <Line d="M431 291H478V365H694V307H724" on={phase >= 3} />
            <Label x={586} y={356}>
              RD2 → WD · {r.rtValue}
            </Label>
          </>
        ) : (
          <>
            <Line d="M806 323V365H320V318" on={phase >= 3} />
            <Label x={585} y={355}>
              ReadData → WD3 · {r.readData}
            </Label>
          </>
        )}
      </Board>
      <div className="mb-controls">
        <button
          className="mb-main"
          onClick={() => {
            if (done) set(0)
            play(!playing)
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? '暂停' : '播放'}
        </button>
        <button
          onClick={() => {
            play(false)
            advance()
          }}
        >
          {done ? '下一条' : phase === 3 ? '时钟上升沿 ↑' : '单步'}
        </button>
        <span>可点选步骤回看，只有最后一步更新状态。</span>
      </div>
      <Note>{notes[phase]}</Note>
    </>
  )
}
function Selectors() {
  const [kind, set] = useState(2)
  const [i, focus] = useState(0)
  const ins =
      kind === 2
        ? { ...demoInstructions[2], rd: 16, label: 'add $s0, $t1, $t2' }
        : demoInstructions[kind],
    r = runSingleCycle(ins, createDemoState()),
    c = r.control
  const rows = [
    ['ALUSrc', 'RD2', 'SignImm', 'ALU 输入 B', c.ALUSrc, String(r.srcB)],
    [
      'RegDst',
      'rt [20:16]',
      'rd [15:11]',
      '写入地址 A3',
      c.RegDst,
      registerName(r.writeReg),
    ],
    [
      'MemtoReg',
      'ALUResult',
      'ReadData',
      '写入数据 WD3',
      c.MemtoReg,
      String(r.result),
    ],
  ] as const
  return (
    <>
      <div className="mb-controls">
        {[2, 0].map((v) => (
          <button key={v} aria-pressed={kind === v} onClick={() => set(v)}>
            {v === 2 ? 'add $s0, $t1, $t2' : demoInstructions[v].label}
          </button>
        ))}
      </div>
      <Board h={455}>
        {rows.map(([name, first, second, title, v, value], j) => {
          const y = 80 + j * 147
          return (
            <g key={name} className="mb-select-row" onClick={() => focus(j)}>
              {i === j && (
                <rect
                  x="6"
                  y={y - 72}
                  width="887"
                  height="139"
                  rx="12"
                  fill="#eef6f1"
                />
              )}
              <Box
                x={20}
                y={y - 49}
                w={164}
                h={98}
                title={name}
                value={'选择 ' + v}
                control
              />
              <Line
                d={'M184 ' + y + 'H209V' + (y - 63) + 'H511V' + (y - 43)}
                control
              />
              {[first, second].map((label, k) => (
                <g key={label}>
                  <Box
                    x={235}
                    y={y + (k ? 6 : -55)}
                    w={160}
                    h={50}
                    title={label}
                    value=""
                    on={k === v}
                  />
                  <Line
                    d={
                      'M395 ' +
                      (y + (k ? 30 : -30)) +
                      'H436V' +
                      (y + (k ? 26 : -26)) +
                      'H492'
                    }
                    on={k === v}
                  />
                </g>
              ))}
              <Mux x={492} y={y} sel={v!} />
              <Line d={'M542 ' + y + 'H650'} />
              <Box x={650} y={y - 40} w={225} title={title} value={value} />
            </g>
          )
        })}
      </Board>
      <div className="mb-controls">
        {rows.map(([n], j) => (
          <button key={n} aria-pressed={i === j} onClick={() => focus(j)}>
            {n}
          </button>
        ))}
      </div>
      <Note>
        {kind === 2
          ? [
              'add 需要两个寄存器值，选择 RD2 = 5。',
              '目的寄存器在 rd 字段，rd = 16，指向 $s0。',
              '直接把 5 + 5 的结果写回，不访问数据存储器。',
            ][i]
          : [
              'lw 需要加上立即数偏移 4，选择 SignImm。',
              'I 型指令用 rt 指定目的寄存器，这里写入 $t0。',
              'ALU 结果 0x1004 是地址，真正写回的是存储器读出的 42。',
            ][i]}
      </Note>
    </>
  )
}
function Branch() {
  const [equal, set] = useState(true),
    [enabled, enable] = useState(true),
    [off, offset] = useState(2)
  const cpu = createDemoState()
  cpu.registers[10] = equal ? 5 : 6
  const r = runSingleCycle({ ...demoInstructions[3], immediate: off }, cpu)
  const jump = Number(enabled && r.zero)
  return (
    <>
      <div className="mb-controls">
        <button aria-pressed={equal} onClick={() => set(!equal)}>
          $t2 = {cpu.registers[10]} · 切换
        </button>
        <button aria-pressed={enabled} onClick={() => enable(!enabled)}>
          Branch = {Number(enabled)}
        </button>
        <Pick label="偏移" values={[-2, 0, 2]} n={off} set={offset} />
      </div>
      <Board h={370}>
        <Box x={18} y={36} w={166} title="PC + 4" value={hex(r.pcPlus4)} />
        <Line d="M222 76H698" on={!jump} />
        <path d="M184 76H222" stroke="#07845d" strokeWidth="3" />
        <circle cx="222" cy="76" r="5" fill="#167650" />
        <Line d="M222 76V154H390" on={!!jump} />
        <Line d="M184 199H390" on={!!jump} />
        <Box
          x={18}
          y={159}
          w={166}
          title="偏移左移两位"
          value={off + ' × 4 = ' + r.shiftedImmediate}
        />
        <Box
          x={390}
          y={135}
          w={184}
          title="分支加法器"
          value={hex(r.pcBranch)}
          on={!!jump}
        />
        <Line d="M574 175H628V128H698" on={!!jump} />
        <Mux x={698} y={102} sel={jump} />
        <Line d="M748 102H759" />
        <Box
          x={759}
          y={62}
          w={136}
          title="PC′"
          value={hex(jump ? r.pcBranch : r.pcPlus4)}
        />
        <Box
          x={18}
          y={267}
          w={202}
          title="ALU · 相减"
          value={'5 − ' + cpu.registers[10] + ' = ' + (r.aluResult | 0)}
        />
        <Line d="M220 307H348V328H488" on={!!r.zero} />
        <Label x={287} y={293}>
          Zero = {r.zero}
        </Label>
        <Line d="M430 256V288H488" control on={enabled} />
        <Label x={430} y={246}>
          Branch = {Number(enabled)}
        </Label>
        <g className={'mb-box ' + (jump ? 'ctrl' : 'idle')}>
          <path d="M488 270H540A38 38 0 0 1 540 346H488Z" />
          <text x="526" y="314">
            AND
          </text>
        </g>
        <Line d="M578 308H723V145" control on={!!jump} />
        <Label x={647} y={294}>
          PCSrc = {jump}
        </Label>
      </Board>
      <Note>
        PCSrc = Branch ∧ Zero = {Number(enabled)} ∧ {r.zero} = {jump}。
        {!enabled
          ? '关闭分支使能，即便比较相等也走顺序地址。'
          : jump
            ? '相等，选择 PC + 4 加上字节偏移。'
            : '不相等，选择顺序地址 PC + 4。'}
        下一地址为 {hex(jump ? r.pcBranch : r.pcPlus4)}。
      </Note>
    </>
  )
}
export function MipsBuild({ lab }: { lab: Lab }) {
  const [zoom, toggle] = useState(false),
    [revision, reset] = useState(0)
  return (
    <section
      id={'mips-' + lab}
      className={'mb-lab panel' + (zoom ? ' mb-zoom' : '')}
    >
      <div className="mb-head">
        <b>{titles[lab]}</b>
        <button onClick={() => toggle(!zoom)}>
          {zoom ? <ZoomOut /> : <ZoomIn />}
          {zoom ? '适宽' : '放大'}
        </button>
        <button
          aria-label={'重置' + titles[lab]}
          onClick={() => reset(revision + 1)}
        >
          <RotateCcw />
          重置
        </button>
      </div>
      <div key={revision} className="mb-content">
        {lab === 'parts' ? (
          <Parts />
        ) : lab === 'fetch' || lab === 'pc' ? (
          <Fetch increment={lab === 'pc'} />
        ) : lab === 'extend' ? (
          <Extend />
        ) : lab === 'load' || lab === 'store' ? (
          <Access store={lab === 'store'} />
        ) : lab === 'select' ? (
          <Selectors />
        ) : (
          <Branch />
        )}
      </div>
      {lab === 'branch' && (
        <Link to="#single-cycle">
          查看完整数据通路 <ArrowRight />
        </Link>
      )}
    </section>
  )
}

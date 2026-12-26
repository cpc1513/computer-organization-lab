import type { ReactNode } from 'react'
import type { SingleCycleResult } from '../simulation/singleCycle'

export type CircuitPart = 'pc' | 'imem' | 'rf' | 'signext' | 'srcb' | 'regdst' | 'alu' | 'dmem' | 'memtoreg' | 'pcsourced' | 'and' | 'control' | 'branchadd' | 'pcfour'

const hex = (value: number, digits = 8) => `0x${(value >>> 0).toString(16).toUpperCase().padStart(digits, '0')}`

function Wire({ d, stages, stage, value, playing, speed, control = false, label, labelAt }: {
  d: string
  stages: number[]
  stage: number
  value: number
  playing: boolean
  speed: number
  control?: boolean
  label?: string
  labelAt?: [number, number]
}) {
  const active = stages.includes(stage)
  const bit = value & 1
  return <g className={`circuit-wire${active ? ' is-active' : ''}${control ? ' is-control' : ''}`}>
    <path d={d} className="wire-hit" />
    <path d={d} className="wire-line" markerEnd={active ? `url(#arrow-${control ? 'control' : 'data'})` : undefined} />
    {label && labelAt && <text x={labelAt[0]} y={labelAt[1]} className="bus-value">{label}</text>}
    {active && playing && <g className={control ? 'bit-token control-token' : 'bit-token'}>
      <rect x="-12" y="-12" width="24" height="24" rx="4" />
      <text textAnchor="middle" dominantBaseline="central">{bit}</text>
      <animateMotion path={d} dur={`${2.4 / speed}s`} repeatCount="indefinite" />
    </g>}
  </g>
}

function Part({ children, part, selected, onSelect, label }: { children: ReactNode; part: CircuitPart; selected: CircuitPart; onSelect: (part: CircuitPart) => void; label: string }) {
  return <g className={`circuit-part${selected === part ? ' is-selected' : ''}`} onClick={() => onSelect(part)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onSelect(part) }} role="button" tabIndex={0} aria-label={`查看${label}的工作原理`}>{children}</g>
}

function Mux({ x, y, label, select, part, selected, onSelect, rotate = 0 }: { x: number; y: number; label: string; select: number | null; part: CircuitPart; selected: CircuitPart; onSelect: (part: CircuitPart) => void; rotate?: number }) {
  return <Part part={part} selected={selected} onSelect={onSelect} label={`多路选择器 ${label}`}>
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} className="mux-shape">
      <path d="M0 -38 L34 -28 L34 28 L0 38 Z" />
      <text x="9" y="-18" className="mux-index">0</text><text x="9" y="27" className="mux-index">1</text>
      <text x="17" y="57" className="part-name" textAnchor="middle">{label}</text>
      <text x="17" y="73" className="part-value" textAnchor="middle">sel={select ?? '×'}</text>
    </g>
  </Part>
}

function Adder({ x, y, label, part, selected, onSelect }: { x: number; y: number; label: string; part: CircuitPart; selected: CircuitPart; onSelect: (part: CircuitPart) => void }) {
  return <Part part={part} selected={selected} onSelect={onSelect} label={label}>
    <g transform={`translate(${x} ${y})`} className="adder-shape"><path d="M0 -52 L70 -28 L70 28 L0 52 L0 20 L18 0 L0 -20 Z" /><text x="38" y="8" textAnchor="middle" className="gate-symbol">+</text><text x="35" y="76" textAnchor="middle" className="part-name">{label}</text></g>
  </Part>
}

export function CircuitDiagram({ result, stage, playing, speed, selected, onSelect, animate, instructionLabel }: {
  result: SingleCycleResult
  stage: number
  playing: boolean
  speed: number
  selected: CircuitPart
  onSelect: (part: CircuitPart) => void
  animate: boolean
  instructionLabel: string
}) {
  const { control } = result
  const moving = playing && animate
  const data = (d: string, stages: number[], value: number, label?: string, labelAt?: [number, number]) => ({ d, stages, value, label, labelAt })
  const controls = (d: string, value: number, label?: string, labelAt?: [number, number]) => ({ d, stages: [1, 2, 3, 4], value, label, labelAt, control: true })
  const wires = [
    data('M85 408 H135', [0], result.nextPc),
    data('M195 405 H245', [0], result.pcPlus4 - 4, `PC = ${hex(result.pcPlus4 - 4)}`, [196, 389]),
    data('M195 405 H215 V685 H260', [0], result.pcPlus4 - 4),
    data('M415 405 H520', [1], result.rsValue, 'Instr[25:21] → A1', [430, 387]),
    data('M415 438 H490 V465 H520', [1], result.rtValue, 'Instr[20:16] → A2', [425, 458]),
    data('M415 405 H455 V110 H470', [1], result.instructionWord, `Instr = ${hex(result.instructionWord)}`, [405, 285]),
    data('M415 485 H465 V640 H730', [1], result.writeReg, 'rt / rd 字段', [470, 620]),
    data('M415 505 H460 V770 H540', [1], result.signImm, 'Instr[15:0]', [425, 528]),
    data('M730 405 H900', [1, 2], result.srcA, `SrcA = ${result.srcA}`, [756, 387]),
    data('M730 475 H800', [1, 2], result.rtValue, `RD2 = ${result.rtValue}`, [738, 457]),
    data('M730 475 H770 V590 H1110', [3], result.rtValue, `WriteData = ${result.rtValue}`, [795, 575]),
    data('M750 770 H800 V500', [2], result.signImm, `SignImm = ${result.signImm}`, [690, 752]),
    data('M750 770 H860', [2], result.signImm),
    data('M830 480 H875 V460 H900', [2], result.srcB, `SrcB = ${result.srcB}`, [820, 447]),
    data('M1020 425 H1110', [2, 3], result.aluResult, `ALUResult = ${hex(result.aluResult)}`, [1018, 407]),
    data('M1020 425 H1050 V470 H1360', [2, 4], result.aluResult),
    data('M1020 380 H1040 V235 H1060', [2], result.zero, `Zero = ${result.zero}`, [1025, 362]),
    data('M1290 445 H1360', [3, 4], result.readData, `ReadData = ${result.readData}`, [1295, 427]),
    data('M1390 480 H1420 V860 H500 V520 H520', [4], result.result, `Result = ${result.result} → WD3`, [1110, 844]),
    data('M300 685 H110 V408 H85', [0, 4], result.pcPlus4, `PCPlus4 = ${hex(result.pcPlus4)}`, [110, 672]),
    data('M900 770 H1080', [2], result.shiftedImmediate, `SignImm << 2 = ${result.shiftedImmediate}`, [920, 752]),
    data('M300 685 H1040 V750 H1080', [0, 2], result.pcPlus4),
    data('M1120 720 V895 H65 V408 H85', [4], result.pcBranch, `PCBranch = ${hex(result.pcBranch)}`, [740, 880]),
    controls('M670 100 H700 V300 H625 V320', control.RegWrite, `RegWrite = ${control.RegWrite}`, [648, 292]),
    controls('M670 115 H760 V620 H750', control.RegDst ?? 0, `RegDst = ${control.RegDst ?? '×'}`, [720, 602]),
    controls('M670 130 H830 V450', control.ALUSrc, `ALUSrc = ${control.ALUSrc}`, [805, 431]),
    controls('M670 145 H950 V340', Number.parseInt(control.ALUControl, 2), `ALUControl = ${control.ALUControl}`, [885, 323]),
    controls('M670 160 H1030 V245 H1060', control.Branch, `Branch = ${control.Branch}`, [980, 228]),
    controls('M670 75 H1150 V320', control.MemWrite, `MemWrite = ${control.MemWrite}`, [1080, 304]),
    controls('M670 60 H1380 V450', control.MemtoReg ?? 0, `MemtoReg = ${control.MemtoReg ?? '×'}`, [1260, 438]),
    controls('M1100 235 H1120 V280 H65 V370', result.pcSrc, `PCSrc = Branch · Zero = ${result.pcSrc}`, [108, 353]),
  ]
  return <svg className="circuit-svg" viewBox="0 0 1500 940" role="img" aria-label={`单周期 MIPS 完整数据通路，当前指令 ${instructionLabel}`}>
    <defs>
      <pattern id="circuit-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#dfe7e4" strokeWidth="0.6" /></pattern>
      <marker id="arrow-data" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#0b8477" /></marker>
      <marker id="arrow-control" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#4b64c4" /></marker>
      <filter id="part-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#23453c" floodOpacity="0.09" /></filter>
    </defs>
    <rect width="1500" height="940" fill="url(#circuit-grid)" />
    <text x="34" y="42" className="diagram-eyebrow">COMPLETE SINGLE-CYCLE DATAPATH / 完整单周期数据通路</text>
    <g className="diagram-legend" transform="translate(1030 24)"><line x1="0" y1="0" x2="42" y2="0" className="legend-data" /><text x="52" y="5">数据总线</text><line x1="150" y1="0" x2="192" y2="0" className="legend-control" /><text x="202" y="5">控制信号</text><rect x="300" y="-10" width="22" height="22" rx="4" /><text x="332" y="6">流动的 0/1</text></g>

    <Part part="control" selected={selected} onSelect={onSelect} label="两级控制单元">
      <g transform="translate(470 45)" className="control-unit" filter="url(#part-shadow)"><rect width="200" height="130" rx="18" /><text x="100" y="35" textAnchor="middle" className="part-title">CONTROL UNIT</text><text x="100" y="60" textAnchor="middle" className="part-subtitle">主译码器 + ALU 译码器</text><text x="18" y="88" className="part-value">Op = {((result.instructionWord >>> 26) & 63).toString(2).padStart(6, '0')}</text><text x="18" y="111" className="part-value">Funct = {(result.instructionWord & 63).toString(2).padStart(6, '0')}</text></g>
    </Part>

    <Mux x={55} y={408} label="PCSrc MUX" select={result.pcSrc} part="pcsourced" selected={selected} onSelect={onSelect} />
    <Part part="pc" selected={selected} onSelect={onSelect} label="程序计数器 PC">
      <g transform="translate(135 350)" className="register-block" filter="url(#part-shadow)"><rect width="60" height="110" rx="5" /><path d="M20 0L30 12L40 0" className="clock-mark" /><text x="30" y="46" textAnchor="middle" className="part-title">PC</text><text x="30" y="68" textAnchor="middle" className="part-subtitle">REGISTER</text><text x="30" y="91" textAnchor="middle" className="part-value">CLK ↑</text></g>
    </Part>
    <Part part="imem" selected={selected} onSelect={onSelect} label="指令存储器">
      <g transform="translate(245 320)" className="memory-block" filter="url(#part-shadow)"><rect width="170" height="180" rx="5" /><text x="18" y="32" className="port-label">A</text><text x="132" y="32" className="port-label">RD</text><text x="85" y="77" textAnchor="middle" className="part-title">INSTRUCTION</text><text x="85" y="103" textAnchor="middle" className="part-title">MEMORY</text><text x="85" y="137" textAnchor="middle" className="part-subtitle">组合读 · 32 bit</text><text x="85" y="158" textAnchor="middle" className="part-value">地址 → 指令</text></g>
    </Part>
    <Adder x={260} y={685} label="PC + 4 专用加法器" part="pcfour" selected={selected} onSelect={onSelect} />

    <Part part="rf" selected={selected} onSelect={onSelect} label="寄存器堆">
      <g transform="translate(520 320)" className="register-file" filter="url(#part-shadow)"><rect width="210" height="230" rx="5" /><path d="M82 0L96 14L110 0" className="clock-mark" /><text x="15" y="38" className="port-label">A1</text><text x="15" y="145" className="port-label">A2</text><text x="15" y="192" className="port-label">A3</text><text x="15" y="218" className="port-label">WD3</text><text x="157" y="85" className="port-label">RD1</text><text x="157" y="158" className="port-label">RD2</text><text x="105" y="77" textAnchor="middle" className="part-title">REGISTER FILE</text><text x="105" y="101" textAnchor="middle" className="part-subtitle">32 × 32 bit</text><text x="105" y="128" textAnchor="middle" className="part-value">2 读口 · 1 写口</text><text x="105" y="205" textAnchor="middle" className="part-value">WE3 = {control.RegWrite}</text></g>
    </Part>
    <Mux x={730} y={640} label="RegDst MUX" select={control.RegDst} part="regdst" selected={selected} onSelect={onSelect} />
    <Part part="signext" selected={selected} onSelect={onSelect} label="符号扩展器">
      <g transform="translate(540 735)" className="sign-extend" filter="url(#part-shadow)"><path d="M0 0H210V75H0L22 37.5Z" /><text x="112" y="31" textAnchor="middle" className="part-title">SIGN EXTEND</text><text x="112" y="55" textAnchor="middle" className="part-subtitle">16 → 32 · 复制符号位</text></g>
    </Part>
    <Mux x={800} y={480} label="ALUSrc MUX" select={control.ALUSrc} part="srcb" selected={selected} onSelect={onSelect} />
    <Part part="alu" selected={selected} onSelect={onSelect} label="算术逻辑单元 ALU">
      <g transform="translate(900 340)" className="alu-shape" filter="url(#part-shadow)"><path d="M0 0L120 35L120 135L0 170L0 105L28 85L0 65Z" /><text x="70" y="82" textAnchor="middle" className="part-title">ALU</text><text x="70" y="105" textAnchor="middle" className="part-value">{control.ALUControl}</text><text x="70" y="127" textAnchor="middle" className="part-subtitle">{control.ALUControl === '110' ? 'A − B' : 'A + B'}</text></g>
    </Part>
    <Part part="dmem" selected={selected} onSelect={onSelect} label="数据存储器">
      <g transform="translate(1110 320)" className="memory-block" filter="url(#part-shadow)"><rect width="180" height="230" rx="5" /><path d="M70 0L85 14L100 0" className="clock-mark" /><text x="16" y="106" className="port-label">A</text><text x="16" y="187" className="port-label">WD</text><text x="140" y="126" className="port-label">RD</text><text x="90" y="82" textAnchor="middle" className="part-title">DATA</text><text x="90" y="107" textAnchor="middle" className="part-title">MEMORY</text><text x="90" y="143" textAnchor="middle" className="part-subtitle">读组合 · 写同步</text><text x="90" y="210" textAnchor="middle" className="part-value">WE = {control.MemWrite}</text></g>
    </Part>
    <Mux x={1360} y={480} label="MemtoReg MUX" select={control.MemtoReg} part="memtoreg" selected={selected} onSelect={onSelect} />
    <g transform="translate(860 750)" className="shift-shape"><path d="M0 0H80L62 60H0L18 30Z" /><text x="42" y="38" textAnchor="middle" className="part-title">&lt;&lt; 2</text></g>
    <Adder x={1080} y={750} label="分支地址专用加法器" part="branchadd" selected={selected} onSelect={onSelect} />
    <Part part="and" selected={selected} onSelect={onSelect} label="PCSrc 与门">
      <g transform="translate(1060 220)" className="and-gate"><path d="M0 0H20A30 30 0 0 1 20 60H0Z" transform="translate(0 -15) scale(1 .75)" /><text x="24" y="18" textAnchor="middle" className="gate-symbol">AND</text><text x="24" y="48" textAnchor="middle" className="part-value">{control.Branch} · {result.zero} = {result.pcSrc}</text></g>
    </Part>

    {wires.map((wire, index) => <Wire key={index} {...wire} stage={stage} playing={moving} speed={speed} />)}
    <g transform="translate(36 895)" className="diagram-footnote"><text>点击任意元件查看作用 · 播放时仅当前阶段的总线流动 · 总线上的 0/1 取当前值的最低位</text></g>
  </svg>
}

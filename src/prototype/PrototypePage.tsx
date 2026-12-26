import { useCallback, useEffect, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Clock3, ExternalLink, Minus, Pause, Play, Plus, RotateCcw, StepForward } from 'lucide-react'
import { Formula } from '../components/Formula'
import { createDemoState, demoInstructions, runSingleCycle } from '../simulation/singleCycle'
import { CircuitDiagram, type CircuitPart } from './CircuitDiagram'

const stages = [
  { name: '取指', english: 'FETCH', title: 'PC 同时走向指令存储器与 PC+4 加法器', text: '时钟上升沿后 PC 输出稳定。指令存储器按地址组合读出 32 位指令；另一路专用加法器并行计算 PC+4。这里不能复用 ALU，因为 ALU 随后还要算有效地址或执行运算。' },
  { name: '译码与读寄存器', english: 'DECODE', title: '字段被分开，控制器和寄存器堆同时工作', text: 'Instr[31:26] 与 Funct 进入两级译码器；rs、rt 字段分别接 A1、A2。寄存器堆读是组合逻辑，RD1/RD2 不需要等待时钟。与此同时，rt 与 rd 字段抵达 RegDst MUX，立即数字段抵达符号扩展器。' },
  { name: '执行', english: 'EXECUTE', title: 'ALUSrc 选择第二操作数，ALU 产出结果与 Zero', text: 'lw/sw 选择符号扩展立即数并做加法，R 型选择 RD2，beq 选择 RD2 并做减法。PCBranch 加法器并行计算 PC+4+(SignImm<<2)，与 ALU 的比较互不等待。' },
  { name: '访存', english: 'MEMORY', title: 'ALUResult 在这里有了第二种身份：内存地址', text: 'lw 从数据存储器组合读出 ReadData；sw 把 RD2 写入该地址，但状态只在时钟边沿提交。R 型与 beq 不使用数据存储器，这一阶段可以直接通过。' },
  { name: '写回与下一 PC', english: 'WRITEBACK', title: '两个状态单元在下一个时钟边沿统一更新', text: 'MemtoReg MUX 决定写回 ALUResult 还是 ReadData，RegDst MUX 决定写 rt 还是 rd；PCSrc=Branch·Zero 决定下一 PC。再次单步，寄存器堆、数据存储器和 PC 才会提交结果。' },
]

const navItems = [
  ['overview', '0', '本章导览'],
  ['architecture', '1', '从 ISA 到硬件实现'],
  ['datapath', '2', '逐线搭建数据通路'],
  ['control', '3', '两级控制译码'],
  ['performance', '4', '性能与关键路径'],
  ['reference', '5', '课件原图与理解检查'],
]

const partInfo: Record<CircuitPart, { title: string; subtitle: string; text: string }> = {
  pc: { title: '程序计数器 PC', subtitle: '32 位状态寄存器', text: 'PC 保存当前指令地址。它在时钟上升沿才接受 PC′，防止一个周期内地址不断变化。取指与下一地址计算使用同一个旧 PC。' },
  imem: { title: '指令存储器', subtitle: '地址 → 32 位指令', text: '输入 PC 作为地址 A，组合读出指令 RD。读操作不改变状态，所以不需要时钟；这让它能在周期开始后立即提供指令字段。' },
  rf: { title: '寄存器堆', subtitle: '两个组合读口，一个同步写口', text: 'A1/A2 接收 5 位寄存器号，RD1/RD2 输出 32 位数据。A3、WD3、WE3 决定写入位置、数据与使能。只有 WE3=1 时，时钟边沿才修改寄存器。' },
  signext: { title: '符号扩展器', subtitle: '16 位立即数 → 32 位补码', text: '把 Instr[15] 复制到高 16 位。负偏移也必须保持正确数值，例如 −4 应成为 0xFFFFFFFC，而不是 0x0000FFFC。它只是连线与复制，不涉及加法器。' },
  srcb: { title: 'ALUSrc 多路选择器', subtitle: 'RD2 与 SignImm 二选一', text: 'R 型和 beq 的第二操作数来自寄存器 RD2，所以 ALUSrc=0；lw/sw 需要立即数偏移，所以 ALUSrc=1。MUX 让同一套硬件服务不同指令。' },
  regdst: { title: 'RegDst 多路选择器', subtitle: '写 rt 还是写 rd？', text: 'lw 的目的寄存器位于 Instr[20:16]（rt），R 型位于 Instr[15:11]（rd）。sw 和 beq 不写寄存器，此时 RegDst 是无关项 ×。' },
  alu: { title: '算术逻辑单元 ALU', subtitle: '运算中心与相等检测器', text: 'ALUControl=010 时做加法，lw/sw 用它算地址；110 时做减法，beq 通过结果是否全零判断两寄存器是否相等。Zero 只反映本次 ALU 结果。' },
  dmem: { title: '数据存储器', subtitle: 'lw 的读来源，sw 的写目标', text: 'ALUResult 接地址端 A，RD2 接写数据 WD。lw 组合读出 ReadData；sw 在 MemWrite=1 时于时钟边沿写入。R 型与 beq 不访问这里。' },
  memtoreg: { title: 'MemtoReg 多路选择器', subtitle: '写回数据二选一', text: 'R 型把 ALUResult 写回，MemtoReg=0；lw 把存储器读数 ReadData 写回，MemtoReg=1。它与 RegDst 回答的是两个不同问题：写什么、写到哪里。' },
  pcsourced: { title: 'PCSrc 多路选择器', subtitle: '顺序执行与分支目标二选一', text: 'PCSrc=0 选择 PCPlus4；PCSrc=1 选择 PCBranch。它由 Branch·Zero 驱动，而不是直接由 Zero 驱动，避免普通减法结果为零时误跳转。' },
  and: { title: 'AND 与门', subtitle: 'PCSrc = Branch · Zero', text: '两个输入都是 1 时才选择分支地址。Branch 表明“当前确实是 beq”，Zero 表明“两个操作数确实相等”。这是课件中最小但最关键的逻辑门之一。' },
  control: { title: '两级控制单元', subtitle: '先按 Op 分类，再按 Funct 细分', text: '主译码器生成 RegWrite、RegDst、ALUSrc、Branch、MemWrite、MemtoReg 与 ALUOp；ALU 译码器结合 ALUOp 和 Funct 生成三位 ALUControl。' },
  branchadd: { title: '分支地址专用加法器', subtitle: 'PCBranch = PC+4 + SignImm×4', text: 'ALU 正忙于比较，分支地址必须并行计算，因此需要第二个专用加法器。立即数左移两位是因为 MIPS 指令按 4 字节对齐。' },
  pcfour: { title: 'PC+4 专用加法器', subtitle: '每条指令都要准备顺序下一地址', text: 'MIPS 指令固定 32 位，即 4 字节。这个加法器与主 ALU 并行工作，保证顺序下一地址不占用主运算路径。' },
}

export default function PrototypePage() {
  const [instructionIndex, setInstructionIndex] = useState(0)
  const [cpu, setCpu] = useState(createDemoState)
  const [stage, setStage] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [selectedPart, setSelectedPart] = useState<CircuitPart>('srcb')
  const [zoom, setZoom] = useState(1)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [ic, setIc] = useState(1000000)
  const [cpi, setCpi] = useState(1)
  const [tc, setTc] = useState(0.92)
  const instruction = demoInstructions[instructionIndex]
  const result = runSingleCycle(instruction, cpu)

  const reset = useCallback(() => { setCpu(createDemoState()); setStage(0); setPlaying(false) }, [])
  const advance = useCallback(() => {
    if (stage < stages.length - 1) setStage(stage + 1)
    else { setCpu(result.nextState); setStage(0) }
  }, [stage, result.nextState])
  useEffect(() => {
    document.title = '微体系结构 · 单周期 CPU 交互样章'
    if (!playing) return
    const timer = window.setInterval(advance, 1500 / speed)
    return () => window.clearInterval(timer)
  }, [playing, speed, advance])
  const selectedInfo = partInfo[selectedPart]
  const cpuTimeMs = ic * cpi * tc / 1e6

  return <div className="prototype-app">
    <a className="skip-link" href="#main-content">跳到正文</a>
    <header className="prototype-header">
      <a className="prototype-brand" href="#overview" aria-label="返回样章开头"><span className="prototype-brand-mark">0<span>→</span>1</span><span><b>计算机组成原理</b><small>THE COMPUTER, EXPLAINED</small></span></a>
      <nav className="prototype-topnav" aria-label="样章导航"><a href="#architecture">知识讲解</a><a href="#circuit-lab">交互电路</a><a href="#reference">原图对照</a></nav>
      <div className="prototype-chapter-tag"><span>验收样章</span><b>CHAPTER 07</b></div>
    </header>

    <main id="main-content">
      <section className="prototype-hero" id="overview">
        <div className="hero-copy-light"><div className="chapter-kicker"><span>07</span>MICROARCHITECTURE · 微体系结构</div><h1>一条指令，<br />怎样穿过一颗 CPU？</h1><p>不从总图开始背。我们从 PC 和寄存器堆出发，逐根线搭出单周期 MIPS，再让 <code>lw</code>、<code>sw</code>、<code>add</code>、<code>beq</code> 真正跑起来。</p><div className="hero-actions-light"><a className="primary-light-button" href="#datapath">开始逐线搭建<ArrowDown size={17} /></a><a className="secondary-light-link" href="#circuit-lab">直接进入交互电路<ArrowRight size={16} /></a></div><div className="hero-meta-light"><span><b>4</b> 类指令</span><span><b>14</b> 个核心部件</span><span><b>5</b> 个执行阶段</span></div></div>
        <div className="hero-circuit-note" aria-hidden="true"><div className="note-grid" /><div className="note-instruction"><span>CURRENT INSTRUCTION</span><code>lw $t0, 4($s1)</code><i>0x8E280004</i></div><div className="note-path"><span>PC</span><i>→</i><span>IMEM</span><i>→</i><span>RF</span><i>→</i><span>ALU</span><i>→</i><span>DMEM</span></div><div className="note-signal"><span>RegWrite</span><b>1</b><span>ALUSrc</span><b>1</b><span>MemtoReg</span><b>1</b></div><div className="note-comment">数据路径不是背诵清单，<br />而是一连串有原因的选择。</div></div>
      </section>

      <div className="learning-layout">
        <aside className="learning-toc"><div className="toc-title"><BookOpen size={17} /><span>本章学习路径</span></div><nav>{navItems.map(([id, number, label]) => <a href={`#${id}`} key={id}><i>{number}</i><span>{label}</span></a>)}</nav><div className="toc-prerequisite"><b>先修知识</b><p>MIPS 指令格式、补码、寄存器与字节编址。遇到陌生符号时，先回到对应知识单元。</p></div><div className="toc-source"><span>内容依据</span><p>课程 Ch7 课件<br />《计算机组成原理自学指南》第 7 章</p></div></aside>

        <article className="learning-article">
          <section className="learning-section-light chapter-intro">
            <div className="section-number-light">00 / ORIENTATION</div><h2>本章导览：从“做什么”到“怎么做”</h2><p className="section-lead">上一章站在程序员视角看 MIPS：有哪些指令、怎样编码、操作数放在哪里。本章换成硬件设计师的视角：给你寄存器、存储器、加法器和多路选择器，能否拼出一台真正执行指令的处理器？</p>
            <div className="objective-grid"><div><b>完成本节后，你应当能够</b><ol><li>区分 ISA 与微体系结构，说明同一 ISA 为什么可以有多种实现。</li><li>按 <code>lw → sw → R-type → beq</code> 的顺序解释每个元件为何加入。</li><li>读懂主译码器与 ALU 译码器的分工和控制真值表。</li><li>使用 <code>IC × CPI × Tc</code> 计算执行时间，找出单周期关键路径。</li></ol></div><aside><Clock3 size={20} /><b>学习建议</b><p>完整章建议 8–10 小时。本验收样章聚焦最核心的“数据通路—控制—性能”链条。</p><span>先理解，再播放；先单步，再连续。</span></aside></div>
            <div className="table-wrap"><table><caption>本章术语速览：后面每次出现都沿用这些定义</caption><thead><tr><th>术语</th><th>English</th><th>准确含义</th></tr></thead><tbody>
              <tr><td>体系结构</td><td>Architecture / ISA</td><td>程序员视角：指令、寄存器和存储器编址的约定。</td></tr>
              <tr><td>微体系结构</td><td>Microarchitecture</td><td>工程师视角：实现同一 ISA 的具体硬件组织。</td></tr>
              <tr><td>数据通路</td><td>Datapath</td><td>处理数据的功能块及其互连，包括 RF、ALU、存储器与 MUX。</td></tr>
              <tr><td>控制单元</td><td>Control Unit</td><td>根据指令字段生成选择端和写使能的译码电路。</td></tr>
              <tr><td>程序计数器</td><td>Program Counter</td><td>保存当前指令地址的 32 位状态寄存器。</td></tr>
              <tr><td>寄存器堆</td><td>Register File</td><td>32 个通用寄存器组成的多端口存储阵列。</td></tr>
              <tr><td>CPI</td><td>Clock Cycles Per Instruction</td><td>平均每条指令需要的时钟周期数。</td></tr>
              <tr><td>关键路径</td><td>Critical Path</td><td>延迟最长的数据路径，决定单周期处理器的最小时钟周期。</td></tr>
            </tbody></table></div>
          </section>

          <section className="learning-section-light" id="architecture">
            <div className="section-number-light">01 / FROM ISA TO IMPLEMENTATION</div><h2>从体系结构到微体系结构</h2>
            <h3>1.1 同一份“菜谱”，可以有不同厨房</h3><p>MIPS ISA 规定指令名称、操作数和可见语义，却不规定用多少加法器、几个周期完成。单周期、多周期和流水线可以执行同一程序，但硬件成本、时序和吞吐率不同。</p>
            <div className="comparison-strip"><div><span>ISA</span><b>规定“做什么”</b><p>指令语义、32 个寄存器、字节编址、可见状态。</p></div><ArrowRight size={24} /><div><span>MICROARCHITECTURE</span><b>决定“怎样做”</b><p>功能块如何互连，控制信号怎样生成，状态何时提交。</p></div></div>
            <div className="table-wrap"><table><caption>同一 MIPS ISA 的三种典型实现</caption><thead><tr><th>实现</th><th>核心思想</th><th>主要代价 / 收益</th></tr></thead><tbody><tr><td>单周期</td><td>每条指令固定一个周期完成</td><td>CPI=1，结构直观；最慢指令决定所有指令的周期。</td></tr><tr><td>多周期</td><td>拆成短步骤，功能部件跨周期复用</td><td>周期缩短、硬件减少；指令需要多个周期。</td></tr><tr><td>流水线</td><td>多条指令在不同阶段重叠执行</td><td>提高吞吐率；需要处理结构、数据和控制冒险。</td></tr></tbody></table></div>
            <h3>1.2 处理器真正更新的，是三类体系结构状态</h3><p>如果执行前的 PC、寄存器和存储器完全相同，指令也相同，那么执行后的状态必须确定。这是程序行为可预测的硬件基础。四个基本状态单元遵循一条重要原则：<strong>读组合，写同步。</strong></p>
            <div className="state-element-list"><div><span>01</span><section><h4>PC 寄存器</h4><p>时钟上升沿把 PC′ 写入 PC。没有时钟约束，地址会在一个周期内反复改变。</p></section><code>PC′ → PC / CLK ↑</code></div><div><span>02</span><section><h4>指令存储器</h4><p>地址 A 到指令 RD 是组合读。读操作不改变存储内容，因此无需时钟。</p></section><code>A → RD / 组合逻辑</code></div><div><span>03</span><section><h4>寄存器堆</h4><p>A1/A2 组合读出 RD1/RD2；A3、WD3、WE3 与 CLK 共同控制同步写入。</p></section><code>2 读口 + 1 写口</code></div><div><span>04</span><section><h4>数据存储器</h4><p>读出是组合的；写入会改变机器状态，必须由 WE 和时钟边沿控制。</p></section><code>读组合 / 写同步</code></div></div>
            <div className="concept-callout"><b>为什么不能“随时写入”？</b><p>组合信号在一个周期内会经历传播延迟和短暂变化。如果状态单元随时接收，最终值就取决于毛刺而不是指令语义。时钟边沿把“计算”和“提交”分开，让整个机器有一致的落笔时刻。</p></div>
          </section>

          <section className="learning-section-light" id="datapath">
            <div className="section-number-light">02 / BUILD THE DATAPATH</div><h2>从零搭建单周期数据通路</h2><p className="section-lead">搭建策略只有一个：先挑一条指令，问“它需要哪些数据流动”，不够就加元件。每一类新指令只补充它真正需要的新路径。</p>
            <div className="build-sequence">
              <section><span>STEP 0</span><h3>所有指令先取指，并准备 PC+4</h3><p>PC 送指令存储器，组合读出 <code>Instr[31:0]</code>。MIPS 指令固定 4 字节，所以专用加法器并行计算 <code>PCPlus4 = PC + 4</code>。ALU 后续要执行真正的运算，这里必须独立加法。</p></section>
              <section><span>STEP 1 · LW</span><h3>读基址、扩展偏移、算地址、读内存、写 rt</h3><p><code>rs → A1</code> 读出基址；<code>Instr[15:0]</code> 经符号扩展成为 32 位偏移；ALU 相加得到有效地址；数据存储器读出后写回 <code>rt</code>。控制核心是 <code>RegWrite=1</code>、<code>ALUSrc=1</code>、<code>MemtoReg=1</code>。</p></section>
              <section><span>STEP 2 · SW</span><h3>骨架不变，只增加“数据出门”的路径</h3><p>前四步与 lw 相同。现在 <code>rt</code> 还要接 A2，让 RD2 读出待存数据并接数据存储器 WD。控制改为 <code>RegWrite=0</code>、<code>MemWrite=1</code>。没有新增功能块，只新增连接。</p></section>
              <section><span>STEP 3 · R-TYPE</span><h3>出现三种数据来源冲突，因此需要三个 MUX</h3><p>ALU 第二输入在 RD2 与 SignImm 之间选择；目的寄存器号在 rt 与 rd 之间选择；写回数据在 ALUResult 与 ReadData 之间选择。分别由 <code>ALUSrc</code>、<code>RegDst</code>、<code>MemtoReg</code> 控制。</p></section>
              <section><span>STEP 4 · BEQ</span><h3>ALU 比较相等，专用加法器算目标，AND 决定是否跳转</h3><p>ALU 做减法并输出 Zero；另一加法器计算 <code>PC+4+(SignImm&lt;&lt;2)</code>；最后的 MUX 由 <code>PCSrc=Branch·Zero</code> 选择下一 PC。Branch 防止普通零结果误触发跳转。</p></section>
            </div>

            <section className="circuit-lab" id="circuit-lab">
              <div className="circuit-lab-heading"><div><span>INTERACTIVE SCHEMATIC / 交互总图</span><h2>现在，让指令真正流过这张电路。</h2></div><p>先选指令，再单步。青色是数据，蓝色是控制；点击元件查看它存在的理由。</p></div>
              <div className="circuit-toolbar"><label>当前指令<select value={instructionIndex} onChange={(event) => { setInstructionIndex(Number(event.target.value)); setStage(0); setPlaying(false) }}>{demoInstructions.map((item, index) => <option value={index} key={item.label}>{item.label}</option>)}</select></label><div className="circuit-toolbar-buttons"><button onClick={() => setPlaying(!playing)}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? '暂停' : '播放'}</button><button onClick={() => { setPlaying(false); advance() }}><StepForward size={16} />单步</button><button onClick={reset}><RotateCcw size={16} />复位</button><label className="speed-label">速度<select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option></select></label></div></div>
              <div className="stage-selector" aria-label="执行阶段">{stages.map((item, index) => <button className={stage === index ? 'active' : stage > index ? 'passed' : ''} onClick={() => { setStage(index); setPlaying(false) }} key={item.name}><i>{stage > index ? <Check size={13} /> : index + 1}</i><span>{item.name}<small>{item.english}</small></span></button>)}</div>
              <div className="circuit-stage-explanation"><span>0{stage + 1} / 05</span><div><h3>{stages[stage].title}</h3><p>{stages[stage].text}</p></div></div>
              <div className="circuit-canvas-wrap"><div className="circuit-zoom"><button onClick={() => setZoom(Math.max(0.8, zoom - 0.2))} aria-label="缩小电路"><Minus size={16} /></button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(Math.min(2.2, zoom + 0.2))} aria-label="放大电路"><Plus size={16} /></button><button onClick={() => setZoom(1)}>适应画布</button><button className={!reducedMotion ? 'active' : ''} onClick={() => setReducedMotion(!reducedMotion)}>{reducedMotion ? '开启动画' : '减少动画'}</button></div><div className="circuit-scroll"><div className="circuit-scaler" style={{ width: `${zoom * 100}%` }}><CircuitDiagram result={result} stage={stage} playing={playing} speed={speed} selected={selectedPart} onSelect={setSelectedPart} animate={!reducedMotion} instructionLabel={instruction.label} /></div></div></div>
              <aside className="part-inspector"><div><span>SELECTED COMPONENT / 当前元件</span><h3>{selectedInfo.title}</h3><b>{selectedInfo.subtitle}</b><p>{selectedInfo.text}</p></div><dl><div><dt>指令</dt><dd><code>{instruction.label}</code></dd></div><div><dt>写回寄存器</dt><dd>{controlText(result.control.RegWrite) ? `r${result.writeReg} ← ${result.result}` : '本指令不写寄存器'}</dd></div><div><dt>下一 PC</dt><dd><code>0x{result.nextPc.toString(16).toUpperCase()}</code></dd></div></dl></aside>
              <div className="live-state-table"><div><span>RS / RD1</span><b>{result.rsValue}</b></div><div><span>RT / RD2</span><b>{result.rtValue}</b></div><div><span>SignImm</span><b>{result.signImm}</b></div><div><span>SrcB</span><b>{result.srcB}</b></div><div><span>ALUResult</span><b>0x{result.aluResult.toString(16).toUpperCase()}</b></div><div><span>ReadData</span><b>{result.readData}</b></div><div><span>Zero</span><b>{result.zero}</b></div><div><span>PCSrc</span><b>{result.pcSrc}</b></div></div>
            </section>
          </section>

          <section className="learning-section-light" id="control">
            <div className="section-number-light">03 / TWO-LEVEL CONTROL</div><h2>两级控制译码：先分类，再细分</h2><p className="section-lead">数据通路搭好后，还需要有人拨动所有 MUX、打开正确的写使能。若一个译码器同时处理 Op 与 Funct，真值表会迅速膨胀；拆成两级后，每一级只回答一个问题。</p>
            <div className="decoder-flow"><div><span>INPUT</span><b>Op[5:0]</b></div><ArrowRight size={22} /><div><span>MAIN DECODER</span><b>主译码器</b><p>生成大部分控制位与 ALUOp</p></div><ArrowRight size={22} /><div><span>ALU DECODER</span><b>ALU 译码器</b><p>结合 Funct 生成 ALUControl</p></div></div>
            <div className="table-wrap"><table className="control-truth-table"><caption>主译码器真值表 · 当前指令行会随实验选择高亮</caption><thead><tr><th>指令</th><th>Op</th><th>RegWrite</th><th>RegDst</th><th>ALUSrc</th><th>Branch</th><th>MemWrite</th><th>MemtoReg</th><th>ALUOp</th></tr></thead><tbody>
              <tr className={instruction.kind === 'lw' ? 'current' : ''}><td>lw</td><td>100011</td><td>1</td><td>0</td><td>1</td><td>0</td><td>0</td><td>1</td><td>00</td></tr>
              <tr className={instruction.kind === 'sw' ? 'current' : ''}><td>sw</td><td>101011</td><td>0</td><td>×</td><td>1</td><td>0</td><td>1</td><td>×</td><td>00</td></tr>
              <tr className={instruction.kind === 'add' ? 'current' : ''}><td>R-type</td><td>000000</td><td>1</td><td>1</td><td>0</td><td>0</td><td>0</td><td>0</td><td>10</td></tr>
              <tr className={instruction.kind === 'beq' ? 'current' : ''}><td>beq</td><td>000100</td><td>0</td><td>×</td><td>0</td><td>1</td><td>0</td><td>×</td><td>01</td></tr>
            </tbody></table></div>
            <p>“×”是无关项（don't care），表示该控制位不会影响这条指令的正确性。例如 sw 不写寄存器，RegDst 选择哪一路都不会改变体系结构状态。</p>
            <div className="table-wrap"><table><caption>ALU 译码器真值表</caption><thead><tr><th>ALUOp</th><th>Funct</th><th>指令意图</th><th>ALUControl</th></tr></thead><tbody><tr><td>00</td><td>—</td><td>lw / sw：加法算地址</td><td>010</td></tr><tr><td>01</td><td>—</td><td>beq：减法比较</td><td>110</td></tr><tr><td>10</td><td>100000</td><td>add</td><td>010</td></tr><tr><td>10</td><td>100010</td><td>sub</td><td>110</td></tr><tr><td>10</td><td>100100</td><td>and</td><td>000</td></tr><tr><td>10</td><td>100101</td><td>or</td><td>001</td></tr><tr><td>10</td><td>101010</td><td>slt</td><td>111</td></tr></tbody></table></div>
            <div className="logic-derivation"><div><span>PCSRC LOGIC</span><Formula>{'PCSrc = Branch \\cdot Zero'}</Formula></div><section><h3>为什么不能把 Zero 直接接到 PCSrc？</h3><p>因为普通 <code>sub $t0,$t0,$t0</code> 也会让 Zero=1，但它不是分支指令。只有 Branch=1 且 Zero=1 才表示“正在执行 beq，并且两个操作数相等”。这就是总图中那个 AND 门不可替代的原因。</p></section></div>
          </section>

          <section className="learning-section-light" id="performance">
            <div className="section-number-light">04 / PERFORMANCE & CRITICAL PATH</div><h2>性能分析：CPI=1，不代表没有代价</h2><p>处理器性能不能只看主频。程序执行时间由指令条数、平均每条指令周期数，以及每个周期的长度共同决定。</p><Formula>{'T_{CPU}=IC\\times CPI\\times T_c=\\frac{IC\\times CPI}{f_{clk}}'}</Formula>
            <div className="performance-calculator"><div><span>CPU TIME CALCULATOR</span><h3>亲手改变三个因子</h3></div><label>指令数 IC<input type="number" min="1" value={ic} onChange={(event) => setIc(Math.max(1, Number(event.target.value)))} /></label><label>平均 CPI<input type="number" min="0.1" step="0.1" value={cpi} onChange={(event) => setCpi(Math.max(0.1, Number(event.target.value)))} /></label><label>周期 Tc / ns<input type="number" min="0.01" step="0.01" value={tc} onChange={(event) => setTc(Math.max(0.01, Number(event.target.value)))} /></label><output><span>执行时间</span><b>{cpuTimeMs.toFixed(3)} ms</b><small>{(1000 / tc).toFixed(1)} MHz · {ic.toLocaleString()} 条指令</small></output></div>
            <h3>4.1 为什么是 lw 决定单周期时钟？</h3><p>单周期每条指令 CPI=1，但所有指令必须共享一个足够长的周期。R 型只需要“取指—读 RF—ALU—写回”，lw 还要多访问一次数据存储器，因此通常成为最慢路径。</p><Formula>{'T_c=t_{pcq\\_PC}+t_{mem}+\\max(t_{RFread},t_{sext}+t_{mux})+t_{ALU}+t_{mem}+t_{mux}+t_{RFsetup}'}</Formula>
            <div className="critical-path"><div className="critical-path-head"><span>EXAMPLE / 延迟代入</span><b>单位：ps</b></div>{[['PC 输出',30],['取指存储器',250],['寄存器堆读取',150],['ALU',200],['数据存储器',250],['写回 MUX',20],['寄存器建立',20]].map(([name, delay], index) => <div key={String(name)}><span>{name}</span><i style={{ flexGrow: Number(delay) }} /><b>{delay}</b><small>{index === 3 ? 'ALU 必须等两路输入就绪' : ''}</small></div>)}<output><span>最小时钟周期</span><b>920 ps</b><small>约 1.087 GHz</small></output></div>
            <div className="concept-callout"><b>公式里为什么是 max，而不是相加？</b><p>取指后，“读寄存器堆”和“符号扩展 + SrcB MUX”是并行的两条准备路径。ALU 必须等较慢的一路就绪，但不需要等两路时间之和。并行路径取最大值，串联路径才相加。</p></div>
            <h3>4.2 单周期结构的两个硬伤</h3><ol className="numbered-explanations"><li><b>快指令陪慢指令等待。</b>add 不访问数据存储器，却仍然要和 lw 使用同样的长周期。</li><li><b>同一周期并行导致硬件冗余。</b>需要两个专用加法器和一个 ALU，还需要独立的指令/数据存储访问路径。</li></ol>
          </section>

          <section className="learning-section-light" id="reference">
            <div className="section-number-light">05 / SOURCE & KNOWLEDGE CHECK</div><h2>对照课件原图，再检查一次理解</h2><p>交互图保留了课件第 27 页的核心结构：完整数据通路、四个 MUX、两个专用加法器、两级控制与 PCSrc 与门。原图用于核对连接关系，动画用于理解数据为何这样流动。</p>
            <a className="source-figure" href="./course/microarchitecture-p27.png" target="_blank" rel="noreferrer"><img src="./course/microarchitecture-p27.png" alt="课程第 27 页：单周期 MIPS 完整控制数据通路，包含 PC、寄存器堆、ALU、数据存储器、多路选择器及控制单元" /><span>课程 Ch7 · 第 27 页 · 点击放大<ExternalLink size={16} /></span></a>
            <div className="knowledge-check"><h3>理解检查</h3><details><summary><span>01</span>为什么 lw 的写回需要 MemtoReg MUX，而 sw 不需要？<ChevronDown size={18} /></summary><p>lw 要把存储器读数写回寄存器，R 型则写回 ALUResult，因此必须在两路数据间选择。sw 不写寄存器，只把 RD2 写入存储器，MemtoReg 此时是无关项。</p></details><details><summary><span>02</span>beq 已经用 ALU 做减法，为什么还需要两个专用加法器？<ChevronDown size={18} /></summary><p>PC+4 与 PCBranch 都在同一周期并行准备，而 ALU 同时要做减法比较。两个专用加法器让三条运算路径不必互相等待，这是单周期“硬件换时间”的典型例子。</p></details><details><summary><span>03</span>RegDst 和 MemtoReg 都在控制写回，它们有什么区别？<ChevronDown size={18} /></summary><p>RegDst 选择“写到哪个寄存器编号”，MemtoReg 选择“写入什么数据”。前者在 rt/rd 字段间选择，后者在 ALUResult/ReadData 间选择。</p></details></div>
            <div className="sample-complete"><Check size={22} /><div><b>本样章的学习闭环</b><p>概念定义 → 状态单元 → 逐线推导 → 实时电路 → 控制真值表 → 性能计算 → 原图核对。后续章节应沿用同样的信息密度和讲解节奏。</p></div></div>
          </section>
        </article>
      </div>
    </main>
    <footer className="prototype-footer"><div><b>计算机组成原理 · 交互自学指南</b><span>微体系结构验收样章</span></div><a href="#overview">回到本章开头<ArrowLeft size={15} /></a></footer>
  </div>
}

function controlText(value: number) {
  return value === 1
}

import { useState, useEffect } from 'react'
import { Gate, Wire } from '../diagrams/Signals'
import {
  binary,
  effect,
  hex,
  reg,
  bitDetails,
  type Frame,
} from '../simulation/teachingC'

export function Encoding({ f }: { f: Frame }) {
  const word = binary(f.inst.word)
  const fields = f.opCode
    ? ['op', 'rs', 'rt', 'imm']
    : ['op', 'rs', 'rt', 'rd', 'shamt', 'funct']
  const begins = f.opCode ? [0, 6, 11, 16, 32] : [0, 6, 11, 16, 21, 26, 32]
  return (
    <div className="encoding">
      <h3>
        {f.opCode ? 'I' : 'R'} 型 · {hex(f.inst.word)}
      </h3>
      <div>
        {fields.map((name, i) => {
          const s = word.slice(begins[i], begins[i + 1]),
            n = parseInt(s, 2)
          return (
            <div key={name}>
              <b>{name}</b>
              <code>{s}</code>
              <span>
                {['rs', 'rt', 'rd'].includes(name)
                  ? reg(n)
                  : name === 'imm' && !['ori', 'lui'].includes(f.op)
                    ? f.imm
                    : n}
              </span>
            </div>
          )
        })}
      </div>
      <p>
        {f.isBranch
          ? '分支目标 = PC + 4 + 偏移 × 4 = ' + hex(f.pre.pc + 4 + f.imm * 4)
          : f.address !== null
            ? '基址寄存器值加有符号字节偏移，得到有效地址 ' + hex(f.alu)
            : f.opCode
              ? '立即数位于低 16 位。ori 使用零扩展，lui 将立即数放入高 16 位，addi 使用符号扩展。'
              : '低 6 位 funct 选择运算。未使用的寄存器字段编码为 0。'}
      </p>
    </div>
  )
}
export function Datapath({ f }: { f: Frame }) {
  const [phase, select] = useState(2)
  const [running, animate] = useState(false)
  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => {
      if (phase === 4) animate(false)
      else select(phase + 1)
    }, 850)
    return () => clearTimeout(t)
  }, [running, phase])
  const a = reg(f.rs) + ' = ' + f.a,
    b = f.opCode && !f.isBranch ? 'imm = ' + f.b : reg(f.rt) + ' = ' + f.b
  const nodes = [
    [18, 40, 'PC', hex(f.pre.pc), 0],
    [242, 40, '指令存储器', hex(f.inst.word), 0],
    [470, 40, '控制器', f.op.toUpperCase(), 1],
    [18, 186, '寄存器堆', a, 1],
    [242, 186, '执行单元', String(f.alu), 2],
    [
      470,
      186,
      f.isBranch ? '分支判断' : '数据存储器',
      f.isBranch
        ? f.taken
          ? '跳转'
          : '顺序'
        : f.address === null
          ? '未访问'
          : hex(f.address),
      3,
    ],
    [18, 334, '下一 PC', hex(f.post.pc), 4],
    [
      242,
      334,
      f.isBranch
        ? '比较结果'
        : f.op === 'sw'
          ? '写入内存'
          : !f.dest
            ? 'HI / LO'
            : '写回',
      f.isBranch
        ? 'Zero = ' + Number(!f.alu)
        : !f.dest && f.op !== 'sw'
          ? f.post.hi + ' / ' + f.post.lo
          : (f.dest ? reg(f.dest) + ' = ' : '') + f.value,
      4,
    ],
  ] as const
  const paths: [string, number, boolean][] = [
    ['M182 74H242', 0, true],
    ['M406 74H470', 1, true],
    ['M324 108V145H100V186', 1, true],
    ['M182 220H242', 2, true],
    ['M552 108V155H365V186', 2, true],
    ['M324 108V132H439V175H280V186', 2, !!f.opCode && !f.isBranch],
    ['M406 220H470', 3, f.address !== null || f.isBranch],
    ['M324 254V334', 4, f.address === null],
    ['M552 254V368H406', 4, f.address !== null],
    ['M18 368H7V74H18', 4, true],
    ['M100 254V290H445V242H470', 3, f.op === 'sw'],
    ['M552 254V302H100V334', 4, f.isBranch],
    ['M45 108V123H12V313H55V334', 4, !f.isBranch],
    ['M242 368H206V271H130V254', 4, !!f.dest],
  ]
  const notes = [
    '从 ' + hex(f.pre.pc) + ' 读取 32 位指令。',
    f.op === 'mfhi' || f.op === 'mflo'
      ? '读取 ' + f.op.slice(2).toUpperCase() + ' 的结果。'
      : '解码 ' +
        f.op +
        '，读取 ' +
        a +
        '，' +
        b +
        (f.op === 'sw' ? '，待写入值 ' + f.readB : '') +
        '。',
    f.isBranch
      ? '比较两寄存器，差值为 ' + f.alu
      : f.address !== null
        ? '计算字节地址 ' + f.a + ' + ' + f.b + ' = ' + hex(f.alu)
        : f.inst.asm + '，执行结果 ' + f.alu,
    f.isBranch
      ? '按 ' + f.op + ' 的比较条件选择下一地址。'
      : f.address !== null
        ? effect(f)
        : '本指令无需访问数据存储器。',
    effect(f) + '。下一 PC 为 ' + hex(f.post.pc),
  ]
  return (
    <div>
      <div className="sim-tools">
        {['取指', '译码', '执行', '访存 / 分支', '提交'].map((v, i) => (
          <button
            key={v}
            aria-pressed={i === phase}
            onClick={() => {
              animate(false)
              select(i)
            }}
          >
            {v}
          </button>
        ))}
        <button
          onClick={() => {
            if (!running) select(0)
            animate(!running)
          }}
        >
          {running ? '停止演示' : '演示本条'}
        </button>
      </div>
      <div className="sim-scroll">
        <svg viewBox="0 0 654 424" aria-label="当前指令数据通路">
          {paths.map(
            ([d, k, enabled], i) =>
              enabled && (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke={phase === k ? '#087655' : '#adbfba'}
                  strokeWidth={phase === k ? 3 : 1.6}
                  className={phase === k ? 'running-path' : ''}
                />
              ),
          )}
          {nodes.map(([x, y, title, value, k]) => (
            <g
              key={title}
              transform={'translate(' + x + ' ' + y + ')'}
              onClick={() => {
                animate(false)
                select(k)
              }}
              style={{ cursor: 'pointer' }}
            >
              <rect
                width="164"
                height="68"
                rx="9"
                stroke={k === phase ? '#087655' : '#b6cbc1'}
                fill={k === phase ? '#d6f7e4' : 'white'}
              />
              <text x="82" y="25" textAnchor="middle" fontWeight="600">
                {title}
              </text>
              <text x="82" y="49" textAnchor="middle" fontSize="14">
                {value}
              </text>
            </g>
          ))}
          <text x="325" y="282" textAnchor="middle" fontSize="14">
            {b}
          </text>
        </svg>
      </div>
      <p>{notes[phase]}</p>
      <code>
        RegWrite={Number(!!f.dest)} · MemWrite={Number(f.op === 'sw')} ·
        MemRead={Number(f.op === 'lw')} · PCSrc={Number(f.taken)}
      </code>
      <p>五步展示同一条指令的信号路径，切换步骤不会推进程序。</p>
    </div>
  )
}
export function BitView({ f }: { f: Frame }) {
  const [i, set] = useState(0)
  const v = bitDetails(f, i)
  const arithmetic = [
    'add',
    'addi',
    'sub',
    'beq',
    'bne',
    'lw',
    'sw',
    'slt',
    'sltu',
  ].includes(f.op)
  const logical = ['and', 'or', 'ori', 'nor', 'xor'].includes(f.op)
  const y = (f.alu >>> i) & 1
  return (
    <div>
      <div className="sim-tools">
        <b>第 {i} 位</b>
        <input
          aria-label="选择位"
          type="range"
          min={0}
          max={31}
          value={i}
          onChange={(e) => set(+e.target.value)}
        />
        <button onClick={() => set((i + 1) % 32)}>下一位</button>
      </div>
      <div className="bit-matrix">
        {[
          ['A', f.a],
          ['B', f.b],
          ['结果', f.alu],
        ].map(([n, num]) => (
          <div key={n}>
            <b>{n}</b>
            {[...binary(+num)].map((value, k) => (
              <button
                key={k}
                aria-label={n + ' 第 ' + (31 - k) + ' 位'}
                aria-pressed={k === 31 - i}
                onClick={() => set(31 - k)}
              >
                {value}
              </button>
            ))}
          </div>
        ))}
      </div>
      {arithmetic ? (
        <>
          <p>
            {v.sub
              ? '减法按 A + ¬B + 1 执行，最低位初始进位为 1。'
              : '从最低位开始，把上一级的进位送入本位。'}
            {['slt', 'sltu'].includes(f.op)
              ? '下图展开比较器内部减法，最终 ALU 输出为比较得到的 0 或 1。'
              : ''}
          </p>
          <div className="sim-scroll">
            <svg viewBox="0 0 690 320" aria-label="当前位全加器">
              <Wire d="M90 47H158" value={v.a} />
              <Wire d="M90 79H158" value={v.b} />
              <Wire d="M115 47V215H158" value={v.a} />
              <Wire d="M134 79V247H158" value={v.b} />
              <Wire d="M258 63H350" value={v.xor} />
              <Wire d="M307 63V170H350" value={v.xor} />
              <Wire d="M90 142H284V95H350" value={v.cin} />
              <Wire d="M284 142V202H350" value={v.cin} />
              <Wire d="M450 79H600" value={v.sum} />
              <Wire d="M450 186H484V215H501" value={v.propagate} />
              <Wire d="M258 231H295V265H484V247H501" value={v.generate} />
              <Wire d="M601 231H625" value={v.carry} />
              {[
                [115, 47],
                [134, 79],
                [307, 63],
                [284, 142],
              ].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="4" fill="#264b40" />
              ))}
              <Gate type="XOR" x={158} y={63} value={v.xor} />
              <Gate type="AND" x={158} y={231} value={v.generate} />
              <Gate type="XOR" x={350} y={79} value={v.sum} />
              <Gate type="AND" x={350} y={186} value={v.propagate} />
              <Gate type="OR" x={501} y={231} value={v.carry} />
              <text x="25" y="51">
                A = {v.a}
              </text>
              <text x="25" y="84">
                {v.sub ? '¬B' : 'B'} = {v.b}
              </text>
              <text x="14" y="147">
                Cin = {v.cin}
              </text>
              <text x="607" y="85">
                S = {v.sum}
              </text>
              <text x="628" y="236">
                C = {v.carry}
              </text>
            </svg>
          </div>
          <p>
            本位 {v.a} + {v.b} + {v.cin} = {v.sum + 2 * v.carry}，写入 {v.sum}
            ，向高位进 {v.carry}。
            {f.address !== null
              ? '这里展开的是地址加法，访存数据另见数据通路。'
              : ''}
          </p>
        </>
      ) : logical ? (
        <svg viewBox="0 0 450 130">
          <Wire d="M75 49H166" value={v.a} />
          <Wire d="M75 81H166" value={v.b} />
          <Gate
            x={166}
            y={65}
            type={
              f.op === 'ori' || f.op === 'or'
                ? 'OR'
                : f.op === 'xor'
                  ? 'XOR'
                  : f.op === 'nor'
                    ? 'NOR'
                    : 'AND'
            }
            value={y}
          />
          <Wire d="M266 65H360" value={y} />
          <text x="25" y="55">
            A={v.a}
          </text>
          <text x="25" y="86">
            B={v.b}
          </text>
          <text x="367" y="71">
            Y={y}
          </text>
        </svg>
      ) : (
        <p>
          {f.op === 'sllv' || f.op === 'srav'
            ? '移位器将 B ' +
              (f.op === 'sllv' ? '左移' : '算术右移') +
              f.a +
              ' 位。'
            : f.op === 'lui'
              ? '立即数进入寄存器高 16 位。'
              : '乘除与 HI/LO 传送仅展示部件输入和结果位。'}
          第 {i} 位为 {y}。
        </p>
      )}
    </div>
  )
}

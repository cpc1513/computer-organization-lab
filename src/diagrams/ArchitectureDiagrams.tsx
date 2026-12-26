import { Explore } from './Signals'
import { useState } from 'react'
import { Block, DiagramCanvas, Flow, StaticTable } from './shared'
import { encodeMips, registerName } from '../simulation/mips'

const registerDescriptions: Record<number, string> = {
  0: '恒为 0，写入无效',
  2: '函数返回值',
  4: '函数参数',
  8: '临时寄存器，调用者保存',
  16: '保存寄存器，被调用者保存',
  28: '全局指针',
  29: '栈指针',
  31: '返回地址',
}
function describeRegister(i: number) {
  return (
    registerDescriptions[i] ??
    (i === 1
      ? '汇编器保留'
      : i === 3
        ? '函数返回值'
        : i < 8
          ? '函数参数'
          : i < 16 || i === 24 || i === 25
            ? '临时寄存器，调用者保存'
            : i < 24
              ? '保存寄存器，被调用者保存'
              : i === 30
                ? '帧指针'
                : '操作系统内核保留')
  )
}
export function MipsRegistersDiagram() {
  const [selected, setSelected] = useState(29)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          选择寄存器
          <select
            value={selected}
            onChange={(event) => setSelected(Number(event.target.value))}
          >
            {Array.from({ length: 32 }, (_, i) => i).map((value) => (
              <option key={value} value={value}>
                {registerName(value)} / r{value}
              </option>
            ))}
          </select>
        </label>
        <span>{describeRegister(selected)}</span>
      </div>
      <DiagramCanvas viewBox="0 0 900 410" label="MIPS 寄存器约定">
        {Array.from({ length: 32 }, (_, index) => (
          <g
            key={index}
            className="clickable-cell"
            onClick={() => setSelected(index)}
          >
            <rect
              x={80 + (index % 8) * 95}
              y={55 + Math.floor(index / 8) * 75}
              width="82"
              height="58"
              className={
                selected === index ? 'memory-cell active' : 'memory-cell'
              }
            />
            <text
              x={121 + (index % 8) * 95}
              y={90 + Math.floor(index / 8) * 75}
              textAnchor="middle"
              className="diagram-value"
            >
              {registerName(index)}
            </text>
            <text
              x={121 + (index % 8) * 95}
              y={108 + Math.floor(index / 8) * 75}
              textAnchor="middle"
              className="diagram-small-label"
            >
              r{index}
            </text>
          </g>
        ))}
        <text x="450" y="385" textAnchor="middle" className="diagram-value">
          {registerName(selected)} · {describeRegister(selected)}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function InstructionEncodingDiagram() {
  const [kind, setKind] = useState<'R' | 'I' | 'J'>('R')
  const [rs, setRs] = useState(9),
    [rt, setRt] = useState(10),
    [rd, setRd] = useState(8),
    [immediate, setImmediate] = useState(4)
  const encoded =
    kind === 'R'
      ? encodeMips({ kind: 'add', rs, rt, rd })
      : kind === 'I'
        ? encodeMips({ kind: 'lw', rs, rt, immediate })
        : ((2 << 26) | (immediate & 0x3ffffff)) >>> 0
  const fields =
    kind === 'R'
      ? [
          ['op', 6, 0],
          ['rs', 5, rs],
          ['rt', 5, rt],
          ['rd', 5, rd],
          ['shamt', 5, 0],
          ['funct', 6, 32],
        ]
      : kind === 'I'
        ? [
            ['op', 6, 35],
            ['rs', 5, rs],
            ['rt', 5, rt],
            ['immediate', 16, immediate],
          ]
        : [
            ['op', 6, 2],
            ['target', 26, immediate],
          ]
  return (
    <div>
      <div className="diagram-controls">
        {(['R', 'I', 'J'] as const).map((type) => (
          <button
            key={type}
            className={kind === type ? 'active' : ''}
            onClick={() => setKind(type)}
          >
            {type} 型
          </button>
        ))}
        {kind !== 'J' && (
          <>
            <label>
              rs
              <input
                type="number"
                min="0"
                max="31"
                value={rs}
                onChange={(event) =>
                  setRs(
                    Math.min(31, Math.max(0, Math.trunc(+event.target.value))),
                  )
                }
              />
            </label>
            <label>
              rt
              <input
                type="number"
                min="0"
                max="31"
                value={rt}
                onChange={(event) =>
                  setRt(
                    Math.min(31, Math.max(0, Math.trunc(+event.target.value))),
                  )
                }
              />
            </label>
          </>
        )}
        {kind === 'R' ? (
          <label>
            rd
            <input
              type="number"
              min="0"
              max="31"
              value={rd}
              onChange={(event) =>
                setRd(
                  Math.min(31, Math.max(0, Math.trunc(+event.target.value))),
                )
              }
            />
          </label>
        ) : (
          <label>
            {kind === 'I' ? 'offset' : 'target'}
            <input
              type="number"
              value={immediate}
              onChange={(event) => setImmediate(Number(event.target.value))}
            />
          </label>
        )}
      </div>
      <DiagramCanvas viewBox="0 0 900 330" label="MIPS 指令字段编码">
        <text x="450" y="42" textAnchor="middle" className="diagram-heading">
          0x{encoded.toString(16).toUpperCase().padStart(8, '0')}
        </text>
        {fields.map(([name, bits, value], index) => {
          const before = fields
            .slice(0, index)
            .reduce((sum, field) => sum + Number(field[1]), 0)
          const width = (Number(bits) / 32) * 720
          const x = 90 + (Number(before) / 32) * 720
          return (
            <g key={String(name)}>
              <rect
                x={x}
                y="90"
                width={width}
                height="90"
                className="instruction-field"
              />
              <text
                x={x + width / 2}
                y="125"
                textAnchor="middle"
                className="diagram-small-label"
              >
                {name}
              </text>
              <text
                x={x + width / 2}
                y="153"
                textAnchor="middle"
                className="diagram-value"
              >
                {(Number(value) & (2 ** Number(bits) - 1))
                  .toString(2)
                  .padStart(Number(bits), '0')}
              </text>
              <text
                x={x + width / 2}
                y="203"
                textAnchor="middle"
                className="diagram-small-label"
              >
                {bits} bit
              </text>
            </g>
          )
        })}
        <text x="450" y="260" textAnchor="middle" className="diagram-value">
          {encoded
            .toString(2)
            .padStart(32, '0')
            .replace(/(.{4})(?=.)/g, '$1 ')}
        </text>
        <text
          x="450"
          y="302"
          textAnchor="middle"
          className="diagram-small-label"
        >
          固定 32 位字段简化解码；同一比特位置在不同格式中可以有不同含义。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function EndianDiagram() {
  const [little, setLittle] = useState(true)
  const bytes = little ? ['78', '56', '34', '12'] : ['12', '34', '56', '78']
  return (
    <div>
      <div className="diagram-controls">
        <button
          className={little ? 'active' : ''}
          onClick={() => setLittle(true)}
        >
          小端 Little-endian
        </button>
        <button
          className={!little ? 'active' : ''}
          onClick={() => setLittle(false)}
        >
          大端 Big-endian
        </button>
      </div>
      <DiagramCanvas viewBox="0 0 900 350" label="大小端字节序">
        <text x="450" y="45" textAnchor="middle" className="diagram-heading">
          字值 0x12345678 存到地址 0x1000
        </text>
        {bytes.map((byte, index) => (
          <g key={index}>
            <Block
              x={150 + index * 155}
              y={105}
              width={125}
              height={90}
              title={byte}
              subtitle={`0x${(0x1000 + index).toString(16).toUpperCase()}`}
              active={index === 0}
            />
          </g>
        ))}
        <Flow d="M180 240H760" />
        <text x="180" y="270" className="diagram-small-label">
          低地址
        </text>
        <text x="710" y="270" className="diagram-small-label">
          高地址
        </text>
        <text x="450" y="320" textAnchor="middle" className="diagram-value">
          {little
            ? '最低有效字节 0x78 放在最低地址'
            : '最高有效字节 0x12 放在最低地址'}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function CompilePipelineDiagram() {
  const steps = [
    ['C 源码', 'main.c'],
    ['汇编代码', 'main.s'],
    ['目标文件', 'main.o'],
    ['可执行文件', 'a.out'],
  ]
  return (
    <Explore
      steps={[
        ['源码', '预处理头文件和宏，编译器读取 C 程序。'],
        ['编译', '把表达式翻译成目标指令集的汇编代码。'],
        ['汇编', '生成机器码，留下符号表与重定位信息。'],
        ['链接', '解析外部符号，合并目标文件并重定位。'],
      ]}
    >
      {(active) => (
        <DiagramCanvas viewBox="0 0 900 330" label="编译汇编链接流程">
          {steps.map(([title, file], index) => (
            <g key={title}>
              <Block
                x={35 + index * 220}
                y={105}
                width={160}
                height={90}
                title={title}
                subtitle={file}
                active={index === active}
              />
              {index < 3 && (
                <>
                  <Flow d={`M${195 + 220 * index} 150H${255 + 220 * index}`} />
                  <text
                    x={225 + index * 220}
                    y="130"
                    textAnchor="middle"
                    className="diagram-small-label"
                  >
                    {index === 0 ? '编译' : index === 1 ? '汇编' : '链接'}
                  </text>
                </>
              )}
            </g>
          ))}
          <text x="450" y="250" textAnchor="middle" className="diagram-value">
            高级语言 → 汇编 → 机器码与重定位信息 → 可执行映像
          </text>
          <text
            x="450"
            y="287"
            textAnchor="middle"
            className="diagram-small-label"
          >
            加载器再把代码与数据放入内存，PC 指向入口指令。
          </text>
        </DiagramCanvas>
      )}
    </Explore>
  )
}

export function BranchAddressDiagram() {
  const [offset, setOffset] = useState(2)
  const pc = 0x400000,
    pcPlus4 = pc + 4,
    target = pcPlus4 + (offset << 2)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          16 位字偏移
          <input
            type="number"
            min="-8"
            max="8"
            value={offset}
            onChange={(event) => setOffset(Number(event.target.value))}
          />
        </label>
        <span>可为负数，符号扩展后左移两位</span>
      </div>
      <DiagramCanvas viewBox="0 0 900 350" label="PC 相对分支地址">
        <Block
          x={90}
          y={90}
          width={170}
          height={75}
          title="PC"
          subtitle="0x00400000"
        />
        <Block
          x={340}
          y={90}
          width={190}
          height={75}
          title="PC + 4"
          subtitle="0x00400004"
          active
        />
        <Block
          x={630}
          y={90}
          width={180}
          height={75}
          title="PCBranch"
          subtitle={`0x${target.toString(16).toUpperCase()}`}
          active
        />
        <Flow d="M260 128H340" />
        <Flow d="M530 128H630" />
        <Block
          x={340}
          y={230}
          width={190}
          height={65}
          title={`offset << 2 = ${offset << 2}`}
          subtitle={`${offset} × 4 字节`}
        />
        <Flow d="M530 260H680V165" />
        <text x="450" y="335" textAnchor="middle" className="diagram-value">
          目标 = PC+4 + sign_extend(offset) × 4 = 0x
          {target.toString(16).toUpperCase()}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function StackFramesDiagram() {
  const [depth, setDepth] = useState(1)
  return (
    <div>
      <div className="diagram-controls">
        <button
          disabled={depth === 0}
          onClick={() => setDepth(Math.max(0, depth - 1))}
        >
          函数返回
        </button>
        <button
          disabled={depth === 3}
          onClick={() => setDepth(Math.min(3, depth + 1))}
        >
          嵌套调用
        </button>
        <span>调用深度 {depth}</span>
      </div>
      <DiagramCanvas viewBox="0 0 900 420" label="函数调用栈帧">
        <text x="120" y="45" className="diagram-small-label">
          高地址
        </text>
        <Flow d="M145 55V350" control />
        <text x="120" y="380" className="diagram-small-label">
          低地址
        </text>
        {Array.from({ length: depth }, (_, index) => (
          <g key={index}>
            <rect
              x="280"
              y={70 + index * 85}
              width="350"
              height="72"
              className="stack-frame"
            />
            <text x="310" y={100 + index * 85} className="diagram-heading">
              {index === 0 ? 'main' : `function ${index}`}
            </text>
            <text x="310" y={125 + index * 85} className="diagram-small-label">
              保存 $ra · $s0 · 局部变量
            </text>
            <text
              x="600"
              y={110 + index * 85}
              textAnchor="end"
              className="diagram-value"
            >
              {index === depth - 1 ? '$sp' : ''}
            </text>
          </g>
        ))}
        <text
          x="450"
          y="405"
          textAnchor="middle"
          className="diagram-small-label"
        >
          调用时栈向低地址增长；返回前恢复寄存器与 $sp，$ra 决定返回位置。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function AddressingModesDiagram() {
  return (
    <Explore
      steps={[
        ['立即数', 'addi 将常数 4 符号扩展后送入 ALU。'],
        ['寄存器', '两个读口分别取出 $t1 和 $t2。'],
        ['基址', '若 $sp = 0x1000，访存地址为 0x1004。'],
        ['PC 相对', '偏移为 2 时，目标为 PC + 4 + 8。'],
        ['伪直接', '把 PC+4 的高四位与 26 位目标、两个 0 拼接。'],
      ]}
    >
      {(active) => (
        <div>
          <DiagramCanvas viewBox="0 0 900 390" label="MIPS 五种寻址方式">
            {[
              ['立即数', 'addi $t0,$t1,4', '常量就在指令里'],
              ['寄存器', 'add $t0,$t1,$t2', '操作数在寄存器'],
              ['基址+偏移', 'lw $t0,4($sp)', 'EA = R[rs] + imm'],
              ['PC 相对', 'beq $t0,$t1,label', 'PC+4 + offset×4'],
              ['伪直接', 'j target', '拼接 PC+4 高 4 位与 target×4'],
            ].map(([title, code, meaning], index) => (
              <g key={title}>
                <Block
                  x={70}
                  y={35 + index * 68}
                  width={180}
                  height={52}
                  title={title}
                  active={index === active}
                />
                <text x="290" y={65 + index * 68} className="diagram-value">
                  {code}
                </text>
                <text
                  x="590"
                  y={65 + index * 68}
                  className="diagram-small-label"
                >
                  {meaning}
                </text>
              </g>
            ))}
          </DiagramCanvas>
          <StaticTable
            highlight={active}
            headers={['方式', '操作数在哪里', '硬件关键路径']}
            rows={[
              ['立即数', 'Instr[15:0]', '符号/零扩展'],
              ['寄存器', 'Register File', 'RD1 / RD2'],
              ['基址+偏移', 'Data Memory', 'ALU 算地址'],
              ['PC 相对', '下一条指令附近', '专用分支加法器'],
              ['伪直接', '目标区域', '拼接与移位'],
            ]}
          />
        </div>
      )}
    </Explore>
  )
}

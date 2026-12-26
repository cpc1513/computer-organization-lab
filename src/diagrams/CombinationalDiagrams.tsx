import { ops } from '../simulation/gates'
import { useState } from 'react'
import { DiagramCanvas, StaticTable, Block, Flow } from './shared'
import { Circuit, Run } from './Signals'

export function LogicGatesDiagram() {
  const [op, set] = useState<keyof typeof ops>('AND')
  const symbols = {
    AND: '与 · A·B',
    OR: '或 · A+B',
    XOR: '异或 · A⊕B',
    NOT: '非 · ¬A',
    NAND: '与非 · ¬(A·B)',
    NOR: '或非 · ¬(A+B)',
    XNOR: '同或 · ¬(A⊕B)',
  }
  return (
    <div>
      <div className="diagram-controls">
        {(Object.keys(ops) as (keyof typeof ops)[]).map((k) => (
          <button key={k} aria-pressed={k === op} onClick={() => set(k)}>
            {k} {symbols[k].split(' ')[0]}
          </button>
        ))}
      </div>
      <Circuit
        key={op}
        pins={op === 'NOT' ? ['A@108'] : ['A@55', 'B@163']}
        height={220}
        gates={
          op === 'NOT'
            ? [['Y', 365, 109, op, 'A']]
            : [['Y', 365, 109, op, 'A', 'B']]
        }
        outputs={['Y']}
        formula={symbols[op]}
      />
      <StaticTable
        headers={['A', 'B', ...Object.keys(ops)]}
        rows={[0, 1, 2, 3].map((n) => [
          n >> 1,
          n % 2,
          ...Object.values(ops).map((fn) => fn(n >> 1, n % 2)),
        ])}
      />
    </div>
  )
}
export function BooleanAlgebraDiagram() {
  const [dual, set] = useState(false)
  return (
    <div>
      <div className="diagram-controls">
        <button onClick={() => set(!dual)}>切换德摩根定律</button>
      </div>
      <Circuit
        pins={['A@45', 'B@110', 'A@210', 'B@300']}
        height={365}
        gates={[
          ['Y1', 480, 78, dual ? 'NOR' : 'NAND', 'i0', 'i1'],
          ['P', 210, 210, 'NOT', 'i2'],
          ['Q', 210, 300, 'NOT', 'i3'],
          ['Y2', 480, 255, dual ? 'AND' : 'OR', 'P', 'Q'],
        ]}
        outputs={['Y1', 'Y2']}
        formula={dual ? '¬(A+B) = ¬A · ¬B' : '¬(A·B) = ¬A + ¬B'}
      />
    </div>
  )
}
export function TruthCircuitDiagram() {
  return (
    <Circuit
      pins={['A@60', 'B@165', 'C@270']}
      gates={[
        ['¬A', 160, 60, 'NOT', 'A'],
        ['P', 335, 76, 'AND', '¬A', 'B'],
        ['Q', 335, 254, 'AND', 'B', 'C'],
        ['Y', 530, 165, 'OR', 'P', 'Q'],
      ]}
      outputs={['Y']}
      formula="Y = ¬A·B + B·C"
    />
  )
}
export function MuxDiagram() {
  const [wide, set] = useState(
    () => new URLSearchParams(window.location.search).get('case') === 'wide',
  )
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={!wide} onClick={() => set(false)}>
          2 选 1 · 门级实现
        </button>
        <button aria-pressed={wide} onClick={() => set(true)}>
          8 选 1 · 课件实验
        </button>
      </div>
      {wide ? <MuxChallenge /> : <TwoMux />}
    </div>
  )
}
function MuxChallenge() {
  const [bits, set] = useState(0)
  const [input, select] = useState(0)
  const [checked, verify] = useState(false)
  const target = 0b00111001
  const diff = bits ^ target
  const at = (v: number, i: number) => (v >> i) & 1
  return (
    <div>
      <p className="lab-hint">
        原版 PDF 第 107 页。用选择线 ABC 实现 Y = AB′ + B′C′ + A′BC。先切换
        ABC，再给对应数据端接 0 或 1，最后验证全部八种组合。
      </p>
      <div className="diagram-controls">
        {['A', 'B', 'C'].map((name, i) => (
          <button
            key={name}
            aria-pressed={!!at(input, 2 - i)}
            onClick={() => select(input ^ (4 >> i))}
          >
            {name} = {at(input, 2 - i)}
          </button>
        ))}
        <Run step={() => select((input + 1) % 8)} />
      </div>
      <div className="diagram-controls">
        {Array.from({ length: 8 }, (_, i) => (
          <button
            key={i}
            aria-pressed={!!at(bits, i)}
            onClick={() => {
              set(bits ^ (1 << i))
              select(i)
              verify(false)
            }}
          >
            D{i} = {at(bits, i)}
          </button>
        ))}
      </div>
      <DiagramCanvas label="8 选 1 数据路径" viewBox="0 0 810 408">
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} className="clickable-cell" onClick={() => select(i)}>
            <Block
              x={40}
              y={12 + 49 * i}
              width={140}
              height={37}
              title={'D' + i + ' = ' + at(bits, i)}
              active={i === input}
            />
            <Flow d={'M180 ' + (30 + i * 49) + 'H320'} active={i === input} />
          </g>
        ))}
        <path
          d="M320 8L500 88V320L320 396Z"
          fill="#ecf6ef"
          stroke="#087655"
          strokeWidth="2"
        />
        <Flow d={'M320 ' + (30 + input * 49) + 'L500 204H620'} />
        <text x="396" y="130" textAnchor="middle" className="diagram-label">
          MUX 8∶1
        </text>
        <text x="396" y="302" textAnchor="middle" className="diagram-value">
          ABC={input.toString(2).padStart(3, '0')}
        </text>
        <Block
          x={620}
          y={169}
          width={148}
          height={70}
          title={'Y = ' + at(bits, input)}
          subtitle={'目标 ' + at(target, input)}
          active={!!at(bits, input)}
        />
      </DiagramCanvas>
      <div className="diagram-controls">
        <button className="active" onClick={() => verify(true)}>
          验证全部组合
        </button>
        <button
          onClick={() => {
            set(0)
            verify(false)
          }}
        >
          清空接线
        </button>
      </div>
      {checked && (
        <div className="readout" role="status">
          {diff
            ? '检查这些数据端 ' +
              Array.from({ length: 8 }, (_, i) => (at(diff, i) ? 'D' + i : ''))
                .filter(Boolean)
                .join('、')
            : '全部正确！AB′ 覆盖 4、5，B′C′ 覆盖 0、4，A′BC 覆盖 3。'}
        </div>
      )}
    </div>
  )
}
function TwoMux() {
  return (
    <Circuit
      height={350}
      pins={['D0@48', 'S@144', 'D1@280']}
      gates={[
        ['¬S', 180, 144, 'NOT', 'S'],
        ['P', 345, 100, 'AND', 'D0', '¬S'],
        ['Q', 345, 264, 'AND', 'S', 'D1'],
        ['Y', 535, 178, 'OR', 'P', 'Q'],
      ]}
      outputs={['Y']}
      formula="Y = D0·¬S + D1·S"
    />
  )
}
export function DecoderDiagram() {
  return (
    <Circuit
      pins={[
        'A@42',
        'B@120',
        'A@218',
        'B@298',
        'A@396',
        'B@476',
        'A@562',
        'B@634',
      ]}
      height={680}
      gates={[
        ['¬A₁', 196, 42, 'NOT', 'i0'],
        ['¬B₁', 196, 126, 'NOT', 'i1'],
        ['Y0', 448, 82, 'AND', '¬A₁', '¬B₁'],
        ['¬A₂', 196, 218, 'NOT', 'i2'],
        ['Y1', 448, 258, 'AND', '¬A₂', 'i3'],
        ['¬B₂', 196, 476, 'NOT', 'i5'],
        ['Y2', 448, 436, 'AND', 'i4', '¬B₂'],
        ['Y3', 448, 598, 'AND', 'i6', 'i7'],
      ]}
      outputs={['Y0', 'Y1', 'Y2', 'Y3']}
      formula="AB 选通一路 · 同名输入同步变化"
    />
  )
}
export function FullAdderDiagram() {
  return (
    <Circuit
      pins={['A@48', 'B@122', 'Cin@202', 'A@345', 'B@425']}
      height={480}
      gates={[
        ['P', 178, 85, 'XOR', 'i0', 'i1'],
        ['SUM', 396, 101, 'XOR', 'P', 'Cin'],
        ['G', 178, 385, 'AND', 'i3', 'i4'],
        ['H', 396, 271, 'AND', 'P', 'Cin'],
        ['Cout', 568, 340, 'OR', 'H', 'G'],
      ]}
      outputs={['SUM', 'Cout']}
      formula="SUM = P ⊕ Cin，Cout = AB + P·Cin"
    />
  )
}

const gray = ['00', '01', '11', '10']
export function KmapDiagram() {
  const [selected, setSelected] = useState(9)
  const [mode, choose] = useState(0)
  const expressions = ['A + C', 'A·C', 'A ⊕ C', '¬B·¬D']
  const areas = [
    [
      [0, 2, 4, 2],
      [2, 0, 2, 4],
    ],
    [[2, 2, 2, 2]],
    [
      [0, 2, 2, 2],
      [2, 0, 2, 2],
    ],
    [
      [0, 0, 1, 1],
      [3, 0, 1, 1],
      [0, 3, 1, 1],
      [3, 3, 1, 1],
    ],
  ]
  const [groups, setGroups] = useState(true)
  const cells = gray.flatMap((ab, row) =>
    gray.map((cd, col) => {
      const a = Number(ab[0]),
        b = Number(ab[1]),
        c = Number(cd[0]),
        d = Number(cd[1])
      const index = (a << 3) | (b << 2) | (c << 1) | d
      return {
        a,
        b,
        c,
        d,
        index,
        row,
        col,
        value: [a | c, a & c, a ^ c, (1 - b) & (1 - d)][mode],
      }
    }),
  )
  const selectedCell = cells.find((cell) => cell.index === selected)!
  return (
    <div>
      <div className="diagram-controls">
        {expressions.map((expr, i) => (
          <button
            key={expr}
            aria-pressed={i === mode}
            onClick={() => choose(i)}
          >
            {expr}
          </button>
        ))}
        <button
          className={groups ? 'active' : ''}
          onClick={() => setGroups(!groups)}
        >
          {groups ? '隐藏圈组' : '显示圈组'}
        </button>
        <span>点击格子查看最小项</span>
      </div>
      <DiagramCanvas
        viewBox="0 0 900 560"
        label={'四变量卡诺图 ' + expressions[mode]}
      >
        <text x="450" y="32" textAnchor="middle" className="diagram-heading">
          F(A,B,C,D) = {expressions[mode]}
        </text>
        <text x="165" y="75" className="diagram-small-label">
          AB \ CD
        </text>
        {gray.map((label, index) => (
          <text
            key={label}
            x={261 + index * 125}
            y="78"
            textAnchor="middle"
            className="diagram-value"
          >
            {label}
          </text>
        ))}
        {gray.map((label, index) => (
          <text
            key={label}
            x="172"
            y={140 + index * 90}
            textAnchor="middle"
            className="diagram-value"
          >
            {label}
          </text>
        ))}
        {cells.map((cell) => (
          <g
            key={cell.index}
            className="kmap-cell"
            onClick={() => setSelected(cell.index)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ')
                setSelected(cell.index)
            }}
            role="button"
            tabIndex={0}
            aria-label={`最小项 m${cell.index}，输出${cell.value}`}
          >
            <rect
              x={205 + cell.col * 125}
              y={95 + cell.row * 90}
              width="112"
              height="78"
              className={
                selected === cell.index ? 'selected' : cell.value ? 'one' : ''
              }
            />
            <text
              x={222 + cell.col * 125}
              y={118 + cell.row * 90}
              className="diagram-small-label"
            >
              m{cell.index}
            </text>
            <text
              x={261 + cell.col * 125}
              y={153 + cell.row * 90}
              textAnchor="middle"
              className="diagram-bit-value"
            >
              {cell.value}
            </text>
          </g>
        ))}
        {groups &&
          areas[mode].map(([x, y, w, h], i) => (
            <rect
              key={mode + '-' + i}
              x={205 + x * 125}
              y={95 + y * 90}
              width={w * 125 - 13}
              height={h * 90 - 12}
              rx="20"
              pathLength={1}
              className={
                'kmap-group ' + (i === 0 || mode === 3 ? 'group-a' : 'group-c')
              }
            />
          ))}
        <text x="450" y="490" textAnchor="middle" className="diagram-heading">
          m{selected}: A={selectedCell.a}, B={selectedCell.b}, C=
          {selectedCell.c}, D={selectedCell.d} → F={selectedCell.value}
        </text>
        <text
          x="450"
          y="528"
          textAnchor="middle"
          className="diagram-small-label"
        >
          {
            [
              '两个 8 格圈分别保留 A 和 C，重叠的格子可以重复使用。',
              '右下四格中 A、C 恒为 1，消去 B、D。',
              '两个 4 格圈分别得到 A·¬C 和 ¬A·C。',
              '上下、左右边界相邻，四角合为一个圈，留下 ¬B·¬D。',
            ][mode]
          }
        </text>
      </DiagramCanvas>
    </div>
  )
}

const segmentMap: Record<number, number[]> = {
  0: [1, 1, 1, 1, 1, 1, 0],
  1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1],
  3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1],
  5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1],
  7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1],
  9: [1, 1, 1, 1, 0, 1, 1],
}
export function SevenSegmentDiagram() {
  const [value, setValue] = useState(5)
  const segments = segmentMap[value]
  const paths = [
    'M420 70H550',
    'M565 85V175',
    'M565 205V295',
    'M420 310H550',
    'M405 205V295',
    'M405 85V175',
    'M420 190H550',
  ]
  return (
    <div>
      <div className="diagram-controls">
        <label>
          BCD 输入
          <input
            type="number"
            min="0"
            max="9"
            value={value}
            onChange={(event) =>
              setValue(
                Math.max(
                  0,
                  Math.min(9, Math.trunc(Number(event.target.value))),
                ),
              )
            }
          />
        </label>
        <Run step={() => setValue((value + 1) % 10)} />
        <code>{value.toString(2).padStart(4, '0')}</code>
      </div>
      <DiagramCanvas viewBox="0 0 900 390" label="七段显示译码">
        <text x="130" y="55" className="diagram-heading">
          BCD · {value.toString(2).padStart(4, '0')}
        </text>
        {segments.map((v, i) => (
          <g key={i}>
            <text x="130" y={100 + i * 36} className="diagram-value">
              {'abcdefg'[i]} = {v}
            </text>
            <path
              d={'M195 ' + (94 + i * 36) + 'h85'}
              stroke={v ? '#087655' : '#dae6df'}
              strokeWidth="8"
            />
          </g>
        ))}
        {paths.map((path, index) => (
          <path
            key={path}
            d={path}
            className={
              segments[index] ? 'seven-segment active' : 'seven-segment'
            }
          />
        ))}
        {['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((name, index) => (
          <text
            key={name}
            x={[480, 600, 600, 480, 355, 355, 598][index]}
            y={[45, 135, 255, 338, 255, 135, 195][index]}
            className="diagram-value"
          >
            {name}
          </text>
        ))}
        <text x="450" y="365" textAnchor="middle" className="diagram-heading">
          输入 {value} → abcdefg = {segments.join('')}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function DelayGlitchDiagram() {
  const [fixed, fix] = useState(false)
  const [t, time] = useState(4)
  const [delay, set] = useState(5)
  const traces = [
    ['A', 2, 0],
    ['¬A·B', 3, 1],
    ['A·C', delay, 0],
    ['Y', 3, 1],
  ] as const
  const x = (i: number) => 120 + i * 80
  const pulse = !fixed && delay > 3
  return (
    <div>
      <div className="diagram-controls">
        <button aria-pressed={fixed} onClick={() => fix(!fixed)}>
          {fixed ? '移除冗余项 BC' : '加入冗余项 BC'}
        </button>
        <label>
          第二路到达 {delay} ns
          <input
            type="range"
            min="3"
            max="7"
            value={delay}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          t = {t} ns
          <input
            type="range"
            min="0"
            max="8"
            value={t}
            onChange={(e) => time(+e.target.value)}
          />
        </label>
        <Run step={() => time((t + 1) % 9)} delay={620} />
      </div>
      <DiagramCanvas viewBox="0 0 840 360" label="静态 1 冒险">
        {traces.map(([name, edge, start], i) => {
          const y = 75 + i * 78
          const value =
            i === 3
              ? Number(!pulse || t < 3 || t >= delay)
              : t >= edge
                ? 1 - start
                : start
          return (
            <g key={name}>
              <text x="12" y={y - 10} className="diagram-value">
                {name} = {value}
              </text>
              <path
                d={
                  i === 3
                    ? pulse
                      ? 'M120 ' +
                        (y - 36) +
                        'H360V' +
                        y +
                        'H' +
                        x(delay) +
                        'V' +
                        (y - 36) +
                        'H760'
                      : 'M120 ' + (y - 36) + 'H760'
                    : 'M120 ' +
                      (y - 36 * start) +
                      'H' +
                      x(edge) +
                      'V' +
                      (y - 36 * (1 - start)) +
                      'H760'
                }
                className="timing-line"
              />
              <circle cx={x(t)} cy={y - value * 36} r="6" fill="#11624c" />
            </g>
          )
        })}
        {pulse && (
          <rect
            x="360"
            y="253"
            width={x(delay) - 360}
            height="68"
            fill="#dd484827"
          />
        )}
        <path
          d={'M' + x(t) + ' 12V324'}
          stroke="#5159c6"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        {Array.from({ length: 9 }, (_, i) => (
          <text key={i} x={x(i)} y="345" className="diagram-value">
            {i}
          </text>
        ))}
      </DiagramCanvas>
      <div className="readout">
        B = C = 1，忽略末级或门延迟。
        {fixed
          ? 'BC 恒为 1，覆盖切换间隙。'
          : pulse
            ? '两路同时为 0，产生 ' + (delay - 3) + ' ns 的低脉冲。'
            : '两路同时切换，无毛刺。'}
      </div>
    </div>
  )
}

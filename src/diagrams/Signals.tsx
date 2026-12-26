import { ops } from '../simulation/gates'
import { useState, useEffect, useRef } from 'react'
import { DiagramCanvas, Block, StaticTable } from './shared'
import './signals.css'

export function Run({
  step,
  delay = 1450,
}: {
  step: () => void
  delay?: number
}) {
  const [play, set] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!play) return
    const timer = setInterval(() => {
      const r = ref.current?.getBoundingClientRect()
      if (!r || r.bottom < 0 || r.top > innerHeight || document.hidden) {
        set(false)
        return
      }
      step()
    }, delay)
    return () => clearInterval(timer)
  }, [play, step, delay])
  return (
    <button ref={ref} aria-pressed={play} onClick={() => set(!play)}>
      {play ? '暂停' : '自动播放'}
    </button>
  )
}

export function Wire({ d, value }: { d: string; value: number }) {
  return (
    <g
      className={
        value === 1 ? 'wire high' : value === 0 ? 'wire' : 'wire pending'
      }
    >
      <path key={value} pathLength={1} className="signal-line" d={d} />
      {value === 1 && <path d={d} className="pulse" />}
    </g>
  )
}
type Op = keyof typeof ops
export function Gate({
  x,
  y,
  type,
  value,
}: {
  x: number
  y: number
  type: Op
  value: number
}) {
  const inv = ['NOT', 'NAND', 'NOR', 'XNOR'].includes(type)
  const or = type.includes('OR')
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      className={'chip ' + (value === 1 ? 'lit' : '')}
    >
      <path
        d={
          type === 'NOT'
            ? 'M0 -31L80 0L0 31Z'
            : or
              ? 'M0 -32Q20 0 0 32Q58 34 80 0Q58 -34 0 -32Z'
              : 'M0 -32H48A32 32 0 0 1 48 32H0Z'
        }
      />
      {or && <path d="M0 -16H8M0 16H8" fill="none" />}
      {type.startsWith('X') && (
        <path d="M-9 -32Q11 0 -9 32" style={{ fill: 'none' }} />
      )}
      {inv && <circle cx="87" cy="0" r="7" />}
      <path d={inv ? 'M94 0H100' : 'M80 0H100'} />
      <text x={type === 'NOT' ? 25 : 38} y="5">
        {type}
      </text>
      <text x="88" y="-15" className="net-bit">
        {value < 0 ? '…' : value}
      </text>
    </g>
  )
}

type Node = [name: string, x: number, y: number, op: Op, a: string, b?: string]
type Net = {
  pins: string[]
  gates: Node[]
  outputs: string[]
  formula: string
  height?: number
}
export function Circuit({ pins, gates, outputs, formula, height = 340 }: Net) {
  const [bits, set] = useState(1)
  const [level, show] = useState(99)
  const [auto, animate] = useState(true)
  const depth: Record<string, number> = {}
  const pos: Record<string, number[]> = {}
  const inputs = pins.map((p) => p.split('@'))
  const names = [...new Set(inputs.map(([name]) => name))]
  inputs.forEach(([name, y], i) => {
    pos['i' + i] = [110, +y]
    depth['i' + i] = 0
    pos[name] = [110, +y]
    depth[name] = 0
  })
  gates.forEach(([name, x, y, , a, b]) => {
    depth[name] = 1 + Math.max(depth[a], b ? depth[b] : 0)
    pos[name] = [x + 100, y]
  })
  const max = Math.max(...Object.values(depth)) + 1
  useEffect(() => {
    if (auto && level < max) {
      const t = setTimeout(() => show(level + 1), 460)
      return () => clearTimeout(t)
    }
  }, [auto, level, max])
  function evaluate(n: number) {
    const v: Record<string, number> = {}
    inputs.forEach(([name], i) => {
      v['i' + i] = v[name] = (n >> (names.length - 1 - names.indexOf(name))) & 1
    })
    gates.forEach(([name, , , op, a, b]) => {
      v[name] = ops[op](v[a], b ? v[b] : 0)
    })
    return v
  }
  const values = evaluate(bits)
  const read = (id: string) => (depth[id] <= level ? values[id] : -1)
  const change = (n: number) => {
    set(n)
    show(0)
  }
  const flip = (name: string) =>
    change(bits ^ (1 << (names.length - 1 - names.indexOf(name))))
  const count = 2 ** names.length
  const cols = [
    ...names,
    ...gates.map((g) => g[0]).filter((id) => !outputs.includes(id)),
    ...outputs,
  ]
  const stage =
    level >= max
      ? '输出稳定'
      : level === 0
        ? '输入已改变'
        : '第 ' +
          level +
          ' 级 · ' +
          gates
            .filter((g) => depth[g[0]] === level)
            .map((g) => g[0] + '=' + values[g[0]])
            .join('，')
  return (
    <div className="net">
      <div className="diagram-controls">
        {names.map((name) => (
          <button
            key={name}
            aria-pressed={!!values[name]}
            onClick={() => flip(name)}
          >
            {name} = {values[name]}
          </button>
        ))}
        <button
          onClick={() => {
            animate(true)
            show(0)
          }}
        >
          重播传播
        </button>
        <button
          onClick={() => {
            animate(false)
            show(level >= max ? 0 : level + 1)
          }}
        >
          逐级单步
        </button>
        <Run
          step={() => {
            animate(true)
            change((bits + 1) % count)
          }}
          delay={max * 460 + 950}
        />
      </div>
      <DiagramCanvas label={formula} viewBox={'0 0 840 ' + height}>
        {gates.map(([name, x, y, , , b], j) =>
          gates[j].slice(4).map((src, i) => {
            const id = String(src),
              [sx, sy] = pos[id],
              ty = y + (b ? (i ? 16 : -16) : 0),
              mid =
                id === 'S'
                  ? 143
                  : id === 'B' && (name === 'P' || name === 'Q')
                    ? 182
                    : sx +
                      (x - sx) *
                        (name === 'H' && i === 0 ? 0.25 : i ? 0.63 : 0.37)
            return (
              <g key={name + i}>
                <Wire
                  d={'M' + sx + ' ' + sy + 'H' + mid + 'V' + ty + 'H' + x}
                  value={read(id)}
                />
                {((id === 'S' && name === 'Q') ||
                  (id === 'B' && name === 'P') ||
                  (id === 'Cin' && name === 'H') ||
                  (id === 'P' && name === 'H')) && (
                  <circle cx={mid} cy={sy} r="4" fill="#234839" />
                )}
              </g>
            )
          }),
        )}
        {inputs.map(([name, y], i) => (
          <g key={i} className="clickable-cell" onClick={() => flip(name)}>
            <Block
              x={12}
              y={+y - 23}
              width={98}
              height={46}
              title={name + ' = ' + values[name]}
              active={!!values[name]}
            />
          </g>
        ))}
        {gates.map(([name, x, y, type]) => (
          <g key={name}>
            <Gate {...{ x, y, type }} value={read(name)} />
            <text
              x={x + 38}
              y={y + 52}
              textAnchor="middle"
              className="diagram-value"
            >
              {name}
            </text>
          </g>
        ))}
        {outputs.map((id) => {
          const [x, y] = pos[id]
          return (
            <g key={id}>
              <Wire d={'M' + x + ' ' + y + 'H705'} value={read(id)} />
              <Block
                x={705}
                y={y - 28}
                width={120}
                height={56}
                title={id + ' = ' + (level >= max ? values[id] : '…')}
                active={level >= max && !!values[id]}
              />
            </g>
          )
        })}
      </DiagramCanvas>
      <div className="readout">
        <b>{formula}</b>
        <span>{stage}</span>
      </div>
      <div className="diagram-controls">
        <span>绿色为 1，灰色为 0，虚线待计算。选择输入组合查看稳态真值。</span>
        {Array.from({ length: count }, (_, n) => (
          <button key={n} aria-pressed={bits === n} onClick={() => change(n)}>
            {n.toString(2).padStart(names.length, '0')}
          </button>
        ))}
      </div>
      <StaticTable
        headers={cols}
        rows={Array.from({ length: count }, (_, i) => {
          const v = evaluate(i)
          return cols.map((k) => v[k])
        })}
        highlight={bits}
      />
    </div>
  )
}

export function Explore({
  steps,
  children,
}: {
  steps: string[][]
  children: (active: number) => import('react').ReactNode
}) {
  const [active, set] = useState(0)
  return (
    <div>
      <div className="diagram-controls">
        {steps.map(([name], i) => (
          <button key={name} aria-pressed={active === i} onClick={() => set(i)}>
            {name}
          </button>
        ))}
        <Run step={() => set((active + 1) % steps.length)} />
      </div>
      {children(active)}
      <div className="readout">
        <b>{steps[active][0]}</b>
        {steps[active][1]}
      </div>
    </div>
  )
}

import { useState } from 'react'
import {
  choices,
  bits,
  derive,
  editRow,
  encode,
  matches,
  rows,
  trace,
  preset,
  type Frame,
  type Design,
} from '../simulation/fsm'

export function Options({ d }: { d: Design }) {
  return (
    <>
      {d.nodes.map((s, i) => (
        <option key={i} value={i}>
          {s.name}
        </option>
      ))}
    </>
  )
}
export function TransitionTable({
  d,
  hot,
  q,
  x,
  update,
  inspect,
}: {
  d: Design
  hot: boolean
  q: number
  x: string
  update: (d: Design) => void
  inspect: (q: number, x: string) => void
}) {
  return (
    <>
      <p>
        选择现态可试跑这一行。修改次态只影响当前输入，其余组合保留。复位返回{' '}
        {d.nodes[d.start]?.name ?? '初态'}。
      </p>
      <div className="fsm-over">
        <table>
          <thead>
            <tr>
              <th>现态 Q</th>
              <th>输入 X</th>
              <th>次态</th>
              <th>写入 D</th>
              <th>输出 Y</th>
            </tr>
          </thead>
          <tbody>
            {rows(d).map((r) => {
              const k = r.q + '-' + r.x
              const change = (to: number, out: string) =>
                update(editRow(d, r.q, r.x, to, out))
              return (
                <tr
                  key={k}
                  className={
                    !r.edge ? 'invalid' : r.q === q && x === r.x ? 'live' : ''
                  }
                >
                  <td>
                    <button onClick={() => inspect(r.q, r.x)}>
                      {d.nodes[r.q].name} · {encode(d, r.q, hot)}
                    </button>
                  </td>
                  <td>{r.x}</td>
                  <td>
                    <select
                      aria-label={'次态 ' + k}
                      value={r.edge?.to ?? -1}
                      onChange={(e) =>
                        change(
                          +e.target.value,
                          r.edge?.out ?? bits(0, d.outputs),
                        )
                      }
                    >
                      <option value={-1}>
                        {r.found.length > 1 ? '冲突' : '未连接'}
                      </option>
                      <Options d={d} />
                    </select>
                  </td>
                  <td>{r.edge ? encode(d, r.edge.to, hot) : '—'}</td>
                  <td>
                    {d.mode === 'Mealy' && r.edge ? (
                      <select
                        aria-label={'输出 ' + k}
                        value={r.out}
                        onChange={(e) => change(r.edge!.to, e.target.value)}
                      >
                        {choices(d.outputs).map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    ) : (
                      (r.out ?? '—')
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

function Karnaugh({
  d,
  hot,
  word,
  fn,
}: {
  d: Design
  hot: boolean
  word: string
  fn: ReturnType<typeof derive>[number]
}) {
  const [index, select] = useState(0)
  const term = fn.terms[index] ?? fn.terms[0]
  const w = word.length - d.inputs
  if (w > 2)
    return (
      <p>
        状态位超过两位时，以下按位模式列出合并结果。可切换到二进制编码查看小型卡诺图。
      </p>
    )
  const gray = (n: number) => choices(n).map((_, i) => bits(i ^ (i >> 1), n))
  const codes = d.nodes.map((_, i) => encode(d, i, hot))
  return (
    <div className="k-work">
      <div className="fsm-over">
        <table aria-label="次态与输出卡诺图">
          <thead>
            <tr>
              <th>Q ＼ X</th>
              {gray(d.inputs).map((v) => (
                <th key={v}>{v}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gray(w).map((code) => (
              <tr key={code}>
                <th>{code}</th>
                {gray(d.inputs).map((x) => {
                  const key = code + x
                  return (
                    <td
                      key={x}
                      className={
                        (term && matches(term, key) ? 'covered ' : '') +
                        (word === key ? 'current-word' : '')
                      }
                    >
                      {!codes.includes(code)
                        ? '×'
                        : Number(fn.ones.includes(key))}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <b>{fn.name} 的卡诺图</b>
        <p>点击乘积项查看覆盖范围。蓝框是当前组合，× 代表未用编码。</p>
        <div className="fs-tools">
          {fn.terms.map((v, i) => (
            <button key={v} aria-pressed={v === term} onClick={() => select(i)}>
              {fn.expression(v)}
            </button>
          ))}
        </div>
        {term && (
          <p>
            保留 {term.replaceAll('-', '').length} 个变量，消去{' '}
            {term.split('-').length - 1} 个变量。
          </p>
        )}
      </div>
    </div>
  )
}
export function Equations({
  d,
  hot,
  q,
  x,
}: {
  d: Design
  hot: boolean
  q: number
  x: string
}) {
  const [bit, set] = useState('D0')
  const eq = derive(d, hot)
  const f = eq.find((v) => v.name === bit) ?? eq[0]
  if (!d.nodes.length || !f)
    return <p>补全转移并消除条件冲突后，即可生成逻辑方程。</p>
  const word = encode(d, q, hot) + x
  const terms = f.terms.length ? f.terms : ['']
  const h = terms.length * 66 + 60
  const radius = Math.max(36, terms.length * 9)
  const live = f.terms.some((t) => matches(t, word))
  return (
    <>
      <p>
        Q 从高位到低位排列，接着是 X。D 在上升沿写入寄存器，Y
        是当前输出。未使用的状态编码按无关项化简，结果不保证项数最少。
      </p>
      <div className="equations">
        {eq.map((v) => (
          <button
            key={v.name}
            aria-pressed={v === f}
            onClick={() => set(v.name)}
          >
            <b>{v.name}</b> = {v.terms.map(v.expression).join(' + ') || '0'}
          </button>
        ))}
      </div>
      <p>
        ① 找出 {f.name} 为 1 的所有行 <code>{f.ones.join('、') || '无'}</code>
      </p>
      <Karnaugh key={f.name + hot} d={d} hot={hot} fn={f} word={word} />
      <p>
        ② 合并可消去的变量 <code>{f.terms.join('、') || '恒为 0'}</code>{' '}
        横线表示该位不影响此项。
      </p>
      <p>
        ③ 当前 QX = {word}。绿色支路输出 1，各乘积项相或得到 {f.name} ={' '}
        {Number(live)}。
      </p>
      <div className="fsm-over">
        <svg
          className="fsm-sop"
          viewBox={'0 0 860 ' + h}
          aria-label="与或逻辑电路"
        >
          {terms.map((term, i) => {
            const y = 62 + 66 * i,
              on = !!term && matches(term, word)
            const dy = (i - (terms.length - 1) / 2) * 16
            const end = 570 - 10 * (dy / radius) ** 2
            const label = term ? f.expression(term) : '0'
            return (
              <g key={term} transform={'translate(0 ' + y + ')'}>
                <text
                  x="338"
                  y="5"
                  textAnchor="end"
                  fontSize={label.length > 32 ? 12 : 15}
                  textLength={label.length > 40 ? 320 : undefined}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {label}
                </text>
                <path
                  d={'M350 0H387M462 0H490L' + end + ' ' + (h / 2 + dy - y)}
                  stroke={on ? '#09845a' : '#a9bbb5'}
                  fill="none"
                  strokeWidth={on ? 3 : 1.8}
                />
                <path
                  d="M387 -22H440A22 22 0 0 1 440 22H387Z"
                  fill={on ? '#bdf4d7' : '#fff'}
                  stroke="#527969"
                />
                <text x="400" y="5">
                  AND
                </text>
                <text x="466" y="-7">
                  {Number(on)}
                </text>
              </g>
            )
          })}
          <g transform={'translate(0 ' + h / 2 + ')'}>
            <path
              d={
                'M560 ' +
                -radius +
                'Q580 0 560 ' +
                radius +
                'Q620 ' +
                radius +
                ' 645 0Q620 ' +
                -radius +
                ' 560 ' +
                -radius +
                'Z'
              }
              fill={live ? '#bdf4d7' : 'white'}
              stroke="#527969"
            />
            <text x="584" y="6">
              OR
            </text>
            <path
              d="M645 0H702"
              stroke={live ? '#087655' : '#a9bbb5'}
              strokeWidth="2"
            />
            <rect
              x="702"
              y="-28"
              width="145"
              height="56"
              rx="6"
              fill="#e5f6eb"
            />
            <text x="774" y="5" textAnchor="middle">
              {f.name} = {Number(live)}
              {f.name.startsWith('D') ? ' · ↑ 采样' : ''}
            </text>
          </g>
        </svg>
      </div>
    </>
  )
}
export function Waveforms({
  d,
  log,
  hot,
}: {
  d: Design
  log: Frame[]
  hot: boolean
}) {
  if (!log.length) return <p>先单步或运行输入序列，查看采样前后的变化。</p>
  const recent = log.slice(-16)
  const strings = recent.map(
    (f) =>
      f.x + encode(d, f.q, hot) + encode(d, f.to, hot) + f.before + f.after,
  )
  const labels = [
    ['X', d.inputs],
    ['Q', encode(d, 0, hot).length],
    ['D', encode(d, 0, hot).length],
    ['Y 前', d.outputs],
    ['Y 后', d.outputs],
  ] as const
  return (
    <>
      <p>
        每列为一拍。Q、D 和 Y 前取自上升沿前，Y
        后为同一输入在状态更新并稳定后的输出。显示最近 16 拍。
      </p>
      <div className="fsm-over">
        <svg
          className="true-wave"
          width={110 + recent.length * 74}
          height={64 + 40 * d.outputs}
          aria-label="时钟沿与输出波形"
        >
          <text x="8" y="30">
            CLK
          </text>
          <path
            d={'M90 42' + recent.map(() => 'h37V14h37V42').join('')}
            fill="none"
            stroke="#565ec0"
            strokeWidth="2"
          />
          {recent.map((_, i) => (
            <path
              key={i}
              d={'M' + (127 + i * 74) + ' 5V' + (50 + d.outputs * 40)}
              stroke="#bc7c34"
              strokeDasharray="3 3"
            />
          ))}
          {Array.from({ length: d.outputs }, (_, j) => {
            const y = 80 + 40 * j
            return (
              <g key={j}>
                <text x="8" y={y - 9}>
                  Y{d.outputs - 1 - j}
                </text>
                <path
                  d={
                    'M90 ' +
                    (y - 24 * Number(recent[0].before[j])) +
                    recent
                      .map(
                        (f) =>
                          'V' +
                          (y - 24 * Number(f.before[j])) +
                          'h37V' +
                          (y - 24 * Number(f.after[j])) +
                          'h37',
                      )
                      .join('')
                  }
                  stroke="#087655"
                  strokeWidth="2.5"
                  fill="none"
                />
              </g>
            )
          })}
        </svg>
        <table className="fsm-wave">
          <thead>
            <tr>
              <th>拍次</th>
              {recent.map((_, i) => (
                <th key={i}>{log.length - recent.length + i + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels
              .flatMap(([name, w]) =>
                Array.from({ length: w }, (_, i) => name + ' ' + (w - i - 1)),
              )
              .map((v, j) => (
                <tr key={v}>
                  <th>{v}</th>
                  {strings.map((s, i) => (
                    <td key={i} className={'level' + s[j]}>
                      {s[j]}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
export function Compare({ sequence }: { sequence: string }) {
  const input = sequence.replace(/\s/g, '')
  if (!/^[01]{1,64}$/.test(input)) return <p>请输入 1 至 64 位二进制序列。</p>
  const m = trace(preset('moore'), [...input]),
    e = trace(preset('mealy'), [...input])
  const lines = [
    ['输入', ...input],
    ['Moore · 沿前', ...m.map((f) => f.before)],
    ['Mealy · 沿前', ...e.map((f) => f.before)],
    ['Moore · 沿后', ...m.map((f) => f.after)],
    ['Mealy · 沿后', ...e.map((f) => f.after)],
  ]
  return (
    <>
      <p>
        用同一串输入对照两个标准 01
        检测器。输入在上升沿之前稳定，沿后暂时保持。此对照独立于上方的自定义设计。
      </p>
      <div className="fsm-over">
        <table className="fsm-wave">
          <tbody>
            {lines.map(([name, ...values]) => (
              <tr key={name}>
                <th>{name}</th>
                {values.map((v, i) => (
                  <td className={'level' + v} key={i}>
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        读到 0 后再给 1，Mealy 在上升沿之前就检测到 01。Moore
        需要等状态寄存器进入 S2 后才输出 1。
      </p>
    </>
  )
}

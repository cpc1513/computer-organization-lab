import { useState } from 'react'
import { DiagramCanvas, Block, Flow, StaticTable } from './shared'

const code = (q: number, hot: boolean, n: number) =>
  hot
    ? (1 << q).toString(2).padStart(n, '0')
    : q.toString(2).padStart(Math.ceil(Math.log2(n)), '0')
const light = ['#ea5346', '#eaad16', '#12a471']
export function TrafficDetail({
  q,
  next,
  a,
  b,
  trace,
}: {
  q: number
  next: number
  a: number
  b: number
  trace: number[][]
}) {
  const [hot, set] = useState(false)
  const [tab, choose] = useState(0)
  const encode = (n: number) => code(n, hot, 4)
  const s = q >> 1,
    t = q % 2
  const d1 = s ^ t,
    d0 = Number(!t && !(s ? b : a))
  return (
    <div>
      <div className="diagram-controls">
        {['路口实景', '编码与电路', '采样波形'].map((v, i) => (
          <button key={i} aria-pressed={tab === i} onClick={() => choose(i)}>
            {v}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <DiagramCanvas label="双路交通灯与传感器" viewBox="0 0 820 310">
          <rect width="820" height="310" fill="#e6f4e8" />
          <path d="M0 155H820M410 0V310" stroke="#44545b" strokeWidth="116" />
          <path
            d="M0 155H352M468 155H820M410 0V97M410 213V310"
            stroke="#ffe1a1"
            strokeDasharray="16 11"
            strokeWidth="3"
          />
          <path d="M323 160V209M413 75H466" stroke="white" strokeWidth="6" />
          {[
            [190, 45, q === 0 ? 2 : q === 1 ? 1 : 0],
            [497, 242, q === 2 ? 2 : q === 3 ? 1 : 0],
          ].map(([x, y, v], i) => (
            <g transform={'translate(' + x + ' ' + y + ')'} key={i}>
              <rect width="118" height="42" fill="#152931" rx="12" />
              {light.map((color, j) => (
                <circle
                  key={j}
                  cx={23 + j * 36}
                  cy="21"
                  r="13"
                  fill={v === j ? color : '#435259'}
                />
              ))}
              <text x={i ? 132 : -150} y="28" fontSize="21">
                {i ? 'B 路 · TB = ' + b : 'A 路 · TA = ' + a}
              </text>
            </g>
          ))}
          {[
            [274, 185, 0, a],
            [440, 36, 90, b],
          ].map(([x, y, r, active], i) => (
            <g
              key={i}
              transform={'translate(' + x + ' ' + y + ') rotate(' + r + ')'}
            >
              <rect
                x="-34"
                y="-22"
                width="68"
                height="44"
                fill="none"
                stroke="#c0f9db"
                strokeDasharray="4 3"
              />
              {!!active && (
                <g>
                  <rect
                    x="-28"
                    y="-15"
                    width="56"
                    height="30"
                    rx="8"
                    fill={i ? '#efad58' : '#73bafa'}
                  />
                  <rect
                    x="-16"
                    y="-11"
                    width="29"
                    height="22"
                    rx="5"
                    fill="#203d52"
                  />
                  <path d="M22 -11V-5M22 5V11" stroke="white" strokeWidth="4" />
                </g>
              )}
            </g>
          ))}
          <text x="34" y="273" fontSize="19">
            虚线框表示传感器检测区
          </text>
        </DiagramCanvas>
      ) : tab === 1 ? (
        <>
          <div className="diagram-controls">
            <button aria-pressed={!hot} onClick={() => set(false)}>
              二进制 · 2 位
            </button>
            <button aria-pressed={hot} onClick={() => set(true)}>
              独热 · 4 位
            </button>
          </div>
          <DiagramCanvas
            label="时钟驱动状态寄存器与组合逻辑"
            viewBox="0 0 850 300"
          >
            <Block
              x={16}
              y={78}
              width={158}
              height={68}
              title="传感器"
              subtitle={'TA=' + a + ' · TB=' + b}
            />
            <Flow d="M174 112H234" />
            <Block
              x={234}
              y={69}
              width={180}
              height={86}
              title="次态组合逻辑"
              subtitle={'D = ' + encode(next)}
              active
            />
            <Flow d="M414 112H492" />
            <Block
              x={492}
              y={69}
              width={150}
              height={86}
              title="状态寄存器"
              subtitle={'Q = ' + encode(q)}
              active
            />
            <Flow d="M642 112H694" />
            <Block
              x={694}
              y={69}
              width={140}
              height={86}
              title="输出译码"
              subtitle={['绿 / 红', '黄 / 红', '红 / 绿', '红 / 黄'][q]}
            />
            <path
              d="M666 112V219H324V155"
              stroke="#087655"
              fill="none"
              strokeWidth="3"
            />
            <circle cx="666" cy="112" r="5" fill="#087655" />
            <Flow d="M567 30V69" control />
            <text x="520" y="22" className="diagram-value">
              CLK ↑
            </text>
            <text x="495" y="248" textAnchor="middle" className="diagram-value">
              当前状态 Q 反馈给次态逻辑
            </text>
          </DiagramCanvas>
          <div className="readout">
            {hot
              ? '从高到低对应 S3、S2、S1、S0。仅一位为 1，直接读取对应状态即可。'
              : 'D₁ = Q₁ ⊕ Q₀ = ' +
                d1 +
                '，D₀ = ¬Q₀ · (¬Q₁·¬TA + Q₁·¬TB) = ' +
                d0 +
                '。'}
          </div>
          <p className="lab-hint">
            {hot
              ? '例如 S1 的输入只需要检测 S0 且 TA=0，即 D₁ = Q₀·¬TA。两种编码下灯色和转移规则保持一致。'
              : '两个黄灯状态的低位都是 1，下一拍一定切换道路，因此高位在 Q₀=1 时翻转。进入黄灯则要求当前为绿灯且本路无车。'}
          </p>
        </>
      ) : (
        <>
          <DiagramCanvas label="最近八拍的输入与状态采样" viewBox="0 0 840 300">
            {['CLK', 'TA', 'TB', 'Q₁', 'Q₀'].map((name, i) => (
              <text key={name} x="15" y={47 + i * 51} className="diagram-value">
                {name}
              </text>
            ))}
            {trace.slice(-8).map(([from, to, ta, tb], i) => (
              <g key={i} transform={'translate(' + (82 + i * 92) + ' 0)'}>
                <path d="M36 14V261" stroke="#e6a044" strokeDasharray="4 4" />
                {[
                  [0, 1],
                  [ta, ta],
                  [tb, tb],
                  [from >> 1, to >> 1],
                  [from % 2, to % 2],
                ].map(([v, w], j) => {
                  const y = 50 + j * 51
                  const prev = trace.slice(-8)[i - 1]
                  const old =
                    j === 1 ? prev?.[2] : j === 2 ? prev?.[3] : undefined
                  return (
                    <path
                      key={j}
                      className={j < 3 ? 'timing-line control' : 'timing-line'}
                      d={
                        'M0 ' +
                        (y - (old ?? v) * 27) +
                        'V' +
                        (y - v * 27) +
                        'H36V' +
                        (y - w * 27) +
                        (j ? 'H92' : 'H77V50H92')
                      }
                    />
                  )
                })}
                <text
                  x="38"
                  y="282"
                  textAnchor="middle"
                  className="diagram-value"
                >
                  S{from}→S{to}
                </text>
              </g>
            ))}
            {!trace.length && (
              <text
                x="408"
                y="132"
                textAnchor="middle"
                className="diagram-heading"
              >
                单步推进时钟，记录第一个上升沿
              </text>
            )}
          </DiagramCanvas>
          <p className="lab-hint">
            每格对应一次单步，橙线表示上升沿。TA、TB
            按采样值重建，忽略触发器延迟。
          </p>
        </>
      )}
    </div>
  )
}

export function CandyMachine() {
  const [q, set] = useState(0)
  const [coin, insert] = useState(10)
  const [hot, encode] = useState(false)
  const [count, dispense] = useState(0)
  const next = q >= 3 ? q - 3 : q + coin / 5
  const tick = () => {
    if (next >= 3) dispense(count + 1)
    set(next)
  }
  return (
    <div>
      <div className="diagram-controls">
        {[0, 5, 10].map((v) => (
          <button
            key={v}
            disabled={q >= 3}
            aria-pressed={q < 3 && v === coin}
            onClick={() => insert(v)}
          >
            {v ? '投入 ' + v + ' 分' : '不投币'}
          </button>
        ))}
        <button onClick={tick}>{q >= 3 ? '结算余款' : '时钟 ↑ 单步'}</button>
        <button
          onClick={() => {
            set(0)
            dispense(0)
          }}
        >
          复位
        </button>
        <button onClick={() => encode(!hot)}>
          {hot ? '切换二进制' : '切换独热编码'}
        </button>
      </div>
      <div className="readout">
        <b>
          当前 {q * 5} 分 → 下一拍 {next * 5} 分
        </b>
        <span>
          {q >= 3 ? '出糖 · 本拍暂停收币' : '等待投入'} · 累计 {count} 颗
        </span>
      </div>
      <DiagramCanvas label="自动售糖机的五个余额状态" viewBox="0 0 840 266">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <Block
              x={14 + 165 * i}
              y={91}
              width={145}
              height={78}
              title={'S' + i + ' · ' + i * 5 + ' 分'}
              subtitle={code(i, hot, 5) + (i >= 3 ? ' · 出糖' : '')}
              active={i === q}
            />
          </g>
        ))}
        <Flow
          d={
            q === next
              ? 'M' + (56 + q * 165) + ' 91v-45h60v45'
              : q >= 3
                ? 'M' +
                  (86 + q * 165) +
                  ' 169V216H' +
                  (86 + next * 165) +
                  'V169'
                : 'M' + (86 + q * 165) + ' 91V46H' + (86 + next * 165) + 'V91'
          }
        />
        <text x="420" y="248" textAnchor="middle" className="diagram-value">
          每颗 15 分 · 不找零，余款保留到下一次
        </text>
      </DiagramCanvas>
      <p className="lab-hint">
        连续投入两枚 10 分硬币。进入 20 分状态时出糖，下一拍结算到 5
        分。这里采用 Moore 实现，出糖拍不再接收硬币。
      </p>
      <StaticTable
        headers={['当前余额', '不投币', '投 5 分', '投 10 分', '出糖']}
        rows={[
          [0, 0, 5, 10, 0],
          [5, 5, 10, 15, 0],
          [10, 10, 15, 20, 0],
          [15, 0, '—', '—', 1],
          [20, 5, '—', '—', 1],
        ]}
        highlight={q}
      />
    </div>
  )
}

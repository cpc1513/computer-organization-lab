import { useState, useId } from 'react'
import { DiagramCanvas, StaticTable } from './shared'
import { CandyMachine, TrafficDetail } from './FsmDetail'
import { Run } from './Signals'

type Edge = [
  from: number,
  to: number,
  label: string,
  path: string,
  x: number,
  y: number,
]
const traffic: Edge[] = [
  [0, 0, 'TA = 1', 'M150 79C14 -36 14 236 150 131', 62, 47],
  [0, 1, 'TA = 0', 'M260 105H560', 410, 87],
  [1, 2, '无条件', 'M620 165V305', 680, 240],
  [2, 2, 'TB = 1', 'M670 339C808 228 808 502 670 391', 755, 305],
  [2, 3, 'TB = 0', 'M560 365H260', 410, 404],
  [3, 0, '无条件', 'M200 305V165', 138, 240],
]
const moore: Edge[] = [
  [0, 0, '1', 'M150 79C14 -36 14 236 150 131', 62, 47],
  [0, 1, '0', 'M260 105H560', 410, 87],
  [1, 1, '0', 'M670 79C808 -36 808 236 670 131', 755, 47],
  [1, 2, '1', 'M595 160Q565 285 464 341', 588, 252],
  [2, 1, '0', 'M433 310Q464 192 566 132', 447, 207],
  [2, 0, '1', 'M372 319L238 151', 265, 248],
]
const mealy: Edge[] = [
  [0, 0, '1 / 0', 'M150 179C14 64 14 336 150 231', 64, 147],
  [0, 1, '0 / 0', 'M250 172Q410 55 570 172', 410, 92],
  [1, 1, '0 / 0', 'M670 179C808 64 808 336 670 231', 755, 147],
  [1, 0, '1 / 1', 'M570 238Q410 355 250 238', 410, 332],
]
const lamps = [
  ['绿', '红'],
  ['黄', '红'],
  ['红', '绿'],
  ['红', '黄'],
]
const colors: Record<string, string> = {
  绿: '#079760',
  红: '#e15143',
  黄: '#efac22',
}
const modes = [
  '交通灯控制器',
  '01 检测 · Moore',
  '01 检测 · Mealy',
  '自动售糖机',
]

export function FsmDiagram() {
  const [mode, choose] = useState(() =>
    new URLSearchParams(window.location.search).get('case') === 'candy' ? 3 : 0,
  )
  return (
    <div>
      <div className="diagram-controls">
        {modes.map((m, i) => (
          <button key={m} aria-pressed={mode === i} onClick={() => choose(i)}>
            {m}
          </button>
        ))}
      </div>
      {mode === 3 ? <CandyMachine /> : <Machine key={mode} mode={mode} />}
    </div>
  )
}
function Machine({ mode }: { mode: number }) {
  const uid = useId()
  const [a, A] = useState(0),
    [b, B] = useState(1)
  const [log, record] = useState<{ edge: number; input: string }[]>([])
  const edges = [traffic, moore, mealy][mode]
  const [beat, clock] = useState(0)
  const prev = log.at(-1)?.edge
  const q = prev === undefined ? 0 : edges[prev][1]
  const selected =
    mode === 0
      ? [a ? 0 : 1, 2, b ? 3 : 4, 5][q]
      : mode === 1
        ? [a ? 0 : 1, a ? 3 : 2, a ? 5 : 4][q]
        : [a ? 0 : 1, a ? 3 : 2][q]
  const next = edges[selected][1]
  const nodes =
    mode === 0
      ? [
          [200, 105],
          [620, 105],
          [620, 365],
          [200, 365],
        ]
      : mode === 1
        ? [
            [200, 105],
            [620, 105],
            [410, 365],
          ]
        : [
            [200, 205],
            [620, 205],
          ]
  const tick = () => {
    clock(beat + 1)
    record([
      ...log.slice(-15),
      { edge: selected, input: mode ? String(a) : String(a) + b },
    ])
  }
  const output =
    mode === 0
      ? 'A ' + lamps[q][0] + '灯 · B ' + lamps[q][1] + '灯'
      : 'Y = ' + Number(mode === 1 ? q === 2 : selected === 3)
  return (
    <>
      <div className="diagram-controls">
        <button aria-pressed={!!a} onClick={() => A(1 - a)}>
          {mode ? '输入 A = ' + a : 'TA = ' + a + (a ? ' 有车' : ' 无车')}
        </button>
        {!mode && (
          <button aria-pressed={!!b} onClick={() => B(1 - b)}>
            TB = {b}
            {b ? ' 有车' : ' 无车'}
          </button>
        )}
        <button className="active" onClick={tick}>
          时钟 ↑ 单步
        </button>
        <Run step={tick} delay={1900} />
        <button onClick={() => record([])}>复位</button>
      </div>
      <div className="readout" aria-live="polite">
        <b>
          当前 S{q} → 下一拍 S{next}
        </b>
        <b>{output}</b>
      </div>
      <DiagramCanvas
        label={modes[mode]}
        viewBox={mode === 2 ? '0 0 820 370' : '0 0 820 465'}
      >
        <defs>
          {['#91a79d', '#087655', '#4b64c4'].map((c, i) => (
            <marker
              id={uid + i}
              key={c}
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="5"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0 0L10 5L0 10Z" fill={c} />
            </marker>
          ))}
        </defs>
        {edges.map(([, , label, path, x, y], i) => (
          <g key={i}>
            <path
              d={path}
              fill="none"
              stroke={selected === i ? '#087655' : '#91a79d'}
              strokeWidth={selected === i ? 4 : 2}
              markerEnd={'url(#' + uid + Number(selected === i) + ')'}
              className={selected === i ? 'fsm-route' : ''}
            />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              fill={selected === i ? '#087655' : '#476558'}
              fontWeight="600"
              fontSize="19"
            >
              {label}
            </text>
          </g>
        ))}
        {prev !== undefined && (
          <g key={beat} className="last-edge">
            <path
              d={edges[prev][3]}
              fill="none"
              stroke="#5263c1"
              strokeWidth="4"
              markerEnd={'url(#' + uid + '2)'}
            />
            <circle
              r="8"
              fill="#5263c1"
              className="transition-dot"
              style={{ offsetPath: 'path("' + edges[prev][3] + '")' }}
            />
          </g>
        )}
        {nodes.map(([x, y], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
            <circle
              r="58"
              className="state-bubble"
              strokeWidth={i === q ? 4 : 2}
              stroke={q === i ? '#087655' : '#92aaa0'}
              fill={q === i ? '#d5f6e4' : 'white'}
            />
            {i === next && (
              <circle
                r="51"
                fill="none"
                stroke="#087655"
                strokeDasharray="4 4"
              />
            )}
            <text
              textAnchor="middle"
              y="-14"
              fontWeight="bold"
              fontSize="19"
              fill="#12382d"
            >
              S{i}
              {!mode ? ' · ' + i.toString(2).padStart(2, '0') : ''}
            </text>
            {!mode ? (
              lamps[i].map((color, j) => (
                <g key={j}>
                  <circle cx="-23" cy={6 + j * 22} r="7" fill={colors[color]} />
                  <text x="-9" y={12 + j * 22} fontSize="16">
                    {j ? 'B' : 'A'} {color}
                  </text>
                </g>
              ))
            ) : (
              <>
                <text textAnchor="middle" y="10" fontSize="16">
                  {['起点', '读到 0', '匹配 01'][i]}
                </text>
                {mode === 1 && (
                  <text y="33" textAnchor="middle">
                    Y={Number(i === 2)}
                  </text>
                )}
              </>
            )}
          </g>
        ))}
        {!mode && (
          <g textAnchor="middle" fill="#295648">
            <text x="410" y="225" fontSize="19">
              TA = {a} TB = {b}
            </text>
            <text x="410" y="253" fontSize="17">
              {q === next
                ? '有车，保持放行'
                : q % 2
                  ? '黄灯持续一拍'
                  : '无车，准备切换'}
            </text>
          </g>
        )}
      </DiagramCanvas>
      <p className="lab-hint">
        深绿色框是当前状态，虚线圈是次态。绿色路径由输入决定，时钟沿到来时蓝点沿路径移动。
        {mode === 2
          ? '弧上标注输入 / 输出，改变输入即可改变 Y。'
          : mode
            ? '读入 0 再读入 1，观察 Y 在进入 S2 时变高。'
            : '先单步两次，再将 TB 切换为 0，观察 B 路由绿转黄。'}
      </p>
      {!mode && (
        <TrafficDetail
          {...{ q, next, a, b }}
          trace={log.map(({ edge, input }) => [
            edges[edge][0],
            edges[edge][1],
            Number(input[0]),
            Number(input[1]),
          ])}
        />
      )}
      <div className="history">
        {log.length ? '最近转移' : '初始状态 S0'}
        {log.slice(-6).map(({ edge, input }, i) => (
          <span key={i}>
            S{edges[edge][0]} —{input}→ S{edges[edge][1]}
          </span>
        ))}
      </div>
      <StaticTable
        headers={[
          '现态',
          mode === 2 ? '输入 / 输出' : '条件',
          '次态',
          mode ? '当前 Y' : '当前灯色 A / B',
        ]}
        rows={edges.map(([from, to, label]) => [
          'S' + from,
          label,
          'S' + to,
          mode === 0
            ? lamps[from].join(' / ')
            : mode === 1
              ? Number(from === 2)
              : label.at(-1)!,
        ])}
        highlight={selected}
      />
    </>
  )
}

import {
  names,
  standard,
  pins,
  type Signal,
  type Pin,
  type Net,
  type Comparison,
} from '../simulation/assembled'
import { hex } from '../simulation/teachingC'

type Coord = [number, number]
const blocks: [string, number, number, number, number][] = [
  ['PC', 35, 212, 116, 86],
  ['指令存储器', 212, 212, 142, 86],
  ['控制与扩展', 425, 40, 150, 88],
  ['寄存器堆', 425, 202, 150, 118],
  ['操作数 MUX', 625, 326, 130, 100],
  ['ALU', 824, 193, 156, 120],
  ['数据存储器', 824, 441, 156, 120],
  ['写回 MUX', 595, 473, 140, 100],
  ['下一地址', 112, 466, 174, 112],
]
const outs: Record<Signal, Coord> = {
  PC: [151, 255],
  IR: [354, 255],
  Imm: [575, 99],
  A: [575, 231],
  B: [575, 292],
  SrcB: [755, 378],
  ALU: [980, 227],
  Zero: [980, 284],
  Read: [824, 526],
  WB: [595, 523],
  Next: [112, 524],
}
const ins: Record<Pin, Coord> = {
  fetch: [212, 255],
  decode: [425, 96],
  read: [425, 248],
  lhs: [824, 231],
  b0: [625, 358],
  b1: [625, 404],
  rhs: [824, 281],
  address: [980, 474],
  store: [824, 474],
  w0: [735, 505],
  w1: [735, 549],
  wd: [425, 294],
  test: [286, 546],
  base: [286, 495],
  pcIn: [35, 255],
}
const routes: Record<Pin, string> = {
  fetch: 'H212',
  decode: 'H387V96H425',
  read: 'H387V248H425',
  lhs: 'H824',
  b0: 'H598V358H625',
  b1: 'H614V404H625',
  rhs: 'H788V281H824',
  address: 'H1040V474H980',
  store: 'H598V450H788V474H824',
  w0: 'H1040V344H806V505H735',
  w1: 'H775V549H735',
  wd: 'H408V294H425',
  test: 'H1010V609H316V546H286',
  base: 'H180V382H340V495H286',
  pcIn: 'H16V255H35',
}
const tags: Record<Pin, string> = {
  fetch: '地址',
  decode: '指令',
  read: '指令',
  lhs: 'A',
  b0: '0',
  b1: '1',
  rhs: 'B',
  address: '地址',
  store: '写入',
  w0: '0',
  w1: '1',
  wd: 'WD',
  test: 'Zero',
  base: 'PC',
  pcIn: 'D',
}
export default function AssemblyBoard({
  net,
  row,
  port,
  source,
  choose,
  send,
}: {
  net: Net
  row?: Comparison
  port: Pin | null
  source: Signal | null
  choose: (p: Pin) => void
  send: (s: Signal) => void
}) {
  const s = row?.actual
  const bus = s?.bus
  const active = (p: Pin) =>
    s &&
    (
      {
        b0: s.rule[0] === '0',
        b1: s.rule[0] === '1',
        store: s.rule[4] === '1',
        address: s.rule[3] === '1' || s.rule[4] === '1',
        w0: !!s.dest && s.rule[5] === '0',
        w1: !!s.dest && s.rule[5] === '1',
        wd: !!s.dest,
        test: s.rule[6] === '1',
      } as Partial<Record<Pin, boolean>>
    )[p] !== false
  const show = (k: Signal) =>
    bus?.[k] === undefined
      ? '—'
      : ['PC', 'IR', 'Next'].includes(k)
        ? hex(bus[k]!)
        : String(bus[k])
  const captions = [
    show('PC'),
    show('IR'),
    s ? s.op.toUpperCase() + ' · ' + s.operation.toUpperCase() : '—',
    '',
    show('SrcB'),
    show('ALU'),
    s?.rule[4] === '1'
      ? '写 ' + s.store
      : s?.rule[3] === '1'
        ? '读 ' + show('Read')
        : '空闲',
    s?.dest ? show('WB') : '未写回',
    show('Next'),
  ]
  return (
    <div className="assembly-scroll">
      <svg
        viewBox="0 0 1070 640"
        className="assembly-svg"
        aria-label="单周期处理器模块接线"
      >
        <defs>
          <pattern
            id="asm-grid"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1" fill="#cfe0d6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#asm-grid)" />
        {[...pins]
          .sort(
            (a, b) => Number(active(a) ?? false) - Number(active(b) ?? false),
          )
          .map((k) => {
            const signal = net[k]
            if (!signal) return null
            const [x, y] = outs[signal],
              [tx, ty] = ins[k]
            const path =
              'M' +
              x +
              ' ' +
              y +
              (standard[k] === signal
                ? routes[k]
                : 'C' +
                  (x +
                    (signal === 'WB' || signal === 'Next' || signal === 'Read'
                      ? -110
                      : 110)) +
                  ' ' +
                  y +
                  ' ' +
                  (tx +
                    (k === 'address' ||
                    k === 'base' ||
                    k === 'test' ||
                    k === 'w0' ||
                    k === 'w1'
                      ? 110
                      : -110)) +
                  ' ' +
                  ty +
                  ' ' +
                  tx +
                  ' ' +
                  ty)
            return (
              <g
                key={k}
                className={
                  'asm-wire ' +
                  (row?.pin === k
                    ? 'bad'
                    : port === k || source === signal
                      ? 'chosen'
                      : active(k)
                        ? 'live'
                        : '')
                }
                onClick={() => choose(k)}
              >
                <title>
                  {signal} → {names[k]} · {show(signal)}
                </title>
                <path d={path} stroke="#f7fcf9" strokeWidth="8" />
                <path d={path} className="asm-line" />
                <path d={path} stroke="transparent" strokeWidth="13" />
              </g>
            )
          })}
        {(
          [
            [180, 255],
            [387, 255],
            [598, 358],
            [1040, 344],
          ] as Coord[]
        ).map(([x, y], i) => {
          const [a, b] = (
            [
              ['fetch', 'base'],
              ['read', 'decode'],
              ['b0', 'store'],
              ['address', 'w0'],
            ] as [Pin, Pin][]
          )[i]
          return net[a] === standard[a] && net[b] === standard[b] ? (
            <circle key={x} cx={x} cy={y} r="4.5" fill="#285d4a" />
          ) : null
        })}
        <g className="asm-ctrl">
          <path
            d="M500 128V202M540 128V164H691V326M540 164H900V193M900 164H1055V586H664V573M1055 412H912V441M450 128V145H307V422H216V466"
            fill="none"
            stroke="#6369af"
            strokeDasharray="5 5"
            strokeWidth="2"
          />
          <text x="191" y="416">
            Branch {s?.rule[6] ?? '·'}
          </text>
          <text x="505" y="150">
            RegWrite {s?.rule[2] ?? '·'}
          </text>
          <text x="696" y="154">
            ALUSrc {s?.rule[0] ?? '·'}
          </text>
          <text x="838" y="403">
            MemWrite {s?.rule[4] ?? '·'}
          </text>
          <text x="697" y="604">
            MemtoReg {s?.rule[5] ?? '·'}
          </text>
        </g>
        {blocks.map(([title, x, y, w, h], i) => (
          <g
            key={title}
            transform={'translate(' + x + ' ' + y + ')'}
            className="asm-block"
          >
            <rect width={w} height={h} rx="11" />
            <text
              x={w / 2}
              y={
                i === 5
                  ? 50
                  : i === 6
                    ? 56
                    : i === 3
                      ? 30
                      : i === 4
                        ? 24
                        : h / 2 - 11
              }
              fontSize="16"
              textAnchor="middle"
              fontWeight="700"
            >
              {title}
            </text>
            {i === 3 ? (
              <>
                <text x="76" y="59" textAnchor="middle">
                  A = {show('A')}
                </text>
                <text x="76" y="80" textAnchor="middle">
                  B = {show('B')}
                </text>
              </>
            ) : (
              <text
                x={w / 2}
                y={i === 5 ? 71 : h / 2 + 16}
                textAnchor="middle"
                fontSize="14"
              >
                {captions[i]}
              </text>
            )}
          </g>
        ))}
        {pins.map((k) => {
          const [x, y] = ins[k],
            right = ['w0', 'w1', 'address', 'base', 'test'].includes(k)
          return (
            <g
              key={k}
              role="button"
              tabIndex={0}
              aria-label={'输入 ' + k}
              className="asm-pin"
              onClick={() => choose(k)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') choose(k)
              }}
            >
              <title>
                {names[k]} · {net[k] ?? '待连接'}
              </title>
              <circle cx={x} cy={y} r="14" fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r="7"
                fill={port === k ? '#5655be' : net[k] ? '#fff' : '#ffdb9e'}
                stroke={net[k] ? '#185f4b' : '#b57017'}
                strokeWidth="3"
              />
              <text
                x={x + (right ? -12 : 12)}
                y={y + 4}
                fontSize="12"
                textAnchor={right ? 'end' : 'start'}
              >
                {tags[k]}
              </text>
            </g>
          )
        })}
        {(Object.keys(outs) as Signal[]).map((k) => {
          const [x, y] = outs[k]
          return (
            <g
              key={k}
              className="asm-pin"
              role="button"
              tabIndex={0}
              aria-label={'输出 ' + k}
              onClick={() => send(k)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send(k)
              }}
            >
              <title>
                {k} · {show(k)}
              </title>
              <circle cx={x} cy={y} r="14" fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r="8"
                fill={source === k ? '#5655be' : '#087655'}
                stroke="white"
                strokeWidth="2"
              />
              <text
                x={x}
                y={y - 14}
                textAnchor="middle"
                fontSize="13"
                fill="#076346"
              >
                {k}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

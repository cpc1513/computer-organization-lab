import { useEffect, useState, useRef, useMemo, type PointerEvent } from 'react'
import { Link } from 'react-router'
import {
  Undo2,
  Redo2,
  Trash2,
  Minus,
  Plus,
  Save,
  Play,
  Pause,
  StepForward,
  RotateCcw,
} from 'lucide-react'
import {
  example,
  kinds,
  ports,
  widthAt,
  evaluate,
  mask,
  table,
  tick,
  wiringError,
  sequential,
  type Part,
  type Board,
  type Kind,
  type Values,
} from '../simulation/workbench'
import {
  route,
  canvasH,
  canvasW,
  width,
  free,
  portY,
} from '../simulation/routing'
import './workbench.css'

const labels: Record<Kind, string> = {
  IN: '输入',
  CLOCK: '时钟',
  OUT: '指示灯',
  AND: '与门',
  OR: '或门',
  XOR: '异或',
  NOT: '非门',
  NAND: '与非',
  NOR: '或非',
  XNOR: '同或',
  MUX: '选择器',
  ADD: '加法器',
  REG: '寄存器',
  DFF: '触发器',
}
const storeKey = 'co-circuits-v1'
type Library = { draft: Board; files: Record<string, Board> }
function restore(): Library {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) ?? 'null')
    if (saved?.draft?.parts && saved.draft.edges && saved.files) return saved
  } catch {
    /* storage can be disabled */
  }
  return { draft: example('adder'), files: {} }
}
type Port = { id: string; pin: number }
const fmt = (n: number | undefined) =>
  n === undefined ? 'X' : n > 9999 ? '0x' + n.toString(16) : String(n)
function Analysis({
  board,
  samples,
  probe,
  select,
}: {
  board: Board
  probe: string
  samples: Values[]
  select: (p: Part[]) => void
}) {
  const [view, set] = useState('wave')
  const data = view === 'table' ? table(board) : null
  const shown = board.parts.filter(
    (p) =>
      p.id === probe || ['IN', 'CLOCK', 'OUT', 'REG', 'DFF'].includes(p.kind),
  )
  const passed = data?.rows.filter((r) => r.pass).length
  return (
    <section className="scope panel">
      <div className="bench-tools">
        <button aria-pressed={view === 'wave'} onClick={() => set('wave')}>
          信号波形
        </button>
        <button aria-pressed={view === 'table'} onClick={() => set('table')}>
          真值表与全加器验证
        </button>
      </div>
      {view === 'wave' ? (
        <>
          <p>
            最近 {samples.length} 个采样点 · 切换输入或推进时钟时记录，X
            表示信号未确定。选中逻辑门可以追踪中间信号。
          </p>
          <div className="probe">
            {shown.map((p) => (
              <div key={p.id} className={p.id === probe ? 'probed' : ''}>
                <b>{p.name}</b>
                <svg viewBox="0 0 768 36" preserveAspectRatio="none">
                  {samples.map((v, i) => {
                    const n = v[p.id],
                      last = samples[i - 1]?.[p.id]
                    const y = n ? 6 : 30
                    return p.width === 1 && n !== undefined ? (
                      <path
                        key={i}
                        d={
                          'M' +
                          i * 32 +
                          ' ' +
                          (last === undefined ? y : last ? 6 : 30) +
                          'V' +
                          y +
                          'h32'
                        }
                        fill="none"
                        stroke={p.kind === 'CLOCK' ? '#5567bb' : '#07835e'}
                        strokeWidth="2"
                      />
                    ) : (
                      <text key={i} x={i * 32 + 2} y="22" fontSize="12">
                        <title>{fmt(n)}</title>
                        {n === undefined ? 'X' : String(n).length > 4 ? '…' : n}
                      </text>
                    )
                  })}
                </svg>
                <code>{fmt(samples.at(-1)?.[p.id])}</code>
              </div>
            ))}
          </div>
        </>
      ) : !data ? (
        <p>
          请连接 1 至 6
          个单比特输入和至少一个指示灯，排除悬空引脚。时序电路请查看信号波形。
        </p>
      ) : (
        <>
          {data.adder ? (
            <p className="test-score">
              {passed === 8 ? '全加器验证通过' : '全加器验证'} · {passed} / 8
              按添加顺序，{data.outs[0].name} 为和，{data.outs[1].name} 为进位。
            </p>
          ) : (
            <p>
              三输入、两输出时自动验证全加器。先放置和输出，再放置进位输出。
            </p>
          )}
          <div className="table-roll">
            <table>
              <thead>
                <tr>
                  {[...data.ins, ...data.outs].map((p) => (
                    <th key={p.id}>{p.name}</th>
                  ))}
                  {data.adder && <th>期望和 / 进位</th>}
                  <th>验证</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={i} className={data.adder && !r.pass ? 'fail' : ''}>
                    {[...r.bits, ...r.results].map((n, j) => (
                      <td key={j}>{fmt(n)}</td>
                    ))}
                    {data.adder && (
                      <td>
                        {r.expected.join(' / ')} {r.pass ? '✓' : '×'}
                      </td>
                    )}
                    <td>
                      <button
                        onClick={() =>
                          select(
                            board.parts.map((p) =>
                              p.kind === 'IN'
                                ? { ...p, value: r.bits[data.ins.indexOf(p)] }
                                : p,
                            ),
                          )
                        }
                      >
                        载入 {r.bits.join('')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

export default function Workbench() {
  const [initial] = useState(restore)
  const [board, update] = useState(initial.draft)
  const [files, save] = useState(initial.files)
  const [name, rename] = useState('我的电路')
  const [past, back] = useState<Board[]>([]),
    [future, forward] = useState<Board[]>([])
  const [picked, pick] = useState(''),
    [wire, mark] = useState(-1),
    [port, arm] = useState<Port | null>(null)
  const [notice, say] = useState(''),
    [playing, play] = useState(false),
    [speed, pace] = useState(800)
  const [offline, fail] = useState(false)
  const [samples, record] = useState<Values[]>(() => [
    evaluate(initial.draft).values,
  ])
  const [zoom, scale] = useState(0.85)
  const [drag, move] = useState<{
    id: string
    x: number
    y: number
    dx: number
    dy: number
  } | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const result = useMemo(() => evaluate(board), [board])
  // Input value changes and clock ticks never require another grid search.
  const [layout, setLayout] = useState(initial.draft)
  const paths = useMemo(() => route(layout), [layout])
  const moving = drag && board.parts.find((p) => p.id === drag.id)
  const flowing = board.parts.map((p) =>
    drag && p === moving ? { ...p, x: drag.x, y: drag.y } : p,
  )
  function wirePath(index: number) {
    const e = board.edges[index]
    if (!drag || !moving || !(e.from === moving.id || e.to === moving.id))
      return paths[index]
    const a = flowing.find((p) => p.id === e.from)!,
      b = flowing.find((p) => p.id === e.to)!
    const start = a.x + width,
      end = b.x
    return (
      'M' +
      start +
      ' ' +
      portY(a, -1) +
      'H' +
      (start + end) / 2 +
      'V' +
      portY(b, e.pin) +
      'H' +
      end
    )
  }
  const [cursor, pointTo] = useState<{ x: number; y: number } | null>(null)
  const source = port && board.parts.find((p) => p.id === port.id)
  function fit() {
    const el = wrap.current!
    const right = Math.max(400, ...board.parts.map((p) => p.x + width + 35))
    const bottom = Math.max(220, ...board.parts.map((p) => p.y + 105))
    scale(Math.min(1.2, el.clientWidth / right, el.clientHeight / bottom))
    el.scrollTo(0, 0)
  }
  const selected = board.parts.find((p) => p.id === picked)
  const clocks = board.parts.some((p) => p.kind === 'CLOCK')
  useEffect(() => {
    document.title = '自由电路实验室 · 计组实验室'
    const w = wrap.current?.clientWidth ?? 900
    scale(
      Math.max(
        0.64,
        Math.min(1, w / 1030, (wrap.current?.clientHeight ?? 500) / 450),
      ),
    )
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify({ draft: board, files }))
    } catch {
      queueMicrotask(() => fail(true))
    }
  }, [board, files])
  function clear() {
    pick('')
    arm(null)
    mark(-1)
    say('')
    move(null)
  }
  function replace(b: Board) {
    setLayout(b)
    update(b)
    record([evaluate(b).values])
    play(false)
    clear()
  }
  function edit(b: Board) {
    back([...past.slice(-49), board])
    forward([])
    replace(b)
  }
  function undo() {
    if (past.length) {
      forward([board, ...future])
      back(past.slice(0, -1))
      replace(past.at(-1)!)
    }
  }
  function redo() {
    if (future.length) {
      back([...past, board])
      forward(future.slice(1))
      replace(future[0])
    }
  }
  function simulate(b: Board) {
    update(b)
    record((s) => [...s.slice(-23), evaluate(b).values])
    forward([])
  }
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => {
      if (document.hidden) play(false)
      else simulate(tick(board))
    }, speed)
    return () => clearTimeout(t)
  }, [playing, board, speed])
  const change = (p: Part) => {
    edit({ ...board, parts: board.parts.map((n) => (n.id === p.id ? p : n)) })
    pick(p.id)
  }
  function drop() {
    if (selected)
      edit({
        parts: board.parts.filter((p) => p !== selected),
        edges: board.edges.filter((e) => e.from !== picked && e.to !== picked),
      })
    else if (wire >= 0)
      edit({ ...board, edges: board.edges.filter((_, i) => i !== wire) })
  }
  function point(x: number, y: number) {
    const rect = svg.current!.getBoundingClientRect()
    return { x: (x - rect.left) / zoom, y: (y - rect.top) / zoom }
  }
  function snap(x: number, y: number) {
    return {
      x: Math.min(canvasW - 140, Math.max(30, Math.round(x / 10) * 10)),
      y: Math.min(canvasH - 100, Math.max(20, Math.round(y / 10) * 10)),
    }
  }
  function add(kind: Kind, coord?: { x: number; y: number }) {
    let spot = coord && snap(coord.x - 55, coord.y - 40)
    const el = wrap.current!
    if (!spot) {
      const spots = []
      for (let y = 30; y < 790; y += 110)
        for (let x = 40; x < 1270; x += 150)
          if (free(x, y, board.parts)) spots.push({ x, y })
      spot = spots.sort(
        (a, b) =>
          Math.hypot(a.x - el.scrollLeft / zoom, a.y - el.scrollTop / zoom) -
          Math.hypot(b.x - el.scrollLeft / zoom, b.y - el.scrollTop / zoom),
      )[0]
    }
    if (!spot || !free(spot.x, spot.y, board.parts)) {
      say('这里没有足够空位，请移开元件或拖到空白区域。')
      return
    }
    let i = 1
    while (board.parts.some((p) => p.name === kind + i)) i++
    const p = {
      id: crypto.randomUUID(),
      name: kind + i,
      kind,
      ...spot,
      width: 1,
      value: 0,
    }
    edit({ ...board, parts: [...board.parts, p] })
    pick(p.id)
    if (!coord)
      el.scrollTo({
        left: Math.max(0, p.x * zoom - el.clientWidth / 2),
        top: Math.max(0, p.y * zoom - el.clientHeight / 2),
      })
  }
  function connect(next: Port) {
    pointTo(null)
    say('')
    mark(-1)
    pick('')
    if (!port) {
      arm(next)
      return
    }
    arm(null)
    if (port.id === next.id && port.pin === next.pin) return
    if (port.pin < 0 === next.pin < 0) {
      say('请从右侧输出端连接到左侧输入端。')
      return
    }
    const [out, input] = port.pin < 0 ? [port, next] : [next, port]
    const e = { from: out.id, to: input.id, pin: input.pin }
    const err = wiringError(board, e)
    if (err) {
      say(err)
      return
    }
    edit({ ...board, edges: [...board.edges, e] })
  }
  function start(e: PointerEvent<SVGGElement>, p: Part) {
    if (e.button !== 0) return
    clear()
    pick(p.id)
    const pt = point(e.clientX, e.clientY)
    e.currentTarget.setPointerCapture(e.pointerId)
    move({ id: p.id, x: p.x, y: p.y, dx: pt.x - p.x, dy: pt.y - p.y })
  }
  function load(b: Board) {
    edit(b)
    wrap.current?.scrollTo(0, 0)
  }
  function saveFile() {
    const key = name.trim()
    if (!key || offline) return
    if (Object.hasOwn(files, key) && !confirm('覆盖已保存的同名电路？')) return
    save({ ...files, [key]: board })
    say('已保存「' + key + '」')
  }
  return (
    <main
      className="bench"
      onKeyDown={(e) => {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement
        )
          return
        if (e.key === 'Escape') clear()
        if (e.key === 'Delete') drop()
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
          e.preventDefault()
          if (e.shiftKey) redo()
          else undo()
        }
      }}
    >
      <header>
        <div>
          <div className="kicker">
            <i />
            CIRCUIT LAB
          </div>
          <h1>自由电路实验室</h1>
          <Link to="/assemble" className="pilot-link">
            综合实验 · 组装 CPU →
          </Link>
        </div>
        <div className="bench-tools">
          <select
            aria-label="载入电路"
            value=""
            onChange={(e) => {
              const k = e.target.value
              if (k.startsWith('file:')) {
                rename(k.slice(5))
                load(files[k.slice(5)])
              } else load(example(k))
            }}
          >
            <option disabled value="">
              新建 / 打开
            </option>
            <option value="empty">空白画布</option>
            <option value="exercise">全加器 · 接线挑战</option>
            <option value="adder">全加器 · 完整示例</option>
            <option value="clock">两级触发器</option>
            {Object.keys(files).map((k) => (
              <option key={k} value={'file:' + k}>
                存档 · {k}
              </option>
            ))}
          </select>
          <input
            aria-label="存档名称"
            maxLength={24}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
          <button
            className="run"
            disabled={offline || !name.trim()}
            onClick={saveFile}
          >
            <Save />
            保存
          </button>
        </div>
      </header>
      <div className="bench-layout">
        <aside className="panel palette">
          <h2>元件库</h2>
          <p>拖到画布或点击添加</p>
          <div>
            {(Object.keys(kinds) as Kind[]).map((k) => (
              <button
                draggable
                key={k}
                onDragStart={(e) =>
                  e.dataTransfer.setData('application/part', k)
                }
                onClick={() => add(k)}
              >
                <b>{k}</b>
                {labels[k]}
              </button>
            ))}
          </div>
        </aside>
        <div className="bench-main">
          <section className="panel editor">
            <div className="bench-tools">
              <button aria-label="撤销" disabled={!past.length} onClick={undo}>
                <Undo2 />
              </button>
              <button
                aria-label="重做"
                disabled={!future.length}
                onClick={redo}
              >
                <Redo2 />
              </button>
              <button
                aria-label="删除所选"
                disabled={!selected && wire < 0}
                onClick={drop}
              >
                <Trash2 />
              </button>
              <button
                aria-label="缩小"
                onClick={() => scale(Math.max(0.35, zoom - 0.1))}
              >
                <Minus />
              </button>
              <button title="适应画布" aria-label="适应画布" onClick={fit}>
                {Math.round(zoom * 100)}%
              </button>
              <button
                aria-label="放大"
                onClick={() => scale(Math.min(1.65, zoom + 0.1))}
              >
                <Plus />
              </button>
              <button
                title="清零时钟和寄存器"
                onClick={() =>
                  replace({
                    ...board,
                    parts: board.parts.map((p) =>
                      sequential(p) || p.kind === 'CLOCK'
                        ? { ...p, value: 0 }
                        : p,
                    ),
                  })
                }
              >
                <RotateCcw />
                复位
              </button>
              <button
                disabled={!clocks || playing || !!result.issues.length}
                onClick={() => simulate(tick(board))}
              >
                <StepForward />
                半拍
              </button>
              <button
                disabled={!clocks || !!result.issues.length}
                className="run"
                onClick={() => play(!playing)}
              >
                {playing ? <Pause /> : <Play />}
                {playing ? '暂停' : '运行时钟'}
              </button>
              <select
                aria-label="半拍时长"
                value={speed}
                onChange={(e) => pace(+e.target.value)}
              >
                <option value="1500">1.5 秒</option>
                <option value="800">0.8 秒</option>
                <option value="300">0.3 秒</option>
              </select>
            </div>
            <div
              ref={wrap}
              className="board-scroll"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const k = e.dataTransfer.getData('application/part')
                if (Object.hasOwn(kinds, k))
                  add(k as Kind, point(e.clientX, e.clientY))
              }}
            >
              <svg
                ref={svg}
                viewBox={'0 0 ' + canvasW + ' ' + canvasH}
                style={{
                  width: canvasW * zoom,
                  height: canvasH * zoom,
                  backgroundSize: 20 * zoom + 'px ' + 20 * zoom + 'px',
                }}
                aria-label="电路画布"
                onPointerMove={(e) => {
                  if (port && e.pointerType === 'mouse')
                    pointTo(point(e.clientX, e.clientY))
                }}
                onPointerLeave={() => pointTo(null)}
                onPointerDown={(e) => {
                  if (e.target === svg.current) clear()
                }}
              >
                {board.edges.map((e, i) => (
                  <g
                    key={e.to + e.pin}
                    className={
                      'trace ' +
                      (wire === i
                        ? 'focus'
                        : result.values[e.from] === undefined
                          ? 'unknown'
                          : result.values[e.from]
                            ? 'on'
                            : '')
                    }
                    onClick={() => {
                      clear()
                      mark(i)
                    }}
                  >
                    <path d={wirePath(i)} className="insulation" />
                    <path d={wirePath(i)} className="conductor" />
                    <path d={wirePath(i)} className="hit" />
                  </g>
                ))}
                {flowing
                  .filter(
                    (p) =>
                      board.edges.filter((e) => e.from === p.id).length > 1,
                  )
                  .map((p) => (
                    <circle
                      key={p.id}
                      cx={p.x + width + 20}
                      cy={portY(p, -1)}
                      r="4"
                      pointerEvents="none"
                      fill={result.values[p.id] ? '#087655' : '#6f897e'}
                    />
                  ))}
                {source && port && cursor && (
                  <path
                    pointerEvents="none"
                    d={
                      'M' +
                      (source.x + (port.pin < 0 ? width : 0)) +
                      ' ' +
                      portY(source, port.pin) +
                      'H' +
                      cursor.x +
                      'V' +
                      cursor.y
                    }
                    fill="none"
                    stroke="#5066d1"
                    strokeDasharray="6 5"
                    strokeWidth="2"
                  />
                )}
                {board.parts.map((p) => {
                  const value = result.values[p.id]
                  const active = drag?.id === p.id ? drag : p
                  const input = p.kind === 'IN'
                  const toggle = () =>
                    simulate({
                      ...board,
                      parts: board.parts.map((n) =>
                        n === p
                          ? {
                              ...p,
                              value:
                                p.width === 1
                                  ? 1 - p.value
                                  : ((p.value + 1) & mask(p.width)) >>> 0,
                            }
                          : n,
                      ),
                    })
                  return (
                    <g
                      key={p.id}
                      className={
                        'part ' +
                        (picked === p.id ? 'picked ' : '') +
                        (value ? 'lit ' : '') +
                        (active === drag &&
                        !free(
                          active.x,
                          active.y,
                          board.parts.filter((n) => n !== p),
                        )
                          ? 'blocked'
                          : '')
                      }
                      transform={'translate(' + active.x + ' ' + active.y + ')'}
                    >
                      <g
                        className="handle"
                        role="button"
                        tabIndex={0}
                        aria-label={'选择 ' + p.name}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            clear()
                            pick(p.id)
                          }
                        }}
                        onPointerDown={(e) => start(e, p)}
                        onPointerMove={(e) => {
                          if (drag?.id === p.id) {
                            const pt = point(e.clientX, e.clientY)
                            move({
                              ...drag,
                              ...snap(pt.x - drag.dx, pt.y - drag.dy),
                            })
                          }
                        }}
                        onPointerCancel={() => move(null)}
                        onPointerUp={() => {
                          move(null)
                          if (
                            drag?.id !== p.id ||
                            (drag.x === p.x && drag.y === p.y)
                          )
                            return
                          if (
                            free(
                              drag.x,
                              drag.y,
                              board.parts.filter((n) => n !== p),
                            )
                          )
                            change({ ...p, x: drag.x, y: drag.y })
                          else say('元件间距过小，已回到原位。')
                        }}
                      >
                        <rect
                          className="case"
                          width={width}
                          height="80"
                          rx="10"
                        />
                        <text
                          x="55"
                          y="20"
                          className="part-name"
                          textLength={p.name.length > 8 ? 87 : undefined}
                          lengthAdjust="spacingAndGlyphs"
                        >
                          {p.name}
                        </text>
                        <text x="59" y="43" className="part-kind">
                          {p.kind}
                        </text>
                        {ports(p).map((n, i) => (
                          <text
                            key={n}
                            x="12"
                            y={portY(p, i) - p.y + 4}
                            className="pin-name"
                          >
                            {n}
                          </text>
                        ))}
                      </g>
                      <g
                        className={'value ' + (input ? 'toggle' : '')}
                        role={input ? 'button' : undefined}
                        tabIndex={input ? 0 : undefined}
                        aria-label={input ? '切换 ' + p.name : undefined}
                        onClick={() => {
                          if (input) toggle()
                          else {
                            clear()
                            pick(p.id)
                          }
                        }}
                        onKeyDown={(e) => {
                          if (input && e.key === 'Enter') toggle()
                        }}
                      >
                        <rect x="27" y="50" width="76" height="24" rx="7" />
                        <text
                          x="65"
                          y="67"
                          style={{ fontSize: p.width > 8 ? 11 : 15 }}
                        >
                          {fmt(value)}
                        </text>
                      </g>
                      {[
                        ...ports(p).map((_, i) => i),
                        ...(p.kind === 'OUT' ? [] : [-1]),
                      ].map((i) => {
                        const label =
                          p.name + ' ' + (i === -1 ? '输出' : ports(p)[i])
                        const act = () => connect({ id: p.id, pin: i })
                        return (
                          <g
                            key={i}
                            transform={
                              'translate(' +
                              (i === -1 ? width : 0) +
                              ' ' +
                              (portY(p, i) - p.y) +
                              ')'
                            }
                            className={
                              'terminal ' +
                              (port?.id === p.id && port.pin === i
                                ? 'armed'
                                : i === -1
                                  ? 'source'
                                  : board.edges.some(
                                        (e) => e.to === p.id && e.pin === i,
                                      )
                                    ? 'linked'
                                    : 'missing')
                            }
                            role="button"
                            aria-label={label}
                            tabIndex={0}
                            onClick={act}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') act()
                            }}
                          >
                            <title>
                              {label} · {i === -1 ? p.width : widthAt(p, i)} 位
                            </title>
                            <circle r="10" fill="transparent" />
                            <circle className="pin" r="6" />
                          </g>
                        )
                      })}
                    </g>
                  )
                })}
              </svg>
            </div>
            <div className="board-info" role="status">
              {offline
                ? '存储不可用，本次电路仅在内存中保留。'
                : notice ||
                  (port
                    ? '已选 ' +
                      board.parts.find((p) => p.id === port.id)?.name +
                      ' · ' +
                      (port.pin === -1 ? '输出' : ports(source!)[port.pin]) +
                      '，请点击另一端。Esc 取消。'
                    : '先点右侧输出，再点左侧输入。点击 IN 数值切换信号。点击百分比查看全图。')}
              <small>
                {board.parts.length} 个元件 · {board.edges.length} 条线
              </small>
            </div>
          </section>
          <section className="panel bench-tools inspector">
            {selected ? (
              <>
                <b>{labels[selected.kind]}</b>
                <label>
                  名称{' '}
                  <input
                    maxLength={10}
                    value={selected.name}
                    onChange={(e) =>
                      change({ ...selected, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  位宽{' '}
                  <select
                    value={selected.width}
                    disabled={
                      selected.kind === 'CLOCK' || selected.kind === 'DFF'
                    }
                    onChange={(e) => {
                      const w = +e.target.value
                      const candidate = {
                        ...selected,
                        width: w,
                        value: Math.min(selected.value, mask(w)),
                      }
                      const parts = board.parts.map((p) =>
                        p === selected ? candidate : p,
                      )
                      if (
                        board.edges.some(
                          (edge) =>
                            parts.find((p) => p.id === edge.from)!.width !==
                            widthAt(
                              parts.find((p) => p.id === edge.to)!,
                              edge.pin,
                            ),
                        )
                      ) {
                        say('位宽不符，请先断开相关导线。')
                        return
                      }
                      change(candidate)
                    }}
                  >
                    {[1, 4, 8, 16, 32].map((w) => (
                      <option key={w}>{w}</option>
                    ))}
                  </select>
                </label>
                {selected.kind === 'IN' && (
                  <label>
                    输入值{' '}
                    <input
                      type="number"
                      min="0"
                      max={mask(selected.width)}
                      value={selected.value}
                      onChange={(e) =>
                        simulate({
                          ...board,
                          parts: board.parts.map((p) =>
                            p === selected
                              ? {
                                  ...p,
                                  value: Math.min(
                                    mask(p.width),
                                    Math.max(0, Math.trunc(+e.target.value)),
                                  ),
                                }
                              : p,
                          ),
                        })
                      }
                    />
                  </label>
                )}
                {ports(selected).map((pin, i) => {
                  const link = board.edges.find(
                    (e) => e.to === selected.id && e.pin === i,
                  )
                  const source = board.parts.find((n) => n.id === link?.from)
                  return (
                    <span key={pin}>
                      {pin} ←{' '}
                      {source
                        ? source.name +
                          ' (' +
                          fmt(result.values[source.id]) +
                          ')'
                        : '未连接'}
                    </span>
                  )
                })}
                <strong>当前值 {fmt(result.values[selected.id])}</strong>
              </>
            ) : wire >= 0 ? (
              <>
                <b>
                  {
                    board.parts.find((p) => p.id === board.edges[wire].from)
                      ?.name
                  }{' '}
                  →{' '}
                  {board.parts.find((p) => p.id === board.edges[wire].to)?.name}{' '}
                  ·{' '}
                  {
                    ports(
                      board.parts.find((p) => p.id === board.edges[wire].to)!,
                    )[board.edges[wire].pin]
                  }
                </b>
                <button onClick={drop}>断开所选导线</button>
              </>
            ) : (
              <span>
                选中元件可修改名称和位宽。绿色表示非零，橙色端口需要接线。
              </span>
            )}
          </section>
          {result.issues.length > 0 && (
            <div className="bench-tools faults">
              <b>发现 {result.issues.length} 个问题</b>
              {result.issues.map((issue, i) => (
                <button
                  key={i}
                  onClick={() => {
                    clear()
                    pick(issue.id)
                    const p = board.parts.find((n) => n.id === issue.id)!
                    wrap.current?.scrollTo(p.x * zoom - 60, p.y * zoom - 80)
                  }}
                >
                  {issue.text}
                </button>
              ))}
            </div>
          )}
          <Analysis
            board={board}
            samples={samples}
            probe={picked || board.edges[wire]?.from}
            select={(parts) => simulate({ ...board, parts })}
          />
          <details className="panel instructions">
            <summary>实验指南 · 全加器与时钟采样</summary>
            <p>
              圆点表示分支，交叉留白表示不相连。打开接线挑战。用 XOR 得到 P = A
              ⊕ B，再用 XOR 得到 Sum = P ⊕ Cin。分别用 AND 求 G = A·B 和 H =
              P·Cin，最后 Cout = G + H（逻辑或）。接好后切换到真值表验证。
            </p>
            <p>
              打开两级触发器示例。点击半拍让时钟从 0 变成 1，再修改
              D。观察下一个上升沿前后 Q1 和 Q2 的区别。REG 还要求 WE 为
              1。所有时钟同时翻转。
            </p>
            <p>
              多位门逐位运算，ADD
              只保留指定位宽的低位。组合逻辑按稳态求值，波形横轴按操作采样。接线或修改元件后波形重新开始。当前画布自动保存在本浏览器。
            </p>
            <Link to="/chapter/5#full-adder">回到全加器原理 →</Link>
          </details>
        </div>
      </div>
    </main>
  )
}

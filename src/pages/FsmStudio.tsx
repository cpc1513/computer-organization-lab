import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import {
  Undo2,
  Redo2,
  Plus,
  Play,
  Pause,
  RotateCcw,
  StepForward,
} from 'lucide-react'
import {
  bits,
  rows,
  choices,
  preset,
  removeNode,
  node,
  step,
  validate,
  verifyDesign,
  encode,
  type Design,
  type Frame,
  type Mode,
} from '../simulation/fsm'
import {
  Compare,
  Equations,
  Options,
  TransitionTable,
  Waveforms,
} from './FsmAnalysis'
import { FsmGraph } from './FsmGraph'
import './fsm-studio.css'

const storage = 'co-fsm-v1'
const samples = {
  traffic: '双路交通灯',
  moore: '01 检测 · Moore',
  mealy: '01 检测 · Mealy',
  empty: '空白设计',
}
const pattern = (n: number): string[] =>
  n ? ['0', '1', '-'].flatMap((v) => pattern(n - 1).map((s) => v + s)) : ['']
const resize = (s: string, w: number) => s.padStart(w, '0').slice(-w)
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage) ?? 'null')
    if (saved?.d?.nodes && saved.d.arcs)
      return saved as { d: Design; hot: boolean; sequence: string }
  } catch {
    /* browser storage unavailable */
  }
  return { d: preset('traffic'), hot: false, sequence: '11 01 01 01 00 00' }
}
const tabs = ['状态转移表', '编码与逻辑电路', '采样波形', 'Moore / Mealy 对照']
export default function FsmStudio() {
  const [initial] = useState(read)
  const [d, set] = useState(initial.d),
    [hot, encoding] = useState(initial.hot)
  const [sequence, write] = useState(initial.sequence),
    [playing, play] = useState(false)
  const [q, state] = useState(d.start),
    [x, input] = useState(bits(0, d.inputs)),
    [log, record] = useState<Frame[]>([])
  const [selected, pick] = useState(d.nodes.length ? d.start : -1),
    [edge, mark] = useState(-1),
    [source, connect] = useState(-1)
  const [tab, show] = useState(0),
    [notice, tell] = useState(''),
    [offline, fail] = useState(false)
  const [past, back] = useState<Design[]>([]),
    [future, ahead] = useState<Design[]>([])
  const [cursor, seek] = useState(0),
    [compare, compareWith] = useState('01011001')
  const [task, taskSet] = useState('traffic')
  const [check, checking] = useState(false)
  const report = check ? verifyDesign(d, preset(task)) : null
  const active = d.nodes[selected],
    arc = d.arcs[edge]
  const errors = validate(d)
  const next = step(d, q, x)
  const seq = sequence.replace(/\s/g, '')
  const valid =
    /^[01]+$/.test(seq) &&
    seq.length % d.inputs === 0 &&
    seq.length <= 64 * d.inputs
  const tokens = valid ? seq.match(new RegExp('.{' + d.inputs + '}', 'g'))! : []
  useEffect(() => {
    document.title = 'FSM 设计工作台 · 计组实验室'
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(storage, JSON.stringify({ d, hot, sequence }))
    } catch {
      queueMicrotask(() => fail(true))
    }
  }, [d, hot, sequence])
  function reset(target = d.start) {
    state(target)
    record([])
    seek(0)
    play(false)
  }
  function replace(v: Design) {
    checking(false)
    set(v)
    reset(v.start)
    pick(v.nodes.length ? v.start : -1)
    mark(-1)
    connect(-1)
    tell('')
    if (v.inputs !== d.inputs) input(bits(0, v.inputs))
  }
  function edit(v: Design, s = -1, e = -1) {
    back([...past.slice(-49), d])
    ahead([])
    replace(v)
    pick(s)
    mark(e)
  }
  function choose(i: number) {
    if (source >= 0) {
      const patterns = pattern(d.inputs)
      const when =
        patterns.find(
          (t) =>
            !t.includes('-') &&
            !d.arcs.some(
              (a) =>
                a.from === source &&
                [...a.when].every((v, j) => v === '-' || v === t[j]),
            ),
        ) ?? patterns[0]
      edit(
        {
          ...d,
          arcs: [
            ...d.arcs,
            { from: source, to: i, when, out: bits(0, d.outputs) },
          ],
        },
        -1,
        d.arcs.length,
      )
    } else {
      pick(i)
      mark(-1)
      tell('')
    }
  }
  function updateArc(patch: Partial<typeof arc>) {
    edit(
      { ...d, arcs: d.arcs.map((a) => (a === arc ? { ...a, ...patch } : a)) },
      -1,
      edge,
    )
  }
  function updateNode(patch: Partial<typeof active>) {
    edit(
      {
        ...d,
        nodes: d.nodes.map((n) => (n === active ? { ...n, ...patch } : n)),
      },
      selected,
    )
  }
  function place(i: number, x: number, y: number) {
    if (i === 8) {
      tell('当前画布最多放置 8 个状态。')
      return
    }
    const px = Math.min(640, Math.max(140, Math.round(x / 5) * 5)),
      py = Math.min(390, Math.max(85, Math.round(y / 5) * 5))
    if (
      d.nodes.some((n, j) => i !== j && Math.hypot(n.x - px, n.y - py) < 118)
    ) {
      tell('状态间距过近，请双击更远的空白处。')
      return
    }
    if (i === d.nodes.length) {
      let id = i
      while (d.nodes.some((n) => n.name === 'S' + id)) id++
      edit(
        { ...d, nodes: [...d.nodes, node(id, px, py, bits(0, d.outputs))] },
        i,
      )
    } else {
      back([...past.slice(-49), d])
      ahead([])
      set({
        ...d,
        nodes: d.nodes.map((n, j) => (i === j ? { ...n, x: px, y: py } : n)),
      })
      tell('')
    }
  }
  function add() {
    for (const y of [110, 355, 230])
      for (const x of [165, 610, 390, 285, 490]) {
        if (d.nodes.every((n) => Math.hypot(n.x - x, n.y - y) >= 118))
          return place(d.nodes.length, x, y)
      }
    tell('请拖开已有状态，再双击空白处添加。')
  }
  function changeInputs(n: number) {
    if (d.arcs.length && !confirm('改变输入位数需要清空转移。可用撤销恢复。'))
      return
    edit({ ...d, inputs: n, arcs: [] }, d.start)
    write(n === 1 ? '01011001' : '00 01 10 11')
  }
  function changeOutputs(n: number) {
    edit(
      {
        ...d,
        outputs: n,
        nodes: d.nodes.map((s) => ({ ...s, out: resize(s.out, n) })),
        arcs: d.arcs.map((a) => ({ ...a, out: resize(a.out, n) })),
      },
      d.start,
    )
  }
  function advance(f: Frame) {
    record([...log, f])
    state(f.to)
  }
  useEffect(() => {
    if (!playing) return
    const value = tokens[cursor]
    if (x !== value) {
      const settle = setTimeout(() => input(value), 530)
      return () => clearTimeout(settle)
    }
    const timer = setTimeout(() => {
      const f = step(d, q, value)
      if (!f) {
        play(false)
        return
      }
      input(value)
      advance(f)
      seek(cursor + 1)
      if (cursor + 1 === tokens.length) play(false)
    }, 1050)
    return () => clearTimeout(timer)
  })
  const prev = log.at(-1)
  function run() {
    if (playing) {
      play(false)
      return
    }
    if (!cursor || cursor >= tokens.length) {
      reset()
      input(tokens[0])
    }
    play(true)
    show(2)
  }
  return (
    <main className="studio">
      <header>
        <div>
          <div className="kicker">
            <i />
            STATE MACHINE
          </div>
          <h1>FSM 设计工作台</h1>
        </div>
        <div className="fs-tools">
          <select
            aria-label="载入设计"
            value=""
            onChange={(ev) => {
              const k = ev.target.value
              if (k !== 'empty') taskSet(k)
              const v = preset(k)
              edit(v, v.nodes.length ? 0 : -1)
              input(bits(0, v.inputs))
              write(k === 'traffic' ? '11 01 01 01 00 00' : '01011001')
              show(0)
            }}
          >
            <option value="" disabled>
              新建 / 示例
            </option>
            {Object.entries(samples).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <button
            aria-label="撤销"
            disabled={!past.length}
            onClick={() => {
              ahead([d, ...future])
              back(past.slice(0, -1))
              replace(past.at(-1)!)
            }}
          >
            <Undo2 />
          </button>
          <button
            aria-label="重做"
            disabled={!future.length}
            onClick={() => {
              back([...past, d])
              ahead(future.slice(1))
              replace(future[0])
            }}
          >
            <Redo2 />
          </button>
          <Link to="/chapter/3#fsm">回到教材 ↗</Link>
        </div>
      </header>
      <details className="panel assignment">
        <summary>设计练习 · 看题目，搭电路，验证所有可达转移</summary>
        <div className="fs-tools">
          {Object.entries(samples)
            .filter(([id]) => id !== 'empty')
            .map(([id, name]) => (
              <button
                key={id}
                aria-pressed={id === task}
                onClick={() => {
                  taskSet(id)
                  checking(false)
                }}
              >
                {name}
              </button>
            ))}
        </div>
        <p>
          {task === 'traffic'
            ? 'Moore，2 位输入 TA、TB，4 位输出依次表示 A、B 灯。绿、黄、红编码为 00、01、10。初始 A 绿 B 红。绿灯道路有车就保持，无车则黄灯一拍，再交换放行方向。'
            : (task === 'moore'
                ? 'Moore，在读完 1 的时钟沿后输出 1。'
                : 'Mealy，若上次读到 0，当前给 1，在采样沿前输出 1。') +
              '用一位输入和一位输出检测连续的 01，未匹配时输出 0。复位时没有输入历史。'}
        </p>
        <div className="fs-tools">
          <button
            onClick={() => {
              const v = { ...preset(task), nodes: [], arcs: [] }
              edit(v)
              write(task === 'traffic' ? '11 01 01 01 00 00' : '01011001')
            }}
          >
            从空白开始
          </button>
          <button className="primary-fs" onClick={() => checking(true)}>
            验证当前设计
          </button>
        </div>
        {report && (
          <p role="status">
            {report.message}
            {report.example && (
              <button
                onClick={() => {
                  reset()
                  write(report.example!)
                  input(report.example!.split(' ')[0])
                }}
              >
                载入反例 {report.example}
              </button>
            )}
          </p>
        )}
      </details>
      <div className="fs-layout">
        <section className="panel fs-canvas">
          <div className="fs-tools">
            <button className="primary-fs" onClick={add}>
              <Plus />
              添加状态
            </button>
            <button
              disabled={!active && source < 0}
              aria-pressed={source >= 0}
              onClick={() => connect(source < 0 ? selected : -1)}
            >
              {source < 0 ? '连接转移' : '取消连线'}
            </button>
            <span>
              {source >= 0
                ? '请选择目标，点击原状态可画自环。'
                : '拖动圆圈布局，点箭头或条件修改转移。'}
            </span>
          </div>
          <div className="fsm-over">
            <FsmGraph
              {...{
                d,
                q,
                hot,
                selected,
                edge,
                source,
                next,
                last: prev,
                beat: log.length,
                choose,
              }}
              selectEdge={(i) => {
                pick(-1)
                mark(i)
                connect(-1)
              }}
              move={place}
              add={(x, y) => place(d.nodes.length, x, y)}
            />
          </div>
          <div className="fs-tools">
            <h2>时钟仿真</h2>
            {[...x].map((v, i) => (
              <button
                key={i}
                disabled={playing}
                aria-pressed={v === '1'}
                onClick={() => {
                  input(x.slice(0, i) + (1 - Number(v)) + x.slice(i + 1))
                  seek(0)
                }}
              >
                X{d.inputs - 1 - i} = {v}
              </button>
            ))}
            <button
              className="primary-fs"
              disabled={!next || playing || !!errors.length}
              onClick={() => {
                if (next) advance(next)
                seek(0)
              }}
            >
              <StepForward />
              单步 ↑
            </button>
            <button onClick={() => reset()}>
              <RotateCcw />
              复位
            </button>
          </div>
          <div className="fs-live" aria-live="polite">
            <b>
              现态 {d.nodes[q]?.name ?? '—'} → 次态{' '}
              {next ? d.nodes[next.to].name : '—'}
            </b>
            <span>
              X = {x} Y = {next?.before ?? '—'}
            </span>
            {prev && (
              <span>
                上一拍 {d.nodes[prev.q].name} → {d.nodes[prev.to].name} · 输出{' '}
                {prev.before} → {prev.after}
              </span>
            )}
          </div>
          <div className="fs-legend">
            <span>● 当前状态</span>
            <span>⇢ 选中路径</span>
            <span>◌ 编辑对象</span>
            <span>{offline ? '存储不可用，刷新后将丢失' : '本机自动保存'}</span>
          </div>
          {notice && <p role="status">{notice}</p>}
        </section>
        <aside className="panel fs-settings">
          <h2>设计参数</h2>
          <div className="fs-tools">
            {(['Moore', 'Mealy'] as Mode[]).map((mode) => (
              <button
                key={mode}
                aria-pressed={d.mode === mode}
                onClick={() => {
                  if (mode !== d.mode) edit({ ...d, mode }, d.start)
                }}
              >
                {mode}
              </button>
            ))}
          </div>
          <p>
            {d.mode === 'Moore'
              ? '输出写在状态内，只由现态决定。'
              : '转移标为输入 / 输出。输入变化时，输出可以在时钟沿之前改变。'}
          </p>
          <div className="fs-tools">
            <label>
              输入{' '}
              <select
                aria-label="输入位数"
                value={d.inputs}
                onChange={(e) => changeInputs(+e.target.value)}
              >
                <option value={1}>1 位</option>
                <option value={2}>2 位</option>
              </select>
            </label>
            <label>
              输出{' '}
              <select
                aria-label="输出位数"
                value={d.outputs}
                onChange={(e) => changeOutputs(+e.target.value)}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} 位
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            状态编码{' '}
            <select
              value={Number(hot)}
              onChange={(e) => encoding(!!+e.target.value)}
            >
              <option value="0">二进制</option>
              <option value="1">独热编码</option>
            </select>
          </label>
          <hr />
          {active ? (
            <>
              <h2>编辑状态 · {encode(d, selected, hot)}</h2>
              <label>
                名称{' '}
                <input
                  maxLength={5}
                  value={active.name}
                  onChange={(e) => updateNode({ name: e.target.value })}
                />
              </label>
              {d.mode === 'Moore' && (
                <label>
                  输出 Y{' '}
                  <select
                    value={active.out}
                    onChange={(e) => updateNode({ out: e.target.value })}
                  >
                    {choices(d.outputs).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="fs-tools">
                <button
                  disabled={d.start === selected}
                  onClick={() => edit({ ...d, start: selected }, selected)}
                >
                  {d.start === selected ? '当前初态' : '设为初态'}
                </button>
                <button
                  className="danger"
                  onClick={() => edit(removeNode(d, selected))}
                >
                  删除状态
                </button>
              </div>
            </>
          ) : arc ? (
            <>
              <h2>编辑转移</h2>
              <label>
                起点{' '}
                <select
                  value={arc.from}
                  onChange={(e) => updateArc({ from: +e.target.value })}
                >
                  <Options d={d} />
                </select>
              </label>
              <label>
                终点{' '}
                <select
                  value={arc.to}
                  onChange={(e) => updateArc({ to: +e.target.value })}
                >
                  <Options d={d} />
                </select>
              </label>
              <label>
                输入条件{' '}
                <select
                  value={arc.when}
                  onChange={(e) => updateArc({ when: e.target.value })}
                >
                  {pattern(d.inputs).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              {d.mode === 'Mealy' && (
                <label>
                  弧上输出{' '}
                  <select
                    value={arc.out}
                    onChange={(e) => updateArc({ out: e.target.value })}
                  >
                    {choices(d.outputs).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )}
              <button
                className="danger"
                onClick={() =>
                  edit(
                    { ...d, arcs: d.arcs.filter((a) => a !== arc) },
                    arc.from,
                  )
                }
              >
                删除转移
              </button>
            </>
          ) : (
            <p>选择一个状态，点击「连接转移」，再点目标状态。</p>
          )}
          <p>
            条件中的 –
            表示该位可取任意值。修改逻辑后从初态开始，切换类型时分别保留状态和弧上的输出。
          </p>
          <hr />
          <h2>设计检查</h2>
          {errors.length ? (
            <div className="fs-errors">
              {errors.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </div>
          ) : (
            <b className="good">
              ✓ {d.nodes.length} 个状态 · {rows(d).length} 组输入均有唯一转移
            </b>
          )}
        </aside>
      </div>
      <section className="panel fs-sim">
        <h2>序列仿真</h2>
        {d.outputs === 4 && d.inputs === 2 && (
          <p>
            交通灯示例中，X1 对应 TA，X0 对应 TB。Y 的高两位和低两位分别表示
            A、B 两路灯色，00 绿、01 黄、10 红。
          </p>
        )}
        <div className="fs-tools">
          <label>
            输入序列{' '}
            <input
              aria-label="输入序列"
              maxLength={200}
              disabled={playing}
              value={sequence}
              onChange={(e) => {
                write(e.target.value)
                seek(0)
              }}
            />
          </label>
          <button disabled={!valid || !!errors.length} onClick={run}>
            {playing ? <Pause /> : <Play />}
            {playing
              ? '暂停'
              : cursor && cursor < tokens.length
                ? '继续序列'
                : '从初态运行'}
          </button>
          <span>
            {valid
              ? cursor + ' / ' + tokens.length + ' 拍'
              : '请输入 1–64 组二进制数，每组 ' + d.inputs + ' 位。'}
          </span>
        </div>
      </section>
      <section className="panel fs-panel">
        <div className="fs-tools">
          {tabs.map((t, i) => (
            <button key={t} aria-pressed={tab === i} onClick={() => show(i)}>
              {t}
            </button>
          ))}
        </div>
        {tab === 0 && (
          <TransitionTable
            {...{ d, hot, q, x }}
            update={(v) => edit(v)}
            inspect={(i, v) => {
              reset(i)
              input(v)
              pick(i)
              mark(-1)
              connect(-1)
            }}
          />
        )}
        {tab === 1 && <Equations {...{ d, hot, q, x }} />}
        {tab === 2 && <Waveforms {...{ d, log, hot }} />}
        {tab === 3 && (
          <>
            <label>
              对照输入{' '}
              <input
                value={compare}
                onChange={(e) => compareWith(e.target.value)}
              />
            </label>
            <Compare sequence={compare} />
          </>
        )}
      </section>
    </main>
  )
}

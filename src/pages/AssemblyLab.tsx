import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { Undo2, Redo2, Play, Pause, StepForward, StepBack } from 'lucide-react'
import { samples, initial, key } from '../simulation/programSource'
import {
  compile,
  hex,
  reg,
  Diagnostic,
  DATA,
  type Program,
} from '../simulation/teachingC'
import {
  standardDesign,
  standard,
  groups,
  controls,
  check,
  pins,
  names,
  sources,
  compareProgram,
  type Pin,
  type Design,
  type Signal,
  type Comparison,
} from '../simulation/assembled'
import { BitView, Encoding } from './CpuViews'
import AssemblyBoard from './AssemblyBoard'
import './program.css'
import './assembly.css'
const hints: Record<Pin, string> = {
  fetch: '指令存储器按当前 PC 取出一个 32 位字。',
  decode: '控制器从指令中提取操作码、功能码和立即数。',
  read: '寄存器编号来自指令中的 rs、rt、rd 字段。',
  lhs: 'ALU 的第一个操作数取自寄存器堆读口 A。',
  b0: '寄存器运算从第二个读口取值。',
  b1: '加载和存储时用扩展后的偏移。',
  rhs: 'ALU 第二个操作数由选择器送出。',
  address: '访存的有效地址由 ALU 计算。',
  store: '存储指令把 rt 中的数据写入内存。',
  w0: '算术指令需要将执行结果写回寄存器。',
  w1: '加载指令需要写回存储器读出的数据。',
  wd: '由写回选择器提供写入值，写使能决定是否提交。',
  test: '比较两个数是否相等，可以检查差值是否为零。',
  base: '顺序地址和分支目标都从当前 PC 开始计算。',
  pcIn: '时钟沿把选定的下一地址送入 PC。',
}
const localKey = 'co-assembled-v1'
function restore(): Design {
  try {
    const d = JSON.parse(localStorage.getItem(localKey) ?? 'null') as Design
    if (
      d?.rules?.length === groups.length &&
      d.rules.every((r) => /^[01]{9}[F+-]$/.test(r)) &&
      d.net &&
      Object.values(d.net).every((s) => sources.includes(s))
    )
      return d
  } catch {
    /* start with standard wiring */
  }
  return standardDesign()
}
const help = [
  '0 选择寄存器 B，1 选择立即数',
  '0 写 rt，1 写 rd',
  '允许写寄存器',
  '读取数据存储器',
  '写入数据存储器',
  '0 选写回端 0，1 选写回端 1',
  '允许条件分支',
  '0 相等跳转，1 不等跳转',
  '更新乘除结果寄存器',
  'F 按功能译码，+ 强制加，− 强制减',
]
type Trace = { program: Program; steps: Comparison[] }
export default function AssemblyLab() {
  const [zoom, scale] = useState(false)
  function details(i: number) {
    view(i)
    requestAnimationFrame(() =>
      document
        .querySelector('.asm-details')
        ?.scrollIntoView({ block: 'start' }),
    )
  }
  const [design, setDesign] = useState(restore),
    [code, edit] = useState(initial)
  const [past, undo] = useState<Design[]>([]),
    [future, redo] = useState<Design[]>([])
  const [port, pick] = useState<Pin | null>(null),
    [source, select] = useState<Signal | null>(null)
  const [trace, setTrace] = useState<Trace | null>(null),
    [at, seek] = useState(0),
    [playing, play] = useState(false)
  const [message, tell] = useState(''),
    [panel, view] = useState(0),
    [offline, warn] = useState(false)
  const { net, rules } = design
  const issues = check(net)
  const total = trace?.steps.length ?? 0
  const row = trace?.steps[at],
    s = row?.actual,
    f = row?.reference
  const ready = !issues.length
  const state = s?.post
  const complete = !!row && at === total - 1 && !row.fault
  const last = trace?.steps.at(-1)
  useEffect(() => {
    document.title = '组装 CPU · 计组实验室'
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(localKey, JSON.stringify(design))
      localStorage.setItem(key, code)
    } catch {
      queueMicrotask(() => warn(true))
    }
  }, [design, code])
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (at + 1 >= total - 1) play(false)
      seek(Math.min(total - 1, at + 1))
    }, 600)
    return () => clearTimeout(timer)
  }, [playing, at, total])
  function clear() {
    play(false)
    seek(0)
    setTrace(null)
    tell('')
  }
  function replace(d: Design) {
    clear()
    pick(null)
    select(null)
    setDesign(d)
  }
  function commit(d: Design) {
    undo([...past.slice(-49), design])
    redo([])
    replace(d)
  }
  function attach(k: Pin, v: Signal) {
    if (net[k] === v) {
      pick(null)
      select(null)
      return
    }
    const next = { ...net, [k]: v }
    const issue = check(next).find((t) => !t.startsWith('悬空'))
    if (issue) {
      tell(issue)
      return
    }
    commit({ ...design, net: next })
  }
  function choose(k: Pin) {
    tell('')
    if (source) attach(k, source)
    else pick(port === k ? null : k)
  }
  function send(v: Signal) {
    tell('')
    if (port) attach(port, v)
    else select(source === v ? null : v)
  }
  function run(all: boolean) {
    clear()
    if (!ready) {
      tell('请先补全连线。')
      return
    }
    try {
      const program = compile(code)
      const steps = compareProgram(program, design)
      setTrace({ program, steps })
      seek(all ? steps.length - 1 : 0)
      view(0)
    } catch (err) {
      tell(
        err instanceof Diagnostic
          ? 'C 第 ' + err.line + ' 行 · ' + err.message
          : (err as Error).message,
      )
    }
  }
  function go(i: number) {
    play(false)
    seek(i)
  }
  return (
    <main className="program assembly">
      <header>
        <div>
          <div className="kicker">
            <i />
            CPU BUILDER
          </div>
          <h1>组装单周期 CPU</h1>
        </div>
        <div className="sim-tools">
          <Link to="/program">C 程序实验室 ↗</Link>
          <Link to="/circuit">自由电路 ↗</Link>
          <button
            disabled={!past.length}
            aria-label="撤销"
            onClick={() => {
              redo([design, ...future])
              undo(past.slice(0, -1))
              replace(past.at(-1)!)
            }}
          >
            <Undo2 />
          </button>
          <button
            disabled={!future.length}
            aria-label="重做"
            onClick={() => {
              undo([...past, design])
              redo(future.slice(1))
              replace(future[0])
            }}
          >
            <Redo2 />
          </button>
        </div>
      </header>
      <div className="assembly-grid">
        <section className={'panel processor' + (zoom ? ' zoom-board' : '')}>
          <div className="sim-tools">
            <b>
              数据通路 · {Object.keys(net).length} / {pins.length}
            </b>
            <button onClick={() => scale(!zoom)}>
              {zoom ? '适合宽度' : '放大接线'}
            </button>
            <button onClick={() => commit({ ...design, net: {} })}>
              从空线开始
            </button>
            <button onClick={() => commit(standardDesign())}>
              恢复标准 CPU
            </button>
            <button aria-pressed={panel === 1} onClick={() => details(1)}>
              接线表
            </button>
            <button aria-pressed={panel === 2} onClick={() => details(2)}>
              控制器
            </button>
          </div>
          <AssemblyBoard {...{ net, row, port, source, choose, send }} />
          <div className="port-info" role="status">
            {message ||
              (port
                ? names[port] +
                  ' ← ' +
                  (net[port] ?? '未连接') +
                  '。选择绿色输出端，或下拉选择信号。'
                : source
                  ? '已选 ' + source + '，点击空心输入端完成连接。'
                  : '点击实心输出端和空心输入端连线，蓝色虚线表示控制信号。')}
            {port && (
              <div className="sim-tools">
                <select
                  aria-label="信号来源"
                  value={net[port] ?? ''}
                  onChange={(e) => attach(port, e.target.value as Signal)}
                >
                  <option disabled value="">
                    选择来源
                  </option>
                  {sources.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    const next = { ...net }
                    delete next[port]
                    commit({ ...design, net: next })
                  }}
                >
                  断开
                </button>
              </div>
            )}
            {(port || source || message) && (
              <button
                onClick={() => {
                  pick(null)
                  select(null)
                  tell('')
                }}
              >
                取消
              </button>
            )}
          </div>
          {port && (
            <details>
              <summary>查看这条线的连接提示</summary>
              <p>
                {names[port]} 需要 {standard[port]}。{hints[port]}
              </p>
            </details>
          )}
          {!ready && (
            <details open>
              <summary>{issues.length} 处需要连接</summary>
              <div className="sim-tools">
                {pins
                  .filter((k) => !net[k])
                  .map((k) => (
                    <button key={k} onClick={() => choose(k)}>
                      {names[k]}
                    </button>
                  ))}
              </div>
            </details>
          )}
        </section>
        <div className="sim-column">
          <section className="panel codecard">
            <h2>
              C 源码{' '}
              <small>{offline ? '暂时无法保存' : '与编程实验室共享草稿'}</small>
            </h2>
            <div className="sim-tools">
              <select
                aria-label="载入示例"
                value=""
                onChange={(e) => {
                  clear()
                  edit(samples[+e.target.value][1])
                }}
              >
                <option disabled value="">
                  载入示例
                </option>
                {samples.slice(0, 4).map(([title], i) => (
                  <option key={i} value={i}>
                    {title}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              wrap="off"
              spellCheck={false}
              aria-label="C 源码"
              value={code}
              onChange={(e) => {
                clear()
                edit(e.target.value)
              }}
            />
            <div className="sim-tools">
              <button
                disabled={!ready}
                className="go"
                onClick={() => run(true)}
              >
                运行并对照
              </button>
              <button disabled={!ready} onClick={() => run(false)}>
                从首条单步
              </button>
            </div>
          </section>
          <section className="panel verdict">
            <h2>
              逐拍对照{' '}
              <small>{total ? at + 1 + ' / ' + total : '等待执行'}</small>
            </h2>
            {!row || !f ? (
              <p>
                编译同一份 C 代码，分别交给组装 CPU 与标准
                CPU。对照每条指令的写回、访存与下一 PC。
              </p>
            ) : (
              <>
                <div className={row.fault ? 'mismatch' : 'aligned'}>
                  {row.fault
                    ? '首次差异 · ' + row.fault
                    : complete
                      ? '全部 ' + total + ' 条指令一致'
                      : '本拍一致'}
                </div>
                <p>
                  第 {f.inst.token.line} 行 · {hex(f.pre.pc)}
                </p>
                <pre>
                  {code.split('\n')[f.inst.token.line - 1]?.trim()}
                  <br />
                  {f.inst.asm}
                </pre>
                {state && (
                  <div className="vars">
                    {trace!.program.variables
                      .filter((v) => v.register !== undefined)
                      .map((v) => (
                        <div key={v.register}>
                          <b>{v.name}</b>
                          <code>{reg(v.register!)}</code>
                          <strong>{state.regs[v.register!]}</strong>
                        </div>
                      ))}
                    {complete &&
                      trace!.steps.some((k) => k.reference.dest === 2) && (
                        <div className="written">
                          <b>返回值</b>
                          <code>$v0</code>
                          <strong>{state.regs[2]}</strong>
                        </div>
                      )}
                  </div>
                )}
                <input
                  type="range"
                  aria-label="执行位置"
                  min={1}
                  max={total}
                  value={at + 1}
                  onChange={(e) => go(+e.target.value - 1)}
                />
                <div className="sim-tools">
                  <button
                    disabled={!at}
                    aria-label="上一拍"
                    onClick={() => go(at - 1)}
                  >
                    <StepBack />
                  </button>
                  <button
                    onClick={() => {
                      if (at === total - 1) seek(0)
                      play(!playing)
                    }}
                  >
                    {playing ? <Pause /> : <Play />}
                    {playing ? '暂停' : '回放'}
                  </button>
                  <button
                    disabled={at === total - 1}
                    aria-label="下一拍"
                    onClick={() => go(at + 1)}
                  >
                    <StepForward />
                  </button>
                  <button onClick={() => go(total - 1)}>
                    {last?.fault ? '定位差异' : '末拍'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
      <section className="panel asm-details">
        <div className="sim-tools">
          <button
            onClick={() =>
              document.querySelector('.processor')?.scrollIntoView()
            }
          >
            ↑ 回到电路
          </button>
          {['寄存器与内存', '接线与信号值', '控制真值表', '机器码与门级'].map(
            (v, i) => (
              <button
                key={i}
                aria-pressed={panel === i}
                onClick={() => view(i)}
              >
                {v}
              </button>
            ),
          )}
        </div>
        {panel === 1 ? (
          <>
            <p>
              每条数据线传送 32 位，Zero 为 1
              位。一个输入只接一个来源，重新选择会替换原线。
            </p>
            <div className="net-grid">
              {pins.map((k) => (
                <label key={k} className={k === row?.pin ? 'mismatch' : ''}>
                  {names[k]}
                  <select
                    aria-label={'接线 ' + k}
                    value={net[k] ?? ''}
                    onChange={(e) => attach(k, e.target.value as Signal)}
                  >
                    <option disabled value="">
                      未接
                    </option>
                    {sources.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <code>{net[k] ? (s?.bus[net[k]!] ?? '—') : '—'}</code>
                </label>
              ))}
            </div>
          </>
        ) : panel === 2 ? (
          <>
            <p>
              点击位值切换控制信号。F 按指令功能译码，+ 和 −
              分别选择加法、减法。修改后重新运行程序。
            </p>
            <div className="control-roll">
              <table>
                <thead>
                  <tr>
                    <th>指令</th>
                    {controls.map((c, i) => (
                      <th key={c} title={help[i]}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g, j) => (
                    <tr key={g} className={s?.group === j ? 'aligned' : ''}>
                      <th>{g}</th>
                      {controls.map((c, i) => (
                        <td key={c}>
                          <button
                            title={help[i]}
                            aria-label={g + ' ' + c}
                            onClick={() => {
                              const options = i === 9 ? 'F+-' : '01',
                                v =
                                  options[
                                    (options.indexOf(rules[j][i]) + 1) %
                                      options.length
                                  ]
                              commit({
                                ...design,
                                rules: rules.map((r, n) =>
                                  j === n
                                    ? r.slice(0, i) + v + r.slice(i + 1)
                                    : r,
                                ),
                              })
                            }}
                          >
                            {rules[j][i]}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <details>
              <summary>控制线说明</summary>
              {controls.map((c, i) => (
                <p key={c}>
                  <b>{c}</b> · {help[i]}
                </p>
              ))}
            </details>
          </>
        ) : !f || !s ? (
          <p>先运行程序，再查看本拍的信号和结果。</p>
        ) : panel === 3 ? (
          <>
            <Encoding f={f} />
            <h3>组装 CPU · 执行单元</h3>
            <BitView
              f={{ ...f, a: s.a, b: s.b, alu: s.bus.ALU!, op: s.operation }}
            />
          </>
        ) : (
          <>
            <div className="control-roll">
              <table>
                <thead>
                  <tr>
                    <th>本拍</th>
                    <th>ALU</th>
                    <th>写回</th>
                    <th>访存</th>
                    <th>下一 PC</th>
                    <th>HI / LO</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>标准</th>
                    <td>{f.alu}</td>
                    <td>{f.dest ? reg(f.dest) + ' ← ' + f.value : '—'}</td>
                    <td>
                      {f.address === null
                        ? '—'
                        : hex(f.address) + ' · ' + f.value}
                    </td>
                    <td>{hex(f.post.pc)}</td>
                    <td>
                      {f.post.hi} / {f.post.lo}
                    </td>
                  </tr>
                  <tr>
                    <th>组装</th>
                    <td>{s.bus.ALU}</td>
                    <td>{s.dest ? reg(s.dest) + ' ← ' + s.value : '—'}</td>
                    <td>
                      {s.rule[3] === '1' || s.rule[4] === '1'
                        ? hex(s.address) +
                          ' · ' +
                          (s.rule[4] === '1' ? s.store : s.bus.Read)
                        : '—'}
                    </td>
                    <td>{hex(s.post.pc)}</td>
                    <td>
                      {s.post.hi} / {s.post.lo}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="registers">
              {s.post.regs.map((v, i) => (
                <code key={i} className={s.dest === i && i ? 'aligned' : ''}>
                  {reg(i)} = {v}
                </code>
              ))}
            </div>
            <h3>数据存储器</h3>
            <div className="registers">
              {s.post.memory.map((v, i) => (
                <code
                  key={i}
                  className={s.address === DATA + i * 4 ? 'aligned' : ''}
                >
                  {hex(DATA + i * 4)} = {v}
                </code>
              ))}
            </div>
            <h3>访存记录 · 点击回看</h3>
            <div className="steps">
              {trace!.steps.map(
                ({ reference: r }, i) =>
                  r.address !== null && (
                    <button key={i} onClick={() => go(i)}>
                      <span>{i + 1}</span>
                      <code>{r.inst.asm}</code>
                      <span>
                        {hex(r.address)} · {r.value}
                      </span>
                    </button>
                  ),
              )}
            </div>
          </>
        )}
      </section>
      <details className="panel syntax">
        <summary>实验说明与模型限制</summary>
        <p>
          本实验预置单周期模块，支持修改数据总线与控制真值表。绿色是当前使用的数据线，灰色为旁路或未激活的线。模块位置、时钟及内部功能译码固定。点击「从空线开始」可自行连接，或从标准电路观察每拍的值。
        </p>
        <p>
          从程序计数器取指，寄存器先读后写。下一地址模块将 PC 加
          4，若条件满足再加上左移两位的符号扩展分支偏移。PC、寄存器堆与内存隔开时序反馈。使用与编程实验室相同的
          C 子集和步数上限，程序错误会停止执行。
        </p>
        <p>
          对照以当前程序实际经过的路径为准。未用到的指令或无关信号需要换程序验证。自动保存当前接线和控制设置，撤销历史只保留在当前页面。
        </p>
      </details>
    </main>
  )
}

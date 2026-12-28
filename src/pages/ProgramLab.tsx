import {
  samples,
  key,
  initial,
  beginner,
  beginnerStart,
} from '../simulation/programSource'
import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router'
import { Play, Pause, RotateCcw, StepForward, StepBack } from 'lucide-react'
import {
  BASE,
  effect,
  DATA,
  compile,
  run,
  Diagnostic,
  hex,
  reg,
  type Frame,
} from '../simulation/teachingC'
import { BitView, Datapath, Encoding } from './CpuViews'
import './program.css'

function build(code: string) {
  try {
    const program = compile(code)
    return { program, ...run(program) }
  } catch (e) {
    return {
      program: null,
      frames: [],
      error:
        e instanceof Diagnostic
          ? e
          : new Diagnostic(
              { s: '', line: 1, column: 1 },
              '程序嵌套过深，请拆分表达式。',
            ),
    }
  }
}
const same = (a: Frame, b: Frame) =>
  a.inst.group === b.inst.group && b.index > a.index
function forward(fs: Frame[], at: number) {
  if (at >= fs.length) return at
  let i = at + 1
  while (i < fs.length && same(fs[i - 1], fs[i])) i++
  return i
}
function start(fs: Frame[], at: number) {
  let i = Math.max(at - 1, 0)
  while (i > 0 && same(fs[i - 1], fs[i])) i--
  return i
}
const tabs = ['C 语句', 'MIPS 汇编', '机器码', 'CPU 数据通路', '逻辑门']
export default function ProgramLab() {
  const [source, edit] = useState(initial)
  const [result, set] = useState(() => build(source))
  const [dirty, change] = useState(false),
    [offline, warn] = useState(false)
  const [at, seek] = useState(0),
    [tab, view] = useState(0),
    [playing, play] = useState(false),
    [speed, pace] = useState(800)
  const editor = useRef<HTMLTextAreaElement>(null)
  const { frames: fs, error, program: p } = result
  const f = fs[Math.max(0, at - 1)],
    end = at === fs.length
  const line = dirty
    ? 0
    : end && error
      ? error.line
      : (f?.inst.token.line ?? error?.line ?? 0)
  const from = start(fs, at),
    to = forward(fs, from)
  const state = at ? f?.post : f?.pre
  const nextFrame = fs[at]
  const asm = useRef<HTMLDivElement>(null)
  useEffect(() => {
    document.title = '从 C 到 CPU · 计组实验室'
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(key, source)
    } catch {
      queueMicrotask(() => warn(true))
    }
  }, [source])
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      const next = tab === 0 ? forward(fs, at) : at + 1
      seek(Math.min(next, fs.length))
      if (next >= fs.length) play(false)
    }, speed)
    return () => clearTimeout(timer)
  }, [playing, speed, at, fs, tab])
  useEffect(() => {
    if (editor.current && line)
      editor.current.scrollTop = Math.max(0, (line - 5) * 26)
    const el = asm.current
    if (el && f) el.scrollTop = Math.max(0, (f.index - 3) * 36)
  }, [f, tab, line])
  function go(i: number) {
    play(false)
    seek(i)
  }
  function reset(text: string) {
    edit(text)
    change(false)
    set(build(text))
    go(0)
    view(0)
  }
  const tips = source.split('\n')
  const sampleIndex = samples.findIndex(([, text]) => text === source)
  const [draft, keepDraft] = useState<string | null>(() => {
    try {
      return localStorage.getItem(key + '-custom')
    } catch {
      return null
    }
  })
  function loadProgram(value: string) {
    if (sampleIndex < 0 && source.trim()) {
      keepDraft(source)
      try {
        localStorage.setItem(key + '-custom', source)
      } catch {
        warn(true)
      }
    }
    reset(value === 'draft' ? draft! : samples[Number(value)][1])
    if (editor.current) editor.current.scrollTo(0, 0)
  }
  const marked = source === samples[0][1]
  const example = fs.findIndex((v) => v.op === 'add' && v.a === 17 && v.b === 5)
  const memory = fs
    .map((v, i) => ({ v, i }))
    .filter(({ v }) => v.address !== null)
  return (
    <main className="program">
      <header>
        <div>
          <div className="kicker">
            <i />
            PROGRAM TRACE
          </div>
          <h1>从 C 到 CPU</h1>
        </div>
        <div className="sim-tools">
          <Link to="/assemble">用组装 CPU 运行 ↗</Link>
          <Link to="/chapter/7#single-cycle">单周期原理 ↗</Link>
        </div>
      </header>
      <section className="panel sim-bar">
        <div className="sim-tools" style={{ marginBottom: 12 }}>
          <label htmlFor="sample-picker">
            <b>选择小程序</b>
          </label>
          <select
            id="sample-picker"
            aria-label="载入程序"
            value={sampleIndex < 0 ? '' : sampleIndex}
            onChange={(e) => loadProgram(e.target.value)}
          >
            <option value="" disabled>
              自编程序
            </option>
            {draft && draft !== source && (
              <option value="draft">恢复我的代码</option>
            )}
            <optgroup label="基础入门">
              {beginner.map(([title], i) => (
                <option key={title} value={beginnerStart + i}>
                  {title}
                </option>
              ))}
            </optgroup>
            <optgroup label="综合示例">
              {samples.slice(0, beginnerStart - 1).map(([title], i) => (
                <option key={title} value={i}>
                  {title}
                </option>
              ))}
            </optgroup>
            <optgroup label="调试练习">
              <option value={beginnerStart - 1}>排查越界</option>
            </optgroup>
          </select>
          <small>
            {beginner[sampleIndex - beginnerStart]?.[2] ??
              '选好后点击「运行到底」查看结果，也可以逐句执行。'}
          </small>
        </div>
        <div className="sim-tools">
          <button className="go" onClick={() => reset(source)}>
            编译并复位
          </button>
          <button
            disabled={dirty || !at}
            onClick={() => go(0)}
            aria-label="回到起点"
          >
            <RotateCcw />
          </button>
          <button
            disabled={dirty || !at}
            onClick={() => go(tab === 0 ? from : at - 1)}
          >
            <StepBack />
            上一步
          </button>
          <button
            disabled={dirty || end}
            onClick={() => go(tab === 0 ? forward(fs, at) : at + 1)}
          >
            <StepForward />
            {tab === 0 ? '下一语句' : '下一指令'}
          </button>
          <button disabled={dirty || end} onClick={() => play(!playing)}>
            {playing ? <Pause /> : <Play />}
            {playing ? '暂停' : '播放'}
          </button>
          <select
            value={speed}
            aria-label="播放间隔"
            onChange={(e) => pace(+e.target.value)}
          >
            {[1500, 800, 300, 80].map((v) => (
              <option key={v} value={v}>
                {v / 1000} 秒
              </option>
            ))}
          </select>
          <button disabled={dirty || end} onClick={() => go(fs.length)}>
            运行到底
          </button>
        </div>
        {!dirty && (
          <div className="scrub">
            <span>
              {end ? (error ? '已停止' : '已完成') : at ? '回放中' : '已就绪'}
            </span>
            <input
              aria-label="指令进度"
              type="range"
              min="0"
              max={fs.length}
              value={at}
              onChange={(e) => go(+e.target.value)}
            />
            <code>
              {at} / {fs.length}
            </code>
          </div>
        )}
      </section>
      <div className="sim-grid">
        <div className="sim-column">
          <section className="panel codecard">
            <h2>
              源程序{' '}
              <small>
                {offline ? '未保存' : '本地草稿'} · {tips.length} 行
              </small>
            </h2>
            <textarea
              spellCheck={false}
              aria-label="C 源码"
              ref={editor}
              wrap="off"
              value={source}
              style={{
                backgroundImage: line
                  ? 'linear-gradient(transparent ' +
                    ((line - 1) * 26 + 16) +
                    'px,#316252 ' +
                    ((line - 1) * 26 + 16) +
                    'px,#316252 ' +
                    (line * 26 + 16) +
                    'px,transparent ' +
                    (line * 26 + 16) +
                    'px)'
                  : 'none',
              }}
              onChange={(e) => {
                edit(e.target.value)
                change(true)
                play(false)
              }}
            />
            {dirty ? (
              <p>代码已修改，点击「编译并复位」更新执行记录。</p>
            ) : error ? (
              <div role="alert" className="err">
                第 {error.line} 行，第 {error.column} 列 · {error.message}
                <button
                  onClick={() => {
                    const offset =
                      tips.slice(0, error.line - 1).join('\n').length +
                      (error.line > 1 ? 1 : 0)
                    editor.current?.focus()
                    editor.current?.setSelectionRange(
                      offset,
                      offset + (tips[error.line - 1]?.length ?? 0),
                    )
                  }}
                >
                  定位
                </button>
              </div>
            ) : (
              <p>
                第 {line} 行 ·{' '}
                {at ? '已提交 ' + at + ' 条指令' : '高亮即将执行的第一条语句'}
              </p>
            )}
          </section>
          {!dirty && p && state && (
            <section className="panel">
              <h2>
                变量与内存 <small>PC {hex(state.pc)}</small>
              </h2>
              <div className="vars">
                {p.variables.map((v, j) =>
                  v.register !== undefined ? (
                    <div
                      key={j}
                      className={at && f.dest === v.register ? 'written' : ''}
                    >
                      <b>{v.name}</b>
                      <code>{reg(v.register)}</code>
                      <strong>{state.regs[v.register]}</strong>
                    </div>
                  ) : (
                    Array.from({ length: v.length }, (_, i) => {
                      const addr = v.base! + 4 * i
                      return (
                        <div
                          key={j + '-' + i}
                          className={at && addr === f.address ? 'written' : ''}
                        >
                          <b>
                            {v.name}[{i}]
                          </b>
                          <code>{hex(addr)}</code>
                          <strong>{state.memory[(addr - DATA) / 4]}</strong>
                        </div>
                      )
                    })
                  ),
                )}
                {end && !error && fs.some((v) => v.dest === 2) && (
                  <div className="written">
                    <b>返回值</b>
                    <code>$v0</code>
                    <strong>{state.regs[2]}</strong>
                  </div>
                )}
              </div>
              <details>
                <summary>全部寄存器</summary>
                <div className="registers">
                  {state.regs.map((v, i) => (
                    <code key={i}>
                      {reg(i)} = {v}
                    </code>
                  ))}
                  <code>HI = {state.hi}</code>
                  <code>LO = {state.lo}</code>
                </div>
              </details>
            </section>
          )}
        </div>
        <div className="sim-column">
          <section className="panel layers">
            <div className="sim-tools">
              {tabs.map((t, i) => (
                <button
                  key={t}
                  aria-pressed={i === tab}
                  onClick={() => {
                    play(false)
                    view(i)
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            {!dirty && p && f ? (
              <>
                <div className="sim-instruction">
                  <b>
                    {at ? '第 ' + at + ' 条' : '预览'} · {hex(f.pre.pc)}
                  </b>
                  <code>{f.inst.asm}</code>
                  <span>{effect(f)}</span>
                </div>
                {at > 0 &&
                  f.dest !== 0 &&
                  nextFrame?.inst.group === f.inst.group &&
                  nextFrame.rs === f.dest &&
                  p.variables.some((v) => v.register === nextFrame.dest) && (
                    <p className="copy-note">
                      结果 {f.value} 暂存在 {reg(f.dest)}，下一条才写入{' '}
                      {
                        p.variables.find((v) => v.register === nextFrame.dest)
                          ?.name
                      }
                      。
                    </p>
                  )}
                {tab === 0 && (
                  <>
                    <h3>第 {f.inst.token.line} 行 · 本次执行</h3>
                    <pre>{tips[f.inst.token.line - 1]?.trim()}</pre>
                    <p>
                      下方每一行对应一条机器指令。点击其中一条可回到它刚执行完的位置。
                    </p>
                    <div className="steps">
                      {fs.slice(from, to).map((v, i) => (
                        <button
                          key={i}
                          aria-current={at === from + i + 1}
                          onClick={() => {
                            go(from + i + 1)
                            view(1)
                          }}
                        >
                          <span>{from + i + 1}</span>
                          <code>{v.inst.asm}</code>
                          <span>{effect(v)}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {tab === 1 && (
                  <>
                    <p>
                      按地址排列。高亮当前指令，浅色标记同一 C
                      语句。分支可能跳过其他指令。
                    </p>
                    <div ref={asm} className="asm-list">
                      {p.instructions.map((inst, i) => (
                        <div
                          key={i}
                          aria-current={i === f.index}
                          className={
                            inst.group === f.inst.group ? 'related' : ''
                          }
                        >
                          <code>{hex(BASE + 4 * i)}</code>
                          <code>{inst.asm}</code>
                          <small>L{inst.token.line}</small>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {tab === 2 && <Encoding f={f} />}
                {tab === 3 && <Datapath f={f} />}
                {tab === 4 && <BitView f={f} />}
                <p className="upcoming">
                  {nextFrame
                    ? '下一条 · 第 ' +
                      nextFrame.inst.token.line +
                      ' 行 · ' +
                      nextFrame.inst.asm
                    : error
                      ? '执行在错误位置停止。'
                      : '程序结束。'}
                </p>
                <div className="sim-tools local-step">
                  <button disabled={!at} onClick={() => go(at - 1)}>
                    上一指令
                  </button>
                  <button disabled={end} onClick={() => go(at + 1)}>
                    前进一条指令
                  </button>
                </div>
              </>
            ) : (
              <p>
                {dirty
                  ? '重新编译后可以查看新程序。'
                  : '请按源程序下方提示检查代码。'}
              </p>
            )}
          </section>
          {!dirty && p && (
            <section className="panel">
              <h2>
                访存轨迹 <small>点击定位到执行位置</small>
              </h2>
              {marked && example >= 0 && (
                <button
                  className="checkpoint"
                  onClick={() => {
                    go(example + 1)
                    view(4)
                  }}
                >
                  观察第二轮累加 · 17 + 5 →
                </button>
              )}
              {memory.length ? (
                <div className="steps events">
                  {memory
                    .slice(
                      Math.max(0, memory.filter((e) => e.i < at).length - 24),
                      Math.max(0, memory.filter((e) => e.i < at).length - 24) +
                        48,
                    )
                    .map(({ v, i }) => (
                      <button
                        key={i}
                        aria-current={at === i + 1}
                        onClick={() => {
                          go(i + 1)
                          view(3)
                        }}
                      >
                        <span>#{i + 1}</span>
                        <code>
                          {v.op === 'sw' ? '写' : '读'} {hex(v.address!)}
                        </code>
                        <span>{v.value}</span>
                      </button>
                    ))}
                </div>
              ) : (
                <p>当前程序没有访问数组，标量使用寄存器保存。</p>
              )}
            </section>
          )}
        </div>
      </div>
      <details className="panel syntax">
        <summary>支持的 C 语法与教学模型</summary>
        <p>
          可直接写语句或单个 int main(void)。支持有符号 32 位
          int、十进制与十六进制常量、一维数组、赋值、独立自增自减、算术、按位运算、逻辑短路、三元条件、比较、if
          / else、for、while、break、continue 和
          return。暂不支持预处理、函数调用、指针、浮点数和输入输出库。
        </p>
        <p>
          最多 16 个标量、256 个数组元素、10,000
          条动态指令。未初始化变量按零演示，右移采用算术右移。采用无延迟槽的教学
          MIPS，数组从 0x1000 开始，单个元素占 4
          字节。标量分配到固定寄存器，临时寄存器会复用。程序开始前显示全部分配位置，离开作用域后仍保留最后的值。
        </p>
        <p>
          编译后预计算有界执行轨迹。进度 0
          展示第一条指令的预期效果，变量显示初值。C
          单步按语句与循环控制步骤推进，同一行可能执行多步。切换层级不会推进程序。逻辑门视图展开加减、比较、地址和按位运算，乘除与移位显示结果位。
        </p>
      </details>
    </main>
  )
}

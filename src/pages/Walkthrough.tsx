import { useState, type ReactNode } from 'react'
import { Run } from '../diagrams/Signals'
function Timeline({
  title,
  steps,
  draw,
}: {
  title: string
  steps: string[]
  draw: (i: number) => ReactNode
}) {
  const [i, set] = useState(0)
  const next = () => set((i + 1) % steps.length)
  return (
    <section className="walk panel">
      <small>分步实验 · {title}</small>
      <div className="row-actions">
        <button disabled={!i} onClick={() => set(i - 1)}>
          上一步
        </button>
        <button onClick={next}>
          {i === steps.length - 1 ? '从头演示' : '下一步'}
        </button>
        <Run step={next} delay={2300} />
        <span>
          {i + 1} / {steps.length}
        </span>
      </div>
      {draw(i)}
      <p key={i} className="walk-note" aria-live="polite">
        {steps[i]}
      </p>
    </section>
  )
}
const bits = (n: number, w: number) => n.toString(2).padStart(w, '0')
function Carry() {
  const [a, A] = useState(7),
    [b, B] = useState(1)
  const sum = (a + b) & 15
  const signed = (x: number) => (x >= 8 ? x - 16 : x)
  const overflow = ((a ^ sum) & (b ^ sum) & 8) !== 0
  const carry = (i: number) => ((a % 2 ** i) + (b % 2 ** i)) >> i
  return (
    <div>
      <div className="row-actions">
        {[a, b].map((v, i) => (
          <label key={i}>
            {i ? 'B' : 'A'} = {signed(v)}{' '}
            <input
              aria-label={i ? 'B' : 'A'}
              type="range"
              min="-8"
              max="7"
              value={signed(v)}
              onChange={(e) => (i ? B : A)(+e.target.value & 15)}
            />
          </label>
        ))}
      </div>
      <Timeline
        key={16 * a + b}
        title="4 位补码加法"
        steps={[
          ...[0, 1, 2, 3].map(
            (j) =>
              '第 ' +
              j +
              ' 位，输入 ' +
              ((a >> j) & 1) +
              ' + ' +
              ((b >> j) & 1) +
              '，加进位 ' +
              carry(j) +
              '。写入 ' +
              ((sum >> j) & 1) +
              '，向左进位 ' +
              carry(j + 1) +
              '。',
          ),
          '数学结果 ' +
            (signed(a) + signed(b)) +
            '，四位读作 ' +
            signed(sum) +
            '。C = ' +
            carry(4) +
            '，V = ' +
            carry(3) +
            ' ⊕ ' +
            carry(4) +
            ' = ' +
            Number(overflow) +
            (overflow ? '，超出 −8 到 7。' : '，在表示范围内。'),
        ]}
        draw={(i) => (
          <div className="walk-grid">
            {[3, 2, 1, 0].map((j) => (
              <div key={j} className={j === i ? 'now' : j < i ? 'passed' : ''}>
                <small>位 {j}</small>
                <b>
                  {(a >> j) & 1} + {(b >> j) & 1}
                </b>
                <span>进位 {j <= i ? carry(j) : '?'}</span>
                <strong>{j <= i ? (sum >> j) & 1 : '·'}</strong>
              </div>
            ))}
          </div>
        )}
      />
      <p className="walk-tip">
        试试 −1 + 1，比较进位和溢出。这里模拟固定位宽硬件，C
        的有符号整数溢出没有定义。
      </p>
    </div>
  )
}
function Pipeline() {
  const [hazard, set] = useState(true)
  const schedule = hazard
    ? ['FDXMW', '·FD!XMW', '··F!DXMW']
    : ['FDXMW', '·FDXMW', '··FDXMW']
  const rows = [
    'lw $t0, 0($s1)',
    hazard ? 'add $t2, $t0, $t3' : 'add $t2, $t4, $t3',
    'sub $t5, $t2, $t6',
  ]
  const steps = [
    '取出 lw 指令。',
    'lw 读基址，取出 add。',
    'lw 计算地址。译码检查 add 是否需要 t0。',
    ...(hazard ? ['lw 到访存末尾才拿到 t0。暂停前两级，EX 留空一拍。'] : []),
    hazard
      ? '加载结果前递给 add 的 EX 级。'
      : 'add 不依赖加载结果，可直接执行。',
    'add 的结果前递给 sub。',
    'sub 通过访存级，add 写回。',
    '最后一条指令写回。共 ' + (hazard ? 8 : 7) + ' 拍。',
  ]
  return (
    <div>
      <div className="row-actions">
        <button aria-pressed={hazard} onClick={() => set(!hazard)}>
          {hazard ? '改用独立寄存器 t4' : '改读刚加载的 t0'}
        </button>
      </div>
      <Timeline
        key={+hazard}
        title="五级流水线与加载冒险"
        steps={steps}
        draw={(i) => (
          <div className="pipe">
            {schedule.map((row, j) => (
              <div key={j}>
                <code>{rows[j]}</code>
                {Array.from({ length: steps.length }, (_, k) => (
                  <b
                    key={k}
                    className={k === i ? 'now' : k < i ? 'passed' : ''}
                  >
                    {row[k] ?? '·'}
                  </b>
                ))}
              </div>
            ))}
          </div>
        )}
      />
      <p className="walk-tip">
        F 取指 · D 译码 · X 执行 · M 访存 · W 写回 · !
        冻结。假设有前递、独立指令与数据存储器。
      </p>
    </div>
  )
}
function Memory() {
  const [mode, set] = useState(2),
    [addr, choose] = useState(16384)
  const [words, write] = useState<Record<string, number>>({})
  const [data, change] = useState(165)
  const groups = mode === 0 ? 1 : 4,
    lanes = mode === 1 ? 1 : 4
  const group = addr >> 14,
    offset = addr & 16383,
    valid = group < groups
  const max = 2 ** (lanes * 4) - 1
  const key = mode + '-' + addr
  const value = words[key] ?? 0
  return (
    <div>
      <div className="row-actions">
        {['位扩展', '字扩展', '字位扩展'].map((t, i) => (
          <button
            key={t}
            aria-pressed={i === mode}
            onClick={() => {
              set(i)
              choose(0)
              change(5)
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <p>
        16K × 4 位芯片 → {groups * 16}K × {lanes * 4}{' '}
        位。按字编址，片选高有效，每组并联 {lanes} 片。
      </p>
      <div className="row-actions">
        <label>
          字地址{' '}
          <input
            type="number"
            min={0}
            max={65536}
            value={addr}
            onChange={(e) =>
              choose(Math.min(65536, Math.max(0, Math.trunc(+e.target.value))))
            }
          />
        </label>
        {[0, 16383, 16384, groups * 16384 - 1, groups * 16384]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((v) => (
            <button key={v} onClick={() => choose(v)}>
              {v}
            </button>
          ))}
      </div>
      <Timeline
        key={key}
        title="片选与数据总线"
        steps={
          valid
            ? [
                '片内地址共 14 位。低 14 位为 ' +
                  bits(offset, 14) +
                  '，各片收到相同地址。',
                groups === 1
                  ? '仅一组，无需组间译码。'
                  : '高两位 ' +
                    bits(group, 2) +
                    ' 经译码后，只有 CS' +
                    group +
                    ' 有效。',
                '从第 ' +
                  group +
                  ' 组的第 ' +
                  offset +
                  ' 个字读取，各片分别贡献 4 位。合并结果为 ' +
                  value +
                  '。',
              ]
            : ['地址超出映射范围，所有片选无效，禁止读写。']
        }
        draw={(i) => (
          <div className="banks">
            {valid && (
              <div className="addr-bits">
                {groups > 1 && (
                  <span className={i === 1 ? 'now' : ''}>
                    组选 {bits(group, 2)}
                  </span>
                )}
                <span className={i === 0 ? 'now' : ''}>
                  片内 {bits(offset, 14)}
                </span>
              </div>
            )}
            {Array.from({ length: groups }, (_, g) => (
              <div key={g}>
                <small>
                  CS{g} · {g * 16384}–{(g + 1) * 16384 - 1}
                </small>
                {Array.from({ length: lanes }, (_, j) => lanes - 1 - j).map(
                  (j) => (
                    <span
                      className={valid && g === group && i > 0 ? 'now' : ''}
                      key={j}
                    >
                      D{j * 4 + 3}…{j * 4}
                      <b>
                        {i === 2 && g === group
                          ? bits((value >> (j * 4)) & 15, 4)
                          : '—'}
                      </b>
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
        )}
      />
      <div className="row-actions">
        <label>
          数据{' '}
          <input
            type="number"
            min={0}
            max={max}
            value={data}
            onChange={(e) =>
              change(Math.max(0, Math.min(max, Math.trunc(+e.target.value))))
            }
          />
        </label>
        <button
          disabled={!valid}
          onClick={() => write({ ...words, [key]: data })}
        >
          写入此地址
        </button>
        <strong>{valid ? '当前读数 ' + value : '未映射'}</strong>
      </div>
      <p className="walk-tip">
        写入后切换地址再切回，观察数据是否保留。实验数据仅在本次页面内保存。
      </p>
    </div>
  )
}
function Cache() {
  const [size, set] = useState(16)
  const [list, visit] = useState<number[]>([0, 4, 16, 64, 0, 4])
  const lines = Array<number>(4).fill(-1)
  let hits = 0
  const trace = list.map((a) => {
    const block = Math.floor(a / size),
      line = block % 4,
      tag = block >> 2
    const before = lines[line],
      hit = before === tag
    if (hit) hits++
    lines[line] = tag
    return { a, block, line, tag, before, hit, hits, lines: [...lines] }
  })
  const t = Math.log2(size)
  return (
    <div>
      <div className="row-actions">
        {[8, 16, 32].map((n) => (
          <button key={n} aria-pressed={n === size} onClick={() => set(n)}>
            块长 {n} B
          </button>
        ))}
        <button onClick={() => visit([0, 4, 8, 12, 16, 20])}>连续访问</button>
        <button onClick={() => visit([0, 4, 16, 64, 0, 4])}>冲突示例</button>
      </div>
      <Timeline
        key={list.join() + size}
        title="直接映射 · 8 位字节地址 · 4 行"
        steps={trace.map(
          (r) =>
            '地址 ' +
            r.a +
            ' → 块 ' +
            r.block +
            ' → 第 ' +
            r.line +
            ' 行。' +
            (r.hit
              ? '标记相同，命中。'
              : r.before < 0
                ? '当前行无效，调入该块。'
                : '标记不同，替换原标记 ' + r.before + '。') +
            ' 累计命中 ' +
            r.hits +
            ' 次。',
        )}
        draw={(i) => {
          const r = trace[i]
          return (
            <>
              <div className="addr-bits">
                <span>标记 {bits(r.tag, 6 - t)}</span>
                <span>行 {bits(r.line, 2)}</span>
                <span>偏移 {bits(r.a % size, t)}</span>
              </div>
              <div className="walk-grid">
                {r.lines.map((tag, j) => (
                  <div key={j} className={j === r.line ? 'now' : ''}>
                    <small>行 {j}</small>
                    <b>{tag < 0 ? '空' : 'Tag ' + tag}</b>
                    <span>{tag < 0 ? '—' : '块 ' + (tag * 4 + j)}</span>
                  </div>
                ))}
              </div>
            </>
          )
        }}
      />
      <p className="walk-tip">
        序列 {list.join(' → ')}。每次从空缓存开始，改变块长也会改变总容量。
      </p>
    </div>
  )
}
export function Walkthrough({ id }: { id: string }) {
  const Lab = (
    {
      'ch5-s1': Carry,
      'ch5-s4': Memory,
      'ch7-s6': Pipeline,
      'ch8-s3': Cache,
    } as Record<string, () => ReactNode>
  )[id]
  return Lab ? (
    <div className="walkthrough" id={id + '-walk'}>
      <Lab />
    </div>
  ) : null
}

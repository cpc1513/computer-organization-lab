import { Run } from './Signals'
import { useState } from 'react'
import { Block, DiagramCanvas, Flow, StaticTable } from './shared'
import {
  accessCache,
  averageMemoryAccessTime,
  translateAddress,
  type CacheLine,
} from '../simulation/memory'

export function MemoryHierarchyDiagram() {
  const [level, setLevel] = useState(1)
  const levels = [
    ['寄存器', '<1 ns', '约 1 KiB'],
    ['L1 Cache', '1 ns', '约 32 KiB'],
    ['L2 Cache', '4 ns', '约 256 KiB'],
    ['主存 DRAM', '100 ns', '数 GiB'],
    ['SSD / Disk', '0.1–10 ms', '数 TiB'],
  ]
  return (
    <div>
      <DiagramCanvas viewBox="0 0 900 430" label="存储层级">
        {levels.map(([name, time, size], index) => (
          <g
            key={name}
            onClick={() => setLevel(index)}
            className="clickable-cell"
          >
            <path
              d={`M${250 - index * 45} ${45 + index * 70}H${650 + index * 45}L${620 + index * 45} ${100 + index * 70}H${280 - index * 45}Z`}
              className={
                level === index ? 'hierarchy-level active' : 'hierarchy-level'
              }
            />
            <text
              x="450"
              y={80 + index * 70}
              textAnchor="middle"
              className="diagram-heading"
            >
              {name}
            </text>
            <text
              x="450"
              y={100 + index * 70}
              textAnchor="middle"
              className="diagram-small-label"
            >
              {time} · {size}
            </text>
          </g>
        ))}
        <text x="95" y="70" className="diagram-small-label">
          更快
        </text>
        <text x="95" y="385" className="diagram-small-label">
          更大
        </text>
      </DiagramCanvas>
      <div className="diagram-note">
        <b>{levels[level][0]}</b>：典型延迟 {levels[level][1]}，容量{' '}
        {levels[level][2]}
        。上层利用局部性保存最可能再次使用的数据，下层提供容量。
      </div>
    </div>
  )
}

export function AmatDiagram() {
  const [hitTime, setHitTime] = useState(1),
    [missRate, setMissRate] = useState(5),
    [penalty, setPenalty] = useState(40)
  const amat = averageMemoryAccessTime(hitTime, missRate / 100, penalty)
  return (
    <div>
      <div className="diagram-controls">
        <label>
          命中时间 {hitTime} ns
          <input
            type="range"
            min="1"
            max="10"
            value={hitTime}
            onChange={(event) => setHitTime(Number(event.target.value))}
          />
        </label>
        <label>
          缺失率 {missRate}%
          <input
            type="range"
            min="0"
            max="50"
            value={missRate}
            onChange={(event) => setMissRate(Number(event.target.value))}
          />
        </label>
        <label>
          缺失代价 {penalty} ns
          <input
            type="range"
            min="10"
            max="200"
            step="10"
            value={penalty}
            onChange={(event) => setPenalty(Number(event.target.value))}
          />
        </label>
      </div>
      <DiagramCanvas viewBox="0 0 900 340" label="平均访存时间">
        <text x="450" y="50" textAnchor="middle" className="diagram-heading">
          AMAT = t_hit + MR × t_miss_penalty
        </text>
        <text x="450" y="115" textAnchor="middle" className="diagram-value">
          {hitTime} + {missRate / 100} × {penalty} = {amat.toFixed(2)} ns
        </text>
        <rect
          x="190"
          y={235 - hitTime * 8}
          width="160"
          height={hitTime * 8}
          className="power-bar"
        />
        <rect
          x="530"
          y={235 - (amat - hitTime) * 8}
          width="160"
          height={(amat - hitTime) * 8}
          className="power-bar warning"
        />
        <text
          x="270"
          y="275"
          textAnchor="middle"
          className="diagram-small-label"
        >
          必然命中成本
        </text>
        <text
          x="610"
          y="275"
          textAnchor="middle"
          className="diagram-small-label"
        >
          缺失引入的期望成本
        </text>
        <text
          x="450"
          y="320"
          textAnchor="middle"
          className="diagram-small-label"
        >
          低缺失率并不自动等于低 AMAT；缺失代价同样重要。
        </text>
      </DiagramCanvas>
    </div>
  )
}

const emptyLines = (): CacheLine[] =>
  Array.from({ length: 4 }, () => ({ valid: false, tag: 0 }))
export function CacheMappingDiagram() {
  const [lines, setLines] = useState<CacheLine[]>(emptyLines)
  const [last, setLast] = useState<ReturnType<typeof accessCache> | null>(null)
  const visit = (address: number) => {
    const next = accessCache(lines, address)
    setLines(next.lines)
    setLast(next)
  }
  return (
    <div>
      <div className="diagram-controls">
        <span>16 B 块 · 4 行 · 直接映射</span>
        {[0, 4, 16, 32, 64].map((address) => (
          <button key={address} onClick={() => visit(address)}>
            访问 0x{address.toString(16).toUpperCase()}
          </button>
        ))}
        <button
          onClick={() => {
            setLines(emptyLines())
            setLast(null)
          }}
        >
          清空
        </button>
      </div>
      <DiagramCanvas viewBox="0 0 900 400" label="直接映射 Cache">
        <text x="450" y="40" textAnchor="middle" className="diagram-heading">
          block = ⌊address / 16⌋ · index = block mod 4
        </text>
        {lines.map((line, index) => (
          <g key={index}>
            <rect
              x="210"
              y={85 + index * 60}
              width="480"
              height="48"
              className={
                last?.index === index ? 'memory-cell active' : 'memory-cell'
              }
            />
            <text x="230" y={116 + index * 60} className="diagram-value">
              index {index.toString(2).padStart(2, '0')}
            </text>
            <text x="385" y={116 + index * 60} className="diagram-value">
              valid={Number(line.valid)}
            </text>
            <text x="500" y={116 + index * 60} className="diagram-value">
              tag={line.valid ? line.tag : '—'}
            </text>
            <text x="625" y={116 + index * 60} className="diagram-value">
              {last?.index === index ? (last.hit ? 'HIT' : 'MISS') : ''}
            </text>
          </g>
        ))}
        <text x="450" y="365" textAnchor="middle" className="diagram-value">
          {last
            ? `tag=${last.tag} · index=${last.index} · offset=${last.offset} · ${last.hit ? '命中' : last.replacedTag !== null ? `冲突替换 tag ${last.replacedTag}` : '强制缺失并装入'}`
            : '0x00 与 0x04 位于同一块；0x00 与 0x40 映射到同一行但 tag 不同。'}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function SetAssociativeDiagram() {
  const [turn, replace] = useState(0)
  const way = turn % 2
  return (
    <div>
      <div className="diagram-controls">
        <button onClick={() => replace(turn + 1)}>
          替换 Set 1 的 Way {way}
        </button>
        <span>下一块 tag = {turn + 5}，绿色为待替换位置</span>
      </div>
      <DiagramCanvas viewBox="0 0 900 370" label="二路组相联 Cache">
        <text x="370" textAnchor="middle" y="45" className="diagram-heading">
          WAY 0
        </text>
        <text x="660" textAnchor="middle" y="45" className="diagram-heading">
          WAY 1
        </text>
        {[0, 1].map((set) => (
          <g key={set}>
            <text x="85" y={145 + set * 120} className="diagram-value">
              SET {set}
            </text>
            {[0, 1].map((column) => (
              <g key={column}>
                <rect
                  x={250 + column * 290}
                  y={80 + set * 120}
                  width="240"
                  height="85"
                  className={
                    set === 1 && way === column
                      ? 'memory-cell active'
                      : 'memory-cell'
                  }
                />
                <text
                  x={370 + column * 290}
                  y={125 + set * 120}
                  textAnchor="middle"
                  className="diagram-value"
                >
                  tag{' '}
                  {set === 0
                    ? column * 2
                    : turn <= column
                      ? 1 + column * 2
                      : 5 +
                        column +
                        2 * Math.floor((turn - column - 1) / 2)}{' '}
                  · valid=1
                </text>
                <text
                  x={370 + column * 290}
                  y={148 + set * 120}
                  textAnchor="middle"
                  className="diagram-small-label"
                >
                  {column === (set === 0 ? 0 : way) ? '最久未用' : '最近访问'}
                </text>
              </g>
            ))}
          </g>
        ))}
        <text
          x="450"
          y="340"
          textAnchor="middle"
          className="diagram-small-label"
        >
          index 先选组，再在组内比较所有 tag；相联度缓解冲突 miss。
        </text>
      </DiagramCanvas>
    </div>
  )
}

const lruSequence = [0, 1, 2, 0, 3, 0]
export function LruDiagram() {
  const [step, setStep] = useState(0)
  const frames = lruSequence
    .slice(0, step)
    .reduce<
      number[]
    >((state, page) => [...state.filter((item) => item !== page), page].slice(-3), [])
  const faults = lruSequence.slice(0, step).reduce((state, page, index) => {
    const previous = lruSequence.slice(0, index)
    const resident = previous.reduce<number[]>(
      (acc, item) => [...acc.filter((x) => x !== item), item].slice(-3),
      [],
    )
    return state + (resident.includes(page) ? 0 : 1)
  }, 0)
  return (
    <div>
      <div className="diagram-controls">
        <button
          disabled={step === 0}
          onClick={() => setStep(Math.max(0, step - 1))}
        >
          上一步
        </button>
        <button
          disabled={step === lruSequence.length}
          onClick={() => setStep(Math.min(lruSequence.length, step + 1))}
        >
          访问下一页
        </button>
        <button onClick={() => setStep(0)}>重置</button>
        <span>
          {step ? `第 ${step} 次访问：页 ${lruSequence[step - 1]}` : '尚未访问'}
        </span>
      </div>
      <DiagramCanvas viewBox="0 0 900 360" label="LRU 页面替换">
        {lruSequence.map((page, index) => (
          <g key={index}>
            <rect
              x={130 + index * 110}
              y="55"
              width="85"
              height="55"
              className={index < step ? 'memory-cell active' : 'memory-cell'}
            />
            <text
              x={172 + index * 110}
              y="90"
              textAnchor="middle"
              className="diagram-value"
            >
              {page}
            </text>
          </g>
        ))}
        {[0, 1, 2].map((slot) => (
          <g key={slot}>
            <Block
              x={230 + slot * 170}
              y={180}
              width={140}
              height={80}
              title={String(frames[slot] ?? '空')}
              subtitle={`物理帧 ${slot}`}
              active={frames[slot] !== undefined}
            />
          </g>
        ))}
        <text x="450" y="315" textAnchor="middle" className="diagram-heading">
          缺页 {faults} 次 · 当前 LRU 顺序 {frames.join(' → ') || '—'}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function VirtualMemoryDiagram() {
  const [address, setAddress] = useState(0x3024)
  const result = translateAddress(
    address,
    4096,
    [{ vpn: 3, ppn: 7, valid: true }],
    [
      { vpn: 1, ppn: 5, valid: true },
      { vpn: 3, ppn: 7, valid: true },
      { vpn: 4, ppn: 0, valid: false },
    ],
  )
  return (
    <div>
      <div className="diagram-controls">
        {[0x3024, 0x1024, 0x4000].map((value) => (
          <button
            key={value}
            className={address === value ? 'active' : ''}
            onClick={() => setAddress(value)}
          >
            VA 0x{value.toString(16).toUpperCase()}
          </button>
        ))}
      </div>
      <DiagramCanvas viewBox="0 0 900 400" label="TLB 与页表地址翻译">
        <Block
          x={55}
          y={130}
          width={165}
          height={100}
          title="VIRTUAL ADDR"
          subtitle={`VPN ${result.vpn} · offset ${result.offset}`}
          active
        />
        <Block
          x={335}
          y={70}
          width={170}
          height={85}
          title="TLB"
          subtitle={result.tlbHit ? 'HIT' : 'MISS'}
          active={result.tlbHit}
        />
        <Block
          x={335}
          y={245}
          width={170}
          height={85}
          title="PAGE TABLE"
          subtitle={result.pageFault ? 'INVALID' : `PPN ${result.ppn}`}
          active={!result.tlbHit}
        />
        <Block
          x={650}
          y={130}
          width={170}
          height={100}
          title="PHYSICAL ADDR"
          subtitle={
            result.physicalAddress === null
              ? 'PAGE FAULT'
              : `0x${result.physicalAddress.toString(16).toUpperCase()}`
          }
          active={!result.pageFault}
        />
        <Flow d="M220 180H272V112H335" />
        <Flow d="M505 112L650 165" active={result.tlbHit} />
        <Flow d="M420 155V245" active={!result.tlbHit} control />
        <Flow
          d="M505 287L650 215"
          active={!result.tlbHit && !result.pageFault}
        />
        <text x="450" y="375" textAnchor="middle" className="diagram-value">
          页内偏移 {result.offset} 不变 ·{' '}
          {result.pageFault
            ? '需要操作系统处理缺页'
            : `VPN ${result.vpn} → PPN ${result.ppn}`}
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function PageReplacementDiagram() {
  const sequence = ['A', 'B', 'C', 'A', 'D', 'E', 'B']
  const [n, set] = useState(1)
  const pages: string[] = []
  let faults = 0,
    hit = false,
    evicted = ''
  for (const page of sequence.slice(0, n)) {
    hit = pages.includes(page)
    evicted = ''
    if (hit) pages.splice(pages.indexOf(page), 1)
    else {
      faults++
      if (pages.length === 3) evicted = pages.shift()!
    }
    pages.push(page)
  }
  const step = () => set((n % sequence.length) + 1)
  return (
    <div>
      <div className="diagram-controls">
        <button onClick={() => set(0)}>复位</button>
        <button onClick={step}>下一次访问</button>
        <Run step={step} />
      </div>
      <DiagramCanvas viewBox="0 0 900 330" label="三个页框的 LRU 置换">
        {sequence.map((page, i) => (
          <g key={i} onClick={() => set(i + 1)} className="clickable-cell">
            <Block
              x={50 + i * 115}
              y={34}
              width={90}
              height={60}
              title={page}
              subtitle={'t' + (i + 1)}
              active={n === i + 1}
            />
          </g>
        ))}
        {n > 0 && (
          <Flow
            d={`M${95 + (n - 1) * 115} 94V142H${235 + (pages.length - 1) * 215}V188`}
          />
        )}
        {[0, 1, 2].map((i) => (
          <Block
            key={i}
            x={155 + i * 215}
            y={188}
            width={160}
            height={65}
            title={pages[i] ?? '—'}
            subtitle={
              pages[i]
                ? i === pages.length - 1
                  ? '最近访问'
                  : i === 0
                    ? '最久未用'
                    : '驻留页'
                : '空闲'
            }
            active={i === pages.length - 1}
          />
        ))}
        <text x="450" y="300" textAnchor="middle" className="diagram-value">
          {n
            ? (hit ? '命中' : '缺页') + (evicted ? ' · 淘汰 ' + evicted : '')
            : '等待访问'}{' '}
          · 累计缺页 {faults} 次
        </text>
      </DiagramCanvas>
      <StaticTable
        headers={['现象', 'Cache', '虚拟内存']}
        rows={[
          ['映射单位', '块 / line', '页 / page'],
          ['快速查找结构', 'Cache tag', 'TLB'],
          ['缺失处理', '下一级存储', '操作系统缺页异常'],
          ['利用局部性', '时间与空间', '时间与空间'],
        ]}
      />
    </div>
  )
}

export function MmioDiagram() {
  const [address, setAddress] = useState(0x40000000)
  const device =
    address === 0x40000000
      ? 'LED GPIO'
      : address === 0x40001000
        ? 'UART TX'
        : 'RAM'
  return (
    <div>
      <div className="diagram-controls">
        <button
          className={address === 0x40000000 ? 'active' : ''}
          onClick={() => setAddress(0x40000000)}
        >
          0x40000000
        </button>
        <button
          className={address === 0x40001000 ? 'active' : ''}
          onClick={() => setAddress(0x40001000)}
        >
          0x40001000
        </button>
        <button
          className={address === 0x1000 ? 'active' : ''}
          onClick={() => setAddress(0x1000)}
        >
          0x00001000
        </button>
      </div>
      <DiagramCanvas viewBox="0 0 900 390" label="内存映射 IO 地址译码">
        <Block
          x={65}
          y={120}
          width={160}
          height={100}
          title="CPU"
          subtitle={`访问 0x${address.toString(16).toUpperCase()}`}
          active
        />
        <Block
          x={350}
          y={120}
          width={190}
          height={100}
          title="ADDRESS DECODER"
          subtitle="比较地址范围"
        />
        <Block
          x={680}
          y={45}
          width={150}
          height={65}
          title="RAM"
          subtitle={device === 'RAM' ? '选中' : '未选中'}
          active={device === 'RAM'}
        />
        <Block
          x={680}
          y={155}
          width={150}
          height={65}
          title="LED GPIO"
          subtitle={device === 'LED GPIO' ? '写 1 点亮' : '未选中'}
          active={device === 'LED GPIO'}
        />
        <Block
          x={680}
          y={265}
          width={150}
          height={65}
          title="UART"
          subtitle={device === 'UART TX' ? '发送数据' : '未选中'}
          active={device === 'UART TX'}
        />
        <Flow d="M225 170H350" />
        <Flow d="M540 150L680 90" active={device === 'RAM'} />
        <Flow d="M540 170H680" active={device === 'LED GPIO'} />
        <Flow d="M540 190L680 290" active={device === 'UART TX'} />
        <text x="450" y="375" textAnchor="middle" className="diagram-value">
          当前目标：{device} · 指令仍是 load/store，地址译码决定真实去向。
        </text>
      </DiagramCanvas>
    </div>
  )
}

export function UartSpiPwmDiagram() {
  const [mode, setMode] = useState<'SPI' | 'UART' | 'PWM'>('PWM'),
    [duty, setDuty] = useState(25)
  const [cursor, move] = useState(0)
  const bits =
    mode === 'UART' ? [0, 0, 1, 0, 1, 1, 0, 1, 0, 1] : [0, 1, 0, 1, 1, 0, 1, 0]
  const width = 640 / bits.length
  return (
    <div>
      <div className="diagram-controls">
        {(['SPI', 'UART', 'PWM'] as const).map((k) => (
          <button
            key={k}
            aria-pressed={k === mode}
            onClick={() => {
              setMode(k)
              move(0)
            }}
          >
            {k}
          </button>
        ))}
        {mode === 'PWM' ? (
          <label>
            占空比 {duty}%
            <input
              type="range"
              value={duty}
              onChange={(e) => setDuty(+e.target.value)}
            />
          </label>
        ) : (
          <>
            <button onClick={() => move((cursor + 1) % bits.length)}>
              下一位
            </button>
            <Run step={() => move((cursor + 1) % bits.length)} delay={650} />
          </>
        )}
      </div>
      <DiagramCanvas viewBox="0 0 840 330" label="串行与调制波形">
        {mode === 'PWM' ? (
          <>
            <rect
              x="100"
              y="50"
              width={6.4 * duty}
              height="180"
              fill="#ddf6e6"
            />
            <path
              d={
                duty === 0
                  ? 'M100 230H740'
                  : duty === 100
                    ? 'M100 50H740'
                    : `M100 230V50H${100 + 6.4 * duty}V230H740`
              }
              className="timing-line"
            />
            <text x="45" y="57">
              5 V
            </text>
            <text x="45" y="235">
              0 V
            </text>
            <text x="420" y="290" textAnchor="middle" className="diagram-value">
              一个周期 · 高电平 {duty}% · 平均电压 {duty / 20} V
            </text>
          </>
        ) : (
          <>
            <rect
              x={105 + cursor * width}
              y="25"
              width={width}
              height="222"
              fill="#dbf4e8"
            />
            {mode === 'SPI' ? (
              <>
                <text x="30" y="85">
                  SCLK
                </text>
                <path
                  className="timing-line control"
                  d={'M85 96' + 'h60V45h40V96' + 'h40V45h40V96'.repeat(7)}
                />
              </>
            ) : (
              <text
                x="420"
                y="64"
                textAnchor="middle"
                className="diagram-value"
              >
                UART · 8N1 · 从最低位开始
              </text>
            )}
            {bits.map((v, i) => (
              <text
                key={i}
                x={105 + (i + 0.5) * width}
                y="138"
                textAnchor="middle"
              >
                {mode === 'UART' && i === 0
                  ? '起始 0'
                  : mode === 'UART' && i === 9
                    ? '停止 1'
                    : v}
              </text>
            ))}
            <text x="30" y="204">
              {mode === 'SPI' ? 'MOSI' : 'TX'}
            </text>
            <path
              d={
                'M85 165H105' +
                bits.map((v) => 'V' + (v ? 165 : 224) + 'h' + width).join('') +
                'h22'
              }
              className="timing-line"
            />
            <text x="420" y="291" className="diagram-value" textAnchor="middle">
              {mode === 'SPI' ? '上升沿采样' : '位中心采样'} · 读到{' '}
              {bits[cursor]}
            </text>
          </>
        )}
      </DiagramCanvas>
    </div>
  )
}

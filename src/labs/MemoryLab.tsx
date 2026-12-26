import { useMemo, useState } from 'react'
import { DeviceScene } from '../scenes/DeviceScene'
import { LabFrame } from '../components/LabFrame'
import { accessCache, averageMemoryAccessTime, translateAddress, type CacheLine, type TranslationEntry } from '../simulation/memory'
import type { LabProps } from './types'

const emptyCache = (): CacheLine[] => Array.from({ length: 4 }, () => ({ valid: false, tag: 0 }))
const pageTable: TranslationEntry[] = [{ vpn: 0, ppn: 3, valid: true }, { vpn: 1, ppn: 5, valid: true }, { vpn: 2, ppn: 2, valid: true }, { vpn: 3, ppn: 7, valid: true }, { vpn: 4, ppn: 0, valid: false }]
const initialTlb: TranslationEntry[] = [{ vpn: 0, ppn: 3, valid: true }, { vpn: 3, ppn: 7, valid: true }]
const hex = (value: number) => `0x${value.toString(16).toUpperCase().padStart(2, '0')}`

export function MemoryLab({ completed, onComplete }: LabProps) {
  const [mode, setMode] = useState<'cache' | 'vm'>('cache')
  const [lines, setLines] = useState<CacheLine[]>(emptyCache)
  const [last, setLast] = useState<ReturnType<typeof accessCache> | null>(null)
  const [history, setHistory] = useState<{ address: number; hit: boolean }[]>([])
  const [vmAddress, setVmAddress] = useState(0x3024)
  const translation = useMemo(() => translateAddress(vmAddress, 4096, initialTlb, pageTable), [vmAddress])
  const misses = history.filter((item) => !item.hit).length
  const missRate = history.length ? misses / history.length : 0
  const visit = (address: number) => {
    const result = accessCache(lines, address)
    setLines(result.lines); setLast(result)
    setHistory((current) => [...current.slice(-5), { address, hit: result.hit }])
  }
  return <LabFrame title="Cache 与虚拟内存实验" mission="构造 Cache 命中、冲突与块替换；再让同一页内偏移穿过 TLB 和页表，观察物理地址形成。" completed={completed} onComplete={onComplete}
    scene={mode === 'cache' ? <DeviceScene kind="cache" signals={{ hit: last ? Number(last.hit) : 1 }} /> : <DeviceScene kind="vm" signals={{ tlbHit: Number(translation.tlbHit), fault: Number(translation.pageFault), vpn: translation.vpn, ppn: translation.ppn ?? 0 }} />}
    footer={mode === 'cache' ? <span><b>AMAT：</b>1 ns + {missRate.toFixed(2)} × 40 ns = <strong>{averageMemoryAccessTime(1, missRate, 40).toFixed(1)} ns</strong>（当前序列）</span> : <span><b>地址翻译：</b>页大小 4 KiB，页内偏移保持 0x{translation.offset.toString(16).toUpperCase()}。</span>}>
    <div className="segmented"><button className={mode === 'cache' ? 'active' : ''} onClick={() => setMode('cache')}>直接映射 Cache</button><button className={mode === 'vm' ? 'active' : ''} onClick={() => setMode('vm')}>虚拟地址翻译</button></div>
    {mode === 'cache' ? <>
      <div className="address-buttons"><span>发起访问</span><div>{[0x00, 0x04, 0x20, 0x40].map((address) => <button onClick={() => visit(address)} key={address}>{hex(address)}</button>)}</div></div>
      <div className="cache-geometry"><span>CONFIG</span><b>4 行 × 16 B / 块 · 直接映射</b><small>index = ⌊address / 16⌋ mod 4 · offset = address mod 16</small></div>
      <div className="cache-table"><div className="cache-head"><span>INDEX</span><span>VALID</span><span>TAG</span><span>状态</span></div>{lines.map((line, index) => <div className={last?.index === index ? 'current' : ''} key={index}><span>{index.toString(2).padStart(2, '0')}</span><span>{Number(line.valid)}</span><span>{line.valid ? line.tag : '—'}</span><b>{last?.index === index ? last.hit ? 'HIT' : 'MISS / FILL' : line.valid ? '驻留' : '空'}</b></div>)}</div>
      {last && <p className={last.hit ? 'panel-note' : 'panel-note warning'}>访问 {hex(history[history.length - 1]?.address ?? 0)}：tag={last.tag}，index={last.index}，offset={last.offset}。{last.hit ? '标记匹配，直接命中。' : last.replacedTag !== null ? `替换 tag=${last.replacedTag} 的驻留块并装入新块。` : '当前行无效，发生强制 miss 并装入新块。'}</p>}
      <div className="history-strip">{history.map((item, index) => <span className={item.hit ? 'hit' : 'miss'} key={`${item.address}-${index}`}>{hex(item.address)} · {item.hit ? 'H' : 'M'}</span>)}</div>
      <button className="text-button" onClick={() => { setLines(emptyCache()); setLast(null); setHistory([]) }}>清空 Cache 与序列</button>
    </> : <>
      <div className="address-buttons"><span>虚拟地址</span><div>{[0x3024, 0x1024, 0x4000].map((address) => <button className={vmAddress === address ? 'active' : ''} onClick={() => setVmAddress(address)} key={address}>{hex(address)}</button>)}</div></div>
      <div className="translation-readout"><div><span>VIRTUAL ADDRESS</span><b>0x{vmAddress.toString(16).toUpperCase().padStart(8, '0')}</b></div><i>→</i><div><span>PHYSICAL ADDRESS</span><b>{translation.physicalAddress === null ? 'PAGE FAULT' : `0x${translation.physicalAddress.toString(16).toUpperCase().padStart(8, '0')}`}</b></div></div>
      <div className="translation-fields"><div><span>VPN</span><b>{translation.vpn}</b></div><div><span>OFFSET</span><b>0x{translation.offset.toString(16)}</b></div><div><span>TLB</span><b>{translation.tlbHit ? 'HIT' : 'MISS'}</b></div><div><span>PPN</span><b>{translation.ppn ?? '—'}</b></div></div>
      <p className={translation.pageFault ? 'panel-note warning' : 'panel-note'}>{translation.pageFault ? '页表项无效，硬件无法形成物理地址，需要操作系统处理缺页异常。' : translation.tlbHit ? 'TLB 中已有该 VPN 的翻译，无需访问页表。' : 'TLB 未命中，页表提供有效 PPN；真实系统通常会把这项翻译回填到 TLB。'}</p>
    </>}
  </LabFrame>
}

export type CacheLine = { valid: boolean; tag: number }
export type TranslationEntry = { vpn: number; ppn: number; valid: boolean }

export const cacheAddress = (address: number, blockSize = 16, numBlocks = 4) => {
  const block = Math.floor(address / blockSize)
  return {
    index: block % numBlocks,
    tag: Math.floor(block / numBlocks),
    offset: address % blockSize,
  }
}

export const accessCache = (lines: CacheLine[], address: number, blockSize = 16) => {
  const location = cacheAddress(address, blockSize, lines.length)
  const current = lines[location.index]
  const hit = current.valid && current.tag === location.tag
  const nextLines = lines.map((line) => ({ ...line }))
  if (!hit) nextLines[location.index] = { valid: true, tag: location.tag }
  return { lines: nextLines, hit, ...location, replacedTag: !hit && current.valid ? current.tag : null }
}

export const translateAddress = (
  virtualAddress: number,
  pageSize: number,
  tlb: TranslationEntry[],
  pageTable: TranslationEntry[],
) => {
  const vpn = Math.floor(virtualAddress / pageSize)
  const offset = virtualAddress % pageSize
  const cached = tlb.find((entry) => entry.valid && entry.vpn === vpn)
  const translated = cached ?? pageTable.find((entry) => entry.valid && entry.vpn === vpn)
  if (!translated) return { physicalAddress: null, tlbHit: false, pageFault: true, vpn, ppn: null, offset }
  return {
    physicalAddress: translated.ppn * pageSize + offset,
    tlbHit: Boolean(cached),
    pageFault: false,
    vpn,
    ppn: translated.ppn,
    offset,
  }
}

export const averageMemoryAccessTime = (hitTime: number, missRate: number, missPenalty: number) =>
  hitTime + missRate * missPenalty

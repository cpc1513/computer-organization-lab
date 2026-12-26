import { ports, type Board, type Part } from './workbench'
export const portY = (p: Part, i: number) =>
  p.y + 40 + (i < 0 ? 0 : (2 * i - ports(p).length + 1) * 10)
export const width = 110
export const canvasW = 1400,
  canvasH = 880
export const free = (x: number, y: number, parts: Part[]) =>
  !parts.some((p) => Math.abs(p.x - x) < 150 && Math.abs(p.y - y) < 110)
// Route on the snap grid. Prefer straight segments and avoid running along other wires.
export function route(board: Board) {
  const cols = canvasW / 10 + 1,
    total = cols * (canvasH / 10 + 1)
  const used = new Set<number>(),
    blocked = new Set<number>()
  const at = (x: number, y: number) => (y / 10) * cols + x / 10
  for (const p of board.parts)
    for (let x = p.x; x <= p.x + width; x += 10)
      for (let y = p.y; y <= p.y + 80; y += 10) blocked.add(at(x, y))
  // Reserve the short pin leads so other routes do not turn onto them.
  for (const p of board.parts) {
    used.add(at(p.x + width + 10, portY(p, -1)))
    ports(p).forEach((_, pin) => used.add(at(p.x - 10, portY(p, pin))))
  }
  const parts = new Map(board.parts.map((p) => [p.id, p]))
  return board.edges.map((e) => {
    const a = parts.get(e.from)!,
      b = parts.get(e.to)!
    const x = a.x + width,
      y = portY(a, -1),
      ty = portY(b, e.pin)
    const start = at(x + 20, y),
      end = at(b.x - 20, ty)
    const prev = new Map<number, number>(),
      cost = new Map([[start, 0]])
    const pending = new Map<number, number[]>([[0, [start]]])
    let size = 1
    for (let d = 0; size && !cost.has(end); d++) {
      for (const k of pending.get(d) ?? []) {
        size--
        if (cost.get(k) !== d) continue
        for (const dir of [1, -1, cols, -cols]) {
          const n = k + dir
          if (
            n < 0 ||
            n >= total ||
            n % cols === 0 ||
            n % cols === cols - 1 ||
            blocked.has(n)
          )
            continue
          const val =
            d +
            1 +
            (prev.has(k) && k - prev.get(k)! !== dir ? 5 : 0) +
            (used.has(n) ? 7 : 0)
          if (val >= (cost.get(n) ?? Infinity)) continue
          cost.set(n, val)
          prev.set(n, k)
          if (!pending.has(val)) pending.set(val, [])
          pending.get(val)!.push(n)
          size++
        }
      }
    }
    if (!cost.has(end)) return 'M' + x + ' ' + y + 'h20V' + ty + 'H' + b.x
    const path = [end]
    while (path[0] !== start) path.unshift(prev.get(path[0])!)
    path.forEach((k) => used.add(k))
    return (
      'M' +
      x +
      ' ' +
      y +
      path
        .filter(
          (k, i) =>
            !i || i === path.length - 1 || k - path[i - 1] !== path[i + 1] - k,
        )
        .map((k) => 'L' + (k % cols) * 10 + ' ' + Math.floor(k / cols) * 10)
        .join('') +
      'H' +
      b.x
    )
  })
}

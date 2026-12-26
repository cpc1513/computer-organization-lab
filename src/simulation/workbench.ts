export const kinds = {
  IN: [],
  CLOCK: [],
  OUT: ['I'],
  AND: ['A', 'B'],
  OR: ['A', 'B'],
  NOT: ['A'],
  XOR: ['A', 'B'],
  NAND: ['A', 'B'],
  NOR: ['A', 'B'],
  XNOR: ['A', 'B'],
  MUX: ['D0', 'D1', 'S'],
  ADD: ['A', 'B'],
  DFF: ['D', 'CLK'],
  REG: ['D', 'WE', 'CLK'],
} as const
export type Kind = keyof typeof kinds
export type Part = {
  id: string
  name: string
  kind: Kind
  x: number
  y: number
  width: number
  value: number
}
export type Edge = { from: string; to: string; pin: number }
export type Board = { parts: Part[]; edges: Edge[] }
export const sequential = (p: Part) => p.kind === 'DFF' || p.kind === 'REG'
export const ports = (p: Part) => kinds[p.kind] as readonly string[]
export const widthAt = (p: Part, i: number) =>
  ['S', 'WE', 'CLK'].includes(ports(p)[i]) ? 1 : p.width
export const mask = (width: number) => 2 ** width - 1
export const blank: Board = { parts: [], edges: [] }
export function example(type: string): Board {
  if (type === 'empty') return blank
  const clock = type === 'clock'
  const parts: [Kind, string, number, number, number?][] = clock
    ? [
        ['IN', 'D', 80, 130, 1],
        ['CLOCK', 'CLK', 80, 320],
        ['DFF', 'Q1', 340, 150],
        ['DFF', 'Q2', 560, 150],
        ['OUT', 'Y', 780, 150],
      ]
    : [
        ['IN', 'A', 60, 70, 1],
        ['IN', 'B', 60, 190, 1],
        ['IN', 'Cin', 60, 340],
        ['XOR', 'P', 270, 90],
        ['AND', 'G', 270, 240],
        ['XOR', 'S', 510, 90],
        ['AND', 'H', 510, 340],
        ['OR', 'C', 700, 260],
        ['OUT', 'Sum', 870, 90],
        ['OUT', 'Cout', 870, 260],
      ]
  const links = clock
    ? [
        [0, 2, 0],
        [1, 2, 1],
        [2, 3, 0],
        [1, 3, 1],
        [3, 4, 0],
      ]
    : [
        [0, 3, 0],
        [1, 3, 1],
        [0, 4, 0],
        [1, 4, 1],
        [3, 5, 0],
        [2, 5, 1],
        [3, 6, 0],
        [2, 6, 1],
        [4, 7, 0],
        [6, 7, 1],
        [5, 8, 0],
        [7, 9, 0],
      ]
  return {
    parts: parts.map(([kind, name, x, y, value = 0], i) => ({
      id: 'n' + i,
      kind,
      name,
      x,
      y,
      width: 1,
      value,
    })),
    edges:
      type === 'exercise'
        ? []
        : links.map(([a, b, pin]) => ({ from: 'n' + a, to: 'n' + b, pin })),
  }
}
export function wiringError(board: Board, e: Edge) {
  const a = board.parts.find((p) => p.id === e.from),
    b = board.parts.find((p) => p.id === e.to)
  if (!a || !b || a.kind === 'OUT' || !ports(b)[e.pin])
    return '请选择一个输出端和一个输入端。'
  if (board.edges.some((w) => w.to === e.to && w.pin === e.pin))
    return '多驱动：该输入已有信号源。请先选中原导线并删除。'
  const width = widthAt(b, e.pin)
  if (a.width !== width)
    return '位宽不符：输出 ' + a.width + ' 位，输入需要 ' + width + ' 位。'
  if (ports(b)[e.pin] === 'CLK' && a.kind !== 'CLOCK')
    return 'CLK 端请接时钟元件。'
  const seen = new Set<string>()
  function reaches(id: string): boolean {
    if (seen.has(id)) return false
    seen.add(id)
    const part = board.parts.find((p) => p.id === id)
    if (!part || sequential(part)) return false
    return (
      id === e.from || board.edges.some((w) => w.from === id && reaches(w.to))
    )
  }
  if (reaches(b.id))
    return '组合环：这条线会让输出直接反馈到输入。请通过触发器保存状态。'
  return ''
}
export type Values = Record<string, number | undefined>
export function evaluate(board: Board) {
  const values: Values = {},
    issues: { id: string; text: string }[] = []
  const inputs = new Map(board.edges.map((e) => [e.to + ':' + e.pin, e.from]))
  const parts = new Map(board.parts.map((p) => [p.id, p]))
  function read(id: string): number | undefined {
    if (Object.hasOwn(values, id)) return values[id]
    values[id] = undefined
    const p = parts.get(id)
    if (!p) return
    const { kind: k, width } = p
    if (sequential(p) || k === 'IN' || k === 'CLOCK')
      return (values[id] = p.value)
    const args = ports(p).map((_, i) => read(inputs.get(id + ':' + i) ?? ''))
    if (args.some((a) => a === undefined)) return
    const [a, b, s] = args as number[]
    const raw =
      k === 'OUT'
        ? a
        : k === 'NOT'
          ? ~a
          : k === 'AND'
            ? a & b
            : k === 'NAND'
              ? ~(a & b)
              : k === 'OR'
                ? a | b
                : k === 'NOR'
                  ? ~(a | b)
                  : k === 'XOR'
                    ? a ^ b
                    : k === 'XNOR'
                      ? ~(a ^ b)
                      : k === 'MUX'
                        ? s
                          ? b
                          : a
                        : a + b
    return (values[id] = (raw & mask(width)) >>> 0)
  }
  for (const p of board.parts) {
    ports(p).forEach((name, i) => {
      if (!inputs.has(p.id + ':' + i))
        issues.push({ id: p.id, text: p.name + ' · ' + name + ' 输入悬空' })
    })
    read(p.id)
  }
  return { values, issues }
}
// All registers sample the same pre-edge snapshot.
export function tick(board: Board) {
  const { values } = evaluate(board)
  return {
    ...board,
    parts: board.parts.map((p) => {
      if (p.kind === 'CLOCK') return { ...p, value: 1 - p.value }
      if (!sequential(p)) return p
      const [d, en, clk] = ports(p).map(
        (_, i) =>
          values[
            board.edges.find((e) => e.to === p.id && e.pin === i)?.from ?? ''
          ],
      )
      if (
        d === undefined ||
        (p.kind === 'REG' ? clk !== 0 || en !== 1 : en !== 0)
      )
        return p
      return { ...p, value: d }
    }),
  }
}
export function table(board: Board) {
  const ins = board.parts.filter((p) => p.kind === 'IN'),
    outs = board.parts.filter((p) => p.kind === 'OUT')
  if (
    ins.length === 0 ||
    outs.length === 0 ||
    ins.length > 6 ||
    board.parts.some(
      (p) => p.width !== 1 || sequential(p) || p.kind === 'CLOCK',
    ) ||
    evaluate(board).issues.length
  )
    return null
  const rows = Array.from({ length: 2 ** ins.length }, (_, n) => {
    const bits = ins.map((_, j) => (n >> (ins.length - 1 - j)) & 1)
    const { values } = evaluate({
      ...board,
      parts: board.parts.map((p) =>
        p.kind === 'IN' ? { ...p, value: bits[ins.indexOf(p)] } : p,
      ),
    })
    const results = outs.map((p) => values[p.id])
    const sum = bits.reduce<number>((a, b) => a + b, 0)
    const expected = [sum % 2, sum >> 1]
    return {
      bits,
      results,
      expected,
      pass: expected.every((v, i) => v === results[i]),
    }
  })
  return { ins, outs, rows, adder: ins.length === 3 && outs.length === 2 }
}

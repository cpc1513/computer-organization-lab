export type Mode = 'Moore' | 'Mealy'
export type Node = { name: string; x: number; y: number; out: string }
export type Arc = { from: number; to: number; when: string; out: string }
export type Design = {
  mode: Mode
  inputs: number
  outputs: number
  start: number
  nodes: Node[]
  arcs: Arc[]
}
export const bits = (n: number, w: number) => n.toString(2).padStart(w, '0')
export const node = (i: number, x: number, y: number, out = '0'): Node => ({
  name: 'S' + i,
  x,
  y,
  out,
})
export function preset(kind: string): Design {
  const base: Design = {
    mode: 'Moore',
    inputs: 1,
    outputs: 1,
    start: 0,
    nodes: [],
    arcs: [],
  }
  const edges = (items: [number, number, string, string?][]) =>
    items.map(([from, to, when, out = '0']) => ({ from, to, when, out }))
  if (kind === 'traffic')
    return {
      ...base,
      inputs: 2,
      outputs: 4,
      nodes: [
        node(0, 175, 115, '0010'),
        node(1, 605, 115, '0110'),
        node(2, 605, 355, '1000'),
        node(3, 175, 355, '1001'),
      ],
      arcs: edges([
        [0, 0, '1-'],
        [0, 1, '0-'],
        [1, 2, '--'],
        [2, 2, '-1'],
        [2, 3, '-0'],
        [3, 0, '--'],
      ]).map((e) => ({ ...e, out: '0000' })),
    }
  if (kind === 'moore')
    return {
      ...base,
      nodes: [node(0, 175, 115), node(1, 605, 115), node(2, 390, 355, '1')],
      arcs: edges([
        [0, 0, '1'],
        [0, 1, '0'],
        [1, 1, '0'],
        [1, 2, '1'],
        [2, 1, '0'],
        [2, 0, '1'],
      ]),
    }
  if (kind === 'mealy')
    return {
      ...base,
      mode: 'Mealy',
      nodes: [node(0, 175, 230), node(1, 605, 230)],
      arcs: edges([
        [0, 0, '1'],
        [0, 1, '0'],
        [1, 1, '0'],
        [1, 0, '1', '1'],
      ]),
    }
  return base
}
export function encode(d: Design, i: number, hot: boolean) {
  return bits(
    hot ? 2 ** i : i,
    hot ? d.nodes.length : Math.max(1, Math.ceil(Math.log2(d.nodes.length))),
  )
}
export function matches(pattern: string, x: string) {
  return (
    pattern.length === x.length &&
    [...pattern].every((v, i) => v === '-' || v === x[i])
  )
}
export function rows(d: Design) {
  return d.nodes.flatMap((s, q) =>
    Array.from({ length: 2 ** d.inputs }, (_, i) => {
      const x = bits(i, d.inputs)
      const found = d.arcs.filter((e) => e.from === q && matches(e.when, x))
      const edge = found.length === 1 ? found[0] : undefined
      return { q, x, found, edge, out: d.mode === 'Moore' ? s.out : edge?.out }
    }),
  )
}
export function validate(d: Design) {
  const issues: string[] = []
  if (!d.nodes.length) return ['请先添加一个初始状态。']
  d.nodes.forEach((s, i) => {
    if (
      !s.name.trim() ||
      d.nodes.some((n, j) => j !== i && n.name.trim() === s.name.trim())
    )
      issues.push('状态 ' + i + ' 名称为空或重复')
  })
  for (const r of rows(d))
    if (!r.edge)
      issues.push(
        d.nodes[r.q].name +
          ' · 输入 ' +
          r.x +
          (r.found.length ? ' 条件冲突' : ' 缺少转移'),
      )
  const reached = new Set([d.start])
  for (const q of reached)
    for (const e of d.arcs) if (e.from === q) reached.add(e.to)
  const unreachable = d.nodes.filter((_, i) => !reached.has(i))
  return [...issues, ...unreachable.map((s) => s.name + ' 从初态不可达')]
}
// Replace one concrete row while preserving all other cases covered by a wildcard.
export function editRow(
  d: Design,
  q: number,
  x: string,
  to: number,
  out: string,
) {
  const arcs = d.arcs.flatMap((e) => {
    if (e.from !== q || !matches(e.when, x)) return [e]
    return Array.from({ length: 2 ** d.inputs }, (_, i) => bits(i, d.inputs))
      .filter((v) => v !== x && matches(e.when, v))
      .map((when) => ({ ...e, when }))
  })
  if (to >= 0) arcs.push({ from: q, to, when: x, out })
  return { ...d, arcs }
}
export function removeNode(d: Design, i: number) {
  const shift = (v: number) => (v > i ? v - 1 : v)
  return {
    ...d,
    start: d.start === i ? 0 : shift(d.start),
    nodes: d.nodes.filter((_, j) => i !== j),
    arcs: d.arcs
      .filter((e) => e.from !== i && e.to !== i)
      .map((e) => ({ ...e, from: shift(e.from), to: shift(e.to) })),
  }
}
export function step(d: Design, q: number, x: string) {
  const r = rows(d).find((row) => row.q === q && row.x === x)
  if (!r?.edge) return null
  const to = r.edge.to
  return {
    q,
    x,
    to,
    before: r.out!,
    after:
      d.mode === 'Moore'
        ? d.nodes[to].out
        : (rows(d).find((row) => row.q === to && row.x === x)?.out ?? '?'),
    arc: d.arcs.indexOf(r.edge),
  }
}
export type Frame = NonNullable<ReturnType<typeof step>>
export function trace(d: Design, sequence: string[]) {
  let q = d.start
  const log: Frame[] = []
  for (const x of sequence) {
    const f = step(d, q, x)
    if (!f) break
    log.push(f)
    q = f.to
  }
  return log
}
// Expand each on-set minterm without covering a specified zero. Unused state codes are don't-cares.
export function simplify(ones: string[], zeros: string[]) {
  const candidates = new Set<string>()
  for (const word of ones) {
    for (const reverse of [false, true]) {
      let term = word
      for (let j = 0; j < word.length; j++) {
        const i = reverse ? word.length - j - 1 : j
        const test = term.slice(0, i) + '-' + term.slice(i + 1)
        if (!zeros.some((z) => matches(test, z))) term = test
      }
      candidates.add(term)
    }
  }
  const pending = new Set(ones),
    terms: string[] = []
  while (pending.size) {
    let best = '',
      score = 0
    for (const c of candidates) {
      const count = Array.from(pending).filter((w) => matches(c, w)).length
      const priority = count * 100 - c.replaceAll('-', '').length
      if (priority > score) {
        best = c
        score = priority
      }
    }
    if (!best) throw Error('真值表存在冲突')
    terms.push(best)
    for (const x of pending) if (matches(best, x)) pending.delete(x)
  }
  // Later groups can jointly cover an earlier group. Drop it before teaching the expression.
  for (let i = terms.length - 1; i >= 0; i--) {
    if (
      ones.every((word) =>
        terms.some((term, j) => j !== i && matches(term, word)),
      )
    )
      terms.splice(i, 1)
  }
  return terms
}
export function derive(d: Design, hot: boolean) {
  const w = encode(d, 0, hot).length
  const names = (s: string, n: number) =>
    Array.from({ length: n }, (_, i) => s + (n - 1 - i))
  const vars = [...names('Q', w), ...names('X', d.inputs)]
  const table = rows(d)
  if (table.some((r) => !r.edge)) return []
  return [...names('D', w), ...names('Y', d.outputs)].map((name, i) => {
    const ones: string[] = [],
      zeros: string[] = []
    for (const r of table) {
      const word = encode(d, r.q, hot) + r.x
      const value = encode(d, r.edge!.to, hot) + r.out
      ;(value[i] === '1' ? ones : zeros).push(word)
    }
    const terms = simplify(ones, zeros)
    const expression = (term: string) =>
      [...term]
        .map((v, j) => (v === '-' ? '' : (v === '0' ? '¬' : '') + vars[j]))
        .filter(Boolean)
        .join(' · ') || '1'
    return { name, ones, terms, expression }
  })
}

export const choices = (n: number) =>
  Array.from({ length: 2 ** n }, (_, i) => bits(i, n))

// Visit pairs of reachable states breadth first to find a shortest counterexample.
export function verifyDesign(d: Design, reference: Design) {
  if (
    d.mode !== reference.mode ||
    d.inputs !== reference.inputs ||
    d.outputs !== reference.outputs
  )
    return { message: '请按题目设置机型和输入输出位数。' }
  if (validate(d).length) return { message: '请先处理设计检查中的问题。' }
  const pending = [{ a: d.start, b: reference.start, path: [] as string[] }]
  const seen = new Set<string>()
  for (const { a, b, path } of pending) {
    const key = a + ':' + b
    if (seen.has(key)) continue
    seen.add(key)
    for (const x of choices(d.inputs)) {
      const left = step(d, a, x)!,
        right = step(reference, b, x)!
      const seq = [...path, x]
      for (const phase of ['before', 'after'] as const) {
        if (left[phase] !== right[phase])
          return {
            message:
              '第 ' +
              seq.length +
              ' 拍' +
              (phase === 'before' ? '沿前' : '沿后') +
              '，期望 ' +
              right[phase] +
              '，实际 ' +
              left[phase] +
              '。',
            example: seq.join(' '),
          }
      }
      pending.push({ a: left.to, b: right.to, path: seq })
    }
  }
  return { message: '验证通过。所有可达状态组合的输入与输出行为均符合题意。' }
}

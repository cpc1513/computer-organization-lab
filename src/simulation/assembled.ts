import {
  BASE,
  DATA,
  LIMIT,
  initialMachine,
  execute,
  Diagnostic,
  hex,
  reg,
  type Program,
  type Machine,
  type Frame,
} from './teachingC.ts'

export const sources = [
  'PC',
  'IR',
  'A',
  'B',
  'Imm',
  'SrcB',
  'ALU',
  'Zero',
  'Read',
  'WB',
  'Next',
] as const
export type Signal = (typeof sources)[number]
export const standard = {
  fetch: 'PC',
  decode: 'IR',
  read: 'IR',
  lhs: 'A',
  b0: 'B',
  b1: 'Imm',
  rhs: 'SrcB',
  address: 'ALU',
  store: 'B',
  w0: 'ALU',
  w1: 'Read',
  wd: 'WB',
  test: 'Zero',
  base: 'PC',
  pcIn: 'Next',
} as const
export type Pin = keyof typeof standard
export const pins = Object.keys(standard) as Pin[]
export const names: Record<Pin, string> = {
  fetch: '指令存储器 · 地址',
  decode: '控制器 · 指令',
  read: '寄存器堆 · 编号字段',
  lhs: 'ALU · A',
  b0: '操作数选择 · 0',
  b1: '操作数选择 · 1',
  rhs: 'ALU · B',
  address: '数据存储器 · 地址',
  store: '数据存储器 · 写入值',
  w0: '写回选择 · 0',
  w1: '写回选择 · 1',
  wd: '寄存器堆 · 写入值',
  test: '分支判断 · Zero',
  base: '下一地址 · PC',
  pcIn: 'PC · 下一地址',
}
const deps: Record<Signal, Pin[]> = {
  PC: [],
  IR: ['fetch'],
  A: ['read'],
  B: ['read'],
  Imm: ['decode'],
  SrcB: ['b0', 'b1', 'decode'],
  ALU: ['lhs', 'rhs', 'decode'],
  Zero: ['lhs', 'rhs', 'decode'],
  Read: ['address', 'decode'],
  WB: ['w0', 'w1', 'decode'],
  Next: ['base', 'test', 'decode'],
}
export type Net = Partial<Record<Pin, Signal>>
export const groups = [
  'R 运算',
  '立即数',
  'lw',
  'sw',
  'beq',
  'bne',
  '乘除',
  '读 HI/LO',
]
export const controls = [
  'ALUSrc',
  'RegDst',
  'RegWrite',
  'MemRead',
  'MemWrite',
  'MemtoReg',
  'Branch',
  'NotEq',
  'HiLoWrite',
  'ALU',
] as const
export const defaultControls = [
  '011000000F',
  '101000000F',
  '101101000+',
  '100010000+',
  '000000100-',
  '000000110-',
  '000000001F',
  '011000000F',
]
export type Design = { net: Net; rules: string[] }
export const standardDesign = (): Design => ({
  net: { ...standard },
  rules: [...defaultControls],
})
export function check(net: Net) {
  const errors: string[] = []
  const done = new Set<Pin>(),
    visiting = new Set<Pin>()
  function visit(k: Pin) {
    if (done.has(k)) return
    if (visiting.has(k)) {
      errors.push('组合环 · ' + names[k])
      return
    }
    const s = net[k]
    if (!s) {
      errors.push('悬空 · ' + names[k])
      return
    }
    if ((s === 'Zero') !== (k === 'test'))
      errors.push('位宽不匹配 · ' + names[k])
    visiting.add(k)
    deps[s].forEach(visit)
    visiting.delete(k)
    done.add(k)
  }
  pins.forEach(visit)
  return [...new Set(errors)]
}
const functions: Record<number, Frame['op']> = {
  32: 'add',
  34: 'sub',
  42: 'slt',
  43: 'sltu',
  36: 'and',
  37: 'or',
  38: 'xor',
  39: 'nor',
  4: 'sllv',
  7: 'srav',
  24: 'mult',
  26: 'div',
  18: 'mflo',
  16: 'mfhi',
}
const opcodes: Record<number, Frame['op']> = {
  35: 'lw',
  43: 'sw',
  4: 'beq',
  5: 'bne',
  8: 'addi',
  13: 'ori',
  15: 'lui',
}
function decode(word: number) {
  const opcode = word >>> 26
  const op = opcode ? opcodes[opcode] : functions[word & 63]
  if (!op) throw Error('控制器收到无效指令 ' + hex(word))
  const group = opcode
    ? (({ 35: 2, 43: 3, 4: 4, 5: 5 } as Record<number, number>)[opcode] ?? 1)
    : op === 'mult' || op === 'div'
      ? 6
      : op === 'mflo' || op === 'mfhi'
        ? 7
        : 0
  return { op, group }
}
export function groupOf(word: number) {
  return decode(word).group
}
export function studentStep(p: Program, m: Machine, design: Design) {
  const { net, rules } = design
  const bus: Partial<Record<Signal, number>> = { PC: m.pc }
  function read(k: Pin): number {
    return output(net[k]!)
  }
  function output(s: Signal): number {
    if (bus[s] !== undefined) return bus[s]!
    let n = 0
    switch (s) {
      case 'IR': {
        const addr = read('fetch')
        const i = p.instructions[(addr - BASE) / 4]
        if (!i)
          throw Error('取指地址 ' + hex(addr) + ' 无效，请检查 fetch 与 pcIn')
        n = i.word
        break
      }
      case 'A':
      case 'B':
        n = m.regs[(read('read') >>> (s === 'A' ? 21 : 16)) & 31]
        break
      case 'Imm': {
        const v = read('decode')
        n = v >>> 26 === 13 || v >>> 26 === 15 ? v & 65535 : (v << 16) >> 16
        break
      }
      case 'SrcB':
        n = read(rule[0] === '1' ? 'b1' : 'b0')
        break
      case 'ALU':
      case 'Zero': {
        const a = read('lhs'),
          b = read('rhs')
        let val: number
        switch (operation) {
          case 'add':
          case 'addi':
          case 'lw':
          case 'sw':
            val = a + b
            break
          case 'sub':
          case 'beq':
          case 'bne':
            val = a - b
            break
          case 'and':
            val = a & b
            break
          case 'or':
          case 'ori':
            val = a | b
            break
          case 'xor':
            val = a ^ b
            break
          case 'nor':
            val = ~(a | b)
            break
          case 'sllv':
            val = b << a
            break
          case 'srav':
            val = b >> a
            break
          case 'slt':
            val = Number(a < b)
            break
          case 'sltu':
            val = Number(a >>> 0 < b >>> 0)
            break
          case 'lui':
            val = b << 16
            break
          case 'mfhi':
            val = m.hi
            break
          case 'mflo':
            val = m.lo
            break
          case 'mult':
            val = Math.imul(a, b)
            break
          case 'div':
            val = Math.trunc(a / b)
            break
        }
        n = s === 'Zero' ? Number((val | 0) === 0) : val | 0
        break
      }
      case 'Read':
        n = rule[3] === '1' ? m.memory[location()] : 0
        break
      case 'WB':
        n = read(rule[5] === '1' ? 'w1' : 'w0')
        break
      case 'Next':
        n =
          (read('base') +
            4 +
            (rule[6] === '1' && read('test') !== Number(rule[7])
              ? ((read('decode') << 16) >> 16) * 4
              : 0)) >>>
          0
        break
    }
    bus[s] = n
    return n
  }
  function location() {
    const addr = read('address'),
      k = (addr - DATA) / 4
    if (!Number.isInteger(k) || k < 0 || k >= m.memory.length)
      throw Error(
        '数据地址 ' +
          hex(addr) +
          ' 未映射或未对齐，请检查 address、ALU 和访存使能',
      )
    return k
  }
  // check() validates the combinational graph before the first step.
  const { op, group } = decode(read('decode'))
  const rule = rules[group]
  const operation = rule[9] === '+' ? 'add' : rule[9] === '-' ? 'sub' : op
  const post = { ...m, regs: m.regs.slice(), pc: read('pcIn') >>> 0 }
  const dest =
    rule[2] === '1' ? (read('read') >>> (rule[1] === '1' ? 11 : 16)) & 31 : 0
  if (rule[3] === '1') location()
  if (rule[4] === '1') {
    post.memory = m.memory.slice()
    post.memory[location()] = read('store')
  }
  if (rule[8] === '1') {
    if (!['mult', 'div'].includes(operation))
      throw Error('HI/LO 写使能需要选择乘除运算')
    const a = read('lhs'),
      b = read('rhs')
    if (operation === 'div' && !b) throw Error('除数为 0，请检查操作数选择')
    const product = BigInt(a) * BigInt(b)
    post.lo =
      operation === 'div'
        ? Math.trunc(a / b) | 0
        : Number(BigInt.asIntN(32, product))
    post.hi = operation === 'div' ? (a % b) | 0 : Number(product >> 32n)
  }
  if (dest) post.regs[dest] = read('wd')
  for (const pin of pins) read(pin)
  // Evaluate outputs even if a student has disconnected all their consumers.
  for (const s of sources) output(s)
  return {
    post,
    op,
    bus,
    group,
    rule,
    dest,
    operation,
    a: read('lhs'),
    b: read('rhs'),
    value: read('wd'),
    address: read('address'),
    store: read('store'),
  }
}
type Student = ReturnType<typeof studentStep>
export type Comparison = {
  reference: Frame
  actual?: Student
  fault?: string
  pin?: Pin
}
function compare(
  f: Frame,
  s: Student,
  d: Design,
): Pick<Comparison, 'fault' | 'pin'> {
  const expected = defaultControls[groupOf(f.inst.word)]
  const diff = controls.filter((_, i) => s.rule[i] !== expected[i])
  const err = (text: string, ...path: Pin[]) => {
    const pin = path.find((k) => d.net[k] !== standard[k])
    const reason = pin
      ? names[pin] + ' 接到了 ' + d.net[pin] + '，应接 ' + standard[pin]
      : diff.length
        ? '检查 ' + groups[s.group] + ' 的 ' + diff.join('、')
        : '检查译码和数据来源'
    return { fault: text + '。' + reason, pin }
  }
  if (s.post.pc !== f.post.pc)
    return err(
      '下一 PC 应为 ' + hex(f.post.pc) + '，实际 ' + hex(s.post.pc),
      'pcIn',
      'base',
      'test',
      'decode',
      'lhs',
      'rhs',
      'b0',
      'read',
      'fetch',
    )
  if (
    s.rule[4] !== expected[4] ||
    (f.op === 'sw' && (s.address !== f.address || s.store !== f.value))
  )
    return err(
      '存储器写入不一致',
      'address',
      'store',
      'lhs',
      'rhs',
      'b1',
      'decode',
      'read',
      'fetch',
    )
  if (s.rule[3] !== expected[3] || (f.op === 'lw' && s.address !== f.address))
    return err(
      '读取地址或读使能不一致',
      'address',
      'lhs',
      'rhs',
      'b1',
      'decode',
      'read',
      'fetch',
    )
  if (s.dest !== f.dest || s.rule[2] !== expected[2])
    return err(
      '写回目标应为 ' +
        (f.dest ? reg(f.dest) : '无') +
        '，实际 ' +
        (s.dest ? reg(s.dest) : '无'),
      'read',
      'decode',
      'fetch',
    )
  if (s.dest && s.value !== f.value)
    return err(
      reg(f.dest) + ' 应写入 ' + f.value + '，实际 ' + s.value,
      'wd',
      f.op === 'lw' ? 'w1' : 'w0',
      'lhs',
      'rhs',
      expected[0] === '1' ? 'b1' : 'b0',
      'read',
      'decode',
      'fetch',
    )
  if (
    s.post.hi !== f.post.hi ||
    s.post.lo !== f.post.lo ||
    s.rule[8] !== expected[8]
  )
    return err('HI/LO 更新错误', 'lhs', 'rhs', 'b0', 'read', 'decode')
  return {}
}
export function compareProgram(p: Program, d: Design) {
  const errors = check(d.net)
  if (errors.length) throw Error(errors.join('、'))
  let ref = initialMachine(p),
    machine = initialMachine(p)
  const steps: Comparison[] = []
  while (ref.pc !== BASE + 4 * p.instructions.length) {
    if (steps.length >= LIMIT)
      throw new Diagnostic(
        p.instructions[(ref.pc - BASE) / 4].token,
        '达到执行步数上限',
      )
    const reference = execute(p, ref)
    try {
      const actual = studentStep(p, machine, d)
      const row = { reference, actual, ...compare(reference, actual, d) }
      steps.push(row)
      if (row.fault) break
      machine = actual.post
      ref = reference.post
    } catch (error) {
      steps.push({ reference, fault: (error as Error).message })
      break
    }
  }
  return steps
}

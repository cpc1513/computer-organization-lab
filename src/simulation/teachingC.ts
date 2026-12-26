// A bounded teaching C front end. User text is tokenized and never executed as JavaScript.
export const BASE = 0x00400000
export const DATA = 0x1000
export const LIMIT = 10000
export const hex = (n: number) =>
  '0x' + (n >>> 0).toString(16).padStart(8, '0').toUpperCase()
export const binary = (n: number, w = 32) =>
  (n >>> 0).toString(2).padStart(w, '0').slice(-w)
export const reg = (i: number) =>
  '$' +
  [
    'zero',
    'at',
    'v0',
    'v1',
    'a0',
    'a1',
    'a2',
    'a3',
    't0',
    't1',
    't2',
    't3',
    't4',
    't5',
    't6',
    't7',
    's0',
    's1',
    's2',
    's3',
    's4',
    's5',
    's6',
    's7',
    't8',
    't9',
    'k0',
    'k1',
    'gp',
    'sp',
    'fp',
    'ra',
  ][i]
type Token = { s: string; line: number; column: number }
export class Diagnostic extends Error {
  line: number
  column: number
  constructor(t: Token, message: string) {
    super(message)
    this.line = t.line
    this.column = t.column
  }
}
function lex(src: string) {
  const list: Token[] = []
  let line = 1,
    column = 1
  const re =
    /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|0[xX][0-9a-fA-F]+|\d+|[a-zA-Z_]\w*|<<=|>>=|\+\+|--|&&|\|\||<<|>>|[+\-*/%&|^!=<>]=|./gy
  for (const match of src.matchAll(re)) {
    const s = match[0]
    const t = { s, line, column }
    if (s === '/' && src.startsWith('/*', match.index!))
      throw new Diagnostic(t, '注释未闭合')
    if (!/^\s|^\/[/*]/.test(s)) list.push(t)
    const lines = s.split('\n')
    if (lines.length > 1) {
      line += lines.length - 1
      column = 1 + lines.at(-1)!.length
    } else column += s.length
  }
  list.push({ s: '', line, column })
  return list
}
type Expr = {
  t: Token
  op: string
  a?: Expr
  b?: Expr
  alt?: Expr
  index?: Expr
}
type Variable = {
  name: string
  register?: number
  base?: number
  length: number
  line: number
}
const rcode = {
  add: 32,
  sub: 34,
  slt: 42,
  sltu: 43,
  and: 36,
  or: 37,
  xor: 38,
  nor: 39,
  sllv: 4,
  srav: 7,
  mult: 24,
  div: 26,
  mflo: 18,
  mfhi: 16,
}
const icode = { lw: 35, sw: 43, beq: 4, bne: 5, addi: 8, ori: 13, lui: 15 }
type R = keyof typeof rcode
type I = keyof typeof icode
type Op = R | I
type Guard = { variable: Variable; index: number }
export type Instruction = {
  word: number
  op: Op
  asm: string
  token: Token
  group: number
  guard?: Guard
}
export type Program = {
  instructions: Instruction[]
  variables: Variable[]
  size: number
  source: string
}
const precedence = [
  '||',
  '&&',
  '|',
  '^',
  '&',
  '== !=',
  '< <= > >=',
  '<< >>',
  '+ -',
  '* / %',
]
const temps = [3, 4, 5, 6, 7, 24, 25, 26, 27, 28, 30]
export function compile(source: string): Program {
  if (source.length > 16000)
    throw new Diagnostic(
      { s: '', line: 1, column: 1 },
      '程序过长，请控制在 16000 个字符以内。',
    )
  const tokens = lex(source)
  let pos = 0,
    group = 0,
    size = 0,
    at = tokens[0]
  const instructions: Instruction[] = [],
    variables: Variable[] = [],
    returns: number[] = []
  const scopes = [new Map<string, Variable>()]
  const loops: { breaks: number[]; continues: number[] }[] = []
  const peek = () => tokens[pos]
  const take = () => tokens[pos++]
  function accept(s: string) {
    if (peek().s !== s) return false
    take()
    return true
  }
  function expect(s: string) {
    if (!accept(s))
      throw new Diagnostic(
        peek(),
        '这里需要 ' + s + '，读到 ' + (peek().s || '程序末尾'),
      )
  }
  function begin(t: Token) {
    at = t
    group++
  }
  function variable(t: Token) {
    for (const scope of [...scopes].reverse()) {
      const v = scope.get(t.s)
      if (v) return v
    }
    throw new Diagnostic(
      t,
      '未声明的变量或不支持的语法：' + t.s + '。本实验只支持 int 和一维数组。',
    )
  }
  function atom(): Expr {
    const t = peek()
    if (accept('(')) {
      const e = expr()
      expect(')')
      return e
    }
    if (['-', '!', '~', '+'].includes(t.s)) {
      take()
      return { t, op: 'u' + t.s, a: atom() }
    }
    if (/^\d/.test(t.s)) {
      take()
      if (/^0\d/.test(t.s) || Number(t.s) > 2147483647)
        throw new Diagnostic(
          t,
          '请使用 0 到 2147483647 的十进制或十六进制常量。',
        )
      return { t, op: 'number' }
    }
    if (
      [
        'float',
        'double',
        'char',
        'long',
        'unsigned',
        'short',
        'void',
        'switch',
        'do',
        'struct',
        'const',
        'static',
        'printf',
        'scanf',
      ].includes(t.s)
    )
      throw new Diagnostic(t, '暂不支持 ' + t.s + '，请使用 int、条件和循环。')
    if (!/^[a-zA-Z_]/.test(t.s))
      throw new Diagnostic(t, '需要整数、变量或括号表达式。')
    take()
    if (peek().s === '(')
      throw new Diagnostic(t, '暂不支持函数调用，请直接编写整数运算。')
    const index = accept('[') ? expr() : undefined
    if (index) expect(']')
    return { t, op: 'id', index }
  }
  function expr(min = 0): Expr {
    let a = atom()
    for (;;) {
      const t = peek(),
        rank = precedence.findIndex((p) => p.split(' ').includes(t.s))
      if (min === 0 && accept('?')) {
        const yes = expr()
        expect(':')
        return { t, op: '?', a, b: yes, alt: expr() }
      }
      if (rank < min) return a
      take()
      a = { t, op: t.s, a, b: expr(rank + 1) }
    }
  }
  function r(op: R, d: number, a: number, b: number) {
    const word = ((a << 21) | (b << 16) | (d << 11) | rcode[op]) >>> 0
    const args =
      op === 'mult' || op === 'div'
        ? [a, b]
        : op === 'mfhi' || op === 'mflo'
          ? [d]
          : op === 'sllv' || op === 'srav'
            ? [d, b, a]
            : [d, a, b]
    instructions.push({
      word,
      op,
      asm: op + ' ' + args.map(reg).join(', '),
      token: at,
      group,
    })
  }
  function imm(op: I, t: number, s: number, k: number, guard?: Guard) {
    if ((op === 'beq' || op === 'bne') && (k < -32768 || k > 32767))
      throw new Diagnostic(at, '分支距离超出 16 位偏移范围。')
    const word = ((icode[op] << 26) | (s << 21) | (t << 16) | (k & 65535)) >>> 0
    const asm =
      op +
      ' ' +
      (op === 'lw' || op === 'sw'
        ? reg(t) + ', ' + k + '(' + reg(s) + ')'
        : op === 'lui'
          ? reg(t) + ', ' + k
          : op === 'beq' || op === 'bne'
            ? reg(s) + ', ' + reg(t) + ', ' + k
            : reg(t) + ', ' + reg(s) + ', ' + k)
    instructions.push({ word, op, asm, token: at, group, guard })
    return instructions.length - 1
  }
  function jump() {
    return imm('beq', 0, 0, 0)
  }
  function patch(i: number, target = instructions.length) {
    const off = target - i - 1,
      inst = instructions[i]
    if (Math.abs(off) > 32767) throw new Diagnostic(inst.token, '分支过长')
    inst.word = ((inst.word & 0xffff0000) | (off & 65535)) >>> 0
    inst.asm = inst.asm.replace(/-?\d+$/, String(off))
  }
  function temp(depth: number) {
    if (depth >= temps.length)
      throw new Diagnostic(at, '表达式嵌套过深，请拆成多个语句。')
    return temps[depth]
  }
  function constant(d: number, n: number) {
    if (n >= -32768 && n <= 32767) imm('addi', d, 0, n)
    else {
      imm('lui', d, 0, n >>> 16)
      imm('ori', d, d, n & 65535)
    }
  }
  function address(e: Expr, v: Variable, depth: number) {
    if (!e.index || v.base === undefined)
      throw new Diagnostic(e.t, '请核对 ' + v.name + ' 的数组下标。')
    const t = generate(e.index, depth)
    const guard = { variable: v, index: t }
    const pos = instructions.length
    r('add', t, t, t)
    instructions[pos].guard = guard
    r('add', t, t, t)
    return t
  }
  function operation(op: string, d: number, b: number) {
    switch (op) {
      case '+':
        r('add', d, d, b)
        break
      case '-':
        r('sub', d, d, b)
        break
      case '*':
      case '/':
      case '%':
        r(op === '*' ? 'mult' : 'div', 0, d, b)
        r(op === '%' ? 'mfhi' : 'mflo', d, 0, 0)
        break
      case '&':
      case '|':
      case '^':
        r(op === '&' ? 'and' : op === '|' ? 'or' : 'xor', d, d, b)
        break
      case '<<':
      case '>>':
        r(op === '<<' ? 'sllv' : 'srav', d, b, d)
        break
      case '==':
      case '!=':
        r('xor', d, d, b)
        r('sltu', d, 0, d)
        break
      case '<':
      case '>=':
        r('slt', d, d, b)
        break
      case '>':
      case '<=':
        r('slt', d, b, d)
        break
      default:
        throw new Diagnostic(at, '不支持该运算符 ' + op)
    }
    if (['==', '<=', '>='].includes(op)) {
      constant(b, 1)
      r('xor', d, d, b)
    }
  }
  function generate(e: Expr, depth = 0): number {
    const d = temp(depth)
    if (e.op === 'number') constant(d, Number(e.t.s))
    else if (e.op === 'id') {
      const v = variable(e.t)
      if (v.register !== undefined && !e.index) r('add', d, v.register, 0)
      else {
        const offset = address(e, v, depth)
        imm('lw', d, offset, v.base!)
      }
    } else {
      generate(e.a!, depth)
      switch (e.op) {
        case '?': {
          const other = imm('beq', 0, d, 0)
          generate(e.b!, depth)
          const end = jump()
          patch(other)
          generate(e.alt!, depth)
          patch(end)
          break
        }
        case 'u+':
          break
        case 'u-':
          r('sub', d, 0, d)
          break
        case 'u~':
          r('nor', d, d, 0)
          break
        case 'u!':
          r('sltu', d, 0, d)
          constant(temp(depth + 1), 1)
          r('xor', d, d, temp(depth + 1))
          break
        case '&&':
        case '||': {
          r('sltu', d, 0, d)
          const skip = imm(e.op === '&&' ? 'beq' : 'bne', 0, d, 0)
          generate(e.b!, depth)
          r('sltu', d, 0, d)
          patch(skip)
          break
        }
        default:
          operation(e.op, d, generate(e.b!, depth + 1))
      }
    }
    return d
  }
  function declaration() {
    expect('int')
    do {
      const t = peek()
      if (
        !/^[a-zA-Z_]/.test(t.s) ||
        [
          'int',
          'for',
          'while',
          'if',
          'else',
          'break',
          'continue',
          'return',
        ].includes(t.s)
      )
        throw new Diagnostic(t, '需要合法的变量名。')
      take()
      const scope = scopes.at(-1)!
      if (scope.has(t.s)) throw new Diagnostic(t, '重复声明 ' + t.s)
      const v: Variable = { name: t.s, length: 1, line: t.line }
      if (accept('[')) {
        let length = 0
        if (peek().s !== ']') {
          const len = take()
          length = Number(len.s)
          if (!Number.isInteger(length) || length <= 0)
            throw new Diagnostic(len, '数组长度须为正整数常量。')
        }
        expect(']')
        const values: Expr[] = []
        if (accept('=')) {
          expect('{')
          while (peek().s !== '}') {
            values.push(expr())
            if (!accept(',')) break
          }
          expect('}')
        }
        length = length || values.length
        if (!length || values.length > length || size + length > 256)
          throw new Diagnostic(
            t,
            '请核对初始化项数。所有数组合计最多 256 个元素。',
          )
        v.length = length
        v.base = DATA + size * 4
        for (let i = 0; i < length; i++)
          imm('sw', values[i] ? generate(values[i]) : 0, 0, v.base + 4 * i)
        size += length
      } else {
        const dest =
          8 + variables.filter((v) => v.register !== undefined).length
        if (dest > 23) throw new Diagnostic(t, '最多支持 16 个标量变量。')
        v.register = dest
        if (accept('=')) {
          const value = generate(expr())
          r('add', dest, value, 0)
        } else constant(dest, 0)
      }
      scope.set(t.s, v)
      variables.push(v)
    } while (accept(','))
  }
  function assignment() {
    const prefix = peek().s === '++' || peek().s === '--' ? take().s : ''
    const ref = atom()
    if (ref.op !== 'id')
      throw new Diagnostic(ref.t, '赋值左侧需要变量或数组元素。')
    const v = variable(ref.t)
    const op = prefix || peek().s
    if (!prefix && op) take()
    const dest = v.register
    const offset = dest === undefined ? address(ref, v, 0) : 0
    if (dest !== undefined && ref.index)
      throw new Diagnostic(ref.t, '标量不能使用下标。')
    const depth = dest === undefined ? 1 : 0
    let val = temp(depth)
    if (op === '=') val = generate(expr(), depth)
    else {
      if (dest === undefined) imm('lw', val, offset, v.base!)
      else r('add', val, dest, 0)
      if (op === '++' || op === '--')
        imm('addi', val, val, op === '++' ? 1 : -1)
      else if (
        ['+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(
          op,
        )
      )
        operation(op.slice(0, -1), val, generate(expr(), depth + 1))
      else throw new Diagnostic(ref.t, '需要赋值、复合赋值或独立自增自减语句。')
    }
    if (dest === undefined) imm('sw', val, offset, v.base!)
    else r('add', dest, val, 0)
  }
  function statement() {
    const first = peek()
    begin(first)
    if (accept(';')) return
    if (accept('{')) {
      scopes.push(new Map())
      while (!accept('}')) {
        if (!peek().s) throw new Diagnostic(peek(), '缺少右花括号 }')
        statement()
      }
      scopes.pop()
      return
    }
    if (accept('if')) {
      expect('(')
      const value = generate(expr())
      expect(')')
      const skip = imm('beq', 0, value, 0)
      statement()
      if (accept('else')) {
        const end = jump()
        patch(skip)
        statement()
        patch(end)
      } else patch(skip)
      return
    }
    if (first.s === 'for' || first.s === 'while') {
      const forLoop = take().s === 'for'
      scopes.push(new Map())
      expect('(')
      if (forLoop) {
        if (peek().s === 'int') declaration()
        else if (peek().s !== ';') assignment()
        expect(';')
      }
      const test = instructions.length
      begin(peek())
      let end = -1
      if (!forLoop || peek().s !== ';') end = imm('beq', 0, generate(expr()), 0)
      let inc = -1
      if (forLoop) {
        expect(';')
        inc = pos
        let nesting = 0
        while (nesting || peek().s !== ')') {
          if (!peek().s) throw new Diagnostic(peek(), 'for 缺少右括号')
          const s = take().s
          if (s === '(') nesting++
          if (s === ')') nesting--
        }
      }
      expect(')')
      const loop = { breaks: [] as number[], continues: [] as number[] }
      loops.push(loop)
      statement()
      loops.pop()
      loop.continues.forEach((i) => patch(i))
      const after = pos
      begin(first)
      if (inc >= 0) {
        pos = inc
        if (peek().s !== ')') {
          begin(peek())
          assignment()
        }
        expect(')')
        pos = after
      }
      patch(jump(), test)
      if (end >= 0) patch(end)
      loop.breaks.forEach((i) => patch(i))
      scopes.pop()
      return
    }
    if (accept('return')) {
      if (peek().s !== ';') {
        const v = generate(expr())
        r('add', 2, v, 0)
      }
      returns.push(jump())
    } else if (accept('break') || accept('continue')) {
      const loop = loops.at(-1)
      if (!loop) throw new Diagnostic(first, '只能在循环内使用该语句。')
      if (first.s === 'break') loop.breaks.push(jump())
      else loop.continues.push(jump())
    } else if (first.s === 'int') declaration()
    else assignment()
    expect(';')
  }

  if (peek().s === 'int' && tokens[1]?.s === 'main' && tokens[2]?.s === '(') {
    take()
    take()
    take()
    accept('void')
    expect(')')
    if (peek().s !== '{') throw new Diagnostic(peek(), 'main 需要函数体。')
    statement()
    if (peek().s) throw new Diagnostic(peek(), '仅支持单个 main 函数。')
  } else while (peek().s) statement()
  if (!instructions.length)
    throw new Diagnostic(at, '请输入至少一条可执行语句。')
  returns.forEach((i) => patch(i))
  return { source, instructions, variables, size }
}

export type Machine = {
  pc: number
  regs: number[]
  memory: number[]
  hi: number
  lo: number
}
export function initialMachine(p: Program): Machine {
  return {
    pc: BASE,
    regs: Array(32).fill(0),
    memory: Array(p.size).fill(0),
    hi: 0,
    lo: 0,
  }
}
const decode = (map: Record<string, number>) =>
  Object.fromEntries(Object.entries(map).map(([op, n]) => [n, op])) as Record<
    number,
    Op
  >
const functions = decode(rcode),
  opcodes = decode(icode)
export function execute(p: Program, pre: Machine) {
  const index = (pre.pc - BASE) / 4
  const inst = p.instructions[index]
  if (!inst) throw new Error('PC 越出程序范围')
  const { word, token, guard } = inst
  const opCode = word >>> 26,
    rs = (word >>> 21) & 31,
    rt = (word >>> 16) & 31,
    rd = (word >>> 11) & 31
  const imm = (word << 16) >> 16
  const op = opCode ? opcodes[opCode] : functions[word & 63]
  if (!op) throw new Diagnostic(token, '无法解码指令')
  const a = pre.regs[rs],
    readB = pre.regs[rt]
  const isBranch = op === 'beq' || op === 'bne'
  const b =
    isBranch || !opCode
      ? readB
      : op === 'ori' || op === 'lui'
        ? word & 65535
        : imm
  const dest =
    isBranch || op === 'sw' || op === 'mult' || op === 'div'
      ? 0
      : opCode
        ? rt
        : rd
  const post = { ...pre, pc: pre.pc + 4, regs: pre.regs.slice() }
  if (guard) {
    const i = pre.regs[guard.index]
    if (i < 0 || i >= guard.variable.length)
      throw new Diagnostic(
        token,
        guard.variable.name +
          '[' +
          i +
          '] 越界，有效下标为 0 至 ' +
          (guard.variable.length - 1) +
          '。',
      )
  }
  const checked = (value: number) => {
    if (value > 2147483647 || value < -2147483648)
      throw new Diagnostic(token, '有符号 int 运算超出 32 位范围。')
    return value
  }
  let alu = 0,
    taken = false
  switch (op) {
    case 'addi':
    case 'add':
      alu = checked(a + b)
      break
    case 'sub':
      alu = checked(a - b)
      break
    case 'and':
      alu = a & b
      break
    case 'or':
    case 'ori':
      alu = a | b
      break
    case 'nor':
      alu = ~(a | b)
      break
    case 'xor':
      alu = a ^ b
      break
    case 'slt':
      alu = Number(a < b)
      break
    case 'sltu':
      alu = Number(a >>> 0 < b >>> 0)
      break
    case 'lui':
      alu = b << 16
      break
    case 'sllv':
    case 'srav':
      if (a < 0 || a >= 32)
        throw new Diagnostic(token, '移位量必须在 0 到 31 之间。')
      if (op === 'sllv' && b < 0)
        throw new Diagnostic(token, '本实验不支持负数左移。')
      alu = op === 'sllv' ? checked(b * 2 ** a) : b >> a
      break
    case 'mult':
      alu = checked(a * b)
      post.lo = alu
      post.hi = alu < 0 ? -1 : 0
      break
    case 'div':
      if (!b) throw new Diagnostic(token, '除数不能为 0。')
      alu = checked(Math.trunc(a / b)) | 0
      post.lo = alu
      post.hi = (a % b) | 0
      break
    case 'mfhi':
      alu = pre.hi
      break
    case 'mflo':
      alu = pre.lo
      break
    case 'beq':
    case 'bne':
      alu = (a - b) | 0
      taken = op === 'beq' ? alu === 0 : alu !== 0
      if (taken) post.pc += 4 * imm
      break
    case 'lw':
    case 'sw':
      alu = (a + b) | 0
      break
  }
  const address = op === 'lw' || op === 'sw' ? alu : null
  let value = alu
  if (address !== null) {
    const k = (address - DATA) / 4
    if (!Number.isInteger(k) || k < 0 || k >= pre.memory.length)
      throw new Diagnostic(token, '访存地址无效：' + hex(address))
    if (op === 'lw') value = pre.memory[k]
    else {
      post.memory = pre.memory.slice()
      post.memory[k] = readB
      value = readB
    }
  }
  if (dest) post.regs[dest] = value
  return {
    pre,
    post,
    index,
    inst,
    op,
    opCode,
    rs,
    rt,
    rd,
    a,
    b,
    readB,
    imm,
    alu,
    dest,
    value,
    address,
    taken,
    isBranch,
  }
}
export type Frame = ReturnType<typeof execute>
export function run(p: Program, limit = LIMIT) {
  const frames: Frame[] = []
  let state = initialMachine(p)
  const exit = BASE + p.instructions.length * 4
  let error: Diagnostic | undefined
  while (state.pc !== exit) {
    try {
      if (frames.length >= limit)
        throw new Diagnostic(
          p.instructions[(state.pc - BASE) / 4].token,
          '达到 ' + limit + ' 条指令上限，请检查循环条件或缩短输入。',
        )
      const frame = execute(p, state)
      frames.push(frame)
      state = frame.post
    } catch (e) {
      if (e instanceof Diagnostic) {
        error = e
        break
      }
      throw e
    }
  }
  return { frames, error, state }
}
export function bitDetails(f: Frame, bit: number) {
  const sub = ['sub', 'beq', 'bne', 'slt', 'sltu'].includes(f.op)
  const right = sub ? ~f.b : f.b
  const a = (f.a >>> bit) & 1,
    b = (right >>> bit) & 1
  const lower = 2 ** bit - 1
  const cin = Number((f.a & lower) + (right & lower) + Number(sub) >= 2 ** bit)
  const xor = a ^ b,
    generate = a & b,
    propagate = xor & cin
  return {
    a,
    b,
    cin,
    xor,
    generate,
    propagate,
    sum: xor ^ cin,
    carry: generate | propagate,
    sub,
  }
}

export function effect(f: Frame) {
  if (f.isBranch)
    return (f.taken ? '分支成立' : '顺序执行') + ' → PC = ' + hex(f.post.pc)
  if (f.op === 'sw') return 'M[' + hex(f.alu) + '] ← ' + f.value
  if (f.op === 'lw') return reg(f.rt) + ' ← M[' + hex(f.alu) + '] = ' + f.value
  if (!f.dest) return 'HI = ' + f.post.hi + '，LO = ' + f.post.lo
  return reg(f.dest) + ' ← ' + f.value
}

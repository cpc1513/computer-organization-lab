export type MipsInstruction = {
  kind: 'add' | 'lw' | 'sw' | 'beq'
  rs: number
  rt: number
  rd?: number
  immediate?: number
}

export type MipsState = {
  pc: number
  registers: number[]
  memory: Record<number, number>
}

const signExtend16 = (value = 0) => (value & 0x8000 ? value | 0xffff0000 : value & 0xffff)
const word = (value: number) => value >>> 0

export const encodeMips = (instruction: MipsInstruction) => {
  const { kind, rs, rt, rd = 0, immediate = 0 } = instruction
  if (kind === 'add') return word(((rs & 31) << 21) | ((rt & 31) << 16) | ((rd & 31) << 11) | 0x20)
  const opcode = kind === 'lw' ? 0x23 : kind === 'sw' ? 0x2b : 0x04
  return word((opcode << 26) | ((rs & 31) << 21) | ((rt & 31) << 16) | (immediate & 0xffff))
}

export const decodeFields = (value: number) => ({
  opcode: value >>> 26,
  rs: (value >>> 21) & 31,
  rt: (value >>> 16) & 31,
  rd: (value >>> 11) & 31,
  shamt: (value >>> 6) & 31,
  funct: value & 63,
  immediate: value & 0xffff,
})

export const initialMipsState = (): MipsState => ({
  pc: 0x00400000,
  registers: Array.from({ length: 32 }, () => 0),
  memory: { 0x1000: 17, 0x1004: 42, 0x1008: 7 },
})

export const executeMips = (instruction: MipsInstruction, state: MipsState): MipsState => {
  const registers = [...state.registers]
  const memory = { ...state.memory }
  const immediate = signExtend16(instruction.immediate)
  let pc = state.pc + 4

  if (instruction.kind === 'add') registers[instruction.rd ?? 0] = word(registers[instruction.rs] + registers[instruction.rt])
  if (instruction.kind === 'lw') registers[instruction.rt] = memory[word(registers[instruction.rs] + immediate)] ?? 0
  if (instruction.kind === 'sw') memory[word(registers[instruction.rs] + immediate)] = registers[instruction.rt]
  if (instruction.kind === 'beq' && registers[instruction.rs] === registers[instruction.rt]) pc += immediate << 2
  registers[0] = 0
  return { pc, registers, memory }
}

export const registerName = (index: number) => {
  const names = ['zero', 'at', 'v0', 'v1', 'a0', 'a1', 'a2', 'a3', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 's0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 't8', 't9', 'k0', 'k1', 'gp', 'sp', 'fp', 'ra']
  return `$${names[index]}`
}

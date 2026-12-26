export type DemoInstruction = {
  kind: 'lw' | 'sw' | 'add' | 'beq'
  label: string
  shortLabel: string
  opcode: number
  funct: number
  rs: number
  rt: number
  rd: number
  immediate: number
}

export type DemoState = {
  pc: number
  registers: number[]
  memory: Record<number, number>
}

export const demoInstructions: DemoInstruction[] = [
  { kind: 'lw', label: 'lw $t0, 4($s1)', shortLabel: 'LW · 读存储器', opcode: 0x23, funct: 0, rs: 17, rt: 8, rd: 0, immediate: 4 },
  { kind: 'sw', label: 'sw $t0, 0($s1)', shortLabel: 'SW · 写存储器', opcode: 0x2b, funct: 0, rs: 17, rt: 8, rd: 0, immediate: 0 },
  { kind: 'add', label: 'add $t0, $t1, $t2', shortLabel: 'ADD · R 型运算', opcode: 0, funct: 0x20, rs: 9, rt: 10, rd: 8, immediate: 0 },
  { kind: 'beq', label: 'beq $t1, $t2, 2', shortLabel: 'BEQ · 相等则分支', opcode: 0x04, funct: 0, rs: 9, rt: 10, rd: 0, immediate: 2 },
]

export const createDemoState = (): DemoState => {
  const registers = Array.from({ length: 32 }, () => 0)
  registers[9] = 5
  registers[10] = 5
  registers[17] = 0x1000
  return { pc: 0x00400000, registers, memory: { 0x1000: 17, 0x1004: 42, 0x1008: 7 } }
}

const signExtend16 = (value: number) => value & 0x8000 ? value | 0xffff0000 : value & 0xffff
const word = (value: number) => value >>> 0

export const runSingleCycle = (instruction: DemoInstruction, state: DemoState) => {
  const rsValue = state.registers[instruction.rs]
  const rtValue = state.registers[instruction.rt]
  const signImm = signExtend16(instruction.immediate)
  const isMemory = instruction.kind === 'lw' || instruction.kind === 'sw'
  const isRType = instruction.kind === 'add'
  const isBranch = instruction.kind === 'beq'
  const control = {
    RegWrite: instruction.kind === 'lw' || isRType ? 1 : 0,
    RegDst: isRType ? 1 : instruction.kind === 'lw' ? 0 : null,
    ALUSrc: isMemory ? 1 : 0,
    Branch: isBranch ? 1 : 0,
    MemWrite: instruction.kind === 'sw' ? 1 : 0,
    MemtoReg: instruction.kind === 'lw' ? 1 : isRType ? 0 : null,
    ALUOp: isRType ? '10' : isBranch ? '01' : '00',
    ALUControl: isBranch ? '110' : '010',
  }
  const srcA = rsValue
  const srcB = control.ALUSrc ? signImm : rtValue
  const aluResult = word(isBranch ? srcA - srcB : srcA + srcB)
  const zero = aluResult === 0 ? 1 : 0
  const readData = state.memory[aluResult] ?? 0
  const writeReg = control.RegDst ? instruction.rd : instruction.rt
  const result = control.MemtoReg ? readData : aluResult
  const pcPlus4 = state.pc + 4
  const shiftedImmediate = signImm << 2
  const pcBranch = pcPlus4 + shiftedImmediate
  const pcSrc = control.Branch & zero
  const nextPc = pcSrc ? pcBranch : pcPlus4
  const registers = [...state.registers]
  const memory = { ...state.memory }
  if (control.RegWrite) registers[writeReg] = result
  if (control.MemWrite) memory[aluResult] = rtValue
  registers[0] = 0

  return {
    instructionWord: (instruction.opcode << 26) | (instruction.rs << 21) | (instruction.rt << 16) | (isRType ? (instruction.rd << 11) | instruction.funct : instruction.immediate & 0xffff),
    rsValue, rtValue, signImm, srcA, srcB, aluResult, zero, readData, writeReg, result,
    pcPlus4, shiftedImmediate, pcBranch, pcSrc, nextPc, control,
    nextState: { pc: nextPc, registers, memory },
  }
}

export type SingleCycleResult = ReturnType<typeof runSingleCycle>

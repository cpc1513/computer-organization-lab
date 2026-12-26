import type { ReactNode } from 'react'
import { VisualHost } from './shared'
import { visualTitles } from '../content/course'
import {
  AbstractionDiagram,
  CmosNandDiagram,
  CmosNotDiagram,
  DynamicPowerDiagram,
  NoiseMarginDiagram,
  NumberBaseDiagram,
  SignedBitsDiagram,
  SignExtensionDiagram,
} from './BinaryDiagrams'
import {
  BooleanAlgebraDiagram,
  DecoderDiagram,
  DelayGlitchDiagram,
  KmapDiagram,
  LogicGatesDiagram,
  MuxDiagram,
  SevenSegmentDiagram,
  TruthCircuitDiagram,
} from './CombinationalDiagrams'
import {
  DFlipFlopDiagram,
  FsmDiagram,
  PipelineDiagram,
  RegisterFileDiagram,
  SetupHoldDiagram,
  SrLatchDiagram,
  SynchronousLoopDiagram,
} from './SequentialDiagrams'
import {
  AluDiagram,
  CounterShiftDiagram,
  FullAdderDiagram,
  Ieee754Diagram,
  MemoryArrayDiagram,
  RamCellDiagram,
  RippleCarryDiagram,
  ShifterDiagram,
} from './BlocksDiagrams'
import {
  AddressingModesDiagram,
  BranchAddressDiagram,
  CompilePipelineDiagram,
  EndianDiagram,
  InstructionEncodingDiagram,
  MipsRegistersDiagram,
  StackFramesDiagram,
} from './ArchitectureDiagrams'
import {
  ControlDecoderDiagram,
  CriticalPathDiagram,
  ImplementationLevelsDiagram,
  PerformanceEquationDiagram,
  SingleCycleDiagram,
} from './MicroarchitectureDiagrams'
import {
  AmatDiagram,
  CacheMappingDiagram,
  LruDiagram,
  MemoryHierarchyDiagram,
  MmioDiagram,
  PageReplacementDiagram,
  SetAssociativeDiagram,
  UartSpiPwmDiagram,
  VirtualMemoryDiagram,
} from './MemoryDiagrams'

const diagrams: Record<string, () => ReactNode> = {
  abstraction: AbstractionDiagram,
  'number-base': NumberBaseDiagram,
  'signed-bits': SignedBitsDiagram,
  'sign-extension': SignExtensionDiagram,
  'noise-margin': NoiseMarginDiagram,
  'cmos-not': CmosNotDiagram,
  'cmos-nand': CmosNandDiagram,
  'dynamic-power': DynamicPowerDiagram,
  'logic-gates': LogicGatesDiagram,
  'boolean-algebra': BooleanAlgebraDiagram,
  'truth-circuit': TruthCircuitDiagram,
  kmap: KmapDiagram,
  mux: MuxDiagram,
  decoder: DecoderDiagram,
  'seven-segment': SevenSegmentDiagram,
  'delay-glitch': DelayGlitchDiagram,
  'sr-latch': SrLatchDiagram,
  'd-flipflop': DFlipFlopDiagram,
  'register-file': RegisterFileDiagram,
  'synchronous-loop': SynchronousLoopDiagram,
  fsm: FsmDiagram,
  'setup-hold': SetupHoldDiagram,
  pipeline: PipelineDiagram,
  'full-adder': FullAdderDiagram,
  'ripple-carry': RippleCarryDiagram,
  alu: AluDiagram,
  shifter: ShifterDiagram,
  ieee754: Ieee754Diagram,
  'counter-shift': CounterShiftDiagram,
  'memory-array': MemoryArrayDiagram,
  'ram-cell': RamCellDiagram,
  'mips-registers': MipsRegistersDiagram,
  'instruction-encoding': InstructionEncodingDiagram,
  endian: EndianDiagram,
  'compile-pipeline': CompilePipelineDiagram,
  'branch-address': BranchAddressDiagram,
  'stack-frames': StackFramesDiagram,
  'addressing-modes': AddressingModesDiagram,
  'implementation-levels': ImplementationLevelsDiagram,
  'single-cycle': SingleCycleDiagram,
  'control-decoder': ControlDecoderDiagram,
  'performance-equation': PerformanceEquationDiagram,
  'critical-path': CriticalPathDiagram,
  'memory-hierarchy': MemoryHierarchyDiagram,
  amat: AmatDiagram,
  'cache-mapping': CacheMappingDiagram,
  'set-associative': SetAssociativeDiagram,
  lru: LruDiagram,
  'virtual-memory': VirtualMemoryDiagram,
  'page-replacement': PageReplacementDiagram,
  mmio: MmioDiagram,
  'uart-spi-pwm': UartSpiPwmDiagram,
}

export function DiagramLibrary({ id }: { id: string }) {
  const Diagram = diagrams[id]
  if (!Diagram) return null
  return (
    <VisualHost id={id} title={visualTitles[id]}>
      <Diagram />
    </VisualHost>
  )
}

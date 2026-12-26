import { useMemo, useRef } from 'react'
import { Line } from '@react-three/drei'
import { TextSprite } from './TextSprite'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SceneCanvas } from './SceneCanvas'

export type SceneKind = 'cmos' | 'logic' | 'flipflop' | 'alu' | 'mips' | 'cache' | 'vm'
type Signals = Record<string, number>

const cyan = '#55e6d2'
const amber = '#e3b466'
const dim = '#27414b'
const activeColor = (active?: boolean) => active ? cyan : dim

function Block({ position, size = [1.4, 1, 0.55], label, sublabel, active = false, warning = false }: {
  position: [number, number, number]
  size?: [number, number, number]
  label: string
  sublabel?: string
  active?: boolean
  warning?: boolean
}) {
  const color = warning ? '#e87567' : active ? cyan : '#29424c'
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={active || warning ? '#173d43' : '#14242d'} emissive={color} emissiveIntensity={active || warning ? 0.28 : 0.06} metalness={0.55} roughness={0.35} />
      </mesh>
      <TextSprite position={[0, 0, size[2] / 2 + 0.06]} label={label} sublabel={sublabel} active={active} warning={warning} />
    </group>
  )
}

function SignalDot({ from, to, color = cyan, offset = 0 }: { from: [number, number, number]; to: [number, number, number]; color?: string; offset?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const start = useMemo(() => new THREE.Vector3(...from), [from])
  const end = useMemo(() => new THREE.Vector3(...to), [to])
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = reduced ? 0.55 : (clock.elapsedTime * 0.42 + offset) % 1
    ref.current.position.lerpVectors(start, end, t)
  })
  return <mesh ref={ref}><sphereGeometry args={[0.065, 12, 12]} /><meshBasicMaterial color={color} /></mesh>
}

function Wire({ points, active = true, color }: { points: [number, number, number][]; active?: boolean; color?: string }) {
  const wireColor = color ?? activeColor(active)
  return <>
    <Line points={points} color={wireColor} lineWidth={active ? 1.8 : 0.8} transparent opacity={active ? 0.95 : 0.5} />
    {active && points.length === 2 && <SignalDot from={points[0]} to={points[1]} color={wireColor} />}
  </>
}

function BitNode({ position, label, value }: { position: [number, number, number]; label: string; value: number }) {
  return <group position={position}><mesh><cylinderGeometry args={[0.29, 0.29, 0.15, 32]} /><meshStandardMaterial color={value ? '#164a48' : '#15252d'} emissive={value ? cyan : dim} emissiveIntensity={0.5} /></mesh><TextSprite position={[0, 0, 0.16]} label={`${label}  ${value}`} active={Boolean(value)} compact /></group>
}

function Board({ width = 8, depth = 3.6 }: { width?: number; depth?: number }) {
  return <mesh position={[0, -1.05, -0.35]} receiveShadow><boxGeometry args={[width, 0.12, depth]} /><meshStandardMaterial color="#0e1c24" metalness={0.45} roughness={0.6} /></mesh>
}

function CmosScene({ signals }: { signals: Signals }) {
  const input = signals.a ?? 0
  const output = input ? 0 : 1
  return <>
    <Board width={7} />
    <Block position={[0, 0.75, 0]} label="PMOS" sublabel={input ? 'OFF · 截止' : 'ON · 导通'} active={!input} />
    <Block position={[0, -0.45, 0]} label="NMOS" sublabel={input ? 'ON · 导通' : 'OFF · 截止'} active={Boolean(input)} />
    <Wire points={[[0, 1.65, 0], [0, 1.25, 0]]} active={!input} />
    <Wire points={[[0, 0.25, 0], [0, 0.05, 0]]} active={!input} />
    <Wire points={[[0, 0.05, 0], [0, -0.95, 0]]} active={Boolean(input)} />
    <Wire points={[[-2.7, 0.1, 0], [-0.72, 0.1, 0]]} active={Boolean(input)} color={input ? amber : dim} />
    <Wire points={[[0, 0.05, 0], [2.7, 0.05, 0]]} active={Boolean(output)} />
    <BitNode position={[-2.75, 0.1, 0]} label="IN" value={input} />
    <BitNode position={[2.75, 0.05, 0]} label="OUT" value={output} />
    <TextSprite position={[0, 1.83, 0]} label="VDD · 5 V" compact />
    <TextSprite position={[0, -1.15, 0]} label="GND · 0 V" compact />
  </>
}

function LogicScene({ signals }: { signals: Signals }) {
  const a = signals.a ?? 0, b = signals.b ?? 0, c = signals.c ?? 0
  const and = a & b, bc = b & c, y = and | bc
  return <>
    <Board />
    <BitNode position={[-3, 0.7, 0]} label="A" value={a} /><BitNode position={[-3, 0, 0]} label="B" value={b} /><BitNode position={[-3, -0.7, 0]} label="C" value={c} />
    <Block position={[-0.8, 0.55, 0]} label="AND" sublabel={`A · B = ${and}`} active={Boolean(and)} />
    <Block position={[-0.8, -0.55, 0]} label="AND" sublabel={`B · C = ${bc}`} active={Boolean(bc)} />
    <Block position={[1.25, 0, 0]} label="OR" sublabel={`Y = ${y}`} active={Boolean(y)} />
    <BitNode position={[3.15, 0, 0]} label="Y" value={y} />
    <Wire points={[[-2.7, 0.7, 0], [-1.5, 0.7, 0]]} active={Boolean(a)} /><Wire points={[[-2.7, 0, 0], [-1.5, 0.45, 0]]} active={Boolean(b)} />
    <Wire points={[[-2.7, 0, 0], [-1.5, -0.45, 0]]} active={Boolean(b)} /><Wire points={[[-2.7, -0.7, 0], [-1.5, -0.7, 0]]} active={Boolean(c)} />
    <Wire points={[[-0.1, 0.55, 0], [0.55, 0.25, 0]]} active={Boolean(and)} /><Wire points={[[-0.1, -0.55, 0], [0.55, -0.25, 0]]} active={Boolean(bc)} />
    <Wire points={[[1.95, 0, 0], [2.85, 0, 0]]} active={Boolean(y)} />
  </>
}

function FlipFlopScene({ signals }: { signals: Signals }) {
  const d = signals.d ?? 0, q = signals.q ?? 0, clk = signals.clk ?? 0
  return <>
    <Board width={8} />
    <BitNode position={[-3, 0.45, 0]} label="D" value={d} /><BitNode position={[-3, -0.65, 0]} label="CLK" value={clk} />
    <Block position={[0, 0, 0]} size={[2.2, 1.65, 0.7]} label="D FLIP-FLOP" sublabel={`↑ 采样 · Q = ${q}`} active={Boolean(clk)} />
    <BitNode position={[3, 0.35, 0]} label="Q" value={q} />
    <Wire points={[[-2.7, 0.45, 0], [-1.1, 0.45, 0]]} active={Boolean(d)} />
    <Wire points={[[-2.7, -0.65, 0], [-1.1, -0.55, 0]]} active={Boolean(clk)} color={clk ? amber : dim} />
    <Wire points={[[1.1, 0.35, 0], [2.7, 0.35, 0]]} active={Boolean(q)} />
    <TextSprite position={[0, 1.18, 0]} label="MASTER → SLAVE · EDGE TRIGGERED" compact />
  </>
}

function AluScene({ signals }: { signals: Signals }) {
  const shape = useMemo(() => {
    const value = new THREE.Shape()
    value.moveTo(-1.05, 1.15); value.lineTo(1.05, 0.65); value.lineTo(1.05, -0.65); value.lineTo(-1.05, -1.15); value.lineTo(-1.05, 1.15)
    return value
  }, [])
  const zero = signals.zero ?? 0, overflow = signals.overflow ?? 0
  return <>
    <Board />
    <group rotation={[0, 0, 0]}>
      <mesh position={[0, 0, -0.35]}><extrudeGeometry args={[shape, { depth: 0.7, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }]} /><meshStandardMaterial color="#17313b" emissive={cyan} emissiveIntensity={0.15} metalness={0.65} roughness={0.3} /></mesh>
      <TextSprite position={[0, 0, 0.45]} label="ALU" sublabel={signals.operation === 0 ? 'ADD' : signals.operation === 1 ? 'SUB' : signals.operation === 2 ? 'AND' : signals.operation === 3 ? 'OR' : 'SLT'} active />
    </group>
    <BitNode position={[-3, 0.6, 0]} label="A" value={signals.a ?? 0} /><BitNode position={[-3, -0.45, 0]} label="B" value={signals.b ?? 0} />
    <BitNode position={[3, 0, 0]} label="R" value={signals.result ?? 0} />
    <Wire points={[[-2.7, 0.6, 0], [-1.05, 0.55, 0]]} /><Wire points={[[-2.7, -0.45, 0], [-1.05, -0.4, 0]]} /><Wire points={[[1.05, 0, 0], [2.7, 0, 0]]} />
    <Block position={[1.9, -0.85, 0]} size={[0.85, 0.42, 0.35]} label="ZERO" active={Boolean(zero)} />
    <Block position={[-1.9, -0.85, 0]} size={[0.85, 0.42, 0.35]} label="OVF" active={Boolean(overflow)} warning={Boolean(overflow)} />
  </>
}

function MipsScene({ activeStage }: { activeStage: number }) {
  const stages = ['FETCH', 'DECODE', 'EXECUTE', 'MEMORY', 'WRITE BACK']
  return <>
    <Board width={10} depth={4.5} />
    <Block position={[-3.7, 0.65, 0]} size={[1.1, 0.8, 0.55]} label="PC" active={activeStage === 0 || activeStage === 4} />
    <Block position={[-2.1, 0.65, 0]} size={[1.35, 1.35, 0.55]} label="INSTR" sublabel="MEMORY" active={activeStage === 0} />
    <Block position={[0, 0.65, 0]} size={[1.55, 1.45, 0.55]} label="REGISTER" sublabel="FILE ×32" active={activeStage === 1 || activeStage === 4} />
    <Block position={[2.2, 0.65, 0]} size={[1.3, 1.2, 0.55]} label="ALU" sublabel="32 BIT" active={activeStage === 2} />
    <Block position={[3.85, 0.65, 0]} size={[1.25, 1.45, 0.55]} label="DATA" sublabel="MEMORY" active={activeStage === 3} />
    <Block position={[0, -0.85, 0]} size={[1.65, 0.55, 0.45]} label="CONTROL" sublabel="DECODER" active={activeStage === 1} />
    <Wire points={[[-3.15, 0.65, 0], [-2.78, 0.65, 0]]} active={activeStage === 0} />
    <Wire points={[[-1.42, 0.65, 0], [-0.78, 0.65, 0]]} active={activeStage === 1} />
    <Wire points={[[0.78, 0.65, 0], [1.55, 0.65, 0]]} active={activeStage === 2} />
    <Wire points={[[2.85, 0.65, 0], [3.22, 0.65, 0]]} active={activeStage === 3} />
    <Wire points={[[3.85, -0.1, 0], [0, -0.1, 0]]} active={activeStage === 4} />
    <Wire points={[[0, -0.57, 0], [0, -0.07, 0]]} active={activeStage === 1} color={activeStage === 1 ? amber : dim} />
    {stages.map((stage, index) => <TextSprite key={stage} position={[(index - 2) * 1.35, 1.75, 0]} label={stage} active={index === activeStage} compact />)}
  </>
}

function CacheScene({ signals }: { signals: Signals }) {
  const hit = signals.hit ?? 0
  return <>
    <Board width={8} depth={4} />
    <Block position={[0, 1.05, 0]} size={[2.2, 0.65, 0.65]} label="CPU" sublabel="ADDRESS REQUEST" active />
    <Block position={[0, 0.05, 0]} size={[3.4, 0.65, 0.65]} label="L1 CACHE" sublabel={hit ? 'HIT · FAST PATH' : 'MISS · FILL LINE'} active={Boolean(hit)} warning={!hit} />
    <Block position={[0, -0.85, 0]} size={[4.5, 0.55, 0.65]} label="MAIN MEMORY" sublabel="BLOCK TRANSFER" active={!hit} />
    <Wire points={[[0, 0.72, 0], [0, 0.38, 0]]} /><Wire points={[[0, -0.28, 0], [0, -0.56, 0]]} active={!hit} color={!hit ? amber : dim} />
    <TextSprite position={[-2.4, 0.1, 0]} label="1 ns → 100 ns" compact />
  </>
}

function VmScene({ signals }: { signals: Signals }) {
  const tlbHit = signals.tlbHit ?? 0, fault = signals.fault ?? 0
  return <>
    <Board width={9} depth={4} />
    <Block position={[-3.2, 0.45, 0]} size={[1.45, 1.1, 0.6]} label="VIRTUAL" sublabel={`VPN ${signals.vpn ?? 0}`} active />
    <Block position={[-0.95, 0.45, 0]} size={[1.45, 1.1, 0.6]} label="TLB" sublabel={tlbHit ? 'HIT' : 'MISS'} active={Boolean(tlbHit)} />
    <Block position={[1.05, -0.6, 0]} size={[1.65, 0.85, 0.6]} label="PAGE TABLE" sublabel={fault ? 'NOT VALID' : `PPN ${signals.ppn ?? '—'}`} active={!tlbHit} warning={Boolean(fault)} />
    <Block position={[3.15, 0.45, 0]} size={[1.45, 1.1, 0.6]} label="PHYSICAL" sublabel={fault ? 'PAGE FAULT' : `PPN ${signals.ppn ?? 0}`} active={!fault} warning={Boolean(fault)} />
    <Wire points={[[-2.47, 0.45, 0], [-1.68, 0.45, 0]]} />
    <Wire points={[[-0.22, 0.45, 0], [2.42, 0.45, 0]]} active={Boolean(tlbHit)} />
    <Wire points={[[-0.95, -0.1, 0], [0.22, -0.6, 0]]} active={!tlbHit} color={!tlbHit ? amber : dim} />
    <Wire points={[[1.88, -0.6, 0], [3.15, -0.1, 0]]} active={!tlbHit && !fault} color={!tlbHit ? amber : dim} />
  </>
}

export function DeviceScene({ kind, signals = {}, activeStage = 0, camera }: { kind: SceneKind; signals?: Signals; activeStage?: number; camera?: [number, number, number] }) {
  return <SceneCanvas camera={camera}>
    {kind === 'cmos' && <CmosScene signals={signals} />}
    {kind === 'logic' && <LogicScene signals={signals} />}
    {kind === 'flipflop' && <FlipFlopScene signals={signals} />}
    {kind === 'alu' && <AluScene signals={signals} />}
    {kind === 'mips' && <MipsScene activeStage={activeStage} />}
    {kind === 'cache' && <CacheScene signals={signals} />}
    {kind === 'vm' && <VmScene signals={signals} />}
  </SceneCanvas>
}

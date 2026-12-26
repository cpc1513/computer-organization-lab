import { Suspense, useEffect, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'

function ResponsiveCamera({ base }: { base: [number, number, number] }) {
  const { camera, size } = useThree()
  const [x, y, z] = base
  useEffect(() => {
    const aspect = size.width / size.height
    const distanceFactor = aspect < 1 ? 1.35 / aspect : 1
    camera.position.set(x, y * distanceFactor, z * distanceFactor)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height, x, y, z])
  return null
}

export function SceneCanvas({ children, camera = [0, 3.2, 9] }: { children: ReactNode; camera?: [number, number, number] }) {
  return (
    <div className="scene-canvas">
      <div className="scene-poster"><span>INITIALIZING DIGITAL BENCH</span><i /></div>
      <Canvas dpr={[1, 1.5]} camera={{ position: camera, fov: 42 }} gl={{ antialias: true, alpha: false }}>
        <color attach="background" args={['#0a1118']} />
        <fog attach="fog" args={['#0a1118', 10, 23]} />
        <ambientLight intensity={1.25} />
        <directionalLight position={[4, 7, 5]} intensity={2.2} color="#d9f3ef" />
        <directionalLight position={[-4, 2, -3]} intensity={1.1} color="#d6a85e" />
        <ResponsiveCamera base={camera} />
        <Suspense fallback={null}>{children}</Suspense>
        <Grid position={[0, -1.5, 0]} args={[18, 18]} cellSize={0.55} cellThickness={0.5} cellColor="#1b3540" sectionSize={2.75} sectionThickness={0.8} sectionColor="#28515b" fadeDistance={18} fadeStrength={1.5} infiniteGrid />
        <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={14} minPolarAngle={0.45} maxPolarAngle={1.48} />
      </Canvas>
      <div className="scene-corner scene-corner-tl" /><div className="scene-corner scene-corner-br" />
      <span className="scene-hint">拖动旋转 · 滚轮缩放</span>
    </div>
  )
}

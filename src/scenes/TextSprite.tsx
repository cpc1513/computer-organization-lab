import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

export function TextSprite({ position, label, sublabel, active = false, warning = false, compact = false }: {
  position: [number, number, number]
  label: string
  sublabel?: string
  active?: boolean
  warning?: boolean
  compact?: boolean
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = sublabel ? 180 : 112
    const context = canvas.getContext('2d')!
    const border = warning ? '#e87567' : active ? '#55e6d2' : '#36515b'
    context.fillStyle = '#0e1c24'
    context.fillRect(4, 4, 504, canvas.height - 8)
    context.strokeStyle = border
    context.lineWidth = active || warning ? 4 : 2
    context.strokeRect(4, 4, 504, canvas.height - 8)
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillStyle = active ? '#55e6d2' : warning ? '#e87567' : '#e2e9e6'
    context.font = `500 ${compact ? 39 : 44}px "IBM Plex Sans", "Microsoft YaHei", sans-serif`
    context.fillText(label, 256, sublabel ? 65 : 56, 470)
    if (sublabel) {
      context.fillStyle = '#9fb4b6'
      context.font = '400 29px "IBM Plex Mono", "Microsoft YaHei", monospace'
      context.fillText(sublabel, 256, 128, 470)
    }
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.minFilter = THREE.LinearFilter
    map.generateMipmaps = false
    return map
  }, [label, sublabel, active, warning, compact])
  useEffect(() => () => texture.dispose(), [texture])
  const width = compact ? 1.2 : 1.65
  const height = sublabel ? compact ? 0.43 : 0.58 : compact ? 0.27 : 0.36
  return <sprite position={position} scale={[width, height, 1]} renderOrder={20}><spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} /></sprite>
}

import {
  useRef,
  createContext,
  useContext,
  useId,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react'

const diagramColors = {
  ink: '#203d35',
  muted: '#687c74',
  line: '#c8d5ce',
  data: '#0b8477',
  control: '#4b64c4',
  warm: '#b8772e',
  soft: '#e2f1ea',
  surface: '#ffffff',
}

export function VisualHost({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  const [view, setView] = useState<'inline' | 'fit' | 'zoom'>('inline')
  const [revision, reset] = useState(0)
  const expanded = view !== 'inline'
  const zoomed = view === 'zoom'
  useEffect(() => {
    if (!expanded) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setView('inline')
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [expanded])
  return (
    <figure
      id={id}
      className={expanded ? 'visual-host is-expanded' : 'visual-host'}
    >
      <figcaption>
        <span>{title}</span>

        {expanded && (
          <button
            className="figure-zoom"
            onClick={() => setView(zoomed ? 'fit' : 'zoom')}
          >
            {zoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
            {zoomed ? '适宽' : '放大'}
          </button>
        )}
        <button
          onClick={() => setView(expanded ? 'inline' : 'fit')}
          aria-label={expanded ? '退出全屏图示' : `全屏查看${title}`}
        >
          {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          {expanded ? '退出' : '全屏'}
        </button>
        {!expanded && (
          <button
            className="lab-reset"
            onClick={() => reset(revision + 1)}
            aria-label={'重置' + title}
          >
            重置
          </button>
        )}
      </figcaption>
      <div className={zoomed ? 'visual-content zoomed' : 'visual-content'}>
        <div key={revision} className="lab-body">
          {children}
        </div>
      </div>
    </figure>
  )
}

const CanvasId = createContext('')
export function DiagramCanvas({
  children,
  viewBox = '0 0 900 430',
  label,
}: {
  children: ReactNode
  viewBox?: string
  label: string
}) {
  const uid = useId()
  const canvas = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const svg = canvas.current
    if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const changes = new MutationObserver((entries) => {
      const touched = new Set<Element>()
      for (const entry of entries) {
        const target =
          entry.target instanceof Element
            ? entry.target
            : entry.target.parentElement
        const text = target?.closest('text')
        if (text) touched.add(text)
      }
      for (const text of touched) {
        text.animate([{ fill: '#c87012', opacity: 0.45 }, { opacity: 1 }], {
          duration: 410,
        })
      }
    })
    changes.observe(svg, {
      characterData: true,
      childList: true,
      subtree: true,
    })
    return () => changes.disconnect()
  }, [])
  return (
    <CanvasId.Provider value={uid}>
      <div className="canvas-window">
        <svg
          ref={canvas}
          className="diagram-svg"
          viewBox={viewBox}
          role="group"
          aria-label={label}
        >
          <defs>
            <marker
              id={uid + '-arrow'}
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0 0L8 4L0 8Z" fill="#0b8477" />
            </marker>
            <marker
              id={uid + '-arrow-control'}
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0 0L8 4L0 8Z" fill="#4b64c4" />
            </marker>
            <pattern
              id={uid + '-grid'}
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M24 0H0V24"
                fill="none"
                stroke="#e5ebe7"
                strokeWidth=".7"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={'url(#' + uid + '-grid)'} />
          {children}
        </svg>
      </div>
    </CanvasId.Provider>
  )
}

export function BitButton({
  value,
  onChange,
  label,
  x = 0,
  y = 0,
}: {
  value: 0 | 1
  onChange: (value: 0 | 1) => void
  label: string
  x?: number
  y?: number
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      className="diagram-bit-button"
      role="button"
      tabIndex={0}
      aria-label={`${label}=${value}，点击切换`}
      onClick={() => onChange(value ? 0 : 1)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onChange(value ? 0 : 1)
      }}
    >
      <rect
        width="66"
        height="66"
        rx="7"
        className={value ? 'bit-surface active' : 'bit-surface'}
      />
      <text x="33" y="20" textAnchor="middle" className="diagram-small-label">
        {label}
      </text>
      <text x="33" y="51" textAnchor="middle" className="diagram-bit-value">
        {value}
      </text>
    </g>
  )
}

export function LogicGate({
  type,
  x,
  y,
  label,
  active = false,
}: {
  type: 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR'
  x: number
  y: number
  label?: string
  active?: boolean
}) {
  const color = active ? diagramColors.data : diagramColors.ink
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={active ? 'logic-gate active' : 'logic-gate'}
      color={color}
    >
      {(type === 'AND' || type === 'NAND') && (
        <path d="M0 0H28A32 32 0 0 1 28 64H0Z" />
      )}
      {(type === 'OR' || type === 'NOR') && (
        <path d="M0 0Q28 32 0 64Q18 64 42 52Q62 42 72 32Q62 22 42 12Q18 0 0 0Z" />
      )}
      {type === 'XOR' && (
        <>
          <path d="M10 0Q38 32 10 64Q28 64 52 52Q72 42 82 32Q72 22 52 12Q28 0 10 0Z" />
          <path d="M0 0Q28 32 0 64" fill="none" />
        </>
      )}
      {type === 'NOT' && <path d="M0 0L62 32L0 64Z" />}
      {(type === 'NOT' || type === 'NAND' || type === 'NOR') && (
        <circle
          cx={type === 'NOT' ? 69 : type === 'NAND' ? 67 : 79}
          cy="32"
          r="6"
        />
      )}
      {label && (
        <text x="30" y="88" textAnchor="middle" className="diagram-label">
          {label}
        </text>
      )}
    </g>
  )
}

export function Mux({
  x,
  y,
  select,
  label = 'MUX',
}: {
  x: number
  y: number
  select: 0 | 1
  label?: string
}) {
  return (
    <g transform={`translate(${x} ${y})`} className="diagram-mux">
      <path d="M0 0L44 10L44 80L0 90Z" />
      <text x="12" y="25" className="diagram-small-label">
        0
      </text>
      <text x="12" y="72" className="diagram-small-label">
        1
      </text>
      <text x="23" y="51" textAnchor="middle" className="diagram-small-label">
        {label}
      </text>
      <text x="22" y="110" textAnchor="middle" className="diagram-value">
        sel={select}
      </text>
    </g>
  )
}

export function Block({
  x,
  y,
  width,
  height,
  title,
  subtitle,
  active = false,
}: {
  x: number
  y: number
  width: number
  height: number
  title: string
  subtitle?: string
  active?: boolean
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={active ? 'diagram-block active' : 'diagram-block'}
    >
      <rect width={width} height={height} rx="5" />
      <text
        x={width / 2}
        y={height / 2 - (subtitle ? 6 : -5)}
        textAnchor="middle"
        className="diagram-label"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={width / 2}
          y={height / 2 + 20}
          textAnchor="middle"
          className="diagram-small-label"
        >
          {subtitle}
        </text>
      )}
    </g>
  )
}

export function Flow({
  d,
  active = true,
  control = false,
  width = 2,
}: {
  d: string
  active?: boolean
  control?: boolean
  width?: number
}) {
  const uid = useContext(CanvasId)
  return (
    <path
      d={d}
      className={`diagram-flow${active ? ' active' : ''}${control ? ' control' : ''}`}
      strokeWidth={width}
      markerEnd={
        active ? `url(#${uid}-arrow${control ? '-control' : ''})` : undefined
      }
    />
  )
}

export function StaticTable({
  headers,
  rows,
  highlight = -1,
}: {
  headers: string[]
  rows: (string | number)[][]
  highlight?: number
}) {
  return (
    <div className="diagram-table-wrap">
      <table className="diagram-table">
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr className={highlight === index ? 'highlight' : ''} key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function DiagramNote({ children }: { children: ReactNode }) {
  return <div className="diagram-note">{children}</div>
}

import { useRef, useState } from 'react'
import { encode, type Design, type Frame } from '../simulation/fsm'

export function FsmGraph({
  d,
  q,
  hot,
  selected,
  edge,
  source,
  next,
  last,
  beat,
  choose,
  selectEdge,
  move,
  add,
}: {
  d: Design
  q: number
  hot: boolean
  selected: number
  edge: number
  source: number
  next: Frame | null
  last?: Frame
  beat: number
  choose: (i: number) => void
  selectEdge: (i: number) => void
  move: (i: number, x: number, y: number) => void
  add: (x: number, y: number) => void
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [drag, set] = useState<{
    i: number
    x: number
    y: number
    dx: number
    dy: number
  } | null>(null)
  function pos(e: { clientX: number; clientY: number }) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      ref.current!.getScreenCTM()!.inverse(),
    )
  }
  const nodes = d.nodes.map((n, i) =>
    drag?.i === i ? { ...n, x: drag.x, y: drag.y } : n,
  )
  const paths = d.arcs.map((a, i) => {
    const p = nodes[a.from],
      t = nodes[a.to]
    const group = d.arcs
      .map((e, k) => (e.from === a.from && e.to === a.to ? k : -1))
      .filter((k) => k >= 0)
    const k = group.indexOf(i)
    if (a.from === a.to) {
      const sign = p.x < 390 ? -1 : 1
      const offset = (k - (group.length - 1) / 2) * 50
      const cx = p.x + sign * (116 + k * 14)
      return {
        path:
          'M' +
          (p.x + sign * 39) +
          ' ' +
          (p.y - 29) +
          'C' +
          cx +
          ' ' +
          (p.y - 104 + offset) +
          ' ' +
          cx +
          ' ' +
          (p.y + 104 + offset) +
          ' ' +
          (p.x + sign * 40) +
          ' ' +
          (p.y + 30),
        x: p.x + sign * (99 + k * 9),
        y: p.y + offset * 0.75,
      }
    }
    const dx = t.x - p.x,
      dy = t.y - p.y,
      len = Math.hypot(dx, dy) || 1
    const curved = d.arcs.some((e) => e.from === a.to && e.to === a.from)
    const bend = curved ? 68 + k * 69 : (k - (group.length - 1) / 2) * 76
    const cx = (p.x + t.x) / 2 - (dy * bend) / len,
      cy = (p.y + t.y) / 2 + (dx * bend) / len
    function end(n: typeof p) {
      const r = Math.hypot(cx - n.x, cy - n.y) || 1
      return n.x + ((cx - n.x) * 51) / r + ' ' + (n.y + ((cy - n.y) * 51) / r)
    }
    return {
      path: 'M' + end(p) + 'Q' + cx + ' ' + cy + ' ' + end(t),
      x: (p.x + 2 * cx + t.x) / 4,
      y: (p.y + 2 * cy + t.y) / 4,
    }
  })
  return (
    <svg
      ref={ref}
      className="fsm-graph"
      viewBox="0 0 780 470"
      aria-label="可编辑状态图"
      onDoubleClick={(e) => {
        if (e.target === ref.current) {
          const p = pos(e)
          add(p.x, p.y)
        }
      }}
    >
      <defs>
        {['#728b80', '#087655', '#555ac2'].map((color, i) => (
          <marker
            key={color}
            id={'studio-arrow' + i}
            markerUnits="userSpaceOnUse"
            markerWidth="13"
            markerHeight="13"
            refX="12"
            refY="6.5"
            orient="auto"
          >
            <path d="M0 0L13 6.5L0 13Z" fill={color} />
          </marker>
        ))}
      </defs>
      {!nodes.length && (
        <text x="390" y="225" textAnchor="middle" fill="#668579">
          双击画布或点击「添加状态」开始设计
        </text>
      )}
      {paths.map(({ path, x, y }, i) => {
        const a = d.arcs[i],
          mode = edge === i ? 2 : next?.arc === i ? 1 : 0
        const label = a.when + (d.mode === 'Mealy' ? ' / ' + a.out : '')
        const w = Math.max(48, label.length * 11 + 12)
        return (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={'编辑转移 ' + (i + 1)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') selectEdge(i)
            }}
            onClick={() => selectEdge(i)}
            className={'fsm-arc arc' + mode}
          >
            <path
              d={path}
              markerEnd={'url(#studio-arrow' + mode + ')'}
              fill="none"
              stroke={['#82978f', '#087655', '#555ac2'][mode]}
              strokeWidth={mode ? 3.5 : 2}
            />
            <path d={path} fill="none" stroke="transparent" strokeWidth="18" />
            <rect
              x={x - w / 2}
              y={y - 15}
              width={w}
              height="30"
              rx="7"
              fill="white"
              stroke={mode === 2 ? '#555ac2' : mode ? '#087655' : '#ccddd4'}
            />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontSize="16"
              fill={mode === 2 ? '#555ac2' : '#174d3e'}
            >
              {label}
            </text>
          </g>
        )
      })}
      {last && paths[last.arc] && (
        <circle
          key={beat}
          className="travel-dot"
          r="7"
          fill="#5d5bcd"
          style={{ offsetPath: 'path("' + paths[last.arc].path + '")' }}
        />
      )}
      {nodes.map((s, i) => (
        <g
          key={i}
          role="button"
          tabIndex={0}
          aria-label={'状态 ' + s.name}
          className="fsm-vertex"
          transform={'translate(' + s.x + ' ' + s.y + ')'}
          onKeyDown={(e) => {
            if (e.key === 'Enter') choose(i)
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            const p = pos(e)
            e.currentTarget.setPointerCapture(e.pointerId)
            set({ i, x: s.x, y: s.y, dx: p.x - s.x, dy: p.y - s.y })
          }}
          onPointerMove={(e) => {
            if (drag?.i === i) {
              const p = pos(e)
              set({
                ...drag,
                x: Math.round(p.x - drag.dx),
                y: Math.round(p.y - drag.dy),
              })
            }
          }}
          onPointerCancel={() => set(null)}
          onPointerUp={() => {
            set(null)
            if (
              drag?.i === i &&
              Math.hypot(d.nodes[i].x - s.x, d.nodes[i].y - s.y) > 5
            )
              move(i, s.x, s.y)
            else choose(i)
          }}
        >
          {i === d.start && (
            <text y="-62" fontSize="14" textAnchor="middle" fill="#166c53">
              初态 ↓
            </text>
          )}
          {(source === i || selected === i) && (
            <circle
              r="55"
              fill="none"
              stroke={source === i ? '#cc7e12' : '#5d5bcd'}
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          )}
          <circle
            r="48"
            fill={i === q ? '#d3f7e3' : '#fff'}
            stroke={i === q ? '#087655' : '#8cafa0'}
            strokeWidth={i === q ? 4 : 2}
          />
          <text textAnchor="middle" y="-13" fontSize="17" fontWeight="700">
            {s.name}
          </text>
          <text textAnchor="middle" y="8" fontSize="14">
            {encode(d, i, hot)}
          </text>
          {d.mode === 'Moore' && (
            <text textAnchor="middle" y="28" fontSize="14">
              Y={s.out}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}

const chips = [10, 15, 20, 25, 30]
const pictures = {
  cpu: (
    <>
      {chips.map((x) => (
        <g key={x}>
          <path d={`M${x} 4v32M4 ${x}h32`} stroke="#294a42" strokeWidth="3.6" />
          <path d={`M${x} 4v32M4 ${x}h32`} stroke="#efc975" strokeWidth="1.5" />
        </g>
      ))}
      <rect
        x="6"
        y="6"
        width="28"
        height="28"
        fill="#386458"
        stroke="#153e33"
        strokeWidth="2"
      />
      <path fill="#9ce4b8" d="M7 7h26v2H9v24H7z" />
      <rect
        x="11"
        y="11"
        width="18"
        height="18"
        fill="#7baf98"
        stroke="#193e36"
        strokeWidth="2"
      />
      <path fill="#deffd1" d="M12 12h16v3H15v13h-3z" />
      <path fill="#193e36" d="M16 16h8v8h-8zM8 29h2v2H8z" />
      <path fill="#e1c67d" d="M17 17h5v5h-5z" />
    </>
  ),
  code: (
    <>
      <path
        d="M9 33h7v-7h8v7h7v3H9z"
        fill="#90abd6"
        stroke="#233957"
        strokeWidth="2"
      />
      <rect
        x="3"
        y="5"
        width="34"
        height="23"
        rx="2"
        fill="#c4dcff"
        stroke="#243a60"
        strokeWidth="2"
      />
      <rect x="6" y="8" width="28" height="17" fill="#263e62" />
      <path
        fill="#92fdc7"
        d="M10 11h3v2h2v2h2v3h-2v2h-2v2h-3v-3h2v-2h2v-1h-2v-2h-2zM19 19h9v3h-9z"
      />
      <path fill="#fff" d="M5 6h30v1H5zM10 33h19v1H10z" />
    </>
  ),
  circuit: (
    <>
      <rect
        x="3"
        y="6"
        width="34"
        height="28"
        rx="2"
        stroke="#25473d"
        strokeWidth="2"
        fill="#75c19b"
      />
      <path d="M4 7h32v2H6v22H4z" fill="#bbf0b6" />
      <path
        d="M7 13h12v15h12M9 28v-6h21V11M25 9v8H10"
        stroke="#eff7bb"
        strokeWidth="1.5"
        fill="none"
      />
      <path d="M13 13v14m4-14v14m4-14v14" stroke="#234c3a" strokeWidth="2" />
      <rect
        x="10"
        y="16"
        width="14"
        height="8"
        fill="#264b44"
        stroke="#183b34"
        strokeWidth="2"
      />
      <rect
        x="28"
        y="10"
        width="6"
        height="6"
        fill="#ffe3a2"
        stroke="#755022"
        strokeWidth="2"
      />
      <path fill="#f5b85e" d="M12 29h3v4h-3zm5 0h3v4h-3zm5 0h3v4h-3z" />
    </>
  ),
  fsm: (
    <>
      <path
        d="M7 26V10h9m8 0h9v16m-5 4H12"
        fill="none"
        stroke="#563f7e"
        strokeWidth="2"
      />
      <path
        d="M11 6l5 4-5 4m18 7 4 5 4-5m-20 5-5 4 5 4"
        fill="none"
        stroke="#563f7e"
        strokeWidth="2"
      />
      {[
        [20, 10],
        [7, 30],
        [33, 30],
      ].map(([x, y], i) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          <path
            d="M-4 -6H4V-4H6V4H4V6H-4V4H-6V-4H-4Z"
            fill={i === 0 ? '#ffcf77' : '#b698ee'}
            stroke="#49336d"
            strokeWidth="2"
          />
          <path d="M-3 -3H2V-1H-1V2H-3Z" fill="white" />
        </g>
      ))}
    </>
  ),
}
export function LabArt({ type }: { type: keyof typeof pictures }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" shapeRendering="crispEdges">
      {pictures[type]}
    </svg>
  )
}

export function CoverArt() {
  return (
    <div className="cover-scene" aria-hidden="true">
      <svg viewBox="0 0 620 360" className="traces" fill="none">
        {[
          'M0 127h68l37 37h98',
          'M49 102h34l41 41h95',
          'M17 262h63l58-58h115',
          'M78 285h26l37-37h60',
          'M620 106h-45l-25 25h-50',
          'M620 129h-32l-26 26h-90',
          'M620 300h-80l-50-50h-56',
          'M620 318h-93l-49-49h-48',
        ].map((d) => (
          <path
            d={d}
            key={d}
            stroke="#68d599"
            strokeOpacity=".4"
            strokeWidth="1.5"
          />
        ))}
        {[
          [49, 102],
          [17, 262],
          [78, 285],
          [68, 127],
          [575, 106],
          [540, 300],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.5" fill="#65cd97" />
        ))}
        {[
          [125, 65],
          [540, 75],
          [42, 205],
          [508, 310],
          [584, 222],
          [174, 33],
        ].map(([x, y], i) => (
          <path
            key={x}
            transform={
              'translate(' + x + ' ' + y + ') scale(' + (i % 2 ? 0.7 : 1) + ')'
            }
            d="M-2-10H2V-3H5V-2H10V2H4V4H2V10H-2V4H-4V2H-10V-2H-5V-3H-2Z"
            fill={i % 3 ? '#81ebae' : '#ffdb86'}
          />
        ))}
      </svg>
      <img src="./computer.webp" fetchPriority="high" alt="" />
    </div>
  )
}

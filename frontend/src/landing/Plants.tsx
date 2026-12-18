// Simple hand-drawn style plants for the "same night, opposite advice" cards. Decorative only.
const ink = '#1f2937'
const base = { stroke: ink, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Flower({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#f2c230" {...base} strokeWidth={1.4}>
      <circle cx={x - 4} cy={y} r={4} /><circle cx={x + 4} cy={y} r={4} />
      <circle cx={x} cy={y - 4} r={4} /><circle cx={x} cy={y + 4} r={4} />
      <circle cx={x} cy={y} r={2} fill="#b8860b" stroke="none" />
    </g>
  )
}

export function MustardPlant() {
  return (
    <svg viewBox="0 0 120 140" className="h-36 w-36 shrink-0" aria-hidden="true" focusable="false">
      <path d="M8 128 Q34 123 60 128 T112 127" fill="none" stroke="#6b4a2f" strokeWidth={4} strokeLinecap="round" />
      <g fill="none" {...base}>
        <path d="M60 128 C58 104 62 82 60 42" />
        <path d="M60 98 C49 91 41 82 35 68" />
        <path d="M60 82 C71 74 79 65 84 52" />
        <path d="M60 64 C53 58 49 50 47 40" />
      </g>
      <g fill="#6aa84f" {...base} strokeWidth={1.4}>
        <path d="M60 112 C48 110 40 114 36 120 C48 122 56 120 60 112Z" />
        <path d="M60 106 C72 102 80 106 84 112 C72 114 64 114 60 106Z" />
      </g>
      <Flower x={35} y={64} /><Flower x={84} y={48} /><Flower x={47} y={36} /><Flower x={60} y={36} />
    </svg>
  )
}

export function PotatoPlant() {
  return (
    <svg viewBox="0 0 120 140" className="h-36 w-36 shrink-0" aria-hidden="true" focusable="false">
      <path d="M6 86 Q34 80 60 85 T114 84 L114 136 L6 136Z" fill="#7a5638" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
      <g fill="none" {...base}>
        <path d="M60 85 C60 66 58 52 60 34" />
        <path d="M60 102 C52 108 46 112 42 118" strokeWidth={1.4} />
        <path d="M60 102 C68 108 74 112 80 116" strokeWidth={1.4} />
      </g>
      <g fill="#6aa84f" {...base} strokeWidth={1.4}>
        <path d="M60 66 C46 58 34 62 28 72 C42 76 54 74 60 66Z" />
        <path d="M60 56 C74 48 86 52 92 62 C78 66 66 64 60 56Z" />
        <path d="M60 44 C50 36 42 36 38 44 C46 50 54 50 60 44Z" />
        <path d="M60 36 C70 28 78 28 82 36 C74 42 66 42 60 36Z" />
      </g>
      <g fill="#d2b074" {...base} strokeWidth={1.6}>
        <ellipse cx={40} cy={119} rx={11} ry={8} /><ellipse cx={82} cy={118} rx={12} ry={8.5} /><ellipse cx={60} cy={126} rx={9} ry={6} />
      </g>
      <g fill={ink}><circle cx={37} cy={118} r={1.2} /><circle cx={44} cy={121} r={1.2} /><circle cx={80} cy={116} r={1.2} /><circle cx={86} cy={120} r={1.2} /></g>
    </svg>
  )
}

export const NoIrrigateIcon = () => (
  <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true" focusable="false">
    <path d="M16 5 C16 5 8 14 8 19 a8 8 0 0 0 16 0 C24 14 16 5 16 5Z" fill="#bfe3ff" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
    <circle cx={16} cy={16} r={13} fill="none" stroke="#b91c1c" strokeWidth={3} />
    <path d="M7 25 L25 7" stroke="#b91c1c" strokeWidth={3} strokeLinecap="round" />
  </svg>
)

export const IrrigateIcon = () => (
  <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true" focusable="false">
    <path d="M16 5 C16 5 8 14 8 19 a8 8 0 0 0 16 0 C24 14 16 5 16 5Z" fill="#7ec8f5" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
  </svg>
)

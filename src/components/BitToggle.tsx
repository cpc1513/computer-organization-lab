export function BitToggle({ value, onChange, label }: { value: 0 | 1; onChange: (value: 0 | 1) => void; label: string }) {
  return (
    <button className={value ? 'bit-toggle is-on' : 'bit-toggle'} onClick={() => onChange(value ? 0 : 1)} aria-label={`${label}，当前为 ${value}，点击切换`} aria-pressed={Boolean(value)}>
      <span>{label}</span><strong>{value}</strong><i>{value ? 'HIGH' : 'LOW'}</i>
    </button>
  )
}

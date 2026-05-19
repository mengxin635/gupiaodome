import type { TimeRange } from '../../types'

const ranges: { label: string; value: TimeRange }[] = [
  { label: '1月', value: '1mo' },
  { label: '3月', value: '3mo' },
  { label: '6月', value: '6mo' },
  { label: '1年', value: '1y' },
  { label: '5年', value: '5y' },
]

interface Props {
  value: TimeRange
  onChange: (r: TimeRange) => void
}

export default function TimeRangeSelector({ value, onChange }: Props) {
  return (
    <div className="flex gap-1">
      {ranges.map((r) => {
        const isActive = value === r.value
        return (
          <button
            key={r.value}
            onClick={() => onChange(r.value)}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              isActive
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'bg-[var(--muted)] text-[var(--muted-foreground)]'
            }`}
          >
            {r.label}
          </button>
        )
      })}
    </div>
  )
}

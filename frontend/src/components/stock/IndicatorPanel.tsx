const allIndicators = ['MA', 'MACD', 'RSI', 'BOLL', 'KDJ']

interface Props {
  active: string[]
  onToggle: (name: string) => void
}

export default function IndicatorPanel({ active, onToggle }: Props) {
  return (
    <div className="flex gap-2 flex-wrap">
      {allIndicators.map((name) => {
        const isActive = active.includes(name)
        return (
          <button
            key={name}
            onClick={() => onToggle(name)}
            className={`px-3 py-1 rounded text-xs font-medium border transition-colors ${
              isActive
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]'
                : 'bg-transparent text-[var(--muted-foreground)] border-[var(--border)]'
            }`}
          >
            {name}
          </button>
        )
      })}
    </div>
  )
}

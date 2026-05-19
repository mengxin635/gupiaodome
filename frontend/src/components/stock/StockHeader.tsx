import type { StockOverview } from '../../types'
import { Star } from 'lucide-react'

interface Props {
  overview: StockOverview
  isFavorite: boolean
  onToggleFavorite: () => void
}

function fmt(n: number | null | undefined, decimals = 2): string {
  if (n == null) return '-'
  return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function fmtLarge(n: number | null | undefined): string {
  if (n == null) return '-'
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
  return n.toLocaleString()
}

export default function StockHeader({ overview, isFavorite, onToggleFavorite }: Props) {
  const changeColor = (overview.change_percent ?? 0) >= 0 ? 'text-green-500' : 'text-red-500'
  const changeSign = (overview.change_percent ?? 0) >= 0 ? '+' : ''

  return (
    <div className="flex items-start justify-between">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-bold">{overview.symbol}</h1>
          <span className="text-lg text-[var(--muted-foreground)]">
            {overview.name}
          </span>
          <button
            onClick={onToggleFavorite}
            className="p-1 rounded transition-colors"
            title={isFavorite ? '取消自选' : '添加自选'}
          >
            <Star
              size={20}
              fill={isFavorite ? '#f59e0b' : 'none'}
              color={isFavorite ? '#f59e0b' : 'var(--muted-foreground)'}
            />
          </button>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-bold">
            {overview.currency === 'CNY' ? '¥' : '$'}{fmt(overview.current_price)}
          </span>
          <span className={`text-lg font-medium ${changeColor}`}>
            {changeSign}{fmt(overview.change)} ({changeSign}{fmt(overview.change_percent)}%)
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
        <span className="text-[var(--muted-foreground)]">开盘</span>
        <span>{fmt(overview.open)}</span>
        <span className="text-[var(--muted-foreground)]">最高</span>
        <span>{fmt(overview.day_high)}</span>
        <span className="text-[var(--muted-foreground)]">最低</span>
        <span>{fmt(overview.day_low)}</span>
        <span className="text-[var(--muted-foreground)]">成交量</span>
        <span>{fmtLarge(overview.volume)}</span>
        <span className="text-[var(--muted-foreground)]">市值</span>
        <span>{fmtLarge(overview.market_cap)}</span>
        <span className="text-[var(--muted-foreground)]">市盈率</span>
        <span>{fmt(overview.pe_ratio)}</span>
      </div>
    </div>
  )
}

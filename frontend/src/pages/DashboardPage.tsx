import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { stockApi, watchlistApi } from '../services/api'
import { TrendingUp, TrendingDown, Star, ArrowRight } from 'lucide-react'

const CN_HIGHLIGHTS = [
  { symbol: '600519', name: '贵州茅台' },
  { symbol: '300750', name: '宁德时代' },
  { symbol: '000858', name: '五粮液' },
]

const HOT_STOCKS = ['600519', '000858', '000333', '601318', '600036', '002415', '300750', '600276']

export default function DashboardPage() {
  const { data: favorites } = useQuery({
    queryKey: ['favorites'],
    queryFn: watchlistApi.list,
  })

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">市场概览</h1>
        <p className="text-sm mt-1 text-[var(--muted-foreground)]">
          股票数据分析系统 — AI驱动的智能投资分析
        </p>
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <TrendingUp size={16} /> A股市场
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {CN_HIGHLIGHTS.map((idx) => (
            <IndexCard key={idx.symbol} symbol={idx.symbol} name={idx.name} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <TrendingUp size={16} /> 热门A股
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {HOT_STOCKS.map((sym) => (
            <Link
              key={sym}
              to={`/stock/${sym}`}
              className="rounded-lg border border-[var(--border)] p-3 bg-[var(--card)] hover:shadow-md transition-shadow flex items-center justify-between group"
            >
              <div>
                <div className="font-semibold text-sm">{sym}</div>
                <StockMiniPrice symbol={sym} />
              </div>
              <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--muted-foreground)]" />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Star size={16} /> 我的自选
        </h2>
        {favorites && favorites.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {favorites.map((fav: any) => (
              <Link
                key={fav.id}
                to={`/stock/${fav.stock_symbol}`}
                className="rounded-lg border border-[var(--border)] p-3 bg-[var(--card)] hover:shadow-md transition-shadow group"
              >
                <div className="font-semibold text-sm">{fav.stock_symbol}</div>
                <div className="text-xs truncate text-[var(--muted-foreground)]">{fav.stock_name}</div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">
            暂无自选股，搜索并添加股票开始跟踪
          </p>
        )}
      </section>
    </div>
  )
}

function IndexCard({ symbol, name }: { symbol: string; name: string }) {
  const { data } = useQuery({
    queryKey: ['stockOverview', symbol],
    queryFn: () => stockApi.getOverview(symbol),
  })

  if (!data) {
    return (
      <div className="rounded-lg border border-[var(--border)] p-3 bg-[var(--card)] animate-pulse">
        <div className="h-4 w-16 rounded bg-[var(--muted)]" />
        <div className="h-6 w-20 rounded mt-2 bg-[var(--muted)]" />
      </div>
    )
  }

  const isUp = (data.change ?? 0) >= 0
  return (
    <div className="rounded-lg border border-[var(--border)] p-3 bg-[var(--card)]">
      <div className="text-xs font-medium text-[var(--muted-foreground)]">{name}</div>
      <div className="text-lg font-bold mt-1">
        {data.current_price?.toLocaleString() ?? '-'}
      </div>
      <div className={`text-sm font-medium flex items-center gap-1 ${isUp ? 'text-green-500' : 'text-red-500'}`}>
        {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {data.change_percent?.toFixed(2)}%
      </div>
    </div>
  )
}

function StockMiniPrice({ symbol }: { symbol: string }) {
  const { data } = useQuery({
    queryKey: ['stockOverview', symbol],
    queryFn: () => stockApi.getOverview(symbol),
    staleTime: 60000,
  })

  if (!data) return <div className="text-xs mt-1 text-[var(--muted-foreground)]">加载中...</div>
  const isUp = (data.change_percent ?? 0) >= 0
  return (
    <div className={`text-xs mt-1 font-medium ${isUp ? 'text-green-500' : 'text-red-500'}`}>
      ${data.current_price?.toFixed(2)} ({isUp ? '+' : ''}{data.change_percent?.toFixed(2)}%)
    </div>
  )
}

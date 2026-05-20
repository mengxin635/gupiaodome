import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { compareApi } from '../services/api'
import KLineChart from '../components/charts/CandlestickChart'
import { Plus, X, Loader2 } from 'lucide-react'

export default function ComparePage() {
  const [symbols, setSymbols] = useState<string[]>([])
  const [inputValue, setInputValue] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['compare', symbols],
    queryFn: () => compareApi.compare(symbols),
    enabled: symbols.length >= 2,
  })

  const addSymbol = () => {
    const s = inputValue.trim().toUpperCase()
    if (s && !symbols.includes(s) && symbols.length < 3) {
      setSymbols([...symbols, s])
      setInputValue('')
    }
  }

  const removeSymbol = (sym: string) => {
    setSymbols(symbols.filter((s) => s !== sym))
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">多股对比</h1>

      <div className="flex gap-2">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addSymbol()}
          placeholder="输入股票代码（如 600519, 000858, AAPL）"
          disabled={symbols.length >= 3}
          className="flex-1 max-w-sm px-4 py-2 rounded-lg text-sm border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] outline-none focus:ring-2 disabled:opacity-50"
        />
        <button
          onClick={addSymbol}
          disabled={!inputValue.trim() || symbols.length >= 3}
          className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--primary)] text-[var(--primary-foreground)] disabled:opacity-50 transition-colors"
        >
          <Plus size={16} /> 添加
        </button>
      </div>

      {symbols.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {symbols.map((sym) => (
            <span
              key={sym}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border border-[var(--border)] bg-[var(--muted)]"
            >
              {sym}
              <button onClick={() => removeSymbol(sym)} className="hover:opacity-70">
                <X size={14} />
              </button>
            </span>
          ))}
          {symbols.length < 2 && (
            <span className="text-sm self-center text-[var(--muted-foreground)]">
              请添加至少 2 只股票进行对比
            </span>
          )}
        </div>
      )}

      {isLoading && (
        <div className="flex items-center justify-center py-12 gap-2 text-[var(--muted-foreground)]">
          <Loader2 size={24} className="animate-spin" />
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-[#fef2f2] text-[#ef4444]">
          加载失败: {(error as Error).message}
        </div>
      )}

      {data && data.overviews.length >= 2 && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border)] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[var(--muted)]" style={{ borderBottom: '1px solid var(--border)' }}>
                  <th className="px-4 py-3 text-left">指标</th>
                  {data.overviews.map((o: any) => (
                    <th key={o.symbol} className="px-4 py-3 text-right">{o.symbol}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['当前价格', 'current_price', (v: any) => v?.toFixed(2)],
                  ['涨跌幅(%)', 'change_percent', (v: any) => v?.toFixed(2)],
                  ['市盈率', 'pe_ratio', (v: any) => v?.toFixed(2)],
                  ['市值(B)', 'market_cap', (v: any) => v ? (v / 1e9).toFixed(2) + 'B' : '-'],
                ].map(([label, key, fmt]: any) => (
                  <tr key={label} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="px-4 py-2.5 font-medium">{label}</td>
                    {data.overviews.map((o: any) => (
                      <td key={o.symbol} className="px-4 py-2.5 text-right">
                        {fmt(o[key]) || '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {symbols.map((sym) => (
            <div key={sym} className="rounded-lg border border-[var(--border)] p-3 bg-[var(--card)]">
              <h3 className="font-semibold text-sm mb-2">{sym}</h3>
              <KLineChart
                history={data.histories[sym] || []}
                activeIndicators={['MA']}
                height={300}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

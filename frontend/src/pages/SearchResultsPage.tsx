import { useSearchParams, Link } from 'react-router-dom'
import { useStockSearch } from '../hooks/useStockData'
import { Loader2, ArrowRight } from 'lucide-react'

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const { data: results, isLoading, error } = useStockSearch(query)

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-xl font-bold mb-4">
        搜索 &ldquo;{query}&rdquo; 的结果
      </h1>

      {isLoading && (
        <div className="flex items-center justify-center py-12 gap-2 text-[var(--muted-foreground)]">
          <Loader2 size={24} className="animate-spin" />
          <span>搜索中...</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-[#fef2f2] text-[#ef4444]">
          搜索失败: {(error as Error).message}
        </div>
      )}

      {results && results.length === 0 && !isLoading && (
        <div className="text-center py-12 text-[var(--muted-foreground)]">
          <p className="text-lg">未找到匹配 &ldquo;{query}&rdquo; 的股票</p>
          <p className="text-sm mt-2">请尝试其他关键词或股票代码</p>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-2">
          {results.map((r: any, i: number) => (
            <Link
              key={`${r.symbol}-${i}`}
              to={`/stock/${r.symbol}`}
              className="flex items-center justify-between rounded-lg border border-[var(--border)] p-4 bg-[var(--card)] hover:shadow-md transition-shadow group"
            >
              <div>
                <div className="font-semibold">{r.symbol}</div>
                <div className="text-sm text-[var(--muted-foreground)]">{r.name}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded ${r.market === 'us' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                  {r.market === 'us' ? '美股' : 'A股'}
                </span>
                <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 transition-opacity text-[var(--muted-foreground)]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

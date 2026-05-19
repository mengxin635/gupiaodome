import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { watchlistApi } from '../services/api'
import { Trash2, ArrowRight, Loader2 } from 'lucide-react'

export default function WatchlistPage() {
  const { data: favorites, isLoading } = useQuery({
    queryKey: ['favorites'],
    queryFn: watchlistApi.list,
  })
  const queryClient = useQueryClient()

  const removeFavorite = async (id: number) => {
    await watchlistApi.remove(id)
    queryClient.invalidateQueries({ queryKey: ['favorites'] })
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">我的自选</h1>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-[var(--muted-foreground)]" />
        </div>
      )}

      {favorites && favorites.length === 0 && !isLoading && (
        <div className="text-center py-20">
          <p className="text-lg text-[var(--muted-foreground)]">暂无自选股票</p>
          <p className="text-sm mt-2 text-[var(--muted-foreground)]">
            在股票详情页点击星标图标添加自选
          </p>
        </div>
      )}

      {favorites && favorites.length > 0 && (
        <div className="rounded-lg border border-[var(--border)] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--muted)]">
                <th className="text-left px-4 py-3 font-medium">代码</th>
                <th className="text-left px-4 py-3 font-medium">名称</th>
                <th className="text-left px-4 py-3 font-medium">市场</th>
                <th className="text-right px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {favorites.map((fav: any) => (
                <tr key={fav.id} className="border-b border-[var(--border)] hover:bg-[var(--muted)] transition-colors">
                  <td className="px-4 py-3">
                    <Link to={`/stock/${fav.stock_symbol}`} className="font-semibold hover:underline text-[var(--primary)]">
                      {fav.stock_symbol}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted-foreground)]">{fav.stock_name}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${fav.market === 'us' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                      {fav.market === 'us' ? '美股' : 'A股'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/stock/${fav.stock_symbol}`}
                        className="p-1 rounded hover:bg-[var(--muted)] transition-colors"
                      >
                        <ArrowRight size={16} />
                      </Link>
                      <button
                        onClick={() => removeFavorite(fav.id)}
                        className="p-1 rounded hover:bg-red-50 transition-colors text-red-500"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

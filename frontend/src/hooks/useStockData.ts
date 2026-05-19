import { useQuery } from '@tanstack/react-query'
import { stockApi } from '../services/api'
import type { TimeRange } from '../types'

export function useStockSearch(q: string) {
  return useQuery({
    queryKey: ['stockSearch', q],
    queryFn: () => stockApi.search(q),
    enabled: q.length >= 1,
    staleTime: 30000,
  })
}

export function useStockOverview(symbol: string) {
  return useQuery({
    queryKey: ['stockOverview', symbol],
    queryFn: () => stockApi.getOverview(symbol),
    enabled: !!symbol,
  })
}

export function useStockHistory(symbol: string, period: TimeRange) {
  const interval = period === '1mo' ? '1h' : '1d'
  return useQuery({
    queryKey: ['stockHistory', symbol, period],
    queryFn: () => stockApi.getHistory(symbol, period, interval),
    enabled: !!symbol,
  })
}

export function useStockIndicators(symbol: string, period: TimeRange, types: string) {
  return useQuery({
    queryKey: ['stockIndicators', symbol, period, types],
    queryFn: () => stockApi.getIndicators(symbol, types, period),
    enabled: !!symbol,
  })
}

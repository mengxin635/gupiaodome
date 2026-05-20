const BASE_URL = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }
  return res.json()
}

export const stockApi = {
  search: (q: string, market?: string) =>
    request<any[]>(`/stocks/search?q=${encodeURIComponent(q)}${market ? `&market=${market}` : ''}`),

  getOverview: (symbol: string, market?: string) =>
    request<any>(`/stocks/${symbol}${market ? `?market=${market}` : ''}`),

  getHistory: (symbol: string, period = '6mo', interval = '1d', market?: string) =>
    request<any[]>(`/stocks/${symbol}/history?period=${period}&interval=${interval}${market ? `&market=${market}` : ''}`),

  getIndicators: (symbol: string, types = 'ma,macd,rsi,boll,kdj', period = '6mo', market?: string) =>
    request<any>(`/stocks/${symbol}/indicators?types=${types}&period=${period}${market ? `&market=${market}` : ''}`),
}

export const analysisApi = {
  generate: (symbol: string, modelId = '', market?: string) =>
    request<any>(`/analysis/${symbol}`, {
      method: 'POST',
      body: JSON.stringify({ market, model_id: modelId }),
    }),
}

export const watchlistApi = {
  list: () => request<any[]>('/favorites'),

  add: (data: { stock_symbol: string; stock_name: string; market: string }) =>
    request<any>('/favorites', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  remove: (id: number) =>
    request<any>(`/favorites/${id}`, { method: 'DELETE' }),
}

export const compareApi = {
  compare: (symbols: string[], market?: string) =>
    request<any>('/compare', {
      method: 'POST',
      body: JSON.stringify({ symbols, market }),
    }),
}

export const modelsApi = {
  list: () => request<any[]>('/models'),
}

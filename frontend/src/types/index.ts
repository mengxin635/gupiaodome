export interface SearchResult {
  symbol: string
  name: string
  market: string
  type: string
}

export interface StockOverview {
  symbol: string
  name: string
  market: string
  current_price: number | null
  change: number | null
  change_percent: number | null
  open: number | null
  high: number | null
  low: number | null
  volume: number | null
  market_cap: number | null
  pe_ratio: number | null
  pb_ratio: number | null
  eps: number | null
  dividend_yield: number | null
  avg_volume: number | null
  day_high: number | null
  day_low: number | null
  previous_close: number | null
  currency: string
  sector: string | null
  industry: string | null
  description: string | null
  website: string | null
}

export interface KlineData {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface IndicatorBundle {
  symbol: string
  ma?: Record<string, (number | null)[]>
  macd?: Record<string, (number | null)[]>
  rsi?: (number | null)[]
  boll?: Record<string, (number | null)[]>
  kdj?: Record<string, (number | null)[]>
}

export interface AnalysisSection {
  title: string
  content: string
}

export interface AnalysisReport {
  symbol: string
  generated_at: string
  provider: string
  summary: string
  sentiment: string | null
  risk_level: string | null
  sections: AnalysisSection[]
}

export interface FavoriteItem {
  id: number
  stock_symbol: string
  stock_name: string
  market: string
  notes: string | null
  price_alert_high: number | null
  price_alert_low: number | null
  added_at: string
}

export interface CompareResult {
  overviews: StockOverview[]
  histories: Record<string, KlineData[]>
}

export type TimeRange = '1mo' | '3mo' | '6mo' | '1y' | '5y'

import { useParams } from 'react-router-dom'
import { useStockOverview, useStockHistory, useStockIndicators } from '../hooks/useStockData'
import { useAIChat } from '../hooks/useAIChat'
import { useChartStore, useChatStore } from '../stores'
import { analysisApi, watchlistApi, modelsApi } from '../services/api'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import KLineChart from '../components/charts/CandlestickChart'
import IndicatorChart from '../components/charts/IndicatorChart'
import StockHeader from '../components/stock/StockHeader'
import TimeRangeSelector from '../components/stock/TimeRangeSelector'
import IndicatorPanel from '../components/stock/IndicatorPanel'
import ChatWindow from '../components/chat/ChatWindow'
import ChatInput from '../components/chat/ChatInput'
import type { AnalysisReport, AnalysisSection } from '../types'
import { Loader2, FileText, MessageCircle, Building2, ChevronDown, ChevronUp } from 'lucide-react'

export default function StockDetailPage() {
  const { symbol } = useParams<{ symbol: string }>()
  const sym = symbol || '600519'
  const timeRange = useChartStore((s) => s.timeRange)
  const setTimeRange = useChartStore((s) => s.setTimeRange)
  const activeIndicators = useChartStore((s) => s.activeIndicators)
  const toggleIndicator = useChartStore((s) => s.toggleIndicator)
  const messages = useChatStore((s) => s.messages)
  const isStreaming = useChatStore((s) => s.isStreaming)
  const clearChat = useChatStore((s) => s.clearChat)
  const { sendMessage, cancel } = useAIChat()

  const [activeTab, setActiveTab] = useState<'chart' | 'analysis' | 'company' | 'chat'>('chart')

  const { data: overview, isLoading: overviewLoading } = useStockOverview(sym)
  const { data: history } = useStockHistory(sym, timeRange)
  const indicatorTypes = activeIndicators.join(',').toLowerCase()
  const { data: indicators } = useStockIndicators(sym, timeRange, indicatorTypes)

  const { data: favorites } = useQuery({
    queryKey: ['favorites'],
    queryFn: watchlistApi.list,
  })
  const queryClient = useQueryClient()
  const isFavorite = favorites?.some((f: any) => f.stock_symbol === sym) ?? false

  const toggleFavorite = async () => {
    if (isFavorite) {
      const fav = favorites?.find((f: any) => f.stock_symbol === sym)
      if (fav) {
        await watchlistApi.remove(fav.id)
        queryClient.invalidateQueries({ queryKey: ['favorites'] })
      }
    } else if (overview) {
      await watchlistApi.add({
        stock_symbol: sym,
        stock_name: overview.name,
        market: overview.market || 'cn',
      })
      queryClient.invalidateQueries({ queryKey: ['favorites'] })
    }
  }

  const [analysis, setAnalysis] = useState<AnalysisReport | null>(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set())

  // 模型选择 — 分析/对话各自独立
  const [selectedAnalysisModel, setSelectedAnalysisModel] = useState('')
  const [selectedChatModel, setSelectedChatModel] = useState('')
  const [availableModels, setAvailableModels] = useState<any[]>([])
  useEffect(() => {
    modelsApi.list().then(setAvailableModels).catch(() => {})
  }, [])

  const generateAnalysis = async () => {
    setAnalysisLoading(true)
    setAnalysisError('')
    try {
      const result = await analysisApi.generate(sym, selectedAnalysisModel, overview.market)
      setAnalysis(result)
      setActiveTab('analysis')
    } catch (err: any) {
      setAnalysisError(err.message)
    } finally {
      setAnalysisLoading(false)
    }
  }

  const toggleSection = (idx: number) => {
    setExpandedSections((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const isLoading = overviewLoading || !overview

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-[var(--muted-foreground)]" />
      </div>
    )
  }

  if (!overview) {
    return (
      <div className="text-center py-20">
        <p className="text-lg text-[var(--muted-foreground)]">未找到股票 "{sym}"</p>
      </div>
    )
  }

  const historyDates = history?.map((d: any) => d.date) || []

  const tabs = [
    { key: 'chart' as const, label: '图表分析', icon: FileText },
    { key: 'analysis' as const, label: 'AI分析', icon: FileText },
    { key: 'company' as const, label: '公司信息', icon: Building2 },
    { key: 'chat' as const, label: 'AI对话', icon: MessageCircle },
  ]

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <StockHeader overview={overview} isFavorite={isFavorite} onToggleFavorite={toggleFavorite} />

      <div className="flex gap-1 border-b border-[var(--border)]">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === key
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--muted-foreground)]'
            }`}
          >
            <Icon size={16} />
            {label}
            {key === 'chat' && messages.length > 0 && (
              <span className="ml-1 w-5 h-5 rounded-full text-xs flex items-center justify-center bg-[var(--primary)] text-[var(--primary-foreground)]">
                {messages.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'chart' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
            <IndicatorPanel active={activeIndicators} onToggle={toggleIndicator} />
          </div>
          <div className="rounded-lg border border-[var(--border)] p-3 bg-[var(--card)]">
            <KLineChart history={history || []} indicators={indicators || null} activeIndicators={activeIndicators} />
            <IndicatorChart historyDates={historyDates} indicators={indicators || null} activeIndicators={activeIndicators} />
          </div>
        </div>
      )}

      {activeTab === 'analysis' && (
        <div className="space-y-4">
          {availableModels.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-[var(--muted-foreground)]">模型:</span>
              <select
                value={selectedAnalysisModel}
                onChange={(e) => setSelectedAnalysisModel(e.target.value)}
                className="text-sm rounded-md border border-[var(--border)] px-2 py-1 bg-[var(--card)]"
              >
                <option value="">默认</option>
                {availableModels.map((m: any) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          )}
          {!analysis && !analysisLoading && (
            <div className="text-center py-12">
              <p className="mb-4 text-[var(--muted-foreground)]">生成AI智能分析报告，包含技术面、基本面、情绪面和风险评估</p>
              <button
                onClick={generateAnalysis}
                className="px-6 py-2.5 rounded-lg font-medium transition-colors bg-[var(--primary)] text-[var(--primary-foreground)]"
              >
                生成分析报告
              </button>
            </div>
          )}
          {analysisLoading && (
            <div className="flex items-center justify-center py-12 gap-2 text-[var(--muted-foreground)]">
              <Loader2 size={24} className="animate-spin" />
              <span>AI正在分析中...</span>
            </div>
          )}
          {analysisError && (
            <div className="p-4 rounded-lg bg-[#fef2f2] text-[#ef4444]">
              {analysisError}
            </div>
          )}
          {analysis && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                {analysis.sentiment && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">市场情绪：</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                      analysis.sentiment === 'Bullish' ? 'bg-green-50 text-green-600' :
                      analysis.sentiment === 'Bearish' ? 'bg-red-50 text-red-600' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {analysis.sentiment === 'Bullish' ? '📈 看涨' :
                       analysis.sentiment === 'Bearish' ? '📉 看跌' : '➡️ 中性'}
                    </span>
                  </div>
                )}
                {analysis.risk_level && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">风险等级：</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                      analysis.risk_level === 'high' ? 'bg-red-50 text-red-500' :
                      analysis.risk_level === 'medium' ? 'bg-yellow-50 text-yellow-500' :
                      'bg-green-50 text-green-500'
                    }`}>
                      {analysis.risk_level === 'high' ? '⚠️ 高风险' :
                       analysis.risk_level === 'medium' ? '⚡ 中等风险' : '✅ 低风险'}
                    </span>
                  </div>
                )}
              </div>

              {analysis.summary && (
                <div className="rounded-lg border border-[var(--border)] p-4 bg-[var(--card)]">
                  <h3 className="font-semibold mb-2">📋 AI 分析总结</h3>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--muted-foreground)]">
                    {analysis.summary}
                  </p>
                </div>
              )}

              {analysis.sections?.length > 0 && analysis.sections.map((section: AnalysisSection, idx: number) => (
                <div key={idx} className="rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--card)]">
                  <button
                    onClick={() => toggleSection(idx)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left font-medium hover:bg-[var(--muted)] transition-colors"
                  >
                    {section.title}
                    {expandedSections.has(idx) ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {expandedSections.has(idx) && (
                    <div className="px-4 pb-4 text-sm leading-relaxed whitespace-pre-wrap text-[var(--muted-foreground)]">
                      {section.content}
                    </div>
                  )}
                </div>
              ))}
              <button
                onClick={generateAnalysis}
                disabled={analysisLoading}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-[var(--muted)]"
              >
                重新生成报告
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'company' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[var(--border)] p-4 space-y-3 bg-[var(--card)]">
            <h3 className="font-semibold">基本信息</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-[var(--muted-foreground)]">行业</span><span>{overview.sector || '-'}</span>
              <span className="text-[var(--muted-foreground)]">子行业</span><span>{overview.industry || '-'}</span>
              <span className="text-[var(--muted-foreground)]">市盈率</span><span>{overview.pe_ratio?.toFixed(2) || '-'}</span>
              <span className="text-[var(--muted-foreground)]">市净率</span><span>{overview.pb_ratio?.toFixed(2) || '-'}</span>
              <span className="text-[var(--muted-foreground)]">每股收益</span><span>{overview.eps?.toFixed(2) || '-'}</span>
              <span className="text-[var(--muted-foreground)]">股息率</span><span>{overview.dividend_yield ? `${(overview.dividend_yield * 100).toFixed(2)}%` : '-'}</span>
            </div>
          </div>
          {overview.description && (
            <div className="rounded-lg border border-[var(--border)] p-4 bg-[var(--card)]">
              <h3 className="font-semibold mb-2">公司简介</h3>
              <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
                {overview.description}
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="space-y-3">
          {availableModels.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-[var(--muted-foreground)]">模型:</span>
              <select
                value={selectedChatModel}
                onChange={(e) => setSelectedChatModel(e.target.value)}
                className="text-sm rounded-md border border-[var(--border)] px-2 py-1 bg-[var(--card)]"
              >
                <option value="">默认</option>
                {availableModels.map((m: any) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          )}
        <div className="rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--card)]">
          <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)]">
            <span className="text-sm font-medium">AI股票对话</span>
            <button
              onClick={clearChat}
              className="text-xs px-2 py-1 rounded hover:bg-[var(--muted)] transition-colors text-[var(--muted-foreground)]"
            >
              清空对话
            </button>
          </div>
          <ChatWindow />
          <ChatInput
            onSend={(msg) => sendMessage(sym, msg, selectedChatModel, overview.market)}
            onCancel={cancel}
            isStreaming={isStreaming}
          />
        </div>
      </div>
      )}
    </div>
  )
}

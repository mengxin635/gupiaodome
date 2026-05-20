import { useMemo } from 'react'
import ReactEChartsCore from 'echarts-for-react/esm/core'
import * as echarts from 'echarts/core'
import { CandlestickChart as Candlestick, LineChart, BarChart } from 'echarts/charts'
import {
  GridComponent,
  DataZoomComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { KlineData, IndicatorBundle } from '../../types'

echarts.use([
  Candlestick,
  LineChart,
  BarChart,
  GridComponent,
  DataZoomComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  CanvasRenderer,
])

interface Props {
  history: KlineData[]
  indicators?: IndicatorBundle | null
  activeIndicators: string[]
  height?: number
}

export default function KLineChart({ history, indicators, activeIndicators, height = 500 }: Props) {
  const option = useMemo(() => {
    if (!history.length) return {}

    const dates = history.map((d) => d.date)
    const ohlc = history.map((d) => [d.open, d.close, d.low, d.high])
    const volumes = history.map((d) => d.volume)

    const grids: any[] = [
      { left: '8%', right: '3%', top: 40, height: '55%' },
      { left: '8%', right: '3%', top: '72%', height: '12%' },
    ]

    const yAxis: any[] = [
      { type: 'value', scale: true, gridIndex: 0, axisLabel: { fontSize: 10 } },
      { type: 'value', gridIndex: 1, axisLabel: { fontSize: 10, formatter: (v: number) => v > 1e6 ? `${(v / 1e6).toFixed(0)}M` : v > 1e3 ? `${(v / 1e3).toFixed(0)}K` : v } },
    ]

    const xAxis: any[] = [
      { type: 'category', data: dates, gridIndex: 0, axisLabel: { show: false }, axisLine: { lineStyle: { color: '#888' } } },
      { type: 'category', data: dates, gridIndex: 1, axisLabel: { fontSize: 9, rotate: 30 }, axisLine: { lineStyle: { color: '#888' } } },
    ]

    const series: any[] = [
      {
        name: 'K线',
        type: 'candlestick',
        data: ohlc,
        xAxisIndex: 0,
        yAxisIndex: 0,
        itemStyle: { color: '#ef4444', color0: '#22c55e', borderColor: '#ef4444', borderColor0: '#22c55e' },
      },
      {
        name: '成交量',
        type: 'bar',
        data: volumes,
        xAxisIndex: 1,
        yAxisIndex: 1,
        itemStyle: {
          color: (params: any) => {
            const idx = params.dataIndex
            return ohlc[idx][1] >= ohlc[idx][0] ? '#ef4444' : '#22c55e'
          },
        },
      },
    ]

    if (indicators?.ma && activeIndicators.includes('MA')) {
      for (const [name, values] of Object.entries(indicators.ma)) {
        series.push({
          name,
          type: 'line',
          data: values,
          xAxisIndex: 0,
          yAxisIndex: 0,
          smooth: true,
          lineStyle: { width: 1 },
          symbol: 'none',
        })
      }
    }

    if (indicators?.boll && activeIndicators.includes('BOLL')) {
      for (const [name, values] of Object.entries(indicators.boll)) {
        series.push({
          name,
          type: 'line',
          data: values,
          xAxisIndex: 0,
          yAxisIndex: 0,
          smooth: true,
          lineStyle: { width: 1, type: name === 'MID' ? 'solid' : 'dashed' },
          symbol: 'none',
        })
      }
    }

    return {
      backgroundColor: 'transparent',
      grid: grids,
      xAxis,
      yAxis,
      series,
      dataZoom: [
        { type: 'inside', xAxisIndex: [0, 1], start: 0, end: 100 },
        { type: 'slider', xAxisIndex: [0, 1], start: 0, end: 100, bottom: 0, height: 20 },
      ],
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
      },
      legend: {
        top: 0,
        data: [...series.map((s: any) => s.name)],
        textStyle: { fontSize: 11 },
      },
    }
  }, [history, indicators, activeIndicators])

  if (!history.length) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted-foreground)]"
        style={{ height }}
      >
        暂无数据
      </div>
    )
  }

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      style={{ height }}
      notMerge
      lazyUpdate
      theme="light"
    />
  )
}

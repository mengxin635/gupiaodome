import { useMemo } from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { LineChart, BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { IndicatorBundle } from '../../types'

echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, CanvasRenderer])

interface Props {
  historyDates: string[]
  indicators: IndicatorBundle | null
  activeIndicators: string[]
}

export default function IndicatorChart({ historyDates, indicators, activeIndicators }: Props) {
  const showMACD = activeIndicators.includes('MACD') && indicators?.macd
  const showRSI = activeIndicators.includes('RSI') && indicators?.rsi
  const showKDJ = activeIndicators.includes('KDJ') && indicators?.kdj

  const gridCount = (showMACD ? 1 : 0) + (showRSI ? 1 : 0) + (showKDJ ? 1 : 0)
  if (gridCount === 0) return null

  const option = useMemo(() => {
    let idx = 0
    const grids: any[] = []
    const xAxes: any[] = []
    const yAxes: any[] = []
    const series: any[] = []

    const sectionHeight = 100 / gridCount
    let topPos = 0

    // MACD
    if (showMACD) {
      const dif = indicators!.macd!.DIF
      const dea = indicators!.macd!.DEA
      const hist = indicators!.macd!.MACD
      const thisTop = `${topPos}%`
      const thisHeight = `${sectionHeight - 2}%`
      grids.push({ left: '8%', right: '3%', top: thisTop, height: thisHeight })
      xAxes.push({ type: 'category', data: historyDates, gridIndex: idx, axisLabel: { fontSize: 9 } })
      yAxes.push({ type: 'value', gridIndex: idx, axisLabel: { fontSize: 9 } })
      series.push(
        { name: 'DIF', type: 'line', data: dif, xAxisIndex: idx, yAxisIndex: idx, smooth: true, lineStyle: { width: 1 }, symbol: 'none' },
        { name: 'DEA', type: 'line', data: dea, xAxisIndex: idx, yAxisIndex: idx, smooth: true, lineStyle: { width: 1 }, symbol: 'none' },
        { name: 'MACD', type: 'bar', data: hist, xAxisIndex: idx, yAxisIndex: idx, itemStyle: { color: (p: any) => (p.value >= 0 ? '#ef4444' : '#22c55e') } },
      )
      idx++
      topPos += sectionHeight
    }

    // RSI
    if (showRSI) {
      grids.push({ left: '8%', right: '3%', top: `${topPos}%`, height: `${sectionHeight - 2}%` })
      xAxes.push({ type: 'category', data: historyDates, gridIndex: idx, axisLabel: { fontSize: 9 } })
      yAxes.push({ type: 'value', gridIndex: idx, max: 100, min: 0, axisLabel: { fontSize: 9 } })
      series.push(
        { name: 'RSI', type: 'line', data: indicators!.rsi, xAxisIndex: idx, yAxisIndex: idx, smooth: true, lineStyle: { width: 1.5, color: '#a855f7' }, symbol: 'none',
          markLine: { silent: true, data: [{ yAxis: 70, label: { formatter: '70' }, lineStyle: { color: '#ef4444', type: 'dashed' } }, { yAxis: 30, label: { formatter: '30' }, lineStyle: { color: '#22c55e', type: 'dashed' } }] } },
      )
      idx++
      topPos += sectionHeight
    }

    // KDJ
    if (showKDJ) {
      grids.push({ left: '8%', right: '3%', top: `${topPos}%`, height: `${sectionHeight - 2}%` })
      xAxes.push({ type: 'category', data: historyDates, gridIndex: idx, axisLabel: { fontSize: 9 } })
      yAxes.push({ type: 'value', gridIndex: idx, max: 100, min: 0, axisLabel: { fontSize: 9 } })
      series.push(
        { name: 'K', type: 'line', data: indicators!.kdj!.K, xAxisIndex: idx, yAxisIndex: idx, smooth: true, lineStyle: { width: 1 }, symbol: 'none' },
        { name: 'D', type: 'line', data: indicators!.kdj!.D, xAxisIndex: idx, yAxisIndex: idx, smooth: true, lineStyle: { width: 1 }, symbol: 'none' },
        { name: 'J', type: 'line', data: indicators!.kdj!.J, xAxisIndex: idx, yAxisIndex: idx, smooth: true, lineStyle: { width: 1 }, symbol: 'none' },
      )
      idx++
    }

    return {
      backgroundColor: 'transparent',
      grid: grids,
      xAxis: xAxes,
      yAxis: yAxes,
      series,
      tooltip: { trigger: 'axis' },
    }
  }, [showMACD, showRSI, showKDJ, historyDates, indicators])

  const totalHeight = gridCount * 140
  return (
    <ReactEChartsCore echarts={echarts} option={option} style={{ height: totalHeight }} notMerge lazyUpdate />
  )
}

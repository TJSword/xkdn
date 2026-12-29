import * as echarts from '@/plugins/echarts/core'

export interface EvilLineVisualOptions {
  color: string
  glowColor?: string
  areaTop?: string
  areaMid?: string
}

export interface EvilTooltipOptions {
  isLogScale: boolean
  rebaseValue: number
  benchmarkName?: string
  excessLabel?: string
}

interface EChartsTooltipItem {
  axisValueLabel?: string
  name?: string
  seriesName?: string
  color?: string
  value?: number | string | null
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatPercent(value: number): string {
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16)
    const g = parseInt(cleaned.slice(2, 4), 16)
    const b = parseInt(cleaned.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  return `rgba(56, 189, 248, ${alpha})`
}

export function createEvilStrategyLineVisual(hexColor: string) {
  return createEvilLineSeriesVisual({
    color: hexColor,
    glowColor: hexToRgba(hexColor, 0.4),
    areaTop: hexToRgba(hexColor, 0.26),
    areaMid: hexToRgba(hexColor, 0.08)
  })
}

export interface EvilMultiSeriesTooltipOptions {
  unit?: string
  decimals?: number
  signed?: boolean
}

export function formatEvilMultiSeriesTooltip(
  params: EChartsTooltipItem[] | EChartsTooltipItem,
  options: EvilMultiSeriesTooltipOptions = {}
): string {
  const items = Array.isArray(params) ? params : [params]
  if (!items.length) return ''

  const { unit = '%', decimals = 2, signed = true } = options
  const dateLabel = escapeHtml(String(items[0].axisValueLabel || items[0].name || ''))

  const rows = items.map(item => {
    const value = Number(item.value)
    const isFiniteValue = Number.isFinite(value)
    const dotColor = escapeHtml(String(item.color || '#94a3b8'))
    const seriesName = escapeHtml(String(item.seriesName || ''))
    const signPrefix = signed && isFiniteValue && value > 0 ? '+' : ''
    const valueText = isFiniteValue ? `${signPrefix}${value.toFixed(decimals)}${unit}` : '--'
    const valueColor =
      !isFiniteValue || !signed || value === 0
        ? '#f1f5f9'
        : value > 0
          ? '#f87171'
          : '#34d399'

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:18px;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums;">
        <span style="display:inline-flex;align-items:center;gap:7px;color:#cbd5e1;white-space:nowrap;">
          <span style="width:7px;height:7px;border-radius:50%;background:${dotColor};box-shadow:0 0 8px ${dotColor};flex-shrink:0;"></span>
          ${seriesName}
        </span>
        <strong style="font-weight:600;color:${valueColor};white-space:nowrap;">${valueText}</strong>
      </div>
    `
  })

  return `
    <div style="min-width:190px;font-family:'Noto Sans SC','PingFang SC','Microsoft YaHei',system-ui,sans-serif;">
      <div style="margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid rgba(148, 180, 210, 0.14);font-family:ui-monospace,'DIN Alternate','Cascadia Code',Consolas,monospace;font-size:11px;color:#94a3b8;letter-spacing:0.03em;">
        ${dateLabel}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">
        ${rows.join('')}
      </div>
    </div>
  `
}

export const EVIL_CHART_BASE_OPTIONS = {
  animationDuration: 650,
  animationEasing: 'cubicOut' as const,
  animationDurationUpdate: 380,
  animationEasingUpdate: 'cubicOut' as const,
  axisPointer: {
    type: 'line' as const,
    lineStyle: {
      color: 'rgba(125, 211, 252, 0.5)',
      type: 'dashed' as const,
      width: 1
    },
    shadowStyle: {
      color: 'rgba(56, 189, 248, 0.05)'
    }
  },
  legend: {
    icon: 'roundRect',
    itemWidth: 12,
    itemHeight: 4,
    itemGap: 18,
    textStyle: {
      color: '#cbd5e1',
      fontSize: 12
    }
  },
  splitLine: {
    lineStyle: {
      color: 'rgba(148, 180, 210, 0.11)',
      type: 'dashed' as const
    }
  },
  tooltipSurface: {
    backgroundColor: 'rgba(10, 17, 28, 0.92)',
    borderColor: 'rgba(56, 189, 248, 0.28)',
    borderWidth: 1,
    padding: [10, 14] as [number, number],
    extraCssText:
      'border-radius: 12px; backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); box-shadow: 0 16px 40px rgba(0, 0, 0, 0.52);'
  }
}

export interface EvilTooltipCardRow {
  label: string
  value: string
  color?: string
  valueColor?: string
}

export interface EvilTooltipCardFooter {
  label: string
  value: string
  color?: string
  bg?: string
}

export function createEvilGradientArea(
  hexColor: string,
  topAlpha = 0.24,
  midAlpha = 0.07,
  origin: 'start' | 'end' | number = 'start'
) {
  return {
    origin,
    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: hexToRgba(hexColor, topAlpha) },
      { offset: 0.55, color: hexToRgba(hexColor, midAlpha) },
      { offset: 1, color: 'rgba(6, 10, 16, 0)' }
    ])
  }
}

export function createEvilBarGradient(
  topColor: string,
  bottomColor: string,
  borderRadius: number | number[] = [5, 5, 0, 0]
) {
  return {
    borderRadius,
    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: topColor },
      { offset: 1, color: bottomColor }
    ])
  }
}

export function formatEvilTooltipCard(
  title: string,
  rows: EvilTooltipCardRow[],
  footer?: EvilTooltipCardFooter
): string {
  const safeTitle = escapeHtml(title)
  const rowsHtml = rows
    .map(row => {
      const dotColor = escapeHtml(row.color || '#94a3b8')
      const valColor = escapeHtml(row.valueColor || '#f1f5f9')
      return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:18px;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums;">
        <span style="display:inline-flex;align-items:center;gap:7px;color:#cbd5e1;white-space:nowrap;">
          <span style="width:7px;height:7px;border-radius:50%;background:${dotColor};box-shadow:0 0 8px ${dotColor};flex-shrink:0;"></span>
          ${escapeHtml(row.label)}
        </span>
        <strong style="font-weight:600;color:${valColor};white-space:nowrap;">${escapeHtml(row.value)}</strong>
      </div>
    `
    })
    .join('')

  const footerHtml = footer
    ? `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:8px;padding-top:7px;border-top:1px solid rgba(148, 180, 210, 0.14);font-size:11px;font-variant-numeric:tabular-nums;">
        <span style="color:#94a3b8;">${escapeHtml(footer.label)}</span>
        <span style="padding:1px 7px;border-radius:999px;font-weight:600;color:${escapeHtml(footer.color || '#f1f5f9')};background:${escapeHtml(footer.bg || 'rgba(148, 163, 184, 0.14)')};">${escapeHtml(footer.value)}</span>
      </div>
    `
    : ''

  return `
    <div style="min-width:196px;font-family:'Noto Sans SC','PingFang SC','Microsoft YaHei',system-ui,sans-serif;">
      <div style="margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid rgba(148, 180, 210, 0.14);font-family:ui-monospace,'DIN Alternate','Cascadia Code',Consolas,monospace;font-size:11px;color:#94a3b8;letter-spacing:0.03em;">
        ${safeTitle}
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">
        ${rowsHtml}
      </div>
      ${footerHtml}
    </div>
  `
}

export function createEvilLineSeriesVisual(options: EvilLineVisualOptions) {
  const {
    color,
    glowColor = 'rgba(56, 189, 248, 0.4)',
    areaTop = 'rgba(56, 189, 248, 0.26)',
    areaMid = 'rgba(56, 189, 248, 0.08)'
  } = options

  return {
    showSymbol: false,
    symbol: 'circle',
    symbolSize: 8,
    lineStyle: {
      width: 2.5,
      color,
      shadowColor: glowColor,
      shadowBlur: 14,
      shadowOffsetY: 4,
      cap: 'round' as const,
      join: 'round' as const
    },
    itemStyle: {
      color,
      borderColor: '#0b1320',
      borderWidth: 2
    },
    emphasis: {
      focus: 'none' as const,
      scale: true,
      itemStyle: {
        color,
        borderColor: '#f8fafc',
        borderWidth: 2,
        shadowColor: glowColor,
        shadowBlur: 16
      }
    },
    areaStyle: {
      origin: 'start' as const,
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: areaTop },
        { offset: 0.55, color: areaMid },
        { offset: 1, color: 'rgba(6, 10, 16, 0)' }
      ])
    }
  }
}

export function createEvilBenchmarkSeriesVisual(color = 'rgba(148, 163, 184, 0.72)') {
  return {
    showSymbol: false,
    symbol: 'circle',
    symbolSize: 6,
    lineStyle: {
      width: 1.5,
      color,
      type: [4, 4] as number[],
      cap: 'round' as const
    },
    itemStyle: {
      color,
      borderColor: '#0b1320',
      borderWidth: 1.5
    },
    emphasis: {
      focus: 'none' as const,
      scale: true,
      itemStyle: {
        color: '#e2e8f0',
        borderColor: '#0b1320',
        borderWidth: 1.5
      }
    }
  }
}

export function formatEvilComparisonTooltip(
  params: EChartsTooltipItem[] | EChartsTooltipItem,
  options: EvilTooltipOptions
): string {
  const items = Array.isArray(params) ? params : [params]
  if (!items.length) return ''

  const {
    isLogScale,
    rebaseValue,
    benchmarkName = '沪深300',
    excessLabel = '相对沪深300超额'
  } = options

  const dateLabel = escapeHtml(String(items[0].axisValueLabel || items[0].name || ''))
  const resolvedValues: Array<{ name: string; value: number }> = []

  const rows = items.map(item => {
    const rawValue = Number(item.value)
    const value = isLogScale ? 10 ** rawValue : rawValue
    const isFiniteValue = Number.isFinite(value)
    const seriesName = String(item.seriesName || '')
    const dotColor = escapeHtml(String(item.color || '#94a3b8'))

    if (isFiniteValue) {
      resolvedValues.push({ name: seriesName, value })
    }

    const navText = isFiniteValue
      ? value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '--'

    const returnPct =
      isFiniteValue && rebaseValue > 0 ? ((value / rebaseValue) - 1) * 100 : NaN
    const pctText = Number.isFinite(returnPct) ? formatPercent(returnPct) : '--'
    const pctColor =
      !Number.isFinite(returnPct) || returnPct === 0
        ? '#94a3b8'
        : returnPct > 0
          ? '#f87171'
          : '#34d399'

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:18px;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums;">
        <span style="display:inline-flex;align-items:center;gap:7px;color:#cbd5e1;white-space:nowrap;">
          <span style="width:7px;height:7px;border-radius:50%;background:${dotColor};box-shadow:0 0 8px ${dotColor};flex-shrink:0;"></span>
          ${escapeHtml(seriesName)}
        </span>
        <span style="display:inline-flex;align-items:baseline;gap:8px;white-space:nowrap;">
          <strong style="color:#f1f5f9;font-weight:600;">${navText}</strong>
          <span style="min-width:54px;text-align:right;font-size:11px;font-weight:600;color:${pctColor};">${pctText}</span>
        </span>
      </div>
    `
  })

  const strategyItem = resolvedValues.find(item => item.name !== benchmarkName)
  const benchmarkItem = resolvedValues.find(item => item.name === benchmarkName)

  let excessRow = ''
  if (strategyItem && benchmarkItem && rebaseValue > 0) {
    const excessPct = ((strategyItem.value - benchmarkItem.value) / rebaseValue) * 100
    const isPositive = excessPct > 0
    const isNegative = excessPct < 0
    const badgeColor = isPositive ? '#f87171' : isNegative ? '#34d399' : '#94a3b8'
    const badgeBg = isPositive
      ? 'rgba(248, 113, 113, 0.14)'
      : isNegative
        ? 'rgba(52, 211, 153, 0.14)'
        : 'rgba(148, 163, 184, 0.14)'

    excessRow = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:8px;padding-top:7px;border-top:1px solid rgba(148, 180, 210, 0.14);font-size:11px;font-variant-numeric:tabular-nums;">
        <span style="color:#94a3b8;">${escapeHtml(excessLabel)}</span>
        <span style="padding:1px 7px;border-radius:999px;font-weight:600;color:${badgeColor};background:${badgeBg};">${formatPercent(excessPct)}</span>
      </div>
    `
  }

  return `
    <div style="min-width:210px;font-family:'Noto Sans SC','PingFang SC','Microsoft YaHei',system-ui,sans-serif;">
      <div style="margin-bottom:7px;padding-bottom:6px;border-bottom:1px solid rgba(148, 180, 210, 0.14);font-family:ui-monospace,'DIN Alternate','Cascadia Code',Consolas,monospace;font-size:11px;color:#94a3b8;letter-spacing:0.03em;">
        ${dateLabel}
      </div>
      <div style="display:flex;flex-direction:column;gap:5px;">
        ${rows.join('')}
      </div>
      ${excessRow}
    </div>
  `
}

<template>
  <div class="page-wrapper">
    <main class="main-container">
      <header class="page-header">
        <router-link v-if="userStore.isLoggedIn" to="/home" class="back-button">← 返回主页</router-link>
        <h1><FeaturePageIcon type="live-account" />老何实盘</h1>
        <p class="subtitle">记录每一段实盘表现，观察收益与风险变化。</p>
      </header>

      <StrategyLoading v-if="loading && !overview" mode="page" icon-type="live-account" title="正在加载实盘数据" description="同步账户净值、收益表现与持仓比例" />
      <div v-if="error" class="data-status" role="alert">{{ error }} <button @click="loadData(true)" :disabled="loading">重试</button></div>
      <button v-if="errorCode === 'SOURCE_NOT_CONFIGURED' && userStore.userInfo?.admin" class="bind-button" :disabled="loading" @click="bindSource">将当前账户的账本绑定为老何实盘</button>
      <p v-if="overview && !points.length" class="empty-state">投资账本暂无记录。</p>
      <template v-if="points.length">
      <section class="profit-overview" :aria-label="selectedSeries.name + '收益率'">
        <div class="strategy-switch" role="group" aria-label="选择查看账户或策略">
          <button v-for="series in allSeries" :key="series.strategyId" type="button" :aria-pressed="selectedId === series.strategyId" :style="{ '--strategy-color': series.color }" @click="selectedId = series.strategyId"><i :style="{ background: series.color }"></i>{{ series.name }}</button>
        </div>
        <p class="selection-caption">{{ selectedSeries.name }} · {{ selectedLatest ? '数据截至 ' + selectedLatest.date : '暂无净值记录' }}</p>
        <p v-if="selectedDescription" class="strategy-description-banner" :style="{ '--strategy-color': selectedSeries.color }">
          <span>策略说明</span>{{ selectedDescription }}
        </p>
        <div class="metrics-grid profit-grid">
          <article v-for="period in profitPeriods" :key="period.key" class="content-card metric-card">
            <span>{{ period.label }}收益率</span>
            <strong :class="tone(selectedReturns[period.key])">{{ percent(selectedReturns[period.key]) }}</strong>
            <small>{{ selectedLatest ? (period.start === selectedLatest.date ? selectedLatest.date : period.start + ' 至 ' + selectedLatest.date) : '暂无记录' }}</small>
          </article>
        </div>
      </section>

      <section class="content-card chart-card">
        <div class="section-header chart-header">
          <h2>{{ selectedId === 'account' ? '净值走势' : selectedSeries.name + '走势' }}</h2>
          <div class="nav-summary">
            <div><span>最新净值</span><strong>{{ selectedLatest ? selectedLatest.nav.toFixed(4) : '—' }}</strong></div>
            <div title="截至最新数据日期，较历史最高净值的回撤"><span>当前回撤</span><strong :class="tone(currentDrawdown)">{{ percent(currentDrawdown) }}</strong></div>
          </div>
          <ChartDateRangePicker v-model:start="chartStart" v-model:end="chartEnd" :min-date="points[0].date" :max-date="latest.date" accent="#5eb5d8" include-year-to-date />
        </div>
        <section class="range-returns" aria-label="所选区间收益率">
          <div class="range-returns-grid">
            <div v-for="(item, index) in rangeReturns" :key="item.strategyId" class="range-return-item">
              <span v-if="index === 0" class="account-name">{{ item.name }}</span>
              <span v-else class="strategy-info"><i :style="{ background: item.color }"></i>{{ item.name }}<span class="strategy-help"><button type="button" :aria-label="item.name + '的策略说明'" :aria-describedby="'range-intro-' + index" @keydown.esc="($event.target as HTMLButtonElement).blur()">ⓘ</button><span :id="'range-intro-' + index" role="tooltip" class="strategy-intro">{{ strategyDescriptions[item.strategyId] }}</span></span></span>
              <strong :class="item.value === null ? '' : tone(item.value)">{{ item.value === null ? '—' : percent(item.value) }}</strong>
            </div>
          </div>
        </section>
        <p class="chart-description">账户与各策略以各自首条记录净值 1.0000 为起点；点击图例可显示或隐藏曲线，切换区间保留原始净值。</p>
        <v-chart v-if="visiblePoints.length" class="nav-chart" :option="chartOption" autoresize />
        <p v-else class="empty-state">所选区间暂无净值记录，请选择其他日期。</p>
      </section>

      <section class="content-card monthly-card">
        <div class="section-header">
          <h2>月度收益日历</h2>
          <div class="monthly-header-right">
            <span class="section-hint">{{ selectedSeries.name }}</span>
            <button v-if="points.length" type="button" class="recap-trigger-btn" @click="isRecapModalVisible = true">生成复盘海报</button>
          </div>
        </div>
        <p class="chart-description">点击月份查看每日收益；随上方账户 / 策略切换，展示全部实盘记录，不受净值图时间范围影响。</p>
        <div v-if="monthlyRows.length" class="monthly-table-container">
          <table class="monthly-table" :aria-label="selectedSeries.name + '月度收益表'">
            <thead><tr><th scope="col">年份</th><th v-for="month in 12" :key="month" scope="col">{{ month }}月</th><th scope="col">年度</th></tr></thead>
            <tbody>
              <tr v-for="row in monthlyRows" :key="row.year">
                <th scope="row">{{ row.year }}</th>
                <td v-for="(value, index) in row.months" :key="index" :data-label="`${index + 1}月`" :style="getDailyCalendarCellStyle(value === null ? null : Number(value))">
                  <button v-if="value !== null" type="button" :class="getCalendarTone(Number(value))" :aria-label="`${selectedSeries.name} ${row.year}年${index + 1}月收益 ${formatCalendarPercent(Number(value))}，查看每日收益`" @click="openMonthlyCalendar(row.year, index + 1, value)">{{ formatCalendarPercent(Number(value)) }}</button>
                  <span v-else class="section-hint">—</span>
                </td>
                <td class="monthly-total" data-label="年度" :class="getCalendarTone(Number(row.total))">{{ formatCalendarPercent(Number(row.total)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="empty-state">至少需要两条净值记录才能计算月度收益。</p>
        <p class="account-note">收益已扣除出入金影响，截至最新记录；缺失日期不补零。</p>
      </section>

      <MonthlyReturnCalendarModal :calendar="liveMonthlyCalendar" :has-previous="!!previousCalendarMonth" :has-next="!!nextCalendarMonth" accent="#5eb5d8" @close="closeMonthlyCalendar" @navigate="goToAdjacentCalendarMonth" />

      <MonthlyRecapPosterModal :visible="isRecapModalVisible" :payload="recapPosterPayload" @close="isRecapModalVisible = false" />

      <section class="content-card allocation-card">
        <div class="section-header">
          <h2>持仓比例</h2>
          <div class="allocation-tools">
            <div v-if="hasPriorYearSnapshots" class="mode-switch replay-scope-switch" role="group" aria-label="持仓回放范围">
              <button type="button" :aria-pressed="replayScope === 'ytd'" @click="setReplayScope('ytd')">今年</button>
              <button type="button" :aria-pressed="replayScope === 'all'" @click="setReplayScope('all')">全部历史</button>
            </div>
            <label class="holding-date"><input v-model="holdingDate" type="date" :min="points[0].date" :max="latest.date" aria-label="持仓记录日期" @input="handleHoldingDateInput" /></label>
          </div>
        </div>
        <div class="holding-replay">
          <button type="button" class="play-button" :disabled="replayDates.length < 2" :aria-pressed="isPlaying" @click="togglePlayback">{{ isPlaying ? '暂停' : '播放' }}</button>
          <div class="replay-track"><input type="range" min="0" :max="Math.max(0, replayDates.length - 1)" :value="Math.max(0, replayIndex)" :disabled="!replayDates.length" aria-label="持仓回放时间轴" :aria-valuetext="holdingDate" @input="seekHolding" /><div class="replay-dates"><span>{{ replayDates[0] }}</span><strong>{{ holdingDate }}</strong><span>{{ replayDates.at(-1) }}</span></div></div>
        </div>
        <div class="holding-return">截至所选日期 · 账户{{ holdingYearLabel }}收益率 <strong :class="tone(holdingReturn)">{{ percent(holdingReturn) }}</strong></div>
        <div v-if="holdings.length" class="allocation-content">
          <v-chart class="allocation-chart" :option="allocationOption" autoresize />
          <div class="allocation-legend"><div class="legend-head"><span>策略 / 图例</span><span>持仓占比 · {{ holdingYearLabel }}收益率</span></div><div v-for="item in holdings" :key="item.strategyId" class="holding-legend-row"><div><span class="strategy-info"><i :style="{ background: item.color }"></i>{{ item.name }}</span></div><div class="holding-values"><strong>{{ item.weight.toFixed(1) }}%</strong><span :class="tone(holdingStrategyReturns[item.strategyId])">{{ percent(holdingStrategyReturns[item.strategyId]) }}</span><small v-if="item.recordedDate !== holdingDate" class="holding-asof">记录于 {{ item.recordedDate }}</small></div></div><p class="legend-note">颜色对应环形图；占比为该日策略资产占账户总资产的比例。</p></div>
        </div>
        <p v-else class="empty-state">该日期暂无持仓记录，请选择有记录的日期。</p>
        <p v-if="holdings.length" class="account-note">{{ holdingDate || '未选择日期' }} · 账本持仓快照。未更新的策略沿用此前最近记录；现金仅在账本单独记录时展示。</p>
      </section>
      <p class="page-note">收益率按扣除出入金的净值计算。数据通常于交易日收盘后半小时内更新，具体以页面显示的数据日期为准。</p>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { getLiveOverview, bindLiveAccount } from '@/services/liveAccount'
import type { LiveOverview, LivePoint } from '@/services/liveAccount'
import { useUserStore } from '@/store/user'
import VChart from 'vue-echarts'
import StrategyLoading from '@/components/StrategyLoading.vue'
import MonthlyReturnCalendarModal from '@/components/MonthlyReturnCalendarModal.vue'
import MonthlyRecapPosterModal from '@/components/MonthlyRecapPosterModal.vue'
import type { RecapPosterPayload } from '@/components/MonthlyRecapPosterModal.vue'
import { useMonthlyReturnCalendar, formatCalendarPercent, getCalendarTone, getDailyCalendarCellStyle } from '@/composables/useMonthlyReturnCalendar'
import { calculateMonthlyReturns } from '@/utils/strategyMetrics'
import { createEvilGradientArea, EVIL_CHART_BASE_OPTIONS, formatEvilTooltipCard, hexToRgba } from '@/plugins/echarts/evilChartPreset'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, GraphicComponent } from 'echarts/components'

use([CanvasRenderer, LineChart, PieChart, GridComponent, TooltipComponent, LegendComponent, GraphicComponent])

const STALE_REFRESH_MS = 5 * 60 * 1000

const userStore = useUserStore()
const overview = ref<LiveOverview | null>(null)
const loading = ref(false)
const error = ref('')
const errorCode = ref('')
const lastLoadedAt = ref(0)
const chartStart = ref('')
const chartEnd = ref('')
const holdingDate = ref('')
const replayScope = ref<'ytd' | 'all'>('ytd')
const isRecapModalVisible = ref(false)
const isCompactViewport = ref(false)
const points = computed(() => overview.value?.points || [])
const latest = computed(() => points.value[points.value.length - 1] || { date: '', nav: 1, dailyReturn: 0, drawdown: 0 })
const strategies = computed(() => overview.value?.strategies || [])
const selectedId = ref('account')
const allSeries = computed(() => [{ strategyId: 'account', name: '账户整体', color: '#f1f5f9', points: points.value }, ...strategies.value])
const selectedSeries = computed(() => allSeries.value.find(series => series.strategyId === selectedId.value) || allSeries.value[0])
const selectedLatest = computed(() => selectedSeries.value.points.at(-1))
const selectedDescription = computed(() => {
  if (selectedId.value === 'account') return ''
  const target = strategies.value.find(strategy => strategy.strategyId === selectedId.value)
  return target?.description?.trim() || ''
})
const strategyDescriptions = computed<Record<string, string>>(() => Object.fromEntries(strategies.value.map(strategy => [
  strategy.strategyId,
  strategy.description || '暂无策略说明。'
])))
const holdings = computed(() => overview.value?.snapshots.find(snapshot => snapshot.date === holdingDate.value)?.holdings || [])
const allSnapshotDates = computed(() => (overview.value?.snapshots || []).map(snapshot => snapshot.date).sort())
const currentYearStart = computed(() => latest.value.date ? latest.value.date.slice(0, 4) + '-01-01' : '')
const hasPriorYearSnapshots = computed(() => Boolean(currentYearStart.value) && allSnapshotDates.value.some(date => date < currentYearStart.value))
const replayDates = computed(() => replayScope.value === 'all' ? allSnapshotDates.value : allSnapshotDates.value.filter(date => date >= currentYearStart.value))
const replayIndex = computed(() => replayDates.value.indexOf(holdingDate.value))
const holdingYearLabel = computed(() => {
  const year = holdingDate.value.slice(0, 4)
  const latestYear = latest.value.date.slice(0, 4)
  return !year || year === latestYear ? '今年' : `${year}年`
})
const isPlaying = ref(false)
let playbackRafId: number | undefined
function stopPlayback() {
  if (playbackRafId !== undefined) {
    window.cancelAnimationFrame(playbackRafId)
    playbackRafId = undefined
  }
  isPlaying.value = false
}
function setReplayScope(scope: 'ytd' | 'all') {
  if (replayScope.value === scope) return
  stopPlayback()
  replayScope.value = scope
  const nextDates = scope === 'all' ? allSnapshotDates.value : allSnapshotDates.value.filter(date => date >= currentYearStart.value)
  if (nextDates.length && !nextDates.includes(holdingDate.value)) {
    holdingDate.value = nextDates[nextDates.length - 1]
  }
}
function handleHoldingDateInput() {
  stopPlayback()
  if (replayScope.value === 'ytd' && holdingDate.value && currentYearStart.value && holdingDate.value < currentYearStart.value) {
    replayScope.value = 'all'
  }
}
function seekHolding(event: Event) {
  stopPlayback()
  holdingDate.value = replayDates.value[Number((event.target as HTMLInputElement).value)]
}
function togglePlayback() {
  if (isPlaying.value) return stopPlayback()
  if (replayDates.value.length < 2) return
  if (replayIndex.value < 0 || replayIndex.value === replayDates.value.length - 1) holdingDate.value = replayDates.value[0]
  const dates = [...replayDates.value]
  const startIndex = replayIndex.value
  const startedAt = performance.now()
  const millisecondsPerStep = 6000 / (dates.length - 1)
  isPlaying.value = true
  const step = (now: number) => {
    if (!isPlaying.value) return
    const index = Math.min(dates.length - 1, startIndex + Math.floor((now - startedAt) / millisecondsPerStep))
    const nextDate = dates[index]
    if (nextDate && holdingDate.value !== nextDate) holdingDate.value = nextDate
    if (index === dates.length - 1) {
      stopPlayback()
      return
    }
    playbackRafId = window.requestAnimationFrame(step)
  }
  playbackRafId = window.requestAnimationFrame(step)
}
const holdingReturn = computed(() => intervalReturn(points.value, holdingDate.value.slice(0, 4) + '-01-01', holdingDate.value))
const holdingStrategyReturns = computed(() => Object.fromEntries(strategies.value.map(strategy => [strategy.strategyId, intervalReturn(strategy.points, holdingDate.value.slice(0, 4) + '-01-01', holdingDate.value)])))
async function loadData(forceRefresh = false) {
  if (loading.value) return
  loading.value = true
  try {
    const data = await getLiveOverview(forceRefresh)
    const previousLatest = latest.value.date
    const nextLatest = data.points[data.points.length - 1]?.date || ''
    if (!overview.value || !chartStart.value) chartStart.value = nextLatest ? (nextLatest.slice(0, 4) + '-01-01' > data.points[0].date ? nextLatest.slice(0, 4) + '-01-01' : data.points[0].date) : ''
    if (!chartEnd.value || chartEnd.value === previousLatest) chartEnd.value = nextLatest
    if (!isPlaying.value && (!holdingDate.value || holdingDate.value === previousLatest)) holdingDate.value = nextLatest
    overview.value = data
    lastLoadedAt.value = Date.now()
    error.value = ''
    errorCode.value = ''
  } catch (cause: any) {
    error.value = (overview.value ? '同步失败，当前显示上次成功读取的数据。' : '') + (cause?.message || '读取失败')
    errorCode.value = cause?.code || ''
  } finally {
    loading.value = false
  }
}
async function bindSource() {
  if (loading.value) return
  loading.value = true
  try {
    await bindLiveAccount()
  } catch (cause: any) {
    error.value = cause?.message || '绑定失败'
    return
  } finally {
    loading.value = false
  }
  await loadData(true)
}
let compactMediaQuery: MediaQueryList | null = null
const syncCompactViewport = () => {
  isCompactViewport.value = Boolean(compactMediaQuery?.matches)
}
const handleVisibility = () => {
  if (document.visibilityState !== 'visible') {
    stopPlayback()
    return
  }
  if (overview.value && Date.now() - lastLoadedAt.value >= STALE_REFRESH_MS) {
    void loadData(false)
  }
}
onMounted(() => {
  void loadData(false)
  compactMediaQuery = window.matchMedia('(max-width: 640px)')
  syncCompactViewport()
  compactMediaQuery.addEventListener?.('change', syncCompactViewport)
  document.addEventListener('visibilitychange', handleVisibility)
})
onBeforeUnmount(() => {
  stopPlayback()
  compactMediaQuery?.removeEventListener?.('change', syncCompactViewport)
  document.removeEventListener('visibilitychange', handleVisibility)
})
const allocationOption = computed(() => {
  const compact = isCompactViewport.value
  return {
    animation: !isPlaying.value,
    animationDuration: 480,
    animationEasing: 'cubicOut' as const,
    tooltip: {
      trigger: 'item',
      confine: true,
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      formatter: (params: { name: string; value: number; color?: string }) =>
        formatEvilTooltipCard('持仓配置', [
          {
            label: String(params.name || ''),
            value: `${Number(params.value || 0).toFixed(1)}%`,
            color: typeof params.color === 'string' ? params.color : '#38bdf8'
          }
        ])
    },
    graphic: [{ type: 'text', left: 'center', top: 'middle', silent: true, style: { text: '持仓配置', fill: '#a5c2d0', fontSize: 14, align: 'center', verticalAlign: 'middle' } }],
    series: [{
      type: 'pie',
      radius: compact ? ['52%', '74%'] : ['48%', '64%'],
      center: ['50%', '50%'],
      label: compact
        ? { show: false }
        : { show: true, position: 'outside', formatter: '{b}', color: '#cbd5e1', fontSize: 12, alignTo: 'edge', edgeDistance: 6, overflow: 'truncate', width: 78 },
      labelLine: compact ? { show: false } : { show: true, length: 12, length2: 10, smooth: 0.2, lineStyle: { color: '#607184', width: 1 } },
      labelLayout: { hideOverlap: true },
      emphasis: {
        scale: !isPlaying.value,
        scaleSize: 5,
        itemStyle: { shadowBlur: 16, shadowColor: 'rgba(0, 0, 0, 0.45)' }
      },
      itemStyle: { borderRadius: 6, borderWidth: 3, borderColor: '#0b1320' },
      data: holdings.value.map(item => ({ strategyId: item.strategyId, name: item.name, value: item.weight, itemStyle: { color: item.color } }))
    }]
  }
})
const percent = (value: number | null) => value === null ? '—' : (value > 0 ? '+' : '') + (value * 100).toFixed(2) + '%'
const tone = (value: number | null) => value === null ? '' : value > 0 ? 'positive' : value < 0 ? 'negative' : ''
const profitPeriods = computed(() => {
  if (!latest.value.date) return []
  const date = selectedLatest.value?.date || latest.value.date
  const weekStart = new Date(date + 'T00:00:00Z')
  weekStart.setUTCDate(weekStart.getUTCDate() - (weekStart.getUTCDay() + 6) % 7)
  return [
    { key: 'day', label: '当日', start: date },
    { key: 'week', label: '本周', start: weekStart.toISOString().slice(0, 10) },
    { key: 'month', label: '本月', start: date.slice(0, 7) + '-01' },
    { key: 'year', label: '今年', start: date.slice(0, 4) + '-01-01' }
  ]
})
function intervalReturn(series: LivePoint[], start: string, end: string): number | null {
  const rows = series.filter(point => point.date <= end)
  const first = rows.findIndex(point => point.date >= start)
  if (first < 0) return null
  const baseline = first > 0 ? rows[first - 1].nav : rows[first].nav
  return baseline > 0 ? rows[rows.length - 1].nav / baseline - 1 : null
}
const selectedReturns = computed(() => Object.fromEntries(profitPeriods.value.map(period => [period.key, intervalReturn(selectedSeries.value.points, period.start, selectedLatest.value?.date || latest.value.date)])))
const currentDrawdown = computed(() => {
  if (!selectedLatest.value) return null
  const peak = selectedSeries.value.points.reduce((highest, point) => Math.max(highest, point.nav), 0)
  return peak > 0 ? selectedLatest.value.nav / peak - 1 : null
})
const calendarDates = computed(() => selectedSeries.value.points.map(point => point.date))
const calendarValues = computed(() => selectedSeries.value.points.map(point => point.nav))
const monthlyRows = computed(() => calculateMonthlyReturns(calendarValues.value, calendarDates.value))
const calendarStart = computed(() => calendarDates.value[0] || '')
const calendarEnd = computed(() => calendarDates.value.at(-1) || '')
const { selectedMonthlyCalendar, previousCalendarMonth, nextCalendarMonth, openMonthlyCalendar, closeMonthlyCalendar, goToAdjacentCalendarMonth } = useMonthlyReturnCalendar({
  monthlyRows,
  chartDates: calendarDates,
  chartStrategyValues: calendarValues,
  dateRangeStart: calendarStart,
  dateRangeEnd: calendarEnd,
  getDateIndex: (date, mode) => mode === 'start' ? calendarDates.value.indexOf(date) : calendarDates.value.lastIndexOf(date)
})
watch(selectedId, closeMonthlyCalendar)
const liveMonthlyCalendar = computed(() => selectedMonthlyCalendar.value && ({ ...selectedMonthlyCalendar.value, title: selectedSeries.value.name + ' · ' + selectedMonthlyCalendar.value.title }))
const visiblePoints = computed(() => points.value.filter(point => point.date >= chartStart.value && point.date <= chartEnd.value))
const rangeReturns = computed(() => allSeries.value.map(series => ({
  ...series,
  value: intervalReturn(series.points, chartStart.value, chartEnd.value)
})))
const historicalNames = computed(() => new Map((overview.value?.snapshots || []).map(snapshot => [
  snapshot.date, new Map(snapshot.holdings.map(holding => [holding.strategyId, holding.name]))
])))
function formatNavTooltip(params: Array<{ axisValue: string; seriesId: string; seriesName: string; color?: string; value: number | null }>) {
  if (!params.length) return ''
  const date = params[0].axisValue
  const rows = params.map(item => {
    const name = historicalNames.value.get(date)?.get(item.seriesId) || item.seriesName
    const valueText = item.value === null ? '—' : Number(item.value).toFixed(4)
    return {
      label: String(name || ''),
      value: valueText,
      color: typeof item.color === 'string' ? item.color : '#94a3b8'
    }
  })
  return formatEvilTooltipCard(date, rows)
}
const alignedSeriesMap = computed(() => {
  const dates = visiblePoints.value.map(point => point.date)
  const map = new Map<string, Array<number | null>>()
  for (const series of allSeries.value) {
    const rows = series.points
    let cursor = -1
    const aligned = dates.map(date => {
      while (cursor + 1 < rows.length && rows[cursor + 1].date <= date) cursor++
      return cursor >= 0 ? rows[cursor].nav : null
    })
    map.set(series.strategyId, aligned)
  }
  return { dates, map }
})
const chartOption = computed(() => {
  const { dates, map } = alignedSeriesMap.value
  return {
    animation: !isPlaying.value,
    animationDuration: 520,
    animationEasing: 'cubicOut' as const,
    animationDurationUpdate: 280,
    animationEasingUpdate: 'cubicOut' as const,
    legend: {
      ...EVIL_CHART_BASE_OPTIONS.legend,
      type: 'scroll',
      top: 0,
      textStyle: { color: '#cbd5e1', fontSize: 12 },
      selected: { [selectedSeries.value.name]: true }
    },
    grid: { left: 52, right: 18, top: 45, bottom: 43 },
    tooltip: {
      trigger: 'axis',
      confine: true,
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: formatNavTooltip
    },
    xAxis: { type: 'category', boundaryGap: false, data: dates, axisTick: { show: false }, axisLabel: { color: '#8fa3b8', fontSize: 11, hideOverlap: true, margin: 16 }, axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } } },
    yAxis: { type: 'value', scale: true, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: '#8fa3b8', fontSize: 11, formatter: (value: number) => value.toFixed(3) }, splitLine: EVIL_CHART_BASE_OPTIONS.splitLine },
    series: allSeries.value.map(series => {
      const isSelected = series.strategyId === selectedId.value
      const isHighlighted = selectedId.value === 'account' || isSelected
      return {
        id: series.strategyId,
        name: series.name,
        type: 'line',
        showSymbol: false,
        symbol: 'circle',
        symbolSize: isSelected ? 8 : 6,
        smooth: 0.2,
        data: map.get(series.strategyId) || [],
        lineStyle: {
          color: series.color,
          width: isSelected ? 2.8 : 1.7,
          opacity: isHighlighted ? 1 : 0.22,
          cap: 'round' as const,
          join: 'round' as const,
          shadowColor: isSelected ? hexToRgba(series.color, 0.36) : 'transparent',
          shadowBlur: isSelected ? 12 : 0
        },
        itemStyle: {
          color: series.color,
          borderColor: '#0b1320',
          borderWidth: 2,
          opacity: isHighlighted ? 1 : 0.22
        },
        emphasis: {
          focus: 'none' as const,
          scale: true,
          itemStyle: {
            color: series.color,
            borderColor: '#f8fafc',
            borderWidth: 2,
            shadowColor: hexToRgba(series.color, 0.45),
            shadowBlur: 14
          }
        },
        ...(isSelected ? { areaStyle: createEvilGradientArea(series.color, 0.22, 0.06) } : {}),
        z: isSelected ? 3 : 2
      }
    })
  }
})

const recapPosterPayload = computed<RecapPosterPayload | null>(() => {
  if (!points.value.length) return null
  const seriesPoints = selectedSeries.value.points
  const asOf = selectedLatest.value?.date || latest.value.date
  const weekStartDate = new Date(asOf + 'T00:00:00Z')
  weekStartDate.setUTCDate(weekStartDate.getUTCDate() - (weekStartDate.getUTCDay() + 6) % 7)
  const weekStart = weekStartDate.toISOString().slice(0, 10)
  const yearStr = asOf.slice(0, 4)
  const monthStr = asOf.slice(0, 7) + '-01'
  const yearStart = yearStr + '-01-01'
  const yearRow = monthlyRows.value.find(row => String(row.year) === yearStr) || monthlyRows.value[0]
  const monthlyBars = Array.from({ length: 12 }, (_, idx) => ({
    label: `${idx + 1}月`,
    value: yearRow && yearRow.months[idx] !== null ? Number(yearRow.months[idx]) : null
  }))
  const holdingWeightMap = new Map(holdings.value.map(item => [item.strategyId, item.weight]))
  const strategyRows = strategies.value
    .filter(strategy => !strategy.archived && strategy.points.length > 0)
    .map(strategy => {
      const sEnd = strategy.points.at(-1)?.date || asOf
      const dRet = intervalReturn(strategy.points, sEnd, sEnd)
      const wRet = intervalReturn(strategy.points, weekStart, sEnd)
      const mRet = intervalReturn(strategy.points, monthStr, sEnd)
      const yRet = intervalReturn(strategy.points, yearStart, sEnd)
      return {
        name: strategy.name,
        color: strategy.color,
        dayReturn: dRet !== null ? dRet * 100 : null,
        weekReturn: wRet !== null ? wRet * 100 : null,
        monthReturn: mRet !== null ? mRet * 100 : null,
        yearReturn: yRet !== null ? yRet * 100 : null,
        weight: holdingWeightMap.get(strategy.strategyId) ?? null
      }
    })
  const accountEnd = latest.value.date || asOf
  const accountDay = intervalReturn(points.value, accountEnd, accountEnd)
  const accountWeek = intervalReturn(points.value, weekStart, accountEnd)
  const accountMonth = intervalReturn(points.value, monthStr, accountEnd)
  const accountYear = intervalReturn(points.value, yearStart, accountEnd)
  const maxDrawdownPct = seriesPoints.reduce((min, pt) => Math.min(min, (pt.drawdown || 0) * 100), 0)
  const lastHighIdx = seriesPoints.reduce((lastIdx, pt, idx) => ((pt.drawdown || 0) === 0 ? idx : lastIdx), 0)
  const daysSinceHigh = seriesPoints.length ? Math.max(seriesPoints.length - 1 - lastHighIdx, 0) : null

  return {
    sourceTag: 'LIVE ACCOUNT · 老何实盘',
    accountName: selectedSeries.value.name,
    asOfDate: asOf,
    activeMonth: asOf.slice(0, 7),
    activeYear: yearStr,
    totalRecordDays: seriesPoints.length,
    firstRecordDate: seriesPoints[0]?.date,
    dayReturn: selectedReturns.value.day != null ? Number(selectedReturns.value.day) * 100 : null,
    weekReturn: selectedReturns.value.week != null ? Number(selectedReturns.value.week) * 100 : null,
    monthReturn: selectedReturns.value.month != null ? Number(selectedReturns.value.month) * 100 : null,
    yearReturn: selectedReturns.value.year != null ? Number(selectedReturns.value.year) * 100 : null,
    currentDrawdown: currentDrawdown.value != null ? currentDrawdown.value * 100 : null,
    maxDrawdown: maxDrawdownPct,
    daysSinceHigh,
    annualTarget: null,
    overviewTable: {
      subtitle: '时间加权收益率 · 已扣除出入金影响',
      showRange: false,
      rows: [
        {
          type: 'account' as const,
          name: '账户整体',
          color: '#f1f5f9',
          day: accountDay !== null ? accountDay * 100 : null,
          week: accountWeek !== null ? accountWeek * 100 : null,
          month: accountMonth !== null ? accountMonth * 100 : null,
          year: accountYear !== null ? accountYear * 100 : null
        },
        ...strategyRows.map(s => ({
          type: 'strategy' as const,
          name: s.name,
          color: s.color,
          day: s.dayReturn ?? null,
          week: s.weekReturn ?? null,
          month: s.monthReturn,
          year: s.yearReturn
        }))
      ]
    },
    curvePoints: seriesPoints.map(pt => ({
      date: pt.date,
      nav: pt.nav,
      benchmarkNav: null,
      dailyReturn: Number.isFinite(pt.dailyReturn) ? pt.dailyReturn * 100 : null
    })),
    monthlyBars,
    strategies: strategyRows
  }
})
</script>

<style scoped>
.data-status { padding: 1rem; margin-bottom: 1rem; color: #f0c77a; border: 1px solid #665539; border-radius: 8px; }
.data-status button, .bind-button { padding: 0.5rem 0.8rem; color: #d5d9dd; background: #162b36; border: 1px solid #365c70; border-radius: 7px; cursor: pointer; }
.holding-asof { display: block; margin-top: 4px; color: #8da9b8; font-size: 0.7rem; font-weight: 400; }
.page-wrapper { min-height: 100vh; padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom); box-sizing: border-box; font-family: 'Noto Sans SC', sans-serif; color: #fff; background: radial-gradient(circle at 14% 18%, rgb(94 181 216 / 22%), transparent 34%), radial-gradient(circle at 84% 14%, rgb(62 112 145 / 16%), transparent 30%), #0f1820; }
.main-container { width: 100%; max-width: var(--xk-page-max-width, 1200px); margin: 0 auto; box-sizing: border-box; }
.page-header { text-align: center; margin-bottom: 3rem; }
.back-button { display: inline-block; color: #b4cbd6; font-size: 0.9rem; text-decoration: none; margin-bottom: 1rem; }
h1 { display: flex; align-items: center; justify-content: center; gap: 0.75rem; font-size: 2.5rem; margin: 0 0 0.5rem; }
.subtitle { color: #b4cbd6; font-size: 1.1rem; line-height: 1.7; margin: 0; }
.content-card { min-width: 0; padding: 1.5rem; border: 1px solid rgb(255 255 255 / 10%); border-radius: 12px; background: rgb(94 181 216 / 7%); backdrop-filter: blur(10px); }
.section-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
h2 { font-size: 1.15rem; margin: 0; }
.metrics-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; margin: 1.5rem 0; }
.allocation-card { margin-top: 1.5rem; }
.monthly-card { margin-top: 1.5rem; }
.monthly-table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 2px; font-size: 0.8rem; }
.monthly-table th { padding: 12px 2px; color: #b4cbd6; font-weight: 500; white-space: nowrap; }
.monthly-table td { padding: 0; border: 1px solid rgb(255 255 255 / 7%); border-radius: 6px; }
.monthly-table td > span, .monthly-table .monthly-total { padding: 12px 2px; }
.monthly-table button { display: block; width: 100%; padding: 12px 2px; border: 0; border-radius: 6px; background: transparent; color: #f3f8ff; font: inherit; font-variant-numeric: tabular-nums; cursor: pointer; }
.monthly-table button:hover { background: rgb(255 255 255 / 8%); }
.monthly-table button:focus-visible { outline: 2px solid #5eb5d8; outline-offset: 2px; }
@media (max-width: 800px) {
  .monthly-table, .monthly-table tbody { display: block; }
  .monthly-table thead { display: none; }
  .monthly-table tr { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-bottom: 12px; }
  .monthly-table th { grid-column: 1 / -1; text-align: left; }
  .monthly-table td::before { content: attr(data-label); display: block; padding-top: 8px; color: #b4cbd6; font-size: 0.7rem; }
  .monthly-table .monthly-total { grid-column: 1 / -1; padding: 8px 2px; }
  .monthly-table .monthly-total::before { display: inline; padding: 0; margin-right: 8px; }
}
.allocation-content { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 2rem; }
.allocation-chart { height: 250px; }
.holding-replay { display: flex; align-items: center; gap: 1rem; margin-top: 1.5rem; }
.play-button { min-width: 88px; padding: 0.6rem; color: #5eb5d8; border: 1px solid #365c70; border-radius: 7px; background: rgb(94 181 216 / 8%); cursor: pointer; }
.play-button:disabled { opacity: 0.4; cursor: default; }
.replay-track { flex: 1; min-width: 0; }
.replay-track input { display: block; width: 100%; margin: 0; accent-color: #5eb5d8; cursor: pointer; }
.replay-dates { display: flex; justify-content: space-between; gap: 6px; margin-top: 8px; font-size: 0.7rem; color: #8da9b8; }
.replay-dates strong { color: #dce0e4; }
.holding-return { margin-top: 1.25rem; color: #8da9b8; font-size: 0.8rem; }
.holding-return strong { margin-left: 8px; font-size: 1.1rem; }
.legend-head, .legend-note { color: #8da9b8; font-size: 0.75rem; line-height: 1.7; }
.holding-legend-row { padding: 8px 0; border-bottom: 1px solid rgb(255 255 255 / 7%); }
.holding-values { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.holding-values > span { display: inline-block; min-width: 75px; margin-left: 12px; }
@media (max-width: 640px) { .replay-dates { flex-wrap: wrap; }.holding-replay { gap: 0.6rem; } }
.range-returns { margin-top: 1rem; padding: 0.5rem 0 1rem; border-bottom: 1px solid rgb(255 255 255 / 7%); }
.range-returns-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 1rem; }
.range-return-item { text-align: center; }
.range-return-item strong { display: block; margin-top: 0.7rem; font-size: 1.3rem; font-weight: 500; font-variant-numeric: tabular-nums; }
.account-name, .strategy-info { color: #c1d5df; font-size: 0.8rem; }
.strategy-info { display: inline-flex; align-items: center; gap: 6px; }
.strategy-help { position: relative; display: inline-flex; }
.strategy-help button { color: inherit; font-size: inherit; }
.strategy-info button { display: inline-flex; align-items: center; gap: 6px; padding: 0; background: none; border: 0; font-family: inherit; cursor: help; text-align: left; }
.strategy-info button:focus-visible { outline: 1px solid #5eb5d8; outline-offset: 4px; }
.strategy-intro { display: none; position: absolute; left: 0; bottom: calc(100% + 8px); z-index: 5; width: 230px; max-width: 65vw; padding: 12px; background: #162b36; border: 1px solid #365c70; border-radius: 8px; box-shadow: 0 8px 24px rgb(0 0 0 / 30%); color: #dce0e4; font-size: 0.8rem; line-height: 1.7; font-weight: 400; }
.strategy-intro::after { content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 8px; }
.strategy-help:hover .strategy-intro, .strategy-help:focus-within .strategy-intro { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.range-return-item:last-child .strategy-intro { left: auto; right: 0; }
@media (max-width: 640px) { .range-returns-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }.range-return-item:nth-child(even) .strategy-intro { left: auto; right: 0; }.range-return-item:last-child .strategy-intro { left: 0; right: auto; } }
.chart-card .chart-header { display: grid; grid-template-columns: auto 1fr auto; gap: 1.5rem; align-items: center; }
.nav-summary { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; }
.nav-summary > div { display: flex; align-items: baseline; gap: 0.5rem; white-space: nowrap; }
.nav-summary span { color: #8da9b8; font-size: 0.8rem; }
.nav-summary strong { font-size: 1.15rem; font-weight: 500; font-variant-numeric: tabular-nums; }
@media (max-width: 800px) { .chart-card .chart-header { grid-template-columns: 1fr auto; gap: 1rem; } .nav-summary { grid-column: 1 / -1; grid-row: 2; } }
.mode-switch { display: inline-flex; padding: 3px; border-radius: 9px; background: rgb(8 18 26 / 70%); border: 1px solid rgb(255 255 255 / 10%); gap: 2px; }
.mode-switch button { padding: 0.34rem 0.72rem; border: 0; border-radius: 6px; background: transparent; color: #8da9b8; font: inherit; font-size: 0.78rem; cursor: pointer; transition: background 0.18s ease, color 0.18s ease; }
.mode-switch button:hover { color: #e2e8f0; }
.mode-switch button[aria-pressed="true"] { background: rgb(94 181 216 / 22%); color: #eef8fc; font-weight: 600; }
.allocation-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem; }
.monthly-header-right { display: flex; align-items: center; gap: 0.75rem; }
.recap-trigger-btn { padding: 0.34rem 0.75rem; font: inherit; font-size: 0.78rem; font-weight: 600; color: #f5c451; background: rgb(245 196 81 / 12%); border: 1px solid rgb(245 196 81 / 40%); border-radius: 7px; cursor: pointer; transition: background 0.18s ease, border-color 0.18s ease; }
.recap-trigger-btn:hover { background: rgb(245 196 81 / 22%); border-color: #f5c451; }
.holding-date { display: flex; align-items: center; }
.holding-date input { color: #5eb5d8; background: rgb(0 0 0 / 24%); border: 1px solid rgb(94 181 216 / 22%); border-radius: 7px; padding: 0.4rem 0.65rem; font-family: inherit; font-size: 0.82rem; font-weight: 700; color-scheme: dark; cursor: pointer; transition: border-color 0.2s ease, background 0.2s ease; }
.holding-date input:hover { background: rgb(94 181 216 / 10%); border-color: rgb(94 181 216 / 48%); }
.empty-state { padding: 3rem 1rem; text-align: center; color: #8da9b8; }
@media (max-width: 640px) { .allocation-content { grid-template-columns: 1fr; gap: 1rem; } .allocation-chart { height: 220px; } .allocation-card .section-header { align-items: flex-start; flex-direction: column; } }
.allocation-legend { display: grid; gap: 10px; font-size: 0.85rem; }
.allocation-legend > div { display: flex; justify-content: space-between; gap: 1rem; }
.allocation-legend .strategy-info { display: flex; align-items: center; gap: 9px; color: #c1d5df; }
.profit-overview { margin-top: 1.5rem; }
.strategy-switch { display: flex; flex-wrap: wrap; gap: 6px; padding: 5px; border-radius: 12px; background: rgb(8 18 26 / 62%); border: 1px solid rgb(255 255 255 / 9%); }
.strategy-switch button { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.55rem 0.95rem; border: 1px solid transparent; border-radius: 8px; background: transparent; color: #8da9b8; font: inherit; font-size: 0.85rem; cursor: pointer; transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease; }
.strategy-switch button:hover { color: #fff; background: rgb(255 255 255 / 6%); }
.strategy-switch button[aria-pressed="true"] { color: #f8fafc; font-weight: 600; border-color: color-mix(in srgb, var(--strategy-color) 62%, transparent); background: color-mix(in srgb, var(--strategy-color) 16%, rgb(15 24 32 / 85%)); box-shadow: 0 2px 10px color-mix(in srgb, var(--strategy-color) 18%, transparent); }
.strategy-switch button:focus-visible { outline: 2px solid #5eb5d8; outline-offset: 2px; }
.selection-caption { color: #8da9b8; font-size: 0.8rem; margin: 0.85rem 0; }
.strategy-description-banner { margin: 0 0 1rem; padding: 0.7rem 0.95rem; border-radius: 9px; border: 1px solid rgb(255 255 255 / 8%); border-left: 3px solid var(--strategy-color, #5eb5d8); background: rgb(14 28 38 / 72%); color: #c7d9e3; font-size: 0.82rem; line-height: 1.65; white-space: pre-wrap; }
.strategy-description-banner span { display: inline-block; margin-right: 0.55rem; padding: 0.08rem 0.42rem; border-radius: 4px; background: color-mix(in srgb, var(--strategy-color, #5eb5d8) 18%, transparent); color: #eef6fa; font-size: 0.72rem; font-weight: 600; vertical-align: 1px; }
@media (max-width: 640px) { .strategy-switch { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); } .strategy-switch button { padding: 0.55rem 0.4rem; } }
.profit-grid { margin-bottom: 1.25rem; }
.profit-grid .metric-card { padding: 0.85rem 1.25rem; }
.profit-grid .metric-card strong { margin: 0.4rem 0; font-size: clamp(1.15rem, 2.2vw, 1.6rem); white-space: nowrap; font-variant-numeric: tabular-nums; }
.metric-card span { display: block; color: #b4cbd6; font-size: 0.85rem; }.metric-card strong { display: block; font-size: 2rem; font-weight: 500; margin: 0.75rem 0; color: #e2e8f0; }.metric-card small { color: #8da9b8; font-size: 0.75rem; }
.section-header h2 { padding-left: 12px; border-left: 3px solid #5eb5d8; }.section-hint { color: #8da9b8; font-size: 0.8rem; }
.page-note { margin-top: 1.5rem; text-align: center; font-size: 0.8rem; color: #8da9b8; line-height: 1.8; }
@media (max-width: 640px) { h1 { font-size: 2rem; }.subtitle { font-size: 0.95rem; }.page-header { margin-bottom: 2rem; }.content-card { padding: 1.25rem; }.metrics-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }.chart-card .section-header { align-items: flex-start; flex-direction: column; } }
.nav-chart { height: 330px; margin-top: 1rem; }
.chart-description, .account-note { color: #8da9b8; font-size: 0.8rem; line-height: 1.8; }
i { display: inline-block; width: 8px; height: 8px; flex-shrink: 0; border-radius: 50%; }
td { padding: 16px 10px; border-bottom: 1px solid rgb(255 255 255 / 7%); text-align: center; color: #c9d5e2; white-space: nowrap; font-variant-numeric: tabular-nums; }
.positive, .metric-card strong.positive { color: #f87171; }
.negative, .metric-card strong.negative { color: #4ade80; }
@media (max-width: 640px) { .nav-chart { height: 260px; }.metric-card strong { font-size: 1.65rem; } }

.metric-card {
  transition:
    transform var(--xk-dur-base, 220ms) var(--xk-ease-out, ease),
    border-color var(--xk-dur-base, 220ms) var(--xk-ease-out, ease);
}

.metric-card:hover {
  border-color: rgb(94 181 216 / 38%);
  transform: translateY(-2px);
}

.strategy-switch button:active,
.mode-switch button:active,
.play-button:active,
.recap-trigger-btn:active {
  transform: scale(0.97);
}

.monthly-table td button {
  transition:
    color var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    background-color var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    box-shadow var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    transform var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease);
}

.monthly-table td button:hover,
.monthly-table td button:focus-visible {
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 26%);
}

.monthly-table td button:active {
  transform: scale(0.95);
}

@media (prefers-reduced-motion: reduce) {
  .metric-card,
  .strategy-switch button,
  .mode-switch button,
  .play-button,
  .recap-trigger-btn,
  .monthly-table td button {
    transition: none;
  }

  .metric-card:hover,
  .strategy-switch button:active,
  .mode-switch button:active,
  .play-button:active,
  .recap-trigger-btn:active,
  .monthly-table td button:active {
    transform: none;
  }
}
</style>

<template>
  <div class="page-wrapper">
    <main class="main-container">
      <header class="page-header">
        <router-link to="/home" class="back-button">← 返回主页</router-link>
        <h1 class="main-title">策略净值</h1>
        <p class="subtitle">惊鸿策略、小狮子策略与海狸策略的当日走势和当前持仓。</p>
      </header>

      <StrategyLoading
        v-if="isLoading && !observation"
        class="account-loading"
        title="正在同步策略数据"
        description="读取当日收益走势与当前持仓"
        monogram=""
      />

      <section v-else-if="errorMessage && !observation" class="strategy-error" role="alert">
        <div class="strategy-error-icon" aria-hidden="true">!</div>
        <h2>账户数据暂时未能加载</h2>
        <p>{{ errorMessage }}</p>
        <button type="button" @click="loadObservation">重新加载</button>
      </section>

      <div v-else-if="observation" class="content-grid">
        <section
          ref="tabsRef"
          :class="['xk-tabs', 'xk-tabs-center', 'strategy-tabs', { 'has-sliding-pill': indicatorState.ready }]"
          role="tablist"
          aria-label="选择策略"
        >
          <span
            v-if="indicatorState.ready"
            :class="['xk-tabs-indicator', { 'is-animated': indicatorState.animate }]"
            aria-hidden="true"
            :style="indicatorStyle"
          />
          <button
            v-for="(account, index) in observation.accounts"
            :key="account.id"
            role="tab"
            :id="`strategy-tab-${account.id}`"
            :class="['xk-tab', 'strategy-tab', `strategy-tab-${index + 1}`, { 'is-active': account.id === activeAccountId }]"
            type="button"
            :aria-selected="account.id === activeAccountId"
            :aria-controls="`strategy-panel-${account.id}`"
            @click="activeAccountId = account.id"
          >
            <span class="summary-name"><span class="strategy-dot"></span>{{ account.label }}</span>
            <strong :class="['summary-return', returnClass(account.todayReturn)]">{{ formatReturn(account.todayReturn) }}</strong>
          </button>
        </section>
        <div
          v-if="activeAccount"
          :key="activeAccount.id"
          :id="`strategy-panel-${activeAccount.id}`"
          class="strategy-details xk-route-stage"
          role="tabpanel"
          :aria-labelledby="`strategy-tab-${activeAccount.id}`"
        >
          <section
            :class="['content-card', 'chart-card', `strategy-card-${activeAccountIndex + 1}`]"
            :aria-busy="isLoading"
          >
            <div class="card-header-row chart-header">
              <div class="chart-title-block">
                <span class="chart-strategy-name">{{ activeAccount.label }}</span>
                <h2 class="card-title">当日收益走势</h2>
              </div>
              <div class="chart-actions">
                <div class="today-return">
                  <span>当日收益</span>
                  <strong :class="returnClass(activeAccount.todayReturn)">{{ formatReturn(activeAccount.todayReturn) }}</strong>
                </div>
                <span class="system-status"><i></i>更新于 {{ formattedUpdatedAt }}</span>
                <button class="refresh-button" type="button" :disabled="isLoading" @click="loadObservation">
                  <span :class="{ 'is-loading': isLoading }" aria-hidden="true">↻</span>
                  {{ isLoading ? '更新中' : '刷新' }}
                </button>
              </div>
            </div>
            <v-chart class="return-chart" :option="chartOption" autoresize />
          </section>

          <section :class="['content-card', `strategy-card-${activeAccountIndex + 1}`]">
            <div class="card-header-row holdings-header">
              <h2 class="card-title">{{ activeAccount.label }}持仓</h2>
              <span class="holding-count">{{ activeAccount.holdings.length }} 只</span>
            </div>
            <div v-if="activeAccount.holdings.length" class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>股票代码</th>
                    <th>股票名称</th>
                    <th>持仓数量</th>
                    <th>成本价</th>
                    <th>现价</th>
                    <th>持仓市值</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="holding in activeAccount.holdings" :key="holding.stockCode">
                    <td class="code-cell">{{ holding.stockCode }}</td>
                    <td class="name-cell">{{ holding.stockName }}</td>
                    <td>{{ formatQuantity(holding.quantity) }}</td>
                    <td>{{ formatPrice(holding.costPrice) }}</td>
                    <td>{{ formatPrice(holding.currentPrice) }}</td>
                    <td>{{ formatMoney(holding.marketValue) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="no-data">当前没有可展示的持仓。</p>
          </section>

        </div>
        <p v-if="errorMessage" class="refresh-warning" role="alert">{{ errorMessage }}，当前保留上一次数据。</p>
        <p class="data-note">收益和持仓来自账户实时数据；持仓数据可能因调仓出现短暂更新滞后。</p>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, onUnmounted, ref } from 'vue'
  import { LineChart } from 'echarts/charts'
  import { GridComponent, TooltipComponent } from 'echarts/components'
  import { use } from 'echarts/core'
  import { CanvasRenderer } from 'echarts/renderers'
  import VChart from 'vue-echarts'
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import { useSlidingTabIndicator } from '@/composables/useSlidingTabIndicator'
  import {
      createEvilStrategyLineVisual,
      EVIL_CHART_BASE_OPTIONS,
      formatEvilTooltipCard
  } from '@/plugins/echarts/evilChartPreset'

  use([CanvasRenderer, LineChart, GridComponent, TooltipComponent])

  interface ReturnPoint {
      time: number
      value: number
  }

  interface Holding {
      stockCode: string
      stockName: string
      quantity: number | null
      costPrice: number | null
      currentPrice: number | null
      marketValue: number | null
  }

  interface AccountSeries {
      id: string
      label: string
      todayReturn: number
      series: ReturnPoint[]
      holdings: Holding[]
  }

  interface ObservationData {
      updatedAt: number
      accounts: AccountSeries[]
  }

  const observation = ref<ObservationData | null>(null)
  const activeAccountId = ref('')
  const tabsRef = ref<HTMLElement | null>(null)
  const { indicatorState, indicatorStyle } = useSlidingTabIndicator(
      tabsRef,
      () => [activeAccountId.value, observation.value?.accounts?.length],
      { defaultAccent: '#a78bfa' }
  )
  const isLoading = ref(false)
  const errorMessage = ref('')
  const seriesColors = ['#a78bfa', '#e5be73', '#38bdf8']
  const tradingTimeline = buildTradingTimeline()

  const activeAccount = computed(() => {
      if (!observation.value?.accounts.length) return null
      return observation.value.accounts.find(account => account.id === activeAccountId.value)
          || observation.value.accounts[0]
  })

  const activeAccountIndex = computed(() => {
      if (!observation.value || !activeAccount.value) return 0
      return Math.max(0, observation.value.accounts.findIndex(account => account.id === activeAccount.value?.id))
  })

  const chartOption = computed(() => {
      if (!activeAccount.value) return {}

      const valuesByTime = new Map(
          activeAccount.value.series.map(point => [formatChartTime(point.time), point.value])
      )
      const seriesColor = seriesColors[activeAccountIndex.value]

      return {
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
          animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
          color: [seriesColor],
          grid: { left: 18, right: 18, top: 24, bottom: 18, containLabel: true },
          tooltip: {
              trigger: 'axis',
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
              formatter: (params: any) => {
                  const items = Array.isArray(params) ? params : [params]
                  const validItems = items.filter((item: any) => (
                      item.value !== null
                      && item.value !== undefined
                      && Number.isFinite(Number(item.value))
                  ))
                  if (!validItems.length) return ''
                  const timeLabel = String(items[0].axisValue)
                  return formatEvilTooltipCard(
                      timeLabel,
                      validItems.map((item: any) => {
                          const num = Number(item.value)
                          return {
                              label: String(item.seriesName || ''),
                              value: formatReturn(num),
                              color: seriesColor,
                              valueColor: num > 0 ? '#f87171' : num < 0 ? '#34d399' : '#f1f5f9'
                          }
                      })
                  )
              }
          },
          xAxis: {
              type: 'category',
              data: tradingTimeline,
              boundaryGap: false,
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisTick: { show: false },
              axisLabel: {
                  color: '#8fa3b8',
                  fontSize: 11,
                  showMinLabel: true,
                  showMaxLabel: true,
                  interval: (_index: number, value: string) => (
                      value !== '11:30' && (value.endsWith(':00') || value.endsWith(':30'))
                  )
              }
          },
          yAxis: {
              type: 'value',
              scale: true,
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel: { color: '#8fa3b8', fontSize: 11, formatter: (value: number) => `${value.toFixed(1)}%` },
              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
          },
          series: [{
              name: activeAccount.value.label,
              type: 'line',
              smooth: 0.2,
              connectNulls: true,
              data: tradingTimeline.map(time => valuesByTime.get(time) ?? null),
              ...createEvilStrategyLineVisual(seriesColor)
          }]
      }
  })

  const formattedUpdatedAt = computed(() => {
      if (!observation.value?.updatedAt) return '--'
      return new Date(observation.value.updatedAt).toLocaleString('zh-CN', {
          timeZone: 'Asia/Shanghai',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
      })
  })

  function formatReturn(value: number | null | undefined) {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '--'
      const number = Number(value)
      return `${number > 0 ? '+' : ''}${number.toFixed(2)}%`
  }

  function formatChartTime(value: number | string) {
      return new Date(Number(value)).toLocaleTimeString('zh-CN', {
          timeZone: 'Asia/Shanghai',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
      })
  }

  function buildTradingTimeline() {
      const timeline: string[] = []
      const appendSession = (startMinutes: number, endMinutes: number) => {
          for (let minutes = startMinutes; minutes <= endMinutes; minutes += 1) {
              const hour = Math.floor(minutes / 60).toString().padStart(2, '0')
              const minute = (minutes % 60).toString().padStart(2, '0')
              timeline.push(`${hour}:${minute}`)
          }
      }

      appendSession(9 * 60 + 30, 11 * 60 + 30)
      appendSession(13 * 60, 15 * 60)
      return timeline
  }

  function returnClass(value: number | null | undefined) {
      const number = Number(value)
      if (!Number.isFinite(number) || number === 0) return 'return-flat'
      return number > 0 ? 'return-positive' : 'return-negative'
  }

  function formatQuantity(value: number | null) {
      return Number.isFinite(Number(value)) ? Number(value).toLocaleString('zh-CN') : '--'
  }

  function formatPrice(value: number | null) {
      return Number.isFinite(Number(value)) ? Number(value).toFixed(3) : '--'
  }

  function formatMoney(value: number | null) {
      return Number.isFinite(Number(value))
          ? `¥${Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          : '--'
  }

  const STALE_REFRESH_MS = 5 * 60 * 1000
  let lastLoadedAt = 0

  async function loadObservation() {
      if (isLoading.value) return
      isLoading.value = true
      errorMessage.value = ''
      try {
          const response: any = await callCloudFunction({ name: 'getAccountObservation' })
          if (!response.result?.success) throw new Error(response.result?.message || '账户走势加载失败')
          observation.value = response.result.data
          lastLoadedAt = Date.now()
          if (!response.result.data.accounts.some((account: AccountSeries) => account.id === activeAccountId.value)) {
              activeAccountId.value = response.result.data.accounts[0]?.id || ''
          }
      } catch (error: any) {
          try {
              throwIfAuthExpired(error)
          } catch {
              return
          }
          errorMessage.value = error?.message || '账户走势加载失败'
      } finally {
          isLoading.value = false
      }
  }

  function handleVisibilityChange() {
      if (document.visibilityState === 'visible' && observation.value && Date.now() - lastLoadedAt >= STALE_REFRESH_MS) {
          void loadObservation()
      }
  }

  onMounted(() => {
      loadObservation()
      document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  onUnmounted(() => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
  })
</script>

<style scoped lang="scss">
  .page-wrapper {
      --theme-one: #a78bfa;
      --theme-two: #e5be73;
      --theme-three: #38bdf8;
      --theme-border: rgb(167 139 250 / 32%);

      padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      background:
          radial-gradient(circle at 14% 18%, rgb(167 139 250 / 16%), transparent 36%),
          radial-gradient(circle at 84% 14%, rgb(56 189 248 / 14%), transparent 34%),
          radial-gradient(circle at 50% 4%, rgb(229 190 115 / 7%), transparent 28%),
          #060a10;
      box-sizing: border-box;
  }

  .main-container {
      margin: 0 auto;
      width: 100%;
      max-width: var(--xk-page-max-width, 1200px);
      box-sizing: border-box;
  }

  .page-header {
      margin-bottom: 3rem;
      text-align: center;
      animation: fade-in-up 0.5s ease-out both;
  }

  .back-button {
      display: inline-block;
      margin-bottom: 1rem;
      font-size: 0.9rem;
      text-decoration: none;
      color: #b0c4de;
  }

  .back-button:hover {
      color: var(--theme-two);
  }

  .main-title {
      margin: 0 0 0.5rem;
      font-size: 2.5rem;
  }

  .subtitle {
      margin: 0;
      font-size: 1.1rem;
      color: #b0c4de;
  }

  .account-loading :deep(.strategy-loader-core) {
      display: flex;
      justify-content: center;
      align-items: center;
      font-size: 0;
      gap: 12px;
  }

  .account-loading :deep(.strategy-loader-core)::before,
  .account-loading :deep(.strategy-loader-core)::after {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      content: '';
      animation: account-loading-dot 1.4s ease-in-out infinite;
  }

  .account-loading :deep(.strategy-loader-core)::before {
      background: var(--theme-one);
      box-shadow: 0 0 12px var(--theme-one);
  }

  .account-loading :deep(.strategy-loader-core)::after {
      background: var(--theme-two);
      box-shadow: 0 0 12px var(--theme-two);
      animation-delay: 0.7s;
  }

  .content-grid {
      display: grid;
      gap: 1.5rem;
  }

  .strategy-tabs {
      justify-self: center;
  }

  .strategy-tab {
      gap: 0.65rem;
      --xk-tab-accent: var(--theme-one);
  }

  .strategy-tab-2 {
      --xk-tab-accent: var(--theme-two);
  }

  .strategy-tab-3 {
      --xk-tab-accent: var(--theme-three);
  }

  .summary-name {
      display: flex;
      align-items: center;
      gap: 0.6rem;
  }

  .summary-return {
      font-size: 0.9rem;
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
  }

  .strategy-details {
      display: grid;
      gap: 1.5rem;
  }

  .content-card,
  .strategy-error {
      min-width: 0;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      backdrop-filter: blur(10px);
      animation: fade-in-up 0.5s ease-out both;
  }

  .strategy-dot {
      flex: 0 0 auto;
      width: 8px;
      height: 8px;
      background: var(--theme-one);
      border-radius: 50%;
      box-shadow: 0 0 8px var(--theme-one);
  }

  .strategy-tab-2 .strategy-dot {
      background: var(--theme-two);
      box-shadow: 0 0 8px var(--theme-two);
  }

  .strategy-tab-3 .strategy-dot {
      background: var(--theme-three);
      box-shadow: 0 0 8px var(--theme-three);
  }

  .strategy-card-1 {
      --active-color: var(--theme-one);
      --active-border: rgb(167 139 250 / 34%);
  }

  .strategy-card-2 {
      --active-color: var(--theme-two);
      --active-border: rgb(229 190 115 / 34%);
  }

  .strategy-card-3 {
      --active-color: var(--theme-three);
      --active-border: rgb(56 189 248 / 34%);
  }

  .content-card {
      display: flex;
      padding: 1.5rem 2rem;
      flex-direction: column;
      transition: border-color 0.3s ease;
  }

  .content-card:hover {
      border-color: var(--active-border, var(--theme-border));
  }

  .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
  }

  .card-title {
      padding-left: 1rem;
      margin: 0 0 1rem;
      font-size: 1.4rem;
      color: #fff;
      border-left: 4px solid var(--active-color, var(--theme-two));
  }

  .chart-header,
  .holdings-header {
      margin-bottom: 1rem;
  }

  .chart-header .card-title,
  .holdings-header .card-title {
      margin-bottom: 0;
  }

  .chart-header {
      flex-wrap: wrap;
  }

  .chart-title-block {
      min-width: 180px;
  }

  .chart-strategy-name {
      display: block;
      padding-left: 1rem;
      margin-bottom: 0.38rem;
      font-size: 0.78rem;
      color: var(--active-color);
      letter-spacing: 0.08em;
  }

  .chart-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      margin-left: auto;
      flex-wrap: wrap;
      gap: 0.75rem;
  }

  .today-return {
      display: flex;
      align-items: baseline;
      padding-right: 0.9rem;
      border-right: 1px solid rgb(255 255 255 / 10%);
      gap: 0.5rem;
  }

  .today-return span {
      font-size: 0.78rem;
      white-space: nowrap;
      color: #8392a5;
  }

  .today-return strong {
      font-size: 1.35rem;
      white-space: nowrap;
  }

  .system-status,
  .holding-count {
      display: inline-flex;
      align-items: center;
      padding: 0.28rem 0.65rem;
      height: 30px;
      font-size: 0.78rem;
      white-space: nowrap;
      color: color-mix(in srgb, var(--active-color, var(--theme-two)) 76%, #fff);
      background: color-mix(in srgb, var(--active-color, var(--theme-two)) 11%, transparent);
      border: 1px solid color-mix(in srgb, var(--active-color, var(--theme-two)) 30%, transparent);
      border-radius: 999px;
      box-sizing: border-box;
  }

  .system-status i {
      display: block;
      flex: 0 0 auto;
      margin-right: 0.4rem;
      width: 6px;
      height: 6px;
      background: var(--active-color, var(--theme-one));
      border-radius: 50%;
      box-shadow: 0 0 6px var(--active-color, var(--theme-one));
  }

  .refresh-button,
  .strategy-error button {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0.5rem 0.85rem;
      color: color-mix(in srgb, var(--active-color, var(--theme-two)) 78%, #fff);
      background: color-mix(in srgb, var(--active-color, var(--theme-two)) 11%, transparent);
      border: 1px solid color-mix(in srgb, var(--active-color, var(--theme-two)) 30%, transparent);
      border-radius: 8px;
      cursor: pointer;
      gap: 0.35rem;
      transition: background-color 0.2s ease, border-color 0.2s ease;
  }

  .refresh-button {
      min-width: 72px;
      height: 30px;
      font-size: 0.82rem;
      box-sizing: border-box;
  }

  .refresh-button:hover:not(:disabled) {
      background: color-mix(in srgb, var(--active-color, var(--theme-two)) 18%, transparent);
      border-color: color-mix(in srgb, var(--active-color, var(--theme-two)) 54%, transparent);
  }

  .refresh-button:disabled {
      cursor: wait;
      opacity: 0.55;
  }

  .refresh-button .is-loading {
      animation: spin 0.8s linear infinite;
  }

  .return-chart {
      width: 100%;
      height: 430px;
  }

  .table-container {
      overflow-x: auto;
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
  }

  table {
      width: 100%;
      border-collapse: collapse;
  }

  th,
  td {
      padding: 0.78rem 0.7rem;
      font-size: 0.82rem;
      text-align: center;
      white-space: nowrap;
      border-bottom: 1px solid rgb(255 255 255 / 7%);
  }

  th {
      color: #d8e4f2;
      background: rgb(0 0 0 / 25%);
  }

  tbody tr:last-child td {
      border-bottom: 0;
  }

  tbody tr:hover {
      background: color-mix(in srgb, var(--active-color, var(--theme-one)) 9%, transparent);
  }

  .code-cell {
      font-family: monospace;
      color: #94a3b8;
  }

  .name-cell {
      color: #fff;
      font-weight: 700;
  }

  .return-positive {
      color: #f87171;
  }

  .return-negative {
      color: #4ade80;
  }

  .return-flat {
      color: #cbd5e1;
  }

  .refresh-warning,
  .no-data,
  .data-note {
      font-size: 0.82rem;
      color: #9fb2cc;
      line-height: 1.7;
  }

  .refresh-warning,
  .no-data {
      margin: 0.75rem 0 0;
      text-align: center;
  }

  .data-note {
      margin: -0.5rem 0 0;
      text-align: center;
  }

  .strategy-error {
      display: grid;
      padding: 3rem 2rem;
      text-align: center;
      color: #b0c4de;
      place-items: center;
  }

  .strategy-error h2 {
      margin: 0.8rem 0 0;
      color: #fff;
  }

  .strategy-error p {
      margin: 0.75rem 0 1.25rem;
  }

  .strategy-error-icon {
      display: grid;
      width: 42px;
      height: 42px;
      color: #f5dfb0;
      background: rgb(229 190 115 / 12%);
      border: 1px solid rgb(229 190 115 / 32%);
      border-radius: 50%;
      place-items: center;
      font-weight: 800;
  }

  @keyframes fade-in-up {
      from {
          opacity: 0;
          transform: translateY(12px);
      }

      to {
          opacity: 1;
          transform: translateY(0);
      }
  }

  @keyframes spin {
      to {
          transform: rotate(360deg);
      }
  }

  @keyframes account-loading-dot {
      0%,
      100% {
          opacity: 0.35;
          transform: scale(0.72);
      }

      50% {
          opacity: 1;
          transform: scale(1);
      }
  }

  @media (max-width: 760px) {
      .page-header {
          margin-bottom: 2rem;
      }

      .main-title {
          font-size: 2rem;
      }

      .content-card {
          padding: 1.25rem 1rem;
      }

      .strategy-tabs {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          width: 100%;
          overflow-x: visible;
      }

      .strategy-tab {
          flex-wrap: wrap;
          gap: 0.3rem 0.4rem;
          padding: 0.55rem 0.45rem;
          font-size: 0.75rem;
      }

      .summary-name {
          justify-content: center;
          gap: 0.3rem;
          white-space: nowrap;
      }

      .summary-return {
          font-size: 0.75rem;
          text-align: center;
      }

      .card-header-row {
          align-items: flex-start;
          flex-direction: column;
      }

      .chart-header {
          flex-direction: row;
      }

      .return-chart {
          height: 380px;
      }
  }
  @media (max-width: 600px) {
      .chart-header {
          position: relative;
          width: 100%;
          flex-direction: column;
      }

      .chart-title-block {
          padding-right: 84px;
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
      }

      .chart-header .card-title {
          font-size: clamp(1rem, 4.5vw, 1.4rem);
      }

      .chart-actions .refresh-button {
          position: absolute;
          top: 1.5rem;
          right: 0;
      }

      .chart-actions {
          width: 100%;
          margin-left: 0;
      }

      .today-return {
          margin-right: auto;
      }

  }
</style>

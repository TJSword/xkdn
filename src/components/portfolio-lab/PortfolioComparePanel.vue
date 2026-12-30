<template>
  <div class="compare-wrapper">
    <section class="content-card compare-control-card">
      <div class="card-header-row">
        <div>
          <h2 class="card-title">多方案横向 PK</h2>
          <p class="card-description no-bottom">
            勾选 {{ MIN_COMPARE_SCHEMES }}~{{ MAX_COMPARE_SCHEMES }} 个方案，在相同共同交易日下对比收益、回撤与持有体验。
          </p>
        </div>
        <span class="compare-count-pill">
          已选 {{ selectedIds.length }} / {{ MAX_COMPARE_SCHEMES }} 个
        </span>
      </div>

      <div v-if="candidateSchemes.length < MIN_COMPARE_SCHEMES" class="compare-empty-card">
        <strong>至少需要 {{ MIN_COMPARE_SCHEMES }} 个组合方案才能同屏 PK</strong>
        <p>
          当前仅有 {{ candidateSchemes.length }} 个可用方案。回到「单方案深度分析」保存另一套配比（或调整当前权重至 100%），即可开始对比。
        </p>
        <button type="button" class="compare-back-btn" @click="emit('go-single')">
          返回保存方案
        </button>
      </div>

      <template v-else>
        <div class="candidate-grid" role="group" aria-label="选择参与对比的方案">
          <button
            v-for="candidate in candidateSchemes"
            :key="candidate.id"
            type="button"
            :class="[
              'candidate-card',
              {
                checked: selectedIds.includes(candidate.id),
                disabled:
                  !selectedIds.includes(candidate.id) &&
                  selectedIds.length >= MAX_COMPARE_SCHEMES
              }
            ]"
            :style="{ '--scheme-color': getSchemeColor(candidate.id) }"
            @click="toggleScheme(candidate.id)"
          >
            <span class="candidate-top">
              <i class="candidate-dot" aria-hidden="true"></i>
              <span class="candidate-name">{{ candidate.name }}</span>
              <span v-if="candidate.isDraft" class="draft-badge">未保存</span>
              <span class="check-badge" aria-hidden="true">
                {{ selectedIds.includes(candidate.id) ? '✓' : '' }}
              </span>
            </span>
            <span class="candidate-formula">
              {{ summarizePortfolioFormula(candidate.config, 3) }}
            </span>
          </button>
        </div>

        <div class="compare-date-bar">
          <div class="date-controls">
            <span class="date-label">共同交易日区间：</span>
            <input
              v-model="compareStartDate"
              type="date"
              :min="compareMinDate"
              :max="compareEndDate || compareMaxDate"
              class="cyber-input"
            />
            <span class="date-sep">至</span>
            <input
              v-model="compareEndDate"
              type="date"
              :min="compareStartDate || compareMinDate"
              :max="compareMaxDate"
              class="cyber-input"
            />
          </div>

          <div class="quick-range-pills">
            <button
              v-for="range in quickRanges"
              :key="range.key"
              type="button"
              :class="['range-pill', { active: activeQuickRange === range.key }]"
              @click="applyQuickRange(range.key)"
            >
              {{ range.label }}
            </button>
            <span class="trading-days-tag">
              共 {{ comparisonResult.alignedDates.length }} 个共同交易日
            </span>
          </div>
        </div>
      </template>
    </section>

    <StrategyLoading
      v-if="loadingData"
      mode="panel"
      title="正在同步对比方案数据"
      description="按需补齐所选方案涉及的策略历史序列并对齐共同交易日"
      monogram="PK"
      icon-type="portfolio-lab"
    />

    <div
      v-else-if="loadError"
      class="content-card compare-empty-card"
      role="alert"
    >
      <strong>对比数据加载失败</strong>
      <p>{{ loadError }}</p>
      <button type="button" class="compare-back-btn" @click="syncDataAndCompute">
        重试
      </button>
    </div>

    <template v-else-if="candidateSchemes.length >= MIN_COMPARE_SCHEMES">
      <div
        v-if="comparisonResult.alignedDates.length < 2 || comparisonResult.schemes.length < MIN_COMPARE_SCHEMES"
        class="content-card compare-empty-card"
      >
        <strong>所选方案在当前区间内没有足够的共同交易日</strong>
        <p>请放宽起止日期，或取消包含较晚上市策略的方案后重试。</p>
      </div>

      <template v-else>
        <!-- 1. 配方概览 -->
        <section class="scheme-summary-grid" aria-label="参与对比方案概览">
          <article
            v-for="scheme in comparisonResult.schemes"
            :key="scheme.id"
            class="content-card scheme-summary-card"
            :style="{ '--scheme-color': scheme.color }"
          >
            <div class="scheme-card-top">
              <div class="scheme-card-title">
                <i class="scheme-bar" aria-hidden="true"></i>
                <h3>{{ scheme.name }}</h3>
                <span v-if="scheme.isDraft" class="draft-badge">编辑中</span>
              </div>
              <div class="scheme-card-actions">
                <button
                  type="button"
                  class="load-edit-btn share"
                  @click="handleShareScheme(scheme)"
                >
                  分享
                </button>
                <button
                  v-if="!scheme.isDraft"
                  type="button"
                  class="load-edit-btn"
                  @click="handleLoadPreset(scheme.id)"
                >
                  载入编辑
                </button>
              </div>
            </div>
            <p v-if="scheme.note" class="scheme-note">{{ scheme.note }}</p>
            <p class="scheme-formula">{{ summarizePortfolioFormula(scheme.config, 6) }}</p>
            <div class="scheme-meta-tags">
              <span>再平衡：{{ formatRebalanceRuleText(scheme.config.rebalance) }}</span>
              <span>触发 {{ scheme.transactionCostSummary.rebalanceCount }} 次 · 费 {{ scheme.transactionCostSummary.totalCost }}%</span>
              <span v-if="scheme.leverageSummary.enabled">
                全天候 {{ formatLeverageMultiplier(scheme.leverageSummary.multiplier) }} ({{ scheme.leverageSummary.financingRate }}%/年)
              </span>
            </div>
          </article>
        </section>

        <!-- 2. 净值与回撤双图同屏对比 -->
        <section class="content-card">
          <h2 class="card-title">累计净值走势对比</h2>
          <p class="card-description">
            所有方案在 {{ comparisonResult.alignedDates[0] }} 至 {{ comparisonResult.alignedDates[comparisonResult.alignedDates.length - 1] }} 共同交易日内从 1.0000 归一化起算，已独立计入各自再平衡费用与杠杆融资成本。
          </p>
          <v-chart :option="navChartOption" class="compare-chart" autoresize />
        </section>

        <section class="content-card">
          <h2 class="card-title">历史动态回撤对比</h2>
          <p class="card-description">
            曲线越贴近 0% 轴线说明抗跌与修复能力越强，可直观比较极端行情下的回撤深度与水下停留时间。
          </p>
          <v-chart :option="drawdownChartOption" class="compare-chart" autoresize />
        </section>

        <!-- 3. 核心收益与风险指标 PK 表 -->
        <section class="content-card">
          <h2 class="card-title">核心收益与风险指标 PK</h2>
          <p class="card-description">金色「优」角标表示该列最佳表现（支持并列最优）。</p>
          <div class="table-container">
            <table class="pk-table">
              <thead>
                <tr>
                  <th class="sticky-col-header">方案名称</th>
                  <th>总收益率</th>
                  <th>年化收益</th>
                  <th>保守后年化</th>
                  <th>年化波动率</th>
                  <th>夏普比率</th>
                  <th>最大回撤</th>
                  <th>卡玛比率</th>
                  <th>再平衡次数</th>
                  <th>累计交易费</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="scheme in comparisonResult.schemes" :key="scheme.id">
                  <td class="sticky-col scheme-name-cell">
                    <i class="cell-dot" :style="{ backgroundColor: scheme.color }"></i>
                    <span>{{ scheme.name }}</span>
                  </td>
                  <td :class="getMetricCellClass(coreMetricValue(scheme, 'totalReturn'), coreBestFlags.totalReturn(scheme), 'return')">
                    {{ scheme.stats.totalReturn }}%
                  </td>
                  <td :class="getMetricCellClass(coreMetricValue(scheme, 'annualizedReturn'), coreBestFlags.annualizedReturn(scheme), 'return')">
                    {{ scheme.stats.annualizedReturn }}%
                  </td>
                  <td :class="getMetricCellClass(coreMetricValue(scheme, 'conservativeAnnualizedReturn'), coreBestFlags.conservativeAnnualizedReturn(scheme), 'return')">
                    {{ scheme.stats.conservativeAnnualizedReturn }}%
                  </td>
                  <td :class="{ 'experience-best': coreBestFlags.volatility(scheme) }">
                    {{ scheme.stats.volatility }}%
                  </td>
                  <td :class="{ 'experience-best': coreBestFlags.sharpe(scheme) }">
                    {{ scheme.stats.sharpe }}
                  </td>
                  <td :class="['negative', { 'experience-best': coreBestFlags.maxDrawdown(scheme) }]">
                    {{ scheme.stats.maxDrawdown }}%
                  </td>
                  <td :class="{ 'experience-best': coreBestFlags.calmar(scheme) }">
                    {{ scheme.stats.calmar }}
                  </td>
                  <td>{{ scheme.transactionCostSummary.rebalanceCount }} 次</td>
                  <td :class="{ 'experience-best': coreBestFlags.feeCost(scheme) }">
                    {{ scheme.transactionCostSummary.totalCost }}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 4. 持有体验与尾部风险 PK 表 -->
        <section class="content-card">
          <h2 class="card-title">持有体验与尾部风险 PK</h2>
          <p class="card-description">
            最长未创新高、溃疡指数与单日 95% CVaR 越低越优；其余胜率与风险收益比指标越高越优。
          </p>
          <div class="table-container">
            <table class="pk-table">
              <thead>
                <tr>
                  <th class="sticky-col-header">方案名称</th>
                  <th>创新高率</th>
                  <th>日胜率</th>
                  <th>周胜率</th>
                  <th>月胜率</th>
                  <th>年胜率</th>
                  <th>最长未创新高</th>
                  <th>收益偏度</th>
                  <th>溃疡指数</th>
                  <th>收益痛苦比</th>
                  <th>单日 95% CVaR</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="scheme in comparisonResult.schemes" :key="scheme.id">
                  <td class="sticky-col scheme-name-cell">
                    <i class="cell-dot" :style="{ backgroundColor: scheme.color }"></i>
                    <span>{{ scheme.name }}</span>
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.highWatermarkRate(scheme) }">
                    {{ scheme.experienceStats.highWatermarkRate }}%
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.dailyWinRate(scheme) }">
                    {{ scheme.experienceStats.dailyWinRate }}%
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.weeklyWinRate(scheme) }">
                    {{ scheme.experienceStats.weeklyWinRate }}%
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.monthlyWinRate(scheme) }">
                    {{ scheme.experienceStats.monthlyWinRate }}%
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.yearlyWinRate(scheme) }">
                    {{ scheme.experienceStats.yearlyWinRate }}%
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.longestNoHighDays(scheme) }">
                    {{ scheme.experienceStats.longestNoHighDays }}天
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.returnSkewness(scheme) }">
                    {{ scheme.experienceStats.returnSkewness }}
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.ulcerIndex(scheme) }">
                    {{ scheme.experienceStats.ulcerIndex }}%
                  </td>
                  <td :class="{ 'experience-best': expBestFlags.gainPainRatio(scheme) }">
                    {{ scheme.experienceStats.gainPainRatio }}
                  </td>
                  <td :class="['negative', { 'experience-best': expBestFlags.cvar95(scheme) }]">
                    {{ scheme.tailRiskStats.cvar95 }}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 5. 历年年度收益热力对比表 -->
        <section class="content-card">
          <h2 class="card-title">历年年度收益对比</h2>
          <p class="card-description">首尾年份可能仅覆盖部分交易日；高亮描边表示当年最高收益方案。</p>
          <div class="table-container">
            <table class="pk-table annual-table">
              <thead>
                <tr>
                  <th class="sticky-col-header">年份</th>
                  <th v-for="scheme in comparisonResult.schemes" :key="scheme.id">
                    <span class="annual-header-inner">
                      <i class="cell-dot" :style="{ backgroundColor: scheme.color }"></i>
                      {{ scheme.name }}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="year in comparisonResult.years" :key="year">
                  <td class="sticky-col year-col">{{ year }}</td>
                  <td
                    v-for="scheme in comparisonResult.schemes"
                    :key="scheme.id"
                    :style="getHeatmapStyle(scheme.annualReturnMap[year])"
                    :class="{ 'year-best': isBestYearValue(year, scheme.annualReturnMap[year]) }"
                  >
                    {{ formatAnnualValue(scheme.annualReturnMap[year]) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import StrategyLoading from '@/components/StrategyLoading.vue'
import {
  EVIL_CHART_BASE_OPTIONS,
  formatEvilTooltipCard,
  hexToRgba
} from '@/plugins/echarts/evilChartPreset'
import {
  COMPARE_PALETTE,
  MAX_COMPARE_SCHEMES,
  MIN_COMPARE_SCHEMES,
  arePortfolioConfigsEqual,
  formatLeverageMultiplier,
  formatRebalanceRuleText,
  getCommonDateListForIds,
  getSelectedStrategyIdsFromConfig,
  simulatePortfolioComparison,
  summarizePortfolioFormula,
  type PortfolioCompareSchemeInput,
  type PortfolioCompareSchemeResult,
  type PortfolioLabConfig,
  type PortfolioLabPreset,
  type PortfolioRawSeriesData
} from '@/utils/portfolioLabEngine'
import { useMessage } from '@/composables/useMessage'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent])

const DRAFT_ID = '__current_draft__'
const BONDS_NEW_RULE_DATE = '2022-08-01'

const props = defineProps<{
  active: boolean
  presets: PortfolioLabPreset[]
  currentConfig: PortfolioLabConfig
  currentTotalWeight: number
  rawDataMap: Record<string, PortfolioRawSeriesData | undefined>
  ensureStrategiesLoaded: (strategyIds: string[]) => Promise<void>
}>()

const emit = defineEmits<{
  (e: 'go-single'): void
  (e: 'load-preset', preset: PortfolioLabPreset): void
  (e: 'share-scheme', payload: { name: string; note: string; config: PortfolioLabConfig }): void
}>()

const { showMessage } = useMessage()

const selectedIds = ref<string[]>([])
const compareStartDate = ref('')
const compareEndDate = ref('')
const activeQuickRange = ref('all')
const loadingData = ref(false)
const loadError = ref('')

const hasDistinctDraft = computed(() => {
  if (props.currentTotalWeight !== 100) return false
  if (props.presets.length < MIN_COMPARE_SCHEMES) return true
  return !props.presets.some(preset =>
    arePortfolioConfigsEqual(preset.config, props.currentConfig, '', '')
  )
})

const candidateSchemes = computed<Array<Omit<PortfolioCompareSchemeInput, 'color'>>>(() => {
  const list: Array<Omit<PortfolioCompareSchemeInput, 'color'>> = props.presets.map(preset => ({
    id: preset.id,
    name: preset.name,
    note: preset.note,
    isDraft: false,
    config: preset.config
  }))
  if (hasDistinctDraft.value) {
    list.unshift({
      id: DRAFT_ID,
      name: '当前编辑中配比',
      note: '来自单方案深度分析编辑器（未保存）',
      isDraft: true,
      config: props.currentConfig
    })
  }
  return list
})

const getSchemeColor = (id: string) => {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) return COMPARE_PALETTE[idx % COMPARE_PALETTE.length]
  return COMPARE_PALETTE[0]
}

const syncDefaultSelection = () => {
  const availableIds = new Set(candidateSchemes.value.map(item => item.id))
  const retained = selectedIds.value.filter(id => availableIds.has(id))
  if (retained.length >= MIN_COMPARE_SCHEMES) {
    selectedIds.value = retained.slice(0, MAX_COMPARE_SCHEMES)
    return
  }
  const initialIds = candidateSchemes.value
    .slice(0, MAX_COMPARE_SCHEMES)
    .map(item => item.id)
  selectedIds.value = initialIds
}

watch(
  candidateSchemes,
  () => {
    syncDefaultSelection()
  },
  { immediate: true }
)

const selectedSchemeInputs = computed<PortfolioCompareSchemeInput[]>(() => {
  const byId = new Map(candidateSchemes.value.map(item => [item.id, item]))
  const result: PortfolioCompareSchemeInput[] = []
  selectedIds.value.forEach((id, index) => {
    const item = byId.get(id)
    if (!item) return
    result.push({
      ...item,
      color: COMPARE_PALETTE[index % COMPARE_PALETTE.length]
    })
  })
  return result
})

const requiredStrategyIds = computed(() => {
  const ids = new Set<string>()
  selectedSchemeInputs.value.forEach(scheme => {
    getSelectedStrategyIdsFromConfig(scheme.config).forEach(id => ids.add(id))
  })
  return [...ids]
})

const fullCommonDates = computed(() =>
  getCommonDateListForIds(requiredStrategyIds.value, props.rawDataMap)
)

const compareMinDate = computed(() => fullCommonDates.value[0] || '')
const compareMaxDate = computed(
  () => fullCommonDates.value[fullCommonDates.value.length - 1] || ''
)

const quickRanges = computed(() => {
  const items = [{ key: 'all', label: '全部交集' }]
  if (
    compareMinDate.value &&
    compareMaxDate.value &&
    compareMinDate.value < BONDS_NEW_RULE_DATE &&
    compareMaxDate.value > BONDS_NEW_RULE_DATE
  ) {
    items.push({ key: 'new_rule', label: '2022.08新规后' })
  }
  items.push({ key: '3y', label: '近3年' }, { key: '1y', label: '近1年' })
  return items
})

const shiftYearsBack = (dateStr: string, years: number) => {
  const [y, m, d] = dateStr.split('-').map(Number)
  return `${y - years}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

const applyQuickRange = (key: string) => {
  if (!compareMinDate.value || !compareMaxDate.value) return
  activeQuickRange.value = key
  compareEndDate.value = compareMaxDate.value
  if (key === 'all') {
    compareStartDate.value = compareMinDate.value
    return
  }
  if (key === 'new_rule') {
    compareStartDate.value =
      BONDS_NEW_RULE_DATE > compareMinDate.value ? BONDS_NEW_RULE_DATE : compareMinDate.value
    return
  }
  const years = key === '3y' ? 3 : 1
  const targetStart = shiftYearsBack(compareMaxDate.value, years)
  compareStartDate.value = targetStart > compareMinDate.value ? targetStart : compareMinDate.value
}

watch([compareMinDate, compareMaxDate], ([minD, maxD]) => {
  if (!minD || !maxD) {
    compareStartDate.value = ''
    compareEndDate.value = ''
    return
  }
  if (!compareStartDate.value || compareStartDate.value < minD || compareStartDate.value > maxD) {
    compareStartDate.value = minD
    activeQuickRange.value = 'all'
  }
  if (!compareEndDate.value || compareEndDate.value > maxD || compareEndDate.value < minD) {
    compareEndDate.value = maxD
  }
})

const syncDataAndCompute = async () => {
  if (!props.active || requiredStrategyIds.value.length === 0) return
  const missing = requiredStrategyIds.value.filter(id => !props.rawDataMap[id])
  if (missing.length === 0) {
    loadError.value = ''
    return
  }
  loadingData.value = true
  loadError.value = ''
  try {
    await props.ensureStrategiesLoaded(missing)
  } catch (error: any) {
    loadError.value = error?.message || '部分策略历史数据暂时无法读取，请稍后重试。'
  } finally {
    loadingData.value = false
  }
}

watch(
  [() => props.active, requiredStrategyIds],
  () => {
    if (props.active) {
      void syncDataAndCompute()
    }
  },
  { immediate: true }
)

const toggleScheme = (id: string) => {
  const index = selectedIds.value.indexOf(id)
  if (index >= 0) {
    if (selectedIds.value.length <= MIN_COMPARE_SCHEMES) {
      showMessage(`至少保留 ${MIN_COMPARE_SCHEMES} 个方案进行对比`, 'info')
      return
    }
    selectedIds.value = selectedIds.value.filter(item => item !== id)
    return
  }
  if (selectedIds.value.length >= MAX_COMPARE_SCHEMES) {
    showMessage(`最多同时对比 ${MAX_COMPARE_SCHEMES} 个方案`, 'info')
    return
  }
  selectedIds.value = [...selectedIds.value, id]
}

const handleLoadPreset = (presetId: string) => {
  const preset = props.presets.find(item => item.id === presetId)
  if (preset) emit('load-preset', preset)
}

const handleShareScheme = (scheme: PortfolioCompareSchemeResult) => {
  emit('share-scheme', {
    name: scheme.isDraft ? '对比方案' : scheme.name,
    note: scheme.isDraft ? '' : scheme.note,
    config: scheme.config
  })
}

const comparisonResult = computed(() => {
  if (loadingData.value || selectedSchemeInputs.value.length < MIN_COMPARE_SCHEMES) {
    return { fullCommonDates: [], alignedDates: [], years: [], schemes: [] }
  }
  return simulatePortfolioComparison({
    schemes: selectedSchemeInputs.value,
    rawDataMap: props.rawDataMap,
    startDate: compareStartDate.value,
    endDate: compareEndDate.value
  })
})

const navChartOption = computed(() => {
  const { alignedDates, schemes } = comparisonResult.value
  return {
    backgroundColor: 'transparent',
    animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
    animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
    tooltip: {
      trigger: 'axis',
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params]
        if (!items.length) return ''
        const rows = items.map((item: any) => {
          const nav = Number(item.value)
          const pct = Number.isFinite(nav) ? (nav - 1) * 100 : NaN
          const pctText = Number.isFinite(pct)
            ? `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`
            : '--'
          return {
            label: String(item.seriesName || ''),
            value: Number.isFinite(nav) ? `${nav.toFixed(4)} (${pctText})` : '--',
            color: typeof item.color === 'string' ? item.color : '#818cf8',
            valueColor: !Number.isFinite(pct) ? '#f1f5f9' : pct >= 0 ? '#f87171' : '#34d399'
          }
        })
        return formatEvilTooltipCard(String(items[0].axisValue || ''), rows)
      }
    },
    legend: {
      ...EVIL_CHART_BASE_OPTIONS.legend,
      bottom: 0,
      type: 'scroll'
    },
    grid: { top: 24, left: 16, right: 20, bottom: 44, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: alignedDates,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisLabel: { color: '#8fa3b8', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine,
      axisLabel: { color: '#8fa3b8', fontSize: 11 }
    },
    series: schemes.map(scheme => ({
      name: scheme.name,
      type: 'line',
      data: scheme.navCurve,
      showSymbol: false,
      smooth: 0.16,
      itemStyle: { color: scheme.color },
      lineStyle: {
        width: 2.3,
        color: scheme.color,
        shadowColor: hexToRgba(scheme.color, 0.32),
        shadowBlur: 10
      }
    }))
  }
})

const drawdownChartOption = computed(() => {
  const { alignedDates, schemes } = comparisonResult.value
  return {
    backgroundColor: 'transparent',
    animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
    animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
    tooltip: {
      trigger: 'axis',
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params]
        if (!items.length) return ''
        const rows = items.map((item: any) => {
          const val = Number(item.value)
          return {
            label: String(item.seriesName || ''),
            value: Number.isFinite(val) ? `${val.toFixed(2)}%` : '--',
            color: typeof item.color === 'string' ? item.color : '#818cf8',
            valueColor: '#34d399'
          }
        })
        return formatEvilTooltipCard(String(items[0].axisValue || ''), rows)
      }
    },
    legend: {
      ...EVIL_CHART_BASE_OPTIONS.legend,
      bottom: 0,
      type: 'scroll'
    },
    grid: { top: 24, left: 16, right: 20, bottom: 44, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: alignedDates,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisLabel: { color: '#8fa3b8', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      max: 0,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine,
      axisLabel: { color: '#8fa3b8', fontSize: 11, formatter: '{value}%' }
    },
    series: schemes.map(scheme => ({
      name: scheme.name,
      type: 'line',
      data: scheme.drawdownPctCurve,
      showSymbol: false,
      smooth: 0.12,
      itemStyle: { color: scheme.color },
      lineStyle: { width: 2, color: scheme.color },
      areaStyle: { color: hexToRgba(scheme.color, 0.08) }
    }))
  }
})

const parseComparable = (value: string | number) => {
  if (value === '∞') return Number.POSITIVE_INFINITY
  const num = Number(value)
  return Number.isFinite(num) ? num : NaN
}

const isBestAmong = (
  getter: (scheme: PortfolioCompareSchemeResult) => number,
  higherIsBetter: boolean
) => {
  const schemes = comparisonResult.value.schemes
  const values = schemes.map(getter).filter(v => !Number.isNaN(v))
  if (values.length < 2) return () => false
  const best = higherIsBetter ? Math.max(...values) : Math.min(...values)
  return (scheme: PortfolioCompareSchemeResult) => {
    const val = getter(scheme)
    if (Number.isNaN(val)) return false
    if (!Number.isFinite(best) || !Number.isFinite(val)) return val === best
    return Math.abs(val - best) < 0.000001
  }
}

const coreMetricValue = (
  scheme: PortfolioCompareSchemeResult,
  key: 'totalReturn' | 'annualizedReturn' | 'conservativeAnnualizedReturn'
) => Number(scheme.stats[key])

const coreBestFlags = computed(() => ({
  totalReturn: isBestAmong(s => parseComparable(s.stats.totalReturn), true),
  annualizedReturn: isBestAmong(s => parseComparable(s.stats.annualizedReturn), true),
  conservativeAnnualizedReturn: isBestAmong(
    s => parseComparable(s.stats.conservativeAnnualizedReturn),
    true
  ),
  volatility: isBestAmong(s => parseComparable(s.stats.volatility), false),
  sharpe: isBestAmong(s => parseComparable(s.stats.sharpe), true),
  // maxDrawdown 为负数（如 -5.20），数值越大越接近 0，代表回撤越小
  maxDrawdown: isBestAmong(s => parseComparable(s.stats.maxDrawdown), true),
  calmar: isBestAmong(s => parseComparable(s.stats.calmar), true),
  feeCost: isBestAmong(s => parseComparable(s.transactionCostSummary.totalCost), false)
}))

const expBestFlags = computed(() => ({
  highWatermarkRate: isBestAmong(s => parseComparable(s.experienceStats.highWatermarkRate), true),
  dailyWinRate: isBestAmong(s => parseComparable(s.experienceStats.dailyWinRate), true),
  weeklyWinRate: isBestAmong(s => parseComparable(s.experienceStats.weeklyWinRate), true),
  monthlyWinRate: isBestAmong(s => parseComparable(s.experienceStats.monthlyWinRate), true),
  yearlyWinRate: isBestAmong(s => parseComparable(s.experienceStats.yearlyWinRate), true),
  longestNoHighDays: isBestAmong(s => parseComparable(s.experienceStats.longestNoHighDays), false),
  returnSkewness: isBestAmong(s => parseComparable(s.experienceStats.returnSkewness), true),
  ulcerIndex: isBestAmong(s => parseComparable(s.experienceStats.ulcerIndex), false),
  gainPainRatio: isBestAmong(s => parseComparable(s.experienceStats.gainPainRatio), true),
  cvar95: isBestAmong(s => parseComparable(s.tailRiskStats.cvar95), false)
}))

const getMetricCellClass = (value: number, isBest: boolean, mode: 'return') => [
  mode === 'return' ? (value >= 0 ? 'highlight-red' : 'highlight-green') : '',
  { 'experience-best': isBest }
]

const formatAnnualValue = (value: number | undefined) => {
  if (value === undefined || !Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

const getHeatmapStyle = (value: number | undefined) => {
  if (value === undefined || !Number.isFinite(value) || value === 0) return {}
  const opacity = Math.min(Math.abs(value) / 25, 1)
  if (value > 0) {
    return {
      backgroundColor: `rgba(255, 87, 34, ${0.14 + opacity * 0.56})`,
      color: '#fff',
      fontWeight: value > 10 ? 'bold' : 'normal'
    }
  }
  return {
    backgroundColor: `rgba(0, 196, 151, ${0.14 + opacity * 0.56})`,
    color: '#fff',
    fontWeight: value < -10 ? 'bold' : 'normal'
  }
}

const isBestYearValue = (year: number, value: number | undefined) => {
  if (value === undefined || !Number.isFinite(value)) return false
  const values = comparisonResult.value.schemes
    .map(scheme => scheme.annualReturnMap[year])
    .filter((v): v is number => v !== undefined && Number.isFinite(v))
  if (values.length < 2) return false
  const max = Math.max(...values)
  return Math.abs(value - max) < 0.000001
}
</script>

<style scoped>
.compare-wrapper {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.content-card {
  padding: 1.5rem;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 12px;
  backdrop-filter: blur(10px);
}

.card-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 0.85rem;
  margin-bottom: 1.1rem;
  gap: 1rem;
  border-bottom: 1px solid rgb(255 255 255 / 10%);
}

.card-title {
  padding-left: 0.8rem;
  margin: 0 0 0.35rem;
  font-size: 1.2rem;
  border-left: 4px solid var(--theme-color);
}

.card-description {
  margin: 0 0 1rem;
  font-size: 0.85rem;
  color: #b0c4de;
}

.card-description.no-bottom {
  margin-bottom: 0;
}

.compare-count-pill {
  padding: 0.25rem 0.65rem;
  font-size: 0.78rem;
  white-space: nowrap;
  color: #c7d2fe;
  background: rgb(99 102 241 / 18%);
  border: 1px solid rgb(99 102 241 / 42%);
  border-radius: 999px;
}

.compare-empty-card {
  padding: 2rem 1.2rem;
  text-align: center;
  color: #cbd5e1;
}

.compare-empty-card strong {
  display: block;
  margin-bottom: 0.45rem;
  font-size: 1.02rem;
  color: #fff;
}

.compare-empty-card p {
  margin: 0 auto 1rem;
  max-width: 540px;
  font-size: 0.86rem;
  color: #94a3b8;
  line-height: 1.6;
}

.compare-back-btn {
  padding: 0.52rem 1.15rem;
  font-size: 0.86rem;
  color: #f4f5ff;
  background: rgb(99 102 241 / 22%);
  border: 1px solid rgb(99 102 241 / 65%);
  border-radius: 8px;
  cursor: pointer;
}

.compare-back-btn:hover {
  background: rgb(99 102 241 / 34%);
}

.candidate-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.75rem;
}

.candidate-card {
  display: flex;
  padding: 0.7rem 0.85rem;
  text-align: left;
  color: #cbd5e1;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 8px;
  transition: all 0.2s ease;
  flex-direction: column;
  gap: 0.3rem;
  cursor: pointer;
}

.candidate-card:hover:not(.disabled) {
  background: rgb(255 255 255 / 6%);
  border-color: rgb(255 255 255 / 28%);
}

.candidate-card.checked {
  color: #fff;
  background: color-mix(in srgb, var(--scheme-color) 14%, transparent);
  border-color: var(--scheme-color);
  box-shadow: 0 0 12px color-mix(in srgb, var(--scheme-color) 28%, transparent);
}

.candidate-card.disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.candidate-top {
  display: flex;
  align-items: center;
  gap: 0.42rem;
}

.candidate-dot {
  width: 8px;
  height: 8px;
  background: #64748b;
  border-radius: 50%;
  flex-shrink: 0;
}

.candidate-card.checked .candidate-dot {
  background: var(--scheme-color);
  box-shadow: 0 0 8px var(--scheme-color);
}

.candidate-name {
  overflow: hidden;
  font-size: 0.88rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
  flex: 1;
}

.draft-badge {
  padding: 0.05rem 0.34rem;
  font-size: 0.65rem;
  color: #fcd34d;
  background: rgb(245 158 11 / 16%);
  border: 1px solid rgb(245 158 11 / 38%);
  border-radius: 4px;
  flex-shrink: 0;
}

.check-badge {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 18px;
  height: 18px;
  font-size: 0.72rem;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 4px;
  flex-shrink: 0;
}

.candidate-card.checked .check-badge {
  color: #0f172a;
  background: var(--scheme-color);
  border-color: var(--scheme-color);
  font-weight: 700;
}

.candidate-formula {
  overflow: hidden;
  font-size: 0.74rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #94a3b8;
}

.compare-date-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  margin-top: 1rem;
  gap: 0.85rem;
  border-top: 1px dashed rgb(255 255 255 / 12%);
  flex-wrap: wrap;
}

.date-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.date-label {
  font-size: 0.82rem;
  color: #b0c4de;
}

.date-sep {
  font-size: 0.84rem;
  color: #94a3b8;
}

.cyber-input {
  padding: 0 0.6rem;
  height: 36px;
  font-size: 0.86rem;
  font-family: inherit;
  color: #fff;
  background: rgb(0 0 0 / 30%);
  border: 1px solid var(--theme-color);
  border-radius: 6px;
  outline: none;
  color-scheme: dark;
}

.quick-range-pills {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.range-pill {
  padding: 0.28rem 0.62rem;
  font-size: 0.76rem;
  color: #cbd5e1;
  background: rgb(255 255 255 / 4%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 999px;
  cursor: pointer;
}

.range-pill.active {
  color: #fff;
  background: rgb(99 102 241 / 24%);
  border-color: var(--theme-color);
}

.trading-days-tag {
  font-size: 0.76rem;
  color: #94a3b8;
}

.scheme-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}

.scheme-summary-card {
  padding: 1.1rem 1.2rem;
  border-top: 3px solid var(--scheme-color);
}

.scheme-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.45rem;
  gap: 0.5rem;
}

.scheme-card-title {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 0.45rem;
}

.scheme-bar {
  width: 8px;
  height: 8px;
  background: var(--scheme-color);
  border-radius: 50%;
  flex-shrink: 0;
}

.scheme-card-title h3 {
  overflow: hidden;
  margin: 0;
  font-size: 0.98rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scheme-card-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-shrink: 0;
}

.load-edit-btn {
  padding: 0.2rem 0.55rem;
  font-size: 0.72rem;
  white-space: nowrap;
  color: #c7d2fe;
  background: rgb(99 102 241 / 16%);
  border: 1px solid rgb(99 102 241 / 42%);
  border-radius: 6px;
  cursor: pointer;
}

.load-edit-btn.share {
  color: #bae6fd;
  background: rgb(56 189 248 / 14%);
  border-color: rgb(56 189 248 / 42%);
}

.scheme-note {
  margin: 0 0 0.35rem;
  font-size: 0.76rem;
  color: #cbd5e1;
}

.scheme-formula {
  margin: 0 0 0.5rem;
  font-size: 0.78rem;
  color: #94a3b8;
  line-height: 1.5;
}

.scheme-meta-tags {
  display: flex;
  gap: 0.35rem 0.7rem;
  font-size: 0.72rem;
  color: #b0c4de;
  flex-wrap: wrap;
}

.compare-chart {
  width: 100%;
  height: 320px;
}

.table-container {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.pk-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.pk-table th {
  padding: 0.72rem 0.55rem;
  white-space: nowrap;
  color: #b0c4de;
  background: rgb(0 0 0 / 32%);
  border: 1px solid rgb(255 255 255 / 10%);
  font-weight: normal;
}

.pk-table td {
  padding: 0.72rem 0.55rem;
  text-align: center;
  white-space: nowrap;
  border: 1px solid rgb(255 255 255 / 10%);
}

.sticky-col {
  position: sticky;
  left: 0;
  z-index: 2;
  background: #1a1e2e;
  border-right: 1px solid rgb(255 255 255 / 18%);
}

.sticky-col-header {
  position: sticky;
  left: 0;
  z-index: 3;
  background: #222638;
}

.scheme-name-cell {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-weight: 600;
  text-align: left;
}

.cell-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.annual-header-inner {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.year-col {
  color: #cbd5e1;
  font-weight: 700;
}

.highlight-red {
  color: #ff5722;
  font-weight: 700;
}

.highlight-green {
  color: #00c497;
  font-weight: 700;
}

.negative {
  color: #00c497;
  font-weight: 700;
}

.experience-best {
  position: relative;
  background: rgb(255 180 84 / 14%);
  box-shadow: inset 0 0 0 1px rgb(255 180 84 / 38%);
}

.experience-best::after {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 0.6rem;
  color: #ffb454;
  content: '优';
  font-weight: 700;
  line-height: 1;
}

.year-best {
  position: relative;
  box-shadow: inset 0 0 0 1.5px #ffb454;
}

@media (max-width: 768px) {
  .content-card {
    padding: 1rem;
  }

  .card-header-row {
    flex-direction: column;
    gap: 0.6rem;
  }

  .compare-date-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .date-controls {
    justify-content: space-between;
  }

  .cyber-input {
    flex: 1;
  }

  .compare-chart {
    height: 280px;
  }
}
</style>

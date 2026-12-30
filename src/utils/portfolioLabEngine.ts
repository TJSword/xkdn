import {
  calculateCorrelation as calculateStrategyCorrelation,
  calculateDrawdownAnalysis as calculateStrategyDrawdownAnalysis,
  calculateMonthlyReturns as calculateStrategyMonthlyReturns,
  calculateStats as calculateStrategyStats,
  DEFAULT_TRADING_DAYS,
  getDailyReturns as getStrategyDailyReturns,
  type DrawdownDistributionItem,
  type DrawdownEvent,
  type MonthlyReturnRow,
  type StrategyStats
} from '@/utils/strategyMetrics'

export const MAX_PORTFOLIO_PRESETS = 20
export const MIN_COMPARE_SCHEMES = 2
export const MAX_COMPARE_SCHEMES = 4

export const ALL_WEATHER_ID = 'all_weather'
export const BONDS_ID = 'bonds'
export const JINGHONG_ID = 'jinghong'
export const RIGHTS_ID = 'rights_strategy'
export const MARKET_DATA_FUNCTION = 'getPortfolioMarketData'
export const WATCH_DATA_FUNCTION = 'getWatchStrategiesData'
export const FINANCING_DAYS = 365
export const TRANSACTION_FEE_RATE = 0.1

export const COMPARE_PALETTE = ['#6366f1', '#38bdf8', '#f59e0b', '#ec4899'] as const

export interface PortfolioStrategyDefinition {
  id: string
  name: string
  weight: number
  selected: boolean
  color: string
  conservativeFactor: number
  functionName: string
  description?: string
  isWatch?: boolean
}

export const PORTFOLIO_LAB_STRATEGIES: ReadonlyArray<PortfolioStrategyDefinition> = [
  {
    id: 'all_weather',
    name: '全天候策略',
    weight: 15,
    selected: true,
    color: '#5ca8d8',
    conservativeFactor: 0.85,
    functionName: 'getAllWeatherData'
  },
  {
    id: 'bonds',
    name: '可转债策略',
    weight: 50,
    selected: true,
    color: '#a6b6c6',
    conservativeFactor: 0.55,
    functionName: 'getBondStrategyData'
  },
  {
    id: 'high_dividend',
    name: '高股息策略',
    weight: 5,
    selected: true,
    color: '#5bb8ad',
    conservativeFactor: 0.8,
    functionName: 'getHighDividendStrategyData'
  },
  {
    id: RIGHTS_ID,
    name: '含权策略',
    weight: 5,
    selected: true,
    color: '#8f97d8',
    conservativeFactor: 0.5,
    functionName: 'getRightsStrategySeries'
  },
  {
    id: 'momentum',
    name: '动量策略',
    weight: 5,
    selected: true,
    color: '#d99262',
    conservativeFactor: 0.65,
    functionName: 'getMomentumStrategyData'
  },
  {
    id: 'micro_cap',
    name: '微盘股策略',
    weight: 20,
    selected: true,
    color: '#d9c06c',
    conservativeFactor: 0.55,
    functionName: 'getMicroCapStrategyData'
  },
  {
    id: 'jinghong',
    name: '惊鸿策略',
    weight: 0,
    selected: false,
    color: '#ff4081',
    conservativeFactor: 0.4,
    functionName: 'getJinghongStrategyData'
  },
  {
    id: 'xinghe',
    name: '小盘价值',
    description:
      '观察池策略：沪深主板与创业板中小盘价值多因子，10 只等权、每日 14:50 调仓、9% 盘中止盈。',
    weight: 0,
    selected: false,
    isWatch: true,
    color: '#c084fc',
    conservativeFactor: 0.45,
    functionName: WATCH_DATA_FUNCTION
  },
  {
    id: 'beixing',
    name: '北证小盘',
    description:
      '观察池策略：北交所多因子选股，10 只等权、每日 14:50 调仓、28% 盘中止盈（2023 年起）。',
    weight: 0,
    selected: false,
    isWatch: true,
    color: '#34d399',
    conservativeFactor: 0.2,
    functionName: WATCH_DATA_FUNCTION
  },
  {
    id: 'hongxing',
    name: '红利轮动',
    description:
      '观察池策略：沪深主板高股息质量多因子，10 只等权、每周首个交易日 14:50 调仓、9% 盘中止盈。',
    weight: 0,
    selected: false,
    isWatch: true,
    color: '#f87171',
    conservativeFactor: 0.6,
    functionName: WATCH_DATA_FUNCTION
  },
  {
    id: 'nasdaq100',
    name: '纳斯达克100',
    description: '按国内交易日估值，取当日国内收盘前已知的最近一次纳指收盘点位，未折算汇率。',
    weight: 0,
    selected: false,
    color: '#a78bfa',
    conservativeFactor: 0.85,
    functionName: MARKET_DATA_FUNCTION
  },
  {
    id: 'gold_spot',
    name: '现货黄金',
    description: '上海黄金交易所 Au99.99 现货收盘价，人民币元/克。',
    weight: 0,
    selected: false,
    color: '#dca43c',
    conservativeFactor: 0.85,
    functionName: MARKET_DATA_FUNCTION
  }
]

const STRATEGY_BY_ID = new Map(PORTFOLIO_LAB_STRATEGIES.map(item => [item.id, item]))

export type RebalanceMode = 'threshold' | 'time'
export type TimeRebalanceIntervalMonths = 3 | 6 | 12 | 24
export type DateRangeMode = 'auto_latest' | 'custom_start' | 'fixed'
export type McYears = 1 | 2 | 3 | 4 | 5

export interface PresetStrategyItem {
  id: string
  selected: boolean
  weight: number
  conservativeFactor: number
}

export interface PortfolioRebalanceConfig {
  mode: RebalanceMode
  threshold: number
  intervalMonths: TimeRebalanceIntervalMonths
}

export interface PortfolioLeverageConfig {
  enabled: boolean
  multiplier: number
  financingRate: number
}

export interface PortfolioDateRangeConfig {
  mode: DateRangeMode
  startDate: string
  endDate: string
}

export interface PortfolioLabConfig {
  items: PresetStrategyItem[]
  rebalance: PortfolioRebalanceConfig
  leverage: PortfolioLeverageConfig
  dateRange: PortfolioDateRangeConfig
  mcYears: McYears
}

export interface PortfolioPresetSummary {
  annualizedReturn: string
  conservativeAnnualizedReturn: string
  maxDrawdown: string
  calmar: string
  sharpe: string
}

export interface PortfolioLabPreset {
  id: string
  name: string
  note: string
  isDefault: boolean
  config: PortfolioLabConfig
  summary: PortfolioPresetSummary | null
  createdAtMs: number
  updatedAtMs: number
}

export interface PortfolioStrategyStats extends StrategyStats {
  conservativeAnnualizedReturn: string
}

export interface NamedPortfolioStrategyStats extends PortfolioStrategyStats {
  name: string
}

export interface PortfolioExperienceStats {
  highWatermarkRate: string
  dailyWinRate: string
  weeklyWinRate: string
  monthlyWinRate: string
  yearlyWinRate: string
  longestNoHighDays: number
  returnSkewness: string
  ulcerIndex: string
  gainPainRatio: string
}

export interface NamedPortfolioExperienceStats extends PortfolioExperienceStats {
  name: string
}

export interface PortfolioContributionItem {
  name: string
  weight: string
  returnContributionValue: number
  returnContribution: string
  riskContribution: string
  riskAmplificationValue: number
  riskAmplification: string
}

export interface PortfolioTailRiskStats {
  var95: string
  cvar95: string
  worstMonth: string
  worstMonthLabel: string
  worstRollingPeriod: string
  worstRollingPeriodLabel: string
}

export interface PortfolioRollingRiskData {
  dates: string[]
  volatility: number[]
  correlation: number[]
}

export interface PortfolioDrawdownEvent extends DrawdownEvent {
  mostDragStrategy: string
  mostDragContribution: string
}

export interface PortfolioLeverageSummary {
  enabled: boolean
  multiplier: number
  financingRate: number
  totalFinancingCost: string
}

export interface PortfolioTransactionCostSummary {
  rebalanceCount: number
  totalCost: string
}

export interface PortfolioRawSeriesData {
  dateList: string[]
  strategyData: number[]
  latestDate?: string
  [key: string]: any
}

export interface SinglePortfolioSimulationResult {
  calcDateList: string[]
  portfolioCurve: number[]
  drawdownCurve: number[]
  normalizedDataMap: Record<string, number[]>
  portfolioConservativeFactor: number
  portfolioStats: PortfolioStrategyStats
  portfolioExperienceStats: PortfolioExperienceStats
  individualStats: NamedPortfolioStrategyStats[]
  individualExperienceStats: NamedPortfolioExperienceStats[]
  correlationMatrix: number[][]
  strategyContributions: PortfolioContributionItem[]
  tailRiskStats: PortfolioTailRiskStats
  rollingRiskData: PortfolioRollingRiskData
  top10Drawdowns: PortfolioDrawdownEvent[]
  drawdownDistribution: DrawdownDistributionItem[]
  monthlyReturns: MonthlyReturnRow[]
  transactionCostSummary: PortfolioTransactionCostSummary
  leverageSummary: PortfolioLeverageSummary
}

export interface PortfolioCompareSchemeInput {
  id: string
  name: string
  color: string
  note?: string
  isDraft?: boolean
  config: PortfolioLabConfig
}

export interface PortfolioCompareSchemeResult {
  id: string
  name: string
  color: string
  note: string
  isDraft: boolean
  config: PortfolioLabConfig
  navCurve: number[]
  returnPctCurve: number[]
  drawdownPctCurve: number[]
  stats: PortfolioStrategyStats
  experienceStats: PortfolioExperienceStats
  tailRiskStats: PortfolioTailRiskStats
  transactionCostSummary: PortfolioTransactionCostSummary
  leverageSummary: PortfolioLeverageSummary
  monthlyReturns: MonthlyReturnRow[]
  annualReturnMap: Record<number, number>
}

export interface PortfolioComparisonSimulationResult {
  fullCommonDates: string[]
  alignedDates: string[]
  years: number[]
  schemes: PortfolioCompareSchemeResult[]
}

const VALID_INTERVAL_MONTHS: TimeRebalanceIntervalMonths[] = [3, 6, 12, 24]
const VALID_MC_YEARS: McYears[] = [1, 2, 3, 4, 5]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const isValidDateString = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

export const formatPlainPercent = (value: number): string => {
  const rounded = Math.round(value * 100) / 100
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2)}%`
}

export const formatLeverageMultiplier = (value: number): string => {
  const rounded = Math.round(value * 100) / 100
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2)}x`
}

export const getCleanConservativeFactor = (value: unknown): number => {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return 1
  return clamp(numericValue, 0, 1)
}

export const getCleanLeverageMultiplier = (value: unknown): number => {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return 1
  return clamp(numericValue, 1, 3)
}

export const getCleanFinancingRate = (value: unknown): number => {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return 0
  return clamp(numericValue, 0, 30)
}

export const getCleanRebalanceThreshold = (value: unknown): number => {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return 30
  return clamp(numericValue, 1, 100)
}

export const getCleanIntervalMonths = (value: unknown): TimeRebalanceIntervalMonths => {
  const numericValue = Number(value)
  return VALID_INTERVAL_MONTHS.includes(numericValue as TimeRebalanceIntervalMonths)
    ? (numericValue as TimeRebalanceIntervalMonths)
    : 12
}

export const getCleanMcYears = (value: unknown): McYears => {
  const numericValue = Math.round(Number(value))
  return VALID_MC_YEARS.includes(numericValue as McYears) ? (numericValue as McYears) : 1
}

export const createInitialStrategyRows = (): PortfolioStrategyDefinition[] =>
  PORTFOLIO_LAB_STRATEGIES.map(item => ({ ...item }))

export const createDefaultPortfolioConfig = (): PortfolioLabConfig => ({
  items: PORTFOLIO_LAB_STRATEGIES.map(item => ({
    id: item.id,
    selected: item.selected,
    weight: item.weight,
    conservativeFactor: item.conservativeFactor
  })),
  rebalance: {
    mode: 'threshold',
    threshold: 30,
    intervalMonths: 12
  },
  leverage: {
    enabled: false,
    multiplier: 2.1,
    financingRate: 0
  },
  dateRange: {
    mode: 'auto_latest',
    startDate: '',
    endDate: ''
  },
  mcYears: 1
})

export const normalizePortfolioConfig = (raw: any): PortfolioLabConfig => {
  const rawItems = Array.isArray(raw?.items) ? raw.items : []
  const rawItemMap = new Map<string, any>()
  rawItems.forEach((item: any) => {
    if (item && typeof item.id === 'string' && STRATEGY_BY_ID.has(item.id)) {
      rawItemMap.set(item.id, item)
    }
  })

  const items: PresetStrategyItem[] = PORTFOLIO_LAB_STRATEGIES.map(def => {
    const incoming = rawItemMap.get(def.id)
    if (!incoming) {
      return {
        id: def.id,
        selected: false,
        weight: 0,
        conservativeFactor: Number(getCleanConservativeFactor(def.conservativeFactor).toFixed(2))
      }
    }
    const rawWeight = Number(incoming.weight)
    const weight = Number.isFinite(rawWeight) ? clamp(rawWeight, 0, 100) : 0
    return {
      id: def.id,
      selected: Boolean(incoming.selected),
      weight: Math.round(weight * 100) / 100,
      conservativeFactor: Number(
        getCleanConservativeFactor(incoming.conservativeFactor ?? def.conservativeFactor).toFixed(2)
      )
    }
  })

  const rawRebalance = raw?.rebalance || {}
  const rebalanceMode: RebalanceMode = rawRebalance.mode === 'time' ? 'time' : 'threshold'
  const rebalance: PortfolioRebalanceConfig = {
    mode: rebalanceMode,
    threshold: Math.round(getCleanRebalanceThreshold(rawRebalance.threshold) * 100) / 100,
    intervalMonths: getCleanIntervalMonths(rawRebalance.intervalMonths)
  }

  const rawLeverage = raw?.leverage || {}
  const leverage: PortfolioLeverageConfig = {
    enabled: Boolean(rawLeverage.enabled),
    multiplier: Math.round(getCleanLeverageMultiplier(rawLeverage.multiplier) * 100) / 100,
    financingRate: Math.round(getCleanFinancingRate(rawLeverage.financingRate) * 100) / 100
  }

  const rawDateRange = raw?.dateRange || {}
  const mode: DateRangeMode =
    rawDateRange.mode === 'custom_start' || rawDateRange.mode === 'fixed'
      ? rawDateRange.mode
      : 'auto_latest'
  const dateRange: PortfolioDateRangeConfig = {
    mode,
    startDate: mode === 'auto_latest' ? '' : isValidDateString(rawDateRange.startDate) ? rawDateRange.startDate : '',
    endDate: mode === 'fixed' && isValidDateString(rawDateRange.endDate) ? rawDateRange.endDate : ''
  }

  return {
    items,
    rebalance,
    leverage,
    dateRange,
    mcYears: getCleanMcYears(raw?.mcYears)
  }
}

export const inferDateRangeMode = (
  startDate: string,
  endDate: string,
  minDate: string,
  maxDate: string
): PortfolioDateRangeConfig => {
  if (!minDate || !maxDate || !startDate || !endDate) {
    return { mode: 'auto_latest', startDate: '', endDate: '' }
  }
  if (startDate === minDate && endDate === maxDate) {
    return { mode: 'auto_latest', startDate: '', endDate: '' }
  }
  if (startDate > minDate && endDate === maxDate) {
    return { mode: 'custom_start', startDate, endDate: '' }
  }
  return { mode: 'fixed', startDate, endDate }
}

export const resolvePresetDateRange = (
  dateRange: PortfolioDateRangeConfig,
  minDate: string,
  maxDate: string
): { startDate: string; endDate: string } => {
  if (!minDate || !maxDate) return { startDate: '', endDate: '' }
  const clampDate = (value: string) => {
    if (!isValidDateString(value)) return ''
    if (value < minDate) return minDate
    if (value > maxDate) return maxDate
    return value
  }

  if (dateRange.mode === 'auto_latest') {
    return { startDate: minDate, endDate: maxDate }
  }

  if (dateRange.mode === 'custom_start') {
    const start = clampDate(dateRange.startDate) || minDate
    return { startDate: start, endDate: maxDate }
  }

  const start = clampDate(dateRange.startDate) || minDate
  const end = clampDate(dateRange.endDate) || maxDate
  if (start > end) {
    return { startDate: minDate, endDate: maxDate }
  }
  return { startDate: start, endDate: end }
}

export const serializePortfolioConfigForDiff = (
  config: PortfolioLabConfig,
  minDate: string,
  maxDate: string
): string => {
  const normalized = normalizePortfolioConfig(config)
  const effectiveRange = resolvePresetDateRange(normalized.dateRange, minDate, maxDate)
  const allWeatherSelected = normalized.items.some(item => item.id === ALL_WEATHER_ID && item.selected)
  const effectiveLeverageEnabled =
    normalized.leverage.enabled &&
    allWeatherSelected &&
    normalized.leverage.multiplier > 1

  const payload = {
    items: normalized.items.map(item =>
      item.selected
        ? {
            id: item.id,
            selected: true,
            weight: Number(item.weight.toFixed(2)),
            conservativeFactor: Number(item.conservativeFactor.toFixed(2))
          }
        : {
            id: item.id,
            selected: false
          }
    ),
    rebalance:
      normalized.rebalance.mode === 'time'
        ? { mode: 'time', intervalMonths: normalized.rebalance.intervalMonths }
        : { mode: 'threshold', threshold: Number(normalized.rebalance.threshold.toFixed(2)) },
    leverage: effectiveLeverageEnabled
      ? {
          enabled: true,
          multiplier: Number(normalized.leverage.multiplier.toFixed(2)),
          financingRate: Number(normalized.leverage.financingRate.toFixed(2))
        }
      : { enabled: false },
    dateRange: effectiveRange,
    mcYears: normalized.mcYears
  }

  return JSON.stringify(payload)
}

export const arePortfolioConfigsEqual = (
  left: PortfolioLabConfig,
  right: PortfolioLabConfig,
  minDate: string,
  maxDate: string
): boolean => {
  return (
    serializePortfolioConfigForDiff(left, minDate, maxDate) ===
    serializePortfolioConfigForDiff(right, minDate, maxDate)
  )
}

export const getTimeRebalanceLabel = (intervalMonths: TimeRebalanceIntervalMonths): string => {
  if (intervalMonths === 3) return '每三个月'
  if (intervalMonths === 6) return '每半年'
  if (intervalMonths === 24) return '每两年一次'
  return '每年一次'
}

export const formatRebalanceRuleText = (rebalance: PortfolioRebalanceConfig): string => {
  if (rebalance.mode === 'time') {
    return getTimeRebalanceLabel(getCleanIntervalMonths(rebalance.intervalMonths))
  }
  return `相对偏离 ${formatPlainPercent(getCleanRebalanceThreshold(rebalance.threshold))}`
}

const getShortStrategyName = (name: string) => name.replace(/策略$/, '')

export const getSelectedStrategyIdsFromConfig = (config: PortfolioLabConfig): string[] => {
  return normalizePortfolioConfig(config)
    .items.filter(item => item.selected && item.weight > 0)
    .map(item => item.id)
}

export const summarizePortfolioFormula = (
  config: PortfolioLabConfig,
  maxItems = 3
): string => {
  const normalized = normalizePortfolioConfig(config)
  const activeItems = normalized.items
    .filter(item => item.selected && item.weight > 0)
    .sort((a, b) => b.weight - a.weight)

  if (activeItems.length === 0) return '未配置有效权重'

  const allWeatherLeverageOn =
    normalized.leverage.enabled && normalized.leverage.multiplier > 1

  const formatItem = (item: PresetStrategyItem) => {
    const def = STRATEGY_BY_ID.get(item.id)
    const baseName = getShortStrategyName(def?.name || item.id)
    const suffix =
      item.id === ALL_WEATHER_ID && allWeatherLeverageOn
        ? `(${formatLeverageMultiplier(normalized.leverage.multiplier)})`
        : ''
    return `${baseName}${suffix} ${Number.isInteger(item.weight) ? item.weight : item.weight.toFixed(1)}%`
  }

  const head = activeItems.slice(0, maxItems).map(formatItem).join(' · ')
  if (activeItems.length > maxItems) {
    return `${head} 等${activeItems.length}项`
  }
  return head
}

export const buildPortfolioConfigFromState = (
  strategyRows: Array<{ id: string; selected: boolean; weight: number; conservativeFactor: number }>,
  rebalance: PortfolioRebalanceConfig,
  leverage: PortfolioLeverageConfig,
  dateRange: PortfolioDateRangeConfig,
  mcYears: number
): PortfolioLabConfig => {
  return normalizePortfolioConfig({
    items: strategyRows.map(row => ({
      id: row.id,
      selected: row.selected,
      weight: row.weight,
      conservativeFactor: row.conservativeFactor
    })),
    rebalance,
    leverage,
    dateRange,
    mcYears
  })
}

const calculateRawAnnualizedReturn = (prices: number[], dates: string[]): number => {
  if (prices.length < 2 || prices.length !== dates.length || prices[0] <= 0) return NaN
  const endValue = prices[prices.length - 1]
  if (!Number.isFinite(endValue) || endValue <= 0) return NaN
  const years =
    (Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / (86400000 * 365.25)
  if (!(years > 0)) return NaN
  const cagr = Math.pow(endValue / prices[0], 1 / years) - 1
  if (!Number.isFinite(cagr)) {
    return endValue > prices[0] ? Number.POSITIVE_INFINITY : NaN
  }
  return cagr
}

export const getPortfolioConservativeFactor = (
  selectedStrats: Array<{
    weight: number
    conservativeFactor: number
    annualizedReturn?: number | string
  }>
): number => {
  const totalSelectedWeight = selectedStrats.reduce(
    (sum, strat) => sum + Math.max(0, Number(strat.weight || 0)),
    0
  )
  if (totalSelectedWeight <= 0) return 1

  const capitalWeightedFactor = selectedStrats.reduce((sum, strat) => {
    const weight = Math.max(0, Number(strat.weight || 0))
    return (
      sum +
      (weight / totalSelectedWeight) * getCleanConservativeFactor(strat.conservativeFactor)
    )
  }, 0)

  let hasOverflowPositiveReturn = false
  let positiveReturnWeightSum = 0
  let weightedConservativeReturnSum = 0

  selectedStrats.forEach(strat => {
    const weight = Math.max(0, Number(strat.weight || 0))
    if (weight <= 0) return
    const cagr = Number(strat.annualizedReturn)
    if (cagr === Number.POSITIVE_INFINITY) {
      hasOverflowPositiveReturn = true
      return
    }
    if (Number.isFinite(cagr) && cagr > 0) {
      const returnWeight = weight * cagr
      positiveReturnWeightSum += returnWeight
      weightedConservativeReturnSum +=
        returnWeight * getCleanConservativeFactor(strat.conservativeFactor)
    }
  })

  if (
    hasOverflowPositiveReturn ||
    positiveReturnWeightSum <= 0 ||
    !Number.isFinite(positiveReturnWeightSum) ||
    !Number.isFinite(weightedConservativeReturnSum)
  ) {
    return capitalWeightedFactor
  }

  return clamp(weightedConservativeReturnSum / positiveReturnWeightSum, 0, 1)
}

export const applyConservativeAnnualizedReturn = (
  annualizedReturn: string | number,
  factor: number
): string => {
  const value = Number(annualizedReturn)
  if (!Number.isFinite(value)) return '0.00'
  const adjustedValue = value > 0 ? value * getCleanConservativeFactor(factor) : value
  return adjustedValue.toFixed(2)
}

export const getCommonDateListForIds = (
  strategyIds: string[],
  rawDataMap: Record<string, PortfolioRawSeriesData | undefined>
): string[] => {
  const uniqueIds = [...new Set(strategyIds)].filter(Boolean)
  if (uniqueIds.length === 0) return []

  const firstSeries = rawDataMap[uniqueIds[0]]?.dateList
  if (!Array.isArray(firstSeries) || firstSeries.length === 0) return []

  let commonDates = [...firstSeries]
  for (let i = 1; i < uniqueIds.length; i++) {
    const nextList = rawDataMap[uniqueIds[i]]?.dateList
    if (!Array.isArray(nextList) || nextList.length === 0) return []
    const nextSet = new Set(nextList)
    commonDates = commonDates.filter(d => nextSet.has(d))
  }

  return commonDates.sort()
}

const getCalendarDayGap = (start: string, end: string) => {
  const startTime = new Date(start).getTime()
  const endTime = new Date(end).getTime()
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) return 1
  return Math.max(1, Math.round((endTime - startTime) / (1000 * 60 * 60 * 24)))
}

const parseDateAsUtc = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

const getIsoWeekKey = (date: string) => {
  const current = parseDateAsUtc(date)
  current.setUTCDate(current.getUTCDate() + 4 - (current.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(current.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((current.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${current.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
}

const formatRate = (value: number) => (Number.isFinite(value) ? (value * 100).toFixed(2) : '0.00')

const calculateWinRate = (returns: number[]) => {
  const validReturns = returns.filter(ret => Number.isFinite(ret))
  if (validReturns.length === 0) return '0.00'
  return formatRate(validReturns.filter(ret => ret > 0).length / validReturns.length)
}

const calculateReturnSkewness = (returns: number[]) => {
  const validReturns = returns.filter(ret => Number.isFinite(ret))
  if (validReturns.length < 2) return '0.000'

  const mean = validReturns.reduce((sum, ret) => sum + ret, 0) / validReturns.length
  const variance =
    validReturns.reduce((sum, ret) => sum + Math.pow(ret - mean, 2), 0) / validReturns.length
  const stdDev = Math.sqrt(variance)
  if (stdDev === 0) return '0.000'

  const skewness =
    validReturns.reduce((sum, ret) => sum + Math.pow((ret - mean) / stdDev, 3), 0) /
    validReturns.length
  return skewness.toFixed(3)
}

const calculateUlcerIndex = (prices: number[]) => {
  if (prices.length < 2 || prices[0] <= 0) return '0.00'

  let peak = prices[0]
  const squaredDrawdowns: number[] = []

  prices.forEach(price => {
    if (!Number.isFinite(price) || price <= 0) return
    if (price > peak) peak = price
    const drawdownPercent = ((price - peak) / peak) * 100
    squaredDrawdowns.push(Math.pow(drawdownPercent, 2))
  })

  if (squaredDrawdowns.length === 0) return '0.00'
  const meanSquaredDrawdown =
    squaredDrawdowns.reduce((sum, value) => sum + value, 0) / squaredDrawdowns.length
  return Math.sqrt(meanSquaredDrawdown).toFixed(2)
}

const calculateGainPainRatio = (prices: number[], ulcerIndex: string) => {
  const validPrices = prices.filter(price => Number.isFinite(price) && price > 0)
  if (validPrices.length < 2) return '0.000'

  const totalReturnPercent = (validPrices[validPrices.length - 1] / validPrices[0] - 1) * 100
  const ulcerValue = parseFloat(ulcerIndex)

  if (!Number.isFinite(ulcerValue) || ulcerValue <= 0) {
    return totalReturnPercent > 0 ? '∞' : '0.000'
  }

  return (totalReturnPercent / ulcerValue).toFixed(3)
}

const calculatePeriodReturns = (
  prices: number[],
  dates: string[],
  getPeriodKey: (date: string) => string
) => {
  const returns: number[] = []
  const length = Math.min(prices.length, dates.length)
  if (length < 2) return returns

  let currentKey = getPeriodKey(dates[1])
  let periodReturn = 1

  for (let i = 1; i < length; i++) {
    const key = getPeriodKey(dates[i])
    if (key !== currentKey) {
      returns.push(periodReturn - 1)
      periodReturn = 1
      currentKey = key
    }

    const prevPrice = prices[i - 1]
    const currentPrice = prices[i]
    const dailyReturn =
      Number.isFinite(prevPrice) && prevPrice > 0 && Number.isFinite(currentPrice)
        ? currentPrice / prevPrice
        : 1
    periodReturn *= dailyReturn
  }

  returns.push(periodReturn - 1)
  return returns
}

export const calculateExperienceStats = (
  prices: number[],
  dates: string[]
): PortfolioExperienceStats => {
  const length = Math.min(prices.length, dates.length)
  if (length < 2 || prices[0] <= 0) {
    return {
      highWatermarkRate: '0.00',
      dailyWinRate: '0.00',
      weeklyWinRate: '0.00',
      monthlyWinRate: '0.00',
      yearlyWinRate: '0.00',
      longestNoHighDays: 0,
      returnSkewness: '0.000',
      ulcerIndex: '0.00',
      gainPainRatio: '0.000'
    }
  }

  const epsilon = 0.0000001
  let peak = prices[0]
  let highWatermarkDays = 1
  let noHighStartDate = ''
  let longestNoHighDays = 0

  for (let i = 1; i < length; i++) {
    const currentPrice = prices[i]
    if (!Number.isFinite(currentPrice)) continue

    if (currentPrice >= peak * (1 - epsilon)) {
      if (noHighStartDate) {
        const noHighDays = getCalendarDayGap(noHighStartDate, dates[i])
        if (noHighDays > longestNoHighDays) {
          longestNoHighDays = noHighDays
        }
        noHighStartDate = ''
      }
      highWatermarkDays += 1
      peak = Math.max(peak, currentPrice)
    } else if (!noHighStartDate) {
      noHighStartDate = dates[i]
    }
  }

  if (noHighStartDate) {
    const noHighDays = getCalendarDayGap(noHighStartDate, dates[length - 1])
    if (noHighDays > longestNoHighDays) {
      longestNoHighDays = noHighDays
    }
  }

  const dailyReturns = getStrategyDailyReturns(prices)
  const weeklyReturns = calculatePeriodReturns(prices, dates, getIsoWeekKey)
  const monthlyPeriodReturns = calculatePeriodReturns(prices, dates, date => date.slice(0, 7))
  const yearlyReturns = calculatePeriodReturns(prices, dates, date => date.slice(0, 4))
  const ulcerIndex = calculateUlcerIndex(prices)

  return {
    highWatermarkRate: formatRate(highWatermarkDays / length),
    dailyWinRate: calculateWinRate(dailyReturns),
    weeklyWinRate: calculateWinRate(weeklyReturns),
    monthlyWinRate: calculateWinRate(monthlyPeriodReturns),
    yearlyWinRate: calculateWinRate(yearlyReturns),
    longestNoHighDays,
    returnSkewness: calculateReturnSkewness(dailyReturns),
    ulcerIndex,
    gainPainRatio: calculateGainPainRatio(prices, ulcerIndex)
  }
}

export const buildDrawdownPctCurve = (prices: number[]): number[] => {
  if (prices.length === 0) return []
  let peak = prices[0] > 0 ? prices[0] : 1
  return prices.map(price => {
    if (Number.isFinite(price) && price > peak) peak = price
    if (peak <= 0 || !Number.isFinite(price)) return 0
    return ((price - peak) / peak) * 100
  })
}

const getPercentileValue = (values: number[], percentile: number) => {
  if (values.length === 0) return 1
  const sortedValues = [...values].sort((a, b) => a - b)
  const index = (sortedValues.length - 1) * percentile
  const lowerIndex = Math.floor(index)
  const upperIndex = Math.ceil(index)

  if (lowerIndex === upperIndex) return sortedValues[lowerIndex]

  const weight = index - lowerIndex
  return sortedValues[lowerIndex] * (1 - weight) + sortedValues[upperIndex] * weight
}

export const calculateTailRiskStats = (
  prices: number[],
  dates: string[]
): PortfolioTailRiskStats => {
  const dailyReturns = getStrategyDailyReturns(prices)
  const dailyTailCutoff = getPercentileValue(dailyReturns, 0.05)
  const tailReturns = dailyReturns.filter(value => value <= dailyTailCutoff)
  const cvar =
    tailReturns.length > 0
      ? tailReturns.reduce((sum, value) => sum + value, 0) / tailReturns.length
      : 0
  const monthlyValues: Array<{ label: string; value: number }> = []
  let monthStart = 0
  for (let index = 1; index < dates.length; index++) {
    if (dates[index].slice(0, 7) !== dates[monthStart].slice(0, 7)) {
      monthlyValues.push({
        label: dates[monthStart].slice(0, 7),
        value: prices[index - 1] / prices[monthStart] - 1
      })
      monthStart = index
    }
  }
  if (prices.length > 1) {
    monthlyValues.push({
      label: dates[monthStart]?.slice(0, 7) || '--',
      value: prices[prices.length - 1] / prices[monthStart] - 1
    })
  }
  const worstMonth = monthlyValues.reduce(
    (worst, value) => (value.value < worst.value ? value : worst),
    { label: '--', value: 0 }
  )
  let worstRollingPeriod = { label: '--', value: 0 }
  const rollingDays = 20
  for (let index = rollingDays; index < prices.length; index++) {
    const value = prices[index] / prices[index - rollingDays] - 1
    if (value < worstRollingPeriod.value) {
      worstRollingPeriod = {
        label: `${dates[index - rollingDays]} 至 ${dates[index]}`,
        value
      }
    }
  }

  return {
    var95: (Math.max(0, -dailyTailCutoff) * 100).toFixed(2),
    cvar95: (Math.max(0, -cvar) * 100).toFixed(2),
    worstMonth: (worstMonth.value * 100).toFixed(2),
    worstMonthLabel: worstMonth.label,
    worstRollingPeriod: (worstRollingPeriod.value * 100).toFixed(2),
    worstRollingPeriodLabel: worstRollingPeriod.label
  }
}

const applyLeverageToSeries = (
  baseCurve: number[],
  dates: string[],
  leverageConfig: PortfolioLeverageConfig
): { curve: number[]; summary: PortfolioLeverageSummary } => {
  const multiplier = getCleanLeverageMultiplier(leverageConfig.multiplier)
  const financingRate = getCleanFinancingRate(leverageConfig.financingRate)
  if (!leverageConfig.enabled || multiplier <= 1 || baseCurve.length < 2) {
    return {
      curve: baseCurve,
      summary: {
        enabled: false,
        multiplier: 1,
        financingRate: 0,
        totalFinancingCost: '0.00'
      }
    }
  }

  const annualFinancingRate = financingRate / 100
  const borrowedMultiplier = multiplier - 1
  const leveragedCurve = [1]
  let totalFinancingCost = 0

  for (let i = 1; i < baseCurve.length; i++) {
    const prevBaseValue = baseCurve[i - 1]
    const currentBaseValue = baseCurve[i]
    const baseReturn =
      Number.isFinite(prevBaseValue) && prevBaseValue > 0 && Number.isFinite(currentBaseValue)
        ? currentBaseValue / prevBaseValue - 1
        : 0
    const financingDays = getCalendarDayGap(dates[i - 1], dates[i])
    const periodFinancingRate = annualFinancingRate * (financingDays / FINANCING_DAYS)
    const previousLeveragedValue = leveragedCurve[i - 1]
    const financingCost = previousLeveragedValue * borrowedMultiplier * periodFinancingRate
    const leveragedReturn = multiplier * baseReturn - borrowedMultiplier * periodFinancingRate
    const nextValue = previousLeveragedValue * (1 + leveragedReturn)

    totalFinancingCost += financingCost
    leveragedCurve.push(Number.isFinite(nextValue) && nextValue > 0 ? nextValue : 0.000001)
  }

  return {
    curve: leveragedCurve,
    summary: {
      enabled: true,
      multiplier,
      financingRate,
      totalFinancingCost: (totalFinancingCost * 100).toFixed(2)
    }
  }
}

const computeDisplayName = (
  strat: { id: string; name: string },
  leverageSummary: PortfolioLeverageSummary
) => {
  if (strat.id === ALL_WEATHER_ID && leverageSummary.enabled) {
    return `${strat.name} (${formatLeverageMultiplier(leverageSummary.multiplier)})`
  }
  return strat.name
}

const calculateStrategyContributions = (
  selectedStrats: Array<{ id: string; name: string; weight: number }>,
  returnsMap: Record<string, number[]>,
  dailyPnlContributions: Record<string, number[]>,
  leverageSummary: PortfolioLeverageSummary
): PortfolioContributionItem[] => {
  const weights = selectedStrats.map(strat => Number(strat.weight || 0) / 100)
  const returns = selectedStrats.map(strat => returnsMap[strat.id] || [])
  const count = returns[0]?.length || 0
  const means = returns.map(series =>
    count > 0 ? series.reduce((sum, value) => sum + value, 0) / count : 0
  )
  const covariance = returns.map((series, rowIndex) =>
    returns.map((otherSeries, colIndex) => {
      if (count === 0) return 0
      return (
        series.reduce(
          (sum, value, index) =>
            sum + (value - means[rowIndex]) * (otherSeries[index] - means[colIndex]),
          0
        ) / count
      )
    })
  )
  const portfolioVariance = covariance.reduce(
    (sum, row, rowIndex) =>
      sum +
      row.reduce(
        (rowSum, value, colIndex) => rowSum + weights[rowIndex] * weights[colIndex] * value,
        0
      ),
    0
  )
  const portfolioDailyVolatility = Math.sqrt(Math.max(0, portfolioVariance))

  return selectedStrats.map((strat, index) => {
    const covarianceWithPortfolio = covariance[index].reduce(
      (sum, value, colIndex) => sum + value * weights[colIndex],
      0
    )
    const riskContribution =
      portfolioDailyVolatility > 0
        ? (weights[index] * covarianceWithPortfolio) / portfolioDailyVolatility
        : 0
    const riskShare =
      portfolioDailyVolatility > 0 ? (riskContribution / portfolioDailyVolatility) * 100 : 0
    const returnContributionValue =
      (dailyPnlContributions[strat.id] || []).reduce((sum, value) => sum + value, 0) * 100
    const weightPercent = weights[index] * 100
    const riskAmplification = weightPercent > 0 ? riskShare / weightPercent : 0

    return {
      name: computeDisplayName(strat, leverageSummary),
      weight: weightPercent.toFixed(1),
      returnContributionValue,
      returnContribution: returnContributionValue.toFixed(2),
      riskContribution: riskShare.toFixed(1),
      riskAmplificationValue: riskAmplification,
      riskAmplification: riskAmplification.toFixed(2)
    }
  })
}

const calculateRollingRiskData = (
  dates: string[],
  portfolioReturns: number[],
  strategyReturns: number[][]
): PortfolioRollingRiskData => {
  const windowSize = 60
  const rollingData: PortfolioRollingRiskData = {
    dates: [],
    volatility: [],
    correlation: []
  }
  for (let index = windowSize - 1; index < portfolioReturns.length; index++) {
    const portfolioWindow = portfolioReturns.slice(index - windowSize + 1, index + 1)
    const mean = portfolioWindow.reduce((sum, value) => sum + value, 0) / windowSize
    const variance =
      portfolioWindow.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / (windowSize - 1)
    const correlations: number[] = []
    for (let left = 0; left < strategyReturns.length; left++) {
      for (let right = left + 1; right < strategyReturns.length; right++) {
        correlations.push(
          calculateStrategyCorrelation(
            strategyReturns[left].slice(index - windowSize + 1, index + 1),
            strategyReturns[right].slice(index - windowSize + 1, index + 1)
          )
        )
      }
    }
    rollingData.dates.push(dates[index + 1])
    rollingData.volatility.push(Math.sqrt(variance) * Math.sqrt(DEFAULT_TRADING_DAYS) * 100)
    rollingData.correlation.push(
      correlations.length > 0
        ? correlations.reduce((sum, value) => sum + value, 0) / correlations.length
        : 0
    )
  }
  return rollingData
}

const getMostDragStrategy = (
  drawdown: DrawdownEvent,
  dates: string[],
  selectedStrats: Array<{ id: string; name: string }>,
  dailyPnlContributions: Record<string, number[]>,
  portfolioCurve: number[],
  leverageSummary: PortfolioLeverageSummary
) => {
  const startIndex = dates.indexOf(drawdown.startDate)
  const troughIndex = dates.indexOf(drawdown.troughDate)
  if (startIndex < 0 || troughIndex <= startIndex) return { name: '--', value: '--' }

  const mostDrag = selectedStrats.reduce<{ id: string; name: string; pnl: number }>(
    (result, strat) => {
      const pnl = (dailyPnlContributions[strat.id] || [])
        .slice(startIndex + 1, troughIndex + 1)
        .reduce((sum, value) => sum + value, 0)
      return pnl < result.pnl
        ? { id: strat.id, name: computeDisplayName(strat, leverageSummary), pnl }
        : result
    },
    { id: '', name: '--', pnl: 0 }
  )
  const peakPortfolioValue = portfolioCurve[startIndex]
  if (!Number.isFinite(peakPortfolioValue) || peakPortfolioValue <= 0) {
    return { name: mostDrag.name, value: '--' }
  }
  return {
    name: mostDrag.name,
    value: ((mostDrag.pnl / peakPortfolioValue) * 100).toFixed(2)
  }
}

export const simulateSinglePortfolio = (params: {
  strategies: Array<{ id: string; name: string; selected: boolean; weight: number; conservativeFactor: number }>
  rebalanceConfig: PortfolioRebalanceConfig
  leverageConfig: PortfolioLeverageConfig
  rawDataMap: Record<string, PortfolioRawSeriesData | undefined>
  startDate: string
  endDate: string
}): SinglePortfolioSimulationResult | null => {
  const selectedStrats = params.strategies.filter(s => s.selected)
  if (selectedStrats.length === 0) return null

  const calcDateList = getCommonDateListForIds(
    selectedStrats.map(s => s.id),
    params.rawDataMap
  ).filter(d => d >= params.startDate && d <= params.endDate)

  if (calcDateList.length < 2) return null

  // 1. 数据清洗与归一化
  const normalizedDataMap: Record<string, number[]> = {}
  selectedStrats.forEach(strat => {
    const rawObj = params.rawDataMap[strat.id]
    const datePriceMap: Record<string, number> = {}
    if (rawObj && Array.isArray(rawObj.dateList) && Array.isArray(rawObj.strategyData)) {
      for (let i = 0; i < rawObj.dateList.length; i++) {
        datePriceMap[rawObj.dateList[i]] = rawObj.strategyData[i]
      }
    }

    const alignedData: number[] = []
    calcDateList.forEach(date => {
      const val = datePriceMap[date]
      if (val === undefined || Number.isNaN(val)) {
        alignedData.push(alignedData.length > 0 ? alignedData[alignedData.length - 1] : 1)
      } else {
        alignedData.push(val)
      }
    })

    if (alignedData.length > 0) {
      const baseVal = alignedData[0]
      normalizedDataMap[strat.id] =
        Number.isFinite(baseVal) && baseVal > 0
          ? alignedData.map(v => v / baseVal)
          : alignedData.map(() => 1)
    } else {
      normalizedDataMap[strat.id] = []
    }
  })

  // 2. 全天候杠杆处理
  let leverageSummary: PortfolioLeverageSummary = {
    enabled: false,
    multiplier: 1,
    financingRate: 0,
    totalFinancingCost: '0.00'
  }
  if (selectedStrats.some(strat => strat.id === ALL_WEATHER_ID)) {
    const leveraged = applyLeverageToSeries(
      normalizedDataMap[ALL_WEATHER_ID],
      calcDateList,
      params.leverageConfig
    )
    normalizedDataMap[ALL_WEATHER_ID] = leveraged.curve
    leverageSummary = leveraged.summary
  }

  // 3. 合成组合净值曲线（含阈值/时间再平衡及单边交易费用）
  const portfolioCurve: number[] = []
  const dailyPnlContributions: Record<string, number[]> = {}
  selectedStrats.forEach(strat => {
    dailyPnlContributions[strat.id] = [0]
  })
  const transactionFeeRateDecimal = TRANSACTION_FEE_RATE / 100
  let rebalanceCount = 0
  let totalTransactionCost = 0

  const rebalanceThreshold = getCleanRebalanceThreshold(params.rebalanceConfig.threshold) / 100
  const rebalanceStartYear = Number(calcDateList[0].slice(0, 4))
  const intervalMonths = getCleanIntervalMonths(params.rebalanceConfig.intervalMonths)

  const getTimeRebalancePeriodIndex = (date: string) => {
    const year = Number(date.slice(0, 4))
    const monthIndex = Number(date.slice(5, 7)) - 1
    if (intervalMonths === 24) return Math.floor((year - rebalanceStartYear) / 2)
    return year * (12 / intervalMonths) + Math.floor(monthIndex / intervalMonths)
  }

  let currentTotalEquity = 1.0
  const currentHoldings: Record<string, number> = {}
  selectedStrats.forEach(s => {
    currentHoldings[s.id] = currentTotalEquity * (s.weight / 100)
  })
  portfolioCurve.push(currentTotalEquity)

  for (let t = 1; t < calcDateList.length; t++) {
    let newTotalEquity = 0
    selectedStrats.forEach(s => {
      const prevPrice = normalizedDataMap[s.id][t - 1]
      const currPrice = normalizedDataMap[s.id][t]
      const dailyReturn =
        Number.isFinite(prevPrice) && prevPrice > 0 && Number.isFinite(currPrice)
          ? currPrice / prevPrice
          : 1
      const dailyPnl = currentHoldings[s.id] * (dailyReturn - 1)
      dailyPnlContributions[s.id].push(dailyPnl)
      currentHoldings[s.id] += dailyPnl
      newTotalEquity += currentHoldings[s.id]
    })

    currentTotalEquity = newTotalEquity

    let needsRebalance = false
    if (params.rebalanceConfig.mode === 'time') {
      const currentPeriodIndex = getTimeRebalancePeriodIndex(calcDateList[t])
      const previousPeriodIndex = getTimeRebalancePeriodIndex(calcDateList[t - 1])
      needsRebalance = currentPeriodIndex > previousPeriodIndex
    } else {
      for (const s of selectedStrats) {
        const targetW = s.weight / 100
        if (targetW <= 0) continue
        const currentW = currentHoldings[s.id] / currentTotalEquity
        const deviation = Math.abs(currentW - targetW) / targetW
        if (deviation > rebalanceThreshold) {
          needsRebalance = true
          break
        }
      }
    }

    if (needsRebalance) {
      const targetHoldings: Record<string, number> = {}
      const turnover = selectedStrats.reduce((sum, s) => {
        targetHoldings[s.id] = currentTotalEquity * (s.weight / 100)
        return sum + Math.abs(currentHoldings[s.id] - targetHoldings[s.id])
      }, 0)
      const transactionCost = turnover * transactionFeeRateDecimal

      selectedStrats.forEach(s => {
        const strategyCost =
          Math.abs(currentHoldings[s.id] - targetHoldings[s.id]) * transactionFeeRateDecimal
        dailyPnlContributions[s.id][dailyPnlContributions[s.id].length - 1] -= strategyCost
      })
      totalTransactionCost += transactionCost
      currentTotalEquity = Math.max(0.000001, currentTotalEquity - transactionCost)
      rebalanceCount += 1

      selectedStrats.forEach(s => {
        currentHoldings[s.id] = currentTotalEquity * (s.weight / 100)
      })
    }

    portfolioCurve.push(currentTotalEquity)
  }

  // 4. 统计指标
  const individualAnnualizedReturns = selectedStrats.map(strat =>
    calculateRawAnnualizedReturn(normalizedDataMap[strat.id], calcDateList)
  )
  const individualStats: NamedPortfolioStrategyStats[] = selectedStrats.map(strat => {
    const stats = calculateStrategyStats(normalizedDataMap[strat.id], calcDateList)
    return {
      name: computeDisplayName(strat, leverageSummary),
      conservativeAnnualizedReturn: applyConservativeAnnualizedReturn(
        stats.annualizedReturn,
        getCleanConservativeFactor(strat.conservativeFactor)
      ),
      ...stats
    }
  })

  const portfolioConservativeFactor = getPortfolioConservativeFactor(
    selectedStrats.map((strat, index) => ({
      weight: strat.weight,
      conservativeFactor: strat.conservativeFactor,
      annualizedReturn: individualAnnualizedReturns[index]
    }))
  )
  const rawPortfolioStats = calculateStrategyStats(portfolioCurve, calcDateList)
  const portfolioStats: PortfolioStrategyStats = {
    ...rawPortfolioStats,
    conservativeAnnualizedReturn: applyConservativeAnnualizedReturn(
      rawPortfolioStats.annualizedReturn,
      portfolioConservativeFactor
    )
  }
  const portfolioExperienceStats = calculateExperienceStats(portfolioCurve, calcDateList)
  const transactionCostSummary: PortfolioTransactionCostSummary = {
    rebalanceCount,
    totalCost: (totalTransactionCost * 100).toFixed(2)
  }

  const individualExperienceStats: NamedPortfolioExperienceStats[] = selectedStrats.map(strat => {
    const stats = calculateExperienceStats(normalizedDataMap[strat.id], calcDateList)
    return {
      name: computeDisplayName(strat, leverageSummary),
      ...stats
    }
  })

  // 5. 相关性与风险贡献
  const returnsMap: Record<string, number[]> = {}
  selectedStrats.forEach(strat => {
    returnsMap[strat.id] = getStrategyDailyReturns(normalizedDataMap[strat.id])
  })

  const correlationMatrix: number[][] = []
  for (let i = 0; i < selectedStrats.length; i++) {
    const row: number[] = []
    for (let j = 0; j < selectedStrats.length; j++) {
      if (i === j) {
        row.push(1.0)
      } else {
        row.push(
          calculateStrategyCorrelation(
            returnsMap[selectedStrats[i].id],
            returnsMap[selectedStrats[j].id]
          )
        )
      }
    }
    correlationMatrix.push(row)
  }

  const strategyContributions = calculateStrategyContributions(
    selectedStrats,
    returnsMap,
    dailyPnlContributions,
    leverageSummary
  )
  const tailRiskStats = calculateTailRiskStats(portfolioCurve, calcDateList)
  const rollingRiskData = calculateRollingRiskData(
    calcDateList,
    getStrategyDailyReturns(portfolioCurve),
    selectedStrats.map(strat => returnsMap[strat.id])
  )

  // 6. 回撤分析
  const { drawdowns, distribution } = calculateStrategyDrawdownAnalysis(portfolioCurve, calcDateList)
  const top10Drawdowns: PortfolioDrawdownEvent[] = drawdowns.map(drawdown => {
    const mostDrag = getMostDragStrategy(
      drawdown,
      calcDateList,
      selectedStrats,
      dailyPnlContributions,
      portfolioCurve,
      leverageSummary
    )
    return {
      ...drawdown,
      mostDragStrategy: mostDrag.name,
      mostDragContribution: mostDrag.value
    }
  })

  // 7. 月度/年度收益
  const monthlyReturns = calculateStrategyMonthlyReturns(portfolioCurve, calcDateList)

  return {
    calcDateList,
    portfolioCurve,
    drawdownCurve: buildDrawdownPctCurve(portfolioCurve),
    normalizedDataMap,
    portfolioConservativeFactor,
    portfolioStats,
    portfolioExperienceStats,
    individualStats,
    individualExperienceStats,
    correlationMatrix,
    strategyContributions,
    tailRiskStats,
    rollingRiskData,
    top10Drawdowns,
    drawdownDistribution: distribution,
    monthlyReturns,
    transactionCostSummary,
    leverageSummary
  }
}

export const simulatePortfolioComparison = (params: {
  schemes: PortfolioCompareSchemeInput[]
  rawDataMap: Record<string, PortfolioRawSeriesData | undefined>
  startDate?: string
  endDate?: string
}): PortfolioComparisonSimulationResult => {
  if (params.schemes.length === 0) {
    return { fullCommonDates: [], alignedDates: [], years: [], schemes: [] }
  }

  const unionStrategyIds = new Set<string>()
  params.schemes.forEach(scheme => {
    getSelectedStrategyIdsFromConfig(scheme.config).forEach(id => unionStrategyIds.add(id))
  })

  const fullCommonDates = getCommonDateListForIds([...unionStrategyIds], params.rawDataMap)
  if (fullCommonDates.length < 2) {
    return { fullCommonDates, alignedDates: [], years: [], schemes: [] }
  }

  const minDate = fullCommonDates[0]
  const maxDate = fullCommonDates[fullCommonDates.length - 1]
  const effectiveStart = params.startDate && params.startDate >= minDate ? params.startDate : minDate
  const effectiveEnd = params.endDate && params.endDate <= maxDate ? params.endDate : maxDate
  const alignedDates = fullCommonDates.filter(d => d >= effectiveStart && d <= effectiveEnd)

  if (alignedDates.length < 2) {
    return { fullCommonDates, alignedDates, years: [], schemes: [] }
  }

  const yearSet = new Set<number>()
  const schemeResults: PortfolioCompareSchemeResult[] = []

  params.schemes.forEach(scheme => {
    const normalized = normalizePortfolioConfig(scheme.config)
    const activeStrategies = normalized.items
      .filter(item => item.selected && item.weight > 0)
      .map(item => ({
        id: item.id,
        name: STRATEGY_BY_ID.get(item.id)?.name || item.id,
        selected: true,
        weight: item.weight,
        conservativeFactor: item.conservativeFactor
      }))

    const singleResult = simulateSinglePortfolio({
      strategies: activeStrategies,
      rebalanceConfig: normalized.rebalance,
      leverageConfig: normalized.leverage,
      rawDataMap: params.rawDataMap,
      startDate: alignedDates[0],
      endDate: alignedDates[alignedDates.length - 1]
    })

    if (!singleResult) return

    const annualReturnMap: Record<number, number> = {}
    singleResult.monthlyReturns.forEach(row => {
      yearSet.add(row.year)
      const val = Number(row.total)
      if (Number.isFinite(val)) {
        annualReturnMap[row.year] = val
      }
    })

    schemeResults.push({
      id: scheme.id,
      name: scheme.name,
      color: scheme.color,
      note: scheme.note || '',
      isDraft: Boolean(scheme.isDraft),
      config: normalized,
      navCurve: singleResult.portfolioCurve,
      returnPctCurve: singleResult.portfolioCurve.map(val => (val - 1) * 100),
      drawdownPctCurve: singleResult.drawdownCurve,
      stats: singleResult.portfolioStats,
      experienceStats: singleResult.portfolioExperienceStats,
      tailRiskStats: singleResult.tailRiskStats,
      transactionCostSummary: singleResult.transactionCostSummary,
      leverageSummary: singleResult.leverageSummary,
      monthlyReturns: singleResult.monthlyReturns,
      annualReturnMap
    })
  })

  return {
    fullCommonDates,
    alignedDates,
    years: [...yearSet].sort((a, b) => b - a),
    schemes: schemeResults
  }
}

export const buildPresetSummaryFromStats = (
  stats: PortfolioStrategyStats | null | undefined
): PortfolioPresetSummary | null => {
  if (!stats || !stats.annualizedReturn) return null
  return {
    annualizedReturn: String(stats.annualizedReturn),
    conservativeAnnualizedReturn: String(stats.conservativeAnnualizedReturn ?? stats.annualizedReturn),
    maxDrawdown: String(stats.maxDrawdown ?? '0.00'),
    calmar: String(stats.calmar ?? '0.000'),
    sharpe: String(stats.sharpe ?? '0.000')
  }
}

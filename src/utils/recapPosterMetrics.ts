export type RecapMode = 'year' | 'month' | 'day'
export type RecapPosterTab = RecapMode | 'overview'

export interface RecapCurvePoint {
  date: string
  nav: number
  benchmarkNav?: number | null
  dailyReturn?: number | null
}

export interface RecapStrategyRow {
  name: string
  color: string
  dayReturn?: number | null
  weekReturn?: number | null
  monthReturn: number | null
  yearReturn: number | null
  weight?: number | null
}

export interface RecapOverviewRow {
  type: 'account' | 'strategy'
  name: string
  color: string
  day: number | null
  week: number | null
  month: number | null
  year: number | null
  range?: number | null
}

export interface RecapOverviewTable {
  subtitle?: string
  showRange?: boolean
  rangeLabel?: string
  rows: RecapOverviewRow[]
}

export interface RecapAnnualTarget {
  yearLabel: string
  progressPct: number
  currentProfit?: number | null
  targetProfit?: number | null
}

export interface RecapPosterPayload {
  sourceTag: string
  accountName: string
  asOfDate: string
  activeMonth: string
  activeYear: string
  totalRecordDays: number
  firstRecordDate?: string
  dayReturn?: number | null
  weekReturn?: number | null
  monthReturn: number | null
  yearReturn: number | null
  annualizedReturn?: number | null
  currentDrawdown?: number | null
  maxDrawdown?: number | null
  daysSinceHigh?: number | null
  dayProfitAmount?: number | null
  monthProfitAmount?: number | null
  yearProfitAmount?: number | null
  annualTarget?: RecapAnnualTarget | null
  overviewTable?: RecapOverviewTable | null
  curvePoints: RecapCurvePoint[]
  monthlyBars: Array<{ label: string; value: number | null }>
  strategies: RecapStrategyRow[]
}

export interface RecapDailyEntry {
  date: string
  value: number
}

export interface RecapPersonaBadge {
  label: string
  tone: 'gold' | 'cyan' | 'emerald' | 'slate'
}

export interface RecapChartGeometry {
  width: number
  height: number
  hasData: boolean
  hasBenchmark: boolean
  accountPath: string
  accountAreaPath: string
  benchmarkPath: string
  zeroY: number
  minLabel: string
  maxLabel: string
  startDateLabel: string
  endDateLabel: string
  endPoint: { x: number; y: number; value: number } | null
}

export interface PeriodRecapStats {
  mode: RecapMode
  headlineReturn: number | null
  benchmarkReturn: number | null
  excessReturn: number | null
  hasBenchmark: boolean
  periodMaxDrawdown: number | null
  newHighCount: number
  winDays: number
  lossDays: number
  winRatePct: number | null
  longestWinStreak: number
  currentWinStreak: number
  currentLossStreak: number
  latestNav: number | null
  bestDay: RecapDailyEntry | null
  worstDay: RecapDailyEntry | null
  bestMonth: { label: string; value: number } | null
  mvpStrategyName: string | null
  dailySeries: RecapDailyEntry[]
  personaBadges: RecapPersonaBadge[]
  chart: RecapChartGeometry
}

const CHART_WIDTH = 488
const CHART_HEIGHT = 124
const CHART_PAD = { top: 14, right: 12, bottom: 20, left: 42 }

function formatAxisPct(value: number): string {
  const rounded = Math.abs(value) >= 10 ? value.toFixed(0) : value.toFixed(1)
  return `${value > 0 ? '+' : ''}${rounded}%`
}

function formatShortDate(date: string): string {
  return date.length >= 10 ? date.slice(5) : date
}

function buildChartGeometry(
  baseSeries: RecapCurvePoint[],
  periodStart: string
): RecapChartGeometry {
  const empty: RecapChartGeometry = {
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    hasData: false,
    hasBenchmark: false,
    accountPath: '',
    accountAreaPath: '',
    benchmarkPath: '',
    zeroY: CHART_HEIGHT / 2,
    minLabel: '0%',
    maxLabel: '0%',
    startDateLabel: '',
    endDateLabel: '',
    endPoint: null
  }

  if (baseSeries.length < 2) return empty

  const firstAccount = baseSeries[0]
  if (!(firstAccount.nav > 0)) return empty

  const accountReturns = baseSeries.map((pt) => ((pt.nav / firstAccount.nav) - 1) * 100)

  const benchmarkValidCount = baseSeries.filter(
    (pt) => pt.benchmarkNav != null && Number.isFinite(pt.benchmarkNav) && pt.benchmarkNav > 0
  ).length
  const firstBenchNav = firstAccount.benchmarkNav
  const hasBenchmark =
    benchmarkValidCount >= 2 &&
    firstBenchNav != null &&
    Number.isFinite(firstBenchNav) &&
    firstBenchNav > 0

  const benchmarkReturns: Array<number | null> = hasBenchmark
    ? baseSeries.map((pt) =>
        pt.benchmarkNav != null && Number.isFinite(pt.benchmarkNav) && pt.benchmarkNav > 0
          ? ((pt.benchmarkNav / (firstBenchNav as number)) - 1) * 100
          : null
      )
    : []

  const allValues = [
    ...accountReturns,
    ...(benchmarkReturns.filter((v): v is number => v !== null))
  ]
  let minVal = Math.min(0, ...allValues)
  let maxVal = Math.max(0, ...allValues)
  const rawSpan = maxVal - minVal
  const pad = Math.max(0.8, rawSpan * 0.12)
  minVal -= pad
  maxVal += pad
  const span = Math.max(1e-6, maxVal - minVal)

  const plotW = CHART_WIDTH - CHART_PAD.left - CHART_PAD.right
  const plotH = CHART_HEIGHT - CHART_PAD.top - CHART_PAD.bottom
  const toX = (index: number) =>
    CHART_PAD.left + (baseSeries.length === 1 ? plotW / 2 : (index / (baseSeries.length - 1)) * plotW)
  const toY = (val: number) => CHART_PAD.top + ((maxVal - val) / span) * plotH

  const accountCoords = accountReturns.map((val, idx) => ({
    x: Number(toX(idx).toFixed(2)),
    y: Number(toY(val).toFixed(2)),
    value: val
  }))

  const accountPath = accountCoords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ')

  const zeroY = Number(Math.min(CHART_HEIGHT - CHART_PAD.bottom, Math.max(CHART_PAD.top, toY(0))).toFixed(2))
  const firstPt = accountCoords[0]
  const lastPt = accountCoords[accountCoords.length - 1]
  const accountAreaPath = `${accountPath} L ${lastPt.x} ${zeroY} L ${firstPt.x} ${zeroY} Z`

  let benchmarkPath = ''
  if (hasBenchmark) {
    const segments: string[] = []
    benchmarkReturns.forEach((val, idx) => {
      if (val === null) return
      const cmd = segments.length === 0 ? 'M' : 'L'
      segments.push(`${cmd} ${Number(toX(idx).toFixed(2))} ${Number(toY(val).toFixed(2))}`)
    })
    if (segments.length >= 2) {
      benchmarkPath = segments.join(' ')
    }
  }

  const startLabelDate =
    baseSeries.find((pt) => pt.date >= periodStart)?.date || baseSeries[0].date

  return {
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    hasData: true,
    hasBenchmark: Boolean(benchmarkPath),
    accountPath,
    accountAreaPath,
    benchmarkPath,
    zeroY,
    minLabel: formatAxisPct(minVal),
    maxLabel: formatAxisPct(maxVal),
    startDateLabel: formatShortDate(startLabelDate),
    endDateLabel: formatShortDate(baseSeries[baseSeries.length - 1].date),
    endPoint: lastPt
  }
}

const DAILY_WINDOW = 10

function resolvePointDailyReturn(
  pt: RecapCurvePoint,
  prev: RecapCurvePoint | null
): number | null {
  if (pt.dailyReturn != null && Number.isFinite(pt.dailyReturn)) {
    return pt.dailyReturn
  }
  if (prev && prev.nav > 0) {
    return ((pt.nav / prev.nav) - 1) * 100
  }
  return null
}

export function computePeriodRecapStats(
  payload: RecapPosterPayload,
  mode: RecapMode
): PeriodRecapStats {
  const sortedPoints = [...(payload.curvePoints || [])]
    .filter((pt) => pt.date && Number.isFinite(pt.nav) && pt.nav > 0)
    .sort((a, b) => a.date.localeCompare(b.date))

  const periodEnd = payload.asOfDate || '9999-12-31'
  const eligiblePoints = sortedPoints.filter((pt) => pt.date <= periodEnd)
  const latestNav = eligiblePoints.length ? eligiblePoints[eligiblePoints.length - 1].nav : null

  let periodStart: string
  let periodPoints: RecapCurvePoint[]
  let anchorPoint: RecapCurvePoint | null

  if (mode === 'day') {
    periodPoints = eligiblePoints.slice(-DAILY_WINDOW)
    anchorPoint =
      eligiblePoints.length > periodPoints.length
        ? eligiblePoints[eligiblePoints.length - periodPoints.length - 1]
        : null
    periodStart = periodPoints[0]?.date || periodEnd
  } else {
    periodStart = mode === 'year' ? `${payload.activeYear}-01-01` : `${payload.activeMonth}-01`
    periodPoints = eligiblePoints.filter((pt) => pt.date >= periodStart)
    anchorPoint =
      [...eligiblePoints].reverse().find((pt) => pt.date < periodStart) ?? null
  }

  const baseSeries = anchorPoint ? [anchorPoint, ...periodPoints] : periodPoints

  let headlineReturn: number | null = null
  if (mode === 'day') {
    if (payload.dayReturn != null && Number.isFinite(payload.dayReturn)) {
      headlineReturn = payload.dayReturn
    } else if (eligiblePoints.length > 0) {
      const lastPt = eligiblePoints[eligiblePoints.length - 1]
      const prevPt = eligiblePoints.length >= 2 ? eligiblePoints[eligiblePoints.length - 2] : null
      headlineReturn = resolvePointDailyReturn(lastPt, prevPt)
    }
  } else {
    headlineReturn = mode === 'year' ? payload.yearReturn : payload.monthReturn
    if (headlineReturn == null && baseSeries.length >= 2) {
      const firstNav = baseSeries[0].nav
      const lastNav = baseSeries[baseSeries.length - 1].nav
      if (firstNav > 0) {
        headlineReturn = ((lastNav / firstNav) - 1) * 100
      }
    }
  }

  let benchmarkReturn: number | null = null
  if (mode === 'day') {
    if (eligiblePoints.length >= 2) {
      const prevPt = eligiblePoints[eligiblePoints.length - 2]
      const lastPt = eligiblePoints[eligiblePoints.length - 1]
      if (
        prevPt.benchmarkNav != null &&
        Number.isFinite(prevPt.benchmarkNav) &&
        prevPt.benchmarkNav > 0 &&
        lastPt.benchmarkNav != null &&
        Number.isFinite(lastPt.benchmarkNav) &&
        lastPt.benchmarkNav > 0
      ) {
        benchmarkReturn = ((lastPt.benchmarkNav / prevPt.benchmarkNav) - 1) * 100
      }
    }
  } else {
    const benchValid = baseSeries.filter(
      (pt) => pt.benchmarkNav != null && Number.isFinite(pt.benchmarkNav) && pt.benchmarkNav > 0
    )
    if (benchValid.length >= 2 && baseSeries[0]?.benchmarkNav && baseSeries[0].benchmarkNav > 0) {
      const firstBench = benchValid[0].benchmarkNav as number
      const lastBench = benchValid[benchValid.length - 1].benchmarkNav as number
      benchmarkReturn = ((lastBench / firstBench) - 1) * 100
    }
  }
  const hasBenchmark = benchmarkReturn !== null && Number.isFinite(benchmarkReturn)
  const excessReturn =
    hasBenchmark && headlineReturn != null && Number.isFinite(headlineReturn)
      ? headlineReturn - (benchmarkReturn as number)
      : null

  const dailySeries: RecapDailyEntry[] = []
  periodPoints.forEach((pt, index) => {
    const prev = index === 0 ? anchorPoint : periodPoints[index - 1]
    const pct = resolvePointDailyReturn(pt, prev)
    if (pct !== null && Number.isFinite(pct)) {
      dailySeries.push({ date: pt.date, value: pct })
    }
  })

  let winDays = 0
  let lossDays = 0
  let currentStreak = 0
  let longestWinStreak = 0
  let bestDay: RecapDailyEntry | null = null
  let worstDay: RecapDailyEntry | null = null

  dailySeries.forEach((entry) => {
    if (entry.value > 0.0001) {
      winDays += 1
      currentStreak += 1
      if (currentStreak > longestWinStreak) longestWinStreak = currentStreak
    } else if (entry.value < -0.0001) {
      lossDays += 1
      currentStreak = 0
    }

    if (!bestDay || entry.value > bestDay.value) {
      bestDay = entry
    }
    if (entry.value < -0.0001 && (!worstDay || entry.value < worstDay.value)) {
      worstDay = entry
    }
  })

  let currentWinStreak = 0
  let currentLossStreak = 0
  if (eligiblePoints.length > 0) {
    const lastIdx = eligiblePoints.length - 1
    const lastPct = resolvePointDailyReturn(
      eligiblePoints[lastIdx],
      lastIdx > 0 ? eligiblePoints[lastIdx - 1] : null
    )
    if (lastPct != null && lastPct > 0.0001) {
      for (let i = lastIdx; i >= 0; i -= 1) {
        const pct = resolvePointDailyReturn(eligiblePoints[i], i > 0 ? eligiblePoints[i - 1] : null)
        if (pct != null && pct > 0.0001) {
          currentWinStreak += 1
        } else {
          break
        }
      }
    } else if (lastPct != null && lastPct < -0.0001) {
      for (let i = lastIdx; i >= 0; i -= 1) {
        const pct = resolvePointDailyReturn(eligiblePoints[i], i > 0 ? eligiblePoints[i - 1] : null)
        if (pct != null && pct < -0.0001) {
          currentLossStreak += 1
        } else {
          break
        }
      }
    }
  }

  const activeDays = winDays + lossDays
  const winRatePct = activeDays > 0 ? (winDays / activeDays) * 100 : null

  let runningHigh = 0
  let newHighCount = 0
  eligiblePoints.forEach((pt, idx) => {
    if (idx === 0) {
      runningHigh = pt.nav
      return
    }
    if (pt.nav > runningHigh + 1e-9) {
      runningHigh = pt.nav
      if (pt.date >= periodStart) {
        newHighCount += 1
      }
    }
  })

  let periodMaxDrawdown: number | null = null
  if (baseSeries.length >= 2) {
    let peak = baseSeries[0].nav
    let maxDd = 0
    baseSeries.forEach((pt) => {
      if (pt.nav > peak) peak = pt.nav
      const dd = peak > 0 ? ((pt.nav / peak) - 1) * 100 : 0
      if (dd < maxDd) maxDd = dd
    })
    periodMaxDrawdown = maxDd
  } else if (mode === 'year' && payload.maxDrawdown != null) {
    periodMaxDrawdown = payload.maxDrawdown
  }

  let bestMonth: { label: string; value: number } | null = null
  ;(payload.monthlyBars || []).forEach((bar) => {
    if (bar.value == null || !Number.isFinite(bar.value)) return
    if (!bestMonth || bar.value > bestMonth.value) {
      bestMonth = { label: bar.label, value: bar.value }
    }
  })

  let mvpStrategyName: string | null = null
  if ((payload.strategies || []).length >= 2) {
    let bestVal = -Infinity
    payload.strategies.forEach((s) => {
      const val =
        mode === 'year' ? s.yearReturn : mode === 'month' ? s.monthReturn : s.dayReturn
      if (val != null && Number.isFinite(val) && val > 0 && val > bestVal) {
        bestVal = val
        mvpStrategyName = s.name
      }
    })
  }

  const personaBadges: RecapPersonaBadge[] = []
  if (mode === 'day') {
    if (excessReturn != null && excessReturn >= 1) {
      personaBadges.push({ label: '单日大幅跑赢', tone: 'gold' })
    } else if (excessReturn != null && excessReturn > 0) {
      personaBadges.push({ label: '跑赢沪深300', tone: 'emerald' })
    }

    if (payload.daysSinceHigh === 0 && (headlineReturn == null || headlineReturn > 0)) {
      personaBadges.push({ label: '今日创历史新高', tone: 'gold' })
    }

    if (currentWinStreak >= 3) {
      personaBadges.push({ label: `已连红 ${currentWinStreak} 天`, tone: 'gold' })
    } else if (currentWinStreak === 2) {
      personaBadges.push({ label: '连续 2 日收红', tone: 'cyan' })
    }

    if (headlineReturn != null && headlineReturn >= 2) {
      personaBadges.push({ label: '强势大涨日', tone: 'gold' })
    } else if (headlineReturn != null && headlineReturn <= -2) {
      personaBadges.push({ label: '深幅回调日', tone: 'slate' })
    } else if (headlineReturn != null && Math.abs(headlineReturn) < 0.3) {
      personaBadges.push({ label: '窄幅震荡日', tone: 'slate' })
    }

    if (payload.totalRecordDays >= 30) {
      personaBadges.push({ label: `累计复盘 ${payload.totalRecordDays} 天`, tone: 'slate' })
    }
  } else {
    if (excessReturn != null && excessReturn >= 5) {
      personaBadges.push({ label: '超额收割机', tone: 'gold' })
    } else if (excessReturn != null && excessReturn > 0) {
      personaBadges.push({ label: '跑赢沪深300', tone: 'emerald' })
    }

    if (payload.daysSinceHigh === 0 && (headlineReturn == null || headlineReturn > 0)) {
      personaBadges.push({ label: '刚创历史新高', tone: 'gold' })
    } else if (newHighCount >= (mode === 'year' ? 8 : 3)) {
      personaBadges.push({ label: `创新高 ${newHighCount} 次`, tone: 'cyan' })
    }

    if (periodMaxDrawdown != null && periodMaxDrawdown > -5 && periodPoints.length >= 5) {
      personaBadges.push({ label: '回撤控制稳健', tone: 'emerald' })
    }

    if (longestWinStreak >= 4) {
      personaBadges.push({ label: `最长 ${longestWinStreak} 连红`, tone: 'gold' })
    }

    if (payload.totalRecordDays >= 30) {
      personaBadges.push({ label: `累计复盘 ${payload.totalRecordDays} 天`, tone: 'slate' })
    } else if (winRatePct != null && winRatePct >= 55 && personaBadges.length < 2) {
      personaBadges.push({ label: `胜率 ${winRatePct.toFixed(0)}%`, tone: 'cyan' })
    }
  }

  const chart = buildChartGeometry(baseSeries, periodStart)

  return {
    mode,
    headlineReturn,
    benchmarkReturn,
    excessReturn,
    hasBenchmark,
    periodMaxDrawdown,
    newHighCount,
    winDays,
    lossDays,
    winRatePct,
    longestWinStreak,
    currentWinStreak,
    currentLossStreak,
    latestNav,
    bestDay,
    worstDay,
    bestMonth,
    mvpStrategyName,
    dailySeries,
    personaBadges: personaBadges.slice(0, 3),
    chart
  }
}

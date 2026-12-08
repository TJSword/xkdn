export interface LedgerAnalyticsRecord {
    id: string
    strategyId: string
    date: string
    amount: number
    cashFlow: number
    nav: number
    return: number
}

export interface AggregatedLedgerDay {
    date: string
    amount: number
    cashFlow: number
}

export interface PerformancePoint {
    date: string
    label: string
    nav: number
    benchmark: number
    benchmarkRaw: number
    drawdown: number
}

export interface ReturnHeatmapCell {
    key?: string
    period: string
    month?: string
    date?: string
    dayLabel?: string
    profit: number
    return: number
    cashFlow: number
    startAmount: number
    endAmount: number
    hasData: boolean
    empty?: boolean
}

export interface DrawdownEpisode {
    id: string
    peakDate: string
    troughDate: string
    recoveryDate: string | null
    drawdown: number
    peakNav: number
    troughNav: number
    recoveryDays: number | null
}

export interface XirrResult {
    value: number | null
    status: 'ok' | 'insufficient' | 'ambiguous' | 'no-solution'
}

export interface ProfitRecoverySummary {
    peakProfit: number
    gap: number
    requiredReturn: number | null
}

export interface BenchmarkComparisonSummary {
    accountReturn: number
    benchmarkReturn: number | null
    excessReturn: number | null
}

export interface RecoveryEstimateStats {
    sampleSize: number
    trend: 'up' | 'down' | 'flat' | 'insufficient'
    dailyLogSlope: number
    dailyPace: number
    rSquared: number
    stability: string
    requiredReturn: number
}

export const resolveActualProfitBaseline = (
    previousAmount: number | undefined,
    openingAmount = 0
): number => previousAmount ?? openingAmount

export const calculateXirr = (
    cashFlows: Array<{ date: string; amount: number }>
): XirrResult => {
    const amountsByDate = new Map<string, number>()
    cashFlows.forEach(item => {
        amountsByDate.set(item.date, (amountsByDate.get(item.date) || 0) + item.amount)
    })
    const mergedFlows = [...amountsByDate.entries()]
        .map(([date, amount]) => ({ date, amount }))
        .filter(item => Math.abs(item.amount) > 0.000001)
        .sort((a, b) => a.date.localeCompare(b.date))
    const hasPositive = mergedFlows.some(item => item.amount > 0)
    const hasNegative = mergedFlows.some(item => item.amount < 0)

    if (mergedFlows.length < 2 || !hasPositive || !hasNegative) {
        return { value: null, status: 'insufficient' }
    }

    const start = Date.parse(`${mergedFlows[0].date}T00:00:00Z`)
    const npvFromLogGrowth = (logGrowth: number) =>
        mergedFlows.reduce((total, item) => {
            const days = (Date.parse(`${item.date}T00:00:00Z`) - start) / 86400000
            return total + item.amount * Math.exp((-logGrowth * days) / 365)
        }, 0)
    const minLogGrowth = Math.log(0.0001)
    const maxLogGrowth = Math.log(1000001)
    const scanSteps = 800
    const roots: number[] = []
    let previousLogGrowth = minLogGrowth
    let previousValue = npvFromLogGrowth(previousLogGrowth)

    for (let index = 1; index <= scanSteps; index += 1) {
        const currentLogGrowth =
            minLogGrowth + ((maxLogGrowth - minLogGrowth) * index) / scanSteps
        const currentValue = npvFromLogGrowth(currentLogGrowth)

        if (Number.isFinite(previousValue) && Number.isFinite(currentValue)) {
            if (Math.abs(currentValue) < 0.000001) roots.push(currentLogGrowth)
            else if (previousValue * currentValue < 0) {
                let low = previousLogGrowth
                let high = currentLogGrowth
                let lowValue = previousValue
                for (let iteration = 0; iteration < 100; iteration += 1) {
                    const middle = (low + high) / 2
                    const middleValue = npvFromLogGrowth(middle)
                    if (lowValue * middleValue <= 0) high = middle
                    else {
                        low = middle
                        lowValue = middleValue
                    }
                }
                roots.push((low + high) / 2)
            }
        }

        previousLogGrowth = currentLogGrowth
        previousValue = currentValue
    }

    const uniqueRoots = roots.filter(
        (root, index) => index === 0 || Math.abs(root - roots[index - 1]) > 0.000001
    )
    if (uniqueRoots.length > 1) return { value: null, status: 'ambiguous' }
    if (!uniqueRoots.length) return { value: null, status: 'no-solution' }

    return {
        value: (Math.exp(uniqueRoots[0]) - 1) * 100,
        status: 'ok'
    }
}

export const aggregateLedgerRecordsByDate = (
    sortedRecordsAsc: Array<Pick<LedgerAnalyticsRecord, 'strategyId' | 'date' | 'amount' | 'cashFlow'>>
): AggregatedLedgerDay[] => {
    const recordsByDate = new Map<
        string,
        Array<Pick<LedgerAnalyticsRecord, 'strategyId' | 'date' | 'amount' | 'cashFlow'>>
    >()

    sortedRecordsAsc.forEach(record => {
        const rows = recordsByDate.get(record.date) || []
        rows.push(record)
        recordsByDate.set(record.date, rows)
    })

    const latestAmountByStrategy = new Map<string, number>()
    return [...recordsByDate.keys()]
        .sort((a, b) => a.localeCompare(b))
        .map(date => {
            const rows = recordsByDate.get(date) || []
            rows.forEach(record => {
                latestAmountByStrategy.set(record.strategyId, Number(record.amount || 0))
            })

            return {
                date,
                amount: [...latestAmountByStrategy.values()].reduce(
                    (total, amount) => total + amount,
                    0
                ),
                cashFlow: rows.reduce(
                    (total, record) => total + Number(record.cashFlow || 0),
                    0
                )
            }
        })
}

export const calculateProfitRecovery = (
    aggregatedDays: AggregatedLedgerDay[],
    openingPrincipal: number,
    currentProfit: number,
    currentTotalAssets: number
): ProfitRecoverySummary => {
    let investedPrincipal = openingPrincipal
    let peakProfit = currentProfit
    for (const record of aggregatedDays) {
        investedPrincipal += record.cashFlow
        peakProfit = Math.max(peakProfit, record.amount - investedPrincipal)
    }

    const gap = Number((peakProfit - currentProfit).toFixed(2))
    return {
        peakProfit,
        gap,
        requiredReturn: currentTotalAssets > 0 ? (gap / currentTotalAssets) * 100 : null
    }
}

export const calculateActualReturnPeriod = (
    records: AggregatedLedgerDay[],
    openingAmount: number,
    startDate: string,
    endDate: string
): ReturnHeatmapCell => {
    const rows = records.filter(item => item.date >= startDate && item.date <= endDate)

    if (!rows.length) {
        return {
            period: startDate,
            profit: 0,
            return: 0,
            cashFlow: 0,
            startAmount: 0,
            endAmount: 0,
            hasData: false
        }
    }

    const first = rows[0]
    const last = rows.at(-1) || first
    const previous = records.filter(item => item.date < startDate).at(-1)
    const firstRecordIndex = records.findIndex(item => item.date === first.date)
    const startAmount = resolveActualProfitBaseline(previous?.amount, openingAmount)
    const cashFlow = rows.reduce((total, item) => total + Number(item.cashFlow || 0), 0)
    const profit = last.amount - startAmount - cashFlow
    const timeWeightedGrowth = rows.reduce((growth, item, index) => {
        const previousItem = records[firstRecordIndex + index - 1]
        if (!previousItem?.amount || previousItem.amount <= 0) return growth

        const dailyReturn =
            (item.amount - previousItem.amount - Number(item.cashFlow || 0)) /
            previousItem.amount
        return growth * (1 + dailyReturn)
    }, 1)

    return {
        period: startDate,
        profit,
        return: (timeWeightedGrowth - 1) * 100,
        cashFlow,
        startAmount,
        endAmount: last.amount,
        hasData: true
    }
}

export const calculateDailyActualReturnRows = (
    records: AggregatedLedgerDay[],
    openingAmount: number
): ReturnHeatmapCell[] =>
    records.map((item, index) => {
        const previous = records[index - 1]
        const startAmount = resolveActualProfitBaseline(previous?.amount, openingAmount)
        const profit = item.amount - startAmount - item.cashFlow

        return {
            key: item.date,
            period: item.date,
            date: item.date,
            profit,
            return: startAmount ? (profit / startAmount) * 100 : 0,
            cashFlow: item.cashFlow,
            startAmount,
            endAmount: item.amount,
            hasData: true
        }
    })

export const buildPerformancePoints = (
    aggregatedDays: AggregatedLedgerDay[],
    benchmarkSeries: number[] = [],
    benchmarkBase = 1
): PerformancePoint[] => {
    const points: PerformancePoint[] = []
    let runningHigh = 0

    aggregatedDays.forEach((item, index) => {
        const previous = aggregatedDays[index - 1]
        const previousNav = points[index - 1]?.nav || 1
        const dailyReturn =
            previous?.amount && previous.amount > 0
                ? (item.amount - previous.amount - item.cashFlow) / previous.amount
                : 0
        const nav = index === 0 ? 1 : previousNav * (1 + dailyReturn)
        runningHigh = index === 0 ? nav : Math.max(runningHigh, nav)
        const benchmarkRaw = benchmarkSeries[index] || 0

        points.push({
            date: item.date,
            label: item.date.slice(5),
            nav,
            benchmark: benchmarkRaw && benchmarkBase ? benchmarkRaw / benchmarkBase : 0,
            benchmarkRaw,
            drawdown: runningHigh ? (nav / runningHigh - 1) * 100 : 0
        })
    })

    return points
}

export const calculateBenchmarkComparison = (
    points: PerformancePoint[],
    startDate: string,
    endDate: string
): BenchmarkComparisonSummary => {
    const orderedPoints = points.filter(item => item.date <= endDate)
    const firstIndex = orderedPoints.findIndex(item => item.date >= startDate)
    const last = orderedPoints.at(-1)
    const first = firstIndex >= 0 ? orderedPoints[firstIndex] : undefined
    const baseline = firstIndex > 0 ? orderedPoints[firstIndex - 1] : first
    const accountReturn = baseline?.nav && last?.nav ? (last.nav / baseline.nav - 1) * 100 : 0
    const benchmarkReturn =
        baseline?.benchmarkRaw && last?.benchmarkRaw
            ? (last.benchmarkRaw / baseline.benchmarkRaw - 1) * 100
            : null

    return {
        accountReturn,
        benchmarkReturn,
        excessReturn: benchmarkReturn === null ? null : accountReturn - benchmarkReturn
    }
}

export const classifyDrawdownStatus = (current: number, deepest?: number): string => {
    if (current >= -0.005) return '创新高'
    if (deepest !== undefined && current > deepest + 0.5) return '修复中'
    if (deepest !== undefined && Math.abs(current - deepest) <= 0.5) return '回撤中'
    return '修复中'
}

export const buildDrawdownEpisodes = (points: PerformancePoint[]): DrawdownEpisode[] => {
    if (points.length < 2) return []

    const episodes: DrawdownEpisode[] = []
    let peakIndex = 0
    let activeTroughIndex: number | null = null
    const finishEpisode = (recoveryIndex: number | null) => {
        if (activeTroughIndex === null) return
        const peak = points[peakIndex]
        const trough = points[activeTroughIndex]
        const recovery = recoveryIndex === null ? null : points[recoveryIndex]
        const recoveryDays = recovery
            ? Math.max(
                  Math.round(
                      (Date.parse(`${recovery.date}T00:00:00Z`) -
                          Date.parse(`${peak.date}T00:00:00Z`)) /
                          86400000
                  ),
                  0
              )
            : null

        episodes.push({
            id: `${peak.date}-${trough.date}`,
            peakDate: peak.date,
            troughDate: trough.date,
            recoveryDate: recovery?.date || null,
            drawdown: trough.drawdown,
            peakNav: peak.nav,
            troughNav: trough.nav,
            recoveryDays
        })
        activeTroughIndex = null
    }

    for (let index = 1; index < points.length; index += 1) {
        const point = points[index]
        if (point.drawdown >= 0) {
            finishEpisode(index)
            peakIndex = index
            continue
        }
        if (activeTroughIndex === null || point.drawdown < points[activeTroughIndex].drawdown) {
            activeTroughIndex = index
        }
    }
    finishEpisode(null)
    return episodes
}

export const calculateRequiredReturnToDrawdown = (
    points: Array<Pick<PerformancePoint, 'nav'>>,
    targetDrawdown: number
): number => {
    const currentNav = points.at(-1)?.nav || 0
    const highNav = points.reduce((high, item) => Math.max(high, item.nav), 0)
    const targetNav = highNav * (1 + targetDrawdown / 100)

    return currentNav && targetNav > currentNav ? (targetNav / currentNav - 1) * 100 : 0
}

export const calculateRecoveryEstimateStats = (
    points: Array<Pick<PerformancePoint, 'nav'>>
): RecoveryEstimateStats => {
    const samplePoints = points.filter(item => item.nav > 0).slice(-20)
    const requiredReturn = calculateRequiredReturnToDrawdown(points, 0)
    if (samplePoints.length < 15) {
        return {
            sampleSize: samplePoints.length,
            trend: 'insufficient',
            dailyLogSlope: 0,
            dailyPace: 0,
            rSquared: 0,
            stability: '样本不足',
            requiredReturn
        }
    }

    const values = samplePoints.map(item => Math.log(item.nav))
    const xMean = (samplePoints.length - 1) / 2
    const yMean = values.reduce((total, value) => total + value, 0) / values.length
    const xVariance = samplePoints.reduce((total, _, index) => total + (index - xMean) ** 2, 0)
    const covariance = values.reduce(
        (total, value, index) => total + (index - xMean) * (value - yMean),
        0
    )
    const dailyLogSlope = xVariance ? covariance / xVariance : 0
    const intercept = yMean - dailyLogSlope * xMean
    const totalVariation = values.reduce((total, value) => total + (value - yMean) ** 2, 0)
    const residualVariation = values.reduce((total, value, index) => {
        const fitted = intercept + dailyLogSlope * index
        return total + (value - fitted) ** 2
    }, 0)
    const rSquared = totalVariation
        ? Math.max(0, Math.min(1, 1 - residualVariation / totalVariation))
        : 0
    const dailyPace = (Math.exp(dailyLogSlope) - 1) * 100
    const trend = dailyPace > 0.01 ? 'up' : dailyPace < -0.01 ? 'down' : 'flat'
    const stability = rSquared >= 0.6 ? '较强' : rSquared >= 0.3 ? '一般' : '较弱'

    return {
        sampleSize: samplePoints.length,
        trend,
        dailyLogSlope,
        dailyPace,
        rSquared,
        stability,
        requiredReturn
    }
}

export const estimateRecoveryDaysFromStats = (
    stats: RecoveryEstimateStats | null | undefined,
    requiredReturn: number
): number | null => {
    if (!stats || stats.trend !== 'up' || stats.dailyLogSlope <= 0) return null
    if (requiredReturn <= 0) return 0
    return Math.max(Math.ceil(Math.log1p(requiredReturn / 100) / stats.dailyLogSlope), 1)
}

export const calculateDrawdownPercentile = (
    points: Array<Pick<PerformancePoint, 'drawdown'>>,
    currentDrawdown: number
): number => {
    const drawdowns = points.map(item => Math.abs(Math.min(item.drawdown, 0)))
    const current = Math.abs(Math.min(currentDrawdown, 0))

    return drawdowns.length
        ? (drawdowns.filter(value => value <= current).length / drawdowns.length) * 100
        : 0
}

export const calculateRecordsReturn = (
    records: Array<Pick<LedgerAnalyticsRecord, 'id' | 'date' | 'nav' | 'return'>>,
    startDate: string,
    endDate = '9999-12-31'
): number => {
    const orderedRows = records
        .filter(item => item.date <= endDate)
        .sort((a, b) => a.date.localeCompare(b.date))
    const firstIndex = orderedRows.findIndex(item => item.date >= startDate)
    if (firstIndex < 0) return 0

    const rows = orderedRows.slice(firstIndex)
    const first = rows[0]
    const last = rows.at(-1)
    const baseline = orderedRows[firstIndex - 1]

    if (!first || !last) return 0
    if (baseline?.nav) return (last.nav / baseline.nav - 1) * 100
    if (first.id === last.id) return last.return
    return first.nav ? (last.nav / first.nav - 1) * 100 : 0
}

export const calculateRecordsProfit = (
    records: Array<Pick<LedgerAnalyticsRecord, 'date' | 'amount' | 'cashFlow'>>,
    startDate: string,
    endDate: string,
    openingAmount = 0
): number => {
    const orderedRows = records
        .filter(item => item.date <= endDate)
        .sort((a, b) => a.date.localeCompare(b.date))
    const rows = orderedRows.filter(item => item.date >= startDate)
    const first = rows[0]
    const last = rows.at(-1)
    if (!first || !last) return 0

    const previous = orderedRows.filter(item => item.date < startDate).at(-1)
    const startAmount = resolveActualProfitBaseline(previous?.amount, openingAmount)
    const cashFlow = rows.reduce((total, item) => total + Number(item.cashFlow || 0), 0)
    return last.amount - startAmount - cashFlow
}

export const calculateRecordsProfitBetween = (
    records: Array<Pick<LedgerAnalyticsRecord, 'date' | 'amount' | 'cashFlow'>>,
    startDate: string,
    endDate: string
): number => {
    const orderedRows = records
        .filter(item => item.date <= endDate)
        .sort((a, b) => a.date.localeCompare(b.date))
    const baseline = orderedRows.filter(item => item.date <= startDate).at(-1)
    const rows = orderedRows.filter(item => item.date > startDate)
    const last = rows.at(-1)
    if (!last) return 0

    const startAmount = resolveActualProfitBaseline(baseline?.amount)
    const cashFlow = rows.reduce((total, item) => total + Number(item.cashFlow || 0), 0)
    return last.amount - startAmount - cashFlow
}

export const estimateDailyReturn = (strategy: {
    amount: number
    previous: number
    cashFlow: number
}): number =>
    strategy.previous === 0
        ? 0
        : ((Number(strategy.amount || 0) - strategy.previous - Number(strategy.cashFlow || 0)) /
              strategy.previous) *
          100

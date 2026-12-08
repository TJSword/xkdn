const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function loadAnalytics() {
    const filePath = path.join(__dirname, 'ledgerAnalytics.ts')
    const source = fs.readFileSync(filePath, 'utf8')
    const transpiled = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022
        }
    }).outputText
    const module = { exports: {} }
    const factory = vm.runInThisContext(
        `(function(module, exports) {\n${transpiled}\n})`,
        { filename: 'ledgerAnalytics.ts' }
    )
    factory(module, module.exports)
    return module.exports
}

const analytics = loadAnalytics()

test('calculateXirr computes exact annualized return and merges same-day flows', () => {
    const exactOneYear = analytics.calculateXirr([
        { date: '2025-01-01', amount: -60000 },
        { date: '2025-01-01', amount: -40000 },
        { date: '2026-01-01', amount: 110000 }
    ])
    assert.equal(exactOneYear.status, 'ok')
    assert.ok(Math.abs(exactOneYear.value - 10) < 0.01, `expected ~10%, got ${exactOneYear.value}`)

    const withMidYearInflow = analytics.calculateXirr([
        { date: '2025-01-01', amount: -100000 },
        { date: '2025-07-02', amount: -100000 },
        { date: '2026-01-01', amount: 230000 }
    ])
    assert.equal(withMidYearInflow.status, 'ok')
    assert.ok(withMidYearInflow.value > 18 && withMidYearInflow.value < 22)

    assert.deepEqual(
        analytics.calculateXirr([{ date: '2025-01-01', amount: -100000 }]),
        { value: null, status: 'insufficient' }
    )
    assert.deepEqual(
        analytics.calculateXirr([
            { date: '2025-01-01', amount: 100000 },
            { date: '2025-06-01', amount: 50000 }
        ]),
        { value: null, status: 'insufficient' }
    )
})

test('aggregateLedgerRecordsByDate carries forward strategy amounts and sums daily cashFlow', () => {
    const days = analytics.aggregateLedgerRecordsByDate([
        { strategyId: 's1', date: '2026-01-02', amount: 100000, cashFlow: 0 },
        { strategyId: 's2', date: '2026-01-02', amount: 50000, cashFlow: 0 },
        { strategyId: 's1', date: '2026-01-03', amount: 112000, cashFlow: 10000 },
        { strategyId: 's2', date: '2026-01-04', amount: 0, cashFlow: -50000 }
    ])
    assert.deepEqual(days, [
        { date: '2026-01-02', amount: 150000, cashFlow: 0 },
        { date: '2026-01-03', amount: 162000, cashFlow: 10000 },
        { date: '2026-01-04', amount: 112000, cashFlow: -50000 }
    ])
})

test('buildPerformancePoints computes cashflow-neutral TWR NAV and drawdown', () => {
    const days = [
        { date: '2026-01-02', amount: 100000, cashFlow: 0 },
        // 100k deposit + 10k profit => +10% TWR return
        { date: '2026-01-03', amount: 210000, cashFlow: 100000 },
        // -21k loss => -10% return, NAV = 1.1 * 0.9 = 0.99, drawdown = (0.99/1.1 - 1)*100 = -10%
        { date: '2026-01-04', amount: 189000, cashFlow: 0 },
        // Full recovery to new high: +25% => NAV = 1.2375, drawdown = 0
        { date: '2026-01-05', amount: 236250, cashFlow: 0 }
    ]
    const points = analytics.buildPerformancePoints(days, [4000, 4040, 3960, 4200], 4000)
    assert.equal(points.length, 4)
    assert.equal(points[0].nav, 1)
    assert.ok(Math.abs(points[1].nav - 1.1) < 1e-9)
    assert.equal(points[1].drawdown, 0)
    assert.ok(Math.abs(points[2].nav - 0.99) < 1e-9)
    assert.ok(Math.abs(points[2].drawdown - -10) < 1e-9)
    assert.ok(Math.abs(points[3].nav - 1.2375) < 1e-9)
    assert.equal(points[3].drawdown, 0)
    assert.ok(Math.abs(points[3].benchmark - 1.05) < 1e-9)
})

test('calculateActualReturnPeriod and calculateProfitRecovery handle deposits and peak gaps', () => {
    const days = [
        { date: '2026-01-30', amount: 100000, cashFlow: 0 },
        { date: '2026-02-02', amount: 120000, cashFlow: 10000 }, // +10% TWR, +10k profit
        { date: '2026-02-03', amount: 114000, cashFlow: 0 } // -5% TWR, -6k profit
    ]
    const feb = analytics.calculateActualReturnPeriod(days, 100000, '2026-02-01', '2026-02-28')
    assert.equal(feb.hasData, true)
    assert.equal(feb.profit, 4000)
    // (1.10 * 0.95 - 1) * 100 = 4.5%
    assert.ok(Math.abs(feb.return - 4.5) < 1e-9)

    const emptyMonth = analytics.calculateActualReturnPeriod(days, 100000, '2026-03-01', '2026-03-31')
    assert.equal(emptyMonth.hasData, false)

    const recovery = analytics.calculateProfitRecovery(days, 100000, 4000, 114000)
    assert.equal(recovery.peakProfit, 10000)
    assert.equal(recovery.gap, 6000)
    assert.ok(Math.abs(recovery.requiredReturn - (6000 / 114000) * 100) < 1e-9)
})

test('buildDrawdownEpisodes, requiredReturnToDrawdown, and classifyDrawdownStatus work accurately', () => {
    const points = [
        { date: '2026-01-01', label: '01-01', nav: 1.0, benchmark: 1, benchmarkRaw: 4000, drawdown: 0 },
        { date: '2026-01-02', label: '01-02', nav: 0.9, benchmark: 1, benchmarkRaw: 4000, drawdown: -10 },
        { date: '2026-01-06', label: '01-06', nav: 1.05, benchmark: 1, benchmarkRaw: 4000, drawdown: 0 },
        { date: '2026-01-07', label: '01-07', nav: 0.84, benchmark: 1, benchmarkRaw: 4000, drawdown: -20 }
    ]
    const episodes = analytics.buildDrawdownEpisodes(points)
    assert.equal(episodes.length, 2)
    assert.equal(episodes[0].peakDate, '2026-01-01')
    assert.equal(episodes[0].troughDate, '2026-01-02')
    assert.equal(episodes[0].recoveryDate, '2026-01-06')
    assert.equal(episodes[0].recoveryDays, 5)
    assert.equal(episodes[1].peakDate, '2026-01-06')
    assert.equal(episodes[1].recoveryDate, null)
    assert.equal(episodes[1].recoveryDays, null)

    // From -20% drawdown (0.84 vs 1.05 peak), needs +25% to reach high
    const needed = analytics.calculateRequiredReturnToDrawdown(points, 0)
    assert.ok(Math.abs(needed - 25) < 1e-9)

    assert.equal(analytics.classifyDrawdownStatus(0, -20), '创新高')
    assert.equal(analytics.classifyDrawdownStatus(-19.8, -20), '回撤中')
    assert.equal(analytics.classifyDrawdownStatus(-10, -20), '修复中')
})

test('calculateRecoveryEstimateStats handles insufficient, upward, and downward series', () => {
    const shortSeries = Array.from({ length: 10 }, (_, i) => ({ nav: 1 + i * 0.01 }))
    assert.equal(analytics.calculateRecoveryEstimateStats(shortSeries).trend, 'insufficient')

    // Peak at 1.20 then 20 points climbing smoothly by +1% per day from 0.90 -> ~1.087
    const upPoints = [{ nav: 1.2 }]
    for (let i = 0; i < 20; i += 1) {
        upPoints.push({ nav: 0.9 * Math.pow(1.01, i) })
    }
    const upStats = analytics.calculateRecoveryEstimateStats(upPoints)
    assert.equal(upStats.trend, 'up')
    assert.equal(upStats.stability, '较强')
    assert.ok(Math.abs(upStats.dailyPace - 1) < 0.01)
    assert.ok(upStats.rSquared > 0.99)

    const days = analytics.estimateRecoveryDaysFromStats(upStats, upStats.requiredReturn)
    assert.ok(days !== null && days >= 9 && days <= 12, `expected ~10-11 days, got ${days}`)

    const downPoints = Array.from({ length: 20 }, (_, i) => ({ nav: 1.2 * Math.pow(0.99, i) }))
    const downStats = analytics.calculateRecoveryEstimateStats(downPoints)
    assert.equal(downStats.trend, 'down')
    assert.equal(analytics.estimateRecoveryDaysFromStats(downStats, downStats.requiredReturn), null)
})

test('calculateRecordsReturn, calculateRecordsProfitBetween, and estimateDailyReturn handle edge cases', () => {
    const records = [
        { id: 'r1', date: '2026-01-01', amount: 100000, cashFlow: 0, nav: 1.0, return: 0 },
        { id: 'r2', date: '2026-01-02', amount: 110000, cashFlow: 0, nav: 1.1, return: 10 },
        { id: 'r3', date: '2026-01-03', amount: 121000, cashFlow: 10000, nav: 1.11, return: 0.909 }
    ]
    assert.ok(Math.abs(analytics.calculateRecordsReturn(records, '2026-01-02', '2026-01-03') - 11) < 1e-9)
    assert.equal(analytics.calculateRecordsProfitBetween(records, '2026-01-01', '2026-01-03'), 11000)
    assert.equal(analytics.estimateDailyReturn({ amount: 10000, previous: 0, cashFlow: 0 }), 0)
    assert.ok(
        Math.abs(analytics.estimateDailyReturn({ amount: 115000, previous: 100000, cashFlow: 10000 }) - 5) < 1e-9
    )
})

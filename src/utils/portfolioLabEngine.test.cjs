const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function loadTsModule(filePath, customRequire) {
    const source = fs.readFileSync(filePath, 'utf8')
    const transpiled = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022
        }
    }).outputText
    const module = { exports: {} }
    const factory = vm.runInThisContext(
        `(function(require, module, exports) {\n${transpiled}\n})`,
        { filename: path.basename(filePath) }
    )
    factory(customRequire || require, module, module.exports)
    return module.exports
}

const strategyMetrics = loadTsModule(path.join(__dirname, 'strategyMetrics.ts'))
const engine = loadTsModule(path.join(__dirname, 'portfolioLabEngine.ts'), request => {
    if (request === '@/utils/strategyMetrics') return strategyMetrics
    return require(request)
})

test('normalizePortfolioConfig clamps out-of-range values and strips unknown strategy IDs', () => {
    const normalized = engine.normalizePortfolioConfig({
        items: [
            { id: 'all_weather', selected: true, weight: 120, conservativeFactor: 1.8 },
            { id: 'bonds', selected: true, weight: -10, conservativeFactor: -0.5 },
            { id: 'unknown_id', selected: true, weight: 50, conservativeFactor: 0.9 }
        ],
        rebalance: { mode: 'time', threshold: 200, intervalMonths: 99 },
        leverage: { enabled: true, multiplier: 5, financingRate: 50 },
        dateRange: { mode: 'custom_start', startDate: '2022-08-01', endDate: '2025-01-01' },
        mcYears: 10
    })

    const allWeather = normalized.items.find(i => i.id === 'all_weather')
    const bonds = normalized.items.find(i => i.id === 'bonds')
    assert.equal(normalized.items.length, engine.PORTFOLIO_LAB_STRATEGIES.length)
    assert.equal(allWeather.weight, 100)
    assert.equal(allWeather.conservativeFactor, 1)
    assert.equal(bonds.weight, 0)
    assert.equal(bonds.conservativeFactor, 0)
    assert.equal(normalized.items.some(i => i.id === 'unknown_id'), false)
    assert.equal(normalized.rebalance.mode, 'time')
    assert.equal(normalized.rebalance.threshold, 100)
    assert.equal(normalized.rebalance.intervalMonths, 12)
    assert.equal(normalized.leverage.multiplier, 3)
    assert.equal(normalized.leverage.financingRate, 30)
    assert.equal(normalized.dateRange.mode, 'custom_start')
    assert.equal(normalized.dateRange.endDate, '')
    assert.equal(normalized.mcYears, 1)
})

test('resolvePresetDateRange handles auto_latest, custom_start, and fixed clamping', () => {
    assert.deepEqual(
        engine.resolvePresetDateRange(
            { mode: 'auto_latest', startDate: '', endDate: '' },
            '2020-01-02',
            '2026-06-05'
        ),
        { startDate: '2020-01-02', endDate: '2026-06-05' }
    )
    assert.deepEqual(
        engine.resolvePresetDateRange(
            { mode: 'custom_start', startDate: '2022-08-01', endDate: '2024-01-01' },
            '2020-01-02',
            '2026-06-05'
        ),
        { startDate: '2022-08-01', endDate: '2026-06-05' }
    )
    assert.deepEqual(
        engine.resolvePresetDateRange(
            { mode: 'fixed', startDate: '2018-01-01', endDate: '2029-01-01' },
            '2020-01-02',
            '2026-06-05'
        ),
        { startDate: '2020-01-02', endDate: '2026-06-05' }
    )
    assert.deepEqual(
        engine.resolvePresetDateRange(
            { mode: 'fixed', startDate: '2025-01-01', endDate: '2021-01-01' },
            '2020-01-02',
            '2026-06-05'
        ),
        { startDate: '2020-01-02', endDate: '2026-06-05' }
    )
})

test('arePortfolioConfigsEqual ignores inactive weights and disabled leverage parameters', () => {
    const base = engine.normalizePortfolioConfig({
        items: [
            { id: 'all_weather', selected: true, weight: 40, conservativeFactor: 0.9 },
            { id: 'bonds', selected: true, weight: 60, conservativeFactor: 0.7 },
            { id: 'micro_cap', selected: false, weight: 0, conservativeFactor: 0.8 }
        ],
        rebalance: { mode: 'threshold', threshold: 30, intervalMonths: 12 },
        leverage: { enabled: false, multiplier: 2.1, financingRate: 0 },
        dateRange: { mode: 'auto_latest', startDate: '', endDate: '' },
        mcYears: 1
    })

    const equivalent = engine.normalizePortfolioConfig({
        ...base,
        items: base.items.map(item =>
            item.id === 'micro_cap' ? { ...item, weight: 35, conservativeFactor: 0.2 } : item
        ),
        rebalance: { mode: 'threshold', threshold: 30, intervalMonths: 6 },
        leverage: { enabled: false, multiplier: 1.5, financingRate: 4.5 },
        dateRange: { mode: 'fixed', startDate: '2020-01-02', endDate: '2026-06-05' }
    })
    assert.equal(engine.arePortfolioConfigsEqual(base, equivalent, '2020-01-02', '2026-06-05'), true)

    const changedWeight = engine.normalizePortfolioConfig({
        ...base,
        items: base.items.map(item =>
            item.id === 'bonds' ? { ...item, weight: 55 } : item.id === 'all_weather' ? { ...item, weight: 45 } : item
        )
    })
    assert.equal(engine.arePortfolioConfigsEqual(base, changedWeight, '2020-01-02', '2026-06-05'), false)

    const enabledLeverage = engine.normalizePortfolioConfig({
        ...base,
        leverage: { enabled: true, multiplier: 2.0, financingRate: 3 }
    })
    assert.equal(engine.arePortfolioConfigsEqual(base, enabledLeverage, '2020-01-02', '2026-06-05'), false)
})

test('simulateSinglePortfolio applies threshold rebalance fee, leverage financing cost, and conservative factor', () => {
    const rawDataMap = {
        all_weather: {
            dateList: ['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04'],
            strategyData: [1.0, 1.01, 1.02, 1.03]
        },
        bonds: {
            dateList: ['2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04'],
            strategyData: [1.0, 1.5, 1.5, 1.5]
        }
    }

    const result = engine.simulateSinglePortfolio({
        strategies: [
            { id: 'all_weather', name: '全天候策略', selected: true, weight: 50, conservativeFactor: 0.5 },
            { id: 'bonds', name: '可转债策略', selected: true, weight: 50, conservativeFactor: 1.0 }
        ],
        rebalanceConfig: { mode: 'threshold', threshold: 10, intervalMonths: 12 },
        leverageConfig: { enabled: true, multiplier: 2, financingRate: 3.65 },
        rawDataMap,
        startDate: '2024-01-01',
        endDate: '2024-01-04'
    })

    assert.ok(result)
    assert.equal(result.calcDateList.length, 4)
    assert.ok(result.transactionCostSummary.rebalanceCount >= 1)
    assert.ok(Number(result.transactionCostSummary.totalCost) > 0)
    assert.equal(result.leverageSummary.enabled, true)
    assert.ok(Number(result.leverageSummary.totalFinancingCost) > 0)
    assert.ok(result.portfolioConservativeFactor > 0.75 && result.portfolioConservativeFactor <= 1)
    assert.equal(
        result.portfolioStats.conservativeAnnualizedReturn,
        engine.applyConservativeAnnualizedReturn(
            result.portfolioStats.annualizedReturn,
            result.portfolioConservativeFactor
        )
    )
    assert.equal(result.drawdownCurve.length, 4)
    assert.equal(result.drawdownCurve[0], 0)
})

test('simulatePortfolioComparison aligns common dates across different scheme constituents', () => {
    const rawDataMap = {
        bonds: {
            dateList: ['2023-01-02', '2023-01-03', '2024-01-02', '2024-01-03'],
            strategyData: [1.0, 1.05, 1.15, 1.2]
        },
        all_weather: {
            dateList: ['2023-01-02', '2023-01-03', '2024-01-02', '2024-01-03'],
            strategyData: [1.0, 1.01, 1.06, 1.08]
        },
        micro_cap: {
            dateList: ['2023-01-03', '2024-01-02', '2024-01-03'],
            strategyData: [1.0, 1.25, 1.1]
        }
    }

    const schemeA = {
        id: 'a',
        name: '稳健版',
        color: '#6366f1',
        config: engine.normalizePortfolioConfig({
            items: [
                { id: 'bonds', selected: true, weight: 60, conservativeFactor: 0.7 },
                { id: 'all_weather', selected: true, weight: 40, conservativeFactor: 0.9 }
            ],
            rebalance: { mode: 'time', threshold: 30, intervalMonths: 12 },
            leverage: { enabled: false, multiplier: 1, financingRate: 0 },
            dateRange: { mode: 'auto_latest', startDate: '', endDate: '' },
            mcYears: 1
        })
    }

    const schemeB = {
        id: 'b',
        name: '进攻版',
        color: '#38bdf8',
        config: engine.normalizePortfolioConfig({
            items: [
                { id: 'all_weather', selected: true, weight: 30, conservativeFactor: 0.9 },
                { id: 'micro_cap', selected: true, weight: 70, conservativeFactor: 0.8 }
            ],
            rebalance: { mode: 'threshold', threshold: 20, intervalMonths: 12 },
            leverage: { enabled: true, multiplier: 2, financingRate: 2 },
            dateRange: { mode: 'auto_latest', startDate: '', endDate: '' },
            mcYears: 1
        })
    }

    const comparison = engine.simulatePortfolioComparison({
        schemes: [schemeA, schemeB],
        rawDataMap
    })

    assert.deepEqual(comparison.alignedDates, ['2023-01-03', '2024-01-02', '2024-01-03'])
    assert.equal(comparison.schemes.length, 2)
    assert.deepEqual(comparison.years, [2024, 2023])
    assert.equal(comparison.schemes[0].navCurve[0], 1)
    assert.equal(comparison.schemes[0].returnPctCurve[0], 0)
    assert.equal(comparison.schemes[0].drawdownPctCurve[0], 0)
    assert.equal(comparison.schemes[0].leverageSummary.enabled, false)
    assert.equal(comparison.schemes[1].leverageSummary.enabled, true)
    assert.ok(comparison.schemes[1].drawdownPctCurve[2] < 0)
    assert.equal(typeof comparison.schemes[0].annualReturnMap[2024], 'number')
    assert.equal(typeof comparison.schemes[1].annualReturnMap[2024], 'number')
})

test('default conservative factors match calibrated baseline configuration', () => {
    const expectedFactors = {
        all_weather: 0.85,
        bonds: 0.55,
        high_dividend: 0.8,
        rights_strategy: 0.5,
        momentum: 0.65,
        micro_cap: 0.55,
        jinghong: 0.4,
        xinghe: 0.45,
        beixing: 0.2,
        hongxing: 0.6,
        nasdaq100: 0.85,
        gold_spot: 0.85
    }

    assert.equal(engine.PORTFOLIO_LAB_STRATEGIES.length, Object.keys(expectedFactors).length)
    engine.PORTFOLIO_LAB_STRATEGIES.forEach(item => {
        assert.equal(item.conservativeFactor, expectedFactors[item.id], `mismatch for ${item.id}`)
    })

    const defaults = engine.createDefaultPortfolioConfig()
    assert.equal(defaults.items.length, Object.keys(expectedFactors).length)
    defaults.items.forEach(item => {
        assert.equal(item.conservativeFactor, expectedFactors[item.id], `default mismatch for ${item.id}`)
    })
})

test('getPortfolioConservativeFactor uses positive return-weighted averaging with safe fallback', () => {
    const mixedPositive = engine.getPortfolioConservativeFactor([
        { weight: 50, conservativeFactor: 0.85, annualizedReturn: 0.15 },
        { weight: 50, conservativeFactor: 0.4, annualizedReturn: 0.75 }
    ])
    assert.ok(Math.abs(mixedPositive - 0.475) < 1e-9)

    const onePositiveOneNegative = engine.getPortfolioConservativeFactor([
        { weight: 50, conservativeFactor: 0.85, annualizedReturn: -0.1 },
        { weight: 50, conservativeFactor: 0.4, annualizedReturn: 0.25 }
    ])
    assert.ok(Math.abs(onePositiveOneNegative - 0.4) < 1e-9)

    const allNegative = engine.getPortfolioConservativeFactor([
        { weight: 50, conservativeFactor: 0.85, annualizedReturn: -0.1 },
        { weight: 50, conservativeFactor: 0.4, annualizedReturn: -0.2 }
    ])
    assert.ok(Math.abs(allNegative - 0.625) < 1e-9)

    const omittedReturns = engine.getPortfolioConservativeFactor([
        { weight: 50, conservativeFactor: 0.85 },
        { weight: 50, conservativeFactor: 0.4 }
    ])
    assert.ok(Math.abs(omittedReturns - 0.625) < 1e-9)
})

test('barbell portfolio conservative annualized return stays bounded by highest constituent', () => {
    const rawDataMap = {
        all_weather: {
            dateList: ['2023-01-01', '2024-01-01', '2025-01-01'],
            strategyData: [1.0, 1.15, 1.3225]
        },
        beixing: {
            dateList: ['2023-01-01', '2024-01-01', '2025-01-01'],
            strategyData: [1.0, 2.5, 6.25]
        }
    }

    const result = engine.simulateSinglePortfolio({
        strategies: [
            { id: 'all_weather', name: '全天候策略', selected: true, weight: 50, conservativeFactor: 0.85 },
            { id: 'beixing', name: '北证小盘', selected: true, weight: 50, conservativeFactor: 0.2 }
        ],
        rebalanceConfig: { mode: 'threshold', threshold: 30, intervalMonths: 12 },
        leverageConfig: { enabled: false, multiplier: 1, financingRate: 0 },
        rawDataMap,
        startDate: '2023-01-01',
        endDate: '2025-01-01'
    })

    assert.ok(result)
    assert.ok(result.portfolioConservativeFactor < 0.35)
    const maxSingleConservativeReturn = Math.max(
        ...result.individualStats.map(stat => Number(stat.conservativeAnnualizedReturn))
    )
    assert.ok(Number(result.portfolioStats.conservativeAnnualizedReturn) <= maxSingleConservativeReturn)
})

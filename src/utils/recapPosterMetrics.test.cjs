const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function loadMetrics() {
  const filePath = path.join(__dirname, 'recapPosterMetrics.ts')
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
    { filename: 'recapPosterMetrics.ts' }
  )
  factory(module, module.exports)
  return module.exports
}

const metrics = loadMetrics()

function buildSamplePayload() {
  return {
    sourceTag: '我的投资账本 · 时间加权净值统计',
    accountName: '我的投资账本',
    asOfDate: '2026-04-10',
    activeMonth: '2026-04',
    activeYear: '2026',
    totalRecordDays: 45,
    firstRecordDate: '2025-12-20',
    dayReturn: 0.45,
    weekReturn: 3.65,
    monthReturn: 4.5,
    yearReturn: 12.0,
    annualizedReturn: 24.5,
    currentDrawdown: 0,
    maxDrawdown: -4.2,
    daysSinceHigh: 0,
    dayProfitAmount: 450,
    monthProfitAmount: 4500,
    yearProfitAmount: 12000,
    annualTarget: {
      yearLabel: '2026',
      progressPct: 60,
      currentProfit: 12000,
      targetProfit: 20000
    },
    curvePoints: [
      { date: '2025-12-31', nav: 1.0, benchmarkNav: 1.0, dailyReturn: 0.2 },
      { date: '2026-03-31', nav: 1.08, benchmarkNav: 1.02, dailyReturn: 0.5 },
      { date: '2026-04-01', nav: 1.09, benchmarkNav: 1.01, dailyReturn: 0.93 },
      { date: '2026-04-02', nav: 1.11, benchmarkNav: 1.015, dailyReturn: 1.83 },
      { date: '2026-04-03', nav: 1.07, benchmarkNav: 0.99, dailyReturn: -3.6 },
      { date: '2026-04-07', nav: 1.09, benchmarkNav: 1.0, dailyReturn: 1.87 },
      { date: '2026-04-08', nav: 1.1, benchmarkNav: 1.01, dailyReturn: 0.92 },
      { date: '2026-04-09', nav: 1.115, benchmarkNav: 1.02, dailyReturn: 1.36 },
      { date: '2026-04-10', nav: 1.12, benchmarkNav: 1.03, dailyReturn: 0.45 }
    ],
    monthlyBars: [
      { label: '1月', value: 2.1 },
      { label: '2月', value: -0.8 },
      { label: '3月', value: 6.4 },
      { label: '4月', value: 4.5 }
    ],
    strategies: [
      { name: '全天候', color: '#38bdf8', dayReturn: 0.15, weekReturn: 0.9, monthReturn: 1.2, yearReturn: 4.5, weight: 40 },
      { name: '微盘股', color: '#d9c06c', dayReturn: 0.65, weekReturn: 5.2, monthReturn: 6.8, yearReturn: 18.2, weight: 60 }
    ]
  }
}

test('computePeriodRecapStats computes year mode alpha, highs, streak, MVP and chart paths', () => {
  const payload = buildSamplePayload()
  const stats = metrics.computePeriodRecapStats(payload, 'year')

  assert.equal(stats.mode, 'year')
  assert.equal(stats.headlineReturn, 12.0)
  assert.equal(stats.hasBenchmark, true)
  assert.ok(Math.abs(stats.benchmarkReturn - 3.0) < 0.001)
  assert.ok(Math.abs(stats.excessReturn - 9.0) < 0.001)

  assert.equal(stats.winDays, 7)
  assert.equal(stats.lossDays, 1)
  assert.equal(stats.longestWinStreak, 4)
  assert.equal(stats.newHighCount, 5)
  assert.ok(stats.periodMaxDrawdown < -3.5 && stats.periodMaxDrawdown > -3.7)
  assert.equal(stats.bestMonth.label, '3月')
  assert.equal(stats.mvpStrategyName, '微盘股')

  assert.equal(stats.personaBadges.length, 3)
  assert.equal(stats.personaBadges[0].label, '超额收割机')
  assert.equal(stats.personaBadges[1].label, '刚创历史新高')
  assert.equal(stats.personaBadges[2].label, '回撤控制稳健')

  assert.equal(stats.chart.hasData, true)
  assert.equal(stats.chart.hasBenchmark, true)
  assert.ok(stats.chart.accountPath.startsWith('M '))
  assert.ok(stats.chart.benchmarkPath.startsWith('M '))
})

test('computePeriodRecapStats slices month mode cleanly and handles missing benchmark gracefully', () => {
  const payload = buildSamplePayload()
  payload.curvePoints = payload.curvePoints.map((pt) => ({ ...pt, benchmarkNav: null }))
  const stats = metrics.computePeriodRecapStats(payload, 'month')

  assert.equal(stats.headlineReturn, 4.5)
  assert.equal(stats.hasBenchmark, false)
  assert.equal(stats.excessReturn, null)
  assert.equal(stats.dailySeries.length, 7)
  assert.equal(stats.winDays, 6)
  assert.equal(stats.lossDays, 1)
  assert.equal(stats.bestDay.date, '2026-04-07')
  assert.equal(stats.worstDay.date, '2026-04-03')
  assert.equal(stats.newHighCount, 4)
  assert.equal(stats.chart.hasData, true)
  assert.equal(stats.chart.hasBenchmark, false)
  assert.equal(stats.chart.benchmarkPath, '')
})

test('computePeriodRecapStats handles single-point period without crashing SVG geometry', () => {
  const payload = buildSamplePayload()
  payload.curvePoints = [{ date: '2026-04-10', nav: 1.0, benchmarkNav: null, dailyReturn: 0 }]
  payload.strategies = [{ name: '单策略', color: '#38bdf8', monthReturn: -2.0, yearReturn: -2.0, weight: 100 }]

  const stats = metrics.computePeriodRecapStats(payload, 'month')
  assert.equal(stats.chart.hasData, false)
  assert.equal(stats.chart.accountPath, '')
  assert.equal(stats.mvpStrategyName, null)
  assert.equal(stats.newHighCount, 0)
})

test('computePeriodRecapStats computes day mode headline, single-day alpha, streak and trailing window', () => {
  const payload = buildSamplePayload()
  const stats = metrics.computePeriodRecapStats(payload, 'day')

  assert.equal(stats.mode, 'day')
  assert.equal(stats.headlineReturn, 0.45)
  assert.equal(stats.hasBenchmark, true)
  const expectedBench = ((1.03 / 1.02) - 1) * 100
  assert.ok(Math.abs(stats.benchmarkReturn - expectedBench) < 0.001)
  assert.ok(Math.abs(stats.excessReturn - (0.45 - expectedBench)) < 0.001)

  assert.equal(stats.currentWinStreak, 4)
  assert.equal(stats.currentLossStreak, 0)
  assert.equal(stats.latestNav, 1.12)
  assert.equal(stats.mvpStrategyName, '微盘股')
  assert.equal(stats.dailySeries.length, 9)
  assert.equal(stats.chart.hasData, true)
  assert.equal(stats.chart.hasBenchmark, true)

  const badgeLabels = stats.personaBadges.map((b) => b.label)
  assert.ok(badgeLabels.includes('今日创历史新高'))
  assert.ok(badgeLabels.includes('已连红 4 天'))
})

test('computePeriodRecapStats day mode falls back to curve point return, loss streak and missing benchmark', () => {
  const payload = buildSamplePayload()
  delete payload.dayReturn
  payload.daysSinceHigh = 2
  payload.curvePoints = [
    { date: '2026-04-08', nav: 1.1, benchmarkNav: null, dailyReturn: 0.5 },
    { date: '2026-04-09', nav: 1.078, benchmarkNav: null, dailyReturn: -2.0 },
    { date: '2026-04-10', nav: 1.05, benchmarkNav: null, dailyReturn: null }
  ]

  const stats = metrics.computePeriodRecapStats(payload, 'day')
  const expectedDaily = ((1.05 / 1.078) - 1) * 100

  assert.ok(Math.abs(stats.headlineReturn - expectedDaily) < 0.001)
  assert.equal(stats.hasBenchmark, false)
  assert.equal(stats.excessReturn, null)
  assert.equal(stats.currentWinStreak, 0)
  assert.equal(stats.currentLossStreak, 2)
  assert.equal(stats.latestNav, 1.05)
  assert.ok(stats.personaBadges.some((b) => b.label === '深幅回调日'))
})

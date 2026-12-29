'use strict'

const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const DEFAULT_INPUT = 'C:\\Users\\TJSwo\\Desktop\\走势文件.txt'
const DEFAULT_OUTPUT = path.join(ROOT, 'public', 'static', 'xingheStrategyData.json')

const STRATEGY_PRESETS = {
    xinghe: {
        strategyId: 'xinghe',
        name: '星河策略',
        shortName: '星河',
        capital: 1000000,
        rebalanceTime: '14:50',
        slippageRate: 0.001,
        takeProfitRate: 0.09,
        holdCount: 10,
        holdThreshold: 3,
        holdingMethod: 'equal_weight',
        overrideLatestHoldings: [
            '厦门空港(600897.SH)',
            '开普检测(003008.SZ)',
            '吉林高速(601518.SH)',
            '苏州龙杰(603332.SH)',
            '研奥股份(300923.SZ)',
            '丽臣实业(001218.SZ)',
            '海森药业(001367.SZ)',
            '绿茵生态(002887.SZ)',
            '戎美股份(301088.SZ)',
            '密封科技(301020.SZ)'
        ]
    },
    beixing: {
        strategyId: 'beixing',
        name: '北星策略',
        shortName: '北星',
        capital: 1000000,
        rebalanceTime: '14:50',
        slippageRate: 0.001,
        takeProfitRate: 0.28,
        holdCount: 10,
        holdThreshold: 3,
        holdingMethod: 'equal_weight'
    },
    hongxing: {
        strategyId: 'hongxing',
        name: '红星策略',
        shortName: '红星',
        capital: 1000000,
        rebalanceTime: '14:50',
        rebalanceSchedule: 'weekly',
        slippageRate: 0.001,
        takeProfitRate: 0.09,
        holdCount: 10,
        holdThreshold: 3,
        holdingMethod: 'equal_weight'
    }
}

function parseArgs(argv) {
    const result = {}
    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i]
        if (arg.startsWith('--')) {
            const key = arg.slice(2)
            const next = argv[i + 1]
            if (next && !next.startsWith('--')) {
                result[key] = next
                i += 1
            } else {
                result[key] = true
            }
        }
    }
    return result
}

function round(value, digits = 6) {
    const num = Number(value)
    if (!Number.isFinite(num)) return null
    const factor = 10 ** digits
    return Math.round((num + Number.EPSILON) * factor) / factor
}

function normalizeSecurity(raw) {
    const text = String(raw || '').trim()
    const match = text.match(/^(.+?)\((\d{6})\.(SH|SZ|BJ)\)$/i)
    if (!match) return null
    const name = match[1].trim()
    const code = match[2]
    const exchange = match[3].toUpperCase()
    return {
        code,
        fullCode: `${exchange.toLowerCase()}${code}`,
        name
    }
}

function parseTimelines(filePath) {
    const raw = fs.readFileSync(filePath, 'utf8').trim()
    const jsonText = raw.replace(/^timelines\s*=\s*/i, '').replace(/;\s*$/, '')
    const parsed = JSON.parse(jsonText)
    if (!Array.isArray(parsed) || !parsed.length) {
        throw new Error('走势文件中未解析到有效的 timelines 数组')
    }
    return parsed
        .filter(row => row && /^\d{4}-\d{2}-\d{2}$/.test(String(row.trade_date || '')) && Number.isFinite(Number(row.equity)) && Number(row.equity) > 0)
        .sort((a, b) => String(a.trade_date).localeCompare(String(b.trade_date)))
}

function buildHoldings(rawList) {
    const parsed = (Array.isArray(rawList) ? rawList : []).map(normalizeSecurity).filter(Boolean)
    if (!parsed.length) return []
    const weight = round(1 / parsed.length, 6)
    return parsed.map(item => ({ ...item, weight }))
}

function main() {
    const args = parseArgs(process.argv.slice(2))
    const strategyId = String(args.id || 'xinghe').trim()
    const preset = STRATEGY_PRESETS[strategyId] || {
        strategyId,
        name: String(args.name || strategyId),
        shortName: String(args.shortName || args.name || strategyId),
        capital: 1000000,
        rebalanceTime: '14:50',
        slippageRate: 0.001,
        takeProfitRate: 0.09,
        holdCount: 10,
        holdThreshold: 3,
        holdingMethod: 'equal_weight',
        overrideLatestHoldings: [
            '厦门空港(600897.SH)',
            '开普检测(003008.SZ)',
            '吉林高速(601518.SH)',
            '苏州龙杰(603332.SH)',
            '研奥股份(300923.SZ)',
            '丽臣实业(001218.SZ)',
            '海森药业(001367.SZ)',
            '绿茵生态(002887.SZ)',
            '戎美股份(301088.SZ)',
            '密封科技(301020.SZ)'
        ]
    }

    const inputPath = path.resolve(String(args.input || DEFAULT_INPUT))
    const outputPath = path.resolve(String(args.output || DEFAULT_OUTPUT))
    const timelines = parseTimelines(inputPath)
    const capital = preset.capital

    const dateList = timelines.map(row => row.trade_date)
    const strategyData = timelines.map(row => round(Number(row.equity) / capital, 6))
    const dailyReturnData = timelines.map(row => round(row.time_return, 6))
    const drawdownData = timelines.map(row => round(row.drawdown, 6))
    const turnoverData = timelines.map(row => round(row.turnover, 6))

    const latest = timelines[timelines.length - 1]
    const latestHoldings = buildHoldings(preset.overrideLatestHoldings || latest.hold_securities)

    const output = {
        strategyId: preset.strategyId,
        name: preset.name,
        shortName: preset.shortName,
        capital,
        rebalanceTime: preset.rebalanceTime,
        rebalanceSchedule: preset.rebalanceSchedule || 'daily',
        slippageRate: preset.slippageRate,
        takeProfitRate: preset.takeProfitRate,
        holdCount: preset.holdCount,
        holdThreshold: preset.holdThreshold,
        holdingMethod: preset.holdingMethod,
        source: path.basename(inputPath),
        startDate: dateList[0],
        endDate: dateList[dateList.length - 1],
        recordCount: dateList.length,
        dateList,
        strategyData,
        dailyReturnData,
        drawdownData,
        turnoverData,
        latestDate: latest.trade_date,
        latestStrategyIndexValue: strategyData[strategyData.length - 1],
        latestStrategyAmount: round(Number(latest.equity), 2),
        latestDailyReturn: round(latest.time_return, 6),
        latestDrawdown: round(latest.drawdown, 6),
        latestTurnover: round(latest.turnover, 6),
        latestHoldings,
        latestClosingHoldings: latestHoldings,
        generatedAt: new Date().toISOString()
    }

    fs.mkdirSync(path.dirname(outputPath), { recursive: true })
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8')
    console.log(`Generated ${outputPath}: ${output.recordCount} rows (${output.startDate} ~ ${output.endDate}), ${latestHoldings.length} latest holdings`)
}

main()

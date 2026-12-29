'use strict'

const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const ENV_ID = process.env.TCB_ENV_ID || 'xkdn-9g0lbgfyc7310777'
const BASE_COLLECTION = 'watch_strategy_base'
const HOLDING_COLLECTION = 'watch_strategy_holdings'
const REALTIME_COLLECTION = 'watch_strategy_realtime'
const SERIES_CHUNK_SIZE = 100
const ROOT = path.resolve(__dirname, '..')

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

function runCommand(tableName, commandType, command) {
    const payload = JSON.stringify([
        {
            TableName: tableName,
            CommandType: commandType,
            Command: JSON.stringify(command)
        }
    ])
    const escapedPayload = payload.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/'/g, "''")
    const shellCommand = `$cmd='${escapedPayload}'; tcb db nosql execute -e ${ENV_ID} --json --command $cmd`

    const result = spawnSync(
        process.platform === 'win32' ? 'powershell.exe' : 'sh',
        process.platform === 'win32' ? ['-NoProfile', '-Command', shellCommand] : ['-lc', shellCommand],
        { cwd: ROOT, stdio: 'inherit', shell: false }
    )

    if (result.status !== 0) {
        throw new Error(`CloudBase command failed with status ${result.status}`)
    }
}

function ensureCollection(tableName) {
    try {
        runCommand(tableName, 'INSERT', {
            insert: tableName,
            documents: [{ _id: '__init__', createdAt: new Date().toISOString() }]
        })
    } catch (error) {
        console.warn(`Collection bootstrap skipped (${tableName}): ${error.message}`)
    }
}

function cleanupCollectionMarker(tableName) {
    try {
        runCommand(tableName, 'DELETE', {
            delete: tableName,
            deletes: [{ q: { _id: '__init__' }, limit: 1 }]
        })
    } catch (error) {
        console.warn(`Collection marker cleanup skipped (${tableName}): ${error.message}`)
    }
}

function buildBaseDoc(data) {
    return {
        _id: data.strategyId,
        strategyId: data.strategyId,
        name: data.name,
        shortName: data.shortName,
        capital: data.capital || 1000000,
        dateList: [],
        strategyData: [],
        dailyReturnData: [],
        drawdownData: [],
        turnoverData: [],
        latestDate: data.latestDate,
        latestStrategyIndexValue: data.latestStrategyIndexValue,
        latestStrategyAmount: data.latestStrategyAmount,
        latestDailyReturn: data.latestDailyReturn,
        latestDrawdown: data.latestDrawdown,
        latestTurnover: data.latestTurnover,
        latestHoldings: Array.isArray(data.latestHoldings) ? data.latestHoldings : [],
        latestClosingHoldings: Array.isArray(data.latestClosingHoldings) ? data.latestClosingHoldings : [],
        holdingsAsOf: data.latestDate,
        rebalanceTime: data.rebalanceTime || '14:50',
        slippageRate: data.slippageRate ?? 0.001,
        takeProfitRate: data.takeProfitRate ?? 0.09,
        holdCount: data.holdCount ?? 10,
        holdThreshold: data.holdThreshold ?? 3,
        holdingMethod: data.holdingMethod || 'equal_weight',
        source: data.source || 'static-seed',
        seededAt: new Date().toISOString()
    }
}

function main() {
    const args = parseArgs(process.argv.slice(2))
    const id = String(args.id || 'xinghe').trim()
    const dataFile = path.resolve(String(args.file || path.join(ROOT, 'public', 'static', `${id}StrategyData.json`)))
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
    const strategyId = String(data.strategyId || id)

    ensureCollection(BASE_COLLECTION)
    ensureCollection(HOLDING_COLLECTION)
    ensureCollection(REALTIME_COLLECTION)

    runCommand(BASE_COLLECTION, 'UPDATE', {
        update: BASE_COLLECTION,
        updates: [
            {
                q: { _id: strategyId },
                u: { $set: buildBaseDoc(data) },
                upsert: true
            }
        ]
    })

    for (let start = 0; start < data.dateList.length; start += SERIES_CHUNK_SIZE) {
        const end = Math.min(start + SERIES_CHUNK_SIZE, data.dateList.length)
        runCommand(BASE_COLLECTION, 'UPDATE', {
            update: BASE_COLLECTION,
            updates: [
                {
                    q: { _id: strategyId },
                    u: {
                        $push: {
                            dateList: { $each: data.dateList.slice(start, end) },
                            strategyData: { $each: data.strategyData.slice(start, end) },
                            dailyReturnData: { $each: data.dailyReturnData.slice(start, end) },
                            drawdownData: { $each: data.drawdownData.slice(start, end) },
                            turnoverData: { $each: data.turnoverData.slice(start, end) }
                        }
                    }
                }
            ]
        })
        console.log(`Seeded ${strategyId} base series ${end}/${data.dateList.length}`)
    }

    if (data.latestDate && Array.isArray(data.latestHoldings) && data.latestHoldings.length) {
        const compactDate = String(data.latestDate).replace(/-/g, '')
        const holdingDocId = `${strategyId}_${data.latestDate}`
        runCommand(HOLDING_COLLECTION, 'UPDATE', {
            update: HOLDING_COLLECTION,
            updates: [
                {
                    q: { _id: holdingDocId },
                    u: {
                        $set: {
                            _id: holdingDocId,
                            strategyId,
                            tradeDate: data.latestDate,
                            recordDate: compactDate,
                            holdings: data.latestHoldings,
                            source: 'seed-baseline',
                            updatedAt: new Date().toISOString()
                        }
                    },
                    upsert: true
                }
            ]
        })
        console.log(`Seeded ${strategyId} initial holdings doc ${holdingDocId} (${data.latestHoldings.length} stocks)`)
    }

    cleanupCollectionMarker(BASE_COLLECTION)
    cleanupCollectionMarker(HOLDING_COLLECTION)
    cleanupCollectionMarker(REALTIME_COLLECTION)
}

main()

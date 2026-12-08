'use strict'

const tcb = require('@cloudbase/node-sdk')

const app = tcb.init()
const db = app.database()
const TIME_ZONE = 'Asia/Shanghai'
const DATE = /^\d{4}-\d{2}-\d{2}$/
const NDX = 'usNDX'
const TENCENT = 'https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get'
const SGE = 'https://www.sge.com.cn/graph/Dailyhq'
const CACHE_TTL = 5 * 60 * 1000
const cache = new Map()

async function fetchJson(url, options = {}) {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`行情请求失败，HTTP ${response.status}`)
    return response.json()
}

function parseCloses(rows) {
    const closes = new Map()
    for (const row of rows ?? []) {
        if (!Array.isArray(row) || !DATE.test(row[0])) continue
        const close = Number(row[2])
        if (Number.isFinite(close) && close > 0) closes.set(row[0], close)
    }
    if (!closes.size) throw new Error('行情源未返回有效收盘数据')
    return [...closes].sort(([a], [b]) => a.localeCompare(b))
}

async function fetchNdx(start = '', end = '', count = 640) {
    const query = new URLSearchParams({ param: `${NDX},day,${start},${end},${count},qfq` })
    const response = await fetchJson(`${TENCENT}?${query}`)
    if (response.code !== 0) throw new Error('腾讯纳斯达克100日线请求失败')
    return parseCloses(response.data?.[NDX]?.day)
}

async function loadNdx(today) {
    const benchmark = await db.collection('benchmark_hs300_daily').doc('sh000300').get()
    const document = Array.isArray(benchmark.data) ? benchmark.data[0] : benchmark.data
    const domesticDates = document?.dateList?.filter(date => DATE.test(date) && date <= today) ?? []
    if (!domesticDates.length) throw new Error('国内估值交易日尚未就绪')

    const latest = await fetchNdx('', '', 10)
    const windows = []
    const firstYear = Number(domesticDates[0].slice(0, 4)) - 1
    for (let year = firstYear; `${year}-01-01` < latest[0][0]; year += 2) {
        const start = `${year}-01-01`
        const end = year + 2 <= Number(today.slice(0, 4)) ? `${year + 2}-01-01` : today
        windows.push(fetchNdx(start, end).then(rows => rows.filter(([date]) => date >= start && date < end)))
    }
    const closes = new Map([...(await Promise.all(windows)).flat(), ...latest])
    const rows = [...closes].sort(([a], [b]) => a.localeCompare(b))
    return alignNdxToDomesticDates(domesticDates, rows)
}

function alignNdxToDomesticDates(domesticDates, ndxCloses) {
    let closeIndex = -1
    return domesticDates.flatMap(date => {
        // A US trade date's close becomes available the following Beijing morning.
        while (closeIndex + 1 < ndxCloses.length && ndxCloses[closeIndex + 1][0] < date) closeIndex++
        return closeIndex >= 0 ? [[date, ndxCloses[closeIndex][1]]] : []
    })
}

async function loadGold(today, time) {
    const response = await fetchJson(SGE, {
        method: 'POST',
        body: new URLSearchParams({ instid: 'Au99.99' })
    })
    return parseCloses(response.time).filter(([date]) => date < today || (date === today && time >= '15:30'))
}

function getCachedRows(id, today, time) {
    const key = `${id}-${id === 'gold_spot' && time >= '15:30' ? 'after-close' : 'daily'}`
    const existing = cache.get(key)
    if (existing?.today === today && existing.expiresAt > Date.now()) return existing.rows

    const rows = id === 'nasdaq100' ? loadNdx(today) : loadGold(today, time)
    cache.set(key, { today, expiresAt: Date.now() + CACHE_TTL, rows })
    rows.catch(() => {
        if (cache.get(key)?.rows === rows) cache.delete(key)
    })
    return rows
}

exports.main = async (event = {}) => {
    if (!app.auth().getUserInfo()?.uid) return { success: false, code: 401, message: '请先登录' }

    const id = event.strategyId
    if (id !== 'nasdaq100' && id !== 'gold_spot') return { success: false, message: '未知的组合标的' }

    try {
        const now = new Date()
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE }).format(now)
        const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' }).format(now)
        const rows = await getCachedRows(id, today, time)
        if (!rows.length) return { success: false, message: '标的历史日线尚未就绪' }

        return {
            success: true,
            data: {
                dateList: rows.map(([date]) => date),
                strategyData: rows.map(([, close]) => close),
                latestDate: rows.at(-1)[0]
            }
        }
    } catch (error) {
        console.error('getPortfolioMarketData failed:', id, error.message)
        return { success: false, message: '标的历史日线读取失败' }
    }
}

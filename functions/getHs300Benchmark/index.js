'use strict'

const tcb = require('@cloudbase/node-sdk')

const db = tcb.init().database()
const COLLECTION = 'benchmark_hs300_daily'
const CODE = 'sh000300'
const SOURCE = 'tencent-newfqkline-sh000300'
const FIRST_YEAR = 2005
const TIME_ZONE = 'Asia/Shanghai'
const URL = 'https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get'

function firstDocument(result) {
    return Array.isArray(result.data) ? result.data[0] : result.data
}

function validDocument(document) {
    return document?.source === SOURCE
        && Array.isArray(document.dateList) && document.dateList.length > 0
        && Array.isArray(document.valueData) && document.dateList.length === document.valueData.length
}

async function readBenchmark(database) {
    const result = await database.collection(COLLECTION).doc(CODE).get()
    return firstDocument(result)
}

async function fetchCloses(start = '', end = '', count = 640) {
    const query = new URLSearchParams({ param: `${CODE},day,${start},${end},${count},qfq` })
    const response = await fetch(`${URL}?${query}`, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`腾讯日线请求失败，HTTP ${response.status}`)

    const data = await response.json()
    const rows = data.data?.[CODE]?.day
    if (data.code !== 0 || !Array.isArray(rows) || !rows.length) {
        throw new Error('腾讯未返回沪深300日线')
    }

    return rows.map(([date, , rawClose]) => {
        const close = Number(rawClose)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(close) || close <= 0) {
            throw new Error('腾讯沪深300日线包含无效记录')
        }
        return [date, close]
    })
}

async function fetchHistory(today, latest) {
    const rows = []
    const currentYear = Number(today.slice(0, 4))

    for (let year = FIRST_YEAR; year <= currentYear; year += 2) {
        const start = `${year}-01-01`
        const end = year + 2 <= currentYear ? `${year + 2}-01-01` : today
        if (start >= end || start >= latest[0][0]) break

        const period = (await fetchCloses(start, end)).filter(([date]) => date >= start && date < end)
        if (!period.length) throw new Error(`沪深300历史日线缺少 ${start} 至 ${end}`)
        rows.push(...period)
    }

    return [...rows, ...latest]
}

async function syncBenchmark() {
    const now = new Date()
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE }).format(now)
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' }).format(now)
    if (time < '15:02') return { success: true, status: 'before-close-window' }

    const calendar = firstDocument(await db.collection('market_trading_calendars').doc(`sse-${today.slice(0, 4)}`).get())
    const tradingDay = calendar?.dates?.find(row => row.date === today)?.isOpen
    if (typeof tradingDay !== 'boolean') throw new Error(`缺少 ${today} 的交易日历`)
    if (!tradingDay) return { success: true, status: 'market-closed' }

    const existing = await readBenchmark(db)
    if (validDocument(existing) && existing.dateList.at(-1) === today) {
        return { success: true, status: 'current', latestDate: today }
    }

    const latest = (await fetchCloses('', '', 10)).filter(([date]) => date <= today)
    if (latest.at(-1)?.[0] !== today) throw new Error(`腾讯尚未返回 ${today} 的沪深300收盘日线`)
    const overlaps = validDocument(existing) && existing.dateList.at(-1) >= latest[0][0]
    const rows = overlaps ? latest : await fetchHistory(today, latest)

    await db.runTransaction(async transaction => {
        const current = await readBenchmark(transaction)
        if (validDocument(current) && current.dateList.at(-1) >= today) return
        const byDate = new Map(validDocument(current) ? current.dateList.map((date, index) => [date, current.valueData[index]]) : [])
        for (const [date, close] of rows) byDate.set(date, close)
        const dateList = [...byDate.keys()].sort()
        await transaction.collection(COLLECTION).doc(CODE).set({
            code: CODE,
            source: SOURCE,
            dateList,
            valueData: dateList.map(date => byDate.get(date))
        })
    })

    return { success: true, status: 'updated', latestDate: today }
}

exports.main = async (event = {}) => {
    try {
        if (event.Type === 'Timer' && event.TriggerName === 'syncHs300AfterClose') return await syncBenchmark()
        const document = await readBenchmark(db)
        if (!validDocument(document)) return { success: false, message: '沪深300日线尚未就绪' }
        return { success: true, data: { dateList: document.dateList, valueData: document.valueData } }
    } catch (error) {
        console.error('getHs300Benchmark failed:', error.message)
        return { success: false, message: error.message }
    }
}

'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const source = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8')

function createFunction({ uid = 'user', domesticDates = [], getRows }) {
    let now = '2026-01-06T08:00:00Z'
    class TestDate extends Date {
        constructor() { super(now) }
        static now() { return Date.parse(now) }
    }

    const app = {
        auth: () => ({ getUserInfo: () => ({ uid }) }),
        database: () => ({
            collection: name => {
                assert.equal(name, 'benchmark_hs300_daily')
                return { doc: id => {
                    assert.equal(id, 'sh000300')
                    return { get: async () => ({ data: [{ dateList: domesticDates }] }) }
                } }
            }
        })
    }
    const context = {
        exports: {},
        require: () => ({ init: () => app }),
        Date: TestDate,
        URLSearchParams,
        AbortSignal,
        console: { error: () => {} },
        fetch: async (url, options) => ({ ok: true, json: () => getRows(url, options) })
    }
    vm.runInNewContext(source, context)
    return {
        run: async strategyId => JSON.parse(JSON.stringify(await context.exports.main({ strategyId }))),
        setTime: value => { now = value }
    }
}

test('NDX uses the last already closed US session, including around US and domestic holidays', async () => {
    const { run } = createFunction({
        domesticDates: ['2025-12-31', '2026-01-05', '2026-01-06', '2026-01-07'],
        getRows: () => ({ code: 0, data: { usNDX: { day: [
            ['2025-12-30', 100, 101],
            ['2025-12-31', 101, 102],
            ['2026-01-02', 102, 103],
            ['2026-01-06', 103, 104]
        ] } } })
    })
    assert.deepEqual(await run('nasdaq100'), {
        success: true,
        data: {
            dateList: ['2025-12-31', '2026-01-05', '2026-01-06'],
            strategyData: [101, 103, 103],
            latestDate: '2026-01-06'
        }
    })
})

test('spot gold uses the SGE close and refreshes after the close window', async () => {
    const { run, setTime } = createFunction({ getRows: (url, options) => {
        assert.equal(url, 'https://www.sge.com.cn/graph/Dailyhq')
        assert.equal(options.method, 'POST')
        assert.equal(options.body.get('instid'), 'Au99.99')
        return { time: [['2026-01-05', 760, 764], ['2026-01-06', 763, 768], ['2026-01-07', 769, 770]] }
    } })
    setTime('2026-01-06T07:29:00Z')
    assert.deepEqual((await run('gold_spot')).data.strategyData, [764])
    setTime('2026-01-06T07:31:00Z')
    assert.deepEqual((await run('gold_spot')).data.strategyData, [764, 768])
})

test('public requests require login and unsupported IDs return no data', async () => {
    assert.equal((await createFunction({ uid: '' }).run('gold_spot')).code, 401)
    assert.equal((await createFunction({}).run('unknown')).success, false)
})

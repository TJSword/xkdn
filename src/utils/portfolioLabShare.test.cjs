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
const share = loadTsModule(path.join(__dirname, 'portfolioLabShare.ts'), request => {
    if (request === '@/utils/portfolioLabEngine') return engine
    if (request === '@/utils/strategyMetrics') return strategyMetrics
    return require(request)
})

test('round-trips full portfolio share payload with Chinese name/note, leverage, time rebalance, and custom_start', () => {
    const config = engine.normalizePortfolioConfig({
        items: [
            { id: 'all_weather', selected: true, weight: 30, conservativeFactor: 0.85 },
            { id: 'bonds', selected: true, weight: 50, conservativeFactor: 0.65 },
            { id: 'gold_spot', selected: true, weight: 20, conservativeFactor: 0.9 }
        ],
        rebalance: { mode: 'time', threshold: 30, intervalMonths: 6 },
        leverage: { enabled: true, multiplier: 2.0, financingRate: 2.8 },
        dateRange: { mode: 'custom_start', startDate: '2022-08-01', endDate: '' },
        mcYears: 3
    })

    const token = share.encodePortfolioShareToken({
        name: '稳健核心·增强版',
        note: '适合震荡市长期持有，每半年再平衡。',
        config
    })

    assert.match(token, /^[A-Za-z0-9_-]+$/)
    const decoded = share.decodePortfolioShareToken(token)
    assert.equal(decoded.ok, true)
    assert.equal(decoded.payload.name, '稳健核心·增强版')
    assert.equal(decoded.payload.note, '适合震荡市长期持有，每半年再平衡。')
    assert.deepEqual(decoded.payload.config.rebalance, {
        mode: 'time',
        threshold: 30,
        intervalMonths: 6
    })
    assert.deepEqual(decoded.payload.config.leverage, {
        enabled: true,
        multiplier: 2,
        financingRate: 2.8
    })
    assert.deepEqual(decoded.payload.config.dateRange, {
        mode: 'custom_start',
        startDate: '2022-08-01',
        endDate: ''
    })
    assert.equal(decoded.payload.config.mcYears, 3)

    const aw = decoded.payload.config.items.find(i => i.id === 'all_weather')
    const bonds = decoded.payload.config.items.find(i => i.id === 'bonds')
    const gold = decoded.payload.config.items.find(i => i.id === 'gold_spot')
    const micro = decoded.payload.config.items.find(i => i.id === 'micro_cap')
    assert.deepEqual(aw, { id: 'all_weather', selected: true, weight: 30, conservativeFactor: 0.85 })
    assert.deepEqual(bonds, { id: 'bonds', selected: true, weight: 50, conservativeFactor: 0.65 })
    assert.deepEqual(gold, { id: 'gold_spot', selected: true, weight: 20, conservativeFactor: 0.9 })
    assert.equal(micro.selected, false)
    assert.equal(micro.weight, 0)
})

test('omits default fields for compact default portfolio tokens and supports fixed dates', () => {
    const defaultConfig = engine.createDefaultPortfolioConfig()
    const token = share.encodePortfolioShareToken({ config: defaultConfig })
    assert.ok(token.length < 300, `expected compact token < 300 chars, got ${token.length}`)

    const decoded = share.decodePortfolioShareToken([token])
    assert.equal(decoded.ok, true)
    assert.equal(decoded.payload.name, '')
    assert.equal(decoded.payload.note, '')
    assert.equal(
        engine.arePortfolioConfigsEqual(decoded.payload.config, defaultConfig, '2020-01-01', '2026-01-01'),
        true
    )

    const fixedConfig = engine.normalizePortfolioConfig({
        ...defaultConfig,
        dateRange: { mode: 'fixed', startDate: '2021-01-04', endDate: '2024-12-31' }
    })
    const fixedDecoded = share.decodePortfolioShareToken(share.encodePortfolioShareToken({ config: fixedConfig }))
    assert.equal(fixedDecoded.ok, true)
    assert.deepEqual(fixedDecoded.payload.config.dateRange, {
        mode: 'fixed',
        startDate: '2021-01-04',
        endDate: '2024-12-31'
    })
})

test('decodes tokens containing full strategy IDs', () => {
    const rawJson = JSON.stringify({
        v: 1,
        n: '兼容测试',
        s: [
            ['all_weather', 40],
            ['bonds', 60]
        ]
    })
    const token = Buffer.from(rawJson, 'utf8').toString('base64url')
    const decoded = share.decodePortfolioShareToken(token)
    assert.equal(decoded.ok, true)
    assert.equal(decoded.payload.name, '兼容测试')
    assert.equal(decoded.payload.config.items.find(i => i.id === 'all_weather').weight, 40)
    assert.equal(decoded.payload.config.items.find(i => i.id === 'bonds').weight, 60)
})

test('rejects invalid weights on encode and malformed tokens on decode', () => {
    const badConfig = engine.normalizePortfolioConfig({
        items: [{ id: 'bonds', selected: true, weight: 80, conservativeFactor: 0.6 }]
    })
    assert.throws(() => share.encodePortfolioShareToken({ config: badConfig }))

    const makeToken = obj => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url')
    const invalidTokens = [
        '',
        '   ',
        'a'.repeat(4097),
        '***not-base64***',
        Buffer.from('not json', 'utf8').toString('base64url'),
        makeToken({ v: 2, s: [['bd', 100]] }),
        makeToken({ v: 1, s: [] }),
        makeToken({ v: 1, s: [['bd', 70]] }),
        makeToken({ v: 1, s: [['unknown', 100]] }),
        null
    ]

    for (const bad of invalidTokens) {
        assert.equal(share.decodePortfolioShareToken(bad).ok, false)
    }
})

test('buildPortfolioShareUrl resolves hash route cleanly under root and subpath', () => {
    assert.equal(
        share.buildPortfolioShareUrl(
            '#/portfolio-analysis?share=abc123',
            'https://hyys.pro',
            '/'
        ),
        'https://hyys.pro/#/portfolio-analysis?share=abc123'
    )
    assert.equal(
        share.buildPortfolioShareUrl(
            '#/portfolio-analysis?share=abc123',
            'https://example.com',
            '/app/index.html'
        ),
        'https://example.com/app/index.html#/portfolio-analysis?share=abc123'
    )
    assert.equal(
        share.buildPortfolioShareUrl('#/p/k8m3x9p', 'https://hyys.pro', '/'),
        'https://hyys.pro/#/p/k8m3x9p'
    )
    assert.equal(share.isValidShareCode('k8m3x9p'), true)
    assert.equal(share.isValidShareCode('K8M3_x-9'), true)
    assert.equal(share.isValidShareCode('ab'), false)
    assert.equal(share.isValidShareCode('bad!code'), false)
    assert.equal(share.isValidShareCode(null), false)
})

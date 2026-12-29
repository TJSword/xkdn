const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function loadRightsWeights() {
    const filePath = path.join(__dirname, 'rightsWeights.ts')
    const source = fs.readFileSync(filePath, 'utf8')
    const compiled = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022
        }
    }).outputText

    const mod = { exports: {} }
    vm.runInThisContext(
        `(function(module, exports) {\n${compiled}\n})`,
        { filename: 'rightsWeights.ts' }
    )(mod, mod.exports)
    return mod.exports
}

const {
    normalizeRightsStockCode,
    extractRightsRealtimeWeightSources,
    mergeRightsPortfolioWeights
} = loadRightsWeights()

test('closingHoldings takes precedence over activeHoldings and latestClosingHoldings', () => {
    const portfolio = [
        { stockCode: '600368', stockName: '五洲交通', weight: 0.25 },
        { stockCode: '301631', stockName: '壹连科技', weight: 0.25 },
        { stockCode: '688372', stockName: '伟测科技', weight: 0.25 },
        { stockCode: '603043', stockName: '广州酒家', weight: 0.25 }
    ]
    const payload = {
        hasHoldingsAccess: true,
        closingHoldings: [
            { code: 'sh600368', weight: 0.2368 },
            { code: 'sz301631', weight: 0.2291 },
            { code: 'sh688372', weight: 0.2702 },
            { code: 'sh603043', weight: 0.2639 }
        ],
        activeHoldings: [
            { code: '600368', weight: 0.25 },
            { code: '301631', weight: 0.25 },
            { code: '688372', weight: 0.25 },
            { code: '603043', weight: 0.25 }
        ]
    }
    const latestClosingHoldings = [
        { code: '600368', weight: 0.2351 },
        { code: '301631', weight: 0.2283 },
        { code: '688372', weight: 0.2713 },
        { code: '603043', weight: 0.2653 }
    ]

    const sources = extractRightsRealtimeWeightSources(payload)
    const merged = mergeRightsPortfolioWeights(portfolio, [...sources, latestClosingHoldings])

    assert.deepEqual(
        merged.map(item => item.weight),
        [0.2368, 0.2291, 0.2702, 0.2639]
    )
})

test('falls back to activeHoldings when closingHoldings is empty or incomplete', () => {
    const portfolio = [
        { stockCode: '600368', weight: 0.25 },
        { stockCode: '301631', weight: 0.25 }
    ]
    const sources = extractRightsRealtimeWeightSources({
        closingHoldings: [{ code: '600368', weight: 0.52 }],
        activeHoldings: [
            { code: '600368', weight: 0.48 },
            { code: '301631', weight: 0.52 }
        ]
    })

    const merged = mergeRightsPortfolioWeights(portfolio, sources)
    assert.deepEqual(merged.map(item => item.weight), [0.48, 0.52])
})

test('falls back to latestClosingHoldings when realtime payload is unavailable', () => {
    const portfolio = [
        { stockCode: '600368', weight: 0.25 },
        { stockCode: '301631', weight: 0.25 }
    ]
    const latestClosingHoldings = [
        { code: '301631', weight: 0.41 },
        { code: '600368', weight: 0.59 }
    ]

    const merged = mergeRightsPortfolioWeights(portfolio, [
        ...extractRightsRealtimeWeightSources(null),
        latestClosingHoldings
    ])
    assert.deepEqual(merged.map(item => item.weight), [0.59, 0.41])
})

test('mismatched stock codes do not overwrite portfolio target weights', () => {
    const portfolio = [
        { stockCode: '600368', weight: 0.25 },
        { stockCode: '301631', weight: 0.25 }
    ]
    const staleClosing = [
        { code: '600368', weight: 0.49 },
        { code: '688372', weight: 0.51 }
    ]

    const merged = mergeRightsPortfolioWeights(portfolio, [staleClosing])
    assert.deepEqual(merged.map(item => item.weight), [0.25, 0.25])
})

test('returns empty sources when hasHoldingsAccess is false and normalizes stock codes', () => {
    assert.equal(normalizeRightsStockCode('sh600368'), '600368')
    assert.equal(normalizeRightsStockCode(' 368 '), '000368')
    assert.deepEqual(
        extractRightsRealtimeWeightSources({
            hasHoldingsAccess: false,
            closingHoldings: [{ code: '600368', weight: 1 }]
        }),
        []
    )
})

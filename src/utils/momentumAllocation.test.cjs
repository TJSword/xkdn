const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function loadMomentumAllocation() {
    const filePath = path.join(__dirname, 'momentumAllocation.ts')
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
        { filename: 'momentumAllocation.ts' }
    )(mod, mod.exports)
    return mod.exports
}

const { calculateMomentumAllocation } = loadMomentumAllocation()

test('single-holding ETF allocation maximizes lots within total funds', () => {
    const result = calculateMomentumAllocation(
        [{ code: '159263', name: '价值ETF易方达', weight: 1, price: 1.137 }],
        50000
    )
    assert.equal(result.rows.length, 1)
    assert.equal(result.rows[0].lots, 439)
    assert.equal(result.rows[0].shares, 43900)
    assert.ok(result.totalPlanned <= 50000)
    assert.ok(result.utilization > 0.998)
})

test('dual-holding ETF allocation matches target weights accurately', () => {
    const result = calculateMomentumAllocation(
        [
            { code: '159263', name: '价值ETF易方达', weight: 0.6218, price: 1.137 },
            { code: '562530', name: '中证1000价值ETF华夏', weight: 0.3782, price: 1.235 }
        ],
        50000
    )
    assert.equal(result.rows.length, 2)
    assert.ok(result.totalPlanned <= 50000)
    assert.ok(result.utilization > 0.995)
    assert.ok(Math.abs(result.rows[0].actualWeight - 0.6218) < 0.005)
    assert.ok(Math.abs(result.rows[1].actualWeight - 0.3782) < 0.005)
    assert.equal(result.rows[0].shares, result.rows[0].lots * 100)
    assert.equal(result.rows[1].shares, result.rows[1].lots * 100)
})

test('small-capital multi-holding skips topping up cheap ETF if it overshoots target weight', () => {
    const result = calculateMomentumAllocation(
        [
            { code: '518850', name: '黄金ETF华夏', weight: 0.62, price: 7.559 },
            { code: '159263', name: '价值ETF易方达', weight: 0.38, price: 1.137 }
        ],
        2000
    )
    const goldRow = result.rows.find(r => r.code === '518850')
    const valRow = result.rows.find(r => r.code === '159263')
    assert.equal(goldRow.lots, 1)
    assert.ok(valRow.actualWeight <= 0.41)
    assert.ok(result.totalPlanned <= 2000)
})

test('invalid funds or missing prices fail safely', () => {
    assert.deepEqual(
        calculateMomentumAllocation([{ code: '159263', name: 'A', weight: 1, price: 1.1 }], 0),
        { rows: [], totalPlanned: 0, remaining: 0, utilization: 0 }
    )
    assert.deepEqual(
        calculateMomentumAllocation([{ code: '159263', name: 'A', weight: 1, price: 0 }], 10000),
        { rows: [], totalPlanned: 0, remaining: 10000, utilization: 0 }
    )
})

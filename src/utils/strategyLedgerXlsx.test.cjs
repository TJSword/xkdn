'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadStrategyLedgerXlsx() {
    const codecSrc = fs.readFileSync(path.join(__dirname, 'ledgerXlsxCodec.ts'), 'utf8')
    const codecOut = ts.transpileModule(codecSrc, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
    }).outputText
    const codecMod = { exports: {} }
    new Function('require', 'module', 'exports', codecOut)(require, codecMod, codecMod.exports)

    const targetSrc = fs.readFileSync(path.join(__dirname, 'strategyLedgerXlsx.ts'), 'utf8')
    const targetOut = ts.transpileModule(targetSrc, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
    }).outputText
    const targetMod = { exports: {} }
    const customRequire = id => (id === './ledgerXlsxCodec' ? codecMod.exports : require(id))
    new Function('require', 'module', 'exports', targetOut)(customRequire, targetMod, targetMod.exports)
    return targetMod.exports
}

const { parseManagedStrategyWorkbook, normalizeSpreadsheetDate } = loadStrategyLedgerXlsx()

test('normalizeSpreadsheetDate handles serial numbers and slash formats', () => {
    assert.equal(normalizeSpreadsheetDate('2026/2/4'), '2026-02-04')
    assert.equal(normalizeSpreadsheetDate('2026-12-30'), '2026-12-30')
    assert.equal(normalizeSpreadsheetDate(''), '')
    assert.equal(normalizeSpreadsheetDate(46057), '2026-02-04')
})

test('parseManagedStrategyWorkbook parses master, skips dashboard/intro, extracts cashflows and detects mismatch', () => {
    const sheets = [
        { name: '综合看板', rows: [['ID', '总资产']] },
        {
            name: '惊鸿策略净值',
            rows: [
                ['日期', '期末总金额', '期初总金额', '当日现金流', '备注', '净值', '总份额'],
                ['2026/2/4', 10000, '/', 10000, '首次建仓', 1, 10000],
                ['2026/2/5', 16500, 10000, 5500, '咔哒加仓', 1.1, 15000],
                ['', '', '', '', '', '', '']
            ]
        },
        {
            name: '老何',
            rows: [
                ['日期', '期末总金额', '期初总金额', '单位净值', '持有份额', '当日盈亏', '当日收益率', '动账金额', '持有收益', '持有收益率', '备注'],
                ['2026/2/4', 10000, '/', 1, 10000, 0, 0, 10000, 0, 0, '建仓'],
                ['2026/2/5', 11000, 10000, 1.1, 10000, 1000, 0.1, '', 1000, 0.1, ''],
                ['', '', '', '', '', '', '', '', '', '', '']
            ]
        },
        {
            name: '咔哒',
            rows: [
                ['日期', '期末总金额', '期初总金额', '单位净值', '持有份额', '当日盈亏', '当日收益率', '动账金额', '持有收益', '持有收益率', '备注'],
                ['2026/2/5', 5000, '/', 1.1, 4545.45, 0, 0, 5000, 0, 0, '建仓']
            ]
        },
        { name: '策略简单介绍', rows: [['惊鸿策略']] }
    ]

    const parsed = parseManagedStrategyWorkbook(sheets, '惊鸿策略净值记录.xlsx')
    assert.equal(parsed.strategy.strategyId, 'jinghong')
    assert.equal(parsed.dailyRows.length, 2)
    assert.deepEqual(parsed.investors, ['老何', '咔哒'])
    assert.deepEqual(parsed.skippedSheets, ['综合看板', '策略简单介绍'])
    assert.equal(parsed.cashflows.length, 2)
    assert.equal(parsed.cashflows[0].type, '建仓')
    // Mismatch on 2026-02-05: master 5500 vs sum investor 5000
    assert.equal(parsed.warnings.length, 1)
    assert.ok(parsed.warnings[0].includes('2026-02-05'))
})

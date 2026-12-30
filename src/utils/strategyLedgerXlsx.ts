import { excelSerialToDate, type ParsedWorksheet, type WorksheetCell } from './ledgerXlsxCodec'

export interface ParsedMasterRow {
    date: string
    endingAssets: number
    adminNote: string
    expectedNav: number | null
    expectedTotalShares: number | null
    expectedDayCashFlow: number | null
}

export interface ParsedCashflow {
    displayName: string
    date: string
    amount: number
    type: '建仓' | '加仓' | '减仓' | '清仓' | '调整'
    remark: string
}

export interface ParsedCheckpoint {
    displayName: string
    date: string
    endingAssets: number | null
    shares: number | null
    holdingProfit: number | null
}

export interface ParsedManagedWorkbook {
    strategy: {
        strategyId: string
        name: string
        color: string
    }
    masterSheetName: string
    dailyRows: ParsedMasterRow[]
    investors: string[]
    cashflows: ParsedCashflow[]
    expectedCheckpoints: ParsedCheckpoint[]
    warnings: string[]
    skippedSheets: string[]
}

const SKIP_SHEET_NAMES = new Set(['综合看板', '策略简单介绍', '说明', '简介'])

const headerText = (value: WorksheetCell) => String(value ?? '').replace(/\s+/g, '').trim()

const normalizeCellNumber = (value: WorksheetCell): number | null => {
    if (value === null || value === undefined || value === '' || value === '/' || value === '-') {
        return null
    }
    if (typeof value === 'number') return Number.isFinite(value) ? value : null
    const cleaned = String(value).replace(/[,，¥￥\s%]/g, '')
    if (!cleaned || cleaned === '/' || cleaned === '-') return null
    const num = Number(cleaned)
    return Number.isFinite(num) ? num : null
}

const isValidCalendarDate = (year: number, month: number, day: number) => {
    if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false
    const parsed = new Date(Date.UTC(year, month - 1, day))
    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    )
}

export const normalizeSpreadsheetDate = (value: WorksheetCell): string => {
    if (value === null || value === undefined || value === '') return ''
    if (typeof value === 'number' && Number.isFinite(value) && value > 20000 && value < 100000) {
        return excelSerialToDate(value)
    }
    const text = String(value).trim()
    if (!text) return ''
    if (/^\d{5}(\.\d+)?$/.test(text)) {
        const serial = Number(text)
        if (serial > 20000 && serial < 100000) return excelSerialToDate(serial)
    }
    const match = text.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:\s|$|T)/)
    if (match) {
        const year = Number(match[1])
        const month = Number(match[2])
        const day = Number(match[3])
        if (isValidCalendarDate(year, month, day)) {
            return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        }
    }
    return ''
}

const findHeaderIndex = (headerRow: WorksheetCell[], candidates: string[]) =>
    headerRow.findIndex(cell => {
        const text = headerText(cell)
        return candidates.some(candidate => text === candidate || text.includes(candidate))
    })

const detectStrategyMeta = (fileName: string, masterSheetName: string) => {
    const combined = `${fileName} ${masterSheetName}`
    if (/惊鸿/.test(combined)) {
        return { strategyId: 'jinghong', name: '惊鸿策略', color: '#a78bfa' }
    }
    if (/小狮子/.test(combined)) {
        return { strategyId: 'little_lion', name: '小狮子策略', color: '#e5be73' }
    }
    const cleaned = masterSheetName.replace(/净值记录|净值|记录/g, '').trim() || '新策略'
    const slug = cleaned
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
    return {
        strategyId: slug || 'custom_strategy',
        name: cleaned.slice(0, 24),
        color: '#38bdf8'
    }
}

const inferCashflowType = (
    amount: number,
    remark: string,
    isFirstFlow: boolean,
    endingAssets: number | null
): ParsedCashflow['type'] => {
    if (/清仓/.test(remark) || (amount < 0 && endingAssets !== null && Math.abs(endingAssets) < 0.01)) {
        return '清仓'
    }
    if (/建仓/.test(remark) || (isFirstFlow && amount > 0)) return '建仓'
    if (amount > 0) return '加仓'
    if (amount < 0) return '减仓'
    return '调整'
}

export const parseManagedStrategyWorkbook = (
    sheets: ParsedWorksheet[],
    fileName = ''
): ParsedManagedWorkbook => {
    const warnings: string[] = []
    const skippedSheets: string[] = []

    const masterSheet = sheets.find(sheet => {
        const header = sheet.rows[0] || []
        const hasDate = findHeaderIndex(header, ['日期']) >= 0
        const hasEnding = findHeaderIndex(header, ['期末总金额', '期末金额']) >= 0
        const hasCash = findHeaderIndex(header, ['当日现金流', '现金流']) >= 0
        const hasShares = findHeaderIndex(header, ['总份额']) >= 0
        return hasDate && hasEnding && hasCash && hasShares
    })

    if (!masterSheet) {
        throw new Error('未在 Excel 中识别到母账净值工作表（需包含：日期、期末总金额、当日现金流、净值、总份额）')
    }

    const masterHeader = masterSheet.rows[0] || []
    const mDateCol = findHeaderIndex(masterHeader, ['日期'])
    const mEndingCol = findHeaderIndex(masterHeader, ['期末总金额', '期末金额'])
    const mCashCol = findHeaderIndex(masterHeader, ['当日现金流', '现金流'])
    const mNoteCol = findHeaderIndex(masterHeader, ['备注'])
    const mNavCol = findHeaderIndex(masterHeader, ['净值'])
    const mSharesCol = findHeaderIndex(masterHeader, ['总份额'])

    const dailyRows: ParsedMasterRow[] = []
    for (let i = 1; i < masterSheet.rows.length; i += 1) {
        const row = masterSheet.rows[i] || []
        const date = normalizeSpreadsheetDate(row[mDateCol])
        if (!date) continue
        const endingAssets = normalizeCellNumber(row[mEndingCol])
        if (endingAssets === null) continue
        dailyRows.push({
            date,
            endingAssets,
            adminNote: mNoteCol >= 0 ? String(row[mNoteCol] ?? '').trim() : '',
            expectedNav: mNavCol >= 0 ? normalizeCellNumber(row[mNavCol]) : null,
            expectedTotalShares: mSharesCol >= 0 ? normalizeCellNumber(row[mSharesCol]) : null,
            expectedDayCashFlow: mCashCol >= 0 ? normalizeCellNumber(row[mCashCol]) : null
        })
    }
    dailyRows.sort((a, b) => a.date.localeCompare(b.date))

    if (!dailyRows.length) {
        throw new Error(`母账工作表「${masterSheet.name}」中未解析到有效日期记录`)
    }

    const investors: string[] = []
    const cashflows: ParsedCashflow[] = []
    const expectedCheckpoints: ParsedCheckpoint[] = []
    const investorCashflowByDate = new Map<string, number>()

    for (const sheet of sheets) {
        const trimmedName = sheet.name.trim()
        if (sheet === masterSheet) continue
        if (SKIP_SHEET_NAMES.has(trimmedName)) {
            skippedSheets.push(trimmedName)
            continue
        }

        const header = sheet.rows[0] || []
        const iDateCol = findHeaderIndex(header, ['日期'])
        const iEndingCol = findHeaderIndex(header, ['期末总金额', '期末金额'])
        const iSharesCol = findHeaderIndex(header, ['持有份额', '份额'])
        const iCashCol = findHeaderIndex(header, ['动账金额', '现金流'])
        const iProfitCol = findHeaderIndex(header, ['持有收益'])
        const iNoteCol = findHeaderIndex(header, ['备注'])

        if (iDateCol < 0 || iEndingCol < 0 || iSharesCol < 0 || iCashCol < 0) {
            skippedSheets.push(trimmedName)
            continue
        }

        investors.push(trimmedName)
        let seenFirstCashflow = false
        let lastRowCheckpoint: ParsedCheckpoint | null = null
        let validRowCount = 0

        for (let r = 1; r < sheet.rows.length; r += 1) {
            const row = sheet.rows[r] || []
            const date = normalizeSpreadsheetDate(row[iDateCol])
            if (!date) continue
            const endingAssets = normalizeCellNumber(row[iEndingCol])
            const shares = normalizeCellNumber(row[iSharesCol])
            const holdingProfit = iProfitCol >= 0 ? normalizeCellNumber(row[iProfitCol]) : null
            const rawCash = normalizeCellNumber(row[iCashCol])
            const remark = iNoteCol >= 0 ? String(row[iNoteCol] ?? '').trim() : ''

            validRowCount += 1
            if (rawCash !== null && Math.abs(rawCash) > 0.0001) {
                const type = inferCashflowType(rawCash, remark, !seenFirstCashflow, endingAssets)
                seenFirstCashflow = true
                cashflows.push({
                    displayName: trimmedName,
                    date,
                    amount: rawCash,
                    type,
                    remark
                })
                investorCashflowByDate.set(date, (investorCashflowByDate.get(date) || 0) + rawCash)
            }

            if (endingAssets !== null || shares !== null) {
                lastRowCheckpoint = {
                    displayName: trimmedName,
                    date,
                    endingAssets,
                    shares,
                    holdingProfit
                }
                // Sample first row and every 25th row plus any cashflow row for reconciliation
                if (
                    validRowCount === 1 ||
                    validRowCount % 25 === 0 ||
                    (rawCash !== null && Math.abs(rawCash) > 0.0001)
                ) {
                    expectedCheckpoints.push(lastRowCheckpoint)
                }
            }
        }

        if (lastRowCheckpoint) {
            const alreadyIncluded = expectedCheckpoints.some(
                cp => cp.displayName === lastRowCheckpoint?.displayName && cp.date === lastRowCheckpoint.date
            )
            if (!alreadyIncluded) expectedCheckpoints.push(lastRowCheckpoint)
        }
    }

    if (!investors.length) {
        throw new Error('未识别到任何个人账本工作表（需包含：日期、期末总金额、持有份额、动账金额）')
    }

    // Check daily cashflow reconciliation between master sheet and sum of investor sheets
    for (const row of dailyRows) {
        const expected = row.expectedDayCashFlow ?? 0
        const actual = investorCashflowByDate.get(row.date) || 0
        if (Math.abs(actual - expected) > 0.05) {
            warnings.push(
                `${row.date}：母账「当日现金流」(${expected.toFixed(2)}) 与个人表「动账金额」合计 (${actual.toFixed(2)}) 相差 ${(actual - expected).toFixed(2)}${row.adminNote ? `，母账备注：${row.adminNote}` : ''}`
            )
        }
    }

    return {
        strategy: detectStrategyMeta(fileName, masterSheet.name),
        masterSheetName: masterSheet.name,
        dailyRows,
        investors,
        cashflows,
        expectedCheckpoints,
        warnings,
        skippedSheets
    }
}

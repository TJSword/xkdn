'use strict'

const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const ROOT = path.resolve(__dirname, '..')
const DATA_DIR = path.join(ROOT, 'data')
const OUTPUT_FILE = path.join(DATA_DIR, 'momentumM6dBase.json')

const MID_VOL = 0.18
const HIGH_VOL_ENTER = 0.20
const LOW_VOL_EXIT = 0.16
const SWITCH_THRESHOLD_PERCENT = 1
const FEE = 0.001
const INITIAL_CAPITAL = 100000
const BACKTEST_START_DATE = '2013-06-03'

const ASSETS = [
    { key: 'V100', file: 'K线导出_480081_日线数据.xlsx', code: '159263', name: '价值ETF易方达', indexName: '价值100' },
    { key: 'G100', file: 'K线导出_480080_日线数据.xlsx', code: '159259', name: '成长ETF易方达', indexName: '成长100' },
    { key: 'V1000', file: 'K线导出_931588CNY01_日线数据.xlsx', code: '562530', name: '中证1000价值ETF华夏', indexName: '1000价值稳健' },
    { key: 'G1000', file: 'K线导出_931591CNY01_日线数据.xlsx', code: '562520', name: '中证1000成长ETF华夏', indexName: '1000成长创新' },
    { key: 'GOLD', file: 'K线导出_AU9999_日线数据.xlsx', code: '518850', name: '黄金ETF华夏', indexName: '黄金9999现货合约' },
    { key: 'NDX', file: 'K线导出_NDX_日线数据.xlsx', code: '159659', name: '纳指100ETF招商', indexName: '纳斯达克100' }
]

const ASSET_BY_KEY = Object.fromEntries(ASSETS.map(item => [item.key, item]))

function excelDateToISO(val) {
    const num = Number(val)
    if (!Number.isFinite(num) || num < 20000) return null
    return new Date(Date.UTC(1899, 11, 30) + Math.round(num) * 86400000).toISOString().slice(0, 10)
}

function round(value, digits = 4) {
    const factor = 10 ** digits
    return Math.round((Number(value) || 0) * factor) / factor
}

function readAllXlsxFiles() {
    const psScript = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Read-Xlsx($path) {
  $zip = [System.IO.Compression.ZipFile]::OpenRead($path)
  try {
    $ss = @()
    $ssEntry = $zip.GetEntry("xl/sharedStrings.xml")
    if ($ssEntry) {
      $sr = New-Object System.IO.StreamReader($ssEntry.Open())
      [xml]$ssXml = $sr.ReadToEnd()
      $sr.Close()
      foreach ($si in $ssXml.sst.si) {
        if ($si.t) { $ss += [string]$si.t }
        elseif ($si.r) { $ss += (($si.r | ForEach-Object { $_.t }) -join '') }
        else { $ss += '' }
      }
    }
    $shEntry = $zip.GetEntry("xl/worksheets/sheet1.xml")
    $sr2 = New-Object System.IO.StreamReader($shEntry.Open())
    [xml]$shXml = $sr2.ReadToEnd()
    $sr2.Close()
    $rows = New-Object System.Collections.ArrayList
    foreach ($r in $shXml.worksheet.sheetData.row) {
      $vals = @()
      foreach ($c in $r.c) {
        $v = $c.v
        if ($c.t -eq 's') { $vals += $ss[[int]$v] }
        elseif ($c.t -eq 'inlineStr') { $vals += [string]$c.is.t }
        else { $vals += [string]$v }
      }
      [void]$rows.Add($vals)
    }
    return $rows
  } finally { $zip.Dispose() }
}
$out = @{}
foreach ($f in (Get-ChildItem "${DATA_DIR.replace(/\\/g, '\\\\')}\\*.xlsx" | Sort-Object Name)) {
  $out[$f.Name] = Read-Xlsx $f.FullName
}
$tmp = [System.IO.Path]::GetTempFileName()
$out | ConvertTo-Json -Depth 4 -Compress | Out-File -Encoding utf8 $tmp
Write-Output $tmp
`
    const res = spawnSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
        cwd: ROOT,
        encoding: 'utf8',
        maxBuffer: 1024 * 1024 * 16
    })
    if (res.status !== 0) {
        throw new Error(`Failed to parse xlsx files: ${res.stderr || res.stdout}`)
    }
    const tmpPath = res.stdout.trim().split(/\r?\n/).pop()
    try {
        const text = fs.readFileSync(tmpPath, 'utf8').replace(/^\uFEFF/, '')
        return JSON.parse(text)
    } finally {
        try { fs.unlinkSync(tmpPath) } catch {}
    }
}

async function fetchHs300Series(startDate, endDate) {
    const startYear = Number(startDate.slice(0, 4))
    const endYear = Number(endDate.slice(0, 4))
    const closeMap = new Map()
    for (let y = startYear; y <= endYear; y += 2) {
        const s = `${y}-01-01`
        const e = `${Math.min(y + 1, endYear)}-12-31`
        const url = `https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get?param=sh000300,day,${s},${e},640,qfq`
        const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
        if (!response.ok) throw new Error(`HS300 fetch failed: ${response.status}`)
        const json = await response.json()
        const stockData = json?.data?.sh000300
        const rows = stockData?.qfqday || stockData?.day || []
        for (const row of rows) {
            const date = row?.[0]
            const close = Number(row?.[2])
            if (date && Number.isFinite(close) && close > 0) {
                closeMap.set(date, close)
            }
        }
    }
    return closeMap
}

function alignSeries(raw) {
    const rawSeries = {}
    for (const asset of ASSETS) {
        const rows = raw[asset.file]
        if (!Array.isArray(rows)) throw new Error(`Missing xlsx data for ${asset.file}`)
        const map = new Map()
        for (let i = 1; i < rows.length; i += 1) {
            const row = rows[i]
            if (!row || row.length < 7) continue
            const date = excelDateToISO(row[2])
            const close = Number(row[6])
            if (date && Number.isFinite(close) && close > 0) map.set(date, close)
        }
        rawSeries[asset.key] = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    }

    const aKeys = ['V100', 'G100', 'V1000', 'G1000', 'GOLD']
    const aMaps = Object.fromEntries(aKeys.map(k => [k, new Map(rawSeries[k])]))
    const aDates = [...aMaps.G100.keys()].filter(d => aKeys.every(k => aMaps[k].has(d))).sort()
    const ndxArr = rawSeries.NDX

    const dates = []
    const aligned = { V100: [], G100: [], V1000: [], G1000: [], GOLD: [], NDX: [] }
    let ndxIdx = -1
    for (const date of aDates) {
        while (ndxIdx + 1 < ndxArr.length && ndxArr[ndxIdx + 1][0] < date) ndxIdx += 1
        if (ndxIdx < 0) continue
        dates.push(date)
        for (const k of aKeys) aligned[k].push(aMaps[k].get(date))
        aligned.NDX.push(ndxArr[ndxIdx][1])
    }
    return { dates, aligned }
}

function computeVol(series, idx, lookback) {
    const returns = []
    const start = Math.max(1, idx - lookback + 1)
    for (let t = start; t <= idx; t += 1) {
        returns.push(series[t] / series[t - 1] - 1)
    }
    if (returns.length < 2) return 0.15
    const mean = returns.reduce((sum, val) => sum + val, 0) / returns.length
    const variance = returns.reduce((sum, val) => sum + (val - mean) ** 2, 0) / (returns.length - 1)
    return Math.sqrt(variance * 242)
}

function computeDecision(aligned, idx, prevHoldings, prevRegime) {
    const keys = ASSETS.map(a => a.key)
    const scored = keys.map(key => {
        const series = aligned[key]
        const ratio = (series[idx] / series[idx - 20] - 1) * 100
        const vol20 = computeVol(series, idx, 20)
        const vol60 = Math.max(0.04, computeVol(series, idx, 60))
        return { key, ratio, vol20, vol60 }
    }).sort((a, b) => b.ratio - a.ratio)

    const avgVol20 = scored.reduce((sum, item) => sum + item.vol20, 0) / scored.length
    let nextRegime = prevRegime
    if (!nextRegime) {
        nextRegime = avgVol20 >= MID_VOL ? 'high_vol' : 'low_vol'
    } else if (nextRegime === 'low_vol' && avgVol20 >= HIGH_VOL_ENTER) {
        nextRegime = 'high_vol'
    } else if (nextRegime === 'high_vol' && avgVol20 <= LOW_VOL_EXIT) {
        nextRegime = 'low_vol'
    }

    const byKey = Object.fromEntries(scored.map((item, rankIdx) => [item.key, { ...item, rank: rankIdx + 1 }]))

    if (nextRegime === 'low_vol') {
        const curKey = prevHoldings.length === 1 ? prevHoldings[0].key : null
        let pickKey = scored[0].key
        if (prevRegime === 'low_vol' && curKey && byKey[curKey]) {
            if (scored[0].ratio - byKey[curKey].ratio <= SWITCH_THRESHOLD_PERCENT) {
                pickKey = curKey
            }
        }
        const changed = !(prevRegime === 'low_vol' && prevHoldings.length === 1 && prevHoldings[0].key === pickKey)
        const nextHoldings = changed ? [{ key: pickKey, w: 1 }] : prevHoldings
        return { nextRegime, avgVol20, nextHoldings, switched: changed, scored }
    }

    const kept = prevHoldings
        .map(h => h.key)
        .filter(key => byKey[key] && byKey[key].rank <= 3)
        .sort((a, b) => byKey[a].rank - byKey[b].rank)
    const chosen = [...new Set(kept)]
    for (const item of scored) {
        if (chosen.length >= 2) break
        if (!chosen.includes(item.key)) chosen.push(item.key)
    }

    const sameSet =
        prevRegime === 'high_vol' &&
        prevHoldings.length === 2 &&
        chosen.every(key => prevHoldings.some(h => h.key === key))

    if (sameSet) {
        return { nextRegime, avgVol20, nextHoldings: prevHoldings, switched: false, scored }
    }

    const inv0 = 1 / Math.max(0.04, byKey[chosen[0]].vol60)
    const inv1 = 1 / Math.max(0.04, byKey[chosen[1]].vol60)
    const rawW0 = inv0 / (inv0 + inv1)
    const w0 = round(Math.min(0.70, Math.max(0.30, rawW0)), 4)
    const w1 = round(1 - w0, 4)
    return {
        nextRegime,
        avgVol20,
        nextHoldings: [{ key: chosen[0], w: w0 }, { key: chosen[1], w: w1 }],
        switched: true,
        scored
    }
}

async function main() {
    const raw = readAllXlsxFiles()
    const { dates, aligned } = alignSeries(raw)
    const startIdx = dates.findIndex(d => d >= BACKTEST_START_DATE)
    if (startIdx < 60) throw new Error('Insufficient warmup dates before BACKTEST_START_DATE')

    const hs300Map = await fetchHs300Series(dates[startIdx], dates[dates.length - 1])

    let nav = INITIAL_CAPITAL
    let holdings = []
    let regime = null
    let switchDate = dates[startIdx]
    let totalTurnover = 0
    let slotEntries = 0
    let totalSlotDays = 0

    const dateList = [dates[startIdx]]
    const strategyData = [round(nav, 2)]
    const hs300 = [hs300Map.get(dates[startIdx]) || 0]
    const dailyReturns = [0]

    // Initialize day 0 position at close of startIdx
    const initDecision = computeDecision(aligned, startIdx, holdings, regime)
    holdings = initDecision.nextHoldings
    regime = initDecision.nextRegime
    slotEntries += holdings.length

    for (let i = startIdx; i < dates.length - 1; i += 1) {
        let activeHoldings = holdings
        if (i > startIdx) {
            const dec = computeDecision(aligned, i, holdings, regime)
            if (dec.switched) {
                const oldMap = Object.fromEntries(holdings.map(h => [h.key, h.w]))
                const newMap = Object.fromEntries(dec.nextHoldings.map(h => [h.key, h.w]))
                let oneWay = 0
                for (const key of new Set([...Object.keys(oldMap), ...Object.keys(newMap)])) {
                    oneWay += Math.abs((newMap[key] || 0) - (oldMap[key] || 0)) / 2
                }
                totalTurnover += oneWay
                nav *= (1 - oneWay * FEE)
                const entered = dec.nextHoldings.filter(h => !holdings.some(old => old.key === h.key))
                slotEntries += entered.length
                switchDate = dates[i]
            }
            activeHoldings = dec.nextHoldings
            regime = dec.nextRegime
        }

        let dayReturn = 0
        for (const h of activeHoldings) {
            dayReturn += h.w * (aligned[h.key][i + 1] / aligned[h.key][i] - 1)
        }
        totalSlotDays += activeHoldings.length

        const prevNav = strategyData[strategyData.length - 1]
        nav *= (1 + dayReturn)
        const roundedNav = round(nav, 2)
        const nextDate = dates[i + 1]

        dateList.push(nextDate)
        strategyData.push(roundedNav)
        hs300.push(hs300Map.get(nextDate) ?? hs300[hs300.length - 1])
        dailyReturns.push(round(roundedNav / prevNav - 1, 6))

        // Natural weight drift into next close
        const drifted = activeHoldings.map(h => ({
            key: h.key,
            val: h.w * (aligned[h.key][i + 1] / aligned[h.key][i])
        }))
        const totalVal = drifted.reduce((sum, item) => sum + item.val, 0)
        holdings = drifted.map(item => ({ key: item.key, w: item.val / totalVal }))
    }

    // Evaluate final day signal on the last available date
    const finalIdx = dates.length - 1
    const finalDecision = computeDecision(aligned, finalIdx, holdings, regime)
    if (finalDecision.switched) {
        switchDate = dates[finalIdx]
    }
    const finalHoldings = finalDecision.nextHoldings.map(h => {
        const meta = ASSET_BY_KEY[h.key]
        const scoredItem = finalDecision.scored.find(s => s.key === h.key)
        return {
            code: meta.code,
            name: meta.name,
            indexName: meta.indexName,
            weight: round(h.w, 4),
            ratio: scoredItem ? round(scoredItem.ratio, 2) : null,
            vol20: scoredItem ? round(scoredItem.vol20 * 100, 2) : null,
            vol60: scoredItem ? round(scoredItem.vol60 * 100, 2) : null
        }
    })

    // Stats summary check
    const yrs = (Date.parse(dateList[dateList.length - 1]) - Date.parse(dateList[0])) / (86400000 * 365.25)
    const cagr = Math.pow(strategyData[strategyData.length - 1] / strategyData[0], 1 / yrs) - 1
    const rList = []; for (let i = 1; i < strategyData.length; i += 1) rList.push(strategyData[i] / strategyData[i - 1] - 1)
    const mean = rList.reduce((a, b) => a + b, 0) / rList.length
    const annVol = Math.sqrt(rList.reduce((a, b) => a + (b - mean) ** 2, 0) / (rList.length - 1) * 250)
    let peak = 0; let mdd = 0
    for (const v of strategyData) { if (v > peak) peak = v; mdd = Math.min(mdd, v / peak - 1) }

    const avgHoldingDays = round(totalSlotDays / Math.max(1, slotEntries), 1)
    const payload = {
        strategyVersion: 'm6d_v1',
        dateList,
        strategyData,
        hs300,
        dailyReturn: dailyReturns,
        avgHoldingDays,
        latestRegime: finalDecision.nextRegime,
        latestAvgVol20: round(finalDecision.avgVol20 * 100, 2),
        latestSwitchDate: switchDate,
        latestHoldings: finalHoldings,
        latestHolding: finalHoldings[0],
        meta: {
            startDate: dateList[0],
            endDate: dateList[dateList.length - 1],
            count: dateList.length,
            cagrPct: round(cagr * 100, 2),
            annVolPct: round(annVol * 100, 2),
            maxDrawdownPct: round(mdd * 100, 2),
            sharpe: round((cagr - 0.02) / annVol, 3),
            calmar: round(cagr / Math.abs(mdd), 3),
            annualTurnover: round(totalTurnover / yrs, 2),
            avgHoldingDays
        }
    }

    fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
    console.log(JSON.stringify(payload.meta, null, 2))
    console.log('Latest state:', {
        latestRegime: payload.latestRegime,
        latestAvgVol20: payload.latestAvgVol20,
        latestSwitchDate: payload.latestSwitchDate,
        latestHoldings: payload.latestHoldings
    })
}

main().catch(err => {
    console.error(err)
    process.exit(1)
})

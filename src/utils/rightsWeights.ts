export interface RightsWeightHolding {
    stockCode?: string
    code?: string
    symbol?: string
    weight?: number | string | null
}

/**
 * Normalize A-share stock codes (e.g. "sh600368" or "600368") to 6 digits.
 */
export function normalizeRightsStockCode(code: unknown): string {
    const raw = String(code ?? '').trim()
    if (!raw) return ''
    const digits = raw.replace(/\D/g, '')
    return digits ? digits.padStart(6, '0').slice(-6) : raw
}

/**
 * Extract ordered realtime holding weight sources from getRightsRealtimeInfo payload,
 * matching the precedence used on the homepage (closingHoldings -> activeHoldings).
 */
export function extractRightsRealtimeWeightSources(payload: any): RightsWeightHolding[][] {
    if (!payload || payload.hasHoldingsAccess === false) return []
    const closingHoldings = Array.isArray(payload.closingHoldings) ? payload.closingHoldings : []
    const activeHoldings = Array.isArray(payload.activeHoldings) ? payload.activeHoldings : []
    return [closingHoldings, activeHoldings].filter(list => list.length > 0)
}

/**
 * Override portfolio weights using the highest-priority source whose normalized
 * stock codes match the current portfolio exactly.
 */
export function mergeRightsPortfolioWeights<T extends { stockCode: string; weight?: number }>(
    portfolio: T[],
    weightSources: Array<RightsWeightHolding[] | null | undefined>
): T[] {
    if (!portfolio.length) return portfolio

    for (const source of weightSources) {
        if (!Array.isArray(source) || source.length !== portfolio.length) continue

        const weightMap = new Map<string, number>()
        for (const item of source) {
            const code = normalizeRightsStockCode(item?.stockCode ?? item?.code ?? item?.symbol)
            const weight = Number(item?.weight)
            if (code && Number.isFinite(weight) && weight > 0) {
                weightMap.set(code, weight)
            }
        }

        const matchesAll = portfolio.every(row => weightMap.has(normalizeRightsStockCode(row.stockCode)))
        if (!matchesAll) continue

        return portfolio.map(row => ({
            ...row,
            weight: weightMap.get(normalizeRightsStockCode(row.stockCode)) ?? row.weight
        }))
    }

    return portfolio
}

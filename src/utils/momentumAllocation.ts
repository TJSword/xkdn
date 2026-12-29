export interface MomentumAllocationHolding {
    code: string
    name: string
    weight: number
    price: number
}

export interface MomentumAllocationRow {
    code: string
    lots: number
    shares: number
    cost: number
    actualWeight: number
}

export interface MomentumAllocationResult {
    rows: MomentumAllocationRow[]
    totalPlanned: number
    remaining: number
    utilization: number
}

const LOT_SIZE = 100
const EPSILON = 1e-8
const MULTI_HOLDING_OVERSHOOT_TOLERANCE = 0.01

/**
 * Calculate whole-lot (100 shares per lot) ETF purchase allocation for active momentum holdings.
 */
export function calculateMomentumAllocation(
    holdings: MomentumAllocationHolding[],
    totalFunds: number
): MomentumAllocationResult {
    if (!Number.isFinite(totalFunds) || totalFunds <= 0) {
        return { rows: [], totalPlanned: 0, remaining: 0, utilization: 0 }
    }

    const validHoldings = holdings
        .map(item => ({
            code: String(item.code || ''),
            price: Number(item.price),
            rawWeight: Math.max(0, Number(item.weight) || 0)
        }))
        .filter(item => item.code && Number.isFinite(item.price) && item.price > 0)

    if (!validHoldings.length) {
        return { rows: [], totalPlanned: 0, remaining: totalFunds, utilization: 0 }
    }

    const weightSum = validHoldings.reduce((sum, item) => sum + item.rawWeight, 0)
    const normalized = validHoldings.map(item => ({
        ...item,
        targetWeight: weightSum > 0 ? item.rawWeight / weightSum : 1 / validHoldings.length
    }))

    const state = normalized.map(item => {
        const lotCost = item.price * LOT_SIZE
        const lots = Math.floor((totalFunds * item.targetWeight) / lotCost + EPSILON)
        return {
            code: item.code,
            price: item.price,
            lotCost,
            targetWeight: item.targetWeight,
            lots
        }
    })

    let remainingFunds = Math.max(
        0,
        totalFunds - state.reduce((sum, item) => sum + item.lots * item.lotCost, 0)
    )

    const isMultiHolding = state.length > 1

    while (remainingFunds > EPSILON) {
        const candidates = state.filter(item => {
            if (item.lotCost > remainingFunds + EPSILON) return false
            if (!isMultiHolding) return true

            const currentCost = item.lots * item.lotCost
            const currentErr = Math.abs(currentCost / totalFunds - item.targetWeight)
            const nextErr = Math.abs((currentCost + item.lotCost) / totalFunds - item.targetWeight)
            return nextErr <= currentErr + MULTI_HOLDING_OVERSHOOT_TOLERANCE
        })

        if (!candidates.length) break

        const best = candidates.reduce((picked, candidate) => {
            const pickedShortfall = picked.targetWeight - (picked.lots * picked.lotCost) / totalFunds
            const candidateShortfall = candidate.targetWeight - (candidate.lots * candidate.lotCost) / totalFunds
            return candidateShortfall > pickedShortfall ? candidate : picked
        })

        best.lots += 1
        remainingFunds = Math.max(0, remainingFunds - best.lotCost)
    }

    const rows: MomentumAllocationRow[] = state.map(item => {
        const shares = item.lots * LOT_SIZE
        const cost = Number((shares * item.price).toFixed(4))
        return {
            code: item.code,
            lots: item.lots,
            shares,
            cost,
            actualWeight: cost / totalFunds
        }
    })

    const totalPlanned = Number(rows.reduce((sum, row) => sum + row.cost, 0).toFixed(4))
    const remaining = Math.max(0, Number((totalFunds - totalPlanned).toFixed(4)))

    return {
        rows,
        totalPlanned,
        remaining,
        utilization: totalPlanned / totalFunds
    }
}

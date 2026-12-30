import { callCloudFunction } from '@/services/cloudFunction'
import type { ParsedCheckpoint, ParsedCashflow, ParsedMasterRow } from '@/utils/strategyLedgerXlsx'

export interface ManagedLedgerSyncStrategyConfig {
    enabled: boolean
    mode: 'create' | 'takeover'
    targetStrategyId: string
    takeoverFromDate: string
}

export interface ManagedLedgerSyncConfig {
    enabled: boolean
    strategies: Record<string, ManagedLedgerSyncStrategyConfig>
}

export interface MemberStrategyDailyPoint {
    date: string
    nav: number
    dailyReturn: number
    cumulativeReturn: number
    drawdown: number
}

export interface MemberStrategySummary {
    strategyId: string
    name: string
    color: string
    description: string
    sortOrder: number
    latestDate: string
    latestNav: number
    latestDailyReturn: number
    cumulativeReturn: number
    currentDrawdown: number
    maxDrawdown: number
    memberCount: number
    dailySeries: MemberStrategyDailyPoint[]
}

export interface PeerBoardRow {
    investorId?: string
    displayName: string
    isSelf: boolean
    amountHidden: boolean
    totalAssets: number | null
    dailyPnL: number | null
    dailyReturn: number
    holdingProfit: number | null
    holdingReturn: number | null
    holdingDays: number
    joinDate: string
    strategyCount: number
}

export interface PeerBoard {
    latestDate: string
    memberCount: number
    visibleAmountCount: number
    allAmountsVisible: boolean
    summary: {
        totalAssets: number | null
        totalDailyPnL: number | null
        dailyReturn: number | null
        totalHoldingProfit: number | null
        holdingReturn: number | null
    }
    rows: PeerBoardRow[]
}

export interface PersonalDailyPoint {
    date: string
    openingAssets: number
    endingAssets: number
    nav: number
    shares: number
    dailyPnL: number
    dailyReturn: number
    cashFlow: number
    holdingProfit: number
    holdingReturn: number | null
    remark: string
}

export interface PersonalCashflowItem {
    cashflowId: string
    strategyId: string
    strategyName: string
    strategyColor: string
    date: string
    amount: number
    type: string
    remark: string
}

export interface PersonalPosition {
    strategyId: string
    strategyName: string
    strategyColor: string
    isActiveHolder: boolean
    joinDate: string
    latestDate: string
    shares: number
    nav: number
    totalAssets: number
    dailyPnL: number
    dailyReturn: number
    netContributed: number
    totalInflow: number
    totalOutflow: number
    holdingProfit: number
    holdingReturn: number | null
    holdingDays: number
    xirr: number | null
    dailyHistory: PersonalDailyPoint[]
}

export interface UserLedgerStrategyOption {
    strategyId: string
    name: string
    color: string
    category: string
    archived: boolean
    managedSource?: {
        managedStrategyId: string
        investorId: string
        syncMode: 'auto' | 'paused'
        takeoverFromDate?: string
    } | null
}

export interface LiveReturnPoint {
    time: number
    value: number
}

export interface LiveHolding {
    stockCode: string
    stockName: string
    quantity: number | null
    costPrice: number | null
    currentPrice: number | null
    marketValue: number | null
}

export interface LiveAccountObservation {
    id: string
    label: string
    todayReturn: number
    cumulativeReturn?: number
    series: LiveReturnPoint[]
    holdings: LiveHolding[]
}

export interface AccountObservationData {
    updatedAt: number
    accounts: LiveAccountObservation[]
}

export interface MemberDashboardData {
    viewer: {
        isAdmin: boolean
        isBound: boolean
        investorId: string | null
        displayName: string
        permittedStrategyIds?: string[]
    }
    strategies: MemberStrategySummary[]
    navStrategies?: MemberStrategySummary[]
    peerBoards: Record<string, PeerBoard>
    myPortfolio: {
        investorId: string
        displayName: string
        hideAmountFromPeers: boolean
        ledgerSync: ManagedLedgerSyncConfig
        summary: {
            latestDate: string
            totalAssets: number
            dailyPnL: number
            dailyReturn: number
            netContributed: number
            totalInflow: number
            totalOutflow: number
            holdingProfit: number
            holdingReturn: number | null
            xirr: number | null
        }
        positions: PersonalPosition[]
        combinedSeries: Array<{
            date: string
            totalAssets: number
            dailyPnL: number
            netContributed: number
            holdingProfit: number
            cashFlow: number
        }>
        cashflows: PersonalCashflowItem[]
    } | null
    myLedgerStrategies: UserLedgerStrategyOption[]
}

export interface AdminNavDayRow {
    date: string
    openingAssets: number | null
    endingAssets: number
    dayCashFlow: number
    adminNote: string
    nav: number
    totalShares: number
    dailyPnL: number
    dailyReturn: number
    cumulativeReturn: number
    isBalanced: boolean
    shareDiff: number
}

export interface AdminStrategyRow {
    strategyId: string
    name: string
    color: string
    description: string
    sortOrder: number
    archived: boolean
    latestDate: string
    latestEndingAssets: number
    latestNav: number
    latestTotalShares: number
    latestDailyPnL: number
    latestDailyReturn: number
    cumulativeReturn: number
    currentDrawdown: number
    maxDrawdown: number
    memberCount: number
    dayCount: number
    balanceErrorCount: number
    recentDays: AdminNavDayRow[]
}

export interface AdminInvestorRow {
    investorId: string
    displayName: string
    status: 'active' | 'archived'
    uid: string
    boundPhone: string
    boundRemark: string
    hideAmountFromPeers: boolean
    adminNote: string
    ledgerSync: ManagedLedgerSyncConfig
    strategyCount: number
    aliases?: string[]
    activeStrategyIds: string[]
    archivedStrategyIds: string[]
    permittedStrategyIds: string[]
    totalAssets: number
}

export interface AdminCashflowRow {
    cashflowId: string
    strategyId: string
    strategyName: string
    investorId: string
    displayName: string
    date: string
    amount: number
    type: string
    remark: string
}

export interface SyncReport {
    eligibleCount: number
    totalUpserted: number
    totalDeleted: number
    errorCount: number
}

export interface AdminWorkspaceData {
    defaultEntryDate: string
    isBalanced: boolean
    balanceErrors: Array<{ strategyId: string; date: string; message: string }>
    validationErrors: Array<{ strategyId: string; date: string; message: string }>
    strategies: AdminStrategyRow[]
    investors: AdminInvestorRow[]
    recentCashflows: AdminCashflowRow[]
    auditLogs: Array<{
        id: string
        action: string
        target: string
        summary: string
        createdAtMs: number
    }>
}

export interface WorkbookImportReport {
    dryRun: boolean
    strategyId: string
    strategyName: string
    isBalanced: boolean
    balanceErrors: Array<{ date: string; message: string }>
    validationErrors: Array<{ date: string; message: string }>
    consistency: {
        maxNavDiff: number
        maxTotalSharesDiff: number
        maxAssetDiff: number
        maxShareDiff: number
        maxProfitDiff: number
        mismatchCount: number
        mismatches: Array<{
            scope: string
            displayName?: string
            date: string
            field: string
            expected: number | string
            actual: number | string
            diff: number | null
        }>
    }
    stats: {
        dayCount: number
        startDate: string
        endDate: string
        investorCount: number
        newInvestorCount: number
        reusedInvestorCount: number
        cashflowCount: number
        latestNav: number
        latestTotalShares: number
        latestEndingAssets: number
    }
    syncReport?: SyncReport
}

export class StrategyLedgerApiError extends Error {
    code: string | number

    constructor(message: string, code: string | number = 'UNKNOWN') {
        super(message)
        this.name = 'StrategyLedgerApiError'
        this.code = code
    }
}

const callStrategyLedger = async <T>(action: string, payload: Record<string, unknown> = {}) => {
    const response: any = await callCloudFunction({
        name: 'strategyLedger',
        data: { action, ...payload }
    })
    const result = response?.result
    if (!result?.success) {
        throw new StrategyLedgerApiError(
            result?.message || '策略账本服务暂时不可用',
            result?.code ?? 'UNKNOWN'
        )
    }
    return result.data as T
}

export const getMemberDashboard = () =>
    callStrategyLedger<MemberDashboardData>('getMemberDashboard')

export const getAccountObservation = async (): Promise<AccountObservationData> => {
    const response: any = await callCloudFunction({ name: 'getAccountObservation' })
    const result = response?.result
    if (!result?.success || !result?.data) {
        throw new StrategyLedgerApiError(
            result?.message || '实时分时与持仓加载失败',
            result?.code ?? 'UNKNOWN'
        )
    }
    return result.data as AccountObservationData
}

export const updateMyPreferences = (payload: {
    hideAmountFromPeers?: boolean
    ledgerSync?: ManagedLedgerSyncConfig
}) =>
    callStrategyLedger<{
        hideAmountFromPeers: boolean
        ledgerSync: ManagedLedgerSyncConfig
        syncResult: { upserted: number; deleted: number; paused?: boolean } | null
    }>('updateMyPreferences', payload)

export const adminGetWorkspace = () =>
    callStrategyLedger<AdminWorkspaceData>('adminGetWorkspace')

export const adminSeedDefaultStrategies = () =>
    callStrategyLedger<{ created: string[] }>('adminSeedDefaultStrategies')

export const adminSaveStrategy = (strategy: {
    strategyId: string
    name: string
    color: string
    description?: string
    sortOrder?: number
    archived?: boolean
}) => callStrategyLedger<{ strategyId: string }>('adminSaveStrategy', { strategy })

export const adminSaveInvestor = (investor: {
    investorId?: string
    displayName: string
    status?: 'active' | 'archived'
    hideAmountFromPeers?: boolean
    archivedStrategyIds?: string[]
    adminNote?: string
}) => callStrategyLedger<{ investorId: string; displayName: string }>('adminSaveInvestor', { investor })

export const adminGetUserLedgerStrategies = (uid: string) =>
    callStrategyLedger<{ uid: string; strategies: UserLedgerStrategyOption[] }>(
        'adminGetUserLedgerStrategies',
        { uid }
    )

export const adminBindInvestorUid = (payload: {
    investorId: string
    uid: string
    ledgerSync?: ManagedLedgerSyncConfig
}) =>
    callStrategyLedger<{
        investorId: string
        uid: string
        ledgerSync: ManagedLedgerSyncConfig
        syncResult: { upserted: number; deleted: number } | null
    }>('adminBindInvestorUid', payload)

export const adminSaveDailyBatch = (payload: {
    date: string
    entries: Array<{ strategyId: string; endingAssets: number; adminNote?: string }>
    newCashflows: Array<{
        strategyId: string
        investorId: string
        amount: number
        type: string
        remark?: string
    }>
}) =>
    callStrategyLedger<{
        date: string
        savedEntries: number
        savedCashflows: number
        syncReport: SyncReport
    }>('adminSaveDailyBatch', payload)

export const adminSaveCashflow = (cashflow: {
    cashflowId?: string
    strategyId: string
    investorId: string
    date: string
    amount: number
    type: string
    remark?: string
}) => callStrategyLedger<{ cashflowId: string; syncReport: SyncReport }>('adminSaveCashflow', { cashflow })

export const adminDeleteCashflow = (cashflowId: string) =>
    callStrategyLedger<{ deleted: boolean; syncReport: SyncReport }>('adminDeleteCashflow', { cashflowId })

export const adminDeleteDailyNav = (strategyId: string, date: string) =>
    callStrategyLedger<{ deleted: boolean; syncReport: SyncReport }>('adminDeleteDailyNav', {
        strategyId,
        date
    })

export const adminSyncAllLedgers = () =>
    callStrategyLedger<SyncReport>('adminSyncAllLedgers')

export const adminImportWorkbook = (payload: {
    dryRun: boolean
    strategy: { strategyId: string; name: string; color: string }
    dailyRows: ParsedMasterRow[]
    investors: string[]
    cashflows: ParsedCashflow[]
    expectedCheckpoints: ParsedCheckpoint[]
}) => callStrategyLedger<WorkbookImportReport>('adminImportWorkbook', payload)

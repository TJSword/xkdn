import { callCloudFunction } from '@/services/cloudFunction'
import { callPublicOrAuthedFunction } from '@/services/publicMarketApi'

export interface LivePoint {
    date: string
    nav: number
    dailyReturn: number
    drawdown?: number
}
export interface LiveStrategy {
    strategyId: string
    name: string
    color: string
    category: string
    archived: boolean
    description?: string
    points: LivePoint[]
}
export interface LiveHolding {
    strategyId: string
    name: string
    color: string
    weight: number
    recordedDate: string
}
export interface LiveOverview {
    points: LivePoint[]
    strategies: LiveStrategy[]
    snapshots: Array<{ date: string; holdings: LiveHolding[] }>
    updatedAtMs: number
}
async function callLive<T>(action: string, payload: Record<string, string | boolean> = {}): Promise<T> {
    const response = action === 'getOverview' && payload.forceRefresh !== true
        ? await callPublicOrAuthedFunction({
            publicAction: 'readLiveAccount',
            cloudFunctionName: 'liveAccount',
            cloudFunctionData: { action, ...payload }
        })
        : await callCloudFunction({ name: 'liveAccount', data: { action, ...payload } })
    if (!response?.result?.success) {
        throw Object.assign(new Error(response?.result?.message || '实盘数据读取失败'), { code: response?.result?.code })
    }
    return response.result.data
}
export const getLiveOverview = (forceRefresh = false) => callLive<LiveOverview>('getOverview', forceRefresh ? { forceRefresh: true } : {})
export const bindLiveAccount = () => callLive<{ configured: boolean }>('bindCurrentAccount')
export const saveLiveStrategyDescription = (strategyId: string, description: string) => callLive<{ strategyId: string; description: string }>('saveStrategyDescription', { strategyId, description })

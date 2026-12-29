import { callCloudFunction } from '@/services/cloudFunction'
import { callPublicOrAuthedFunction } from '@/services/publicMarketApi'

export type QdiiQuotaCategoryKey = 'nazhi100' | 'biaopu' | 'meigukeji'
export type QdiiQuotaStatus = 'unlimited' | 'limited' | 'paused'

export interface QdiiQuotaFundItem {
  thscode: string
  code: string
  name: string
  quota: number | null
  purchasable: boolean
  status: QdiiQuotaStatus
  quotaText: string
  yearReturn: number | null
  classify: string[]
  source?: 'fuyao' | 'eastmoney'
}

export interface QdiiQuotaCategorySummary {
  total: number
  buy: number
  unlimited: number
  paused: number
  totalLimit: number
  upstreamTotalLimit: number | null
}

export interface QdiiQuotaCategory {
  key: QdiiQuotaCategoryKey
  label: string
  summary: QdiiQuotaCategorySummary
  items: QdiiQuotaFundItem[]
}

export interface QdiiQuotaSnapshot {
  updatedAt: string
  source: string
  unit: string
  categories: Record<QdiiQuotaCategoryKey, QdiiQuotaCategory>
}

export interface QdiiQuotaResponse {
  success: boolean
  configured: boolean
  cached?: boolean
  stale?: boolean
  warning?: string
  message?: string
  data: QdiiQuotaSnapshot | null
}

export async function fetchQdiiQuota(forceRefresh = false): Promise<QdiiQuotaResponse> {
  const response: any = forceRefresh
    ? await callCloudFunction({
        name: 'getQdiiQuota',
        data: { action: 'refresh' }
      })
    : await callPublicOrAuthedFunction({
        publicAction: 'readQdiiQuota',
        cloudFunctionName: 'getQdiiQuota',
        cloudFunctionData: { action: 'read' }
      })

  const result = response?.result || response || {}
  if (result.success === false) {
    throw new Error(result.message || '场外 QDII 额度读取失败')
  }

  return {
    success: true,
    configured: result.configured !== false,
    cached: Boolean(result.cached),
    stale: Boolean(result.stale),
    warning: result.warning,
    message: result.message,
    data: result.data || null
  }
}

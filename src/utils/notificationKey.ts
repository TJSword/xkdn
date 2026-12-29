import { createEmptySubscriptions, type NotificationSubscriptionKey } from '@/constants/notificationOptions'

export type NotificationChannel = 'bark' | 'wechat'

export const BARK_KEY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/
export const WECHAT_KEY_PATTERN = /^[A-Za-z0-9_-]{16,128}$/

export interface ExtractedKeyResult {
  key: string
  extractedFromUrl: boolean
}

export interface NotificationSummary {
  channel: NotificationChannel | null
  hasChannel: boolean
  subscriptionCount: number
  isActive: boolean
  isPartial: boolean
}

function normalizeRawInput(raw: unknown): string {
  const trimmed = String(raw || '').trim()
  return trimmed === '/' ? '' : trimmed
}

/**
 * 从 Bark Key 或完整 Bark 推送链接中提取 Key
 */
export function extractBarkKey(raw: unknown): ExtractedKeyResult {
  const input = normalizeRawInput(raw)
  if (!input) return { key: '', extractedFromUrl: false }

  if (/^(https?:\/\/|api\.day\.app\/)/i.test(input)) {
    try {
      const normalizedUrl = /^https?:\/\//i.test(input) ? input : `https://${input}`
      const url = new URL(normalizedUrl)
      const segments = url.pathname.split('/').filter(Boolean)
      const firstSegment = normalizeRawInput(segments[0])
      if (firstSegment && firstSegment.toLowerCase() !== 'push') {
        return { key: firstSegment, extractedFromUrl: true }
      }
    } catch {
      return { key: input, extractedFromUrl: false }
    }
  }

  return { key: input, extractedFromUrl: false }
}

/**
 * 从企业微信 Webhook Key 或完整 Webhook 地址中提取 key 参数
 */
export function extractWechatWebhookKey(raw: unknown): ExtractedKeyResult {
  const input = normalizeRawInput(raw)
  if (!input) return { key: '', extractedFromUrl: false }

  if (/^(https?:\/\/)/i.test(input) || /qyapi\.weixin\.qq\.com/i.test(input)) {
    try {
      const normalizedUrl = /^https?:\/\//i.test(input) ? input : `https://${input}`
      const url = new URL(normalizedUrl)
      const extracted = normalizeRawInput(url.searchParams.get('key'))
      if (extracted) {
        return { key: extracted, extractedFromUrl: true }
      }
    } catch {
      return { key: input, extractedFromUrl: false }
    }
  }

  const fragmentMatch = input.match(/^[?&]?key=([A-Za-z0-9_-]+)$/i)
  if (fragmentMatch) {
    return { key: fragmentMatch[1], extractedFromUrl: true }
  }

  return { key: input, extractedFromUrl: false }
}

/**
 * 校验当前渠道的 Key 格式；空字符串视为尚未填写，返回空错误
 */
export function validateNotificationKey(channel: NotificationChannel, key: string): string {
  const normalized = normalizeRawInput(key)
  if (!normalized) return ''

  if (channel === 'bark') {
    return BARK_KEY_PATTERN.test(normalized)
      ? ''
      : 'Bark ID 格式不正确（需为 8-128 位字母、数字、下划线或短横线）'
  }

  return WECHAT_KEY_PATTERN.test(normalized)
    ? ''
    : '企业微信 ID 格式不正确（需为 16-128 位字母、数字、下划线或短横线）'
}

/**
 * 汇总用户当前的通知配置状态，用于首页入口角标与提示
 */
export function getNotificationSummary(settings?: Record<string, any> | null): NotificationSummary {
  const barkKey = extractBarkKey(settings?.barkKey).key
  const wechatKey = extractWechatWebhookKey(settings?.wechatWebhookKey).key
  const channel: NotificationChannel | null = barkKey ? 'bark' : wechatKey ? 'wechat' : null
  const hasChannel = channel !== null

  const subscriptionKeys = Object.keys(createEmptySubscriptions()) as NotificationSubscriptionKey[]
  const rawSubscriptions = settings?.subscriptions || {}
  const subscriptionCount = subscriptionKeys.reduce(
    (count, key) => (rawSubscriptions[key] === true ? count + 1 : count),
    0
  )

  return {
    channel,
    hasChannel,
    subscriptionCount,
    isActive: hasChannel && subscriptionCount > 0,
    isPartial: hasChannel !== (subscriptionCount > 0)
  }
}

import {
  ALL_WEATHER_ID,
  PORTFOLIO_LAB_STRATEGIES,
  isValidDateString,
  normalizePortfolioConfig,
  type PortfolioLabConfig,
  type TimeRebalanceIntervalMonths
} from '@/utils/portfolioLabEngine'

const SHARE_VERSION = 1
const MAX_SHARE_TOKEN_LENGTH = 4096
const MAX_NAME_LENGTH = 24
const MAX_NOTE_LENGTH = 80
const SHARE_CODE_PATTERN = /^[A-Za-z0-9_-]{4,16}$/

export const isValidShareCode = (value: unknown): value is string =>
  typeof value === 'string' && SHARE_CODE_PATTERN.test(value.trim())

const STRATEGY_ID_TO_CODE: Record<string, string> = {
  all_weather: 'aw',
  bonds: 'bd',
  high_dividend: 'hd',
  rights_strategy: 'rg',
  momentum: 'mm',
  micro_cap: 'mc',
  jinghong: 'jh',
  xinghe: 'xh',
  beixing: 'bx',
  hongxing: 'hx',
  nasdaq100: 'nq',
  gold_spot: 'au'
}

const CODE_TO_STRATEGY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(STRATEGY_ID_TO_CODE).map(([id, code]) => [code, id])
)

const DEFAULT_STRATEGY_MAP = new Map(PORTFOLIO_LAB_STRATEGIES.map(item => [item.id, item]))

export interface PortfolioSharePayload {
  name: string
  note: string
  config: PortfolioLabConfig
}

export type PortfolioShareDecodeResult =
  | { ok: true; payload: PortfolioSharePayload }
  | { ok: false; error: string }

interface CompactSharePayload {
  v: number
  n?: string
  d?: string
  s: Array<[string, number] | [string, number, number]>
  r?: ['t', number] | ['m', TimeRebalanceIntervalMonths]
  l?: [number, number]
  dr?: ['s', string] | ['f', string, string]
  mc?: number
}

const encodeBase64Url = (input: string): string => {
  const bytes = new TextEncoder().encode(input)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return globalThis.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

const decodeBase64Url = (token: string): string => {
  if (!/^[A-Za-z0-9_-]+$/.test(token)) {
    throw new Error('Invalid base64url characters')
  }
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4)
  const binary = globalThis.atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

export const encodePortfolioShareToken = (input: {
  name?: string
  note?: string
  config: PortfolioLabConfig
}): string => {
  const normalized = normalizePortfolioConfig(input.config)
  const selectedItems = normalized.items.filter(item => item.selected && item.weight > 0)

  if (selectedItems.length === 0) {
    throw new Error('至少需要一个权重大于 0% 的已选策略才能生成分享链接')
  }

  const totalWeight = selectedItems.reduce((sum, item) => sum + item.weight, 0)
  if (Math.abs(totalWeight - 100) > 0.01) {
    throw new Error('已选策略权重之和必须等于 100% 才能生成分享链接')
  }

  const compact: CompactSharePayload = {
    v: SHARE_VERSION,
    s: selectedItems.map(item => {
      const code = STRATEGY_ID_TO_CODE[item.id] || item.id
      const def = DEFAULT_STRATEGY_MAP.get(item.id)
      const weight = Math.round(item.weight * 100) / 100
      const factor = Math.round(item.conservativeFactor * 100) / 100
      const defaultFactor = def ? Math.round(def.conservativeFactor * 100) / 100 : 1
      return Math.abs(factor - defaultFactor) > 0.0001 ? [code, weight, factor] : [code, weight]
    })
  }

  const name = String(input.name || '').trim().slice(0, MAX_NAME_LENGTH)
  if (name) compact.n = name

  const note = String(input.note || '').trim().slice(0, MAX_NOTE_LENGTH)
  if (note) compact.d = note

  if (normalized.rebalance.mode === 'time') {
    compact.r = ['m', normalized.rebalance.intervalMonths]
  } else if (Math.abs(normalized.rebalance.threshold - 30) > 0.0001) {
    compact.r = ['t', Math.round(normalized.rebalance.threshold * 100) / 100]
  }

  const hasAllWeather = selectedItems.some(item => item.id === ALL_WEATHER_ID)
  if (hasAllWeather && normalized.leverage.enabled && normalized.leverage.multiplier > 1) {
    compact.l = [
      Math.round(normalized.leverage.multiplier * 100) / 100,
      Math.round(normalized.leverage.financingRate * 100) / 100
    ]
  }

  if (normalized.dateRange.mode === 'custom_start' && isValidDateString(normalized.dateRange.startDate)) {
    compact.dr = ['s', normalized.dateRange.startDate]
  } else if (
    normalized.dateRange.mode === 'fixed' &&
    isValidDateString(normalized.dateRange.startDate) &&
    isValidDateString(normalized.dateRange.endDate)
  ) {
    compact.dr = ['f', normalized.dateRange.startDate, normalized.dateRange.endDate]
  }

  if (normalized.mcYears !== 1) {
    compact.mc = normalized.mcYears
  }

  return encodeBase64Url(JSON.stringify(compact))
}

export const decodePortfolioShareToken = (rawToken: unknown): PortfolioShareDecodeResult => {
  const INVALID_RESULT: PortfolioShareDecodeResult = {
    ok: false,
    error: '分享链接无效或已损坏'
  }

  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken
  if (typeof token !== 'string') return INVALID_RESULT
  const trimmed = token.trim()
  if (!trimmed || trimmed.length > MAX_SHARE_TOKEN_LENGTH) return INVALID_RESULT

  let parsed: any
  try {
    parsed = JSON.parse(decodeBase64Url(trimmed))
  } catch {
    return INVALID_RESULT
  }

  if (!parsed || typeof parsed !== 'object' || parsed.v !== SHARE_VERSION) {
    return INVALID_RESULT
  }
  if (!Array.isArray(parsed.s) || parsed.s.length === 0) {
    return INVALID_RESULT
  }

  const itemMap = new Map<string, { id: string; selected: boolean; weight: number; conservativeFactor: number }>()
  for (const entry of parsed.s) {
    if (!Array.isArray(entry) || entry.length < 2) return INVALID_RESULT
    const rawKey = entry[0]
    if (typeof rawKey !== 'string') return INVALID_RESULT
    const strategyId = CODE_TO_STRATEGY_ID[rawKey] || (DEFAULT_STRATEGY_MAP.has(rawKey) ? rawKey : '')
    if (!strategyId) return INVALID_RESULT
    const weight = Number(entry[1])
    if (!Number.isFinite(weight) || weight <= 0 || weight > 100) return INVALID_RESULT
    const def = DEFAULT_STRATEGY_MAP.get(strategyId)
    const conservativeFactor =
      entry.length >= 3 && entry[2] !== undefined ? Number(entry[2]) : def?.conservativeFactor ?? 1
    if (!Number.isFinite(conservativeFactor)) return INVALID_RESULT

    itemMap.set(strategyId, {
      id: strategyId,
      selected: true,
      weight,
      conservativeFactor
    })
  }

  const rawItems = PORTFOLIO_LAB_STRATEGIES.map(def => {
    const matched = itemMap.get(def.id)
    if (matched) return matched
    return {
      id: def.id,
      selected: false,
      weight: 0,
      conservativeFactor: def.conservativeFactor
    }
  })

  const rawRebalance = { mode: 'threshold', threshold: 30, intervalMonths: 12 }
  if (Array.isArray(parsed.r)) {
    if (parsed.r[0] === 'm') {
      rawRebalance.mode = 'time'
      rawRebalance.intervalMonths = Number(parsed.r[1])
    } else if (parsed.r[0] === 't') {
      rawRebalance.mode = 'threshold'
      rawRebalance.threshold = Number(parsed.r[1])
    }
  }

  const rawLeverage = { enabled: false, multiplier: 2.1, financingRate: 0 }
  if (Array.isArray(parsed.l) && parsed.l.length >= 2) {
    const multiplier = Number(parsed.l[0])
    const financingRate = Number(parsed.l[1])
    if (Number.isFinite(multiplier) && multiplier > 1) {
      rawLeverage.enabled = true
      rawLeverage.multiplier = multiplier
      rawLeverage.financingRate = Number.isFinite(financingRate) ? financingRate : 0
    }
  }

  const rawDateRange = { mode: 'auto_latest', startDate: '', endDate: '' }
  if (Array.isArray(parsed.dr)) {
    if (parsed.dr[0] === 's' && isValidDateString(parsed.dr[1])) {
      rawDateRange.mode = 'custom_start'
      rawDateRange.startDate = parsed.dr[1]
    } else if (
      parsed.dr[0] === 'f' &&
      isValidDateString(parsed.dr[1]) &&
      isValidDateString(parsed.dr[2])
    ) {
      rawDateRange.mode = 'fixed'
      rawDateRange.startDate = parsed.dr[1]
      rawDateRange.endDate = parsed.dr[2]
    }
  }

  const config = normalizePortfolioConfig({
    items: rawItems,
    rebalance: rawRebalance,
    leverage: rawLeverage,
    dateRange: rawDateRange,
    mcYears: parsed.mc ?? 1
  })

  const selected = config.items.filter(item => item.selected && item.weight > 0)
  if (selected.length === 0) return INVALID_RESULT
  const totalWeight = selected.reduce((sum, item) => sum + item.weight, 0)
  if (Math.abs(totalWeight - 100) > 0.01) return INVALID_RESULT

  const name = typeof parsed.n === 'string' ? parsed.n.trim().slice(0, MAX_NAME_LENGTH) : ''
  const note = typeof parsed.d === 'string' ? parsed.d.trim().slice(0, MAX_NOTE_LENGTH) : ''

  return {
    ok: true,
    payload: {
      name,
      note,
      config
    }
  }
}

export const buildPortfolioShareUrl = (
  resolvedHref: string,
  origin: string,
  pathname: string
): string => {
  return new URL(resolvedHref, `${origin}${pathname}`).toString()
}

export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  if (!text) return false

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback to execCommand below.
  }

  if (typeof document === 'undefined') return false
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', 'true')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

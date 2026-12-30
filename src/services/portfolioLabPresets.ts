import { callCloudFunction, isAuthExpiredError } from '@/services/cloudFunction'
import {
  MAX_PORTFOLIO_PRESETS,
  normalizePortfolioConfig,
  type PortfolioLabConfig,
  type PortfolioLabPreset,
  type PortfolioPresetSummary
} from '@/utils/portfolioLabEngine'

const FUNCTION_NAME = 'portfolioLabPresets'
const CACHE_KEY_PREFIX = 'xkdn:portfolio-lab-presets:v1:'
const CACHE_VERSION = 1

interface CachedPresetStore {
  version: number
  presets: PortfolioLabPreset[]
  updatedAtMs: number
  pendingSync: boolean
}

export interface PresetServiceResult {
  presets: PortfolioLabPreset[]
  synced: boolean
  updatedAtMs: number
}

export interface SavePresetInput {
  id?: string
  name: string
  note?: string
  isDefault?: boolean
  config: PortfolioLabConfig
  summary?: PortfolioPresetSummary | null
}

export interface UpdatePresetMetaInput {
  presetId: string
  name: string
  note?: string
  isDefault?: boolean
}

export interface PortfolioShareRecord {
  code: string
  name: string
  note: string
  config: PortfolioLabConfig
  createdAtMs: number
}

const shareDocCache = new Map<string, PortfolioShareRecord>()

const getCacheKey = (uid: string) => `${CACHE_KEY_PREFIX}${uid || 'local'}`

const normalizeSummary = (raw: any): PortfolioPresetSummary | null => {
  if (!raw || typeof raw !== 'object') return null
  const annualizedReturn = String(raw.annualizedReturn ?? '').trim()
  if (!annualizedReturn) return null
  return {
    annualizedReturn,
    conservativeAnnualizedReturn: String(raw.conservativeAnnualizedReturn ?? annualizedReturn).trim(),
    maxDrawdown: String(raw.maxDrawdown ?? '0.00').trim(),
    calmar: String(raw.calmar ?? '0.000').trim(),
    sharpe: String(raw.sharpe ?? '0.000').trim()
  }
}

const normalizePreset = (raw: any): PortfolioLabPreset | null => {
  if (!raw || typeof raw !== 'object') return null
  const id = String(raw.id || '').trim()
  const name = String(raw.name || '').trim()
  if (!id || !name) return null
  return {
    id,
    name: name.slice(0, 24),
    note: String(raw.note || '').trim().slice(0, 80),
    isDefault: Boolean(raw.isDefault),
    config: normalizePortfolioConfig(raw.config),
    summary: normalizeSummary(raw.summary),
    createdAtMs: Number(raw.createdAtMs) || Date.now(),
    updatedAtMs: Number(raw.updatedAtMs) || Date.now()
  }
}

const normalizePresetList = (rawList: any): PortfolioLabPreset[] => {
  if (!Array.isArray(rawList)) return []
  return rawList
    .map(normalizePreset)
    .filter((item): item is PortfolioLabPreset => item !== null)
    .slice(0, MAX_PORTFOLIO_PRESETS)
}

const readLocalStore = (uid: string): CachedPresetStore => {
  try {
    const raw = window.localStorage.getItem(getCacheKey(uid))
    if (!raw) {
      return { version: CACHE_VERSION, presets: [], updatedAtMs: 0, pendingSync: false }
    }
    const parsed = JSON.parse(raw)
    if (parsed?.version !== CACHE_VERSION) {
      return { version: CACHE_VERSION, presets: [], updatedAtMs: 0, pendingSync: false }
    }
    return {
      version: CACHE_VERSION,
      presets: normalizePresetList(parsed.presets),
      updatedAtMs: Number(parsed.updatedAtMs) || 0,
      pendingSync: Boolean(parsed.pendingSync)
    }
  } catch {
    return { version: CACHE_VERSION, presets: [], updatedAtMs: 0, pendingSync: false }
  }
}

const writeLocalStore = (
  uid: string,
  presets: PortfolioLabPreset[],
  updatedAtMs: number,
  pendingSync: boolean
) => {
  try {
    const payload: CachedPresetStore = {
      version: CACHE_VERSION,
      presets,
      updatedAtMs,
      pendingSync
    }
    window.localStorage.setItem(getCacheKey(uid), JSON.stringify(payload))
  } catch {
    // 缓存不可用时不阻断主流程
  }
}

export const readCachedPortfolioPresets = (
  uid: string
): { presets: PortfolioLabPreset[]; pendingSync: boolean } => {
  const local = readLocalStore(uid)
  return { presets: local.presets, pendingSync: local.pendingSync }
}

const validateWeightAndName = (name: string, config: PortfolioLabConfig) => {
  const cleanName = name.trim()
  if (!cleanName) throw new Error('请输入方案名称')
  if (cleanName.length > 24) throw new Error('方案名称不能超过 24 个字符')
  const normalized = normalizePortfolioConfig(config)
  const selected = normalized.items.filter(item => item.selected)
  if (selected.length === 0) throw new Error('至少需要勾选一个策略')
  const totalWeight = selected.reduce((sum, item) => sum + item.weight, 0)
  if (Math.abs(totalWeight - 100) > 0.01) {
    throw new Error('已选策略权重之和必须等于 100%')
  }
  return { cleanName, normalized }
}

const callPresetFunction = async (
  action: string,
  payload: Record<string, any> = {}
): Promise<{ presets: PortfolioLabPreset[]; updatedAtMs: number }> => {
  const response: any = await callCloudFunction({
    name: FUNCTION_NAME,
    data: { action, ...payload }
  })
  const result = response?.result
  if (!result?.success) {
    const err = new Error(result?.message || '组合方案服务暂时不可用') as Error & { code?: string }
    err.code = result?.code
    throw err
  }
  return {
    presets: normalizePresetList(result.data?.presets),
    updatedAtMs: Number(result.data?.updatedAtMs) || 0
  }
}

const isBusinessError = (error: any): boolean => {
  const code = String(error?.code || '')
  return ['BAD_REQUEST', 'LIMIT_EXCEEDED', 'NOT_FOUND', 'UNSUPPORTED_ACTION'].includes(code)
}

const generateLocalPresetId = () =>
  `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

export const fetchPortfolioPresets = async (uid: string): Promise<PresetServiceResult> => {
  const local = readLocalStore(uid)
  try {
    const remote = await callPresetFunction('list')

    // 若云端为空且本地存在尚未同步的方案，自动上云合并
    if (remote.updatedAtMs === 0 && remote.presets.length === 0 && local.pendingSync && local.presets.length > 0) {
      const imported = await callPresetFunction('importLocal', { presets: local.presets })
      writeLocalStore(uid, imported.presets, imported.updatedAtMs, false)
      return { presets: imported.presets, synced: true, updatedAtMs: imported.updatedAtMs }
    }

    writeLocalStore(uid, remote.presets, remote.updatedAtMs, false)
    return { presets: remote.presets, synced: true, updatedAtMs: remote.updatedAtMs }
  } catch (error) {
    if (isAuthExpiredError(error)) throw error
    return { presets: local.presets, synced: false, updatedAtMs: local.updatedAtMs }
  }
}

export const savePortfolioPreset = async (
  uid: string,
  input: SavePresetInput
): Promise<PresetServiceResult> => {
  const { cleanName, normalized } = validateWeightAndName(input.name, input.config)
  const cleanNote = String(input.note || '').trim().slice(0, 80)
  const presetPayload = {
    id: input.id,
    name: cleanName,
    note: cleanNote,
    isDefault: Boolean(input.isDefault),
    config: normalized,
    summary: input.summary ?? null
  }

  try {
    const remote = await callPresetFunction('save', { preset: presetPayload })
    writeLocalStore(uid, remote.presets, remote.updatedAtMs, false)
    return { presets: remote.presets, synced: true, updatedAtMs: remote.updatedAtMs }
  } catch (error) {
    if (isAuthExpiredError(error) || isBusinessError(error)) throw error

    // 云端暂不可用时（如新云函数尚未部署或弱网）降级本地暂存
    const local = readLocalStore(uid)
    const nowMs = Date.now()
    let nextPresets = local.presets.slice()
    const existingIndex = input.id ? nextPresets.findIndex(item => item.id === input.id) : -1

    if (existingIndex >= 0) {
      if (presetPayload.isDefault) {
        nextPresets = nextPresets.map(item => (item.isDefault ? { ...item, isDefault: false } : item))
      }
      const prev = nextPresets[existingIndex]
      nextPresets[existingIndex] = {
        ...prev,
        name: cleanName,
        note: cleanNote,
        isDefault: presetPayload.isDefault,
        config: normalized,
        summary: presetPayload.summary ?? prev.summary ?? null,
        updatedAtMs: nowMs
      }
    } else {
      if (nextPresets.length >= MAX_PORTFOLIO_PRESETS) {
        throw new Error(`最多保存 ${MAX_PORTFOLIO_PRESETS} 个组合方案，请先删除旧方案`)
      }
      if (presetPayload.isDefault) {
        nextPresets = nextPresets.map(item => (item.isDefault ? { ...item, isDefault: false } : item))
      }
      nextPresets.push({
        id: input.id || generateLocalPresetId(),
        name: cleanName,
        note: cleanNote,
        isDefault: presetPayload.isDefault,
        config: normalized,
        summary: presetPayload.summary,
        createdAtMs: nowMs,
        updatedAtMs: nowMs
      })
    }

    writeLocalStore(uid, nextPresets, nowMs, true)
    return { presets: nextPresets, synced: false, updatedAtMs: nowMs }
  }
}

export const updatePortfolioPresetMeta = async (
  uid: string,
  input: UpdatePresetMetaInput
): Promise<PresetServiceResult> => {
  const cleanName = input.name.trim()
  if (!cleanName) throw new Error('请输入方案名称')
  if (cleanName.length > 24) throw new Error('方案名称不能超过 24 个字符')
  const cleanNote = String(input.note || '').trim().slice(0, 80)

  try {
    const remote = await callPresetFunction('updateMeta', {
      presetId: input.presetId,
      name: cleanName,
      note: cleanNote,
      isDefault: input.isDefault
    })
    writeLocalStore(uid, remote.presets, remote.updatedAtMs, false)
    return { presets: remote.presets, synced: true, updatedAtMs: remote.updatedAtMs }
  } catch (error) {
    if (isAuthExpiredError(error) || isBusinessError(error)) throw error

    const local = readLocalStore(uid)
    const targetIndex = local.presets.findIndex(item => item.id === input.presetId)
    if (targetIndex < 0) throw new Error('未找到指定方案')
    const nowMs = Date.now()
    let nextPresets = local.presets.slice()
    if (input.isDefault === true) {
      nextPresets = nextPresets.map(item => (item.isDefault ? { ...item, isDefault: false } : item))
    }
    const target = nextPresets[targetIndex]
    nextPresets[targetIndex] = {
      ...target,
      name: cleanName,
      note: cleanNote,
      isDefault: typeof input.isDefault === 'boolean' ? input.isDefault : target.isDefault,
      updatedAtMs: nowMs
    }
    writeLocalStore(uid, nextPresets, nowMs, true)
    return { presets: nextPresets, synced: false, updatedAtMs: nowMs }
  }
}

export const setDefaultPortfolioPreset = async (
  uid: string,
  presetId: string
): Promise<PresetServiceResult> => {
  try {
    const remote = await callPresetFunction('setDefault', { presetId })
    writeLocalStore(uid, remote.presets, remote.updatedAtMs, false)
    return { presets: remote.presets, synced: true, updatedAtMs: remote.updatedAtMs }
  } catch (error) {
    if (isAuthExpiredError(error) || isBusinessError(error)) throw error

    const local = readLocalStore(uid)
    const nowMs = Date.now()
    const nextPresets = local.presets.map(item => ({
      ...item,
      isDefault: Boolean(presetId) && item.id === presetId,
      updatedAtMs: nowMs
    }))
    writeLocalStore(uid, nextPresets, nowMs, true)
    return { presets: nextPresets, synced: false, updatedAtMs: nowMs }
  }
}

export const deletePortfolioPreset = async (
  uid: string,
  presetId: string
): Promise<PresetServiceResult> => {
  try {
    const remote = await callPresetFunction('delete', { presetId })
    writeLocalStore(uid, remote.presets, remote.updatedAtMs, false)
    return { presets: remote.presets, synced: true, updatedAtMs: remote.updatedAtMs }
  } catch (error) {
    if (isAuthExpiredError(error) || isBusinessError(error)) throw error

    const local = readLocalStore(uid)
    const nowMs = Date.now()
    const nextPresets = local.presets.filter(item => item.id !== presetId)
    writeLocalStore(uid, nextPresets, nowMs, true)
    return { presets: nextPresets, synced: false, updatedAtMs: nowMs }
  }
}

export const createPortfolioShare = async (input: {
  name?: string
  note?: string
  config: PortfolioLabConfig
}): Promise<{ code: string; createdAtMs: number }> => {
  const cleanName = String(input.name || '').trim().slice(0, 24)
  const cleanNote = String(input.note || '').trim().slice(0, 80)
  const normalized = normalizePortfolioConfig(input.config)
  const selected = normalized.items.filter(item => item.selected)
  if (selected.length === 0) throw new Error('至少需要勾选一个策略')
  const totalWeight = selected.reduce((sum, item) => sum + item.weight, 0)
  if (Math.abs(totalWeight - 100) > 0.01) {
    throw new Error('已选策略权重之和必须等于 100%')
  }

  const response: any = await callCloudFunction({
    name: FUNCTION_NAME,
    data: {
      action: 'createShare',
      share: {
        name: cleanName,
        note: cleanNote,
        config: normalized
      }
    }
  })
  const result = response?.result
  if (!result?.success || !result?.data?.code) {
    const err = new Error(result?.message || '生成分享链接失败') as Error & { code?: string }
    err.code = result?.code
    throw err
  }

  const code = String(result.data.code).trim().toLowerCase()
  const createdAtMs = Number(result.data.createdAtMs) || Date.now()
  shareDocCache.set(code, {
    code,
    name: cleanName,
    note: cleanNote,
    config: normalized,
    createdAtMs
  })

  return { code, createdAtMs }
}

export const fetchPortfolioShare = async (rawCode: string): Promise<PortfolioShareRecord> => {
  const code = rawCode.trim().toLowerCase()
  const cached = shareDocCache.get(code)
  if (cached) return cached

  const response: any = await callCloudFunction({
    name: FUNCTION_NAME,
    data: {
      action: 'getShare',
      code
    }
  })
  const result = response?.result
  if (!result?.success || !result?.data?.config) {
    const err = new Error(result?.message || '分享链接不存在或已失效') as Error & { code?: string }
    err.code = result?.code
    throw err
  }

  const record: PortfolioShareRecord = {
    code: String(result.data.code || code).trim().toLowerCase(),
    name: String(result.data.name || '').trim().slice(0, 24),
    note: String(result.data.note || '').trim().slice(0, 80),
    config: normalizePortfolioConfig(result.data.config),
    createdAtMs: Number(result.data.createdAtMs) || 0
  }
  shareDocCache.set(record.code, record)
  return record
}

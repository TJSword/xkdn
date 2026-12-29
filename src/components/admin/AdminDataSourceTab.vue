<template>
  <div class="data-source-toolbar">
    <button
      class="button-primary"
      type="button"
      :disabled="isCheckingAll || anyBusy"
      @click="checkAllSources"
    >
      {{ isCheckingAll ? '正在校验全部...' : '一键检查全部数据源' }}
    </button>
  </div>

  <CookieSourceCard
    v-for="source in sourceConfigs"
    :key="source.key"
    :source-id="source.key"
    :title="source.title"
    :description="source.description"
    :placeholder="source.placeholder"
    :help-text="source.helpText"
    :preview-label="source.previewLabel"
    :input-label="source.inputLabel"
    :save-button-label="source.saveButtonLabel"
    :status="statuses[source.key]"
    :expanded="expandedSource === source.key"
    :saving="loadingState[source.key].saving"
    :checking="loadingState[source.key].checking"
    :resetting="loadingState[source.key].resetting"
    :supports-reset="source.supportsReset"
    @toggle="toggleSource(source.key)"
    @save="cookie => saveSourceCookie(source.key, cookie)"
    @check="checkSourceCookie(source.key)"
    @reset="resetSourceCookie(source.key)"
  />
</template>

<script setup lang="ts">
import { computed, inject, onMounted, reactive, ref } from 'vue'
import { callCloudFunction } from '@/services/cloudFunction'
import CookieSourceCard, {
  type CookieHealthStatus,
  type CookieSourceStatus
} from './CookieSourceCard.vue'

type SourceKey = 'jisilu' | 'guoren' | 'tonghuashun' | 'fuyao'

interface SourceConfig {
  key: SourceKey
  title: string
  description: string
  placeholder: string
  helpText: string
  previewLabel: string
  inputLabel?: string
  saveButtonLabel?: string
  supportsReset: boolean
  configFn: string
  checkCall: { name: string; data: Record<string, any> }
  resetCall?: { name: string; data: Record<string, any> }
  checkSuccessFallback: string
  resetSuccessFallback: string
}

const showMessage: any = inject('showMessage')

const sourceConfigs: readonly SourceConfig[] = [
  {
    key: 'jisilu',
    title: '集思录 Cookie',
    description: '用于转债全景的实时列表和每日最新指数历史请求，与其他数据源独立保存。',
    placeholder: '在这里粘贴集思录网页版请求头中的完整 Cookie',
    helpText: '检查有效性只验证当前 Cookie；重置 Cookie 会重新登录，验证成功后再覆盖保存。',
    previewLabel: '脱敏预览',
    supportsReset: true,
    configFn: 'jisiluCookieConfig',
    checkCall: { name: 'strategyTaskGateway', data: { action: 'checkJisiluCookie' } },
    resetCall: { name: 'strategyTaskGateway', data: { action: 'resetJisiluCookie' } },
    checkSuccessFallback: '集思录 Cookie 状态正常',
    resetSuccessFallback: '集思录 Cookie 已重置'
  },
  {
    key: 'guoren',
    title: '果仁 Cookie',
    description: '用于果仁策略数据抓取，与其他数据源凭据独立保存。',
    placeholder: '在这里粘贴果仁网页版请求头中的完整 Cookie',
    helpText: '检查有效性只验证当前 Cookie；重置 Cookie 会重新登录，验证成功后再覆盖保存。',
    previewLabel: '脱敏预览',
    supportsReset: true,
    configFn: 'guorenCookieConfig',
    checkCall: { name: 'guorenCookieConfig', data: { action: 'check' } },
    resetCall: { name: 'guorenCookieConfig', data: { action: 'reset' } },
    checkSuccessFallback: '果仁 Cookie 状态正常',
    resetSuccessFallback: '果仁 Cookie 已重置'
  },
  {
    key: 'tonghuashun',
    title: '投资账本 Cookie',
    description: '用于账户观察页的实盘策略走势请求，完整凭证仅保存在云数据库。',
    placeholder: '在这里粘贴同花顺网页版请求头中的完整 Cookie',
    helpText: '保存后可使用“检查有效性”同时验证各个子账户，校验不会返回金额或持仓。',
    previewLabel: '凭证状态',
    supportsReset: false,
    configFn: 'tonghuashunAccountConfig',
    checkCall: { name: 'tonghuashunAccountConfig', data: { action: 'check' } },
    checkSuccessFallback: '同花顺子账户数据正常',
    resetSuccessFallback: ''
  },
  {
    key: 'fuyao',
    title: '同花顺金融数据 API Key',
    description: '用于纳指场外 QDII 申购额度参考、LOF 场内行情官方兜底与交易日历对账，完整凭据仅保存在云数据库。',
    placeholder: '在这里粘贴同花顺金融数据平台（fuyao.aicubes.cn/admin）签发的 API Key',
    helpText: '保存后点击“检查有效性”会同时校验 API Key 连通性与交易日历对账（只读，不修改现有日历）。',
    previewLabel: 'API Key 状态',
    inputLabel: 'API Key',
    saveButtonLabel: '保存 API Key',
    supportsReset: false,
    configFn: 'fuyaoApiConfig',
    checkCall: { name: 'fuyaoApiConfig', data: { action: 'check' } },
    checkSuccessFallback: '同花顺金融数据 API Key 状态正常',
    resetSuccessFallback: ''
  }
]

function createEmptyStatus(): CookieSourceStatus {
  return {
    configured: false,
    maskedCookie: '',
    updatedAt: '',
    lastCheckedAt: '',
    lastCheckStatus: '',
    lastCheckMessage: ''
  }
}

const statuses = reactive<Record<SourceKey, CookieSourceStatus>>({
  jisilu: createEmptyStatus(),
  guoren: createEmptyStatus(),
  tonghuashun: createEmptyStatus(),
  fuyao: createEmptyStatus()
})

const loadingState = reactive<
  Record<SourceKey, { saving: boolean; checking: boolean; resetting: boolean }>
>({
  jisilu: { saving: false, checking: false, resetting: false },
  guoren: { saving: false, checking: false, resetting: false },
  tonghuashun: { saving: false, checking: false, resetting: false },
  fuyao: { saving: false, checking: false, resetting: false }
})

const expandedSource = ref<SourceKey | null>(null)
const isCheckingAll = ref(false)

const anyBusy = computed(() =>
  (Object.keys(loadingState) as SourceKey[]).some(
    key => loadingState[key].saving || loadingState[key].checking || loadingState[key].resetting
  )
)

function getSourceConfig(key: SourceKey): SourceConfig {
  const match = sourceConfigs.find(item => item.key === key)
  if (!match) throw new Error(`未知数据源: ${key}`)
  return match
}

function normalizeHealthStatus(value: unknown): CookieHealthStatus {
  if (value === 'valid' || value === 'invalid' || value === 'refreshed') return value
  return ''
}

function pickNewerTimestamp(first: string, second: string): string {
  if (!first) return second
  if (!second) return first
  const firstMs = Date.parse(first)
  const secondMs = Date.parse(second)
  if (!Number.isFinite(firstMs)) return second
  if (!Number.isFinite(secondMs)) return first
  return firstMs >= secondMs ? first : second
}

async function fetchSourceStatus(key: SourceKey) {
  const config = getSourceConfig(key)
  try {
    const response: any = await callCloudFunction({
      name: config.configFn,
      data: { action: 'get' }
    })
    if (response.result?.success && response.result?.data) {
      const data = response.result.data
      statuses[key].configured = data.configured === true
      statuses[key].maskedCookie = data.maskedCookie || ''
      statuses[key].updatedAt = data.updatedAt || ''
      statuses[key].lastCheckedAt = data.lastCheckedAt || ''
      statuses[key].lastCheckStatus = normalizeHealthStatus(data.lastCheckStatus)
      if (!statuses[key].configured) {
        statuses[key].lastCheckMessage = ''
      } else if (!statuses[key].lastCheckMessage && data.lastCheckMessage) {
        statuses[key].lastCheckMessage = data.lastCheckMessage
      }
    }
  } catch (error) {
    console.error(`读取 ${config.title} 状态失败:`, error)
  }
}

function toggleSource(key: SourceKey) {
  expandedSource.value = expandedSource.value === key ? null : key
}

async function saveSourceCookie(key: SourceKey, cookie: string) {
  const config = getSourceConfig(key)
  const credentialLabel = config.inputLabel || 'Cookie'
  const trimmed = cookie.trim()
  if (!trimmed) {
    showMessage(`${credentialLabel}不能为空`, 'warning')
    return
  }

  loadingState[key].saving = true
  try {
    const response: any = await callCloudFunction({
      name: config.configFn,
      data: { action: 'update', cookie: trimmed }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '保存失败')
    }

    statuses[key].lastCheckMessage = ''
    statuses[key].lastCheckStatus = ''
    await fetchSourceStatus(key)
    expandedSource.value = null
    showMessage(`${config.title}已保存`, 'success')
  } catch (error: any) {
    showMessage(error.message || `${credentialLabel}保存失败`, 'error')
  } finally {
    loadingState[key].saving = false
  }
}

async function checkSourceCookie(key: SourceKey, silent = false): Promise<boolean> {
  const config = getSourceConfig(key)
  if (loadingState[key].checking) return false

  loadingState[key].checking = true
  try {
    const response: any = await callCloudFunction(config.checkCall)
    const result = response.result || {}
    const checkedAt = result.data?.checkedAt || new Date().toISOString()
    const message = result.message || result.msg || result.data?.message || ''
    const ok = result.success !== false && result.valid !== false && result.data?.valid !== false

    await fetchSourceStatus(key)
    statuses[key].lastCheckedAt = pickNewerTimestamp(statuses[key].lastCheckedAt, checkedAt)
    statuses[key].lastCheckStatus = ok ? 'valid' : 'invalid'
    statuses[key].lastCheckMessage = ok
      ? message || config.checkSuccessFallback
      : message || 'Cookie 已失效，请重新设置'

    if (!silent) {
      showMessage(statuses[key].lastCheckMessage, ok ? 'success' : 'error')
    }
    return ok
  } catch (error: any) {
    const errMsg = error.message || 'Cookie 状态检查失败'
    statuses[key].lastCheckStatus = 'invalid'
    statuses[key].lastCheckMessage = errMsg
    if (!silent) showMessage(errMsg, 'error')
    return false
  } finally {
    loadingState[key].checking = false
  }
}

async function resetSourceCookie(key: SourceKey) {
  const config = getSourceConfig(key)
  if (!config.resetCall || loadingState[key].resetting) return

  loadingState[key].resetting = true
  try {
    const response: any = await callCloudFunction(config.resetCall)
    const result = response.result || {}
    if (result.success === false) {
      throw new Error(result.message || result.msg || 'Cookie 重置失败')
    }

    const verifiedAt = result.data?.checkedAt || new Date().toISOString()
    const message = result.message || result.msg || config.resetSuccessFallback
    await fetchSourceStatus(key)
    statuses[key].lastCheckedAt = pickNewerTimestamp(statuses[key].lastCheckedAt, verifiedAt)
    if (!statuses[key].lastCheckStatus) {
      statuses[key].lastCheckStatus = 'refreshed'
    }
    statuses[key].lastCheckMessage = message
    showMessage(message, 'success')
  } catch (error: any) {
    showMessage(error.message || 'Cookie 重置失败', 'error')
  } finally {
    loadingState[key].resetting = false
  }
}

async function checkAllSources() {
  if (isCheckingAll.value || anyBusy.value) return
  isCheckingAll.value = true
  try {
    const results = await Promise.all(
      sourceConfigs.map(source => checkSourceCookie(source.key, true))
    )
    const passCount = results.filter(Boolean).length
    const failCount = results.length - passCount
    if (failCount === 0) {
      showMessage(`全部 ${results.length} 个数据源校验正常`, 'success')
    } else {
      showMessage(`校验完成：${passCount} 个正常，${failCount} 个异常，请查看卡片详情`, 'warning')
    }
  } finally {
    isCheckingAll.value = false
  }
}

onMounted(() => {
  void Promise.all(sourceConfigs.map(source => fetchSourceStatus(source.key)))
})
</script>

<style scoped>
@import './admin-common.css';

.data-source-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.75rem;
}

@media (max-width: 640px) {
  .data-source-toolbar > button {
    width: 100%;
  }
}
</style>

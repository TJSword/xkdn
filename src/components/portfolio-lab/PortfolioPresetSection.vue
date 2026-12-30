<template>
  <section class="preset-section" aria-label="我的方案管理">
    <div v-if="sharedScheme" class="shared-scheme-banner" role="status">
      <div class="shared-scheme-info">
        <div class="shared-scheme-title">
          <span class="shared-badge">🔗 正在查看分享方案</span>
          <strong>{{ sharedScheme.name || '好友分享的组合方案' }}</strong>
        </div>
        <p v-if="sharedScheme.note" class="shared-scheme-note">{{ sharedScheme.note }}</p>
        <p class="shared-scheme-formula">{{ summarizePortfolioFormula(sharedScheme.config, 4) }}</p>
      </div>
      <div class="shared-scheme-actions">
        <button
          type="button"
          class="preset-action-btn primary"
          :disabled="isSaving || isPresetLimitReached"
          :title="isPresetLimitReached ? `已达 ${MAX_PORTFOLIO_PRESETS} 个方案上限，请先删除旧方案` : '将此分享方案另存到我的方案'"
          @click="openSaveSharedModal"
        >
          {{ isPresetLimitReached ? '方案已满' : '保存到我的方案' }}
        </button>
        <button
          type="button"
          class="preset-action-btn subtle"
          :disabled="isSaving"
          @click="emit('dismiss-shared')"
        >
          退出分享
        </button>
      </div>
    </div>

    <div class="preset-header-row">
      <div class="preset-title-group">
        <span class="preset-heading">我的方案</span>
        <span class="preset-count-badge">{{ presets.length }} / {{ MAX_PORTFOLIO_PRESETS }}</span>
        <span :class="['preset-sync-pill', syncStatusClass]">
          <i class="sync-dot" aria-hidden="true"></i>
          {{ syncStatusText }}
        </span>
        <template v-if="activePreset && isDirty">
          <span class="preset-dirty-pill">● 参数已修改</span>
          <button
            type="button"
            class="preset-inline-btn accent"
            :disabled="isSaving || totalWeight !== 100"
            @click="handleQuickOverwrite"
          >
            {{ isSaving ? '更新中...' : '更新保存' }}
          </button>
          <button
            type="button"
            class="preset-inline-btn"
            :disabled="isSaving"
            @click="emit('revert-active')"
          >
            还原
          </button>
        </template>
      </div>

      <div class="preset-action-group">
        <button
          type="button"
          class="preset-action-btn share"
          :disabled="isSaving || totalWeight !== 100"
          :title="totalWeight !== 100 ? '请先将已选策略权重调整至 100%' : '生成当前组合方案分享链接'"
          @click="openShareModal"
        >
          分享方案
        </button>
        <button
          type="button"
          class="preset-action-btn primary"
          :disabled="isSaving || totalWeight !== 100"
          :title="totalWeight !== 100 ? '请先将已选策略权重调整至 100%' : '保存当前参数配置为方案'"
          @click="openSaveModal"
        >
          保存方案
        </button>
        <button
          v-if="presets.length > 0"
          type="button"
          class="preset-action-btn"
          :disabled="isSaving"
          @click="openManageModal"
        >
          管理方案
        </button>
        <button
          type="button"
          class="preset-action-btn subtle"
          :disabled="isSaving"
          @click="emit('reset-default')"
        >
          恢复初始配比
        </button>
      </div>
    </div>

    <div v-if="presets.length === 0" class="preset-empty-strip">
      还没有保存任何方案。调好策略权重、再平衡或杠杆参数后点击「保存方案」，支持跨设备云端同步与多方案横向 PK。
    </div>

    <div v-else class="preset-chip-list" role="list" aria-label="已保存的组合方案">
      <button
        v-for="preset in presets"
        :key="preset.id"
        type="button"
        role="listitem"
        :class="['preset-chip', { active: preset.id === activePresetId }]"
        :title="buildPresetTooltip(preset)"
        @click="emit('select', preset)"
      >
        <span class="preset-chip-top">
          <span v-if="preset.isDefault" class="preset-default-star" title="默认加载方案">★</span>
          <span class="preset-chip-name">{{ preset.name }}</span>
          <span v-if="preset.id === activePresetId && isDirty" class="preset-chip-dirty">改</span>
        </span>
        <span class="preset-chip-meta">
          <template v-if="preset.summary">
            保守年化 {{ preset.summary.conservativeAnnualizedReturn }}% · 回撤 {{ preset.summary.maxDrawdown }}%
          </template>
          <template v-else>
            {{ summarizePortfolioFormula(preset.config, 2) }}
          </template>
        </span>
      </button>
    </div>

    <!-- 保存方案弹窗 -->
    <div v-if="showSaveModal" class="modal-backdrop" @click.self="closeSaveModal">
      <div class="preset-modal" role="dialog" aria-modal="true" aria-labelledby="save-preset-title">
        <div class="modal-header">
          <div>
            <h2 id="save-preset-title" class="modal-title">保存组合方案</h2>
            <p class="modal-subtitle">
              保存当前策略权重、保守系数、再平衡规则、全天候杠杆与预测年限。
            </p>
          </div>
          <ModalCloseButton aria-label="关闭保存方案弹窗" @click="closeSaveModal" />
        </div>

        <form class="preset-form" @submit.prevent="submitSaveModal">
          <div v-if="activePreset" class="save-mode-switch" role="radiogroup" aria-label="保存方式">
            <label :class="['save-mode-option', { active: saveMode === 'overwrite' }]">
              <input v-model="saveMode" type="radio" value="overwrite" />
              <span>覆盖更新「{{ activePreset.name }}」</span>
            </label>
            <label
              :class="[
                'save-mode-option',
                { active: saveMode === 'new', disabled: isPresetLimitReached }
              ]"
            >
              <input
                v-model="saveMode"
                type="radio"
                value="new"
                :disabled="isPresetLimitReached"
              />
              <span>
                另存为新方案
                <small v-if="isPresetLimitReached">（已达 {{ MAX_PORTFOLIO_PRESETS }} 个上限）</small>
              </span>
            </label>
          </div>

          <label class="form-field">
            <span>方案名称 <em>*</em></span>
            <input
              v-model="saveName"
              type="text"
              maxlength="24"
              class="cyber-input"
              placeholder="例如：稳健核心版、杠杆进攻版"
              required
            />
          </label>

          <label class="form-field">
            <span>方案备注（选填）</span>
            <input
              v-model="saveNote"
              type="text"
              maxlength="80"
              class="cyber-input"
              placeholder="记录配比思路、适用行情或风控要求"
            />
          </label>

          <div class="form-field">
            <span>回测区间保存方式</span>
            <div class="date-mode-list">
              <label :class="['date-mode-option', { active: saveDateMode === 'auto_latest' }]">
                <input v-model="saveDateMode" type="radio" value="auto_latest" />
                <span>
                  <strong>自动对齐最新全区间</strong>
                  <small>每次打开自动取所选策略的全部共同交易日并跟随最新数据</small>
                </span>
              </label>
              <label :class="['date-mode-option', { active: saveDateMode === 'custom_start' }]">
                <input v-model="saveDateMode" type="radio" value="custom_start" />
                <span>
                  <strong>锁定起始日（{{ currentStartDate || '--' }}），结束日跟随最新数据</strong>
                  <small>适合锁定 2022-08-01 等关键起点进行持续跟踪</small>
                </span>
              </label>
              <label :class="['date-mode-option', { active: saveDateMode === 'fixed' }]">
                <input v-model="saveDateMode" type="radio" value="fixed" />
                <span>
                  <strong>固定当前区间（{{ currentStartDate || '--' }} 至 {{ currentEndDate || '--' }}）</strong>
                  <small>仅复盘特定历史阶段时锁定首尾日期</small>
                </span>
              </label>
            </div>
          </div>

          <label class="default-checkbox-row">
            <input v-model="saveIsDefault" type="checkbox" />
            <span>设为默认加载方案（下次进入组合实验室自动加载并回测）</span>
          </label>

          <div class="formula-preview">
            <div class="formula-preview-row">
              <span>成分配比</span>
              <strong>{{ previewFormulaText }}</strong>
            </div>
            <div class="formula-preview-row">
              <span>再平衡 / 杠杆</span>
              <strong>{{ previewRuleText }}</strong>
            </div>
            <div v-if="latestSummary" class="formula-preview-row">
              <span>指标快照</span>
              <strong>
                保守年化 {{ latestSummary.conservativeAnnualizedReturn }}% · 回撤 {{ latestSummary.maxDrawdown }}% · 卡玛 {{ latestSummary.calmar }}
              </strong>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="modal-secondary-btn" @click="closeSaveModal">取消</button>
            <button
              type="submit"
              class="modal-primary-btn"
              :disabled="isSaving || !saveName.trim() || (saveMode === 'new' && isPresetLimitReached)"
            >
              {{ isSaving ? '正在保存...' : saveMode === 'overwrite' ? '确认覆盖保存' : '保存为新方案' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 管理方案弹窗 -->
    <div v-if="showManageModal" class="modal-backdrop" @click.self="closeManageModal">
      <div
        class="preset-modal manage-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-preset-title"
      >
        <div class="modal-header">
          <div>
            <h2 id="manage-preset-title" class="modal-title">管理已保存方案</h2>
            <p class="modal-subtitle">
              共 {{ presets.length }} / {{ MAX_PORTFOLIO_PRESETS }} 个方案，支持设为默认、编辑备注与删除。
            </p>
          </div>
          <ModalCloseButton aria-label="关闭管理方案弹窗" @click="closeManageModal" />
        </div>

        <div v-if="presets.length === 0" class="manage-empty">
          暂无已保存的组合方案。
        </div>

        <div v-else class="manage-list">
          <div
            v-for="preset in presets"
            :key="preset.id"
            :class="['manage-item', { active: preset.id === activePresetId }]"
          >
            <template v-if="editingId === preset.id">
              <div class="manage-edit-form">
                <input
                  v-model="editName"
                  type="text"
                  maxlength="24"
                  class="cyber-input"
                  placeholder="方案名称"
                />
                <input
                  v-model="editNote"
                  type="text"
                  maxlength="80"
                  class="cyber-input"
                  placeholder="方案备注（选填）"
                />
                <div class="manage-edit-actions">
                  <button
                    type="button"
                    class="preset-inline-btn accent"
                    :disabled="isSaving || !editName.trim()"
                    @click="confirmInlineEdit(preset)"
                  >
                    保存修改
                  </button>
                  <button type="button" class="preset-inline-btn" @click="cancelInlineEdit">
                    取消
                  </button>
                </div>
              </div>
            </template>

            <template v-else>
              <div class="manage-item-info">
                <div class="manage-item-title">
                  <span v-if="preset.isDefault" class="default-tag">★ 默认</span>
                  <strong>{{ preset.name }}</strong>
                  <span v-if="preset.id === activePresetId" class="current-tag">当前</span>
                </div>
                <p v-if="preset.note" class="manage-item-note">{{ preset.note }}</p>
                <div class="manage-item-meta">
                  <span>{{ summarizePortfolioFormula(preset.config, 4) }}</span>
                  <span>再平衡：{{ formatRebalanceRuleText(preset.config.rebalance) }}</span>
                  <span v-if="preset.summary">
                    年化 {{ preset.summary.annualizedReturn }}% / 保守 {{ preset.summary.conservativeAnnualizedReturn }}% / 回撤 {{ preset.summary.maxDrawdown }}%
                  </span>
                  <span>更新于 {{ formatUpdatedTime(preset.updatedAtMs) }}</span>
                </div>
              </div>

              <div class="manage-item-actions">
                <button
                  type="button"
                  class="preset-inline-btn accent"
                  :disabled="isSaving"
                  @click="handleLoadFromManage(preset)"
                >
                  加载
                </button>
                <button
                  type="button"
                  class="preset-inline-btn"
                  :disabled="isSaving"
                  @click="emit('share-preset', preset)"
                >
                  分享
                </button>
                <button
                  type="button"
                  class="preset-inline-btn"
                  :disabled="isSaving"
                  @click="emit('set-default', preset.isDefault ? '' : preset.id)"
                >
                  {{ preset.isDefault ? '取消默认' : '设为默认' }}
                </button>
                <button
                  type="button"
                  class="preset-inline-btn"
                  :disabled="isSaving"
                  @click="startInlineEdit(preset)"
                >
                  编辑
                </button>
                <template v-if="confirmDeleteId === preset.id">
                  <button
                    type="button"
                    class="preset-inline-btn danger"
                    :disabled="isSaving"
                    @click="confirmDelete(preset.id)"
                  >
                    确认删除
                  </button>
                  <button
                    type="button"
                    class="preset-inline-btn"
                    @click="confirmDeleteId = ''"
                  >
                    取消
                  </button>
                </template>
                <button
                  v-else
                  type="button"
                  class="preset-inline-btn danger-ghost"
                  :disabled="isSaving"
                  @click="confirmDeleteId = preset.id"
                >
                  删除
                </button>
              </div>
            </template>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="modal-primary-btn" @click="closeManageModal">完成</button>
        </div>
      </div>
    </div>

    <!-- 分享方案弹窗 -->
    <div v-if="showShareModal" class="modal-backdrop" @click.self="closeShareModal">
      <div class="preset-modal" role="dialog" aria-modal="true" aria-labelledby="share-preset-title">
        <div class="modal-header">
          <div>
            <h2 id="share-preset-title" class="modal-title">分享组合方案</h2>
            <p class="modal-subtitle">
              生成专属直达链接，对方打开即可自动加载参数并完成回测（链接永久有效，需登录后查看回测数据）。
            </p>
          </div>
          <ModalCloseButton aria-label="关闭分享方案弹窗" @click="closeShareModal" />
        </div>

        <div class="preset-form">
          <label class="form-field">
            <span>分享名称（选填）</span>
            <input
              v-model="shareName"
              type="text"
              maxlength="24"
              class="cyber-input"
              placeholder="例如：稳健核心版、股债平衡配比"
            />
          </label>

          <label class="form-field">
            <span>分享备注（选填）</span>
            <input
              v-model="shareNote"
              type="text"
              maxlength="80"
              class="cyber-input"
              placeholder="向好友简单介绍这套配比的设计思路"
            />
          </label>

          <div class="form-field">
            <span>链接中的回测区间方式</span>
            <div class="date-mode-list">
              <label :class="['date-mode-option', { active: shareDateMode === 'auto_latest' }]">
                <input v-model="shareDateMode" type="radio" value="auto_latest" />
                <span>
                  <strong>自动对齐最新全区间</strong>
                  <small>对方打开时自动取所选策略的全部共同交易日</small>
                </span>
              </label>
              <label :class="['date-mode-option', { active: shareDateMode === 'custom_start' }]">
                <input v-model="shareDateMode" type="radio" value="custom_start" />
                <span>
                  <strong>锁定起始日（{{ currentStartDate || '--' }}），结束日跟随最新数据</strong>
                  <small>适合分享 2022-08-01 等关键起点后的持续表现</small>
                </span>
              </label>
              <label :class="['date-mode-option', { active: shareDateMode === 'fixed' }]">
                <input v-model="shareDateMode" type="radio" value="fixed" />
                <span>
                  <strong>固定当前区间（{{ currentStartDate || '--' }} 至 {{ currentEndDate || '--' }}）</strong>
                  <small>仅分享特定历史阶段复盘结果时使用</small>
                </span>
              </label>
            </div>
          </div>

          <div class="formula-preview">
            <div class="formula-preview-row">
              <span>成分配比</span>
              <strong>{{ previewFormulaText }}</strong>
            </div>
            <div class="formula-preview-row">
              <span>再平衡 / 杠杆</span>
              <strong>{{ previewRuleText }}</strong>
            </div>
          </div>

          <div v-if="shareEncodeError" class="share-error-tip" role="alert">
            {{ shareEncodeError }}
          </div>

          <div v-else class="form-field">
            <div class="share-field-header">
              <span>专属分享链接</span>
              <span v-if="shareUrlStale && !shareGenerating" class="share-stale-hint">
                参数已修改，请重新生成
              </span>
            </div>
            <div class="share-url-row">
              <input
                ref="shareUrlInputRef"
                :value="shareGenerating ? '正在生成分享链接...' : generatedShareUrl"
                type="text"
                readonly
                class="cyber-input share-url-input"
                aria-label="分享链接地址"
                @focus="selectShareUrlInput"
                @click="selectShareUrlInput"
              />
              <button
                v-if="shareUrlStale && !shareGenerating"
                type="button"
                class="preset-inline-btn accent"
                @click="generateShareLink()"
              >
                重新生成
              </button>
            </div>
            <p v-if="generatedShareUrl && !shareUrlIsShort" class="share-fallback-hint">
              当前为离线备用链接，同样可直接打开。
            </p>
          </div>

          <div class="modal-actions">
            <button type="button" class="modal-secondary-btn" @click="closeShareModal">关闭</button>
            <button
              type="button"
              class="modal-primary-btn"
              :disabled="shareGenerating"
              @click="handleShareModalPrimaryClick"
            >
              {{ sharePrimaryButtonText }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import ModalCloseButton from '@/components/ModalCloseButton.vue'
import { useMessage } from '@/composables/useMessage'
import {
  ALL_WEATHER_ID,
  MAX_PORTFOLIO_PRESETS,
  formatLeverageMultiplier,
  formatPlainPercent,
  formatRebalanceRuleText,
  inferDateRangeMode,
  summarizePortfolioFormula,
  type DateRangeMode,
  type PortfolioLabConfig,
  type PortfolioLabPreset,
  type PortfolioPresetSummary
} from '@/utils/portfolioLabEngine'
import { copyTextToClipboard } from '@/utils/portfolioLabShare'

const props = defineProps<{
  presets: PortfolioLabPreset[]
  activePresetId: string
  sharedScheme: { name: string; note: string; config: PortfolioLabConfig } | null
  isDirty: boolean
  isSaving: boolean
  isSyncing: boolean
  cloudSynced: boolean
  totalWeight: number
  currentConfig: PortfolioLabConfig
  minDate: string
  maxDate: string
  currentStartDate: string
  currentEndDate: string
  latestSummary: PortfolioPresetSummary | null
  createShareUrl: (payload: {
    name: string
    note: string
    config: PortfolioLabConfig
  }) => Promise<{ url: string; isShort: boolean }>
}>()

const emit = defineEmits<{
  (e: 'select', preset: PortfolioLabPreset): void
  (
    e: 'save',
    payload: {
      id?: string
      name: string
      note: string
      isDefault: boolean
      dateRangeMode: DateRangeMode
    }
  ): void
  (
    e: 'update-meta',
    payload: { presetId: string; name: string; note: string; isDefault?: boolean }
  ): void
  (e: 'set-default', presetId: string): void
  (e: 'delete', presetId: string): void
  (e: 'overwrite-active'): void
  (e: 'revert-active'): void
  (e: 'reset-default'): void
  (e: 'dismiss-shared'): void
  (e: 'share-preset', preset: PortfolioLabPreset): void
}>()

const { showMessage } = useMessage()

const showSaveModal = ref(false)
const showManageModal = ref(false)
const showShareModal = ref(false)

const saveMode = ref<'overwrite' | 'new'>('new')
const saveName = ref('')
const saveNote = ref('')
const saveDateMode = ref<DateRangeMode>('auto_latest')
const saveIsDefault = ref(false)

const shareName = ref('')
const shareNote = ref('')
const shareDateMode = ref<DateRangeMode>('auto_latest')
const shareCopied = ref(false)
const shareGenerating = ref(false)
const shareUrlIsShort = ref(true)
const shareUrlStale = ref(false)
const generatedShareUrl = ref('')
const shareEncodeError = ref('')
const shareUrlInputRef = ref<HTMLInputElement | null>(null)
let shareCopiedTimer: number | null = null
let shareRequestSeq = 0

const editingId = ref('')
const editName = ref('')
const editNote = ref('')
const confirmDeleteId = ref('')

const activePreset = computed(
  () => props.presets.find(item => item.id === props.activePresetId) || null
)

const isPresetLimitReached = computed(() => props.presets.length >= MAX_PORTFOLIO_PRESETS)

const syncStatusText = computed(() => {
  if (props.isSyncing) return '同步中...'
  return props.cloudSynced ? '云端已同步' : '本地暂存'
})

const syncStatusClass = computed(() => {
  if (props.isSyncing) return 'syncing'
  return props.cloudSynced ? 'synced' : 'local'
})

const previewFormulaText = computed(() => summarizePortfolioFormula(props.currentConfig, 6))

const previewRuleText = computed(() => {
  const rebalanceText = formatRebalanceRuleText(props.currentConfig.rebalance)
  const hasAllWeather = props.currentConfig.items.some(
    item => item.id === ALL_WEATHER_ID && item.selected
  )
  const leverageText =
    hasAllWeather && props.currentConfig.leverage.enabled && props.currentConfig.leverage.multiplier > 1
      ? `全天候 ${formatLeverageMultiplier(props.currentConfig.leverage.multiplier)} (${formatPlainPercent(props.currentConfig.leverage.financingRate)}/年)`
      : '未启用杠杆'
  return `${rebalanceText} · ${leverageText}`
})

const buildPresetTooltip = (preset: PortfolioLabPreset) => {
  const parts = [preset.name, summarizePortfolioFormula(preset.config, 6)]
  if (preset.note) parts.push(`备注：${preset.note}`)
  return parts.join('\n')
}

const formatUpdatedTime = (timestamp: number) => {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '--'
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

const buildShareDateRange = (mode: DateRangeMode) => {
  if (mode === 'auto_latest') {
    return { mode: 'auto_latest' as DateRangeMode, startDate: '', endDate: '' }
  }
  if (mode === 'custom_start') {
    return { mode: 'custom_start' as DateRangeMode, startDate: props.currentStartDate, endDate: '' }
  }
  return {
    mode: 'fixed' as DateRangeMode,
    startDate: props.currentStartDate,
    endDate: props.currentEndDate
  }
}

const sharePrimaryButtonText = computed(() => {
  if (shareGenerating.value) return '正在生成链接...'
  if (!generatedShareUrl.value || shareUrlStale.value) return '生成并复制链接'
  return shareCopied.value ? '✓ 已复制链接' : '复制分享链接'
})

const generateShareLink = async (options: { autoCopy?: boolean } = {}) => {
  const seq = ++shareRequestSeq
  shareGenerating.value = true
  shareEncodeError.value = ''
  shareCopied.value = false
  try {
    const config: PortfolioLabConfig = {
      ...props.currentConfig,
      dateRange: buildShareDateRange(shareDateMode.value)
    }
    const res = await props.createShareUrl({
      name: shareName.value.trim(),
      note: shareNote.value.trim(),
      config
    })
    if (seq !== shareRequestSeq) return
    generatedShareUrl.value = res.url
    shareUrlIsShort.value = res.isShort
    shareUrlStale.value = false
    if (options.autoCopy) {
      await handleCopyShareUrl()
    }
  } catch (error: any) {
    if (seq !== shareRequestSeq) return
    generatedShareUrl.value = ''
    shareEncodeError.value = error?.message || '无法生成分享链接'
  } finally {
    if (seq === shareRequestSeq) {
      shareGenerating.value = false
    }
  }
}

watch([shareName, shareNote, shareDateMode], () => {
  if (!showShareModal.value || shareGenerating.value) return
  if (generatedShareUrl.value) {
    shareUrlStale.value = true
    shareCopied.value = false
  }
})

const openShareModal = () => {
  if (props.totalWeight !== 100 || props.isSaving) return
  shareName.value = activePreset.value?.name || props.sharedScheme?.name || ''
  shareNote.value = activePreset.value?.note || props.sharedScheme?.note || ''
  if (activePreset.value) {
    shareDateMode.value = activePreset.value.config.dateRange.mode
  } else {
    shareDateMode.value = inferDateRangeMode(
      props.currentStartDate,
      props.currentEndDate,
      props.minDate,
      props.maxDate
    ).mode
  }
  generatedShareUrl.value = ''
  shareEncodeError.value = ''
  shareUrlIsShort.value = true
  shareUrlStale.value = false
  shareCopied.value = false
  showShareModal.value = true
  void generateShareLink()
}

const closeShareModal = () => {
  shareRequestSeq += 1
  showShareModal.value = false
  shareCopied.value = false
  shareGenerating.value = false
}

const selectShareUrlInput = () => {
  shareUrlInputRef.value?.select()
}

const handleShareModalPrimaryClick = () => {
  if (shareGenerating.value) return
  if (!generatedShareUrl.value || shareUrlStale.value) {
    void generateShareLink({ autoCopy: true })
    return
  }
  void handleCopyShareUrl()
}

const handleCopyShareUrl = async () => {
  if (!generatedShareUrl.value) return
  const copied = await copyTextToClipboard(generatedShareUrl.value)
  if (copied) {
    shareCopied.value = true
    if (shareCopiedTimer !== null) window.clearTimeout(shareCopiedTimer)
    shareCopiedTimer = window.setTimeout(() => {
      shareCopied.value = false
      shareCopiedTimer = null
    }, 2200)
    showMessage('分享链接已复制，发给好友即可直达该组合方案', 'success')
  } else {
    selectShareUrlInput()
    showMessage('自动复制失败，请手动复制输入框中的链接', 'info')
  }
}

onUnmounted(() => {
  if (shareCopiedTimer !== null) {
    window.clearTimeout(shareCopiedTimer)
    shareCopiedTimer = null
  }
})

const openSaveSharedModal = () => {
  if (!props.sharedScheme) return
  if (isPresetLimitReached.value) {
    showMessage(`已达 ${MAX_PORTFOLIO_PRESETS} 个方案上限，请先删除旧方案`, 'error')
    return
  }
  saveMode.value = 'new'
  saveName.value = props.sharedScheme.name || '分享组合方案'
  saveNote.value = props.sharedScheme.note
  saveDateMode.value = props.sharedScheme.config.dateRange.mode
  saveIsDefault.value = props.presets.length === 0
  showSaveModal.value = true
}

const openSaveModal = () => {
  if (activePreset.value) {
    saveMode.value = 'overwrite'
    saveName.value = activePreset.value.name
    saveNote.value = activePreset.value.note
    saveDateMode.value = activePreset.value.config.dateRange.mode
    saveIsDefault.value = activePreset.value.isDefault
  } else {
    saveMode.value = 'new'
    saveName.value = ''
    saveNote.value = ''
    saveDateMode.value = 'auto_latest'
    saveIsDefault.value = props.presets.length === 0
  }
  showSaveModal.value = true
}

watch(saveMode, mode => {
  if (mode === 'overwrite' && activePreset.value) {
    saveName.value = activePreset.value.name
    saveNote.value = activePreset.value.note
    saveDateMode.value = activePreset.value.config.dateRange.mode
    saveIsDefault.value = activePreset.value.isDefault
  } else if (mode === 'new' && activePreset.value && saveName.value === activePreset.value.name) {
    saveName.value = `${activePreset.value.name.slice(0, 20)} 副本`
    saveIsDefault.value = false
  }
})

const closeSaveModal = () => {
  showSaveModal.value = false
}

const submitSaveModal = () => {
  const cleanName = saveName.value.trim()
  if (!cleanName || props.isSaving) return
  if (saveMode.value === 'new' && isPresetLimitReached.value) return
  emit('save', {
    id: saveMode.value === 'overwrite' && activePreset.value ? activePreset.value.id : undefined,
    name: cleanName,
    note: saveNote.value.trim(),
    isDefault: saveIsDefault.value,
    dateRangeMode: saveDateMode.value
  })
  showSaveModal.value = false
}

const handleQuickOverwrite = () => {
  if (!activePreset.value || props.isSaving || props.totalWeight !== 100) return
  emit('overwrite-active')
}

const openManageModal = () => {
  editingId.value = ''
  confirmDeleteId.value = ''
  showManageModal.value = true
}

const closeManageModal = () => {
  editingId.value = ''
  confirmDeleteId.value = ''
  showManageModal.value = false
}

const startInlineEdit = (preset: PortfolioLabPreset) => {
  confirmDeleteId.value = ''
  editingId.value = preset.id
  editName.value = preset.name
  editNote.value = preset.note
}

const cancelInlineEdit = () => {
  editingId.value = ''
}

const confirmInlineEdit = (preset: PortfolioLabPreset) => {
  const cleanName = editName.value.trim()
  if (!cleanName) return
  emit('update-meta', {
    presetId: preset.id,
    name: cleanName,
    note: editNote.value.trim()
  })
  editingId.value = ''
}

const confirmDelete = (presetId: string) => {
  confirmDeleteId.value = ''
  emit('delete', presetId)
}

const handleLoadFromManage = (preset: PortfolioLabPreset) => {
  emit('select', preset)
  closeManageModal()
}
</script>

<style scoped>
.preset-section {
  padding-bottom: 1.1rem;
  margin-bottom: 1.2rem;
  border-bottom: 1px dashed rgb(255 255 255 / 12%);
}

.shared-scheme-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.78rem 0.95rem;
  margin-bottom: 0.95rem;
  background: rgb(56 189 248 / 10%);
  border: 1px solid rgb(56 189 248 / 38%);
  border-radius: 10px;
  gap: 0.85rem;
  flex-wrap: wrap;
}

.shared-scheme-info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 0.22rem;
}

.shared-scheme-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.shared-scheme-title strong {
  font-size: 0.92rem;
  color: #f8fafc;
}

.shared-badge {
  padding: 0.1rem 0.48rem;
  font-size: 0.72rem;
  color: #7dd3fc;
  background: rgb(56 189 248 / 16%);
  border: 1px solid rgb(56 189 248 / 38%);
  border-radius: 999px;
}

.shared-scheme-note {
  margin: 0;
  font-size: 0.78rem;
  color: #dbeafe;
}

.shared-scheme-formula {
  margin: 0;
  font-size: 0.75rem;
  color: #93c5fd;
}

.shared-scheme-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.preset-action-btn.share {
  color: #bae6fd;
  background: rgb(56 189 248 / 14%);
  border-color: rgb(56 189 248 / 45%);
}

.preset-action-btn.share:hover:not(:disabled) {
  color: #f0f9ff;
  background: rgb(56 189 248 / 24%);
  border-color: #38bdf8;
}

.share-url-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.share-field-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.share-stale-hint {
  font-size: 0.74rem;
  color: #fbbf24;
}

.share-fallback-hint {
  margin: 0.25rem 0 0;
  font-size: 0.74rem;
  color: #94a3b8;
}

.share-url-input {
  width: 100%;
  font-size: 0.8rem;
  font-family: ui-monospace, Consolas, monospace;
  color: #cbd5e1;
}

.share-error-tip {
  padding: 0.6rem 0.75rem;
  font-size: 0.8rem;
  color: #fca5a5;
  background: rgb(239 68 68 / 10%);
  border: 1px solid rgb(239 68 68 / 35%);
  border-radius: 6px;
}

.preset-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.preset-title-group {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
}

.preset-heading {
  font-size: 0.92rem;
  color: #e2e8f0;
  font-weight: 700;
}

.preset-count-badge {
  padding: 0.12rem 0.45rem;
  font-size: 0.74rem;
  color: #cbd5e1;
  background: rgb(255 255 255 / 6%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 999px;
}

.preset-sync-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.12rem 0.5rem;
  font-size: 0.72rem;
  color: #94a3b8;
  background: rgb(148 163 184 / 10%);
  border: 1px solid rgb(148 163 184 / 24%);
  border-radius: 999px;
  gap: 0.35rem;
}

.sync-dot {
  width: 6px;
  height: 6px;
  background: #94a3b8;
  border-radius: 50%;
}

.preset-sync-pill.synced {
  color: #6ee7b7;
  background: rgb(16 185 129 / 12%);
  border-color: rgb(16 185 129 / 32%);
}

.preset-sync-pill.synced .sync-dot {
  background: #34d399;
}

.preset-sync-pill.local {
  color: #fcd34d;
  background: rgb(245 158 11 / 12%);
  border-color: rgb(245 158 11 / 32%);
}

.preset-sync-pill.local .sync-dot {
  background: #fbbf24;
}

.preset-sync-pill.syncing .sync-dot {
  background: #818cf8;
}

.preset-dirty-pill {
  font-size: 0.76rem;
  color: #fbbf24;
  font-weight: 600;
}

.preset-action-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.preset-action-btn,
.preset-inline-btn {
  padding: 0.34rem 0.72rem;
  font-size: 0.8rem;
  white-space: nowrap;
  color: #d6deff;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(255 255 255 / 14%);
  border-radius: 6px;
  transition: all 0.2s ease;
  cursor: pointer;
}

.preset-action-btn:hover:not(:disabled),
.preset-inline-btn:hover:not(:disabled) {
  color: #fff;
  background: rgb(99 102 241 / 14%);
  border-color: var(--theme-color);
}

.preset-action-btn.primary,
.preset-inline-btn.accent {
  color: #f4f5ff;
  background: rgb(99 102 241 / 22%);
  border-color: rgb(99 102 241 / 62%);
}

.preset-action-btn.primary:hover:not(:disabled),
.preset-inline-btn.accent:hover:not(:disabled) {
  background: rgb(99 102 241 / 34%);
  box-shadow: 0 0 12px var(--theme-shadow);
}

.preset-action-btn.subtle {
  color: #94a3b8;
  background: transparent;
}

.preset-inline-btn.danger-ghost {
  color: #fca5a5;
  border-color: rgb(248 113 113 / 28%);
}

.preset-inline-btn.danger {
  color: #fff;
  background: rgb(220 38 38 / 55%);
  border-color: rgb(248 113 113 / 75%);
}

.preset-action-btn:disabled,
.preset-inline-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.preset-empty-strip {
  padding: 0.65rem 0.85rem;
  font-size: 0.82rem;
  color: #94a3b8;
  background: rgb(255 255 255 / 2.5%);
  border: 1px dashed rgb(255 255 255 / 12%);
  border-radius: 8px;
}

.preset-chip-list {
  display: flex;
  overflow-x: auto;
  padding-bottom: 0.2rem;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.preset-chip {
  display: flex;
  padding: 0.52rem 0.8rem;
  min-width: 156px;
  max-width: 260px;
  text-align: left;
  color: #e2e8f0;
  background: rgb(255 255 255 / 3.5%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 8px;
  transition: all 0.2s ease;
  flex-direction: column;
  gap: 0.2rem;
  cursor: pointer;
}

.preset-chip:hover {
  background: rgb(99 102 241 / 10%);
  border-color: rgb(99 102 241 / 45%);
}

.preset-chip.active {
  background: rgb(99 102 241 / 18%);
  border-color: var(--theme-color);
  box-shadow: 0 0 14px rgb(99 102 241 / 28%);
}

.preset-chip-top {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 0.35rem;
}

.preset-default-star {
  font-size: 0.82rem;
  color: #fbbf24;
  flex-shrink: 0;
}

.preset-chip-name {
  overflow: hidden;
  font-size: 0.88rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.preset-chip-dirty {
  padding: 0 0.26rem;
  font-size: 0.65rem;
  color: #fbbf24;
  background: rgb(245 158 11 / 18%);
  border: 1px solid rgb(245 158 11 / 45%);
  border-radius: 4px;
  flex-shrink: 0;
}

.preset-chip-meta {
  overflow: hidden;
  font-size: 0.72rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #94a3b8;
}

/* Modal */
.modal-backdrop {
  position: fixed;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  background: var(--xk-modal-backdrop);
  inset: 0;
  backdrop-filter: var(--xk-modal-blur);
}

.preset-modal {
  overflow-y: auto;
  padding: 1.4rem;
  width: min(560px, 100%);
  max-height: 90vh;
  background: linear-gradient(160deg, #151b2f 0%, #0c1222 100%);
  border: 1px solid rgb(99 102 241 / 42%);
  border-radius: var(--xk-modal-radius);
  box-shadow: var(--xk-modal-shadow);
}

.manage-modal {
  width: min(740px, 100%);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 0.8rem;
  margin-bottom: 1.1rem;
  gap: 1rem;
  border-bottom: 1px solid rgb(255 255 255 / 10%);
}

.modal-title {
  margin: 0 0 0.25rem;
  font-size: 1.15rem;
}

.modal-subtitle {
  margin: 0;
  font-size: 0.82rem;
  color: #b0c4de;
}

.preset-form {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.save-mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.65rem;
}

.save-mode-option {
  display: flex;
  align-items: center;
  padding: 0.65rem 0.75rem;
  font-size: 0.84rem;
  color: #cbd5e1;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 8px;
  gap: 0.45rem;
  cursor: pointer;
}

.save-mode-option.active {
  color: #fff;
  background: rgb(99 102 241 / 14%);
  border-color: rgb(99 102 241 / 55%);
}

.save-mode-option.disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.save-mode-option input {
  accent-color: var(--theme-color);
}

.form-field {
  display: flex;
  font-size: 0.84rem;
  color: #b0c4de;
  flex-direction: column;
  gap: 0.4rem;
}

.form-field em {
  color: #f87171;
  font-style: normal;
}

.cyber-input {
  padding: 0.52rem 0.7rem;
  font-size: 0.9rem;
  font-family: inherit;
  color: #fff;
  background: rgb(0 0 0 / 32%);
  border: 1px solid rgb(99 102 241 / 48%);
  border-radius: 6px;
  outline: none;
}

.cyber-input:focus {
  border-color: var(--theme-color);
  box-shadow: 0 0 0 2px rgb(99 102 241 / 25%);
}

.date-mode-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.date-mode-option {
  display: flex;
  align-items: flex-start;
  padding: 0.65rem 0.75rem;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 8px;
  gap: 0.55rem;
  cursor: pointer;
}

.date-mode-option.active {
  background: rgb(99 102 241 / 12%);
  border-color: rgb(99 102 241 / 52%);
}

.date-mode-option input {
  margin-top: 0.18rem;
  accent-color: var(--theme-color);
}

.date-mode-option > span {
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
}

.date-mode-option strong {
  font-size: 0.84rem;
  color: #e2e8f0;
}

.date-mode-option small {
  font-size: 0.74rem;
  color: #94a3b8;
}

.default-checkbox-row {
  display: flex;
  align-items: center;
  font-size: 0.85rem;
  color: #e2e8f0;
  gap: 0.5rem;
  cursor: pointer;
}

.default-checkbox-row input {
  accent-color: var(--theme-color);
}

.formula-preview {
  display: flex;
  padding: 0.7rem 0.85rem;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 8px;
  flex-direction: column;
  gap: 0.35rem;
}

.formula-preview-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
  color: #94a3b8;
  gap: 0.75rem;
}

.formula-preview-row strong {
  text-align: right;
  color: #e2e8f0;
  font-weight: 500;
}

.manage-empty {
  padding: 2rem 1rem;
  font-size: 0.9rem;
  text-align: center;
  color: #94a3b8;
}

.manage-list {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.manage-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 0.85rem;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 8px;
  gap: 0.85rem;
}

.manage-item.active {
  background: rgb(99 102 241 / 8%);
  border-color: rgb(99 102 241 / 55%);
}

.manage-item-info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 0.3rem;
}

.manage-item-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.default-tag {
  padding: 0.08rem 0.4rem;
  font-size: 0.68rem;
  color: #fbbf24;
  background: rgb(245 158 11 / 16%);
  border: 1px solid rgb(245 158 11 / 38%);
  border-radius: 999px;
}

.current-tag {
  padding: 0.08rem 0.4rem;
  font-size: 0.68rem;
  color: #c7d2fe;
  background: rgb(99 102 241 / 22%);
  border: 1px solid rgb(99 102 241 / 48%);
  border-radius: 999px;
}

.manage-item-note {
  margin: 0;
  font-size: 0.78rem;
  color: #cbd5e1;
}

.manage-item-meta {
  display: flex;
  font-size: 0.74rem;
  color: #94a3b8;
  flex-direction: column;
  gap: 0.16rem;
}

.manage-item-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.manage-edit-form {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 0.55rem;
}

.manage-edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.45rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 1.1rem;
  gap: 0.75rem;
}

.modal-secondary-btn,
.modal-primary-btn {
  padding: 0.55rem 1rem;
  border: 1px solid transparent;
  border-radius: 6px;
  font-weight: bold;
  cursor: pointer;
}

.modal-secondary-btn {
  color: #b0c4de;
  background: transparent;
  border-color: rgb(255 255 255 / 18%);
}

.modal-primary-btn {
  color: #f4f5ff;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--theme-color) 18%, transparent),
    transparent
  );
  border-color: color-mix(in srgb, var(--theme-color) 72%, transparent);
  box-shadow: 0 0 14px var(--theme-shadow);
}

.modal-primary-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .preset-chip {
    min-width: calc(50% - 0.35rem);
    max-width: none;
    flex: 1 1 calc(50% - 0.35rem);
  }

  .save-mode-switch {
    grid-template-columns: 1fr;
  }

  .manage-item {
    flex-direction: column;
  }

  .manage-item-actions {
    justify-content: flex-start;
  }

  .formula-preview-row {
    flex-direction: column;
    gap: 0.15rem;
  }

  .formula-preview-row strong {
    text-align: left;
  }
}
</style>

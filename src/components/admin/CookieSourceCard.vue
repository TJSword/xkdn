<template>
  <section class="content-card admin-section cookie-config-card" :class="{ expanded }">
    <div
      class="cookie-card-summary-toggle"
      role="button"
      tabindex="0"
      :aria-expanded="expanded"
      :aria-controls="`${sourceId}-cookie-editor`"
      :aria-label="expanded ? `收起${title}编辑区` : `展开${title}编辑区`"
      @click="emit('toggle')"
      @keydown.enter="emit('toggle')"
      @keydown.space.prevent="emit('toggle')"
    >
      <div class="card-header-with-toggle">
        <div>
          <h2 class="card-title">{{ title }}</h2>
          <p class="card-description">{{ description }}</p>
        </div>
        <div class="cookie-card-state">
          <span :class="['status-pill', healthBadge.variant]">
            {{ healthBadge.label }}
          </span>
        </div>
      </div>

      <div class="cookie-summary-grid">
        <div class="cookie-summary-item">
          <span>{{ previewLabel }}</span>
          <strong>{{ status.maskedCookie || '--' }}</strong>
        </div>
        <div class="cookie-summary-item">
          <span>更新时间</span>
          <strong>{{ formatAdminDateTime(status.updatedAt) }}</strong>
        </div>
        <div class="cookie-summary-item">
          <span>最近校验</span>
          <strong>{{ formatAdminDateTime(status.lastCheckedAt) }}</strong>
        </div>
      </div>

      <p
        v-if="status.lastCheckMessage"
        class="cookie-check-callout"
        :class="{ invalid: status.lastCheckStatus === 'invalid' }"
      >
        {{ status.lastCheckMessage }}
      </p>
    </div>

    <div
      v-if="expanded"
      :id="`${sourceId}-cookie-editor`"
      class="settings-panel cookie-editor-panel"
    >
      <label class="form-label" :for="`${sourceId}-cookie-input`">{{ inputLabel }}</label>
      <textarea
        :id="`${sourceId}-cookie-input`"
        v-model="draftCookie"
        class="cookie-textarea"
        :placeholder="placeholder"
      ></textarea>
      <p class="form-help">{{ helpText }}</p>

      <div class="settings-actions">
        <button
          class="button-primary"
          type="button"
          :disabled="busy || !draftCookie.trim()"
          @click="handleSave"
        >
          {{ saving ? '保存中...' : saveButtonLabel }}
        </button>
        <button
          class="button-secondary"
          type="button"
          :disabled="busy"
          @click="emit('check')"
        >
          {{ checking ? '检查中...' : '检查有效性' }}
        </button>
        <template v-if="supportsReset">
          <template v-if="confirmingReset">
            <button
              class="button-danger"
              type="button"
              :disabled="busy"
              @click="handleConfirmReset"
            >
              {{ resetting ? '重置中...' : '确认重置' }}
            </button>
            <button
              class="button-secondary"
              type="button"
              :disabled="busy"
              @click="confirmingReset = false"
            >
              取消
            </button>
          </template>
          <button
            v-else
            class="button-secondary"
            type="button"
            :disabled="busy"
            @click="confirmingReset = true"
          >
            {{ resetting ? '重置中...' : '重置 Cookie' }}
          </button>
        </template>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { formatAdminDateTime } from '@/utils/adminFormatters'

export type CookieHealthStatus = '' | 'valid' | 'invalid' | 'refreshed'

export interface CookieSourceStatus {
  configured: boolean
  maskedCookie: string
  updatedAt: string
  lastCheckedAt: string
  lastCheckStatus: CookieHealthStatus
  lastCheckMessage: string
}

const props = withDefaults(
  defineProps<{
    sourceId: string
    title: string
    description: string
    placeholder: string
    helpText: string
    previewLabel?: string
    inputLabel?: string
    saveButtonLabel?: string
    status: CookieSourceStatus
    expanded: boolean
    saving: boolean
    checking: boolean
    resetting?: boolean
    supportsReset?: boolean
  }>(),
  {
    previewLabel: '脱敏预览',
    inputLabel: 'Cookie 内容',
    saveButtonLabel: '保存 Cookie',
    resetting: false,
    supportsReset: false
  }
)

const emit = defineEmits<{
  (e: 'toggle'): void
  (e: 'save', cookie: string): void
  (e: 'check'): void
  (e: 'reset'): void
}>()

const draftCookie = ref('')
const confirmingReset = ref(false)

const busy = computed(() => props.saving || props.checking || props.resetting)

const healthBadge = computed(() => {
  if (!props.status.configured) {
    return { label: '未配置', variant: 'warning' }
  }
  if (props.status.lastCheckStatus === 'invalid') {
    return { label: '已失效', variant: 'danger' }
  }
  if (
    props.status.lastCheckStatus === 'valid' ||
    props.status.lastCheckStatus === 'refreshed'
  ) {
    return { label: '状态正常', variant: 'success' }
  }
  return { label: '已配置（待校验）', variant: 'info' }
})

watch(
  () => props.status.updatedAt,
  (nextValue, prevValue) => {
    if (nextValue && nextValue !== prevValue) {
      draftCookie.value = ''
    }
  }
)

watch(
  () => props.expanded,
  expanded => {
    if (!expanded) {
      confirmingReset.value = false
    }
  }
)

function handleSave() {
  if (!draftCookie.value.trim()) return
  emit('save', draftCookie.value)
}

function handleConfirmReset() {
  confirmingReset.value = false
  emit('reset')
}
</script>

<style scoped>
@import './admin-common.css';

.cookie-config-card {
  padding: 1rem 1.1rem;
}

.cookie-config-card + .cookie-config-card {
  margin-top: 0.75rem;
}

.cookie-config-card.expanded {
  border-color: rgb(0 170 255 / 38%);
}

.cookie-config-card .card-header-with-toggle {
  align-items: center;
  margin-bottom: 0.75rem;
}

.cookie-card-summary-toggle {
  border-radius: 8px;
  outline: none;
  cursor: pointer;
}

.cookie-card-summary-toggle:focus-visible {
  box-shadow: 0 0 0 2px rgb(0 170 255 / 28%);
}

.cookie-card-state {
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

.cookie-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.65rem;
}

.cookie-summary-item {
  display: grid;
  padding: 0.62rem 0.75rem;
  min-width: 0;
  background: rgb(0 0 0 / 16%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 6px;
  gap: 0.25rem;
}

.cookie-summary-item span {
  font-size: 0.76rem;
  color: #8392a5;
}

.cookie-summary-item strong {
  overflow: hidden;
  font-size: 0.86rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #e8f1fb;
  font-weight: 600;
}

.cookie-check-callout {
  padding: 0.55rem 0.75rem;
  margin: 0.65rem 0 0;
  font-size: 0.82rem;
  color: #9bdcff;
  background: rgb(0 170 255 / 8%);
  border: 1px solid rgb(0 170 255 / 22%);
  border-radius: 6px;
}

.cookie-check-callout.invalid {
  color: #fecaca;
  background: rgb(239 68 68 / 12%);
  border-color: rgb(239 68 68 / 30%);
}

.settings-panel {
  padding: 1rem;
  background: rgb(0 0 0 / 16%);
  border: 1px solid rgb(255 255 255 / 9%);
  border-radius: 8px;
}

.cookie-editor-panel {
  margin-top: 0.85rem;
}

.cookie-textarea {
  min-height: 130px;
  font-family: Consolas, Monaco, monospace;
  line-height: 1.5;
  resize: vertical;
}

.settings-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

@media (max-width: 640px) {
  .cookie-config-card .card-header-with-toggle {
    align-items: stretch;
  }

  .cookie-card-state {
    justify-content: flex-start;
  }

  .cookie-summary-grid {
    grid-template-columns: 1fr;
  }

  .settings-actions {
    align-items: stretch;
  }

  .settings-actions > button {
    flex: 1 1 auto;
  }
}
</style>

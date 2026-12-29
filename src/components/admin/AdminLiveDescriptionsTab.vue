<template>
  <section class="content-card admin-section">
    <div class="card-header-with-toggle">
      <div>
        <h2 class="card-title">实盘策略说明</h2>
        <p class="card-description">编辑老何实盘页面的策略公开介绍，保存后用于策略悬停说明。</p>
      </div>
      <span v-if="isDirty" class="status-pill warning">有未保存修改</span>
    </div>

    <p v-if="liveDescriptionsLoading" class="form-help">正在读取策略说明…</p>
    <p v-if="liveDescriptionsError" class="error-callout" role="alert">
      {{ liveDescriptionsError }}
      <button class="button-secondary retry-button" type="button" @click="loadLiveDescriptions">
        重试
      </button>
    </p>
    <p v-if="!liveDescriptionsLoading && !liveDescriptionsError && !liveStrategies.length" class="form-help">
      暂无实盘策略。
    </p>

    <form v-if="liveStrategies.length" class="description-form" @submit.prevent="saveDescription">
      <label class="form-label" for="description-strategy">策略</label>
      <div class="description-select">
        <select
          id="description-strategy"
          class="form-input admin-select"
          :value="editingStrategyId"
          :disabled="savingDescription"
          @change="handleStrategyChange"
        >
          <option
            v-for="strategy in liveStrategies"
            :key="strategy.strategyId"
            :value="strategy.strategyId"
          >
            {{ strategy.name }}
          </option>
        </select>
      </div>

      <label class="form-label" for="strategy-description">公开说明</label>
      <textarea
        id="strategy-description"
        v-model="descriptionDraft"
        class="form-input description-textarea"
        :disabled="savingDescription"
        maxlength="1000"
        rows="7"
        placeholder="填写策略的基本介绍、投资范围或执行思路"
      ></textarea>
      <small class="description-hint">
        {{ descriptionDraft.length }} / 1000 · 保存后向所有可访问实盘页面的用户展示，请勿填写账户金额、个人信息或私密备注。
      </small>
      <p v-if="descriptionMessage" class="description-status" role="status">
        {{ descriptionMessage }}
      </p>
      <div class="description-actions">
        <button
          v-if="isDirty"
          class="button-secondary"
          type="button"
          :disabled="savingDescription"
          @click="resetDescriptionDraft"
        >
          放弃修改
        </button>
        <button class="button-primary" type="submit" :disabled="savingDescription">
          {{ savingDescription ? '保存中…' : '保存说明' }}
        </button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getLiveOverview, saveLiveStrategyDescription } from '@/services/liveAccount'
import type { LiveStrategy } from '@/services/liveAccount'

const liveStrategies = ref<LiveStrategy[]>([])
const liveDescriptionsLoading = ref(false)
const liveDescriptionsError = ref('')
const editingStrategyId = ref('')
const savedDescription = ref('')
const descriptionDraft = ref('')
const savingDescription = ref(false)
const descriptionMessage = ref('')

const isDirty = computed(() => descriptionDraft.value !== savedDescription.value)

function syncDraftToStrategy(strategyId: string) {
  const current =
    liveStrategies.value.find(strategy => strategy.strategyId === strategyId)?.description || ''
  savedDescription.value = current
  descriptionDraft.value = current
  descriptionMessage.value = ''
}

function resetDescriptionDraft() {
  syncDraftToStrategy(editingStrategyId.value)
}

function handleStrategyChange(event: Event) {
  const target = event.target as HTMLSelectElement
  const nextId = target.value
  if (nextId === editingStrategyId.value) return

  if (
    isDirty.value &&
    !window.confirm('当前策略说明有未保存的修改，切换策略将丢失更改，确认切换？')
  ) {
    target.value = editingStrategyId.value
    return
  }

  editingStrategyId.value = nextId
  syncDraftToStrategy(nextId)
}

async function loadLiveDescriptions() {
  if (liveDescriptionsLoading.value) return
  liveDescriptionsLoading.value = true
  liveDescriptionsError.value = ''
  try {
    liveStrategies.value = (await getLiveOverview()).strategies
    editingStrategyId.value = liveStrategies.value[0]?.strategyId || ''
    syncDraftToStrategy(editingStrategyId.value)
  } catch (cause: any) {
    liveDescriptionsError.value = cause?.message || '读取策略说明失败'
  } finally {
    liveDescriptionsLoading.value = false
  }
}

async function saveDescription() {
  if (savingDescription.value || !editingStrategyId.value) return
  savingDescription.value = true
  descriptionMessage.value = ''
  try {
    const saved = await saveLiveStrategyDescription(
      editingStrategyId.value,
      descriptionDraft.value
    )
    const strategy = liveStrategies.value.find(item => item.strategyId === saved.strategyId)
    if (strategy) strategy.description = saved.description
    savedDescription.value = saved.description
    descriptionDraft.value = saved.description
    descriptionMessage.value = '已保存，页面中的策略说明已更新。'
  } catch (cause: any) {
    descriptionMessage.value = cause?.message || '保存失败，请重试。'
  } finally {
    savingDescription.value = false
  }
}

onMounted(() => {
  void loadLiveDescriptions()
})
</script>

<style scoped>
@import './admin-common.css';

.description-form {
  display: grid;
  gap: 0.75rem;
}

.description-select {
  position: relative;
}

.description-select select {
  padding-right: 2.75rem;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}

.description-select select::picker-icon {
  display: none;
}

.description-select::after {
  position: absolute;
  top: 50%;
  right: 1rem;
  width: 7px;
  height: 7px;
  border-right: 1.5px solid #b0c4de;
  border-bottom: 1.5px solid #b0c4de;
  content: '';
  transform: translateY(-70%) rotate(45deg);
  pointer-events: none;
}

.description-textarea {
  resize: vertical;
}

.description-hint {
  color: #8fa1b8;
  line-height: 1.6;
}

.description-status {
  margin: 0;
  font-size: 0.88rem;
  color: #9bdcff;
}

.description-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.error-callout {
  display: flex;
  align-items: center;
  margin: 0 0 1rem;
  color: #fecaca;
  gap: 0.75rem;
}

.retry-button {
  min-height: 28px;
}
</style>

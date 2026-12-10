<template>
  <section class="content-card admin-section">
    <div class="card-header-with-toggle">
      <div>
        <h2 class="card-title">策略数据健康看板</h2>
        <p class="card-description">
          巡检各核心策略的最近收盘净值、分时快照与最新持仓生成情况。
        </p>
      </div>
      <div class="health-header-actions">
        <span v-if="healthReport" :class="['status-pill', healthReport.healthy ? 'success' : 'danger']">
          {{ healthReport.healthy ? '全部正常' : `发现 ${healthReport.issueCount} 项异常` }}
        </span>
        <button
          class="button-secondary"
          type="button"
          :disabled="isLoadingHealth"
          @click="loadStrategyHealth(false)"
        >
          {{ isLoadingHealth ? '巡检中...' : '刷新巡检' }}
        </button>
      </div>
    </div>

    <StrategyLoading
      v-if="isLoadingHealth && !healthReport"
      mode="inline"
      title="正在执行策略数据巡检"
      description="核对各策略收盘净值与最新分时快照"
      monogram="CHK"
    />

    <p v-else-if="healthNotice" class="health-notice">
      {{ healthNotice }}
    </p>

    <template v-else-if="healthReport">
      <div class="health-meta">
        <span>参考交易日：<strong>{{ healthReport.tradeDate }}</strong></span>
        <span>市场阶段：<strong>{{ healthReport.marketPhaseLabel || (healthReport.isTradingDay ? 'A股交易日' : '休市日') }}</strong></span>
        <span>收盘净值基准：<strong>{{ healthReport.expectedBaseDate || healthReport.tradeDate }}</strong></span>
        <span>巡检时间：<strong>{{ healthReport.checkedAt }}</strong></span>
      </div>

      <div v-if="healthReport.issues.length" class="health-issues-box">
        <strong>待关注异常</strong>
        <ul>
          <li v-for="issue in healthReport.issues" :key="issue">{{ issue }}</li>
        </ul>
      </div>

      <div class="health-checks-grid">
        <article
          v-for="item in healthReport.checks"
          :key="item.id"
          class="health-check-card"
          :class="{ unhealthy: !item.baseOk || !item.realtimeOk }"
        >
          <div class="health-check-head">
            <h3>{{ item.label }}</h3>
            <span :class="['status-pill', item.baseOk && item.realtimeOk ? 'success' : 'warning']">
              {{ item.baseOk && item.realtimeOk ? '正常' : '需检查' }}
            </span>
          </div>
          <dl class="health-check-details">
            <div>
              <dt>收盘净值</dt>
              <dd :class="{ bad: !item.baseOk }">
                {{ item.baseDate || '缺失' }}
              </dd>
            </div>
            <div>
              <dt>分时快照</dt>
              <dd :class="{ bad: !item.realtimeOk }">
                {{ item.realtimeDate || '缺失' }} {{ item.realtimeMinute || '' }}
              </dd>
            </div>
          </dl>
        </article>
      </div>
    </template>
  </section>

  <section class="content-card admin-section">
    <div class="card-header-with-toggle">
      <div>
        <h2 class="card-title">手动更新任务</h2>
        <p class="card-description">结合最新快照状态，选择需要补跑的数据任务手动拉取并保存。</p>
      </div>
    </div>

    <div class="refresh-grid">
      <article v-for="item in refreshTasks" :key="item.key" class="refresh-card">
        <div class="refresh-card-content">
          <div class="refresh-card-title-row">
            <h3>{{ item.title }}</h3>
            <span
              v-if="taskHealth(item.key)"
              :class="['status-pill', taskPillVariant(taskHealth(item.key)?.status)]"
            >
              {{ taskStatusLabel(taskHealth(item.key)?.status) }}
            </span>
          </div>
          <p>{{ item.description }}</p>
          <div class="refresh-meta-lines">
            <span v-if="taskHealth(item.key)" class="refresh-time">
              快照状态：{{ taskHealth(item.key)?.detail }}
              <template v-if="taskHealth(item.key)?.updatedAt">
                · 更新于 {{ taskHealth(item.key)?.updatedAt }}
              </template>
            </span>
            <span v-if="item.lastRun" class="refresh-time">本次手动执行：{{ item.lastRun }}</span>
          </div>
        </div>
        <button
          class="button-primary refresh-action"
          type="button"
          :disabled="Boolean(refreshingKey)"
          @click="runRefreshTask(item.key)"
        >
          {{ refreshingKey === item.key ? '更新中...' : item.actionLabel }}
        </button>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { inject, onMounted, ref } from 'vue'
import { callCloudFunction } from '@/services/cloudFunction'
import { formatAdminDateObject } from '@/utils/adminFormatters'

type RefreshTaskKey = 'lof' | 'rights' | 'micro_cap' | 'high_dividend' | 'bond_market'
type TaskStatus = 'healthy' | 'warning' | 'missing'

interface StrategyHealthCheck {
  id: string
  label: string
  baseDate: string
  baseOk: boolean
  realtimeDate: string
  realtimeMinute: string
  realtimeOk: boolean
}

interface TaskHealthSummary {
  key: RefreshTaskKey
  label: string
  status: TaskStatus
  latestDate: string
  updatedAt: string
  detail: string
}

interface StrategyHealthReport {
  tradeDate: string
  expectedBaseDate?: string
  marketPhaseLabel?: string
  checkedAt: string
  isTradingDay: boolean
  healthy: boolean
  issueCount: number
  issues: string[]
  checks: StrategyHealthCheck[]
  tasks?: Partial<Record<RefreshTaskKey, TaskHealthSummary>>
}

const showMessage: any = inject('showMessage')

const isLoadingHealth = ref(false)
const healthNotice = ref('')
const healthReport = ref<StrategyHealthReport | null>(null)
const refreshingKey = ref<RefreshTaskKey | ''>('')

const refreshTasks = ref([
  {
    key: 'lof' as RefreshTaskKey,
    title: 'LOF 溢价监控',
    description: '拉取并保存最新 LOF 场内价格、估值和折溢价数据。',
    actionLabel: '更新 LOF',
    lastRun: ''
  },
  {
    key: 'rights' as RefreshTaskKey,
    title: '含权策略',
    description: '刷新含权策略实时组合和调仓建议。',
    actionLabel: '更新含权',
    lastRun: ''
  },
  {
    key: 'micro_cap' as RefreshTaskKey,
    title: '微盘股策略',
    description: '刷新微盘 Top10 策略数据，使用腾讯行情与果仁候选排名。',
    actionLabel: '更新微盘',
    lastRun: ''
  },
  {
    key: 'high_dividend' as RefreshTaskKey,
    title: '高股息策略',
    description: '从果仁抓取最近一个已完成交易日的高股息持仓。',
    actionLabel: '更新高股息',
    lastRun: ''
  },
  {
    key: 'bond_market' as RefreshTaskKey,
    title: '转债全景',
    description: '请求当前集思录实时转债列表，并保存一份日内快照。',
    actionLabel: '更新转债',
    lastRun: ''
  }
])

function taskHealth(key: RefreshTaskKey): TaskHealthSummary | undefined {
  return healthReport.value?.tasks?.[key]
}

function taskPillVariant(status: TaskStatus | undefined): string {
  if (status === 'healthy') return 'success'
  if (status === 'warning') return 'warning'
  return 'danger'
}

function taskStatusLabel(status: TaskStatus | undefined): string {
  if (status === 'healthy') return '正常'
  if (status === 'warning') return '滞后'
  return '缺失'
}

async function loadStrategyHealth(silent = false) {
  if (isLoadingHealth.value) return
  isLoadingHealth.value = true
  healthNotice.value = ''
  try {
    const response: any = await callCloudFunction({
      name: 'strategyTaskGateway',
      data: { action: 'readStrategyHealth' }
    })
    const result = response.result || {}
    if (result.success !== true) {
      throw new Error(result.message || '策略巡检暂不可用')
    }
    healthReport.value = {
      tradeDate: result.tradeDate || '--',
      expectedBaseDate: result.expectedBaseDate || result.tradeDate || '--',
      marketPhaseLabel: result.marketPhaseLabel || '',
      checkedAt: result.checkedAt || '--',
      isTradingDay: result.isTradingDay === true,
      healthy: result.healthy === true,
      issueCount: Number(result.issueCount) || 0,
      issues: Array.isArray(result.issues) ? result.issues : [],
      checks: Array.isArray(result.checks) ? result.checks : [],
      tasks: result.tasks || {}
    }
  } catch (error: any) {
    const msg = error?.message || '读取策略健康看板失败'
    if (msg.includes('不支持的策略任务')) {
      healthNotice.value =
        '策略健康看板需要部署最新的 strategyTaskGateway 与 strategyDataWatchdog 云函数后生效。'
    } else if (!silent) {
      healthNotice.value = msg
    }
  } finally {
    isLoadingHealth.value = false
  }
}

async function runRefreshTask(key: RefreshTaskKey) {
  if (refreshingKey.value) return

  refreshingKey.value = key
  try {
    const callMap: Record<RefreshTaskKey, { name: string; data?: Record<string, any> }> = {
      lof: { name: 'strategyTaskGateway', data: { action: 'refreshLof' } },
      rights: { name: 'strategyTaskGateway', data: { action: 'refreshRightsStrategy' } },
      micro_cap: { name: 'strategyTaskGateway', data: { action: 'refreshMicroCap' } },
      high_dividend: { name: 'strategyTaskGateway', data: { action: 'refreshGuorenHighDividend' } },
      bond_market: { name: 'strategyTaskGateway', data: { action: 'refreshBondMarket' } }
    }
    const task = callMap[key]
    const response: any = await callCloudFunction({
      name: task.name,
      data: task.data || {},
      parse: true
    })
    const result = response.result || {}
    if (result.success === false) throw new Error(result.message || result.msg || '刷新失败')

    const current = refreshTasks.value.find(item => item.key === key)
    if (current) current.lastRun = formatAdminDateObject(new Date())
    showMessage('刷新任务已完成', 'success')
    void loadStrategyHealth(true)
  } catch (error: any) {
    showMessage(error.message || '刷新失败', 'error')
  } finally {
    refreshingKey.value = ''
  }
}

onMounted(() => {
  void loadStrategyHealth(true)
})
</script>

<style scoped>
@import './admin-common.css';

.health-header-actions {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.health-notice {
  padding: 0.75rem 0.9rem;
  margin: 0;
  font-size: 0.86rem;
  color: #fde68a;
  background: rgb(245 158 11 / 10%);
  border: 1px solid rgb(245 158 11 / 28%);
  border-radius: 8px;
}

.health-meta {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 1rem;
  font-size: 0.84rem;
  color: #9fb2c8;
  gap: 0.75rem 1.5rem;
}

.health-meta strong {
  color: #eef6ff;
}

.health-issues-box {
  padding: 0.8rem 1rem;
  margin-bottom: 1rem;
  font-size: 0.84rem;
  color: #fecaca;
  background: rgb(239 68 68 / 12%);
  border: 1px solid rgb(239 68 68 / 30%);
  border-radius: 8px;
}

.health-issues-box ul {
  padding-left: 1.15rem;
  margin: 0.45rem 0 0;
  line-height: 1.65;
}

.health-checks-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.85rem;
}

.health-check-card {
  padding: 0.85rem 0.95rem;
  background: rgb(0 0 0 / 18%);
  border: 1px solid rgb(255 255 255 / 9%);
  border-radius: 8px;
}

.health-check-card.unhealthy {
  border-color: rgb(244 201 93 / 36%);
}

.health-check-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.65rem;
  gap: 0.5rem;
}

.health-check-head h3 {
  margin: 0;
  font-size: 0.96rem;
  color: #fff;
}

.health-check-details {
  display: grid;
  margin: 0;
  gap: 0.4rem;
}

.health-check-details div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  gap: 0.5rem;
}

.health-check-details dt {
  color: #8392a5;
}

.health-check-details dd {
  margin: 0;
  color: #d8e4f2;
}

.health-check-details dd.bad {
  color: #fde68a;
  font-weight: 600;
}

.refresh-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.refresh-card {
  position: relative;
  display: grid;
  align-items: center;
  overflow: hidden;
  padding: 1rem;
  min-height: 0;
  background: rgb(0 0 0 / 16%);
  border: 1px solid rgb(255 255 255 / 9%);
  border-radius: 8px;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem;
}

.refresh-card::before {
  position: absolute;
  top: 1rem;
  bottom: 1rem;
  left: 0;
  width: 3px;
  background: #0af;
  border-radius: 999px;
  content: '';
}

.refresh-card-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 0.55rem;
  gap: 0.55rem;
}

.refresh-card h3 {
  margin: 0;
  font-size: 1rem;
  color: #fff;
}

.refresh-card p {
  margin: 0;
  font-size: 0.9rem;
  color: #b0c4de;
  line-height: 1.6;
}

.refresh-meta-lines {
  display: grid;
  margin-top: 0.65rem;
  gap: 0.25rem;
}

.refresh-time {
  font-size: 0.8rem;
  color: #8392a5;
  line-height: 1.5;
}

.refresh-action {
  width: 7.5rem;
  white-space: nowrap;
}

@media (max-width: 860px) {
  .health-checks-grid,
  .refresh-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .refresh-card {
    align-items: stretch;
    grid-template-columns: 1fr;
  }

  .refresh-action {
    width: 100%;
  }
}
</style>

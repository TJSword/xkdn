<template>
  <section class="content-card admin-section">
    <div class="card-header-with-toggle">
      <div>
        <h2 class="card-title">用户数据列表</h2>
        <p class="card-description">查看会员期限、通知渠道和订阅策略，支持快速调整用户资料。</p>
      </div>

      <div class="users-kpi-strip">
        <div class="kpi-pill">
          <span>总用户</span>
          <strong>{{ userSummary.total }}</strong>
        </div>
        <div class="kpi-pill">
          <span>生效会员</span>
          <strong class="kpi-active">{{ userSummary.active }}</strong>
        </div>
        <button
          type="button"
          class="kpi-pill kpi-button"
          :class="{ active: expiringSoon }"
          title="点击筛选 7 日内到期会员"
          @click="expiringSoon = !expiringSoon"
        >
          <span>7日内到期</span>
          <strong class="kpi-warn">{{ userSummary.expiringSoon }}</strong>
        </button>
      </div>
    </div>

    <div class="filter-group users-filter-bar">
      <label class="checkbox-label">
        <input v-model="onlyActive" type="checkbox" class="filter-checkbox" />
        <span>仅显示生效会员</span>
      </label>

      <label class="checkbox-label">
        <input v-model="expiringSoon" type="checkbox" class="filter-checkbox" />
        <span>7日内到期</span>
      </label>

      <select v-model="channelFilter" class="admin-select filter-select" aria-label="按通知渠道筛选">
        <option value="">全部通知渠道</option>
        <option value="bark">Bark</option>
        <option value="wechat">企业微信</option>
        <option value="none">未配置渠道</option>
      </select>

      <select
        v-model="subscriptionFilter"
        class="admin-select filter-select"
        aria-label="按订阅策略筛选"
      >
        <option value="">全部订阅策略</option>
        <option v-for="option in subscriptionOptions" :key="option.key" :value="option.key">
          {{ option.label }}
        </option>
      </select>

      <input
        v-model="searchPhone"
        type="text"
        placeholder="按手机号或备注筛选..."
        class="search-input users-search-input"
      />

      <button
        v-if="hasCustomFilters"
        class="button-secondary"
        type="button"
        @click="resetUserFilters"
      >
        重置
      </button>
    </div>

    <div class="table-wrapper">
      <table class="portfolio-table users-table">
        <thead>
          <tr>
            <th>手机号</th>
            <th>通知渠道</th>
            <th>通知策略</th>
            <th>备注</th>
            <th class="sortable-header" @click="toggleSort">
              会员到期日
              <span class="sort-icon">{{ sortIndicator }}</span>
            </th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="isLoading">
            <td colspan="6" class="no-data">
              <StrategyLoading
                mode="inline"
                title="正在加载用户数据"
                description="同步账号、会员和通知信息"
                monogram="USR"
              />
            </td>
          </tr>
          <tr v-else-if="users.length === 0">
            <td colspan="6" class="no-data">暂无匹配用户</td>
          </tr>
          <tr v-for="user in isLoading ? [] : users" :key="user.id">
            <td>{{ user.phone }}</td>
            <td class="channel-cell">
              <span v-if="notificationChannelLabel(user)" class="channel-pill">
                {{ notificationChannelLabel(user) }}
              </span>
              <span v-else>-</span>
            </td>
            <td class="subscription-cell">
              <div v-if="activeSubscriptionLabels(user).length" class="subscription-tags">
                <span
                  v-for="subscription in activeSubscriptionLabels(user)"
                  :key="subscription.key"
                  :class="['subscription-tag', formatSubscriptionTagClass(subscription.key)]"
                >
                  {{ subscription.tagLabel }}
                </span>
              </div>
              <span v-else>-</span>
            </td>
            <td class="remark-cell" :title="user.remark">{{ user.remark || '-' }}</td>
            <td>{{ user.membershipExpiry }}</td>
            <td>
              <div class="row-actions">
                <button class="action-button edit-button" type="button" @click="openEditModal(user)">
                  编辑资料
                </button>
                <button class="action-button" type="button" @click="openRenewalModal(user)">
                  会员调整
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="user-pagination">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="itemsPerPage"
        :page-sizes="[10, 20, 50, 100]"
        :pager-count="5"
        :total="totalUsers"
        :disabled="isLoading"
        layout="total, sizes, prev, pager, next, jumper"
        popper-class="admin-users-page-size-menu"
        background
      />
    </div>
  </section>

  <RecentPayments />

  <Transition name="modal-fade">
    <div v-if="isModalVisible" class="modal-backdrop" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>会员时长调整</h3>
          <button class="modal-close-button" type="button" @click="closeModal">×</button>
        </div>
        <div class="modal-body">
          <div v-if="selectedUser" class="modal-form">
            <div class="form-group">
              <label>当前用户手机号</label>
              <p class="info-text">{{ selectedUser.phone }}</p>
            </div>
            <div class="form-group">
              <label>当前到期时间</label>
              <p class="info-text">{{ selectedUser.membershipExpiry }}</p>
            </div>
            <div class="form-group">
              <label for="days-input">调整天数（正数增加，负数扣减）</label>
              <div class="preset-days-row">
                <button
                  v-for="preset in dayPresets"
                  :key="preset"
                  class="button-secondary preset-day-button"
                  :class="{ active: daysToAdd === preset, danger: preset < 0 }"
                  type="button"
                  @click="daysToAdd = preset"
                >
                  {{ preset > 0 ? `+${preset}天` : `${preset}天` }}
                </button>
              </div>
              <input
                id="days-input"
                v-model.number="daysToAdd"
                type="number"
                min="-3650"
                max="3650"
                step="1"
                class="form-input"
                placeholder="例如：30 或 -7"
              />
            </div>
            <div v-if="requiresSensitiveConfirm" class="sensitive-confirm-box">
              <label class="checkbox-label">
                <input
                  v-model="confirmSensitiveAdjustment"
                  type="checkbox"
                  class="filter-checkbox"
                />
                <span>
                  {{
                    (daysToAdd || 0) < 0
                      ? `确认扣减该用户 ${Math.abs(daysToAdd || 0)} 天会员时长`
                      : `确认一次性增加 ${daysToAdd} 天（≥ 1 年）会员时长`
                  }}
                </span>
              </label>
            </div>
            <div class="form-group">
              <label for="renewal-reason">调整原因（选填）</label>
              <textarea
                id="renewal-reason"
                v-model="adjustmentReason"
                class="form-input"
                maxlength="200"
                placeholder="可留空，最多 200 字"
              ></textarea>
            </div>
            <div v-if="newExpiryDate" class="form-group">
              <label>调整后到期时间</label>
              <p class="info-text highlight">{{ newExpiryDate }}</p>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="button-secondary" type="button" @click="closeModal">取消</button>
          <button
            class="button-primary"
            type="button"
            :disabled="
              !daysToAdd ||
              daysToAdd === 0 ||
              isRenewing ||
              (requiresSensitiveConfirm && !confirmSensitiveAdjustment)
            "
            @click="confirmRenewal"
          >
            {{ isRenewing ? '调整中...' : '确认调整' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal-fade">
    <div v-if="isEditModalVisible" class="modal-backdrop" @click="closeEditModal">
      <div class="modal-content edit-modal-content" @click.stop>
        <div class="modal-header">
          <h3>编辑用户资料</h3>
          <button class="modal-close-button" type="button" @click="closeEditModal">×</button>
        </div>
        <form class="modal-form" @submit.prevent="saveUserProfile">
          <div class="form-group">
            <label>用户手机号</label>
            <p class="info-text">{{ editingUser?.phone }}</p>
          </div>
          <div class="form-group">
            <label for="admin-bark-key">Bark ID</label>
            <input
              id="admin-bark-key"
              v-model.trim="editForm.barkKey"
              class="form-input"
              type="text"
              placeholder="未配置"
              @input="handleAdminBarkInput"
            />
          </div>
          <div class="form-group">
            <label for="admin-wechat-key">企业微信 ID（iOS / Android）</label>
            <input
              id="admin-wechat-key"
              v-model.trim="editForm.wechatWebhookKey"
              class="form-input"
              type="text"
              placeholder="可填写 Key 或完整 Webhook 地址"
              @input="handleAdminWechatInput"
            />
            <span class="form-help">Bark ID 和企业微信 ID 只能填写一个。</span>
          </div>
          <div class="form-group">
            <label>通知策略</label>
            <div class="admin-notification-options">
              <label
                v-for="option in subscriptionOptions"
                :key="option.key"
                class="admin-notification-option"
              >
                <input v-model="editForm.subscriptions[option.key]" type="checkbox" />
                <span class="admin-notification-option-title">{{ option.label }}</span>
                <span class="admin-notification-popover">
                  <strong>{{ option.label }}</strong>
                  <span><b>触发：</b>{{ option.trigger }}</span>
                  <span><b>内容：</b>{{ option.content }}</span>
                  <em>示例：{{ option.example }}</em>
                </span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label for="admin-user-remark">备注</label>
            <textarea
              id="admin-user-remark"
              v-model="editForm.remark"
              class="form-input remark-input"
              maxlength="500"
              placeholder="会员昵称、沟通记录等"
            ></textarea>
            <span class="character-count">{{ editForm.remark.length }}/500</span>
          </div>
          <div class="modal-footer">
            <button type="button" class="button-secondary" @click="closeEditModal">取消</button>
            <button type="submit" class="button-primary" :disabled="isSavingUser">
              {{ isSavingUser ? '保存中...' : '保存资料' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  NOTIFICATION_SUBSCRIPTION_OPTIONS,
  createEmptySubscriptions,
  type NotificationSubscriptions
} from '@/constants/notificationOptions'
import { callCloudFunction } from '@/services/cloudFunction'
import {
  computeAdjustedExpiryDate,
  formatSubscriptionTagClass
} from '@/utils/adminFormatters'

interface User {
  id: string
  phone: string
  membershipExpiry: string
  vipExpiry?: number
  isVip: boolean
  barkKey: string
  wechatWebhookKey: string
  subscriptions: NotificationSubscriptions
  remark: string
}

const showMessage: any = inject('showMessage')

const users = ref<User[]>([])
const searchPhone = ref('')
const isLoading = ref(true)
const onlyActive = ref(true)
const expiringSoon = ref(false)
const channelFilter = ref('')
const subscriptionFilter = ref('')
const sortOrder = ref<'asc' | 'desc' | ''>('asc')
const currentPage = ref(1)
const itemsPerPage = ref(10)
const totalUsers = ref(0)
const userSummary = ref({
  total: 0,
  active: 0,
  expiringSoon: 0
})
let debounceTimer: any = null
let usersRequestId = 0

const subscriptionOptions = NOTIFICATION_SUBSCRIPTION_OPTIONS
const dayPresets = [30, 90, 180, 365, -30] as const

const sortIndicator = computed(() => {
  if (sortOrder.value === 'asc') return '↑'
  if (sortOrder.value === 'desc') return '↓'
  return '↕'
})

const hasCustomFilters = computed(
  () =>
    !onlyActive.value ||
    expiringSoon.value ||
    Boolean(channelFilter.value) ||
    Boolean(subscriptionFilter.value) ||
    Boolean(searchPhone.value.trim())
)

const activeSubscriptionLabels = (user: User) =>
  subscriptionOptions.filter(option => user.subscriptions?.[option.key] === true)

const notificationChannelLabel = (user: User) => {
  if (user.barkKey) return 'Bark'
  if (user.wechatWebhookKey) return '企业微信'
  return ''
}

const fetchUsers = () => {
  const requestId = ++usersRequestId
  isLoading.value = true
  callCloudFunction({
    name: 'getUsers',
    parse: true,
    data: {
      searchPhone: searchPhone.value,
      searchKeyword: searchPhone.value,
      page: currentPage.value,
      limit: itemsPerPage.value,
      onlyActive: onlyActive.value,
      expiringWithinDays: expiringSoon.value ? 7 : 0,
      channel: channelFilter.value,
      subscription: subscriptionFilter.value,
      sortOrder: sortOrder.value
    }
  })
    .then((res: any) => {
      if (requestId !== usersRequestId) return
      if (res.result?.success) {
        users.value = res.result.data.users
        totalUsers.value = res.result.data.total
        if (res.result.data.summary) {
          userSummary.value = res.result.data.summary
        }
      } else {
        showMessage(res.result?.message || '获取失败', 'error')
        users.value = []
        totalUsers.value = 0
      }
    })
    .catch(() => {
      if (requestId !== usersRequestId) return
      showMessage('网络错误，无法加载用户数据', 'error')
      users.value = []
      totalUsers.value = 0
    })
    .finally(() => {
      if (requestId === usersRequestId) isLoading.value = false
    })
}

const resetUserFilters = () => {
  onlyActive.value = true
  expiringSoon.value = false
  channelFilter.value = ''
  subscriptionFilter.value = ''
  searchPhone.value = ''
}

const toggleSort = () => {
  if (sortOrder.value === 'asc') {
    sortOrder.value = 'desc'
  } else if (sortOrder.value === 'desc') {
    sortOrder.value = ''
  } else {
    sortOrder.value = 'asc'
  }
  if (currentPage.value !== 1) currentPage.value = 1
  else fetchUsers()
}

watch([onlyActive, expiringSoon, channelFilter, subscriptionFilter, itemsPerPage], () => {
  if (currentPage.value !== 1) currentPage.value = 1
  else fetchUsers()
})

watch(searchPhone, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    if (currentPage.value !== 1) {
      currentPage.value = 1
    } else {
      fetchUsers()
    }
  }, 500)
})

watch(currentPage, () => {
  fetchUsers()
})

const isModalVisible = ref(false)
const selectedUser = ref<User | null>(null)
const daysToAdd = ref<number | null>(null)
const adjustmentReason = ref('')
const confirmSensitiveAdjustment = ref(false)
const isRenewing = ref(false)

const requiresSensitiveConfirm = computed(
  () =>
    daysToAdd.value !== null &&
    Number.isFinite(daysToAdd.value) &&
    (daysToAdd.value < 0 || Math.abs(daysToAdd.value) >= 365)
)

watch(daysToAdd, () => {
  confirmSensitiveAdjustment.value = false
})

const openRenewalModal = (user: User) => {
  selectedUser.value = user
  daysToAdd.value = null
  adjustmentReason.value = ''
  confirmSensitiveAdjustment.value = false
  isModalVisible.value = true
}

const closeModal = () => {
  if (isRenewing.value) return
  isModalVisible.value = false
  selectedUser.value = null
  daysToAdd.value = null
  adjustmentReason.value = ''
  confirmSensitiveAdjustment.value = false
}

const newExpiryDate = computed(() => {
  if (!selectedUser.value) return ''
  return computeAdjustedExpiryDate(
    selectedUser.value.membershipExpiry,
    daysToAdd.value,
    selectedUser.value.vipExpiry
  )
})

const confirmRenewal = () => {
  if (
    !selectedUser.value ||
    !daysToAdd.value ||
    isRenewing.value ||
    (requiresSensitiveConfirm.value && !confirmSensitiveAdjustment.value)
  ) {
    return
  }
  isRenewing.value = true

  callCloudFunction({
    name: 'renewMembership',
    parse: true,
    data: {
      userId: selectedUser.value.id,
      daysToAdd: daysToAdd.value,
      reason: adjustmentReason.value.trim()
    }
  })
    .then((res: any) => {
      if (res.result?.success) {
        showMessage('操作成功！', 'success')
        isRenewing.value = false
        closeModal()
        fetchUsers()
      } else {
        showMessage(res.result?.message || '操作失败', 'error')
      }
    })
    .catch(() => {
      showMessage('未收到调整结果，请刷新用户列表核对到期时间后再试', 'error')
      fetchUsers()
    })
    .finally(() => {
      isRenewing.value = false
    })
}

const isEditModalVisible = ref(false)
const isSavingUser = ref(false)
const editingUser = ref<User | null>(null)
const editForm = ref({
  barkKey: '',
  wechatWebhookKey: '',
  subscriptions: createEmptySubscriptions(),
  remark: ''
})

const openEditModal = (user: User) => {
  editingUser.value = user
  editForm.value = {
    barkKey: user.barkKey || '',
    wechatWebhookKey: user.wechatWebhookKey || '',
    subscriptions: {
      momentum: user.subscriptions?.momentum === true,
      convertible: user.subscriptions?.convertible === true,
      micro_cap: user.subscriptions?.micro_cap === true,
      rights_strategy: user.subscriptions?.rights_strategy === true,
      lof_premium: user.subscriptions?.lof_premium === true,
      high_dividend: user.subscriptions?.high_dividend === true,
      nasdaq_rotation: user.subscriptions?.nasdaq_rotation === true
    },
    remark: user.remark || ''
  }
  isEditModalVisible.value = true
}

const closeEditModal = () => {
  isEditModalVisible.value = false
  editingUser.value = null
  editForm.value = {
    barkKey: '',
    wechatWebhookKey: '',
    subscriptions: createEmptySubscriptions(),
    remark: ''
  }
}

const handleAdminBarkInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value.trim()
  editForm.value.barkKey = value
  if (value) editForm.value.wechatWebhookKey = ''
}

const handleAdminWechatInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value.trim()
  editForm.value.wechatWebhookKey = value
  if (value) editForm.value.barkKey = ''
}

const saveUserProfile = async () => {
  if (!editingUser.value) return
  if (editForm.value.barkKey && editForm.value.wechatWebhookKey) {
    showMessage('Bark ID 和企业微信 ID 只能填写一个', 'error')
    return
  }

  isSavingUser.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'updateAdminUser',
      data: {
        userId: editingUser.value.id,
        barkKey: editForm.value.barkKey,
        wechatWebhookKey: editForm.value.wechatWebhookKey,
        subscriptions: { ...editForm.value.subscriptions },
        remark: editForm.value.remark
      }
    })

    if (!response.result?.success) throw new Error(response.result?.message || '保存失败')

    showMessage('用户资料已更新', 'success')
    closeEditModal()
    fetchUsers()
  } catch (error: any) {
    showMessage(error.message || '保存失败', 'error')
  } finally {
    isSavingUser.value = false
  }
}

onMounted(() => {
  fetchUsers()
})

onUnmounted(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
})
</script>

<style scoped>
@import './admin-common.css';

.users-kpi-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.kpi-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.38rem 0.72rem;
  font-size: 0.82rem;
  color: #b0c4de;
  background: rgb(0 0 0 / 24%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 999px;
  gap: 0.45rem;
}

.kpi-pill strong {
  color: #fff;
  font-weight: 700;
}

.kpi-pill .kpi-active {
  color: #7ee8df;
}

.kpi-pill .kpi-warn {
  color: #fde68a;
}

.kpi-button {
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.kpi-button:hover,
.kpi-button.active {
  background: rgb(244 201 93 / 14%);
  border-color: rgb(244 201 93 / 42%);
}

.filter-group {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  flex-wrap: wrap;
  padding: 0.65rem 0.75rem;
  margin-bottom: 1rem;
  background: rgb(0 0 0 / 18%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 8px;
  gap: 0.65rem;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  font-size: 0.86rem;
  white-space: nowrap;
  color: #b0c4de;
  gap: 0.45rem;
  cursor: pointer;
}

.filter-checkbox,
.admin-notification-option input {
  width: 16px;
  height: 16px;
  accent-color: #0af;
}

.filter-select {
  padding: 0.45rem 0.7rem;
  width: auto;
  min-width: 132px;
  min-height: 36px;
}

.users-search-input {
  padding: 0.45rem 0.75rem;
  width: 205px;
  min-height: 36px;
}

.users-table th:nth-child(1),
.users-table td:nth-child(1) {
  padding-left: 1.1rem;
  width: 128px;
}

.users-table th:nth-child(2),
.users-table td:nth-child(2) {
  width: 96px;
}

.users-table th:nth-child(3),
.users-table td:nth-child(3) {
  width: 250px;
}

.users-table th:nth-child(4),
.users-table td:nth-child(4) {
  width: 86px;
}

.users-table th:nth-child(5),
.users-table td:nth-child(5) {
  width: 145px;
  white-space: nowrap;
}

.users-table th:nth-child(6),
.users-table td:nth-child(6) {
  padding-right: 1.15rem;
  width: 150px;
}

.channel-cell {
  min-width: 0;
  white-space: nowrap;
}

.channel-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.16rem 0.45rem;
  margin-right: 0.45rem;
  font-size: 0.72rem;
  white-space: nowrap;
  color: #dff6ff;
  background: rgb(0 170 255 / 10%);
  border: 1px solid rgb(0 170 255 / 34%);
  border-radius: 999px;
  font-weight: 700;
  vertical-align: middle;
}

.remark-cell {
  overflow: hidden;
  max-width: 160px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.subscription-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.subscription-tag {
  display: inline-flex;
  align-items: center;
  padding: 0.12rem 0.42rem;
  min-height: 21px;
  font-size: 0.7rem;
  white-space: nowrap;
  color: #fff;
  background: #64748b;
  border: 1px solid transparent;
  border-radius: 999px;
}

.subscription-tag-momentum {
  color: #ffd3c5;
  background: rgb(255 87 34 / 18%);
  border-color: rgb(255 87 34 / 24%);
}

.subscription-tag-convertible {
  color: #d6f4ff;
  background: rgb(0 170 255 / 16%);
  border-color: rgb(0 170 255 / 24%);
}

.subscription-tag-micro-cap {
  color: #f7f0b2;
  background: rgb(240 230 140 / 14%);
  border-color: rgb(240 230 140 / 25%);
}

.subscription-tag-rights-strategy {
  color: #ffd2d2;
  background: rgb(239 68 68 / 16%);
  border-color: rgb(239 68 68 / 24%);
}

.subscription-tag-lof-premium {
  color: #ccf7ff;
  background: rgb(45 212 191 / 14%);
  border-color: rgb(45 212 191 / 24%);
}

.subscription-tag-high-dividend {
  color: #dcfce7;
  background: rgb(34 197 94 / 16%);
  border-color: rgb(34 197 94 / 28%);
}

.subscription-tag-nasdaq-rotation {
  color: #ede9fe;
  background: rgb(139 92 246 / 18%);
  border-color: rgb(139 92 246 / 30%);
}

.row-actions {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  flex-wrap: nowrap;
  gap: 0.5rem;
}

.row-actions .action-button {
  padding-right: 0.65rem;
  padding-left: 0.65rem;
}

.user-pagination {
  margin-top: 1rem;
}

/* stylelint-disable selector-class-pattern */
.user-pagination :deep(.el-pagination) {
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.5rem;

  --el-color-primary: #0af;
  --el-text-color-primary: #d8e4f2;
  --el-text-color-regular: #b0c4de;
  --el-text-color-placeholder: #8fa1b8;
  --el-fill-color: #262626;
  --el-fill-color-blank: #181818;
  --el-bg-color: #181818;
  --el-border-color: #424242;
  --el-disabled-bg-color: #262626;
}

.user-pagination :deep(.el-select__wrapper),
.user-pagination :deep(.el-input__wrapper) {
  min-height: 36px;
  background: rgb(0 0 0 / 25%);
  border-radius: 6px;
  box-shadow: 0 0 0 1px rgb(255 255 255 / 12%) inset;
}

.user-pagination :deep(.el-select__wrapper:hover),
.user-pagination :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgb(0 170 255 / 45%) inset;
}

.user-pagination :deep(.el-select__wrapper.is-focused),
.user-pagination :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #0af inset;
}

.user-pagination :deep(.el-select__caret) {
  margin-right: 4px;
  color: #b0c4de;
}

.user-pagination :deep(.el-pager li),
.user-pagination :deep(.btn-prev),
.user-pagination :deep(.btn-next) {
  margin: 0;
  min-width: 36px;
  height: 36px;
  color: #c9d8e8;
  background: rgb(255 255 255 / 4%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 6px;
}

.user-pagination :deep(.el-pager li:not(.is-disabled):hover),
.user-pagination :deep(.btn-prev:not(:disabled):hover),
.user-pagination :deep(.btn-next:not(:disabled):hover) {
  color: #9bdcff;
  background: rgb(0 170 255 / 10%);
  border-color: rgb(0 170 255 / 45%);
}

.user-pagination :deep(.el-pager li.is-active) {
  color: #dff6ff;
  background: rgb(0 170 255 / 18%);
  border-color: rgb(0 170 255 / 55%);
}

.user-pagination :deep(.btn-prev:disabled),
.user-pagination :deep(.btn-next:disabled) {
  color: #64748b;
  opacity: 0.5;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: rgb(0 0 0 / 68%);
  backdrop-filter: blur(10px);
}

.modal-content {
  overflow: auto;
  width: min(560px, 100%);
  max-height: 90vh;
  color: #f4f7fb;
  background: #101925;
  border: 1px solid rgb(124 201 255 / 20%);
  border-radius: 12px;
  box-shadow: 0 24px 80px rgb(0 0 0 / 42%);
}

.edit-modal-content {
  width: min(680px, 100%);
}

.modal-header,
.modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.2rem;
  border-bottom: 1px solid rgb(255 255 255 / 8%);
  gap: 0.8rem;
}

.modal-footer {
  justify-content: flex-end;
  border-top: 1px solid rgb(255 255 255 / 8%);
  border-bottom: 0;
}

.modal-header h3 {
  margin: 0;
}

.modal-close-button {
  display: inline-grid;
  width: 32px;
  height: 32px;
  font-size: 1.2rem;
  color: #b8cce2;
  background: rgb(255 255 255 / 6%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 8px;
  place-items: center;
  cursor: pointer;
}

.modal-body,
.modal-form {
  padding: 1.2rem;
}

.modal-form {
  display: grid;
  gap: 16px;
}

.form-group {
  display: grid;
  gap: 8px;
}

.form-group label {
  color: #dce8f5;
  font-weight: 600;
}

.info-text {
  margin: 0;
  color: #eef6ff;
}

.info-text.highlight {
  color: #0af;
  font-weight: 700;
}

.preset-days-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.preset-day-button {
  padding: 0.25rem 0.6rem;
  min-height: 28px;
  font-size: 0.78rem;
}

.preset-day-button.active {
  color: #dff6ff;
  background: rgb(0 170 255 / 16%);
  border-color: rgb(0 170 255 / 55%);
}

.preset-day-button.danger {
  color: #fecaca;
  border-color: rgb(239 68 68 / 28%);
}

.sensitive-confirm-box {
  padding: 0.55rem 0.75rem;
  background: rgb(245 158 11 / 10%);
  border: 1px solid rgb(245 158 11 / 30%);
  border-radius: 8px;
}

.remark-input {
  min-height: 100px;
  resize: vertical;
}

.character-count {
  font-size: 12px;
  text-align: right;
  color: #8ba2b7;
}

.admin-notification-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.admin-notification-option {
  position: relative;
  display: flex;
  align-items: center;
  padding: 0.7rem;
  color: #d8e4f2;
  background: rgb(0 0 0 / 18%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 8px;
  gap: 8px;
}

.admin-notification-popover {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 2;
  display: none;
  padding: 12px;
  width: min(320px, 80vw);
  color: #dbeafe;
  background: #101925;
  border: 1px solid rgb(124 201 255 / 20%);
  border-radius: 8px;
  box-shadow: 0 18px 45px rgb(0 0 0 / 35%);
  box-sizing: border-box;
  line-height: 1.5;
}

.admin-notification-option:nth-last-child(-n + 2) .admin-notification-popover {
  top: auto;
  bottom: calc(100% + 8px);
}

.admin-notification-popover span,
.admin-notification-popover em {
  display: block;
  margin-top: 6px;
  color: #b8c7d9;
}

.admin-notification-option:hover .admin-notification-popover,
.admin-notification-option:focus-within .admin-notification-popover {
  display: block;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.18s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 860px) {
  .filter-group {
    justify-content: stretch;
  }

  .admin-notification-options {
    grid-template-columns: 1fr;
  }

  .users-search-input,
  .filter-select {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .users-table {
    min-width: 760px;
  }

  .row-actions {
    align-items: stretch;
  }

  .row-actions > button {
    flex: 1 1 auto;
  }

  .user-pagination :deep(.el-pagination__sizes),
  .user-pagination :deep(.el-pagination__jump) {
    display: none;
  }
}
/* stylelint-enable selector-class-pattern */
</style>

<style>
/* stylelint-disable selector-class-pattern */
.admin-users-page-size-menu.el-popper {
  --el-bg-color-overlay: #242424;
  --el-bg-color: #242424;
  --el-border-color-light: #424242;
  --el-text-color-regular: #b0c4de;
  --el-text-color-placeholder: #8fa1b8;
  --el-fill-color-light: #183442;
  --el-color-primary: #9bdcff;

  border: 1px solid #424242;
  border-radius: 8px;
  box-shadow: 0 10px 28px rgb(0 0 0 / 35%);
}

.admin-users-page-size-menu .el-select-dropdown__item.is-selected {
  color: #9bdcff;
  background: rgb(0 170 255 / 15%);
}
/* stylelint-enable selector-class-pattern */
</style>

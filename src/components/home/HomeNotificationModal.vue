<template>
  <Transition name="modal-fade">
    <div v-if="introVisible" class="modal-backdrop account-modal-backdrop" @click="closeIntro">
      <div
        class="modal-content account-modal-content notification-intro-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-intro-title"
        @click.stop
      >
        <div class="modal-header account-modal-header">
          <h3 id="notification-intro-title">通知设置</h3>
          <ModalCloseButton aria-label="关闭通知设置弹窗" @click="closeIntro" />
        </div>
        <div class="modal-body notification-intro-body">
          <p>
            开启通知后，当策略触发调仓信号、盘前/盘中预警或监控条件达标时，系统会第一时间推送到你的手机（Bark）或企业微信，无需盯盘。
          </p>

          <div class="notification-intro-preview" aria-label="推送示例预览">
            <div class="intro-preview-header">
              <span class="intro-preview-app">何以有数 · 推送示例</span>
              <span class="intro-preview-time">14:40</span>
            </div>
            <strong class="intro-preview-title">⚡ 动量策略调仓提醒</strong>
            <p class="intro-preview-content">
              卖出：中证1000价值ETF华夏 → 买入：纳指100ETF招商(159659) · 近20日涨幅：6.23%
            </p>
          </div>

          <div class="notification-intro-support">
            <div class="intro-support-label">支持以下 7 类通知订阅</div>
            <div class="intro-support-grid">
              <div v-for="option in notificationStrategyOptions" :key="option.key" class="intro-support-item">
                <strong>{{ option.label }}</strong>
                <span>{{ option.shortTrigger }}</span>
              </div>
            </div>
          </div>

          <div class="notification-intro-vip">
            该功能仅会员可用。开通会员后，即可绑定推送渠道并自由勾选所需通知。
          </div>
          <div class="notification-intro-actions">
            <button class="notification-intro-secondary" type="button" @click="closeIntro">
              知道了
            </button>
            <button class="notification-intro-primary" type="button" @click="openRechargeFromIntro">
              开通会员
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal-fade">
    <div v-if="visible" class="modal-backdrop account-modal-backdrop" @click="requestCloseModal">
      <div
        class="modal-content account-modal-content notification-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-modal-title"
        @click.stop="handleModalSurfaceClick"
        @scroll="closeOptionDetail"
      >
        <div class="modal-header account-modal-header">
          <h3 id="notification-modal-title">通知设置</h3>
          <ModalCloseButton aria-label="关闭通知设置弹窗" @click="requestCloseModal" />
        </div>
        <StrategyLoading
          v-if="notificationLoading"
          mode="panel"
          title="正在读取通知设置"
          description="同步通知渠道与策略订阅"
          icon-type="notification"
        />
        <form v-else @submit.prevent="saveNotificationSettings">
          <p class="account-modal-intro">选择一种提醒渠道，订阅你关注的策略与监控提醒。</p>

          <div class="notification-channel-tabs" role="tablist" aria-label="通知渠道选择">
            <button
              type="button"
              role="tab"
              :aria-selected="activeChannel === 'bark'"
              :class="['notification-channel-tab', { active: activeChannel === 'bark' }]"
              :disabled="isSubmitting"
              @click="switchChannel('bark')"
            >
              <span class="channel-tab-name">Bark</span>
              <span class="channel-tab-platform">仅限 iOS</span>
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeChannel === 'wechat'"
              :class="['notification-channel-tab', { active: activeChannel === 'wechat' }]"
              :disabled="isSubmitting"
              @click="switchChannel('wechat')"
            >
              <span class="channel-tab-name">企业微信</span>
              <span class="channel-tab-platform">iOS / Android</span>
            </button>
          </div>

          <div class="notification-field">
            <span class="notification-field-label">
              {{ activeChannel === 'bark' ? 'Bark ID（iOS）' : '企业微信 Webhook Key（iOS / Android）' }}
            </span>
            <div class="notification-input-wrap">
              <input
                :value="activeChannelKey"
                type="text"
                :disabled="isSubmitting"
                :class="{ 'is-invalid': Boolean(activeKeyError) }"
                :placeholder="
                  activeChannel === 'bark'
                    ? '粘贴 Bark Key 或完整推送链接（https://api.day.app/...）'
                    : '粘贴 Webhook Key 或完整 Webhook 地址'
                "
                @input="handleChannelInput"
              >
              <button
                v-if="activeChannelKey"
                type="button"
                class="notification-input-clear"
                :disabled="isSubmitting"
                aria-label="清空当前通知 ID"
                @click="clearActiveChannelKey"
              >
                ×
              </button>
            </div>
            <p v-if="activeKeyError" class="notification-field-error">{{ activeKeyError }}</p>
            <p v-else-if="extractHint" class="notification-field-hint">{{ extractHint }}</p>
            <p v-else class="notification-channel-tip">
              {{
                activeChannel === 'bark'
                  ? '系统每次仅向当前选中的一种渠道推送，切换渠道时已填内容会暂时保留。'
                  : '支持直接粘贴完整 Webhook URL，系统会自动提取其中的 key；企业微信同时支持 iOS 和 Android。'
              }}
            </p>
          </div>

          <div class="notification-test-block">
            <div class="notification-test-row">
              <button
                class="notification-test-button"
                type="button"
                :disabled="notificationTestDisabled"
                @click="testNotificationSettings"
              >
                {{ notificationTestButtonText }}
              </button>
              <span>发送一条测试消息，不会保存当前设置。</span>
            </div>
            <div v-if="testFeedback" :class="['notification-test-feedback', `is-${testFeedback.type}`]">
              {{ testFeedback.text }}
            </div>
          </div>

          <button class="notification-guide-trigger" type="button" @click="openGuideForCurrentChannel">
            不知道{{ activeChannel === 'bark' ? ' Bark ID ' : '企业微信 ID ' }}怎么获取？查看图文教程
          </button>

          <div class="notification-options">
            <label v-for="option in notificationStrategyOptions" :key="option.key" class="notification-option">
              <input
                v-model="notificationForm.subscriptions[option.key]"
                type="checkbox"
                :disabled="isSubmitting"
              >
              <span class="notification-option-copy">
                <span class="notification-option-title">{{ option.label }}</span>
                <span class="notification-option-schedule">{{ option.shortTrigger }}</span>
              </span>
              <button
                type="button"
                :class="['notification-option-info', { active: activeDetailKey === option.key }]"
                :aria-expanded="activeDetailKey === option.key"
                :aria-label="`查看${option.label}规则与示例`"
                title="查看触发规则与推送示例"
                @mouseenter="handleOptionInfoEnter(option.key, $event)"
                @mouseleave="handleOptionInfoLeave(option.key)"
                @click.stop.prevent="toggleOptionDetail(option.key, $event)"
              >
                <svg class="notification-option-info-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <circle cx="8" cy="8" r="6.25" stroke="currentcolor" stroke-width="1.5" />
                  <path
                    d="M6.2 6.2a1.85 1.85 0 0 1 3.55.72c0 1.05-1.15 1.4-1.55 1.92-.14.18-.2.4-.2.71"
                    stroke="currentcolor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <circle cx="8" cy="11.35" r="0.85" fill="currentcolor" />
                </svg>
              </button>
            </label>
          </div>

          <div v-if="configWarning" class="notification-config-warning">
            {{ configWarning }}
          </div>

          <div v-if="showUnsavedConfirm" class="notification-unsaved-bar" role="alert">
            <span>你有未保存的修改，关闭后将不会生效。</span>
            <div class="notification-unsaved-actions">
              <button type="button" class="unsaved-keep-btn" @click="showUnsavedConfirm = false">
                继续编辑
              </button>
              <button type="button" class="unsaved-discard-btn" @click="confirmDiscardAndClose">
                放弃并关闭
              </button>
            </div>
          </div>

          <button
            :class="['submit-btn', 'notification-save-button', { 'is-dirty': isDirty && !activeKeyError }]"
            type="submit"
            :disabled="notificationSaveDisabled"
          >
            {{ notificationSaveButtonText }}
          </button>
        </form>
      </div>
    </div>
  </Transition>

  <Transition name="modal-fade">
    <div
      v-if="isNotificationGuideVisible"
      class="modal-backdrop account-modal-backdrop notification-guide-backdrop"
      @click="isNotificationGuideVisible = false"
    >
      <div
        class="modal-content account-modal-content notification-guide-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-guide-title"
        @click.stop
      >
        <div class="modal-header account-modal-header">
          <h3 id="notification-guide-title">通知 ID 获取教程</h3>
          <ModalCloseButton aria-label="关闭通知教程弹窗" @click="isNotificationGuideVisible = false" />
        </div>

        <div class="notification-guide">
          <div :class="['notification-guide-item', { highlighted: activeChannel === 'bark' }]">
            <div class="notification-guide-copy">
              <strong>Bark ID（仅限 iOS）</strong>
              <p>下载 Bark App，打开后复制自己的 Bark Key（或直接粘贴整条推送链接，系统会自动提取 Key）。</p>
            </div>
            <div class="notification-guide-gallery bark-guide-gallery">
              <button
                v-for="(image, index) in barkGuideImages"
                :key="image.src"
                type="button"
                @click="openNotificationImageViewer('bark', index)"
              >
                <img :src="image.src" :alt="image.alt">
              </button>
            </div>
          </div>

          <div :class="['notification-guide-item', { highlighted: activeChannel === 'wechat' }]">
            <div class="notification-guide-copy">
              <strong>企业微信 ID（iOS / Android）</strong>
              <p>
                下载企业微信 App 并完成注册，点击右上角「+」发起群聊并创建新企业，
                进入群聊后点击右上角三个点，依次进入「消息通知」-「自定义消息推送」，
                添加并配置机器人后复制 Webhook 地址或其中的 key。
              </p>
            </div>
            <div class="notification-guide-gallery wechat-guide-gallery">
              <button
                v-for="(image, index) in wechatGuideImages"
                :key="image.src"
                type="button"
                @click="openNotificationImageViewer('wechat', index)"
              >
                <img :src="image.src" :alt="image.alt">
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>

  <Transition name="modal-fade">
    <div
      v-if="isNotificationImageViewerVisible"
      class="modal-backdrop notification-image-viewer-backdrop"
      @click="isNotificationImageViewerVisible = false"
    >
      <div
        class="notification-image-viewer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-image-viewer-caption"
        @click.stop
      >
        <button class="image-viewer-close" type="button" aria-label="关闭大图预览" @click="isNotificationImageViewerVisible = false">
          ×
        </button>
        <div class="image-viewer-stage">
          <button
            v-if="currentGuideImageList.length > 1"
            class="image-viewer-nav image-viewer-prev"
            type="button"
            aria-label="上一张"
            @click="showPreviousGuideImage"
          ></button>
          <img :src="currentGuideImage.src" :alt="currentGuideImage.alt">
          <button
            v-if="currentGuideImageList.length > 1"
            class="image-viewer-nav image-viewer-next"
            type="button"
            aria-label="下一张"
            @click="showNextGuideImage"
          ></button>
        </div>
        <div id="notification-image-viewer-caption" class="image-viewer-caption">
          {{ currentGuideImageIndex + 1 }} / {{ currentGuideImageList.length }} · {{ currentGuideImage.title }}
        </div>
      </div>
    </div>
  </Transition>

  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="activeDetailOption && !isMobileViewport"
        class="notification-floating-popover"
        :class="{ 'is-pinned': Boolean(pinnedDetailKey) }"
        :style="detailPopoverStyle"
        role="tooltip"
        @click.stop
      >
        <div class="option-detail-header">
          <strong>{{ activeDetailOption.label }} · 推送说明</strong>
          <button
            v-if="pinnedDetailKey"
            type="button"
            class="option-detail-close"
            aria-label="关闭推送说明"
            @click="closeOptionDetail"
          >
            ×
          </button>
        </div>
        <p><b>触发：</b>{{ activeDetailOption.trigger }}</p>
        <p><b>内容：</b>{{ activeDetailOption.content }}</p>
        <p class="option-detail-example"><b>示例：</b>{{ activeDetailOption.example }}</p>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div
        v-if="activeDetailOption && isMobileViewport"
        class="notification-detail-backdrop"
        @click="closeOptionDetail"
      >
        <div
          class="notification-floating-popover is-mobile is-pinned"
          role="dialog"
          aria-modal="true"
          :aria-label="`${activeDetailOption.label}推送说明`"
          @click.stop
        >
          <div class="option-detail-header">
            <strong>{{ activeDetailOption.label }} · 推送说明</strong>
            <button
              type="button"
              class="option-detail-close"
              aria-label="关闭推送说明"
              @click="closeOptionDetail"
            >
              ×
            </button>
          </div>
          <p><b>触发：</b>{{ activeDetailOption.trigger }}</p>
          <p><b>内容：</b>{{ activeDetailOption.content }}</p>
          <p class="option-detail-example"><b>示例：</b>{{ activeDetailOption.example }}</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import {
  NOTIFICATION_SUBSCRIPTION_OPTIONS,
  createEmptySubscriptions,
  type NotificationSubscriptionKey,
  type NotificationSubscriptions
} from '@/constants/notificationOptions'
import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
import {
  extractBarkKey,
  extractWechatWebhookKey,
  validateNotificationKey,
  type NotificationChannel
} from '@/utils/notificationKey'

const TEST_COOLDOWN_SECONDS = 5

const props = withDefaults(
  defineProps<{
    visible: boolean
    introVisible: boolean
    isVip: boolean
    cachedSettings?: Record<string, any> | null
  }>(),
  {
    cachedSettings: null
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'close-intro'): void
  (e: 'open-recharge'): void
  (e: 'updated', settings: any): void
}>()

const showMessage: any = inject('showMessage')

const notificationLoading = ref(false)
const notificationSaving = ref(false)
const notificationTesting = ref(false)
const testCooldownSeconds = ref(0)
const isNotificationGuideVisible = ref(false)
const isNotificationImageViewerVisible = ref(false)
const currentGuideImageGroup = ref<'wechat' | 'bark'>('wechat')
const currentGuideImageIndex = ref(0)

const activeChannel = ref<NotificationChannel>('bark')
const draftKeys = reactive<{ bark: string; wechat: string }>({
  bark: '',
  wechat: ''
})
const extractHint = ref('')
const testFeedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const showUnsavedConfirm = ref(false)
const hoveredDetailKey = ref<NotificationSubscriptionKey | null>(null)
const pinnedDetailKey = ref<NotificationSubscriptionKey | null>(null)
const detailAnchorRect = ref<{ top: number; bottom: number; left: number; width: number } | null>(null)
const isMobileViewport = ref(false)

let cooldownTimer: ReturnType<typeof setInterval> | null = null

const wechatGuideImages = [
  { src: '/static/notification-guide/wechat-guide-1.png', alt: '企业微信点击发起群聊步骤图', title: '企业微信：点击发起群聊' },
  { src: '/static/notification-guide/wechat-guide-2.png', alt: '企业微信选择群成员并完成群聊步骤图', title: '企业微信：选择成员并完成群聊' },
  { src: '/static/notification-guide/wechat-guide-3.png', alt: '企业微信点击群聊右上角更多步骤图', title: '企业微信：点击群聊右上角更多' },
  { src: '/static/notification-guide/wechat-guide-4.png', alt: '企业微信进入消息推送步骤图', title: '企业微信：进入消息推送' },
  { src: '/static/notification-guide/wechat-guide-5.png', alt: '企业微信点击 Webhook 地址步骤图', title: '企业微信：点击 Webhook 地址' },
  { src: '/static/notification-guide/wechat-guide-6.png', alt: '企业微信复制 Webhook key 步骤图', title: '企业微信：复制 key 后面的内容' }
]

const barkGuideImages = [
  { src: '/static/notification-guide/bark-id-guide.png', alt: 'Bark 复制 key 步骤图', title: 'Bark：复制自己的 Bark Key' }
]

const currentGuideImageList = computed(() =>
  currentGuideImageGroup.value === 'wechat' ? wechatGuideImages : barkGuideImages
)
const currentGuideImage = computed(() => currentGuideImageList.value[currentGuideImageIndex.value])

const notificationStrategyOptions = NOTIFICATION_SUBSCRIPTION_OPTIONS

const notificationForm = reactive<{
  subscriptions: NotificationSubscriptions
}>({
  subscriptions: createEmptySubscriptions()
})

interface NotificationSnapshot {
  barkKey: string
  wechatWebhookKey: string
  subscriptions: NotificationSubscriptions
}

const savedSnapshot = ref<NotificationSnapshot>({
  barkKey: '',
  wechatWebhookKey: '',
  subscriptions: createEmptySubscriptions()
})

const activeDetailKey = computed(() => pinnedDetailKey.value || hoveredDetailKey.value)

const activeDetailOption = computed(
  () => notificationStrategyOptions.find(item => item.key === activeDetailKey.value) || null
)

const detailPopoverStyle = computed(() => {
  const rect = detailAnchorRect.value
  if (!rect || typeof window === 'undefined') return {}

  const cardWidth = Math.min(320, window.innerWidth - 24)
  const rawLeft = rect.left + rect.width / 2 - cardWidth / 2
  const clampedLeft = Math.max(12, Math.min(rawLeft, window.innerWidth - cardWidth - 12))
  const style: Record<string, string> = {
    left: `${Math.round(clampedLeft)}px`,
    width: `${Math.round(cardWidth)}px`
  }

  const spaceAbove = rect.top - 12
  const spaceBelow = window.innerHeight - rect.bottom - 12
  if (spaceAbove >= 240 || spaceAbove >= spaceBelow) {
    style.bottom = `${Math.round(window.innerHeight - rect.top + 10)}px`
    style.maxHeight = `${Math.max(140, Math.round(spaceAbove - 10))}px`
  } else {
    style.top = `${Math.round(rect.bottom + 10)}px`
    style.maxHeight = `${Math.max(140, Math.round(spaceBelow - 10))}px`
  }

  return style
})

const activeChannelKey = computed(() => draftKeys[activeChannel.value])

const activeKeyError = computed(() => validateNotificationKey(activeChannel.value, activeChannelKey.value))

const effectivePayload = computed<NotificationSnapshot>(() => {
  const barkKey = activeChannel.value === 'bark' ? draftKeys.bark.trim() : ''
  const wechatWebhookKey = activeChannel.value === 'wechat' ? draftKeys.wechat.trim() : ''
  return {
    barkKey,
    wechatWebhookKey,
    subscriptions: { ...notificationForm.subscriptions }
  }
})

const isDirty = computed(() => {
  const current = effectivePayload.value
  const saved = savedSnapshot.value
  if (current.barkKey !== saved.barkKey || current.wechatWebhookKey !== saved.wechatWebhookKey) {
    return true
  }
  return notificationStrategyOptions.some(
    option => current.subscriptions[option.key] !== saved.subscriptions[option.key]
  )
})

const checkedSubscriptionCount = computed(() =>
  notificationStrategyOptions.reduce(
    (count, option) => (notificationForm.subscriptions[option.key] ? count + 1 : count),
    0
  )
)

const configWarning = computed(() => {
  if (activeChannelKey.value && !activeKeyError.value && checkedSubscriptionCount.value === 0) {
    return '当前未勾选任何策略，保存后暂不会收到推送。'
  }
  if (!activeChannelKey.value && checkedSubscriptionCount.value > 0) {
    return '尚未填写通知 ID，勾选的策略暂不会推送。'
  }
  return ''
})

const isSubmitting = computed(() => notificationSaving.value || notificationTesting.value)

const notificationTestDisabled = computed(
  () =>
    notificationTesting.value ||
    notificationSaving.value ||
    testCooldownSeconds.value > 0 ||
    !activeChannelKey.value ||
    Boolean(activeKeyError.value)
)

const notificationTestButtonText = computed(() => {
  if (notificationTesting.value) return '测试发送中...'
  if (testCooldownSeconds.value > 0) return `请 ${testCooldownSeconds.value}s 后再试`
  return activeChannel.value === 'bark' ? '测试 Bark 通知' : '测试企业微信通知'
})

const notificationSaveDisabled = computed(
  () =>
    notificationSaving.value ||
    notificationTesting.value ||
    Boolean(activeKeyError.value) ||
    !isDirty.value
)

const notificationSaveButtonText = computed(() => {
  if (notificationSaving.value) return '保存中...'
  return isDirty.value ? '保存设置' : '当前已是最新设置'
})

function buildNormalizedSnapshot(settings: any = {}): NotificationSnapshot {
  const barkKey = extractBarkKey(settings?.barkKey).key
  const wechatWebhookKey = extractWechatWebhookKey(settings?.wechatWebhookKey).key
  const subscriptions = createEmptySubscriptions()
  for (const option of notificationStrategyOptions) {
    subscriptions[option.key] = settings?.subscriptions?.[option.key] === true
  }
  return { barkKey, wechatWebhookKey, subscriptions }
}

function applyNotificationSettings(settings: any = {}, options: { updateForm?: boolean } = {}) {
  const snapshot = buildNormalizedSnapshot(settings)
  savedSnapshot.value = {
    barkKey: snapshot.barkKey,
    wechatWebhookKey: snapshot.wechatWebhookKey,
    subscriptions: { ...snapshot.subscriptions }
  }

  if (options.updateForm !== false) {
    draftKeys.bark = snapshot.barkKey
    draftKeys.wechat = snapshot.wechatWebhookKey
    if (snapshot.wechatWebhookKey && !snapshot.barkKey) {
      activeChannel.value = 'wechat'
    } else {
      activeChannel.value = 'bark'
    }
    for (const option of notificationStrategyOptions) {
      notificationForm.subscriptions[option.key] = snapshot.subscriptions[option.key]
    }
  }
}

function stopCooldownTimer() {
  if (cooldownTimer !== null) {
    clearInterval(cooldownTimer)
    cooldownTimer = null
  }
  testCooldownSeconds.value = 0
}

function startCooldownTimer() {
  stopCooldownTimer()
  testCooldownSeconds.value = TEST_COOLDOWN_SECONDS
  cooldownTimer = setInterval(() => {
    if (testCooldownSeconds.value <= 1) {
      stopCooldownTimer()
    } else {
      testCooldownSeconds.value -= 1
    }
  }, 1000)
}

const loadNotificationSettings = async ({ silent = false }: { silent?: boolean } = {}) => {
  if (!silent) {
    notificationLoading.value = true
  }
  try {
    const response: any = await callCloudFunction({
      name: 'notificationSettings',
      data: { action: 'get' }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '通知设置加载失败')
    }
    const freshSettings = response.result.settings
    emit('updated', freshSettings)
    if (!silent || !isDirty.value) {
      applyNotificationSettings(freshSettings)
    } else {
      const freshSnapshot = buildNormalizedSnapshot(freshSettings)
      savedSnapshot.value = {
        barkKey: freshSnapshot.barkKey,
        wechatWebhookKey: freshSnapshot.wechatWebhookKey,
        subscriptions: { ...freshSnapshot.subscriptions }
      }
    }
  } catch (error: any) {
    throwIfAuthExpired(error)
    if (silent) {
      console.error('通知设置后台刷新失败:', error)
      return
    }
    console.error('通知设置加载失败:', error)
    showMessage(error.message || '通知设置加载失败', 'error')
    emit('close')
  } finally {
    if (!silent) {
      notificationLoading.value = false
    }
  }
}

watch(
  () => props.visible,
  visible => {
    if (visible && props.isVip) {
      extractHint.value = ''
      testFeedback.value = null
      showUnsavedConfirm.value = false
      closeOptionDetail()

      if (props.cachedSettings) {
        applyNotificationSettings(props.cachedSettings)
        void loadNotificationSettings({ silent: true })
      } else {
        void loadNotificationSettings({ silent: false })
      }
    } else if (!visible) {
      isNotificationGuideVisible.value = false
      isNotificationImageViewerVisible.value = false
      showUnsavedConfirm.value = false
      closeOptionDetail()
      extractHint.value = ''
      testFeedback.value = null
      stopCooldownTimer()
    }
  }
)

const closeIntro = () => emit('close-intro')
const openRechargeFromIntro = () => {
  emit('close-intro')
  emit('open-recharge')
}

const requestCloseModal = () => {
  if (notificationSaving.value) return
  closeOptionDetail()
  if (isDirty.value) {
    showUnsavedConfirm.value = true
    return
  }
  emit('close')
}

const confirmDiscardAndClose = () => {
  showUnsavedConfirm.value = false
  emit('close')
}

const switchChannel = (channel: NotificationChannel) => {
  if (isSubmitting.value || activeChannel.value === channel) return
  activeChannel.value = channel
  extractHint.value = ''
  testFeedback.value = null
  showUnsavedConfirm.value = false
}

const handleChannelInput = (event: Event) => {
  const inputEl = event.target as HTMLInputElement
  const raw = inputEl.value
  testFeedback.value = null
  showUnsavedConfirm.value = false

  if (activeChannel.value === 'bark') {
    const parsed = extractBarkKey(raw)
    draftKeys.bark = parsed.key
    if (inputEl.value !== parsed.key) {
      inputEl.value = parsed.key
    }
    extractHint.value = parsed.extractedFromUrl ? '已自动从链接中提取 Bark Key' : ''
    return
  }

  const parsed = extractWechatWebhookKey(raw)
  draftKeys.wechat = parsed.key
  if (inputEl.value !== parsed.key) {
    inputEl.value = parsed.key
  }
  extractHint.value = parsed.extractedFromUrl ? '已自动从 Webhook 地址中提取 Key' : ''
}

const clearActiveChannelKey = () => {
  if (isSubmitting.value) return
  draftKeys[activeChannel.value] = ''
  extractHint.value = ''
  testFeedback.value = null
  showUnsavedConfirm.value = false
}

const closeOptionDetail = () => {
  hoveredDetailKey.value = null
  pinnedDetailKey.value = null
  detailAnchorRect.value = null
}

const handleModalSurfaceClick = () => {
  if (pinnedDetailKey.value) {
    closeOptionDetail()
  }
}

const updateDetailAnchor = (event: MouseEvent | FocusEvent) => {
  const target = event.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  isMobileViewport.value = typeof window !== 'undefined' && window.innerWidth <= 576
  detailAnchorRect.value = {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    width: rect.width
  }
}

const handleOptionInfoEnter = (key: NotificationSubscriptionKey, event: MouseEvent) => {
  if (typeof window !== 'undefined' && window.innerWidth <= 576) return
  if (pinnedDetailKey.value) return
  updateDetailAnchor(event)
  hoveredDetailKey.value = key
}

const handleOptionInfoLeave = (key: NotificationSubscriptionKey) => {
  if (hoveredDetailKey.value === key) {
    hoveredDetailKey.value = null
  }
}

const toggleOptionDetail = (key: NotificationSubscriptionKey, event: MouseEvent) => {
  hoveredDetailKey.value = null
  if (pinnedDetailKey.value === key) {
    closeOptionDetail()
    return
  }
  updateDetailAnchor(event)
  pinnedDetailKey.value = key
}

const openGuideForCurrentChannel = () => {
  isNotificationGuideVisible.value = true
}

const openNotificationImageViewer = (group: 'wechat' | 'bark', index: number) => {
  currentGuideImageGroup.value = group
  currentGuideImageIndex.value = index
  isNotificationImageViewerVisible.value = true
}

const showPreviousGuideImage = () => {
  currentGuideImageIndex.value =
    (currentGuideImageIndex.value - 1 + currentGuideImageList.value.length) %
    currentGuideImageList.value.length
}

const showNextGuideImage = () => {
  currentGuideImageIndex.value = (currentGuideImageIndex.value + 1) % currentGuideImageList.value.length
}

const saveNotificationSettings = async () => {
  if (!props.isVip || notificationSaveDisabled.value) return
  if (activeKeyError.value) {
    showMessage(activeKeyError.value, 'error')
    return
  }

  notificationSaving.value = true
  showUnsavedConfirm.value = false
  try {
    const payload = effectivePayload.value
    const response: any = await callCloudFunction({
      name: 'notificationSettings',
      data: {
        action: 'update',
        settings: payload
      }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '通知设置保存失败')
    }
    const savedSettings = response.result.settings
    applyNotificationSettings(savedSettings)
    emit('updated', savedSettings)
    showMessage('通知设置已保存', 'success')
    emit('close')
  } catch (error: any) {
    throwIfAuthExpired(error)
    console.error('通知设置保存失败:', error)
    showMessage(error.message || '通知设置保存失败', 'error')
  } finally {
    notificationSaving.value = false
  }
}

const testNotificationSettings = async () => {
  if (!props.isVip || notificationTestDisabled.value) return
  if (!activeChannelKey.value) {
    showMessage('请先填写 Bark ID 或企业微信 ID', 'error')
    return
  }
  if (activeKeyError.value) {
    showMessage(activeKeyError.value, 'error')
    return
  }

  notificationTesting.value = true
  testFeedback.value = null
  try {
    const payload = effectivePayload.value
    const response: any = await callCloudFunction({
      name: 'notificationSettings',
      data: {
        action: 'test',
        settings: payload
      }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '测试通知发送失败')
    }
    startCooldownTimer()
    const successText = isDirty.value
      ? '测试通知已发送，请检查手机或企业微信群；确认收到后请点击下方「保存设置」生效。'
      : '测试通知已发送，请检查手机或企业微信群。'
    testFeedback.value = { type: 'success', text: successText }
    showMessage('测试通知已发送，请检查手机或企业微信群', 'success')
  } catch (error: any) {
    throwIfAuthExpired(error)
    console.error('测试通知发送失败:', error)
    const errorMsg = error.message || '测试通知发送失败'
    testFeedback.value = { type: 'error', text: errorMsg }
    showMessage(errorMsg, 'error')
  } finally {
    notificationTesting.value = false
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (isNotificationImageViewerVisible.value) {
    if (event.key === 'Escape') {
      isNotificationImageViewerVisible.value = false
      return
    }
    if (event.key === 'ArrowLeft' && currentGuideImageList.value.length > 1) {
      event.preventDefault()
      showPreviousGuideImage()
      return
    }
    if (event.key === 'ArrowRight' && currentGuideImageList.value.length > 1) {
      event.preventDefault()
      showNextGuideImage()
    }
    return
  }

  if (event.key !== 'Escape') return

  if (isNotificationGuideVisible.value) {
    isNotificationGuideVisible.value = false
    return
  }

  if (activeDetailKey.value) {
    closeOptionDetail()
    return
  }

  if (props.visible) {
    if (showUnsavedConfirm.value) {
      showUnsavedConfirm.value = false
    } else {
      requestCloseModal()
    }
    return
  }

  if (props.introVisible) {
    closeIntro()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', closeOptionDetail)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', closeOptionDetail)
  stopCooldownTimer()
})
</script>

<style scoped>
.account-modal-content.notification-modal-content {
  --account-modal-width: 540px;
}

.notification-intro-modal-content {
  --account-modal-width: 500px;
}

.notification-intro-preview {
  padding: 0.75rem 0.9rem;
  margin-bottom: 0.9rem;
  background: rgb(7 12 20 / 68%);
  border: 1px solid rgb(56 189 248 / 28%);
  border-radius: 10px;
}

.intro-preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.3rem;
  font-size: 0.72rem;
  color: #7dd3fc;
}

.intro-preview-title {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.84rem;
  color: #f1f5f9;
}

.notification-intro-body .intro-preview-content {
  margin: 0;
  font-size: 0.76rem;
  color: #b9c9dc;
  line-height: 1.5;
}

.notification-intro-support {
  margin-bottom: 0.9rem;
}

.intro-support-label {
  margin-bottom: 0.45rem;
  font-size: 0.78rem;
  color: #9fb2c7;
  font-weight: 600;
}

.intro-support-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
}

.intro-support-item {
  display: grid;
  padding: 0.45rem 0.65rem;
  background: rgb(255 255 255 / 4%);
  border: 1px solid rgb(148 163 184 / 14%);
  border-radius: 8px;
  gap: 0.12rem;
}

.intro-support-item strong {
  font-size: 0.78rem;
  color: #e2e8f0;
  font-weight: 600;
}

.intro-support-item span {
  font-size: 0.7rem;
  color: #8ea3ba;
}

.notification-intro-vip {
  padding: 0.8rem 0.95rem;
  margin: 0.85rem 0 1.15rem;
  font-size: 0.82rem;
  color: #bde9ff;
  line-height: 1.6;
  background: rgb(0 170 255 / 10%);
  border: 1px solid rgb(0 170 255 / 28%);
  border-radius: 8px;
}

.notification-channel-tabs {
  display: grid;
  padding: 0.2rem;
  margin-bottom: 0.7rem;
  background: rgb(7 12 20 / 65%);
  border: 1px solid rgb(148 163 184 / 18%);
  border-radius: 10px;
  grid-template-columns: 1fr 1fr;
  gap: 0.2rem;
}

.notification-channel-tab {
  display: flex;
  justify-content: center;
  align-items: baseline;
  padding: 0.44rem 0.6rem;
  font: inherit;
  color: #9cb0c6;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  gap: 0.4rem;
  cursor: pointer;
  transition: color 0.16s ease, background 0.16s ease, border-color 0.16s ease;
}

.notification-channel-tab:hover:not(:disabled) {
  color: #e2e8f0;
  background: rgb(255 255 255 / 4%);
}

.notification-channel-tab.active {
  color: #e0f2fe;
  background: rgb(0 170 255 / 16%);
  border-color: rgb(56 189 248 / 38%);
}

.channel-tab-name {
  font-size: 0.82rem;
  font-weight: 600;
}

.channel-tab-platform {
  font-size: 0.72rem;
  color: #8392a5;
}

.notification-channel-tab.active .channel-tab-platform {
  color: #8fd8ff;
}

.account-modal-content .notification-field {
  display: grid;
  margin-bottom: 0.72rem;
  font-size: 0.8rem;
  color: #e0e0e0;
  gap: 0.35rem;
}

.notification-field-label {
  color: #cbd5e1;
  font-weight: 500;
}

.notification-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.account-modal-content .notification-input-wrap input {
  padding-right: 2.2rem;
}

.account-modal-content .notification-input-wrap input.is-invalid {
  border-color: rgb(248 113 113 / 72%);
  box-shadow: 0 0 0 3px rgb(248 113 113 / 12%);
}

.notification-input-clear {
  position: absolute;
  right: 0.5rem;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  font-size: 1rem;
  color: #94a3b8;
  background: rgb(255 255 255 / 8%);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}

.notification-input-clear:hover:not(:disabled) {
  color: #fff;
  background: rgb(255 255 255 / 16%);
}

.notification-field-error {
  margin: 0;
  font-size: 0.76rem;
  color: #fca5a5;
  line-height: 1.45;
}

.notification-field-hint {
  margin: 0;
  font-size: 0.76rem;
  color: #6ee7b7;
  line-height: 1.45;
}

.notification-channel-tip {
  margin: 0;
  font-size: 0.76rem;
  color: #8392a5;
  line-height: 1.5;
}

.notification-test-block {
  margin-bottom: 0.75rem;
}

.notification-test-row {
  display: grid;
  align-items: center;
  font-size: 0.76rem;
  color: #8392a5;
  grid-template-columns: auto 1fr;
  gap: 0.65rem;
  line-height: 1.45;
}

.notification-test-button {
  padding: 0.55rem 0.75rem;
  font-size: 0.8rem;
  white-space: nowrap;
  color: #bde9ff;
  background: rgb(0 170 255 / 10%);
  border: 1px solid rgb(0 170 255 / 28%);
  border-radius: 8px;
  box-sizing: border-box;
  font-weight: 700;
  cursor: pointer;
}

.notification-test-button:hover:not(:disabled) {
  color: #fff;
  background: rgb(0 170 255 / 16%);
}

.notification-test-feedback {
  padding: 0.55rem 0.75rem;
  margin-top: 0.55rem;
  font-size: 0.76rem;
  border-radius: 8px;
  line-height: 1.5;
}

.notification-test-feedback.is-success {
  color: #a7f3d0;
  background: rgb(16 185 129 / 12%);
  border: 1px solid rgb(16 185 129 / 32%);
}

.notification-test-feedback.is-error {
  color: #fecaca;
  background: rgb(239 68 68 / 12%);
  border: 1px solid rgb(239 68 68 / 32%);
}

.account-modal-content .notification-guide-trigger {
  padding: 0.52rem 0.75rem;
  margin-bottom: 0.72rem;
  width: 100%;
  font-size: 0.8rem;
  text-align: left;
  color: #bde9ff;
  background: rgb(0 170 255 / 10%);
  border: 1px solid rgb(0 170 255 / 28%);
  border-radius: 8px;
  box-sizing: border-box;
  cursor: pointer;
}

.notification-guide-trigger:hover {
  color: #fff;
  background: rgb(0 170 255 / 16%);
}

.account-modal-content.notification-guide-modal-content {
  --account-modal-width: 880px;
}

.notification-guide {
  padding: 1rem;
  color: #b0c4de;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 10px;
}

.notification-guide-item + .notification-guide-item {
  padding-top: 0.85rem;
  margin-top: 0.85rem;
  border-top: 1px solid rgb(255 255 255 / 9%);
}

.notification-guide-item {
  display: grid;
  padding: 0.6rem;
  border: 1px solid transparent;
  border-radius: 8px;
  gap: 0.75rem;
}

.notification-guide-item.highlighted {
  background: rgb(0 170 255 / 6%);
  border-color: rgb(56 189 248 / 24%);
}

.notification-guide-item strong {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 0.85rem;
  color: #dce8f5;
}

.notification-guide-item p {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.65;
}

.notification-guide-gallery {
  display: grid;
  gap: 0.55rem;
}

.notification-guide-gallery button {
  display: block;
  overflow: hidden;
  padding: 0;
  width: max-content;
  background: transparent;
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 8px;
  cursor: zoom-in;
}

.wechat-guide-gallery {
  overflow-x: auto;
  padding-bottom: 0.15rem;
  grid-template-columns: repeat(6, max-content);
}

.bark-guide-gallery {
  justify-content: start;
  grid-template-columns: max-content;
}

.notification-guide-gallery img {
  display: block;
  width: auto;
  height: 130px;
  max-height: 130px;
  background: #fff;
  object-fit: contain;
  object-position: center;
  cursor: zoom-in;
  transition: transform 0.2s ease;
}

.bark-guide-gallery img {
  background: transparent;
}

.notification-image-viewer-backdrop {
  z-index: 1300;
}

.notification-image-viewer {
  position: relative;
  display: grid;
  padding: 1.25rem;
  width: min(1100px, calc(100vw - 2rem));
  height: min(760px, calc(100vh - 2rem));
  background: rgb(12 16 22 / 96%);
  border: 1px solid rgb(255 255 255 / 14%);
  border-radius: 14px;
  box-shadow: 0 20px 60px rgb(0 0 0 / 55%);
  grid-template-rows: minmax(0, 1fr) auto;
}

.image-viewer-stage {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 0;
}

.image-viewer-stage img {
  width: 100%;
  height: 100%;
  min-height: 0;
  background: #fff;
  border-radius: 10px;
  object-fit: contain;
}

.image-viewer-close,
.image-viewer-nav {
  position: absolute;
  z-index: 2;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #fff;
  background: rgb(15 23 42 / 72%);
  border: 1px solid rgb(255 255 255 / 24%);
  border-radius: 999px;
  backdrop-filter: blur(6px);
  cursor: pointer;
}

.image-viewer-close {
  top: 0.9rem;
  right: 0.9rem;
  z-index: 3;
  width: 36px;
  height: 36px;
  font-size: 1.5rem;
}

.image-viewer-nav {
  top: 50%;
  padding: 0;
  width: 44px;
  height: 44px;
  font-size: 0;
  transform: translateY(-50%);
  transition: background 0.18s ease, border-color 0.18s ease;
}

.image-viewer-nav:hover {
  background: rgb(15 23 42 / 90%);
  border-color: rgb(56 189 248 / 55%);
}

.image-viewer-nav::before {
  display: block;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1;
}

.image-viewer-prev::before { content: '\2039'; }
.image-viewer-next::before { content: '\203A'; }
.image-viewer-prev { left: 1.1rem; }
.image-viewer-next { right: 1.1rem; }

.image-viewer-caption {
  padding-top: 0.9rem;
  font-size: 0.9rem;
  text-align: center;
  color: #dce8f5;
}

.account-modal-content .notification-options {
  display: grid;
  margin: 0.15rem 0 0.75rem;
  box-sizing: border-box;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.account-modal-content .notification-option {
  display: grid;
  align-items: center;
  padding: 0.52rem 0.65rem;
  width: 100%;
  min-height: 44px;
  font-size: 0.8rem;
  color: #dce8f5;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0.45rem;
  box-sizing: border-box;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease;
}

.account-modal-content .notification-option:has(input:checked) {
  background: rgb(0 170 255 / 9%);
  border-color: rgb(0 170 255 / 32%);
}

.account-modal-content .notification-option input {
  margin: 0;
  flex: 0 0 auto;
  accent-color: #38bdf8;
}

.notification-option-copy {
  display: grid;
  min-width: 0;
  gap: 0.15rem;
}

.notification-option-title {
  overflow: hidden;
  font-size: 0.81rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #eef4fb;
  font-weight: 600;
}

.notification-option-schedule {
  overflow: hidden;
  font-size: 0.7rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #8ea3ba;
}

.notification-option-info {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0;
  width: 20px;
  height: 20px;
  color: color-mix(in srgb, #38bdf8 88%, #fff);
  background: rgb(56 189 248 / 12%);
  border: 0;
  border-radius: 50%;
  cursor: help;
  transition: color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
  flex: 0 0 auto;
}

.notification-option-info-icon {
  display: block;
  width: 15px;
  height: 15px;
}

.notification-option-info:hover,
.notification-option-info:focus-visible,
.notification-option-info.active {
  color: #fff;
  background: rgb(56 189 248 / 24%);
  outline: none;
  box-shadow: 0 0 0 2px rgb(56 189 248 / 16%);
}

.notification-detail-backdrop {
  position: fixed;
  z-index: 1200;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  background: rgb(4 9 18 / 55%);
  inset: 0;
  backdrop-filter: blur(4px);
}

.notification-floating-popover {
  position: fixed;
  z-index: 1200;
  overflow-y: auto;
  padding: 0.8rem 0.95rem;
  font-size: 0.77rem;
  color: #dce7f3;
  background:
    radial-gradient(circle at 0% 0%, rgb(56 189 248 / 12%), transparent 44%),
    linear-gradient(165deg, rgb(16 25 38 / 97%), rgb(9 15 24 / 98%));
  border: 1px solid rgb(56 189 248 / 36%);
  border-radius: 10px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 7%),
    0 16px 40px rgb(0 0 0 / 52%),
    0 0 18px rgb(56 189 248 / 10%);
  line-height: 1.55;
  box-sizing: border-box;
  pointer-events: none;
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

.notification-floating-popover.is-pinned {
  pointer-events: auto;
}

.notification-floating-popover.is-mobile {
  position: static;
  width: min(340px, calc(100vw - 2rem));
}

.option-detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.4rem;
}

.option-detail-header strong {
  font-size: 0.84rem;
  color: #f1f5f9;
}

.option-detail-close {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 22px;
  height: 22px;
  font-size: 0.95rem;
  color: #94a3b8;
  background: rgb(255 255 255 / 6%);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}

.option-detail-close:hover {
  color: #fff;
  background: rgb(255 255 255 / 14%);
}

.notification-floating-popover p {
  margin: 0.22rem 0 0;
}

.notification-floating-popover b {
  color: #8fd8ff;
}

.option-detail-example {
  color: #a3b6cb;
}

.notification-config-warning {
  padding: 0.55rem 0.75rem;
  margin-bottom: 0.75rem;
  font-size: 0.76rem;
  color: #fde68a;
  background: rgb(245 158 11 / 12%);
  border: 1px solid rgb(245 158 11 / 32%);
  border-radius: 8px;
  line-height: 1.45;
}

.notification-unsaved-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.6rem 0.75rem;
  margin-bottom: 0.75rem;
  font-size: 0.76rem;
  color: #fde68a;
  background: rgb(245 158 11 / 12%);
  border: 1px solid rgb(245 158 11 / 35%);
  border-radius: 8px;
  gap: 0.65rem;
}

.notification-unsaved-actions {
  display: flex;
  flex-shrink: 0;
  gap: 0.45rem;
}

.unsaved-keep-btn,
.unsaved-discard-btn {
  padding: 0.35rem 0.6rem;
  font-size: 0.74rem;
  border-radius: 6px;
  cursor: pointer;
}

.unsaved-keep-btn {
  color: #e2e8f0;
  background: rgb(255 255 255 / 8%);
  border: 1px solid rgb(148 163 184 / 28%);
}

.unsaved-discard-btn {
  color: #fecdd3;
  background: rgb(244 63 94 / 16%);
  border: 1px solid rgb(244 63 94 / 36%);
}

.account-modal-content .notification-save-button.is-dirty {
  color: #fff;
  background: rgb(0 170 255 / 22%);
  border-color: rgb(56 189 248 / 58%);
  box-shadow: 0 0 18px rgb(56 189 248 / 16%);
}

@media (max-width: 576px) {
  .intro-support-grid {
    grid-template-columns: 1fr;
  }

  .notification-test-row {
    grid-template-columns: 1fr;
  }

  .notification-test-button {
    width: 100%;
  }

  .account-modal-content.notification-modal-content {
    overflow-x: hidden;
    overflow-y: auto;
    padding: 1.35rem 1rem;
    width: calc(100vw - 1.5rem);
    max-height: calc(100vh - 1.5rem);
  }

  .account-modal-content .notification-options {
    grid-template-columns: 1fr;
  }

  .notification-unsaved-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .notification-unsaved-actions {
    justify-content: flex-end;
  }
}
</style>

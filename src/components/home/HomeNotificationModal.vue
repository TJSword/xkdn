<template>
  <Transition name="modal-fade">
    <div v-if="introVisible" class="modal-backdrop account-modal-backdrop" @click="closeIntro">
      <div class="modal-content account-modal-content notification-intro-modal-content" @click.stop>
        <div class="modal-header account-modal-header">
          <h3>通知设置</h3>
          <button class="modal-close-button" @click="closeIntro">×</button>
        </div>
        <div class="modal-body notification-intro-body">
          <p>
            通知设置可以帮助你及时接收策略相关提醒，包括策略信号、调仓信号，以及 LOF 监控提醒。
          </p>
          <p>
            开启后，当系统检测到相关信号或触发监控条件时，会通过通知提醒你，方便你及时关注和处理。
          </p>
          <div class="notification-intro-vip">
            该功能仅会员可用。开通会员后，即可设置通知内容和提醒方式。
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
    <div v-if="visible" class="modal-backdrop account-modal-backdrop">
      <div class="modal-content account-modal-content notification-modal-content" @click.stop>
        <div class="modal-header account-modal-header">
          <h3>通知设置</h3>
          <button class="modal-close-button" @click="closeModal">×</button>
        </div>
        <StrategyLoading
          v-if="notificationLoading"
          mode="panel"
          title="正在读取通知设置"
          description="同步通知渠道与策略订阅"
          icon-type="notification"
        />
        <StrategyLoading
          v-else-if="notificationSaving || notificationTesting"
          mode="panel"
          :title="notificationTesting ? '正在发送测试通知' : '正在保存通知设置'"
          :description="notificationTesting ? '连接通知渠道并等待发送结果' : '更新通知渠道与策略订阅规则'"
          icon-type="notification"
        />
        <form v-else @submit.prevent="saveNotificationSettings">
          <p class="account-modal-intro">选择提醒渠道，订阅你关注的策略。</p>
          <label class="notification-field">
            <span>Bark ID（iOS）</span>
            <input
              v-model.trim="notificationForm.barkKey"
              type="text"
              @input="handleBarkInput"
              placeholder="填写 Bark Key"
            >
          </label>
          <label class="notification-field">
            <span>企业微信 ID（iOS / Android）</span>
            <input
              v-model.trim="notificationForm.wechatWebhookKey"
              type="text"
              @input="handleWechatInput"
              placeholder="填写 Webhook Key"
            >
          </label>
          <p class="notification-channel-tip">
            Bark ID 和企业微信 ID 只能填写一个，企业微信同时支持 iOS 和 Android。
          </p>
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
          <button class="notification-guide-trigger" type="button" @click="isNotificationGuideVisible = true">
            不知道通知 ID 怎么获取？查看教程
          </button>

          <div class="notification-options">
            <label v-for="option in notificationStrategyOptions" :key="option.key" class="notification-option">
              <input v-model="notificationForm.subscriptions[option.key]" type="checkbox">
              <span class="notification-option-title">{{ option.label }}</span>
              <span class="notification-option-popover">
                <strong>{{ option.label }}</strong>
                <span><b>触发：</b>{{ option.trigger }}</span>
                <span><b>内容：</b>{{ option.content }}</span>
                <em>示例：{{ option.example }}</em>
              </span>
            </label>
          </div>
          <button class="submit-btn notification-save-button" type="submit" :disabled="notificationSaving">
            {{ notificationSaving ? '保存中...' : '保存设置' }}
          </button>
        </form>
      </div>
    </div>
  </Transition>

  <Transition name="modal-fade">
    <div v-if="isNotificationGuideVisible" class="modal-backdrop account-modal-backdrop notification-guide-backdrop" @click="isNotificationGuideVisible = false">
      <div class="modal-content account-modal-content notification-guide-modal-content" @click.stop>
        <div class="modal-header account-modal-header">
          <h3>通知 ID 获取教程</h3>
          <button class="modal-close-button" @click="isNotificationGuideVisible = false">×</button>
        </div>

        <div class="notification-guide">
          <div class="notification-guide-item">
            <div class="notification-guide-copy">
              <strong>Bark ID</strong>
              <p>下载 Bark App，打开后复制自己的 Bark Key 即可。</p>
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

          <div class="notification-guide-item">
            <div class="notification-guide-copy">
              <strong>企业微信 ID</strong>
              <p>
                下载企业微信 App 并完成注册，点击右上角「+」发起群聊并创建新企业，
                进入群聊后点击右上角三个点，依次进入「消息通知」-「自定义消息推送」，
                添加并配置机器人后复制 Webhook 里的 key。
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
    <div v-if="isNotificationImageViewerVisible" class="modal-backdrop notification-image-viewer-backdrop" @click="isNotificationImageViewerVisible = false">
      <div class="notification-image-viewer" @click.stop>
        <button class="image-viewer-close" type="button" @click="isNotificationImageViewerVisible = false">×</button>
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
        <div class="image-viewer-caption">
          {{ currentGuideImageIndex + 1 }} / {{ currentGuideImageList.length }} · {{ currentGuideImage.title }}
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, inject, reactive, ref, watch } from 'vue'
import {
  NOTIFICATION_SUBSCRIPTION_OPTIONS,
  createEmptySubscriptions
} from '@/constants/notificationOptions'
import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'

const props = defineProps<{
  visible: boolean
  introVisible: boolean
  isVip: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'close-intro'): void
  (e: 'open-recharge'): void
}>()

const showMessage: any = inject('showMessage')

const notificationLoading = ref(false)
const notificationSaving = ref(false)
const notificationTesting = ref(false)
const isNotificationGuideVisible = ref(false)
const isNotificationImageViewerVisible = ref(false)
const currentGuideImageGroup = ref<'wechat' | 'bark'>('wechat')
const currentGuideImageIndex = ref(0)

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

const notificationForm = reactive({
  barkKey: '',
  wechatWebhookKey: '',
  subscriptions: createEmptySubscriptions()
})

const notificationTestDisabled = computed(
  () =>
    notificationTesting.value ||
    notificationSaving.value ||
    (!notificationForm.barkKey && !notificationForm.wechatWebhookKey)
)

const notificationTestButtonText = computed(() => {
  if (notificationTesting.value) return '测试发送中...'
  if (notificationForm.barkKey) return '测试 Bark 通知'
  if (notificationForm.wechatWebhookKey) return '测试企业微信通知'
  return '发送测试通知'
})

const applyNotificationSettings = (settings: any = {}) => {
  notificationForm.barkKey = settings.barkKey || ''
  notificationForm.wechatWebhookKey = settings.wechatWebhookKey || ''
  notificationForm.subscriptions.momentum = settings.subscriptions?.momentum === true
  notificationForm.subscriptions.convertible = settings.subscriptions?.convertible === true
  notificationForm.subscriptions.micro_cap = settings.subscriptions?.micro_cap === true
  notificationForm.subscriptions.rights_strategy = settings.subscriptions?.rights_strategy === true
  notificationForm.subscriptions.lof_premium = settings.subscriptions?.lof_premium === true
  notificationForm.subscriptions.high_dividend = settings.subscriptions?.high_dividend === true
  notificationForm.subscriptions.nasdaq_rotation = settings.subscriptions?.nasdaq_rotation === true
}

const loadNotificationSettings = async () => {
  notificationLoading.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'notificationSettings',
      data: { action: 'get' }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '通知设置加载失败')
    }
    applyNotificationSettings(response.result.settings)
  } catch (error: any) {
    throwIfAuthExpired(error)
    console.error('通知设置加载失败:', error)
    showMessage(error.message || '通知设置加载失败', 'error')
    emit('close')
  } finally {
    notificationLoading.value = false
  }
}

watch(
  () => props.visible,
  visible => {
    if (visible && props.isVip) {
      void loadNotificationSettings()
    } else if (!visible) {
      isNotificationGuideVisible.value = false
      isNotificationImageViewerVisible.value = false
    }
  }
)

const closeModal = () => emit('close')
const closeIntro = () => emit('close-intro')
const openRechargeFromIntro = () => {
  emit('close-intro')
  emit('open-recharge')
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

const handleBarkInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value.trim()
  notificationForm.barkKey = value
  if (value) notificationForm.wechatWebhookKey = ''
}

const handleWechatInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value.trim()
  notificationForm.wechatWebhookKey = value
  if (value) notificationForm.barkKey = ''
}

const saveNotificationSettings = async () => {
  if (!props.isVip) return
  if (notificationForm.barkKey && notificationForm.wechatWebhookKey) {
    showMessage('Bark ID 和企业微信 ID 只能填写一个', 'error')
    return
  }

  notificationSaving.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'notificationSettings',
      data: {
        action: 'update',
        settings: {
          barkKey: notificationForm.barkKey,
          wechatWebhookKey: notificationForm.wechatWebhookKey,
          subscriptions: { ...notificationForm.subscriptions }
        }
      }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '通知设置保存失败')
    }
    applyNotificationSettings(response.result.settings)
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
  if (!props.isVip) return
  if (notificationForm.barkKey && notificationForm.wechatWebhookKey) {
    showMessage('Bark ID 和企业微信 ID 只能填写一个', 'error')
    return
  }
  if (!notificationForm.barkKey && !notificationForm.wechatWebhookKey) {
    showMessage('请先填写 Bark ID 或企业微信 ID', 'error')
    return
  }

  notificationTesting.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'notificationSettings',
      data: {
        action: 'test',
        settings: {
          barkKey: notificationForm.barkKey,
          wechatWebhookKey: notificationForm.wechatWebhookKey,
          subscriptions: { ...notificationForm.subscriptions }
        }
      }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '测试通知发送失败')
    }
    showMessage('测试通知已发送，请检查手机或企业微信群', 'success')
  } catch (error: any) {
    throwIfAuthExpired(error)
    console.error('测试通知发送失败:', error)
    showMessage(error.message || '测试通知发送失败', 'error')
  } finally {
    notificationTesting.value = false
  }
}
</script>

<style scoped>
.account-modal-content.notification-modal-content {
  --account-modal-width: 520px;
  overflow: visible;
}

.notification-intro-modal-content {
  --account-modal-width: 460px;
}

.notification-intro-vip {
  padding: 0.85rem 0.95rem;
  margin: 1rem 0 1.25rem;
  font-size: 0.86rem;
  color: #bde9ff;
  line-height: 1.65;
  background: rgb(0 170 255 / 10%);
  border: 1px solid rgb(0 170 255 / 28%);
  border-radius: 8px;
}

.account-modal-content .notification-field {
  display: grid;
  margin-bottom: 0.9rem;
  font-size: 0.8rem;
  color: #e0e0e0;
  gap: 0.4rem;
}

.notification-channel-tip {
  margin: -0.35rem 0 1.2rem;
  font-size: 0.78rem;
  color: #8392a5;
  line-height: 1.5;
}

.notification-test-row {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 0.65rem;
  margin: -0.35rem 0 1.2rem;
  font-size: 0.76rem;
  color: #8392a5;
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

.account-modal-content .notification-guide-trigger {
  padding: 0.6rem 0.75rem;
  margin-bottom: 0.75rem;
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
  gap: 0.75rem;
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
  cursor: zoom-in;
  background: transparent;
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 8px;
  width: max-content;
}

.wechat-guide-gallery {
  grid-template-columns: repeat(6, max-content);
  overflow-x: auto;
  padding-bottom: 0.15rem;
}

.bark-guide-gallery {
  grid-template-columns: max-content;
  justify-content: start;
}

.notification-guide-gallery img {
  display: block;
  width: auto;
  height: 130px;
  max-height: 130px;
  object-fit: contain;
  object-position: center;
  background: #fff;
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
  object-fit: contain;
  min-height: 0;
  background: #fff;
  border-radius: 10px;
}

.image-viewer-close,
.image-viewer-nav {
  position: absolute;
  z-index: 2;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #fff;
  background: rgb(0 0 0 / 48%);
  border: 1px solid rgb(255 255 255 / 20%);
  border-radius: 999px;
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
  width: 52px;
  height: 52px;
  font-size: 0;
  color: #111;
  background: transparent;
  border: 0;
  transform: translateY(-50%);
}

.image-viewer-nav::before {
  display: block;
  font-size: 4rem;
  font-weight: 700;
  line-height: 1;
  text-shadow: 0 1px 2px rgb(255 255 255 / 80%), 0 0 8px rgb(255 255 255 / 45%);
}

.image-viewer-prev::before { content: '\2039'; }
.image-viewer-next::before { content: '\203A'; }
.image-viewer-prev { left: 1.75rem; }
.image-viewer-next { right: 1.75rem; }

.image-viewer-caption {
  padding-top: 0.9rem;
  font-size: 0.9rem;
  text-align: center;
  color: #dce8f5;
}

.account-modal-content .notification-options {
  display: grid;
  overflow: visible;
  margin: 1rem 0;
  box-sizing: border-box;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
}

.account-modal-content .notification-option {
  position: relative;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 0.6rem 0.65rem;
  width: 100%;
  min-height: 38px;
  font-size: 0.8rem;
  color: #dce8f5;
  gap: 0.35rem;
  box-sizing: border-box;
  cursor: pointer;
}

.account-modal-content .notification-option:has(input:checked) {
  background: rgb(0 170 255 / 9%);
  border-color: rgb(0 170 255 / 32%);
}

.account-modal-content .notification-option input {
  flex: 0 0 auto;
  margin: 0;
  accent-color: #38bdf8;
}

.notification-option-title {
  flex: 1;
  white-space: nowrap;
}

.notification-option-popover {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  z-index: 20;
  display: grid;
  padding: 0.8rem 0.9rem;
  width: min(310px, calc(100vw - 3rem));
  text-align: left;
  color: #dce8f5;
  background: rgb(12 18 28 / 96%);
  border: 1px solid rgb(0 170 255 / 35%);
  border-radius: 10px;
  opacity: 0;
  box-shadow: 0 12px 28px rgb(0 0 0 / 38%);
  transition: opacity 0.18s ease, transform 0.18s ease;
  gap: 0.45rem;
  box-sizing: border-box;
  pointer-events: none;
  transform: translate(-50%, 6px);
}

.notification-option-popover::after {
  position: absolute;
  bottom: -6px;
  left: 50%;
  width: 10px;
  height: 10px;
  background: rgb(12 18 28 / 96%);
  content: '';
  border-right: 1px solid rgb(0 170 255 / 35%);
  border-bottom: 1px solid rgb(0 170 255 / 35%);
  transform: translateX(-50%) rotate(45deg);
}

.notification-option-popover strong {
  font-size: 0.86rem;
  color: #fff;
}

.notification-option-popover span,
.notification-option-popover em {
  font-size: 0.76rem;
  line-height: 1.55;
}

.notification-option-popover b {
  color: #8fd8ff;
  font-weight: 700;
}

.notification-option-popover em {
  color: #b9c9dc;
  font-style: normal;
}

@media (min-width: 577px) {
  .account-modal-content .notification-option-popover {
    left: 0;
    display: none;
    transform: translateY(6px);
  }

  .account-modal-content .notification-option:nth-child(even) .notification-option-popover {
    right: 0;
    left: auto;
  }

  .account-modal-content .notification-option-popover::after {
    left: 20px;
  }

  .account-modal-content .notification-option:nth-child(even) .notification-option-popover::after {
    right: 20px;
    left: auto;
  }

  .account-modal-content .notification-option:hover .notification-option-popover,
  .account-modal-content .notification-option:focus-within .notification-option-popover {
    display: grid;
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 576px) {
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

  .account-modal-content .notification-option {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.5rem;
    row-gap: 0.55rem;
    align-items: center;
    min-width: 0;
  }

  .notification-option-title {
    min-width: 0;
  }

  .notification-option-popover {
    position: static;
    display: none;
    padding: 0.75rem 0.8rem;
    margin-top: 0.2rem;
    width: 100%;
    max-width: none;
    opacity: 1;
    transition: none;
    grid-column: 1 / -1;
    pointer-events: auto;
    transform: none;
  }

  .notification-option-popover::after {
    display: none;
  }

  .account-modal-content .notification-option:hover .notification-option-popover,
  .account-modal-content .notification-option:focus-within .notification-option-popover {
    display: grid;
    transform: none;
  }
}
</style>

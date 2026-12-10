<template>
  <Transition name="modal-fade">
    <div
      v-if="visible"
      class="modal-backdrop account-modal-backdrop contact-channel-backdrop"
      @click="emit('close')"
      @wheel.self.prevent
      @touchmove.self.prevent
    >
      <section
        class="modal-content account-modal-content contact-channel-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-channel-title"
        @click.stop
      >
        <div class="modal-header account-modal-header">
          <h3 id="contact-channel-title">关注与交流</h3>
          <button class="modal-close-button" aria-label="关闭关注与交流弹窗" @click="emit('close')">×</button>
        </div>
        <p class="contact-channel-intro">
          关注同名公众号获取市场观察与网站更新，或添加开发者微信加入交流群。
        </p>

        <div class="contact-channel-grid">
          <article class="contact-channel-card contact-channel-card--official">
            <span class="contact-channel-badge">微信公众号</span>
            <h4>关注「何以有数」</h4>
            <p>市场观察、策略思考、投资复盘与网站更新。</p>
            <div class="contact-channel-qr-frame">
              <img :src="officialAccountQrCode" alt="何以有数公众号二维码" class="contact-channel-qr-image">
            </div>
            <small>微信扫码关注 · 手机端可长按识别</small>
          </article>

          <article class="contact-channel-card contact-channel-card--group">
            <span class="contact-channel-badge">投资交流群</span>
            <h4>添加老何微信</h4>
            <p>添加后请备注“交流群”，我会邀请你加入。</p>
            <div class="contact-channel-qr-frame">
              <img :src="wechatQrCode" alt="开发者老何微信二维码" class="contact-channel-qr-image">
            </div>
            <button type="button" class="contact-channel-copy" @click="copyWeChatID">
              复制微信号 lib-young
            </button>
          </article>
        </div>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { inject, onUnmounted, watch } from 'vue'
import wechatQrCode from '@/assets/images/wechat-qrcode.jpg'
import officialAccountQrCode from '@/assets/images/wechat-official-account-qrcode.jpg'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const showMessage: any = inject('showMessage')

let pageOverflowBeforeContactModal = ''
let bodyOverflowBeforeContactModal = ''

const setContactBackgroundScrollLock = (isLocked: boolean) => {
  if (typeof document === 'undefined') return
  if (isLocked) {
    pageOverflowBeforeContactModal = document.documentElement.style.overflow
    bodyOverflowBeforeContactModal = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return
  }

  document.documentElement.style.overflow = pageOverflowBeforeContactModal
  document.body.style.overflow = bodyOverflowBeforeContactModal
}

watch(() => props.visible, setContactBackgroundScrollLock)

onUnmounted(() => {
  if (props.visible) {
    setContactBackgroundScrollLock(false)
  }
})

const copyWeChatID = async () => {
  const wechatID = 'lib-young'
  try {
    await navigator.clipboard.writeText(wechatID)
    showMessage('微信号已复制到剪贴板！', 'success')
  } catch (err) {
    console.error('复制失败:', err)
    showMessage('复制失败，请手动复制。', 'error')
  }
}
</script>

<style scoped>
.contact-channel-backdrop {
  inset: 0;
  padding: 1rem;
  height: auto;
  box-sizing: border-box;
  overscroll-behavior: none;
}

.account-modal-content.contact-channel-modal-content {
  --account-modal-width: 700px;
}

.contact-channel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.account-modal-content .contact-channel-card {
  display: flex;
  align-items: center;
  padding: 1rem;
  min-width: 0;
  background: rgb(7 12 20 / 56%);
  border: 1px solid rgb(148 163 184 / 16%);
  border-radius: 14px;
  flex-direction: column;
}

.contact-channel-card--official {
  border-color: rgb(7 193 96 / 32%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 4%);
}

.contact-channel-card--group {
  border-color: rgb(0 170 255 / 28%);
}

.contact-channel-badge {
  padding: 0.22rem 0.55rem;
  color: #d8e3ee;
  font-size: 0.72rem;
  background: rgb(255 255 255 / 8%);
  border-radius: 999px;
}

.account-modal-content .contact-channel-card h4 {
  margin: 0.65rem 0 0.35rem;
  color: #fff;
  font-size: 0.95rem;
}

.account-modal-content .contact-channel-card p {
  margin: 0;
  min-height: 3em;
  color: #98a8ba;
  font-size: 0.78rem;
  text-align: center;
  line-height: 1.5;
}

.account-modal-content .contact-channel-qr-frame {
  padding: 0.55rem;
  margin-top: 0.9rem;
  width: min(100%, 190px);
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 12px 28px rgb(0 0 0 / 28%);
}

.contact-channel-qr-image {
  display: block;
  width: 100%;
  border-radius: 8px;
  aspect-ratio: 1;
  object-fit: cover;
}

.contact-channel-card small {
  margin-top: 0.75rem;
  color: #8392a5;
  font-size: 0.74rem;
}

.contact-channel-copy {
  padding: 0.52rem 0.8rem;
  margin-top: 0.65rem;
  color: #cceeff;
  font: inherit;
  font-size: 0.78rem;
  background: rgb(0 170 255 / 10%);
  border: 1px solid rgb(0 170 255 / 28%);
  border-radius: 8px;
  transition: all 0.2s ease;
  cursor: pointer;
}

.contact-channel-copy:hover {
  color: #fff;
  background: rgb(0 170 255 / 18%);
  border-color: rgb(0 170 255 / 48%);
}

@media (max-width: 700px) {
  .contact-channel-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 576px) {
  .contact-channel-backdrop {
    justify-content: center;
    align-items: center;
    padding: 0.75rem;
  }

  .modal-content.contact-channel-modal-content {
    padding: 1.2rem;
    margin: auto;
    width: min(100%, 360px);
    max-height: calc(100dvh - 1.5rem);
  }
}
</style>

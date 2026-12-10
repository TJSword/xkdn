<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="modal-backdrop account-modal-backdrop" @click="handleClose">
      <div class="modal-content account-modal-content recharge-modal-content" @click.stop>
        <div class="modal-header account-modal-header">
          <h3>会员充值</h3>
          <button class="modal-close-button" @click="handleClose">×</button>
        </div>
        <div class="modal-body">
          <div class="plans-grid">
            <button
              v-for="plan in rechargePlans"
              :key="plan.id"
              type="button"
              :class="['plan-item', { active: selectedPlan.id === plan.id, recommend: plan.isRecommend }]"
              @click="selectPlan(plan)"
            >
              <span v-if="plan.tag" class="plan-tag">{{ plan.tag }}</span>
              <div class="plan-name">{{ plan.name }}</div>
              <div class="plan-price">
                <span class="currency">¥</span>
                <span class="num">{{ plan.price }}</span>
              </div>
              <div class="plan-duration">{{ plan.days }} 天 · {{ plan.dailyText }}</div>
              <div class="plan-subtitle">{{ plan.subtitle }}</div>
            </button>
          </div>

          <ul class="recharge-benefits">
            <li>解锁 5 大策略完整持仓与调仓信号</li>
            <li>Bark / 微信策略变动主动提醒</li>
            <li>续费自动顺延有效期 · 含会员交流群</li>
          </ul>

          <div class="payment-area">
            <StrategyLoading
              v-if="isGeneratingQr"
              mode="panel"
              title="正在生成支付订单"
              description="连接支付宝并创建付款二维码"
              monogram="PAY"
            />

            <div v-else-if="!paymentQrCode" class="recharge-action-panel">
              <div class="recharge-selected-summary">
                <span>已选：<strong>{{ selectedPlan.name }}</strong>（{{ selectedPlan.days }}天）</span>
                <span class="price-highlight">¥{{ selectedPlan.price }}</span>
              </div>
              <button type="button" class="recharge-pay-btn" @click="handleGeneratePayment()">
                使用支付宝扫码开通（¥{{ selectedPlan.price }}）
              </button>
              <p class="recharge-pay-note">支付成功后会员权益即时生效，续费将在当前有效期基础上顺延</p>
            </div>

            <div v-else class="qr-code-container">
              <p class="scan-tip">请使用支付宝扫一扫（{{ selectedPlan.name }} ¥{{ selectedPlan.price }}）</p>
              <div class="qr-img-wrapper">
                <img :src="paymentQrCode" alt="支付二维码" />
              </div>
              <p class="expire-tip">二维码有效期 5 分钟</p>

              <button class="text-btn" @click="paymentQrCode = ''; stopPolling(); handleGeneratePayment()">
                刷新二维码
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { inject, onUnmounted, ref, watch } from 'vue'
import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
import { useUserStore } from '@/store/user'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const showMessage: any = inject('showMessage')
const userStore = useUserStore()

const rechargePlans = [
  {
    id: 'half',
    name: '半年实战卡',
    price: 228,
    days: 180,
    dailyText: '约 ¥1.27 / 天',
    subtitle: '先完整跟一轮调仓周期',
    isRecommend: false,
    tag: ''
  },
  {
    id: 'year',
    name: '实战年卡',
    price: 365,
    days: 365,
    dailyText: '¥1.00 / 天',
    subtitle: '比两张半年卡立省 ¥91',
    isRecommend: true,
    tag: '主推 · 省 ¥91'
  }
]

const selectedPlan = ref(rechargePlans[1])
const isGeneratingQr = ref(false)
const paymentQrCode = ref('')
const currentOutTradeNo = ref('')

let pollTimer: ReturnType<typeof setInterval> | null = null
let isCheckingPaymentStatus = false
let paymentPollCount = 0
const MAX_PAYMENT_POLL_COUNT = 100

const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  paymentPollCount = 0
  isCheckingPaymentStatus = false
}

const resetState = () => {
  stopPolling()
  selectedPlan.value = rechargePlans[1]
  paymentQrCode.value = ''
  isGeneratingQr.value = false
  currentOutTradeNo.value = ''
}

watch(
  () => props.visible,
  visible => {
    if (visible) {
      resetState()
    } else {
      stopPolling()
    }
  }
)

onUnmounted(() => {
  stopPolling()
})

const handleClose = () => {
  stopPolling()
  emit('close')
}

const selectPlan = (plan: (typeof rechargePlans)[number]) => {
  if (selectedPlan.value.id === plan.id) return
  if (paymentQrCode.value || isGeneratingQr.value) {
    paymentQrCode.value = ''
    stopPolling()
  }
  selectedPlan.value = plan
}

const checkPaymentStatus = async () => {
  if (!currentOutTradeNo.value || isCheckingPaymentStatus || !props.visible) return
  paymentPollCount += 1
  if (paymentPollCount > MAX_PAYMENT_POLL_COUNT) {
    stopPolling()
    showMessage('支付状态查询已超时，如已支付请刷新页面确认', 'warning')
    return
  }
  isCheckingPaymentStatus = true

  try {
    const res: any = await callCloudFunction({
      name: 'checkAlipayStatus',
      data: { outTradeNo: currentOutTradeNo.value }
    })

    const result = res.result
    if (result && result.success && result.status === 'SUCCESS') {
      stopPolling()
      showMessage('🎉 支付成功！会员已到账', 'success')
      handleClose()
      await userStore.refreshUserInfo()
    }
  } catch (err) {
    throwIfAuthExpired(err)
    console.error('查询订单状态失败', err)
  } finally {
    isCheckingPaymentStatus = false
  }
}

const handleGeneratePayment = async () => {
  if (isGeneratingQr.value || paymentQrCode.value) return

  const realUserId = userStore.userInfo?._id || userStore.userInfo?.id
  if (!realUserId) {
    showMessage('无法获取用户ID，请尝试重新登录', 'error')
    return
  }

  const requestedPlanId = selectedPlan.value.id
  isGeneratingQr.value = true

  try {
    showMessage('正在创建支付宝订单...', 'info')
    const res: any = await callCloudFunction({
      name: 'createAlipayOrder',
      data: {
        planId: requestedPlanId,
        userId: realUserId
      }
    })

    if (!props.visible || selectedPlan.value.id !== requestedPlanId) {
      return
    }

    const result = res.result
    if (result && result.success) {
      const { qrCodeBase64, outTradeNo } = result.data
      paymentQrCode.value = qrCodeBase64
      currentOutTradeNo.value = outTradeNo
      showMessage('订单创建成功，请扫码支付', 'success')

      stopPolling()
      pollTimer = setInterval(() => {
        void checkPaymentStatus()
      }, 3000)
    } else {
      throw new Error(result?.message || '生成订单失败')
    }
  } catch (error: any) {
    throwIfAuthExpired(error)
    console.error('支付下单失败:', error)
    showMessage(error.message || '支付服务暂不可用，请稍后再试', 'error')
  } finally {
    isGeneratingQr.value = false
  }
}
</script>

<style scoped>
.recharge-modal-content {
  --account-modal-width: 520px;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.plan-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 12px 14px;
  width: 100%;
  font: inherit;
  text-align: center;
  color: inherit;
  background: rgb(15 23 42 / 72%);
  border: 1px solid rgb(148 163 184 / 20%);
  border-radius: 12px;
  transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
  cursor: pointer;
}

.plan-item:hover {
  background: rgb(20 31 52 / 86%);
  border-color: rgb(92 168 216 / 45%);
}

.plan-item.active {
  background: rgb(92 168 216 / 14%);
  border-color: #5ca8d8;
  box-shadow: 0 0 0 1px rgb(92 168 216 / 35%), 0 10px 24px rgb(2 6 23 / 36%);
}

.plan-item.recommend {
  border-color: rgb(217 146 98 / 45%);
}

.plan-item.recommend.active {
  background: linear-gradient(160deg, rgb(217 146 98 / 16%), rgb(92 168 216 / 10%));
  border-color: #d99262;
  box-shadow: 0 0 0 1px rgb(217 146 98 / 42%), 0 12px 26px rgb(2 6 23 / 42%);
}

.plan-tag {
  position: absolute;
  top: -9px;
  right: 10px;
  padding: 2px 8px;
  font-size: 0.7rem;
  font-weight: 700;
  color: #111827;
  background: linear-gradient(135deg, #f5c451, #d99262);
  border-radius: 999px;
  letter-spacing: 0.02em;
}

.plan-name {
  margin-bottom: 6px;
  font-size: 0.95rem;
  font-weight: 600;
  color: #f1f5f9;
}

.plan-price {
  margin-bottom: 4px;
  color: #f5c451;
  line-height: 1.15;
}

.plan-price .currency {
  margin-right: 2px;
  font-size: 0.85rem;
  font-weight: 600;
}

.plan-price .num {
  font-size: 1.6rem;
  font-weight: 700;
}

.plan-duration {
  font-size: 0.79rem;
  color: #cbd5e1;
}

.plan-subtitle {
  margin-top: 4px;
  font-size: 0.74rem;
  color: #94a3b8;
}

.recharge-benefits {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0 0 14px;
  padding: 10px 14px;
  list-style: none;
  background: rgb(7 12 20 / 56%);
  border: 1px solid rgb(148 163 184 / 15%);
  border-radius: 12px;
}

.recharge-benefits li {
  position: relative;
  padding-left: 14px;
  font-size: 0.8rem;
  line-height: 1.45;
  color: #cbd5e1;
}

.recharge-benefits li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.52em;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #5bb8ad;
}

.account-modal-content .payment-area {
  text-align: center;
  border-color: rgb(0 170 255 / 28%);
}

.recharge-action-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
}

.recharge-selected-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  font-size: 0.88rem;
  color: #cbd5e1;
}

.recharge-selected-summary strong {
  color: #f8fafc;
}

.price-highlight {
  font-size: 1.4rem;
  color: #79dcc6;
  font-weight: bold;
}

.recharge-pay-btn {
  width: 100%;
  padding: 0.78rem 1rem;
  font: inherit;
  font-size: 0.94rem;
  font-weight: 600;
  color: #0b1220;
  background: linear-gradient(135deg, #74bce8, #5ca8d8);
  border: 1px solid rgb(147 210 245 / 70%);
  border-radius: 10px;
  cursor: pointer;
  transition: transform 0.2s ease, filter 0.2s ease, box-shadow 0.2s ease;
}

.recharge-pay-btn:hover {
  transform: translateY(-1px);
  filter: brightness(1.05);
  box-shadow: 0 10px 22px rgb(92 168 216 / 26%);
}

.recharge-pay-note {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #8392a5;
}

.qr-code-container {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.account-modal-content .qr-img-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
  margin: 0.8rem 0;
  width: min(190px, 100%);
  height: auto;
  aspect-ratio: 1;
  background: #fff;
  border-radius: 14px;
  box-sizing: border-box;
  box-shadow: 0 12px 28px rgb(0 0 0 / 28%);
}

.qr-img-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.scan-tip {
  margin-bottom: 0.5rem;
  color: #0af;
  font-weight: bold;
}

.expire-tip {
  margin-bottom: 1rem;
  font-size: 0.8rem;
  color: #8392a5;
}

.text-btn {
  font-size: 0.9rem;
  color: #8392a5;
  background: none;
  border: none;
  text-decoration: underline;
  cursor: pointer;
}

.text-btn:hover {
  color: #fff;
}

@media (max-width: 576px) {
  .plans-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .plan-item {
    padding: 14px 8px 12px;
  }

  .plan-price .num {
    font-size: 1.38rem;
  }

  .recharge-modal-content {
    padding: 1.5rem 1rem;
  }
}
</style>

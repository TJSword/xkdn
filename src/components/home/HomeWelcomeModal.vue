<template>
  <Transition name="modal-fade">
    <div v-if="visible" class="modal-backdrop account-modal-backdrop" @click="emit('close')">
      <div
        class="modal-content account-modal-content welcome-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        @click.stop
      >
        <div class="modal-header account-modal-header">
          <h3 id="welcome-modal-title">新手指引 · 3 步快速上手</h3>
          <button type="button" class="modal-close-button" aria-label="关闭" @click="emit('close')">×</button>
        </div>

        <div class="modal-body welcome-modal-body">
          <div v-if="showTrialBadge" class="welcome-trial-pill">
            <span class="welcome-trial-dot" aria-hidden="true" />
            <span>新用户专享 · 已自动开启 <strong>7 天全功能 VIP 体验</strong></span>
          </div>

          <p class="welcome-intro-text">
            欢迎来到何以有数。建议按由浅入深的顺序熟悉本站，不急着一步到位：
          </p>

          <div class="welcome-step-list">
            <button type="button" class="welcome-step-item" @click="go('/strategies')">
              <span class="welcome-step-badge">01</span>
              <span class="welcome-step-content">
                <strong>先看懂策略</strong>
                <small>去「策略中心」了解六大策略思路、历史走势与当前持仓，也可对照「老何实盘」感受真实波动</small>
              </span>
              <span class="welcome-step-arrow" aria-hidden="true">前往 →</span>
            </button>

            <button type="button" class="welcome-step-item" @click="go('/portfolio-analysis')">
              <span class="welcome-step-badge">02</span>
              <span class="welcome-step-content">
                <strong>再搭配组合</strong>
                <small>选出契合自身风险偏好的策略后，用「组合实验室」测算回撤、相关性与权重比例</small>
              </span>
              <span class="welcome-step-arrow" aria-hidden="true">前往 →</span>
            </button>

            <button type="button" class="welcome-step-item" @click="emit('open-notification')">
              <span class="welcome-step-badge">03</span>
              <span class="welcome-step-content">
                <strong>省心跟节奏</strong>
                <small>确认方案后开启微信 / Bark 调仓通知，无需盯盘；首页点击策略卡片即可核对今日调仓</small>
              </span>
              <span class="welcome-step-arrow" aria-hidden="true">设置 →</span>
            </button>
          </div>

          <div class="welcome-modal-footer">
            <button type="button" class="welcome-primary-btn" @click="emit('close')">开始浏览首页</button>
            <button type="button" class="welcome-about-link" @click="go('/about')">关于本站与交流群 →</button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'

const props = withDefaults(
  defineProps<{
    visible: boolean
    showTrialBadge?: boolean
  }>(),
  {
    showTrialBadge: false
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'open-notification'): void
}>()

const router = useRouter()

const go = (path: string) => {
  emit('close')
  void router.push(path)
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.visible) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
.welcome-modal-content {
  --account-modal-width: 520px;
  background: linear-gradient(180deg, rgb(16 26 40 / 97%), rgb(9 16 27 / 98%));
  border: 1px solid rgb(148 180 210 / 20%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 8%),
    0 24px 60px rgb(0 0 0 / 56%);
}

.welcome-modal-body {
  text-align: left;
  color: #cbd5e1;
}

.welcome-trial-pill {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.85rem;
  margin-bottom: 0.85rem;
  font-size: 0.8rem;
  line-height: 1.45;
  color: #e2e8f0;
  background: rgb(245 196 81 / 9%);
  border: 1px solid rgb(245 196 81 / 28%);
  border-radius: 9px;
}

.welcome-trial-dot {
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f5c451;
  box-shadow: 0 0 8px rgb(245 196 81 / 60%);
}

.welcome-trial-pill strong {
  font-weight: 600;
  color: #f6d586;
}

.welcome-intro-text {
  margin: 0 0 0.85rem;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #9fb2c7;
}

.welcome-step-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-bottom: 1.15rem;
}

.welcome-step-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.85rem;
  width: 100%;
  padding: 0.85rem 0.95rem;
  font: inherit;
  text-align: left;
  color: #e2e8f0;
  cursor: pointer;
  background: rgb(11 19 32 / 72%);
  border: 1px solid rgb(148 180 210 / 15%);
  border-radius: 11px;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease;
}

.welcome-step-item:hover {
  background: rgb(15 26 43 / 88%);
  border-color: rgb(56 189 248 / 44%);
  transform: translateY(-1px);
}

.welcome-step-badge {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  font-family: var(--xk-font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  color: #7dd3fc;
  background: rgb(56 189 248 / 11%);
  border: 1px solid rgb(56 189 248 / 26%);
  border-radius: 9px;
}

.welcome-step-content {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  min-width: 0;
}

.welcome-step-content strong {
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.35;
  color: #f1f5f9;
}

.welcome-step-content small {
  font-size: 0.77rem;
  line-height: 1.5;
  color: #94a3b8;
}

.welcome-step-arrow {
  font-size: 0.76rem;
  color: #7f93a8;
  white-space: nowrap;
  transition: color 0.18s ease, transform 0.18s ease;
}

.welcome-step-item:hover .welcome-step-arrow {
  color: #7dd3fc;
  transform: translateX(2px);
}

.welcome-modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.25rem;
}

.welcome-primary-btn {
  padding: 0 1.25rem;
  min-height: 38px;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  color: #e8f7ff;
  cursor: pointer;
  background: linear-gradient(135deg, rgb(56 189 248 / 18%), rgb(45 212 191 / 12%));
  border: 1px solid rgb(56 189 248 / 55%);
  border-radius: 8px;
  box-shadow: 0 0 16px rgb(56 189 248 / 12%);
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.welcome-primary-btn:hover {
  background: linear-gradient(135deg, rgb(56 189 248 / 26%), rgb(45 212 191 / 18%));
  border-color: #38bdf8;
  box-shadow: 0 0 22px rgb(56 189 248 / 22%);
  transform: translateY(-1px);
}

.welcome-about-link {
  padding: 0.3rem 0;
  font: inherit;
  font-size: 0.8rem;
  color: #8ea3ba;
  cursor: pointer;
  background: none;
  border: 0;
  transition: color 0.18s ease;
}

.welcome-about-link:hover {
  color: #cbd5e1;
}

@media (max-width: 520px) {
  .welcome-step-item {
    gap: 0.7rem;
    padding: 0.78rem 0.8rem;
  }

  .welcome-step-arrow {
    display: none;
  }

  .welcome-modal-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .welcome-primary-btn {
    width: 100%;
  }

  .welcome-about-link {
    text-align: center;
  }
}
</style>

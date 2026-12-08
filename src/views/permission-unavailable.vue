<template>
  <main class="permission-unavailable">
    <section class="permission-card" aria-labelledby="permission-title">
      <p class="eyebrow">权限同步</p>
      <h1 id="permission-title">权限暂时无法确认</h1>
      <p>当前网络或服务连接异常，暂时不能确认你是否可以访问目标页面。</p>
      <p v-if="errorMessage" class="error-message" role="alert">{{ errorMessage }}</p>
      <button type="button" :disabled="isRetrying" @click="retry">
        {{ isRetrying ? '正在重试…' : '重试' }}
      </button>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { retryAuthSession } from '@/services/authSession'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const isRetrying = ref(false)
const errorMessage = ref('')

async function retry() {
  isRetrying.value = true
  errorMessage.value = ''

  try {
    const loginState = await retryAuthSession()
    if (loginState) await userStore.refreshUserInfo()
    const redirect = String(route.query.redirect || '/home')
    await router.replace(
      redirect.startsWith('/') && redirect !== '/permission-unavailable' ? redirect : '/home'
    )
  } catch (error: any) {
    errorMessage.value = error?.message || '仍无法同步权限，请检查网络后重试。'
  } finally {
    isRetrying.value = false
  }
}
</script>

<style scoped>
.permission-unavailable {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(ellipse 65% 46% at 24% 12%, rgb(14 165 233 / 18%), transparent 60%),
    radial-gradient(ellipse 56% 42% at 80% 84%, rgb(99 102 241 / 14%), transparent 62%),
    #060a10;
  color: #f8fafc;
  box-sizing: border-box;
}

.permission-card {
  position: relative;
  overflow: hidden;
  width: min(100%, 440px);
  padding: 32px;
  border: 1px solid rgb(148 180 210 / 20%);
  border-radius: 16px;
  background: linear-gradient(180deg, rgb(17 27 40 / 88%), rgb(10 17 27 / 94%));
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 9%), 0 20px 54px rgb(0 0 0 / 50%);
  backdrop-filter: blur(14px);
  box-sizing: border-box;
}

.permission-card::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, #38bdf8 40%, #2dd4bf 60%, transparent);
  content: '';
}

.eyebrow {
  margin: 0 0 8px;
  color: #7dd3fc;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

h1 {
  margin: 0 0 14px;
  font-size: 22px;
  color: #f1f6fb;
}

p {
  color: #a6b9ce;
  line-height: 1.7;
}

.error-message {
  color: #fda4af;
}

button {
  min-width: 104px;
  min-height: 40px;
  padding: 0 18px;
  border: 1px solid rgb(56 189 248 / 68%);
  border-radius: 8px;
  background: linear-gradient(90deg, rgb(56 189 248 / 12%), transparent);
  box-shadow: 0 0 16px rgb(56 189 248 / 12%);
  color: #e0f2fe;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

button:hover:not(:disabled) {
  border-color: #38bdf8;
  background: linear-gradient(90deg, rgb(56 189 248 / 20%), transparent);
  box-shadow: 0 0 22px rgb(56 189 248 / 22%);
}

button:disabled {
  cursor: wait;
  opacity: 0.65;
}
</style>

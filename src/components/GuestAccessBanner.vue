<template>
  <div v-if="showBanner" class="guest-topbar-shell">
    <header class="guest-topbar" aria-label="游客预览导航与免费体验引导">
      <div class="guest-topbar-inner">
        <div class="guest-topbar-left">
          <div class="guest-brand">
            <span class="guest-status-dot" aria-hidden="true" />
            <span class="guest-brand-name">何以有数</span>
            <span class="guest-brand-sep" aria-hidden="true">·</span>
            <span class="guest-mode-label">游客预览</span>
          </div>

          <span class="guest-divider" aria-hidden="true" />

          <nav class="guest-tool-links" aria-label="公开工具导航">
            <router-link
              v-for="item in publicLinks"
              :key="item.to"
              :to="item.to"
              :class="['guest-tool-link', { active: normalizedPath === item.to }]"
            >
              {{ item.label }}
            </router-link>
          </nav>
        </div>

        <div class="guest-topbar-right">
          <span class="guest-promo-text">新用户赠 <strong>7 天全功能 VIP</strong></span>
          <button type="button" class="guest-cta-btn" @click="goToLogin">
            <span class="cta-desktop">登录 / 注册</span>
            <span class="cta-compact">登录 · 赠 7 天 VIP</span>
          </button>
        </div>
      </div>
    </header>

    <div class="guest-topbar-spacer" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const publicLinks = [
  { to: '/strategy-watch', label: '策略全景' },
  { to: '/bond-market', label: '转债全景' },
  { to: '/etf-premium', label: 'QDII监控' },
  { to: '/lof', label: 'LOF溢价' },
  { to: '/live-account', label: '老何实盘' },
  { to: '/tools', label: '投资小工具' },
  { to: '/about', label: '关于本站' }
]

const publicPaths = new Set(publicLinks.map((item) => item.to))

const normalizedPath = computed(() => route.path.replace(/\/+$/, '') || '/')
const showBanner = computed(() => !userStore.isLoggedIn && publicPaths.has(normalizedPath.value))

const goToLogin = () => {
  router.push({
    path: '/login',
    query: { redirect: route.fullPath }
  })
}
</script>

<style scoped>
.guest-topbar-shell {
  --guest-topbar-height: 42px;
}

.guest-topbar {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 90;
  background: rgb(8 14 24 / 86%);
  border-bottom: 1px solid rgb(148 180 210 / 14%);
  box-shadow: 0 4px 20px rgb(2 6 23 / 28%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.guest-topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  box-sizing: border-box;
  max-width: var(--xk-page-max-width, 1200px);
  height: var(--guest-topbar-height);
  margin: 0 auto;
  padding: 0 var(--xk-page-pad-x, 1.5rem);
}

.guest-topbar-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  height: 100%;
}

.guest-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  flex-shrink: 0;
  white-space: nowrap;
}

.guest-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 8px rgb(56 189 248 / 60%);
}

.guest-brand-name {
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #e8f0f7;
}

.guest-brand-sep,
.guest-mode-label {
  font-size: 0.74rem;
  color: #7f93a8;
}

.guest-divider {
  flex-shrink: 0;
  width: 1px;
  height: 14px;
  background: rgb(148 180 210 / 18%);
}

.guest-tool-links {
  display: flex;
  align-items: stretch;
  gap: 0.15rem;
  min-width: 0;
  height: 100%;
}

.guest-tool-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 0 0.6rem;
  font-size: 0.8rem;
  color: #8ea3ba;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.18s ease;
}

.guest-tool-link:hover,
.guest-tool-link:focus-visible {
  color: #e8f0f7;
  text-decoration: none;
}

.guest-tool-link.active {
  font-weight: 600;
  color: #f1f5f9;
}

.guest-tool-link.active::after {
  position: absolute;
  right: 0.5rem;
  bottom: 0;
  left: 0.5rem;
  height: 2px;
  content: '';
  border-radius: 2px 2px 0 0;
  background: linear-gradient(90deg, #38bdf8, #7dd3fc);
}

.guest-topbar-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.guest-promo-text {
  font-size: 0.76rem;
  color: #8ea3ba;
  white-space: nowrap;
}

.guest-promo-text strong {
  font-weight: 600;
  color: #e8c26b;
}

.guest-cta-btn {
  flex-shrink: 0;
  padding: 0.26rem 0.78rem;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 600;
  line-height: 1.4;
  color: #f6d586;
  white-space: nowrap;
  cursor: pointer;
  background: linear-gradient(135deg, rgb(245 196 81 / 15%), rgb(217 146 98 / 13%));
  border: 1px solid rgb(245 196 81 / 40%);
  border-radius: 999px;
  transition:
    color 0.18s ease,
    background 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.guest-cta-btn:hover {
  color: #0b1220;
  background: linear-gradient(135deg, #f5c451, #e0a653);
  border-color: transparent;
  box-shadow: 0 0 14px rgb(245 196 81 / 24%);
}

.cta-desktop {
  display: inline;
}

.cta-compact {
  display: none;
}

.guest-topbar-spacer {
  flex-shrink: 0;
  height: var(--guest-topbar-height);
}

@media (max-width: 1040px) {
  .guest-promo-text {
    display: none;
  }

  .cta-desktop {
    display: none;
  }

  .cta-compact {
    display: inline;
  }
}

@media (max-width: 768px) {
  .guest-topbar-shell {
    --guest-topbar-height: 76px;
  }

  .guest-topbar-inner {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-rows: 40px 36px;
    gap: 0;
    height: auto;
    padding: 0 var(--xk-page-pad-x, 0.9rem);
  }

  .guest-topbar-left {
    display: contents;
  }

  .guest-brand {
    grid-column: 1;
    grid-row: 1;
    align-self: center;
    justify-self: start;
  }

  .guest-topbar-right {
    grid-column: 2;
    grid-row: 1;
    align-self: center;
    justify-self: end;
  }

  .guest-divider {
    display: none;
  }

  .guest-tool-links {
    grid-column: 1 / -1;
    grid-row: 2;
    gap: 0.25rem;
    height: 36px;
    overflow-x: auto;
    border-top: 1px solid rgb(148 180 210 / 9%);
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }

  .guest-tool-links::-webkit-scrollbar {
    display: none;
  }

  .guest-tool-link {
    padding: 0 0.45rem;
    font-size: 0.78rem;
  }
}
</style>

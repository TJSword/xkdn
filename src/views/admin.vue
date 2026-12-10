<template>
  <div class="page-wrapper">
    <div class="main-container">
      <div class="page-header">
        <router-link to="/home" class="back-button">← 返回首页</router-link>
        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="admin-center" :size="52" />
          管理中心
        </h1>
        <p class="subtitle">管理会员、数据源授权与策略数据刷新。</p>
      </div>

      <nav class="admin-tabs" aria-label="管理中心功能">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="['admin-tab', { active: activeTab === tab.key }]"
          type="button"
          @click="selectTab(tab.key)"
        >
          <strong>{{ tab.label }}</strong>
          <span>{{ tab.description }}</span>
        </button>
      </nav>

      <KeepAlive>
        <component :is="activeTabComponent" />
      </KeepAlive>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AdminDataSourceTab from '@/components/admin/AdminDataSourceTab.vue'
import AdminDataViewTab from '@/components/admin/AdminDataViewTab.vue'
import AdminLiveDescriptionsTab from '@/components/admin/AdminLiveDescriptionsTab.vue'
import AdminRefreshTab from '@/components/admin/AdminRefreshTab.vue'
import AdminUsersTab from '@/components/admin/AdminUsersTab.vue'

type TabKey = 'users' | 'data-source' | 'data-view' | 'refresh' | 'live-descriptions'

const tabs: Array<{ key: TabKey; label: string; description: string }> = [
  { key: 'users', label: '人员管理', description: '会员、通知、备注' },
  { key: 'data-source', label: '数据源配置', description: '统一维护访问凭据' },
  { key: 'data-view', label: '数据查看', description: '微盘策略信号总览' },
  { key: 'refresh', label: '数据更新', description: '健康看板与补跑' },
  { key: 'live-descriptions', label: '实盘说明', description: '编辑策略公开介绍' }
]

const tabComponents: Record<TabKey, Component> = {
  users: AdminUsersTab,
  'data-source': AdminDataSourceTab,
  'data-view': AdminDataViewTab,
  refresh: AdminRefreshTab,
  'live-descriptions': AdminLiveDescriptionsTab
}

const route = useRoute()
const router = useRouter()

function parseTabQuery(raw: unknown): TabKey {
  const candidate = Array.isArray(raw) ? raw[0] : raw
  if (typeof candidate === 'string' && candidate in tabComponents) {
    return candidate as TabKey
  }
  return 'users'
}

const activeTab = ref<TabKey>(parseTabQuery(route.query.tab))
const activeTabComponent = computed(() => tabComponents[activeTab.value])

function selectTab(tab: TabKey) {
  activeTab.value = tab
  if (route.query.tab !== tab) {
    void router.replace({ query: { ...route.query, tab } })
  }
}

watch(
  () => route.query.tab,
  nextTab => {
    const parsed = parseTabQuery(nextTab)
    if (activeTab.value !== parsed) {
      activeTab.value = parsed
    }
  }
)
</script>

<style scoped>
.page-wrapper {
  overflow-x: clip;
  padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
  width: 100%;
  max-width: 100%;
  min-height: 100vh;
  color: #f4f7fb;
  background: #121212;
  box-sizing: border-box;
}

.main-container {
  overflow: clip;
  margin: 0 auto;
  width: 100%;
  max-width: var(--xk-page-max-width, 1200px);
  box-sizing: border-box;
}

.page-header {
  margin-bottom: 2.2rem;
  text-align: center;
  animation: fade-in-up 0.45s ease-out forwards;
}

.back-button {
  display: inline-block;
  margin-bottom: 1rem;
  font-size: 0.9rem;
  text-decoration: none;
  color: #b0c4de;
  transition: color 0.2s ease;
}

.back-button:hover {
  color: #0af;
}

.main-title {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0 0 0.6rem;
  font-size: 2.5rem;
  color: #fff;
  font-weight: 700;
  gap: 1rem;
}

.title-icon {
  display: inline-grid;
  margin: 0;
  width: 52px;
  height: 52px;
  font-size: initial;
  color: #0af;
  background: transparent;
  border: 0;
  border-radius: 0;
  filter: drop-shadow(0 0 12px rgb(0 170 255 / 42%));
  box-shadow: none;
  place-items: center;
}

.subtitle {
  margin: 0;
  font-size: 1rem;
  color: #b0c4de;
}

.admin-tabs {
  display: grid;
  margin-bottom: 1.5rem;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
  animation: fade-in-up 0.45s ease-out 0.06s both;
}

.admin-tab {
  display: grid;
  padding: 0.85rem 1rem;
  min-height: 70px;
  text-align: left;
  color: #b0c4de;
  background: rgb(0 0 0 / 22%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 8px;
  transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
  gap: 0.2rem;
  cursor: pointer;
}

.admin-tab strong {
  font-size: 0.98rem;
  color: #f4f7fb;
}

.admin-tab span {
  overflow: hidden;
  font-size: 0.78rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #8392a5;
}

.admin-tab:hover,
.admin-tab.active {
  color: #0af;
  background: rgb(0 170 255 / 10%);
  border-color: rgb(0 170 255 / 55%);
}

.admin-tab.active strong {
  color: #fff;
}

.admin-tab.active span {
  color: #9bdcff;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(16px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 640px) {
  .admin-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .main-title {
    font-size: 2rem;
  }

  .title-icon {
    width: 40px;
    height: 40px;
  }
}

@media (max-width: 420px) {
  .admin-tabs {
    grid-template-columns: 1fr;
  }
}
</style>

<template>
  <div class="strategy-center">
    <header class="center-header">
      <router-link class="home-link" to="/home">← 返回主页</router-link>
      <div class="center-heading"><h1><FeaturePageIcon type="strategy-observation" />策略中心</h1><p>理解规则，观察表现，找到适合自己的策略。</p></div>
      <nav
        ref="navRef"
        :class="['xk-tabs', 'strategy-navigation', { 'has-sliding-pill': indicatorState.ready }]"
        aria-label="策略切换"
      >
        <span
          v-if="indicatorState.ready"
          :class="['xk-tabs-indicator', { 'is-animated': indicatorState.animate }]"
          aria-hidden="true"
          :style="indicatorStyle"
        />
        <router-link v-for="item in comparisonStrategies" :key="item.id" class="xk-tab" :to="`/strategies/${item.slug}`" :style="{ '--xk-tab-accent': item.color }">{{ item.name }}</router-link>
        <router-link class="xk-tab xk-tab-push-end compare-link" to="/strategies/compare">策略对比</router-link>
      </nav>
    </header>
    <router-view v-slot="{ Component, route: childRoute }">
      <div v-if="Component" :key="childRoute.path" class="xk-route-stage">
        <component :is="Component" />
      </div>
    </router-view>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useSlidingTabIndicator } from '@/composables/useSlidingTabIndicator'
import { comparisonStrategies } from '@/utils/strategyCatalog'

const route = useRoute()
const navRef = ref<HTMLElement | null>(null)

const { indicatorState, indicatorStyle } = useSlidingTabIndicator(
  navRef,
  () => route.fullPath,
  { defaultAccent: '#38bdf8' }
)
</script>

<style scoped>
.strategy-center {
  min-height: 100vh;
  padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
  box-sizing: border-box;
  color: #e8f0f7;
  background:
    radial-gradient(ellipse 68% 44% at 20% 0%, rgb(14 165 233 / 16%), transparent 62%),
    radial-gradient(ellipse 56% 40% at 84% 8%, rgb(99 102 241 / 12%), transparent 64%),
    #060a10;
  background-attachment: fixed;
  font-family: var(--xk-font-sans);
}
.center-header { width: 100%; max-width: var(--xk-page-max-width, 1200px); margin: 0 auto; box-sizing: border-box; }

h1 {
  text-shadow: 0 0 22px rgb(56 189 248 / 14%);
}

.strategy-navigation .compare-link {
  --xk-tab-accent: #38bdf8;
}
.strategy-center :deep(.page-wrapper) { background: transparent !important; padding: 1.5rem 0 0; min-height: 0; }
.strategy-center :deep(.main-container) { width: 100%; max-width: var(--xk-page-max-width, 1200px); }
.strategy-center :deep(.comparison-page) { width: 100%; max-width: var(--xk-page-max-width, 1200px); padding: 1.5rem 0 0; }
.strategy-center :deep(.page-header .back-button) { display: none; }
</style>

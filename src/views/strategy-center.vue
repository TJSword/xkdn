<template>
  <div class="strategy-center">
    <header class="center-header">
      <router-link class="home-link" to="/home">← 返回首页</router-link>
      <div class="center-heading"><h1><FeaturePageIcon type="strategy-observation" />策略中心</h1><p>理解规则，观察表现，找到适合自己的策略。</p></div>
      <nav class="strategy-navigation" aria-label="策略切换">
        <router-link v-for="item in comparisonStrategies" :key="item.id" :to="`/strategies/${item.slug}`" :style="{ '--strategy-color': item.color }">{{ item.name }}</router-link>
        <router-link class="compare-link" to="/strategies/compare">策略对比</router-link>
      </nav>
    </header>
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { comparisonStrategies } from '@/utils/strategyCatalog'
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
.center-header { width: 100%; max-width: var(--xk-page-max-width, 1200px); margin: 0 auto; text-align: center; box-sizing: border-box; }
.home-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-bottom: 1.1rem;
  padding: 0.34rem 0.85rem;
  color: #a9bdd3;
  text-decoration: none;
  font-size: 0.85rem;
  border-radius: 999px;
  border: 1px solid rgb(148 180 210 / 20%);
  background: rgb(15 24 38 / 74%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 7%);
  backdrop-filter: blur(10px);
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.home-link:hover {
  color: #e0f2fe;
  border-color: rgb(56 189 248 / 48%);
  background: rgb(56 189 248 / 12%);
  box-shadow: 0 0 14px rgb(56 189 248 / 18%);
  text-decoration: none;
}
.center-heading { margin-bottom: 1.65rem; }
h1 {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.7rem;
  font-size: 2.35rem;
  margin: 0 0 0.5rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #f1f6fb;
  text-shadow: 0 0 22px rgb(56 189 248 / 14%);
}
.center-heading p { margin: 0; color: #95a9bf; font-size: 1rem; line-height: 1.65; }
.strategy-navigation {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding: 6px;
  border-radius: 16px;
  border: 1px solid rgb(148 180 210 / 18%);
  background: linear-gradient(180deg, rgb(17 27 40 / 84%), rgb(10 17 26 / 90%));
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 8%), 0 12px 28px rgb(0 0 0 / 32%);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  scrollbar-width: none;
}
.strategy-navigation::-webkit-scrollbar { display: none; }
.strategy-navigation a {
  flex-shrink: 0;
  padding: 9px 15px;
  color: #9cb0c6;
  text-decoration: none;
  border: 1px solid transparent;
  border-radius: 11px;
  font-size: 13.5px;
  font-weight: 500;
  transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
.strategy-navigation a:hover {
  background: rgb(56 189 248 / 10%);
  color: #eef6ff;
  text-decoration: none;
}
.strategy-navigation .router-link-active {
  background: linear-gradient(135deg, color-mix(in srgb, var(--strategy-color, #38bdf8) 18%, rgb(15 24 38 / 90%)), rgb(14 23 36 / 92%));
  border-color: color-mix(in srgb, var(--strategy-color, #38bdf8) 58%, transparent);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 12%), 0 0 14px color-mix(in srgb, var(--strategy-color, #38bdf8) 20%, transparent);
  color: #fff;
  font-weight: 600;
}
.strategy-navigation .compare-link {
  margin-left: auto;
  color: #7dd3fc;
  --strategy-color: #38bdf8;
}
.strategy-center :deep(.page-wrapper) { background: transparent !important; padding: 1.5rem 0 0; min-height: 0; }
.strategy-center :deep(.main-container) { width: 100%; max-width: var(--xk-page-max-width, 1200px); }
.strategy-center :deep(.comparison-page) { width: 100%; max-width: var(--xk-page-max-width, 1200px); padding: 1.5rem 0 0; }
.strategy-center :deep(.page-header .back-button) { display: none; }
@media (max-width: 640px) {
  h1 { font-size: 1.85rem; }
  .center-heading p { font-size: 0.9rem; }
  .strategy-navigation { padding: 5px; border-radius: 14px; }
  .strategy-navigation a { padding: 8px 12px; font-size: 13px; }
}
</style>

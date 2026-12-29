<template>
  <div class="page-wrapper">
    <div class="main-container">

      <!-- 1. 页面标题 -->
      <div class="page-header">
        <router-link v-if="userStore.isLoggedIn" to="/home" class="back-button">
          ← 返回主页
        </router-link>
        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="tools" />
          投资小工具
        </h1>
        <p class="subtitle">
          辅助科学决策，优化您的投资组合。
        </p>
      </div>

      <!-- 2. 工具切换导航 -->
      <SegmentedTabs
        :model-value="activeTool"
        class="tool-tabs-bar"
        :items="toolTabs"
        align="stretch"
        accent="#c084fc"
        aria-label="选择投资小工具"
        @change="selectTool"
      />

      <!-- 3. 工具卡片容器 -->
      <div class="tools-grid">

        <!-- 再平衡计算器 -->
        <div v-show="activeTool === 'rebalance'" class="content-card rebalance-calculator">
          <div class="tool-card-top">
            <div>
              <h2 class="card-title">投资组合再平衡计算器</h2>
              <p class="card-description">当资产比例偏离目标时，计算出最优买卖操作或仅买入追加方案（列表将自动保存至本地）。</p>
            </div>
            <div class="template-pills" role="group" aria-label="快捷组合模板">
              <button type="button" @click="applyRebalancePreset('all-weather')">全天候4资产</button>
              <button type="button" @click="applyRebalancePreset('60-40')">股债 60/40</button>
              <button type="button" @click="equalizeTargets">等权分配</button>
              <button type="button" @click="applyRebalancePreset('reset')">重置示例</button>
            </div>
          </div>

          <!-- 资产列表 -->
          <div class="table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>资产名称</th>
                  <th>当前持仓 (元)</th>
                  <th>计划比例 (%)</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(asset) in portfolio" :key="asset.id">
                  <td data-label="资产名称"><input type="text" v-model="asset.name" placeholder="如: 沪深300ETF"></td>
                  <td data-label="当前持仓 (元)"><input type="number" v-model.number="asset.amount" min="0"></td>
                  <td data-label="计划比例 (%)"><input type="number" v-model.number="asset.target" min="0" max="100"></td>
                  <td data-label="操作"><button class="delete-btn" @click="removeAsset(asset.id)">×</button></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="rebalance-meta-bar">
            <button class="add-asset-btn" @click="addAsset">➕ 添加资产</button>
            <div class="rebalance-live-summary">
              <span>当前总资产 <strong>{{ currentPortfolioTotal.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} 元</strong></span>
              <span class="meta-divider">·</span>
              <span>
                计划比例合计
                <strong :class="isTargetBalanced ? 'target-ok' : 'target-warn'">{{ targetSum.toFixed(1) }}%</strong>
                <em v-if="isTargetBalanced" class="target-tag ok">已满 100%</em>
                <em v-else class="target-tag warn">{{ targetSum < 100 ? `还差 ${(100 - targetSum).toFixed(1)}%` : `超出 ${(targetSum - 100).toFixed(1)}%` }}</em>
              </span>
            </div>
          </div>

          <!-- 计算区域 -->
          <div class="calculation-zone">
            <div class="input-group">
              <label for="additional-investment">追加投资金额 (元):</label>
              <input type="number" id="additional-investment" v-model.number="additionalInvestment" placeholder="输入正数为加仓,负数为减仓">
            </div>

            <div class="checkbox-group">
              <input type="checkbox" id="buy-only-mode" v-model="buyOnlyMode">
              <label for="buy-only-mode">仅买入模式 (不卖出资产)</label>
            </div>

            <div class="button-group">
              <button class="calculate-btn" @click="calculateRebalance">开始计算</button>
              <button class="calculate-btn secondary" @click="calculateMinimumInvestment">计算最小追加额</button>
            </div>
          </div>
          <div v-if="minimumInvestmentResult" class="min-invest-result">
            <span>💡 {{ minimumInvestmentResult.message }}</span>
            <button v-if="minimumInvestmentResult.amount > 0" class="apply-btn" @click="applyMinimumInvestment">
              应用此金额并计算
            </button>
          </div>

          <!-- 结果展示 -->
          <div v-if="calculationResult" class="result-container">
            <h3 class="result-title">
              平衡方案建议
              <span class="mode-indicator">({{ calculationResult.mode }})</span>
            </h3>
            <p class="result-summary">
              调整前总资产: <strong>{{ calculationResult.currentTotal.toFixed(2) }} 元</strong>
              | 调整后总资产: <strong>{{ calculationResult.newTotal.toFixed(2) }} 元</strong>
            </p>

            <div class="table-container result-table-container">
              <table class="result-table">
                <thead>
                  <tr>
                    <th>资产名称</th>
                    <th>当前比例</th>
                    <th>相对偏离(调前)</th>
                    <th>操作建议</th>
                    <th>调整后比例</th>
                    <th>相对偏离(调后)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in calculationResult.adjustments" :key="item.name">
                    <td data-label="资产名称">{{ item.name }}</td>
                    <td data-label="当前比例">{{ item.currentProportion.toFixed(2) }}%</td>
                    <td data-label="相对偏离(调前)"
                      :class="{ 'positive-deviation': item.currentRelativeDeviation > 1, 'negative-deviation': item.currentRelativeDeviation < -1 }">
                      {{ item.currentRelativeDeviation.toFixed(2) }}%
                    </td>
                    <td data-label="操作建议">
                      <span v-if="item.action !== '持有'" :class="item.action === '买入' ? 'buy-action' : 'sell-action'">
                        {{ item.action }} {{ item.adjustment.toFixed(2) }} 元
                      </span>
                      <span v-else class="hold-action">无需操作</span>
                    </td>
                    <td data-label="调整后比例">{{ item.newProportion.toFixed(2) }}%</td>
                    <td data-label="相对偏离(调后)"
                      :class="{ 'positive-deviation': item.newRelativeDeviation > 1, 'negative-deviation': item.newRelativeDeviation < -1 }">
                      {{ item.newRelativeDeviation.toFixed(2) }}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 复利计算器 -->
        <div v-show="activeTool === 'compound'" class="content-card compound-calculator" :class="{ 'yujie-dream-mode': isYujieDreamMode }">
          <div v-if="isYujieDreamMode" class="yujie-dream-ambient" aria-hidden="true"></div>
          <div class="compound-card-header">
            <h2
              class="card-title compound-easter-title"
              :class="{ 'is-hinting': yujieTitleHintActive, 'is-dreaming': isYujieDreamMode }"
              @click="handleCompoundTitleClick"
            >
              复利与定投计算器
              <span v-if="isYujieDreamMode" class="yujie-title-badge">· 雨姐做梦中 💤</span>
            </h2>
            <button
              v-if="isYujieDreamMode"
              type="button"
              class="yujie-wake-btn"
              @click="exitYujieDreamMode"
            >
              ⏰ 闹钟响了，醒醒
            </button>
          </div>
          <p class="card-description">输入本金、年化收益、定投与通胀预期，实时测算名义终值与实际购买力。</p>

          <transition name="yujie-dream-fade">
            <div v-if="isYujieDreamMode" class="yujie-dream-panel">
              <div class="yujie-dream-top">
                <div class="yujie-dream-meta">
                  <span class="yujie-dream-count">✨ 雨姐第 <strong>{{ yujieDreamCount }}</strong> 次来做梦</span>
                  <span class="yujie-dream-stage">{{ yujieDreamStatus.stage }}</span>
                  <span v-if="yujieDreamStatus.rateNote" class="yujie-dream-rate-note">{{ yujieDreamStatus.rateNote }}</span>
                </div>
                <div class="template-pills yujie-dream-pills" role="group" aria-label="雨姐梦境档位">
                  <button
                    v-for="preset in yujiePresetList"
                    :key="preset.key"
                    type="button"
                    :class="{ active: activeYujiePresetKey === preset.key }"
                    @click="applyYujiePreset(preset.key)"
                  >
                    {{ preset.label }}
                  </button>
                  <button type="button" class="yujie-add-zero-btn" @click="yujieAddZero">
                    ✨ 再加个 0
                  </button>
                </div>
              </div>
              <p class="yujie-dream-comment">💭 {{ yujieDreamStatus.comment }}</p>
            </div>
          </transition>

          <!-- 输入区域 -->
          <div class="calculator-inputs">
            <div class="input-group">
              <label for="principal">初始本金 (元):</label>
              <input type="number" id="principal" v-model.number="compoundInputs.principal" min="0" placeholder="例如: 10000">
            </div>
            <div class="input-group">
              <label for="rate">预期年化收益率 (%):</label>
              <input type="number" id="rate" v-model.number="compoundInputs.rate" min="0" placeholder="例如: 8">
            </div>
            <div class="input-group">
              <label for="years">投资年限 (年):</label>
              <input type="number" id="years" v-model.number="compoundInputs.years" min="1" placeholder="例如: 20">
            </div>
            <div class="input-group">
              <label for="monthly-contribution">每月定投 (元):</label>
              <input type="number" id="monthly-contribution" v-model.number="compoundInputs.monthlyContribution" min="0"
                placeholder="例如: 500">
            </div>
            <div class="input-group">
              <label for="compound-inflation">预估年通胀率 (%):</label>
              <input type="number" id="compound-inflation" v-model.number="compoundInputs.inflationRate" min="0"
                placeholder="0 为名义值，如 2">
            </div>
          </div>

          <div v-if="compoundSummary" class="summary-strip" aria-label="复利测算摘要">
            <article class="summary-tile">
              <span>期末总资产</span>
              <strong class="accent">{{ formatMoney(compoundSummary.finalValue) }} 元</strong>
              <small v-if="compoundSummary.realValue !== null">按 {{ compoundInputs.inflationRate }}% 通胀折现 ≈ {{ formatMoney(compoundSummary.realValue) }} 元</small>
            </article>
            <article class="summary-tile">
              <span>累计投入本金</span>
              <strong>{{ formatMoney(compoundSummary.totalPrincipal) }} 元</strong>
            </article>
            <article class="summary-tile">
              <span>复利总收益</span>
              <strong class="buy-action">+{{ formatMoney(compoundSummary.totalInterest) }} 元</strong>
              <small>占期末资产 {{ compoundSummary.interestShare.toFixed(1) }}%</small>
            </article>
            <article class="summary-tile">
              <span>本金收益倍数</span>
              <strong>{{ compoundSummary.multiple.toFixed(2) }}×</strong>
            </article>
          </div>

          <!-- 计算按钮 -->
          <div class="calculation-zone">
            <button class="calculate-btn" @click="calculateCompoundInterest(true)">重新测算</button>
          </div>

          <!-- 结果展示 (图表) -->
          <div v-if="chartOption" class="chart-container">
            <v-chart class="chart" :option="chartOption" autoresize />
          </div>
        </div>

        <!-- FIRE计算器 -->
        <div v-show="activeTool === 'fire'" class="content-card fire-calculator">
          <h2 class="card-title">资产耗尽模拟 (FIRE计算器)</h2>
          <p class="card-description">综合收益与通胀增长支出，测算现有资产的续航年数及安全提取率。</p>

          <div class="calculator-inputs">
            <div class="input-group">
              <label for="fire-total-assets">当前总资产 (元):</label>
              <input id="fire-total-assets" type="number" v-model.number="fireInputs.totalAssets" min="0">
            </div>
            <div class="input-group">
              <label for="fire-return-rate">预期年化收益率 (%):</label>
              <input id="fire-return-rate" type="number" v-model.number="fireInputs.returnRate" placeholder="如: 4">
            </div>
            <div class="input-group">
              <label for="fire-annual-expense">首年年度支出 (元):</label>
              <input id="fire-annual-expense" type="number" v-model.number="fireInputs.annualExpense" min="0">
            </div>
            <div class="input-group">
              <label for="fire-inflation-rate">预估通货膨胀率 (%):</label>
              <input id="fire-inflation-rate" type="number" v-model.number="fireInputs.inflationRate" placeholder="近10年的平均通胀率为:1.44">
            </div>
          </div>

          <div v-if="fireSummary" class="summary-strip summary-strip-3" aria-label="FIRE 关键指标">
            <article class="summary-tile">
              <span>首年提取率 (SWR)</span>
              <strong :class="fireSummary.withdrawalRate <= 4 ? 'sell-action' : 'buy-action'">{{ fireSummary.withdrawalRate.toFixed(2) }}%</strong>
              <small>常见安全线 ≤ 4.00%</small>
            </article>
            <article class="summary-tile">
              <span>实际年化收益率</span>
              <strong>{{ fireSummary.realReturnRate >= 0 ? '+' : '' }}{{ fireSummary.realReturnRate.toFixed(2) }}%</strong>
              <small>扣除通胀后的真实复利</small>
            </article>
            <article class="summary-tile">
              <span>永续 FIRE 目标本金</span>
              <strong class="accent">{{ fireSummary.perpetualCapital !== null ? formatMoney(fireSummary.perpetualCapital) + ' 元' : '需收益跑赢通胀' }}</strong>
              <small v-if="fireSummary.perpetualCapital !== null">首年支出 ÷ 实际收益率</small>
            </article>
          </div>

          <div class="calculation-zone">
            <button class="calculate-btn" @click="calculateFire(true)">重新模拟</button>
          </div>

          <div v-if="fireResultText" class="min-invest-result" style="margin-top: 1rem;">
            <span>💡 {{ fireResultText }}</span>
          </div>

          <div v-if="fireChartOption" class="chart-container">
            <v-chart class="chart" :option="fireChartOption" autoresize />
          </div>
        </div>

        <!-- 补仓成本 & 回本涨幅计算器 -->
        <div v-show="activeTool === 'recovery'" class="content-card recovery-calculator">
          <h2 class="card-title">补仓成本与回本涨幅计算器</h2>
          <p class="card-description">快速测算补仓摊薄后的新成本价，以及浮亏状态下回本所需的真实涨幅。</p>

          <h3 class="sub-section-title">补仓成本摊薄</h3>
          <div class="calculator-inputs">
            <div class="input-group">
              <label for="rec-avg-cost">原持仓成本价 (元):</label>
              <input id="rec-avg-cost" type="number" v-model.number="recoveryInputs.avgCost" min="0" step="0.01">
            </div>
            <div class="input-group">
              <label for="rec-shares">原持仓股数 / 份数:</label>
              <input id="rec-shares" type="number" v-model.number="recoveryInputs.shares" min="0" step="100">
            </div>
            <div class="input-group">
              <label for="rec-add-price">当前补仓价格 (元):</label>
              <input id="rec-add-price" type="number" v-model.number="recoveryInputs.addPrice" min="0" step="0.01">
            </div>
            <div class="input-group">
              <label for="rec-add-amount">计划补仓金额 (元):</label>
              <input id="rec-add-amount" type="number" v-model.number="recoveryInputs.addAmount" min="0" step="100">
            </div>
          </div>

          <div v-if="dilutionSummary" class="summary-strip" aria-label="补仓成本结果">
            <article class="summary-tile">
              <span>补仓后新成本价</span>
              <strong class="accent">{{ dilutionSummary.newAvgCost.toFixed(4) }} 元</strong>
              <small>较原成本下降 {{ dilutionSummary.costDropPct.toFixed(2) }}%</small>
            </article>
            <article class="summary-tile">
              <span>补仓数量 / 总数量</span>
              <strong>{{ dilutionSummary.addShares.toFixed(0) }} / {{ dilutionSummary.totalShares.toFixed(0) }}</strong>
            </article>
            <article class="summary-tile">
              <span>补仓后总投入</span>
              <strong>{{ formatMoney(dilutionSummary.totalCost) }} 元</strong>
            </article>
            <article class="summary-tile">
              <span>现价回本需涨</span>
              <strong :class="dilutionSummary.needRisePct > 0 ? 'buy-action' : 'sell-action'">
                {{ dilutionSummary.needRisePct >= 0 ? '+' : '' }}{{ dilutionSummary.needRisePct.toFixed(2) }}%
              </strong>
              <small>未补仓原需 {{ dilutionSummary.oldNeedRisePct >= 0 ? '+' : '' }}{{ dilutionSummary.oldNeedRisePct.toFixed(2) }}%</small>
            </article>
          </div>

          <h3 class="sub-section-title" style="margin-top: 2rem;">亏损与回本涨幅对照</h3>
          <div class="loss-checker">
            <div class="input-group">
              <label for="loss-pct-input">输入当前亏损幅度 (%):</label>
              <input id="loss-pct-input" type="number" v-model.number="lossPctInput" min="1" max="99" step="1">
            </div>
            <div class="loss-checker-result">
              <span>亏损 <strong>-{{ clampedLossPct.toFixed(1) }}%</strong> 时，需上涨</span>
              <strong class="buy-action">+{{ lossRecoveryRequired.toFixed(2) }}%</strong>
              <span>才能回到本金</span>
            </div>
          </div>

          <div class="loss-table-grid" aria-label="常见亏损回本速查表">
            <div v-for="row in lossLookupTable" :key="row.loss" class="loss-cell">
              <span>亏 -{{ row.loss }}%</span>
              <strong class="buy-action">需涨 +{{ row.need }}%</strong>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import { use } from 'echarts/core'
  import { CanvasRenderer } from 'echarts/renderers'
  import { BarChart, LineChart } from 'echarts/charts'
  import {
      TitleComponent,
      TooltipComponent,
      GridComponent,
      LegendComponent
  } from 'echarts/components'
  import VChart from 'vue-echarts'
  import SegmentedTabs from '@/components/SegmentedTabs.vue'
  import {
      createEvilBarGradient,
      createEvilStrategyLineVisual,
      EVIL_CHART_BASE_OPTIONS,
      formatEvilTooltipCard,
      hexToRgba
  } from '@/plugins/echarts/evilChartPreset'
  import { useUserStore } from '@/store/user'
  const userStore = useUserStore()
  const showMessage: any = inject('showMessage')

  // 注册 ECharts 组件（同时包含柱状图与折线图）
  use([CanvasRenderer, BarChart, LineChart, TitleComponent, TooltipComponent, GridComponent, LegendComponent])

  type ToolKey = 'rebalance' | 'compound' | 'fire' | 'recovery'
  const toolTabs: Array<{ key: ToolKey; label: string }> = [
      { key: 'rebalance', label: '再平衡计算器' },
      { key: 'compound', label: '复利与定投' },
      { key: 'fire', label: 'FIRE 模拟' },
      { key: 'recovery', label: '补仓与回本' }
  ]
  const activeTool = ref<ToolKey>('rebalance')

  function selectTool(key: string) {
      if (toolTabs.some(tab => tab.key === key)) {
          activeTool.value = key as ToolKey
      }
  }

  // --- 1. 类型定义 ---

  // 再平衡计算器相关类型
  interface Asset {
      id: number
      name: string
      amount: number
      target: number
  }
  // MODIFICATION: Changed `currentDeviation` to `currentRelativeDeviation`
  interface Adjustment {
      name: string
      action: '买入' | '卖出' | '持有'
      adjustment: number
      currentProportion: number
      currentRelativeDeviation: number // Relative deviation: (current % - target %) / target %
      newProportion: number
      newRelativeDeviation: number // Relative deviation: (new % - target %) / target %
  }
  interface Result {
      currentTotal: number
      newTotal: number
      adjustments: Adjustment[]
      mode: '完全平衡' | '仅买入'
  }
  interface MinInvestResult {
      message: string
      amount: number
  }

  // 复利计算器输入类型
  interface CompoundInputs {
      principal: number
      rate: number
      years: number
      monthlyContribution: number
      inflationRate: number
  }

  const REBALANCE_STORAGE_KEY = 'xkdn:tools:rebalance:v1'
  const DEFAULT_PORTFOLIO: Asset[] = [
      { id: 1, name: '自由现金流', amount: 6000, target: 20 },
      { id: 2, name: '纳指100', amount: 3000, target: 20 },
      { id: 3, name: '超长债', amount: 1000, target: 30 },
      { id: 4, name: '黄金', amount: 1000, target: 30 }
  ]

  function loadSavedRebalanceState() {
      try {
          const rawSaved = localStorage.getItem(REBALANCE_STORAGE_KEY)
          if (!rawSaved) return null
          const parsed = JSON.parse(rawSaved)
          if (!Array.isArray(parsed?.portfolio) || !parsed.portfolio.length) return null
          const cleaned = parsed.portfolio
              .map((item: any, idx: number) => ({
                  id: Number(item?.id) || idx + 1,
                  name: typeof item?.name === 'string' ? item.name : '',
                  amount: Number.isFinite(Number(item?.amount)) ? Math.max(0, Number(item.amount)) : 0,
                  target: Number.isFinite(Number(item?.target)) ? Math.max(0, Number(item.target)) : 0
              }))
          return {
              portfolio: cleaned,
              additionalInvestment: Number.isFinite(Number(parsed?.additionalInvestment)) ? Number(parsed.additionalInvestment) : 1000,
              buyOnlyMode: parsed?.buyOnlyMode === true
          }
      } catch {
          return null
      }
  }

  const savedRebalance = loadSavedRebalanceState()

  // --- 2. 响应式状态 ---

  // 再平衡计算器状态
  const portfolio = ref<Asset[]>(savedRebalance?.portfolio || DEFAULT_PORTFOLIO.map(item => ({ ...item })))
  const additionalInvestment = ref<number>(savedRebalance?.additionalInvestment ?? 1000)
  const calculationResult = ref<Result | null>(null)
  const buyOnlyMode = ref<boolean>(savedRebalance?.buyOnlyMode ?? false)
  const minimumInvestmentResult = ref<MinInvestResult | null>(null)

  const currentPortfolioTotal = computed(() => portfolio.value.reduce((sum, item) => sum + (Number(item.amount) || 0), 0))
  const targetSum = computed(() => portfolio.value.reduce((sum, item) => sum + (Number(item.target) || 0), 0))
  const isTargetBalanced = computed(() => Math.abs(targetSum.value - 100) <= 0.05)

  watch(
      [portfolio, additionalInvestment, buyOnlyMode],
      () => {
          try {
              localStorage.setItem(
                  REBALANCE_STORAGE_KEY,
                  JSON.stringify({
                      portfolio: portfolio.value,
                      additionalInvestment: additionalInvestment.value,
                      buyOnlyMode: buyOnlyMode.value
                  })
              )
          } catch {
              // ignore storage quota failures
          }
      },
      { deep: true }
  )

  // 复利计算器状态
  const compoundInputs = ref<CompoundInputs>({
      principal: 10000,
      rate: 8,
      years: 20,
      monthlyContribution: 500,
      inflationRate: 0
  })
  const compoundSummary = ref<{
      finalValue: number
      totalPrincipal: number
      totalInterest: number
      interestShare: number
      multiple: number
      realValue: number | null
  } | null>(null)
  // ECharts 配置项
  const chartOption = ref<any | null>(null)

  const formatMoney = (value: number) =>
      value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  // --- 雨姐梦境模式彩蛋 ---
  type YujiePresetKey = 'slacking' | 'midnight' | 'yacht'
  const YUJIE_DREAM_COUNT_KEY = 'xkdn:tools:compound:yujie-dream-count:v1'
  const YUJIE_MAX_MONEY = 1e11
  const YUJIE_PRESETS: Record<YujiePresetKey, { label: string; inputs: CompoundInputs }> = {
      slacking: {
          label: '🌧️ 摸鱼微醺',
          inputs: { principal: 50000, rate: 18, years: 20, monthlyContribution: 2000, inflationRate: 0 }
      },
      midnight: {
          label: '🌙 深夜上头',
          inputs: { principal: 100000, rate: 30, years: 25, monthlyContribution: 5000, inflationRate: 0 }
      },
      yacht: {
          label: '🚀 选游艇版',
          inputs: { principal: 200000, rate: 45, years: 30, monthlyContribution: 10000, inflationRate: 0 }
      }
  }
  const yujiePresetList: Array<{ key: YujiePresetKey; label: string }> = [
      { key: 'slacking', label: YUJIE_PRESETS.slacking.label },
      { key: 'midnight', label: YUJIE_PRESETS.midnight.label },
      { key: 'yacht', label: YUJIE_PRESETS.yacht.label }
  ]

  function loadYujieDreamCount(): number {
      try {
          const raw = localStorage.getItem(YUJIE_DREAM_COUNT_KEY)
          const parsed = Number(raw)
          return Number.isInteger(parsed) && parsed > 0 ? parsed : 0
      } catch {
          return 0
      }
  }

  function saveYujieDreamCount(count: number) {
      try {
          localStorage.setItem(YUJIE_DREAM_COUNT_KEY, String(count))
      } catch {
          // ignore storage quota failures
      }
  }

  const isYujieDreamMode = ref(false)
  const yujieTitleHintActive = ref(false)
  const yujieDreamCount = ref<number>(loadYujieDreamCount())
  const yujieBackupInputs = ref<CompoundInputs | null>(null)
  let yujieTapCount = 0
  let yujieTapTimer: number | null = null

  const activeYujiePresetKey = computed<YujiePresetKey | null>(() => {
      const current = compoundInputs.value
      for (const { key } of yujiePresetList) {
          const target = YUJIE_PRESETS[key].inputs
          if (
              current.principal === target.principal &&
              current.rate === target.rate &&
              current.years === target.years &&
              current.monthlyContribution === target.monthlyContribution &&
              current.inflationRate === target.inflationRate
          ) {
              return key
          }
      }
      return null
  })

  const yujieDreamStatus = computed(() => {
      const finalValue = compoundSummary.value?.finalValue ?? 0
      const rate = Number(compoundInputs.value.rate) || 0
      const rateNote = rate >= 30 ? `年化 ${rate}%，建议枕头垫高点睡得更香` : ''
      if (finalValue < 1_000_000) {
          return {
              stage: '浅眠热身',
              comment: '刚闭上眼，雨姐还没完全入睡——试试点上面的做梦档位，或者把收益拉高一点？',
              rateNote
          }
      }
      if (finalValue < 10_000_000) {
          return {
              stage: '嘴角失控',
              comment: '嘴角已经压不住了，开始默默盘算辞职信怎么写，顺便收藏了几篇退休攻略。',
              rateNote
          }
      }
      if (finalValue < 100_000_000) {
          return {
              stage: '深度 REM 睡眠',
              comment: '已进入深度 REM 睡眠，正在对比海景房朝向，并认真纠结先买游艇还是先买岛。',
              rateNote
          }
      }
      return {
          stage: '白日飞升',
          comment: '巴菲特连夜来向雨姐取经，全宇宙都在为你复利——不过闹钟一响，明天好像还要上班。',
          rateNote
      }
  })

  const enterYujieDreamMode = () => {
      yujieBackupInputs.value = { ...compoundInputs.value }
      yujieDreamCount.value += 1
      saveYujieDreamCount(yujieDreamCount.value)
      isYujieDreamMode.value = true
      calculateCompoundInterest(false)
      showMessage?.(`💤 欢迎回到梦乡，这是雨姐第 ${yujieDreamCount.value} 次来做梦`, 'info')
  }

  const handleCompoundTitleClick = () => {
      if (isYujieDreamMode.value) return
      yujieTapCount += 1
      if (yujieTapTimer !== null) {
          window.clearTimeout(yujieTapTimer)
          yujieTapTimer = null
      }
      if (yujieTapCount === 2) {
          yujieTitleHintActive.value = true
      }
      if (yujieTapCount >= 3) {
          yujieTapCount = 0
          yujieTitleHintActive.value = false
          enterYujieDreamMode()
          return
      }
      yujieTapTimer = window.setTimeout(() => {
          yujieTapCount = 0
          yujieTitleHintActive.value = false
          yujieTapTimer = null
      }, 800)
  }

  const applyYujiePreset = (key: YujiePresetKey) => {
      compoundInputs.value = { ...YUJIE_PRESETS[key].inputs }
  }

  const yujieAddZero = () => {
      const { principal, monthlyContribution } = compoundInputs.value
      if (principal <= 0 && monthlyContribution <= 0) {
          compoundInputs.value.principal = 100000
          return
      }
      if (principal >= YUJIE_MAX_MONEY && monthlyContribution >= YUJIE_MAX_MONEY) {
          showMessage?.('雨姐再加 0 地球央行都要印不过来了！', 'info')
          return
      }
      if (principal > 0) {
          compoundInputs.value.principal = Math.min(YUJIE_MAX_MONEY, principal * 10)
      }
      if (monthlyContribution > 0) {
          compoundInputs.value.monthlyContribution = Math.min(YUJIE_MAX_MONEY, monthlyContribution * 10)
      }
  }

  const exitYujieDreamMode = () => {
      isYujieDreamMode.value = false
      if (yujieBackupInputs.value) {
          compoundInputs.value = { ...yujieBackupInputs.value }
          yujieBackupInputs.value = null
      }
      calculateCompoundInterest(false)
      showMessage?.('⏰ 闹钟响了，雨姐醒醒，继续老实搬砖！', 'info')
  }

  // --- 3. 方法 ---

  // --- 再平衡计算器方法 ---
  const addAsset = () => {
      portfolio.value.push({
          id: Date.now(),
          name: '',
          amount: 0,
          target: 0
      })
  }

  const removeAsset = (id: number) => {
      portfolio.value = portfolio.value.filter(asset => asset.id !== id)
  }

  const calculateMinimumInvestment = () => {
      calculationResult.value = null
      const totalTarget = portfolio.value.reduce((sum, asset) => sum + (asset.target || 0), 0)
      if (Math.abs(totalTarget - 100) > 0.01) {
          showMessage(`计划比例总和必须为100%，当前为 ${totalTarget}%。`, 'error')
          minimumInvestmentResult.value = null
          return
      }

      const currentTotal = portfolio.value.reduce((sum, asset) => sum + asset.amount, 0)
      if (currentTotal === 0) {
          minimumInvestmentResult.value = {
              message: '当前总资产为0，无法计算最小追加额。',
              amount: 0
          }
          return
      }

      let maxRequiredTotal = 0
      for (const asset of portfolio.value) {
          if (asset.target > 0) {
              const requiredTotalForAsset = asset.amount / (asset.target / 100)
              if (requiredTotalForAsset > maxRequiredTotal) {
                  maxRequiredTotal = requiredTotalForAsset
              }
          }
      }

      const minInvestment = maxRequiredTotal - currentTotal

      if (minInvestment <= 0.01) {
          minimumInvestmentResult.value = {
              message: '恭喜！您的投资组合已无需追加资金即可平衡。',
              amount: 0
          }
      } else {
          minimumInvestmentResult.value = {
              message: `最少需追加 ${minInvestment.toFixed(2)} 元可完美平衡。`,
              amount: minInvestment
          }
      }
  }

  const applyRebalancePreset = (preset: 'all-weather' | '60-40' | 'reset') => {
      minimumInvestmentResult.value = null
      if (preset === '60-40') {
          portfolio.value = [
              { id: Date.now() + 1, name: '沪深300ETF', amount: 6000, target: 60 },
              { id: Date.now() + 2, name: '国债ETF', amount: 4000, target: 40 }
          ]
          additionalInvestment.value = 1000
      } else {
          portfolio.value = DEFAULT_PORTFOLIO.map((item, idx) => ({ ...item, id: Date.now() + idx }))
          additionalInvestment.value = 1000
      }
      calculateRebalance()
  }

  const equalizeTargets = () => {
      const count = portfolio.value.length
      if (!count) return
      const base = Math.floor((1000 / count)) / 10
      let remaining = 100
      portfolio.value.forEach((asset, index) => {
          if (index === count - 1) {
              asset.target = Number(remaining.toFixed(1))
          } else {
              asset.target = base
              remaining -= base
          }
      })
  }

  const applyMinimumInvestment = () => {
      if (minimumInvestmentResult.value && minimumInvestmentResult.value.amount > 0) {
          additionalInvestment.value = parseFloat(minimumInvestmentResult.value.amount.toFixed(2))
          minimumInvestmentResult.value = null
          calculateRebalance()
      }
  }

  const calculateRebalance = () => {
      minimumInvestmentResult.value = null
      const totalTarget = portfolio.value.reduce((sum, asset) => sum + (asset.target || 0), 0)
      if (Math.abs(totalTarget - 100) > 0.01) {
          showMessage(`计划比例总和必须为100%，当前为 ${totalTarget}%。`, 'error')
          calculationResult.value = null
          return
      }

      const currentTotal = portfolio.value.reduce((sum, asset) => sum + asset.amount, 0)
      const newTotal = currentTotal + (additionalInvestment.value || 0)

      if (newTotal < 0) {
          showMessage('减仓金额不能超过总资产。', 'error')
          calculationResult.value = null
          return
      }

      // MODIFICATION: Changed calculation from absolute to relative deviation
      const portfolioWithDetails = portfolio.value.map(asset => {
          const currentProportion = currentTotal > 0 ? (asset.amount / currentTotal) * 100 : 0
          const currentRelativeDeviation =
              asset.target > 0 ? ((currentProportion - asset.target) / asset.target) * 100 : 0
          return {
              ...asset,
              currentProportion,
              currentRelativeDeviation
          }
      })

      if (buyOnlyMode.value) {
          if (additionalInvestment.value <= 0) {
              showMessage('“仅买入模式”下，追加投资金额必须为正数。', 'error')
              calculationResult.value = null
              return
          }

          const potentialBuys = portfolioWithDetails
              .map(asset => {
                  const targetAmount = newTotal * (asset.target / 100)
                  const gap = targetAmount - asset.amount
                  return { ...asset, gap: gap > 0 ? gap : 0 }
              })
              .filter(asset => asset.gap > 0)

          if (potentialBuys.length === 0) {
              showMessage(
                  '所有资产均已达到或超过目标比例。追加的投资将按目标比例分配给所有资产，以维持平衡。',
                  'info'
              )
              const adjustments: Adjustment[] = portfolioWithDetails.map(asset => {
                  const adjustment = additionalInvestment.value * (asset.target / 100)
                  const newAmount = asset.amount + adjustment
                  const newProportion = newTotal > 0 ? (newAmount / newTotal) * 100 : 0
                  const newRelativeDeviation =
                      asset.target > 0 ? ((newProportion - asset.target) / asset.target) * 100 : 0
                  return {
                      name: asset.name || '未命名资产',
                      action: '买入',
                      adjustment,
                      currentProportion: asset.currentProportion,
                      currentRelativeDeviation: asset.currentRelativeDeviation,
                      newProportion,
                      newRelativeDeviation
                  }
              })
              calculationResult.value = { currentTotal, newTotal, adjustments, mode: '仅买入' }
              return
          }

          const totalGap = potentialBuys.reduce((sum, asset) => sum + asset.gap, 0)

          const adjustments: Adjustment[] = portfolioWithDetails.map(asset => {
              const buyCandidate = potentialBuys.find(b => b.id === asset.id)
              let adjustment = 0
              if (buyCandidate && totalGap > 0) {
                  adjustment = additionalInvestment.value * (buyCandidate.gap / totalGap)
              }
              const newAmount = asset.amount + adjustment
              const newProportion = newTotal > 0 ? (newAmount / newTotal) * 100 : 0
              const newRelativeDeviation =
                  asset.target > 0 ? ((newProportion - asset.target) / asset.target) * 100 : 0
              return {
                  name: asset.name || '未命名资产',
                  action: adjustment > 0.01 ? '买入' : '持有',
                  adjustment,
                  currentProportion: asset.currentProportion,
                  currentRelativeDeviation: asset.currentRelativeDeviation,
                  newProportion,
                  newRelativeDeviation
              }
          })

          calculationResult.value = { currentTotal, newTotal, adjustments, mode: '仅买入' }
      } else {
          const adjustments: Adjustment[] = portfolioWithDetails.map(asset => {
              const targetAmount = newTotal * (asset.target / 100)
              const adjustmentValue = targetAmount - asset.amount
              let action: '买入' | '卖出' | '持有' = '持有'

              if (adjustmentValue > 0.01) {
                  action = '买入'
              } else if (adjustmentValue < -0.01) {
                  action = '卖出'
              }

              const newAmount = asset.amount + adjustmentValue
              const newProportion = newTotal > 0 ? (newAmount / newTotal) * 100 : 0
              const newRelativeDeviation =
                  asset.target > 0 ? ((newProportion - asset.target) / asset.target) * 100 : 0

              return {
                  name: asset.name || '未命名资产',
                  action,
                  adjustment: Math.abs(adjustmentValue),
                  currentProportion: asset.currentProportion,
                  currentRelativeDeviation: asset.currentRelativeDeviation,
                  newProportion: isNaN(newProportion) ? asset.target : newProportion,
                  newRelativeDeviation
              }
          })
          calculationResult.value = { currentTotal, newTotal, adjustments, mode: '完全平衡' }
      }
  }

  const calculateCompoundInterest = (manual = false) => {
      const { principal, rate, years, monthlyContribution, inflationRate } = compoundInputs.value

      if (
          !Number.isFinite(principal) ||
          !Number.isFinite(rate) ||
          !Number.isFinite(years) ||
          !Number.isFinite(monthlyContribution) ||
          principal < 0 ||
          rate < 0 ||
          years <= 0 ||
          years > 100 ||
          monthlyContribution < 0
      ) {
          if (manual) showMessage('请输入有效的正数，投资年限需在 1～100 年之间。', 'error')
          chartOption.value = null
          compoundSummary.value = null
          return
      }

      const monthlyRate = rate / 100 / 12
      const xAxisData: string[] = []
      const principalData: number[] = []
      const interestData: number[] = []
      let finalTotal = 0
      let finalPrincipal = 0
      let finalInterest = 0

      for (let year = 1; year <= years; year++) {
          const totalMonths = year * 12
          const fvOfPrincipal = principal * Math.pow(1 + monthlyRate, totalMonths)
          let fvOfAnnuity = 0
          if (monthlyRate > 0) {
              fvOfAnnuity =
                  monthlyContribution * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate)
          } else {
              fvOfAnnuity = monthlyContribution * totalMonths
          }
          const finalValue = fvOfPrincipal + fvOfAnnuity
          const totalPrincipal = principal + monthlyContribution * totalMonths
          const totalInterest = finalValue - totalPrincipal
          xAxisData.push(`第 ${year} 年`)
          principalData.push(parseFloat(totalPrincipal.toFixed(2)))
          interestData.push(parseFloat(totalInterest.toFixed(2)))
          finalTotal = finalValue
          finalPrincipal = totalPrincipal
          finalInterest = totalInterest
      }

      const safeInflation = Number.isFinite(inflationRate) && inflationRate > 0 ? inflationRate : 0
      compoundSummary.value = {
          finalValue: finalTotal,
          totalPrincipal: finalPrincipal,
          totalInterest: finalInterest,
          interestShare: finalTotal > 0 ? (finalInterest / finalTotal) * 100 : 0,
          multiple: finalPrincipal > 0 ? finalTotal / finalPrincipal : 0,
          realValue: safeInflation > 0 ? finalTotal / Math.pow(1 + safeInflation / 100, years) : null
      }

      const principalLabel = isYujieDreamMode.value ? '现实搬砖钱' : '累计本金'
      const interestLabel = isYujieDreamMode.value ? '梦里复利钱' : '累计收益'
      const totalLabel = isYujieDreamMode.value ? '梦境总资产' : '资产总计'

      chartOption.value = {
          backgroundColor: 'transparent',
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          tooltip: {
              trigger: 'axis',
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(192, 132, 252, 0.08)' } },
              formatter: (params: any) => {
                  const items = Array.isArray(params) ? params : [params]
                  if (!items.length) return ''
                  const year = String(items[0].name || '')
                  const principalVal = Number(items[0]?.value || 0)
                  const interestVal = Number(items[1]?.value || 0)
                  const totalVal = principalVal + interestVal
                  return formatEvilTooltipCard(
                      year,
                      [
                          { label: principalLabel, value: `${principalVal.toLocaleString()} 元`, color: '#38bdf8' },
                          { label: interestLabel, value: `${interestVal.toLocaleString()} 元`, color: '#fbbf24' }
                      ],
                      {
                          label: totalLabel,
                          value: `${totalVal.toLocaleString()} 元`,
                          color: '#e9d5ff',
                          bg: 'rgba(192, 132, 252, 0.18)'
                      }
                  )
              }
          },
          legend: { data: [principalLabel, interestLabel], ...EVIL_CHART_BASE_OPTIONS.legend, top: 0 },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '16%', containLabel: true },
          xAxis: {
              type: 'category',
              data: xAxisData,
              axisTick: { show: false },
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisLabel: { color: '#8fa3b8', fontSize: 11 }
          },
          yAxis: {
              type: 'value',
              name: '金额 (元)',
              nameTextStyle: { color: '#8fa3b8', fontSize: 11 },
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel: { color: '#8fa3b8', fontSize: 11 },
              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
          },
          series: [
              {
                  name: principalLabel,
                  type: 'bar',
                  stack: 'total',
                  emphasis: { focus: 'series' },
                  data: principalData,
                  itemStyle: createEvilBarGradient('#38bdf8', '#0284c7', [0, 0, 0, 0])
              },
              {
                  name: interestLabel,
                  type: 'bar',
                  stack: 'total',
                  emphasis: { focus: 'series' },
                  data: interestData,
                  itemStyle: createEvilBarGradient('#fbbf24', '#d97706', [5, 5, 0, 0])
              }
          ]
      }
  }

  interface FireInputs {
      totalAssets: number
      returnRate: number
      annualExpense: number
      inflationRate: number
  }
  // FIRE计算器状态
  const fireInputs = ref<FireInputs>({
      totalAssets: 1000000, // 默认100万
      returnRate: 4.0, // 默认4%理财收益
      annualExpense: 100000, // 默认一年花10万
      inflationRate: 1.44 // 默认3%通胀
  })
  const fireChartOption = ref<any | null>(null)
  const fireResultText = ref<string>('')
  const fireSummary = ref<{
      withdrawalRate: number
      realReturnRate: number
      perpetualCapital: number | null
  } | null>(null)

  const calculateFire = (manual = false) => {
      const { totalAssets, returnRate, annualExpense, inflationRate } = fireInputs.value

      if (!Number.isFinite(totalAssets) || !Number.isFinite(annualExpense) || totalAssets <= 0 || annualExpense <= 0) {
          if (manual) showMessage('请输入有效的资产和支出金额', 'error')
          fireSummary.value = null
          return
      }

      const realReturnDecimal = (1 + (Number(returnRate) || 0) / 100) / (1 + (Number(inflationRate) || 0) / 100) - 1
      fireSummary.value = {
          withdrawalRate: (annualExpense / totalAssets) * 100,
          realReturnRate: realReturnDecimal * 100,
          perpetualCapital: realReturnDecimal > 0 ? annualExpense / realReturnDecimal : null
      }

      const xAxisData: string[] = []
      const assetsData: number[] = []
      const expenseData: number[] = []

      let currentAssets = totalAssets
      let currentExpense = annualExpense
      let year = 0
      const maxYears = 80 // 限制最大计算80年，防止死循环或图表过长

      // 初始状态 (第0年)
      xAxisData.push(`第 ${year} 年`)
      assetsData.push(parseFloat(currentAssets.toFixed(2)))
      expenseData.push(parseFloat(currentExpense.toFixed(2)))

      // 循环模拟每年的变化
      while (currentAssets > 0 && year < maxYears) {
          year++

          // 1. 资产增值
          const investmentIncome = currentAssets * (returnRate / 100)
          // 2. 资产减去支出 (假设支出是在年末扣除，或者你可以理解为年初扣除，这里采用简化模型：资产先增值再扣款)
          // 如果想要更严谨（例如每月扣款），公式会复杂点，这里按年粗算
          currentAssets = currentAssets + investmentIncome - currentExpense

          // 3. 支出随通胀增加（为下一年做准备）
          currentExpense = currentExpense * (1 + inflationRate / 100)

          // 记录数据
          xAxisData.push(`第 ${year} 年`)
          // 如果资产小于0，记为0
          assetsData.push(parseFloat(Math.max(0, currentAssets).toFixed(2)))
          expenseData.push(parseFloat(currentExpense.toFixed(2)))
      }

      // 生成结论文本
      if (currentAssets > 0 && year === maxYears) {
          fireResultText.value = `恭喜！在模拟的 ${maxYears} 年中，您的资产持续增长或未耗尽，实现了财务永动。`
      } else {
          fireResultText.value = `按照当前模型，您的资产将在第 ${year} 年耗尽。`
      }

      // 配置 ECharts
      fireChartOption.value = {
          backgroundColor: 'transparent',
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          tooltip: {
              trigger: 'axis',
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
              formatter: (params: any) => {
                  const items = Array.isArray(params) ? params : [params]
                  if (!items.length) return ''
                  return formatEvilTooltipCard(
                      String(items[0].axisValueLabel || items[0].name || ''),
                      items.map((p: any) => {
                          const isExpense = p.seriesName === '当年支出'
                          return {
                              label: String(p.seriesName || ''),
                              value: `${Number(p.value || 0).toLocaleString()} 元`,
                              color: isExpense ? '#f472b6' : '#38bdf8'
                          }
                      })
                  )
              }
          },
          legend: {
              data: ['剩余资产', '当年支出'],
              ...EVIL_CHART_BASE_OPTIONS.legend,
              top: 0
          },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '16%', containLabel: true },
          xAxis: {
              type: 'category',
              boundaryGap: false,
              data: xAxisData,
              axisTick: { show: false },
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisLabel: { color: '#8fa3b8', fontSize: 11 }
          },
          yAxis: [
              {
                  type: 'value',
                  name: '剩余资产',
                  position: 'left',
                  nameTextStyle: { color: '#38bdf8', fontSize: 11 },
                  axisLine: { show: false },
                  axisTick: { show: false },
                  splitLine: EVIL_CHART_BASE_OPTIONS.splitLine,
                  axisLabel: { color: '#8fa3b8', fontSize: 11 }
              },
              {
                  type: 'value',
                  name: '当年支出',
                  position: 'right',
                  nameTextStyle: { color: '#f472b6', fontSize: 11 },
                  axisLine: { show: false },
                  axisTick: { show: false },
                  splitLine: { show: false },
                  axisLabel: { color: '#f472b6', fontSize: 11 }
              }
          ],
          series: [
              {
                  name: '剩余资产',
                  type: 'line',
                  smooth: 0.24,
                  data: assetsData,
                  yAxisIndex: 0,
                  ...createEvilStrategyLineVisual('#38bdf8')
              },
              {
                  name: '当年支出',
                  type: 'line',
                  smooth: 0.24,
                  showSymbol: false,
                  symbol: 'circle',
                  symbolSize: 7,
                  lineStyle: {
                      width: 2.2,
                      color: '#f472b6',
                      type: [5, 4],
                      shadowColor: hexToRgba('#f472b6', 0.35),
                      shadowBlur: 10,
                      cap: 'round'
                  },
                  itemStyle: { color: '#f472b6', borderColor: '#0b1320', borderWidth: 1.5 },
                  data: expenseData,
                  yAxisIndex: 1
              }
          ]
      }
  }

  // --- 补仓成本 & 回本涨幅状态 ---
  const recoveryInputs = ref({
      avgCost: 10,
      shares: 1000,
      addPrice: 7,
      addAmount: 7000
  })

  const dilutionSummary = computed(() => {
      const { avgCost, shares, addPrice, addAmount } = recoveryInputs.value
      if (!(avgCost > 0 && shares > 0 && addPrice > 0 && addAmount >= 0)) return null
      const addShares = addAmount / addPrice
      const totalShares = shares + addShares
      const totalCost = avgCost * shares + addAmount
      const newAvgCost = totalShares > 0 ? totalCost / totalShares : 0
      const costDropPct = avgCost > 0 ? ((avgCost - newAvgCost) / avgCost) * 100 : 0
      const needRisePct = addPrice > 0 ? (newAvgCost / addPrice - 1) * 100 : 0
      const oldNeedRisePct = addPrice > 0 ? (avgCost / addPrice - 1) * 100 : 0
      return {
          addShares,
          totalShares,
          totalCost,
          newAvgCost,
          costDropPct,
          needRisePct,
          oldNeedRisePct
      }
  })

  const lossPctInput = ref(30)
  const clampedLossPct = computed(() => {
      const val = Number(lossPctInput.value)
      if (!Number.isFinite(val)) return 30
      return Math.min(99, Math.max(1, val))
  })
  const lossRecoveryRequired = computed(() => (clampedLossPct.value / (100 - clampedLossPct.value)) * 100)
  const lossLookupTable = [10, 20, 30, 40, 50, 60, 70, 80].map(loss => ({
      loss,
      need: ((loss / (100 - loss)) * 100).toFixed(1)
  }))

  watch(compoundInputs, () => calculateCompoundInterest(false), { deep: true })
  watch(fireInputs, () => calculateFire(false), { deep: true })

  onMounted(() => {
      if (isTargetBalanced.value) calculateRebalance()
      calculateCompoundInterest(false)
      calculateFire(false)
  })

  onBeforeUnmount(() => {
      if (yujieTapTimer !== null) {
          window.clearTimeout(yujieTapTimer)
          yujieTapTimer = null
      }
  })
</script>

<style scoped>
  /* --- 新增：页面加载动画定义 --- */
  @keyframes fadeInUp {
      from {
          opacity: 0;
          transform: translateY(20px);
      }

      to {
          opacity: 1;
          transform: translateY(0);
      }
  }


  .page-wrapper {
      padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      box-sizing: border-box;
      background: radial-gradient(circle at 50% 15%, #2a1a4a, transparent 40%),
          radial-gradient(circle at 15% 85%, #4a2a1a, transparent 40%), #121212;
      background-color: #121212;
  }

  .main-container {
      margin: 0 auto;
      width: 100%;
      max-width: var(--xk-page-max-width, 1200px);
      box-sizing: border-box;
  }

  /* 页面头部 */
  .page-header {
      margin-bottom: 3rem;
      text-align: center;
      opacity: 0;
      animation: fadeInUp 0.5s ease-out forwards;
  }

  .back-button {
      display: inline-block;
      margin-bottom: 1rem;
      font-size: 0.9rem;
      text-decoration: none;
      color: #b0c4de;
      transition: color 0.3s ease;
  }

  .back-button:hover {
      color: #c084fc;
  }

  .main-title {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 0.5rem;
      font-size: 2.5rem;
      font-weight: 700;
      gap: 1rem;
  }

  .title-icon {
      font-size: 2.8rem;
      color: #c084fc;
      text-shadow: 0 0 15px #8a2be2;
  }

  .subtitle {
      font-size: 1.1rem;
      color: #b0c4de;
  }

  /* 工具网格和卡片 */
  .tool-tabs-bar {
      margin-bottom: 1.25rem;
  }

  .tool-card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
      flex-wrap: wrap;
  }

  .template-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
  }

  .template-pills button {
      padding: 0.34rem 0.68rem;
      font: inherit;
      font-size: 0.78rem;
      color: #d9c2f2;
      background: rgb(138 43 226 / 10%);
      border: 1px solid rgb(138 43 226 / 35%);
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
  }

  .template-pills button:hover {
      color: #fff;
      background: rgb(138 43 226 / 24%);
      border-color: rgb(192 132 252 / 65%);
  }

  .rebalance-meta-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin: 0.85rem 0;
  }

  .rebalance-meta-bar .add-asset-btn {
      margin: 0;
  }

  .rebalance-live-summary {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.45rem;
      font-size: 0.85rem;
      color: #b0c4de;
      font-variant-numeric: tabular-nums;
  }

  .meta-divider {
      color: #64748b;
  }

  .target-ok {
      color: #4ade80;
  }

  .target-warn {
      color: #fbbf24;
  }

  .target-tag {
      margin-left: 0.35rem;
      padding: 0.12rem 0.45rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-style: normal;
  }

  .target-tag.ok {
      color: #86efac;
      background: rgb(34 197 94 / 14%);
      border: 1px solid rgb(34 197 94 / 32%);
  }

  .target-tag.warn {
      color: #fde68a;
      background: rgb(251 191 36 / 14%);
      border: 1px solid rgb(251 191 36 / 32%);
  }

  .summary-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.85rem;
      margin-bottom: 1.25rem;
  }

  .summary-strip-3 {
      grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .summary-tile {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      padding: 0.9rem 1rem;
      background: rgb(0 0 0 / 24%);
      border: 1px solid rgb(255 255 255 / 9%);
      border-radius: 9px;
      min-width: 0;
  }

  .summary-tile span {
      font-size: 0.78rem;
      color: #94a3b8;
  }

  .summary-tile strong {
      font-size: 1.15rem;
      color: #f1f5f9;
      font-variant-numeric: tabular-nums;
  }

  .summary-tile strong.accent {
      color: #d8b4fe;
  }

  .summary-tile small {
      font-size: 0.74rem;
      color: #8fa3bb;
  }

  .sub-section-title {
      margin: 0 0 1rem;
      font-size: 1.05rem;
      color: #e2e8f0;
  }

  .loss-checker {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1rem 1.15rem;
      margin-bottom: 1rem;
      background: rgb(0 0 0 / 22%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 9px;
  }

  .loss-checker-result {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 0.45rem;
      color: #cbd5e1;
      font-size: 0.95rem;
      font-variant-numeric: tabular-nums;
  }

  .loss-checker-result strong {
      font-size: 1.25rem;
  }

  .loss-table-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.65rem;
  }

  .loss-cell {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.65rem 0.8rem;
      background: rgb(255 255 255 / 4%);
      border: 1px solid rgb(255 255 255 / 7%);
      border-radius: 7px;
      font-size: 0.84rem;
      font-variant-numeric: tabular-nums;
  }

  .loss-cell span {
      color: #b0c4de;
  }

  @media (max-width: 768px) {
      .summary-strip,
      .summary-strip-3 {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .loss-table-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }
  }

  .tools-grid {
      display: grid;
      gap: 1.5rem;
  }

  .content-card {
      display: flex;
      padding: 1.5rem 2rem;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      opacity: 0;
      transition: border-color 0.3s ease;
      backdrop-filter: blur(10px);
      flex-direction: column;
      animation: fadeInUp 0.5s ease-out forwards;
  }

  .content-card:hover {
      border-color: rgb(138 43 226 / 50%);
  }

  .tools-grid .content-card:nth-child(1) {
      animation-delay: 0.2s;
  }

  .tools-grid .content-card:nth-child(2) {
      animation-delay: 0.3s;
  }

  .tools-grid .content-card:nth-child(3) {
      animation-delay: 0.4s;
  }

  .card-title {
      padding-left: 1rem;
      margin-top: 0;
      margin-bottom: 0.5rem;
      font-size: 1.4rem;
      font-weight: bold;
      border-left: 4px solid #8a2be2;
  }

  .card-description {
      margin-bottom: 1.5rem;
      font-size: 0.95rem;
      color: #b0c4de;
      line-height: 1.7;
  }

  /* 表格和输入框样式 */
  .table-container {
      overflow-x: auto;
  }

  .data-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 600px;
  }

  .data-table th,
  .data-table td {
      padding: 0.5rem;
      text-align: center;
      vertical-align: middle;
  }

  .data-table th {
      padding-bottom: 1rem;
      font-size: 0.8rem;
      color: #b0c4de;
      font-weight: normal;
  }

  .data-table input[type='text'],
  .data-table input[type='number'] {
      padding: 0.6rem;
      width: 100%;
      font-size: 0.9rem;
      text-align: center;
      color: #fff;
      background: rgb(0 0 0 / 30%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 6px;
      box-sizing: border-box;
  }

  .data-table input:focus {
      border-color: #8a2be2;
      outline: none;
  }

  .delete-btn {
      font-size: 1.5rem;
      color: #ff4081;
      background: none;
      border: none;
      transition: color 0.2s;
      cursor: pointer;
      line-height: 1;
  }

  .delete-btn:hover {
      color: #fff;
  }

  .add-asset-btn {
      padding: 0.5rem 1rem;
      margin-top: 1rem;
      margin-bottom: 1rem;
      color: #d9c2f2;
      background: linear-gradient(90deg, rgb(138 43 226 / 9%), transparent);
      border: 1px solid rgb(138 43 226 / 54%);
      border-radius: 8px;
      box-shadow: 0 0 0 1px rgb(138 43 226 / 8%), 0 0 12px rgb(138 43 226 / 14%);
      transition: all 0.3s;
      cursor: pointer;
      align-self: flex-start;
  }

  .add-asset-btn:hover {
      color: #fff;
      background: linear-gradient(90deg, rgb(138 43 226 / 18%), transparent);
      border-color: rgb(138 43 226 / 78%);
      box-shadow: 0 0 0 1px rgb(138 43 226 / 16%), 0 0 18px rgb(138 43 226 / 24%);
  }

  /* 复利计算器输入区域 */
  .calculator-inputs {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
  }

  .calculator-inputs .input-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
  }

  .calculator-inputs .input-group label {
      text-align: left;
  }

  .calculator-inputs .input-group input {
      width: 100%;
      max-width: none;
  }

  /* 通用计算区域 */
  .calculation-zone {
      display: flex;
      justify-content: space-between;
      align-items: center;

      /* Push to the bottom */
      padding-top: 1.5rem;
      margin-top: auto;
      border-top: 1px solid rgb(255 255 255 / 10%);
      gap: 1rem;
      flex-wrap: wrap;
  }

  /* 复利计算器按钮特殊布局 */
  .compound-calculator .calculation-zone {
      justify-content: flex-end;
      border-top: none;
      padding-top: 0;
      margin-top: 0;
  }

  .fire-calculator .calculation-zone {
      justify-content: flex-end;
  }

  .input-group {
      display: flex;
      align-items: center;
      gap: 0.5rem;
  }

  .input-group label {
      font-size: 0.9rem;
      color: #b0c4de;
  }

  .input-group input {
      padding: 0.6rem;
      max-width: 180px;
      color: #fff;
      background: rgb(0 0 0 / 30%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 6px;
      box-sizing: border-box;
  }

  .input-group input:focus {
      border-color: #8a2be2;
      outline: none;
  }

  .checkbox-group {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
      user-select: none;
  }

  .checkbox-group input[type='checkbox'] {
      position: relative;
      width: 1.2em;
      height: 1.2em;
      border: 2px solid #8a2be2;
      border-radius: 4px;
      transition: background-color 0.2s;
      cursor: pointer;
      -webkit-appearance: none;
      appearance: none;
      vertical-align: middle;
  }

  .checkbox-group input[type='checkbox']:checked {
      background-color: #8a2be2;
  }

  .checkbox-group input[type='checkbox']:checked::after {
      position: absolute;
      top: 50%;
      left: 50%;
      font-size: 0.8em;
      color: #fff;
      content: '✔';
      transform: translate(-50%, -50%);
  }

  .checkbox-group label {
      font-size: 0.9rem;
      color: #b0c4de;
  }

  .button-group {
      display: flex;
      gap: 1rem;
      flex-grow: 1;
      justify-content: flex-end;
  }

  .calculate-btn {
      padding: 0.8rem 1.5rem;
      font-size: 0.9rem;
      color: #fbf7ff;
      background: linear-gradient(90deg, rgb(138 43 226 / 16%), transparent);
      border: 1px solid rgb(138 43 226 / 76%);
      border-radius: 8px;
      box-shadow: 0 0 0 1px rgb(138 43 226 / 12%), 0 0 16px rgb(138 43 226 / 24%);
      transition: all 0.3s ease;
      font-weight: bold;
      cursor: pointer;
  }

  .calculate-btn:hover {
      transform: translateY(-2px);
      background: linear-gradient(90deg, rgb(138 43 226 / 24%), transparent);
      box-shadow: 0 0 0 1px rgb(138 43 226 / 22%), 0 0 24px rgb(138 43 226 / 36%);
  }

  .calculate-btn.secondary {
      color: #d9c2f2;
      background: linear-gradient(90deg, rgb(138 43 226 / 9%), transparent);
      border-color: rgb(138 43 226 / 54%);
      box-shadow: 0 0 0 1px rgb(138 43 226 / 8%), 0 0 12px rgb(138 43 226 / 14%);
  }

  .calculate-btn.secondary:hover {
      color: #fff;
      background: linear-gradient(90deg, rgb(138 43 226 / 18%), transparent);
      transform: translateY(-2px);
  }

  .min-invest-result {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      margin-top: 1rem;
      font-size: 0.9rem;
      color: #b0c4de;
      background: rgb(138 43 226 / 10%);
      border-radius: 4px;
      border-left: 3px solid #8a2be2;
  }

  .apply-btn {
      padding: 0.25rem 0.75rem;
      color: #f7efff;
      background: linear-gradient(90deg, rgb(138 43 226 / 13%), transparent);
      border: 1px solid rgb(138 43 226 / 68%);
      border-radius: 4px;
      box-shadow: 0 0 12px rgb(138 43 226 / 18%);
      transition: all 0.2s ease;
      cursor: pointer;
  }

  .apply-btn:hover {
      color: #fff;
      background: linear-gradient(90deg, rgb(138 43 226 / 22%), transparent);
      border-color: #8a2be2;
      box-shadow: 0 0 18px rgb(138 43 226 / 32%);
  }

  /* 结果区域 */
  .result-container {
      padding: 1.5rem;
      margin-top: 2rem;
      background: rgb(0 0 0 / 20%);
      border-radius: 8px;
      border-left: 3px solid #8a2be2;
  }

  .result-title {
      margin-top: 0;
      font-size: 1.2rem;
  }

  .result-summary {
      margin-bottom: 1rem;
      font-size: 0.9rem;
      color: #b0c4de;
  }

  .buy-action {
      color: #f87171;
      font-weight: bold;
  }

  .sell-action {
      color: #34d399;
      font-weight: bold;
  }

  .hold-action {
      color: #b0c4de;
      font-style: italic;
  }

  .mode-indicator {
      display: inline-block;
      padding: 2px 8px;
      margin-left: 0.5rem;
      font-size: 0.8rem;
      color: #b0c4de;
      background-color: rgb(255 255 255 / 10%);
      border-radius: 4px;
      font-weight: normal;
      vertical-align: middle;
  }

  .result-table-container {
      overflow-x: auto;
  }

  .result-table {
      margin-top: 1rem;
      width: 100%;
      font-size: 0.9rem;
      border-collapse: collapse;
  }

  .result-table th,
  .result-table td {
      padding: 0.75rem 0.5rem;
      text-align: center;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .result-table th {
      color: #b0c4de;
      font-weight: normal;
  }

  .result-table tbody tr:last-child td {
      border-bottom: none;
  }

  .positive-deviation {
      color: #f87171;
  }

  .negative-deviation {
      color: #28a745;
  }

  /* 图表容器样式 */
  .chart-container {
      margin-top: 2rem;
      height: 400px;
  }

  /* 待开发卡片样式 */
  .content-card.coming-soon {
      position: relative;
      overflow: hidden;
      animation: none;
      opacity: 0.68;
      cursor: not-allowed;
  }

  .status-tag {
      position: absolute;
      top: 1.5rem;
      right: -50px;
      padding: 0.25rem 4rem;
      font-size: 0.8rem;
      color: white;
      background: #8a2be2;
      transform: rotate(45deg);
      font-weight: bold;
  }

  /* ======================================================= */

  /* ========           移动端适配 (<= 768px)         ======== */

  /* ======================================================= */
  @media (max-width: 768px) {
      .content-card {
          padding: 1.5rem 1rem;
      }

      .main-title {
          font-size: 2rem;
      }

      .card-title {
          font-size: 1.25rem;
      }

      .card-description {
          font-size: 0.9rem;
      }

      /* 响应式表格 */
      .table-container {
          overflow-x: hidden;
      }

      .data-table,
      .result-table {
          min-width: 100%;
          border-collapse: separate;
          border-spacing: 0;
      }

      .data-table thead,
      .result-table thead {
          position: absolute;
          overflow: hidden;
          padding: 0;
          margin: -1px;
          width: 1px;
          height: 1px;
          border: none;
          clip: rect(0 0 0 0);
      }

      .data-table tr,
      .result-table tr {
          display: block;
          padding: 0.5rem 1rem;
          margin-bottom: 1rem;
          border: 1px solid rgb(255 255 255 / 10%);
          border-radius: 8px;
      }

      .data-table td,
      .result-table td {
          position: relative;
          display: block;
          padding: 0.75rem 0;
          padding-left: 50%;
          text-align: right;
          border-bottom: 1px solid rgb(255 255 255 / 8%);
      }

      .data-table td:last-child,
      .result-table td:last-child {
          border-bottom: none;
      }

      .data-table td:last-child {
          padding-top: 1rem;
      }

      .data-table td::before,
      .result-table td::before {
          position: absolute;
          left: 0;
          padding-right: 10px;
          width: 45%;
          font-size: 0.9em;
          text-align: left;
          white-space: nowrap;
          color: #b0c4de;
          content: attr(data-label);
          font-weight: normal;
      }

      .data-table input[type='text'],
      .data-table input[type='number'] {
          padding: 0.5rem;
          width: 100%;
          text-align: right;
      }

      .data-table td[data-label='操作'] {
          padding-left: 0;
          text-align: center;
      }

      .data-table td[data-label='操作']::before {
          content: none;
      }

      .calculator-inputs {
          grid-template-columns: 1fr;
          gap: 1rem;
          margin-bottom: 1.5rem;
      }

      .calculation-zone {
          flex-direction: column;
          align-items: stretch;
          gap: 1rem;
      }

      .rebalance-calculator .input-group,
      .rebalance-calculator .checkbox-group,
      .rebalance-calculator .button-group {
          width: 100%;
      }

      .checkbox-group {
          justify-content: flex-start;
          margin-bottom: 0.5rem;
      }

      .button-group {
          flex-direction: column;
      }

      .input-group {
          align-items: flex-start;
          width: 100%;
          flex-direction: column;
          gap: 0.5rem;
      }

      .input-group input {
          width: 100%;
          max-width: none;
      }

      .result-container {
          padding: 1rem;
      }

      .chart-container {
          margin-top: 1.5rem;
          height: 350px;
      }
  }

  /* --- 雨姐梦境模式彩蛋 --- */
  @keyframes yujie-dream-glow {
      0%,
      100% {
          box-shadow: 0 0 0 1px rgb(251 191 36 / 18%), 0 0 26px rgb(138 43 226 / 22%);
      }

      50% {
          box-shadow: 0 0 0 1px rgb(251 191 36 / 36%), 0 0 38px rgb(251 191 36 / 18%), 0 0 52px rgb(138 43 226 / 28%);
      }
  }

  @keyframes yujie-rain-drift {
      from {
          transform: translate3d(0, -18px, 0);
      }

      to {
          transform: translate3d(-18px, 42px, 0);
      }
  }

  @keyframes yujie-hint-pulse {
      0%,
      100% {
          text-shadow: 0 0 8px rgb(192 132 252 / 55%);
      }

      50% {
          text-shadow: 0 0 16px rgb(251 191 36 / 75%), 0 0 24px rgb(192 132 252 / 80%);
      }
  }

  .compound-calculator {
      position: relative;
  }

  .compound-calculator > :not(.yujie-dream-ambient) {
      position: relative;
      z-index: 1;
  }

  .compound-calculator.yujie-dream-mode {
      border-color: rgb(251 191 36 / 45%);
      animation: fadeInUp 0.5s ease-out forwards, yujie-dream-glow 4.2s ease-in-out infinite;
  }

  .yujie-dream-ambient {
      position: absolute;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      border-radius: inherit;
      pointer-events: none;
  }

  .yujie-dream-ambient::before {
      position: absolute;
      inset: -12%;
      content: '';
      background: radial-gradient(circle at 15% 18%, rgb(192 132 252 / 18%), transparent 46%),
          radial-gradient(circle at 86% 12%, rgb(251 191 36 / 14%), transparent 42%),
          radial-gradient(circle at 75% 88%, rgb(138 43 226 / 16%), transparent 46%);
  }

  .yujie-dream-ambient::after {
      position: absolute;
      inset: -48px;
      content: '';
      background-image: radial-gradient(1.5px 1.5px at 24px 36px, rgb(253 230 138 / 85%), transparent),
          radial-gradient(1.2px 1.2px at 96px 14px, rgb(216 180 254 / 75%), transparent),
          radial-gradient(1.4px 1.4px at 142px 78px, rgb(253 230 138 / 65%), transparent),
          linear-gradient(160deg, transparent 48%, rgb(216 180 254 / 22%) 50%, transparent 52%);
      background-size: 180px 120px, 180px 120px, 180px 120px, 140px 96px;
      opacity: 0.45;
      animation: yujie-rain-drift 6.5s linear infinite;
  }

  .compound-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
      gap: 0.75rem;
      flex-wrap: wrap;
  }

  .compound-card-header .card-title {
      margin-bottom: 0;
  }

  .compound-easter-title {
      user-select: none;
      transition: border-left-color 0.25s ease, text-shadow 0.25s ease;
  }

  .compound-easter-title.is-hinting {
      animation: yujie-hint-pulse 0.45s ease-in-out 2;
  }

  .compound-easter-title.is-dreaming {
      border-left-color: #fbbf24;
  }

  .yujie-title-badge {
      display: inline-flex;
      align-items: center;
      margin-left: 0.45rem;
      font-size: 0.9rem;
      color: #fde68a;
      font-weight: 600;
      vertical-align: middle;
  }

  .yujie-wake-btn {
      padding: 0.42rem 0.9rem;
      font: inherit;
      font-size: 0.82rem;
      color: #fef3c7;
      background: rgb(251 191 36 / 14%);
      border: 1px solid rgb(251 191 36 / 55%);
      border-radius: 999px;
      transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
      font-weight: 600;
      cursor: pointer;
  }

  .yujie-wake-btn:hover {
      background: rgb(251 191 36 / 26%);
      border-color: rgb(253 230 138 / 85%);
      transform: translateY(-1px);
  }

  .yujie-dream-panel {
      padding: 0.9rem 1.05rem;
      margin-bottom: 1.25rem;
      background: linear-gradient(135deg, rgb(138 43 226 / 16%), rgb(251 191 36 / 10%));
      border: 1px solid rgb(251 191 36 / 30%);
      border-radius: 10px;
  }

  .yujie-dream-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
  }

  .yujie-dream-meta {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      flex-wrap: wrap;
      font-size: 0.84rem;
      color: #e9d5ff;
  }

  .yujie-dream-count strong {
      color: #fde68a;
      font-variant-numeric: tabular-nums;
  }

  .yujie-dream-stage {
      padding: 0.14rem 0.55rem;
      font-size: 0.75rem;
      color: #fef3c7;
      background: rgb(251 191 36 / 18%);
      border: 1px solid rgb(251 191 36 / 40%);
      border-radius: 999px;
      font-weight: 600;
  }

  .yujie-dream-rate-note {
      font-size: 0.76rem;
      color: #fcd34d;
  }

  .yujie-dream-pills button.active {
      color: #fef3c7;
      background: linear-gradient(135deg, rgb(138 43 226 / 38%), rgb(251 191 36 / 24%));
      border-color: rgb(251 191 36 / 70%);
  }

  .yujie-dream-pills .yujie-add-zero-btn {
      color: #fde68a;
      background: rgb(251 191 36 / 14%);
      border-color: rgb(251 191 36 / 48%);
  }

  .yujie-dream-pills .yujie-add-zero-btn:hover {
      color: #fff;
      background: rgb(251 191 36 / 28%);
      border-color: rgb(253 230 138 / 80%);
  }

  .yujie-dream-comment {
      margin: 0.7rem 0 0;
      font-size: 0.88rem;
      color: #f3e8ff;
      line-height: 1.6;
  }

  .yujie-dream-fade-enter-active,
  .yujie-dream-fade-leave-active {
      transition: opacity 0.28s ease, transform 0.28s ease;
  }

  .yujie-dream-fade-enter-from,
  .yujie-dream-fade-leave-to {
      opacity: 0;
      transform: translateY(-6px);
  }

  @media (prefers-reduced-motion: reduce) {
      .compound-calculator.yujie-dream-mode {
          animation: none;
          opacity: 1;
      }

      .yujie-dream-ambient::after,
      .compound-easter-title.is-hinting {
          animation: none;
      }
  }

  @media (max-width: 768px) {
      .compound-card-header {
          align-items: flex-start;
          flex-direction: column;
      }

      .yujie-dream-top {
          align-items: flex-start;
          flex-direction: column;
      }
  }

  /* 隐藏数字输入框的上下箭头 */
  input::-webkit-outer-spin-button,
  input::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
  }

  input[type='number'] {
      -moz-appearance: textfield;
  }
</style>

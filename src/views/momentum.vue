<template>
  <div class="page-wrapper">
    <div class="main-container">

      <!-- 策略中心已统一展示标题，暂时保留原页头供恢复。
      <div class="page-header">
        <router-link to="/home" class="back-button">
          ← 返回主页
        </router-link>

        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="momentum" />
          动量策略
        </h1>
        <p class="subtitle">
          追随趋势，强者恒强。基于动量模型的轮动系统。
        </p>
      </div>
      -->

      <StrategyLoading
        v-if="isLoading"
        title="正在同步动量策略"
        description="计算强度排名、轮动信号与回测表现"
        monogram="MOM"
        icon-type="momentum"
        :steps="['强度排名', '轮动信号', '回测表现']"
      />

      <div v-else class="content-grid">
        <div class="strategy-intro-grid">
          <div class="content-card">
            <h2 class="card-title">策略简介</h2>
            <p class="card-description">
              动量策略（Momentum Strategy）是一套结合跨资产动量与市场波动环境的自适应轮动模型：以金融市场中的“动量效应”为核心，持续追踪 <strong>A股大小盘与价值成长风格 ETF</strong>、<strong>黄金 ETF</strong> 与 <strong>海外科技指数 ETF</strong> 的相对趋势强度。
            </p>
            <p class="card-description">
              在保持多类低相关资产正交轮动的前提下，模型会根据市场整体波动环境自动切换攻防形态：<strong>低波趋势阶段聚焦强势标的集中进攻；高波震荡阶段自动切换为双标的分散防御，并结合各资产风险特征动态分配目标仓位</strong>，以平衡长期收益弹性与回撤控制。
            </p>
            <div class="strategy-facts-grid" aria-label="策略要素速览">
              <div class="strategy-fact-item">
                <span>配置标的</span>
                <strong>A 股风格 · 海外科技 · 黄金 ETF（6只）</strong>
              </div>
              <div class="strategy-fact-item">
                <span>攻防机制</span>
                <strong>波动环境自适应 · 低波聚焦 / 高波分散</strong>
              </div>
              <div class="strategy-fact-item">
                <span>仓位管理</span>
                <strong>单持集中进攻 · 双持动态配权与自然漂移</strong>
              </div>
              <div class="strategy-fact-item">
                <span>信号时间</span>
                <strong>交易日 14:30 预警 · 14:50 确认</strong>
              </div>
            </div>
          </div>

          <div class="content-card">
            <h2 class="card-title">组合思想</h2>
            <p class="card-description">
              单边平静行情重进攻、剧震高波行情重分散——用波动环境识别让动量策略兼顾收益弹性与回撤控制：
            </p>
            <ul class="idea-list">
              <li><b>风格正交互补 ⇒</b> 覆盖大盘/小盘与价值/成长不同风格维度，自动捕捉当下占优的 A 股主流风格，避免单一风格长期失灵。</li>
              <li><b>跨市场天然避险 ⇒</b> 引入海外科技与黄金等低相关资产同台竞争，无需主观择时空仓，即可在 A 股弱势期自动切换至避险或海外资产。</li>
              <li><b>波动环境自适应 ⇒</b> 动态感知市场波动温度：平稳趋势期聚焦头部动量，剧烈震荡期自动切换双持分散并结合风险特征动态配权，同时内置换仓缓冲以抑制无效换手。</li>
              <li><b>纪律与自然漂移 ⇒</b> 每日 14:30 预演预警、14:50 统一确认信号；未触发换仓时仓位随净值自然漂移，减少频繁微调带来的交易磨损。</li>
            </ul>
            <p class="card-description">
              注：若实盘涉及成交额相对偏小的风格 ETF 或跨境 QDII，建议尾盘使用限价单或分笔成交，以控制盘口冲击与溢价风险。
            </p>
          </div>
        </div>

        <div v-if="canViewPremiumContent" class="content-card monitor-card">
          <div class="card-header-row monitor-header">
            <h2 class="card-title no-margin">动量监控</h2>

            <div class="monitor-meta">
              <StrategyUpdateBadge accent="#d99262">信号更新：{{ signalUpdateTime }}</StrategyUpdateBadge>

              <!-- <div class="signal-tag">
                <span class="icon">🔔</span> 策略信号
              </div> -->
            </div>
          </div>

          <div class="regime-status-strip" :class="currentRegime === 'high_vol' ? 'is-high-vol' : 'is-low-vol'">
            <div class="regime-status-main">
              <span class="regime-badge" :class="currentRegime === 'high_vol' ? 'high' : 'low'">
                {{ currentRegime === 'high_vol' ? '高波防御 · 持2只' : '低波进攻 · 持1只' }}
              </span>
              <span class="regime-status-text">
                {{
                  currentRegime === 'high_vol'
                    ? '当前市场波动偏高，组合自动启用双标的分散防御，换仓时按风险特征动态配权并自然漂移'
                    : '当前市场波动平稳，组合聚焦强势标的集中进攻，内置换仓缓冲机制'
                }}
              </span>
            </div>
            <div class="regime-status-meta">
              <span>最近调仓：{{ currentRebalanceDate || '--' }}</span>
              <span v-if="isToday" class="today-rebalance-pill">今日调仓</span>
            </div>
          </div>

          <div class="data-section-header">
            <div class="section-title">
              当前持仓与手数换算
              <span class="desc-text">(1手 = 100份 · 按目标权重与最新参考价测算)</span>
            </div>
            <StrategyUpdateBadge accent="#d99262">行情更新：{{ dataUpdateTime || '--' }}</StrategyUpdateBadge>
          </div>

          <div class="calculator-toolbar">
            <div class="calc-left">
              <div class="input-wrapper">
                <span class="currency-symbol">¥</span>
                <input
                  v-model="inputAmount"
                  type="number"
                  min="0"
                  step="1000"
                  class="compact-input"
                  placeholder="输入计划投入金额（元）"
                  @keyup.enter="handleCalculate"
                />
              </div>
              <div class="preset-group" role="group" aria-label="常用资金快捷填入">
                <button
                  v-for="preset in PRESET_AMOUNTS"
                  :key="preset.value"
                  type="button"
                  :class="['preset-btn', { active: Number(inputAmount) === preset.value }]"
                  @click="applyPresetAmount(preset.value)"
                >
                  {{ preset.label }}
                </button>
              </div>
              <button type="button" class="calc-btn-compact" @click="handleCalculate">
                计算手数
              </button>
              <button v-if="hasCalculated" type="button" class="calc-btn-compact outline" @click="resetCalculation">
                清空
              </button>
            </div>

            <div v-if="hasCalculated" class="calc-right-group">
              <div class="stats-row">
                <div class="summary-tag">
                  <span class="label">计划买入</span>
                  <span class="value highlight">¥{{ formatCurrency(calcSummary.totalPlanned) }}</span>
                </div>
                <div class="summary-tag">
                  <span class="label">资金利用率</span>
                  <span class="value" :class="{ warn: calcSummary.utilization < 0.9 }">
                    {{ (calcSummary.utilization * 100).toFixed(1) }}%
                  </span>
                </div>
                <div class="summary-tag">
                  <span class="label">预计结余</span>
                  <span class="value">¥{{ formatCurrency(calcSummary.remaining) }}</span>
                </div>
              </div>
            </div>
          </div>

          <p class="calculator-hint">
            按 1 手 = 100 份及最新参考价整手测算，仅作下单参考，实际请以盘口成交价为准。
          </p>

          <div class="table-container">
            <table class="momentum-table holdings-table">
              <thead>
                <tr>
                  <th>ETF名称</th>
                  <th>代码</th>
                  <th>追踪指数</th>
                  <th>最新参考价</th>
                  <th>当日涨幅</th>
                  <th>目标权重</th>
                  <th v-if="hasCalculated" class="calc-col-head">建议手数</th>
                  <th v-if="hasCalculated" class="calc-col-head">计划金额</th>
                  <th v-if="hasCalculated" class="calc-col-head">实际占比</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in displayedHoldings" :key="item.code" class="active-row">
                  <td class="name-col">{{ item.name }}</td>
                  <td class="code-col">{{ item.code }}</td>
                  <td class="index-col">{{ item.indexName || '--' }}</td>
                  <td class="price-col">
                    {{ item.currentPrice !== null && Number.isFinite(item.currentPrice) && item.currentPrice > 0 ? item.currentPrice.toFixed(3) : '--' }}
                  </td>
                  <td :class="['growth-col', getValueColorClass(item.dailyRatio)]">
                    <template v-if="item.dailyRatio !== null && Number.isFinite(item.dailyRatio)">
                      {{ item.dailyRatio > 0 ? '+' : '' }}{{ item.dailyRatio.toFixed(2) }}%
                    </template>
                    <template v-else>--</template>
                  </td>
                  <td>
                    <span class="status-badge is-holding">{{ (item.weight * 100).toFixed(1) }}%</span>
                  </td>
                  <template v-if="hasCalculated">
                    <td class="calc-col-cell">
                      <span class="calc-lots">{{ allocationMap.get(item.code)?.lots ?? 0 }} 手</span>
                      <span class="calc-shares">{{ (allocationMap.get(item.code)?.shares ?? 0).toLocaleString('zh-CN') }} 份</span>
                    </td>
                    <td class="calc-col-cell">
                      <span class="calc-val">¥{{ formatCurrency(allocationMap.get(item.code)?.cost ?? 0) }}</span>
                    </td>
                    <td class="calc-col-cell">
                      <span class="calc-val">{{ ((allocationMap.get(item.code)?.actualWeight ?? 0) * 100).toFixed(1) }}%</span>
                    </td>
                  </template>
                </tr>
                <tr v-if="!displayedHoldings.length">
                  <td :colspan="hasCalculated ? 9 : 6" class="empty-table-cell">暂无动量持仓数据</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="rebalance-section">
            <div class="rebalance-header">
              <h3 class="sub-title no-margin">本期调仓安排</h3>
              <span class="rebalance-meta">
                {{ currentRebalanceDate ? `最近信号日 ${currentRebalanceDate}` : '暂未确认调仓日期' }}
                · {{ isToday ? '今日已触发调仓确认' : '当前继续持有原组合' }}
              </span>
            </div>
            <p v-if="isToday && !currentSells.length && !currentBuys.length" class="rebalance-reweight-note">
              本次为市场状态切换或仓位再平衡，标的数量未变，请结合上方目标权重与手数调整现有持仓比例。
            </p>
            <div class="adjustments-grid">
              <div class="adjustment-block">
                <h4 class="adjustment-title sell">⬇️ 本期调出</h4>
                <ul class="adjustment-list">
                  <li v-for="item in (isToday ? currentSells : [])" :key="`sell-${item.code}`" class="adjustment-item">
                    <div class="item-left">
                      <span class="stock-name">{{ item.name }}</span>
                      <span class="code-tiny">{{ item.code }}</span>
                    </div>
                    <span class="action-badge sell">调出 {{ (item.weight * 100).toFixed(1) }}%</span>
                  </li>
                  <li v-if="!isToday || !currentSells.length" class="adjustment-item-empty">本期无需调出</li>
                </ul>
              </div>
              <div class="adjustment-block">
                <h4 class="adjustment-title buy">⬆️ 本期调入</h4>
                <ul class="adjustment-list">
                  <li v-for="item in (isToday ? currentBuys : [])" :key="`buy-${item.code}`" class="adjustment-item">
                    <div class="item-left">
                      <span class="stock-name">{{ item.name }}</span>
                      <span class="code-tiny">{{ item.code }}</span>
                    </div>
                    <span class="action-badge buy">调入 {{ (item.weight * 100).toFixed(1) }}%</span>
                  </li>
                  <li v-if="!isToday || !currentBuys.length" class="adjustment-item-empty">本期无需调入</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
        <StrategyPremiumLock
          v-else
          title="动量监控"
          description="实时持仓、调仓动作与 ETF 手数换算属于会员内容，开通后可查看完整执行指引。"
          accent="#d99262"
          :highlights="['波动环境识别与攻防形态切换', '实时持仓明细与目标配置权重', '14:30 预警 / 14:50 确认与手数测算']"
          :preview-columns="['ETF 标的', '最新参考价', '目标权重', '建议手数']"
        />
        <div class="content-card">
          <div class="card-header-row nav-chart-header">
            <div class="chart-title-row">
              <h2 class="card-title no-margin">动量策略 vs 沪深300</h2>
              <div class="chart-scale-toggle" style="--xk-scale-accent: #d99262" aria-label="净值坐标类型">
                <span :class="['chart-scale-thumb', { 'is-log': chartScaleMode === 'log' }]" aria-hidden="true" />
                <button type="button" :class="['chart-scale-button', { active: chartScaleMode === 'value' }]" :aria-pressed="chartScaleMode === 'value'" @click="setChartScaleMode('value')">线性</button>
                <button type="button" :class="['chart-scale-button', { active: chartScaleMode === 'log' }]" :aria-pressed="chartScaleMode === 'log'" @click="setChartScaleMode('log')">对数</button>
              </div>
            </div>
            <ChartDateRangePicker
              v-model:start="dateRangeStart"
              v-model:end="dateRangeEnd"
              :min-date="chartMinDate"
              :max-date="chartMaxDate"
              accent="#d99262"
              @apply="applyDateRangeSelection"
            />
          </div>

          <div ref="chartContainer" class="echart-container"></div>

          <div class="stats-bar">
            <div class="stat-item">
              <div class="stat-label">总收益</div>
              <div class="stat-value highlight">{{ strategyStats.totalReturn }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">年化收益</div>
              <div class="stat-value">{{ strategyStats.annualizedReturn }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">波动率</div>
              <div class="stat-value">{{ strategyStats.volatility }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">夏普比率</div>
              <div class="stat-value">{{ strategyStats.sharpe }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">最大回撤</div>
              <div class="stat-value negative">{{ strategyStats.maxDrawdown }}%</div>
            </div>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">策略月度/年度收益表</h2>
          <div class="table-container heatmap-container">
            <table class="heatmap-table">
              <thead>
                <tr>
                  <th>年份</th>
                  <th v-for="m in 12" :key="m">{{ m }}月</th>
                  <th>年度</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="yearData in monthlyReturns" :key="yearData.year">
                  <td class="year-col">{{ yearData.year }}</td>
                  <td v-for="(val, idx) in yearData.months" :key="idx" :style="getHeatmapStyle(val)" class="cell-val">
                    <button
                      v-if="val !== null"
                      class="month-return-button"
                      type="button"
                      :aria-label="`查看 ${yearData.year} 年 ${idx + 1} 月每日涨跌`"
                      @click="openMonthlyCalendar(yearData.year, idx + 1, val)"
                    >
                      {{ val }}%
                    </button>
                  </td>
                  <td class="year-total" :style="getHeatmapStyle(yearData.total)">
                    {{ yearData.total }}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title"> 深度风险分析</h2>

          <div class="risk-summary-grid">
            <div class="risk-box">
              <div class="risk-label">卡玛比率 (Calmar)</div>
              <div class="risk-main-val">{{ strategyStats.calmar }}</div>
              <div class="risk-sub-val">年化收益 / 最大回撤</div>
            </div>
            <div class="risk-box">
              <div class="risk-label">盈利 / 总月数</div>
              <div class="risk-main-val">{{ monthlySummary.profitableMonths }} / {{ monthlySummary.totalMonths }}</div>
              <div class="risk-sub-val">月度胜率: {{ monthlySummary.winRate }}%</div>
            </div>
            <div class="risk-box">
              <div class="risk-label">平均持仓天数</div>
              <div class="risk-main-val">{{ avgHoldingDaysText }}</div>
              <div class="risk-sub-val">反映模型换仓缓冲后的实际持仓周期</div>
            </div>
          </div>

          <h3 class="sub-title"> 回撤深度分布 (频率统计)</h3>
          <div class="table-container dist-table-container">
            <div class="dist-table-inner">
              <div class="dist-header-row">
                <div class="dist-col" v-for="item in drawdownDist" :key="item.range">{{ item.range }}</div>
              </div>
              <div class="dist-bar-row">
                <div class="dist-col" v-for="item in drawdownDist" :key="item.range">
                  <div class="dist-block teal-theme" :style="{ opacity: item.count > 0 ? 1 : 0.6 }">
                    {{ item.count }}
                  </div>
                </div>
              </div>
              <div class="dist-label-row">
                <div class="dist-col">次数</div>
              </div>
            </div>
          </div>

          <h3 class="sub-title" style="margin-top: 2rem;"> 历史重大回撤明细 (Top 10)</h3>
          <div class="table-container">
            <table class="risk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>开始日期</th>
                  <th>谷底日期</th>
                  <th>恢复日期</th>
                  <th>最大回撤</th>
                  <th>回撤期(天)</th>
                  <th>修复期(天)</th>

                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in topDrawdowns" :key="index">
                  <td>{{ index + 1 }}</td>
                  <td>{{ item.startDate }}</td>
                  <td>{{ item.troughDate }}</td>
                  <td>{{ item.endDate }}</td>
                  <td>{{ item.drawdown }}%</td>
                  <td>{{ item.ddDays }}</td>
                  <td>{{ item.fixDays }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">常见问题 (FAQ)</h2>
          <div class="faq-container">
            <div v-for="(item, index) in faqList" :key="index" class="faq-item">
              <button type="button" class="faq-question" :aria-expanded="openFaqIndex === index" @click="toggleFaq(index)">
                <span>{{ item.question }}</span>
                <span :class="['faq-icon', { 'is-open': openFaqIndex === index }]">+</span>
              </button>
              <div :class="['faq-answer-shell', { 'is-open': openFaqIndex === index }]" :aria-hidden="openFaqIndex !== index">
                <div class="faq-answer-inner">
                  <div class="faq-answer">
                    <p>{{ item.answer }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
      <MonthlyReturnCalendarModal
        :calendar="selectedMonthlyCalendar"
        :has-previous="!!previousCalendarMonth"
        :has-next="!!nextCalendarMonth"
        accent="#d99262"
        @close="closeMonthlyCalendar"
        @navigate="goToAdjacentCalendarMonth"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import * as echarts from '@/plugins/echarts/core'
  import { XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/core'
  import {
      createEvilBenchmarkSeriesVisual,
      createEvilStrategyLineVisual,
      EVIL_CHART_BASE_OPTIONS,
      formatEvilComparisonTooltip
  } from '@/plugins/echarts/evilChartPreset'
  import { createStrategyLiveMarker } from '@/utils/strategyLiveMarker'
  import { auth } from '@/lib/cloudbase'
  import ChartDateRangePicker from '@/components/ChartDateRangePicker.vue'
  import StrategyUpdateBadge from '@/components/StrategyUpdateBadge.vue'
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import { alignHs300Closes, loadHs300Daily, type Hs300Daily } from '@/services/hs300Benchmark'
  import MonthlyReturnCalendarModal from '@/components/MonthlyReturnCalendarModal.vue'
  import { useMonthlyReturnCalendar } from '@/composables/useMonthlyReturnCalendar'
  import { useUserStore } from '@/store/user'
  import { calculateMomentumAllocation, type MomentumAllocationRow } from '@/utils/momentumAllocation'
  import {
      calculateDrawdownAnalysis,
      calculateMonthlyReturns,
      calculateMonthlySummary,
      calculateStats,
      formatBacktestPeriod,
      prepareStrategySeries
  } from '@/utils/strategyMetrics'
  import type { MonthlySummary, StrategyStats } from '@/utils/strategyMetrics'

  const router = useRouter()
  const showMessage: any = inject('showMessage')
  const userStore: any = useUserStore()
  const canViewPremiumContent = computed(() => userStore.isVip || userStore.userInfo?.admin === true)
  const strategyStats = ref<StrategyStats>({
      totalReturn: '0.00',
      annualizedReturn: '0.00',
      volatility: '0.00',
      sharpe: '0.000',
      maxDrawdown: '0.00',
      calmar: '0.000'
  })
  const monthlySummary = ref<MonthlySummary>({
      profitableMonths: 0,
      totalMonths: 0,
      winRate: '0.0'
  })
  interface MomentumHoldingItem {
      code: string
      name: string
      indexName?: string
      weight: number
  }

  interface MomentumQuoteItem {
      code: string
      name: string
      indexName: string
      currentPrice: number | null
      dailyRatio: number | null
  }

  interface DisplayedMomentumHolding extends MomentumHoldingItem {
      currentPrice: number | null
      dailyRatio: number | null
  }

  const PRESET_AMOUNTS = [
      { label: '5万', value: 50000 },
      { label: '10万', value: 100000 },
      { label: '20万', value: 200000 }
  ] as const

  // --- 1. 动量监控台数据 ---
  const currentRebalanceDate = ref('')
  const dataUpdateTime = ref('')
  const signalUpdateTime = ref('')
  const backtestPeriodText = ref('回测周期: --')
  const dateRangeStart = ref('')
  const dateRangeEnd = ref('')
  const chartMinDate = ref('')
  const chartMaxDate = ref('')
  const currentRegime = ref<'low_vol' | 'high_vol'>('low_vol')
  const currentHoldings = ref<MomentumHoldingItem[]>([])
  const currentSells = ref<MomentumHoldingItem[]>([])
  const currentBuys = ref<MomentumHoldingItem[]>([])
  const avgHoldingDays = ref<number | null>(null)
  const isToday = ref(false)
  const isLoading = ref(true)

  const etfQuoteMap = ref<Map<string, MomentumQuoteItem>>(new Map())

  const displayedHoldings = computed<DisplayedMomentumHolding[]>(() =>
      currentHoldings.value.map(item => {
          const quote = etfQuoteMap.value.get(String(item.code))
          return {
              ...item,
              indexName: item.indexName || quote?.indexName || '',
              currentPrice: Number.isFinite(Number(quote?.currentPrice)) ? Number(quote?.currentPrice) : null,
              dailyRatio: Number.isFinite(Number(quote?.dailyRatio)) ? Number(quote?.dailyRatio) : null
          }
      })
  )

  const inputAmount = ref<string | number>('')
  const hasCalculated = ref(false)
  const allocationMap = ref<Map<string, MomentumAllocationRow>>(new Map())
  const calcSummary = ref({
      totalPlanned: 0,
      remaining: 0,
      utilization: 0
  })

  const formatCurrency = (val: number) =>
      Number(val || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const runAllocationCalculation = (silent = false) => {
      const funds = Number(inputAmount.value)
      if (!Number.isFinite(funds) || funds <= 0) {
          if (!silent) showMessage?.('请输入大于 0 的计划投入金额', 'warning')
          return false
      }
      if (!displayedHoldings.value.length) {
          if (!silent) showMessage?.('暂未获取到当前动量持仓数据', 'warning')
          return false
      }
      const validHoldings = displayedHoldings.value
          .filter(item => Number.isFinite(item.currentPrice) && Number(item.currentPrice) > 0)
          .map(item => ({
              code: item.code,
              name: item.name,
              weight: item.weight,
              price: Number(item.currentPrice)
          }))
      if (validHoldings.length !== displayedHoldings.value.length) {
          if (!silent) showMessage?.('当前持仓参考价格暂未就绪，请稍后重试', 'warning')
          return false
      }

      const result = calculateMomentumAllocation(validHoldings, funds)
      allocationMap.value = new Map(result.rows.map(row => [row.code, row]))
      calcSummary.value = {
          totalPlanned: result.totalPlanned,
          remaining: result.remaining,
          utilization: result.utilization
      }
      hasCalculated.value = true
      return true
  }

  const handleCalculate = () => {
      runAllocationCalculation(false)
  }

  const applyPresetAmount = (amount: number) => {
      inputAmount.value = amount
      runAllocationCalculation(false)
  }

  const resetCalculation = () => {
      inputAmount.value = ''
      hasCalculated.value = false
      allocationMap.value = new Map()
      calcSummary.value = { totalPlanned: 0, remaining: 0, utilization: 0 }
  }

  watch(displayedHoldings, () => {
      if (hasCalculated.value) {
          runAllocationCalculation(true)
      }
  })

  const avgHoldingDaysText = computed(() =>
      Number.isFinite(avgHoldingDays.value) ? `${Number(avgHoldingDays.value).toFixed(1)} 天` : '--'
  )

  const normalizeSignalHoldings = (list: any[]): MomentumHoldingItem[] => {
      if (!Array.isArray(list)) return []
      return list
          .filter(item => item && item.code)
          .map(item => ({
              code: String(item.code),
              name: item.name || String(item.code),
              indexName: item.indexName || '',
              weight: Number.isFinite(Number(item.weight)) ? Number(item.weight) : 0
          }))
  }

  const getMomentum = () => {
      if (!canViewPremiumContent.value) return

      callCloudFunction({
          name: 'getMomentumInfo',
          parse: true
      }).then((res: any) => {
          const data: any = res.result?.data
          if (!data) return
          signalUpdateTime.value = data.updated_at || ''
          currentRebalanceDate.value = data.switch_date || ''
          isToday.value = data.is_switch_triggered === true

          const rawHoldings = Array.isArray(data.holdings) && data.holdings.length
              ? data.holdings
              : data.top_1_code
                  ? [{ code: data.top_1_code, name: data.top_1_name || data.top_1_code, weight: 1 }]
                  : []
          const totalW = rawHoldings.reduce((sum: number, item: any) => sum + (Number(item?.weight) || 0), 0)
          currentHoldings.value = rawHoldings.map((item: any) => ({
              code: String(item.code),
              name: item.name || String(item.code),
              indexName: item.indexName || '',
              weight: totalW > 0 ? (Number(item.weight) || 0) / totalW : 1 / rawHoldings.length
          }))
          currentSells.value = normalizeSignalHoldings(data.sells)
          currentBuys.value = normalizeSignalHoldings(data.buys)
          currentRegime.value = data.regime === 'high_vol' || currentHoldings.value.length > 1 ? 'high_vol' : 'low_vol'
      })
  }

  const getEtfData = () => {
      if (!canViewPremiumContent.value) return

      callCloudFunction({
          name: 'strategyTaskGateway',
          data: { action: 'readMomentumEtf' },
          parse: true
      }).then((res: any) => {
          const result = res.result || {}
          const list = Array.isArray(result.list) ? result.list : []
          const map = new Map<string, MomentumQuoteItem>()
          list.forEach((item: any) => {
              if (!item?.code) return
              map.set(String(item.code), {
                  code: String(item.code),
                  name: item.name || String(item.code),
                  indexName: item.indexName || '',
                  currentPrice: Number.isFinite(Number(item.currentPrice)) ? Number(item.currentPrice) : null,
                  dailyRatio: Number.isFinite(Number(item.dailyRatio)) ? Number(item.dailyRatio) : null
              })
          })
          etfQuoteMap.value = map
          dataUpdateTime.value = result.updateTime || '--'
      })
  }

  if (canViewPremiumContent.value) {
      getMomentum()
      getEtfData()
  }

  const applyStrategyData = (data: any, benchmark: Hs300Daily) => {
          const series = prepareStrategySeries(data.dateList, data.strategyData)
          const benchmarkData = alignHs300Closes(series.dates, benchmark)
          const drawdownAnalysis = calculateDrawdownAnalysis(series.values, series.dates)

          backtestPeriodText.value = formatBacktestPeriod(series.dates)
          avgHoldingDays.value = Number.isFinite(Number(data.avgHoldingDays)) ? Number(data.avgHoldingDays) : null
          strategyStats.value = calculateStats(series.values, series.dates)
          monthlyReturns.value = calculateMonthlyReturns(series.values, series.dates)
          monthlySummary.value = calculateMonthlySummary(monthlyReturns.value)
          drawdownDist.value = drawdownAnalysis.distribution
          topDrawdowns.value = drawdownAnalysis.drawdowns
          initChart(series.dates, series.values, benchmarkData)
  }

  const getlocalData = async () => {
      isLoading.value = true

      try {
          const [response, benchmark] = await Promise.all([
              callCloudFunction({ name: 'getMomentumStrategyData', data: { action: 'get' } }),
              loadHs300Daily()
          ])
          const payload = response.result?.data
          if (!response.result?.success || !payload?.dateList?.length || !payload?.strategyData?.length) {
              throw new Error(response.result?.message || '动量策略数据为空')
          }

          isLoading.value = false
          await nextTick()
          applyStrategyData(payload, benchmark)
      } catch (error) {
          throwIfAuthExpired(error)
          console.error('动量策略数据加载失败:', error)
          showMessage?.(error instanceof Error ? error.message : '动量策略数据加载失败', 'error')
      } finally {
          isLoading.value = false
      }
  }
  // --- 2. 收益热力图数据 ---
  const monthlyReturns: any = ref([])
  const getHeatmapStyle = (value: number | null) => {
      if (value === null || value === undefined) return {}
      if (value === 0) return { backgroundColor: 'transparent' }
      if (value > 0) {
          const opacity = Math.min(Math.abs(value) / 10, 1)
          return {
              backgroundColor: `rgba(255, 87, 34, ${0.15 + opacity * 0.7})`,
              color: '#fff',
              fontWeight: value > 10 ? 'bold' : 'normal'
          }
      } else {
          const opacity = Math.min(Math.abs(value) / 10, 1)
          return {
              backgroundColor: `rgba(0, 196, 151, ${0.15 + opacity * 0.7})`,
              color: '#fff',
              fontWeight: value < -10 ? 'bold' : 'normal'
          }
      }
  }

  const getValueColorClass = (val: number | null) => {
      if (val === null || !Number.isFinite(val)) return ''
      if (val > 0) return 'text-red'
      if (val < 0) return 'text-green'
      return ''
  }

  // --- 3. 风险数据 ---
  const drawdownDist = ref([
      { range: '0% ~ 5%', count: 108 },
      { range: '5% ~ 10%', count: 15 },
      { range: '10% ~ 15%', count: 8 },
      { range: '15% ~ 20%', count: 4 },
      { range: '20% ~ 25%', count: 2 },
      { range: '25% ~ 30%', count: 2 },
      { range: '> 30%', count: 0 }
  ])

  const topDrawdowns:any
   = ref([
      {
          startDate: '2024-10-08',
          troughDate: '2025-01-02',
          endDate: '2025-08-22',
          drawdown: '-29.72',
          rawDd: -0.2971723580446558,
          ddDays: 86,
          fixDays: 232
      },
      {
          startDate: '2020-07-14',
          troughDate: '2020-10-30',
          endDate: '2021-05-25',
          drawdown: '-25.39',
          rawDd: -0.2539221437222343,
          ddDays: 108,
          fixDays: 207
      },
      {
          startDate: '2021-09-13',
          troughDate: '2022-05-24',
          endDate: '2022-08-10',
          drawdown: '-24.86',
          rawDd: -0.24861538952947396,
          ddDays: 253,
          fixDays: 78
      },
      {
          startDate: '2020-02-25',
          troughDate: '2020-03-19',
          endDate: '2020-07-02',
          drawdown: '-23.36',
          rawDd: -0.23362209764501,
          ddDays: 23,
          fixDays: 105
      },
      {
          startDate: '2022-08-15',
          troughDate: '2023-03-22',
          endDate: '2024-02-20',
          drawdown: '-19.38',
          rawDd: -0.19375566707414613,
          ddDays: 219,
          fixDays: 335
      },
      {
          startDate: '2018-01-26',
          troughDate: '2018-03-23',
          endDate: '2019-02-25',
          drawdown: '-15.57',
          rawDd: -0.1556635277190195,
          ddDays: 56,
          fixDays: 339
      },
      {
          startDate: '2013-05-27',
          troughDate: '2013-09-12',
          endDate: '2014-01-24',
          drawdown: '-15.29',
          rawDd: -0.15292952526995054,
          ddDays: 108,
          fixDays: 134
      },
      {
          startDate: '2025-10-17',
          troughDate: '2025-12-19',
          endDate: '未修复',
          drawdown: '-15.01',
          rawDd: -0.15013666516522634,
          ddDays: 63,
          fixDays: '-'
      },
      {
          startDate: '2015-06-12',
          troughDate: '2015-08-06',
          endDate: '2015-10-08',
          drawdown: '-13.56',
          rawDd: -0.13563984667669016,
          ddDays: 55,
          fixDays: 63
      },
      {
          startDate: '2020-01-22',
          troughDate: '2020-02-04',
          endDate: '2020-02-18',
          drawdown: '-13.06',
          rawDd: -0.13058103609068245,
          ddDays: 13,
          fixDays: 14
      }
  ])

  // --- 4. FAQ ---
  const openFaqIndex = ref<number | null>(0)
  const toggleFaq = (index: number) => {
      openFaqIndex.value = openFaqIndex.value === index ? null : index
  }
  const faqList = ref([
      {
          question: '如何参与该策略？低波进攻和高波防御有什么区别？',
          answer: '模型会持续感知市场整体波动水平，并在两种攻防形态之间自动切换：低波平稳阶段集中持有当前最强势的 1 只标的；当市场进入高波震荡环境时，策略自动切换为同时持有 2 只相对强势标的并给出目标配置权重，同时内置换仓缓冲机制以减少反复折腾。'
      },
      {
          question: '双持期间需要每天调整两只 ETF 的仓位比例吗？',
          answer: '不需要。目标权重仅在发生攻防形态切换或持仓标的变更时重新计算一次，其余持有期间随各自净值自然漂移即可，避免无意义的频繁微调磨损。'
      },
      {
          question: '如果错过了 14:50 的操作时间怎么办？',
          answer: '没关系。动量策略捕捉的是中期趋势，历史延迟 1 个交易日成交的压力测试依然稳健。如果您错过了尾盘窗口，可以在下一个交易日开盘后分批完成调仓。'
      },
      {
          question: '这个策略的主要风险是什么？',
          answer: '动量策略最怕的是“急速 V 型反转”或“无趋势窄幅震荡”。模型通过波动环境自适应切换、双持分散与换仓缓冲已显著优化了回撤和换手磨损，但仍需以中长期视角参与，实盘时注意跨境 ETF 溢价及中小规模 ETF 的盘口流动性（建议使用限价单）。'
      },
      {
          question: '是否有空仓（持币）的时间？',
          answer: '原则上没有强制空仓期。标的池内本身包含黄金与海外科技等与 A 股低相关的资产，历史回测显示，强行叠加主观空仓开关反而容易在恐慌洗盘尾声踏空，依靠跨市场正交轮动即可实现更稳健的风险收益比。'
      }
  ])

  // --- 5. ECharts ---
  const chartContainer = ref<HTMLElement | null>(null)
  let myChart: echarts.ECharts | null = null

  onMounted(() => {
      nextTick(() => {
          getlocalData()
      })
      window.addEventListener('resize', handleResize)
  })

  onUnmounted(() => {
      window.removeEventListener('resize', handleResize)
      myChart?.dispose()
      myChart = null
  })

  const handleResize = () => {
      if (myChart) {
          myChart.resize()
          myChart.setOption({ grid: getChartGridOption() })
      }
  }

  const CHART_REBASE_VALUE = 1000
  type ChartScaleMode = 'value' | 'log'
  const chartScaleMode = ref<ChartScaleMode>('value')
  const chartDates = ref<string[]>([])
  const chartStrategyValues = ref<number[]>([])
  const chartBenchmarkValues = ref<number[]>([])

  const toFiniteSeries = (data: any[] = [], length: number) =>
      Array.from({ length }, (_, index) => {
          const value = Number(data[index])
          return Number.isFinite(value) ? value : NaN
      })

  const rebaseSeries = (data: number[], startIndex: number) => {
      const startValue = data.slice(startIndex).find(value => value > 0) ?? NaN
      if (!Number.isFinite(startValue) || startValue <= 0) {
          return data.map(value => (Number.isFinite(value) ? value : null))
      }

      return data.map(value =>
          Number.isFinite(value) ? Number(((value / startValue) * CHART_REBASE_VALUE).toFixed(2)) : null
      )
  }

  const getAdaptiveYAxisRange = (...seriesList: Array<Array<number | null>>) => {
      const values = seriesList.flat().filter((value): value is number => Number.isFinite(value))
      if (!values.length) return {}

      const visibleMin = Math.min(...values)
      const visibleMax = Math.max(...values)
      const visibleRange = Math.max(visibleMax - visibleMin, CHART_REBASE_VALUE * 0.025)
      const min = Math.min(visibleMin - visibleRange * 0.08, CHART_REBASE_VALUE - visibleRange * 0.22)
      const max = Math.max(visibleMax + visibleRange * 0.14, CHART_REBASE_VALUE + visibleRange * 0.72)

      return {
          min: Math.max(0, Math.floor(min / 10) * 10),
          max: Math.ceil(max / 10) * 10
      }
  }

  const getAdaptiveLogYAxisRange = (...seriesList: Array<Array<number | null>>) => {
      const values = seriesList.flat().filter((value): value is number => Number.isFinite(value))
      if (!values.length) return {}
      const visibleMin = Math.min(...values)
      const visibleMax = Math.max(...values)
      const visibleRange = Math.max(visibleMax - visibleMin, Math.log10(1.025))
      const rebaseLog = Math.log10(CHART_REBASE_VALUE)
      const min = Math.min(visibleMin - visibleRange * 0.08, rebaseLog - visibleRange * 0.22)
      const max = Math.max(visibleMax + visibleRange * 0.14, rebaseLog + visibleRange * 0.72)
      return { min: Math.floor(min * 10) / 10, max: Math.ceil(max * 10) / 10 }
  }

  const formatLogAxisLabel = (value: number) => Math.round(10 ** value).toLocaleString('zh-CN')
  const getChartYAxisOption = (...seriesList: Array<Array<number | null>>) => ({
      type: 'value',
      ...(chartScaleMode.value === 'log'
          ? { ...getAdaptiveLogYAxisRange(...seriesList), splitNumber: 5, scale: true }
          : { ...getAdaptiveYAxisRange(...seriesList), scale: true }),
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine,
      axisLabel: { color: '#8fa3b8', fontSize: 11, hideOverlap: true, ...(chartScaleMode.value === 'log' ? { formatter: formatLogAxisLabel } : {}) }
  })

  const getChartDisplayData = (data: Array<number | null>) =>
      chartScaleMode.value === 'log'
          ? data.map(value => (value !== null && value > 0 ? Math.log10(value) : null))
          : data

  const isCompactChart = () => (chartContainer.value?.clientWidth || window.innerWidth) <= 480
  const formatChartDateAxisLabel = (value: string) => {
      if (!isCompactChart()) return value
      const startDate = dateRangeStart.value || chartDates.value[0] || ''
      const endDate = dateRangeEnd.value || chartDates.value[chartDates.value.length - 1] || ''
      return startDate.slice(0, 4) === endDate.slice(0, 4) ? value.slice(5) : value.slice(0, 4)
  }
  const getChartGridOption = () => ({ top: 52, left: isCompactChart() ? 8 : 28, right: isCompactChart() ? 24 : 36, bottom: 42, containLabel: true })
  const setChartScaleMode = (mode: ChartScaleMode) => {
      if (chartScaleMode.value === mode) return
      chartScaleMode.value = mode
      applyChartRange(getDateIndex(dateRangeStart.value, 'start'), getDateIndex(dateRangeEnd.value, 'end'))
  }

  const clampIndex = (index: number, maxIndex: number) =>
      Math.min(Math.max(Math.round(index), 0), Math.max(maxIndex, 0))

  const isCompleteDateInput = (value: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

      const [year, month, day] = value.split('-').map(Number)
      const date = new Date(year, month - 1, day)
      return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  }

  const getCommittedDateInput = (value: string, fallback: string) =>
      isCompleteDateInput(value) ? value : fallback

  const getDateIndex = (date: string, mode: 'start' | 'end') => {
      const maxIndex = chartDates.value.length - 1
      if (maxIndex < 0 || !date) return mode === 'start' ? 0 : maxIndex

      const exactIndex = chartDates.value.indexOf(date)
      if (exactIndex >= 0) return exactIndex

      if (mode === 'start') {
          const nextIndex = chartDates.value.findIndex(item => item >= date)
          return nextIndex >= 0 ? nextIndex : maxIndex
      }

      for (let index = maxIndex; index >= 0; index--) {
          if (chartDates.value[index] <= date) return index
      }

      return 0
  }

  const {
      selectedMonthlyCalendar,
      previousCalendarMonth,
      nextCalendarMonth,
      openMonthlyCalendar,
      closeMonthlyCalendar,
      goToAdjacentCalendarMonth
  } = useMonthlyReturnCalendar({
      monthlyRows: monthlyReturns,
      chartDates,
      chartStrategyValues,
      dateRangeStart,
      dateRangeEnd,
      getDateIndex
  })

  const updateRangeMetrics = (startIndex: number, endIndex: number) => {
      const selectedPairs = chartDates.value
          .slice(startIndex, endIndex + 1)
          .map((date, index) => ({ date, value: chartStrategyValues.value[startIndex + index] }))
          .filter(item => Number.isFinite(item.value))

      const selectedDates = selectedPairs.map(item => item.date)
      const selectedValues = selectedPairs.map(item => item.value)
      const drawdownAnalysis = calculateDrawdownAnalysis(selectedValues, selectedDates)

      backtestPeriodText.value = formatBacktestPeriod(selectedDates)
      strategyStats.value = calculateStats(selectedValues, selectedDates)
      monthlyReturns.value = calculateMonthlyReturns(selectedValues, selectedDates)
      monthlySummary.value = calculateMonthlySummary(monthlyReturns.value)
      drawdownDist.value = drawdownAnalysis.distribution
      topDrawdowns.value = drawdownAnalysis.drawdowns
  }

  const applyChartRange = (startIndex: number, endIndex: number, shouldUpdateChart = true) => {
      const maxIndex = chartDates.value.length - 1
      if (maxIndex < 0) return

      const boundedStartIndex = clampIndex(startIndex, maxIndex)
      const boundedEndIndex = clampIndex(Math.max(endIndex, boundedStartIndex), maxIndex)
      const selectedDates = chartDates.value.slice(boundedStartIndex, boundedEndIndex + 1)
      const strategyDisplayData = getChartDisplayData(
          rebaseSeries(chartStrategyValues.value, boundedStartIndex).slice(boundedStartIndex, boundedEndIndex + 1)
      )
      const benchmarkDisplayData = getChartDisplayData(
          rebaseSeries(chartBenchmarkValues.value, boundedStartIndex).slice(boundedStartIndex, boundedEndIndex + 1)
      )

      dateRangeStart.value = chartDates.value[boundedStartIndex] || ''
      dateRangeEnd.value = chartDates.value[boundedEndIndex] || ''
      updateRangeMetrics(boundedStartIndex, boundedEndIndex)

      if (!myChart || !shouldUpdateChart) return

      myChart.setOption({
          xAxis: { data: selectedDates },
          yAxis: getChartYAxisOption(strategyDisplayData, benchmarkDisplayData),
          series: [{ data: strategyDisplayData, markLine: createStrategyLiveMarker(chartDates.value, '2026-01-10', selectedDates) }, { data: benchmarkDisplayData }]
      }, { replaceMerge: ['yAxis'] })
  }

  const applyDateRangeSelection = () => {
      const maxIndex = chartDates.value.length - 1
      if (maxIndex < 0) return

      const committedStartDate = getCommittedDateInput(dateRangeStart.value, chartMinDate.value)
      const committedEndDate = getCommittedDateInput(dateRangeEnd.value, chartMaxDate.value)

      dateRangeStart.value = committedStartDate
      dateRangeEnd.value = committedEndDate

      let startIndex = getDateIndex(committedStartDate, 'start')
      let endIndex = getDateIndex(committedEndDate, 'end')
      if (startIndex > endIndex) {
          if (committedStartDate > committedEndDate) {
              endIndex = startIndex
          } else {
              startIndex = endIndex
          }
      }
      applyChartRange(startIndex, endIndex)
  }

  const initChart = (xAxis: any, strategyData: any, hs300: any) => {
      if (!chartContainer.value) return
      if (myChart) myChart.dispose()

      chartDates.value = Array.isArray(xAxis) ? xAxis : []
      chartStrategyValues.value = toFiniteSeries(strategyData, chartDates.value.length)
      chartBenchmarkValues.value = toFiniteSeries(hs300, chartDates.value.length)
      chartMinDate.value = chartDates.value[0] || ''
      chartMaxDate.value = chartDates.value[chartDates.value.length - 1] || ''

      const initialStrategyDisplayData = getChartDisplayData(rebaseSeries(chartStrategyValues.value, 0))
      const initialBenchmarkDisplayData = getChartDisplayData(rebaseSeries(chartBenchmarkValues.value, 0))
      myChart = echarts.init(chartContainer.value, XKDN_ECHARTS_THEME_NAME)
      // const dateList = Array.from(
      //     { length: 100 },
      //     (_, i) => `2024-${Math.floor(i / 30) + 1}-${(i % 30) + 1}`
      // )
      // console.log(dateList)
      // const strategyData = dateList.map((_, i) => 1000 + i * 10 + Math.random() * 50)
      // console.log(strategyData)
      // const indexData = dateList.map((_, i) => 1000 + i * 5 + Math.random() * 100)
      const option = {
          backgroundColor: 'transparent',
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
          animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
          tooltip: {
              trigger: 'axis',
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
              formatter: (params: any) =>
                  formatEvilComparisonTooltip(params, {
                      isLogScale: chartScaleMode.value === 'log',
                      rebaseValue: CHART_REBASE_VALUE
                  })
          },
          grid: getChartGridOption(),
          legend: {
              data: ['动量策略', '沪深300'],
              ...EVIL_CHART_BASE_OPTIONS.legend,
              top: 2
          },
          xAxis: { type: 'category', boundaryGap: false, data: xAxis, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } }, axisLabel: { color: '#8fa3b8', fontSize: 11, hideOverlap: true, showMinLabel: true, showMaxLabel: true, formatter: formatChartDateAxisLabel } },
          yAxis: getChartYAxisOption(initialStrategyDisplayData, initialBenchmarkDisplayData),
          series: [
              {
                  name: '动量策略',
                  type: 'line',
                  data: initialStrategyDisplayData,
                  markLine: createStrategyLiveMarker(chartDates.value, '2026-01-10'),
                  ...createEvilStrategyLineVisual('#d99262'),
                  smooth: 0.2
              },
              {
                  name: '沪深300',
                  type: 'line',
                  data: initialBenchmarkDisplayData,
                  ...createEvilBenchmarkSeriesVisual('rgba(148, 163, 184, 0.72)'),
                  smooth: 0.2
              }
          ]
      }
      myChart.setOption(option)
      applyChartRange(0, chartDates.value.length - 1, false)
  }
</script>

<style scoped>
  /* =========================================
                                                 1. 全局与基础动画
                                                 ========================================= */
  :global(body),
  :global(html) {
      overflow-x: clip;
      padding: 0;
      margin: 0;
  }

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
      background: radial-gradient(circle at 15% 50%, #2b120a, transparent 40%),
          radial-gradient(circle at 85% 50%, #2b1a0a, transparent 40%), #121212;
      background-color: #121212;
      box-sizing: border-box;
  }

  .main-container {
      margin: 0 auto;
      width: 100%;
      max-width: var(--xk-page-max-width, 1200px);
      box-sizing: border-box;
  }

  /* =========================================
                                                 2. 页面头部 (Header)
                                                 ========================================= */
  .page-header {
      margin-bottom: 3rem;
      text-align: center;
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
      color: #d99262;
  }

  .main-title {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 0.5rem;
      font-size: 2.5rem;
      color: #fff;
      font-weight: 700;
      gap: 1rem;
  }

  .title-icon {
      font-size: 2.8rem;
      text-shadow: 0 0 15px #d99262;
  }

  .subtitle {
      font-size: 1.1rem;
      color: #b0c4de;
  }

  /* =========================================
                            3. 通用内容卡片 (Content Card)
                            ========================================= */
  .content-grid {
      display: grid;
      gap: 1.5rem;
  }

  .content-card {
      padding: 1.5rem 2rem;
      min-width: 0;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      backdrop-filter: blur(10px);
      animation: fadeInUp 0.5s ease-out forwards;
  }

  .content-card:hover {
      border-color: rgb(217 146 98 / 50%);
  }

  .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
      gap: 1rem;
  }

  .card-title {
      padding-left: 1rem;
      margin-top: 0;
      margin-bottom: 1rem;
      font-size: 1.4rem;
      color: #fff;
      font-weight: bold;
      border-left: 4px solid #d99262;
  }

  .card-title.no-margin {
      margin-bottom: 0;
  }

  .card-description {
      margin-bottom: 1rem;
      font-size: 0.95rem;
      color: #b0c4de;
      line-height: 1.7;
  }

  .idea-list {
      list-style-type: none;
      padding-left: 1.5rem;
      color: #b0c4de;
      line-height: 1.8;
  }

  .idea-list li {
      position: relative;
      margin-bottom: 0.5rem;
  }

  .idea-list li::before {
      position: absolute;
      left: -1.5rem;
      color: #d99262;
      content: '⚡ ';
      font-weight: bold;
  }

  /* =========================================
                                                 4. 动量监控卡片 (Monitor Card) - 核心修改区域
                                                 ========================================= */
  .monitor-card {
      background: linear-gradient(145deg, rgb(217 146 98 / 3%), rgb(255 255 255 / 5%));
  }

  /* --- 4.1 监控顶部标题栏 --- */
  .monitor-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      flex-wrap: wrap; /* 允许小屏幕换行 */
      gap: 0.8rem;
  }

  .premium-lock-card {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 280px;
      text-align: center;
      flex-direction: column;
  }

  .premium-lock-card .card-title {
      padding-left: 0;
      border-left: 0;
  }

  .premium-lock-icon {
      display: grid;
      margin-bottom: 1rem;
      width: 54px;
      height: 54px;
      font-size: 1.6rem;
      background: rgb(217 146 98 / 10%);
      border: 1px solid rgb(217 146 98 / 25%);
      border-radius: 50%;
      place-items: center;
  }

  .premium-lock-button {
      padding: 0.7rem 1.2rem;
      margin-top: 1rem;
      color: #fff;
      background: #d99262;
      border: 0;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
  }

  .premium-lock-button:hover {
      background: #ff7043;
  }

  /* 右侧元数据容器 (时间 + 标签) */
  .monitor-meta {
      display: flex;
      align-items: center;
      gap: 12px;
  }

  /* 信号更新时间 (灰色死时间) */
  .signal-time {
      font-size: 0.8rem;
      font-family: 'Roboto Mono', monospace;
      color: #8392a5;
      letter-spacing: 0.5px;
  }

  /* 策略信号标签 */
  .signal-tag {
      display: flex;
      align-items: center;
      padding: 0.2rem 0.6rem;
      font-size: 0.85rem;
      white-space: nowrap;
      color: #d99262;
      background: rgb(217 146 98 / 10%);
      border: 1px solid rgb(217 146 98 / 20%);
      border-radius: 4px;
      gap: 4px;
  }

  /* --- 4.2 市场状态提示条 --- */
  .regime-status-strip {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.85rem 1rem;
      margin-bottom: 1.25rem;
      background: rgb(0 0 0 / 20%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
      flex-wrap: wrap;
      gap: 0.75rem 1rem;
  }

  .regime-status-strip.is-high-vol {
      background: rgb(217 146 98 / 7%);
      border-color: rgb(217 146 98 / 24%);
  }

  .regime-status-strip.is-low-vol {
      background: rgb(0 188 212 / 7%);
      border-color: rgb(0 188 212 / 24%);
  }

  .regime-status-main {
      display: flex;
      align-items: center;
      flex: 1 1 360px;
      flex-wrap: wrap;
      gap: 0.65rem 0.85rem;
  }

  .regime-status-text {
      font-size: 0.86rem;
      color: #cfe4f7;
      line-height: 1.45;
  }

  .regime-status-meta {
      display: inline-flex;
      align-items: center;
      font-size: 0.82rem;
      white-space: nowrap;
      color: #8ea5ba;
      gap: 0.5rem;
  }

  .today-rebalance-pill {
      padding: 0.14rem 0.5rem;
      font-size: 0.75rem;
      font-weight: 700;
      color: #ffd7b5;
      background: rgb(217 146 98 / 22%);
      border: 1px solid rgb(217 146 98 / 45%);
      border-radius: 999px;
  }

  .regime-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.25rem 0.75rem;
      font-size: 0.88rem;
      font-weight: 700;
      border-radius: 999px;
      letter-spacing: 0.02em;
  }

  .regime-badge.high {
      color: #ffd7b5;
      background: rgb(217 146 98 / 22%);
      border: 1px solid rgb(217 146 98 / 45%);
  }

  .regime-badge.low {
      color: #b7f5ff;
      background: rgb(0 188 212 / 20%);
      border: 1px solid rgb(0 188 212 / 42%);
  }

  .calculator-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.85rem 1rem;
      margin-bottom: 0.65rem;
      background: rgb(0 0 0 / 24%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
      flex-wrap: wrap;
      gap: 0.75rem;
  }

  .calc-left {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.55rem;
  }

  .input-wrapper {
      display: inline-flex;
      align-items: center;
      padding: 0 0.65rem;
      height: 36px;
      background: rgb(15 23 36 / 85%);
      border: 1px solid rgb(217 146 98 / 38%);
      border-radius: 6px;
      gap: 0.35rem;
  }

  .currency-symbol {
      font-weight: 700;
      color: #d99262;
  }

  .compact-input {
      width: 170px;
      font-size: 0.9rem;
      font-family: 'Roboto Mono', monospace;
      color: #fff;
      background: transparent;
      border: 0;
      outline: none;
  }

  .preset-group {
      display: inline-flex;
      gap: 0.35rem;
  }

  .preset-btn {
      padding: 0 0.6rem;
      height: 34px;
      font-size: 0.8rem;
      color: #b0c4de;
      background: rgb(255 255 255 / 6%);
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 6px;
      cursor: pointer;
  }

  .preset-btn:hover,
  .preset-btn.active {
      color: #ffd7b5;
      background: rgb(217 146 98 / 20%);
      border-color: rgb(217 146 98 / 45%);
  }

  .calc-btn-compact {
      padding: 0 0.95rem;
      height: 36px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #fff;
      background: #d99262;
      border: 1px solid #d99262;
      border-radius: 6px;
      cursor: pointer;
  }

  .calc-btn-compact:hover {
      opacity: 0.92;
  }

  .calc-btn-compact.outline {
      color: #b0c4de;
      background: transparent;
      border-color: rgb(255 255 255 / 20%);
  }

  .calc-right-group {
      display: flex;
      align-items: center;
  }

  .stats-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
  }

  .summary-tag {
      display: inline-flex;
      align-items: baseline;
      padding: 0.3rem 0.65rem;
      background: rgb(255 255 255 / 4%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 6px;
      gap: 0.4rem;
  }

  .summary-tag .label {
      font-size: 0.78rem;
      color: #8ea5ba;
  }

  .summary-tag .value {
      font-size: 0.92rem;
      font-family: 'Roboto Mono', monospace;
      color: #fff;
      font-weight: 700;
  }

  .summary-tag .value.highlight {
      color: #ffd7b5;
  }

  .summary-tag .value.warn {
      color: #f59e0b;
  }

  .calculator-hint {
      margin: 0 0 0.9rem;
      font-size: 0.8rem;
      color: #8ea5ba;
  }

  .holdings-table th.calc-col-head {
      color: #ffd7b5;
  }

  .price-col {
      font-family: 'Roboto Mono', monospace;
      color: #e2e8f0;
  }

  .calc-col-cell {
      font-family: 'Roboto Mono', monospace;
  }

  .calc-lots {
      display: inline-block;
      margin-right: 0.45rem;
      font-weight: 700;
      color: #ffd7b5;
  }

  .calc-shares {
      font-size: 0.8rem;
      color: #8ea5ba;
  }

  .calc-val {
      color: #e2e8f0;
      font-weight: 600;
  }

  .empty-table-cell {
      text-align: center;
      color: #8ea5ba;
  }

  .rebalance-section {
      padding-top: 1.25rem;
      margin-top: 1.5rem;
      border-top: 1px solid rgb(255 255 255 / 8%);
  }

  .rebalance-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 0.85rem;
  }

  .sub-title.no-margin {
      margin: 0;
  }

  .rebalance-meta {
      font-size: 0.82rem;
      color: #8ea5ba;
  }

  .rebalance-reweight-note {
      padding: 0.65rem 0.9rem;
      margin: 0 0 0.85rem;
      font-size: 0.85rem;
      color: #ffd7b5;
      background: rgb(217 146 98 / 10%);
      border: 1px solid rgb(217 146 98 / 28%);
      border-radius: 6px;
  }

  .adjustments-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
  }

  .adjustment-block {
      padding: 1rem;
      background: rgb(0 0 0 / 20%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
  }

  .adjustment-title {
      margin: 0 0 0.7rem;
      font-size: 0.92rem;
      font-weight: 700;
  }

  .adjustment-title.sell {
      color: #6ee7b7;
  }

  .adjustment-title.buy {
      color: #ffd7b5;
  }

  .adjustment-list {
      display: flex;
      padding: 0;
      margin: 0;
      list-style: none;
      flex-direction: column;
      gap: 0.5rem;
  }

  .adjustment-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0.7rem;
      background: rgb(255 255 255 / 4%);
      border-radius: 6px;
      gap: 0.5rem;
  }

  .adjustment-item .item-left {
      display: flex;
      align-items: baseline;
      gap: 0.45rem;
      min-width: 0;
  }

  .adjustment-item .stock-name {
      font-size: 0.9rem;
      color: #fff;
      font-weight: 600;
  }

  .adjustment-item .code-tiny {
      font-size: 0.78rem;
      font-family: 'Roboto Mono', monospace;
      color: #8ea5ba;
  }

  .action-badge {
      flex-shrink: 0;
      padding: 0.16rem 0.5rem;
      font-size: 0.78rem;
      font-weight: 600;
      border-radius: 4px;
  }

  .action-badge.sell {
      color: #a7f3d0;
      background: rgb(0 196 151 / 16%);
      border: 1px solid rgb(0 196 151 / 35%);
  }

  .action-badge.buy {
      color: #ffd7b5;
      background: rgb(217 146 98 / 22%);
      border: 1px solid rgb(217 146 98 / 45%);
  }

  .adjustment-item-empty {
      font-size: 0.85rem;
      color: #8392a5;
  }

  .status-badge {
      display: inline-block;
      padding: 0.18rem 0.55rem;
      font-size: 0.78rem;
      font-weight: 600;
      white-space: nowrap;
      border-radius: 4px;
  }

  .status-badge.is-holding {
      color: #ffd7b5;
      background: rgb(217 146 98 / 24%);
      border: 1px solid rgb(217 146 98 / 45%);
  }

  .status-badge.is-watch {
      color: #8392a5;
      background: rgb(255 255 255 / 6%);
  }

  /* --- 4.3 数据区域头部 --- */
  .data-section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      flex-wrap: wrap;
      gap: 0.5rem;
  }

  .section-title {
      display: flex;
      align-items: center;
      font-size: 1rem;
      color: #fff;
      font-weight: bold;
      gap: 0.5rem;
  }

  .desc-text {
      font-size: 0.8rem;
      color: #8392a5;
      font-weight: normal;
  }

  /* =========================================
                                                 5. 表格与排名 (Tables)
                                                 ========================================= */
  .table-container {
      overflow-x: auto;
      margin-bottom: 1rem;
      width: 100%;
      border-radius: 8px;
      -webkit-overflow-scrolling: touch;
  }

  .table-container::-webkit-scrollbar {
      height: 6px;
  }

  .table-container::-webkit-scrollbar-thumb {
      background: #d99262;
      border-radius: 3px;
  }

  .table-container::-webkit-scrollbar-track {
      background: rgb(255 255 255 / 5%);
  }

  .momentum-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 600px;
  }

  .momentum-table th,
  .momentum-table td {
      padding: 1rem;
      font-size: 0.95rem;
      text-align: left;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .momentum-table th {
      white-space: nowrap;
      color: #fff;
      font-weight: bold;
      border-bottom: 2px solid rgb(255 255 255 / 10%);
  }

  .momentum-table td {
      color: #b0c4de;
  }

  .active-row {
      background: rgb(217 146 98 / 5%);
  }

  .active-row td {
      color: #fff;
      font-weight: 700;
  }

  .growth-col {
      font-family: 'Roboto Mono', monospace;
      font-weight: bold;
  }

  .code-col {
      font-family: 'Roboto Mono', monospace;
      opacity: 0.7;
  }

  .index-col {
      font-size: 0.9rem;
      color: #8392a5;
  }

  /* =========================================
                                                 6. 图表与统计 (Charts & Stats)
                                                 ========================================= */
  .echart-container {
      margin-top: 1rem;
      width: 100%;
      height: 350px;
  }

  .stats-bar {
      display: grid;
      padding: 1rem;
      margin-top: 1rem;
      text-align: center;
      background: rgb(0 0 0 / 20%);
      border-radius: 8px;
      grid-template-columns: repeat(5, 1fr);
      gap: 1rem;
  }

  .stat-label {
      margin-bottom: 0.3rem;
      font-size: 0.8rem;
      color: #8392a5;
  }

  .stat-value {
      font-size: 1.1rem;
      font-weight: bold;
      color: #fff;
  }

  .stat-value.highlight {
      color: #d99262;
  }

  .stat-value.negative {
      color: #00c497;
  }

  /* =========================================
                                                 7. 热力图 (Heatmap)
                                                 ========================================= */
  .heatmap-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      min-width: 800px;
  }

  .heatmap-table th {
      padding: 0.8rem 0.2rem;
      font-size: 0.85rem;
      white-space: nowrap;
      color: #fff;
      border: 1px solid rgb(255 255 255 / 10%);
  }

  .heatmap-table td {
      padding: 0.6rem 0.2rem;
      font-size: 0.85rem;
      text-align: center;
      border: 1px solid rgb(255 255 255 / 10%);
  }

  .heatmap-table td.cell-val {
      padding: 0;
  }

  .month-return-button {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0.6rem 0.2rem;
      width: 100%;
      min-height: 100%;
      font: inherit;
      color: inherit;
      background: transparent;
      border: 0;
      cursor: pointer;
  }

  .month-return-button:hover,
  .month-return-button:focus-visible {
      color: #fff;
      background: rgb(255 255 255 / 14%);
      outline: none;
  }

  .year-col {
      font-weight: bold;
      background: rgb(255 255 255 / 2%);
  }

  .year-total {
      font-weight: bold;
      color: #fff;
  }

  /* =========================================
                                                 8. 风险分析 (Risk Analysis)
                                                 ========================================= */
  .risk-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;
      margin-bottom: 2rem;
  }

  .risk-box {
      padding: 1.5rem 1rem;
      text-align: center;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 5%);
      border-radius: 8px;
  }

  .risk-label {
      margin-bottom: 0.5rem;
      font-size: 0.85rem;
      color: #8392a5;
  }

  .risk-main-val {
      margin-bottom: 0.3rem;
      font-size: 1.4rem;
      color: #d99262;
      font-weight: bold;
  }

  .risk-sub-val {
      font-size: 0.8rem;
      color: #b0c4de;
  }

  .dist-table-container {
      margin-bottom: 1.5rem;
  }

  .dist-table-inner {
      min-width: 600px;
  }

  .dist-header-row,
  .dist-bar-row,
  .dist-label-row {
      display: flex;
      width: 100%;
  }

  .dist-col {
      padding: 0.5rem;
      font-size: 0.8rem;
      text-align: center;
      color: #8392a5;
      flex: 1;
      border-right: 1px solid rgb(255 255 255 / 5%);
  }

  .dist-col:last-child {
      border-right: none;
  }

  .dist-bar-row {
      align-items: center;
      height: 40px;
      background: rgb(0 0 0 / 20%);
  }

  .dist-block.teal-theme {
      padding: 0.3rem 0;
      color: #fff;
      background: linear-gradient(145deg, #438a83, #24e3cd);
      border-radius: 4px;
      box-shadow: 0 2px 5px rgb(0 0 0 / 20%);
      text-shadow: 0 1px 1px rgb(0 0 0 / 20%);
      font-weight: bold;
  }

  .dist-header-row .dist-col {
      border-bottom: 1px solid rgb(255 255 255 / 5%);
      background: rgb(255 255 255 / 2%);
  }

  .sub-title {
      margin-bottom: 1.2rem;
      font-size: 1.1rem;
      color: #fff;
      font-weight: bold;
  }

  .risk-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 700px;
  }

  .risk-table th {
      padding: 0.8rem;
      text-align: center;
      white-space: nowrap;
      color: #fff;
      background: rgb(0 0 0 / 20%);
      border: 1px solid rgb(255 255 255 / 10%);
      font-weight: bold;
  }

  .risk-table td {
      padding: 0.8rem;
      font-size: 0.9rem;
      text-align: center;
      white-space: nowrap;
      color: #b0c4de;
      border: 1px solid rgb(255 255 255 / 10%);
  }

  /* =========================================
                                                 9. FAQ 与 辅助样式
                                                 ========================================= */
  .faq-container {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
  }

  .faq-item {
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .faq-item:last-child {
      border-bottom: none;
  }

  .faq-question {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 0;
      width: 100%;
      font-size: 1rem;
      text-align: left;
      color: #fff;
      background: none;
      border: none;
      cursor: pointer;
  }

  .faq-icon {
      font-size: 1.5rem;
      color: #d99262;
      transition: transform 0.3s ease;
      font-weight: bold;
  }

  .faq-icon.is-open {
      transform: rotate(45deg);
  }

  .faq-answer {
      padding-bottom: 1rem;
      color: #b0c4de;
      line-height: 1.7;
  }

  .text-red {
      color: #ff5722 !important;
  }

  .text-green {
      color: #00c497 !important;
  }

  /* =========================================
                                                 10. 移动端/响应式适配 (Responsive)
                                                 ========================================= */

  /* 手机 (<= 768px) */
  @media (max-width: 768px) {
      .table-container {
          -webkit-mask-image: linear-gradient(
              to right,
              transparent,
              black 15px,
              black 95%,
              transparent
          );
          mask-image: linear-gradient(to right, transparent, black 15px, black 95%, transparent);
      }

      .page-wrapper {
          width: 100%;
          box-sizing: border-box;
      }

      /* 头部适配 */
      .page-header {
          margin-bottom: 2rem;
      }

      .main-title {
          font-size: 2rem;
          gap: 0.8rem;
      }

      .subtitle {
          font-size: 0.95rem;
      }

      /* 卡片间距 */
      .content-card {
          padding: 1.25rem 1rem;
      }

      /* --- 核心修复：监控头部移动端适配 --- */
      .monitor-header {
          align-items: flex-start;
      }

      .monitor-meta {
          justify-content: flex-end;
          padding-top: 0.5rem;
          width: 100%; /* 占满整行 */
          border-top: 1px solid rgb(255 255 255 / 5%); /* 淡淡的分隔线，美观 */
      }

      .signal-time {
          font-size: 0.75rem;
      }

      .regime-status-strip {
          align-items: flex-start;
          flex-direction: column;
      }

      /* 实时数据头部两行显示 */
      .data-section-header {
          flex-direction: column;
          align-items: flex-start;
      }

      .data-section-header .strategy-update-badge { align-self: flex-end; }

      /* 统计条改为 2x2 */
      .stats-bar {
          grid-template-columns: repeat(2, 1fr);
          padding: 0.8rem;
      }

      /* 风险数据单列 */
      .risk-summary-grid {
          grid-template-columns: 1fr;
          gap: 1rem;
      }

      .card-header-row {
          align-items: flex-start;
          flex-direction: column;
      }

      .risk-box {
          display: flex;
          align-items: center;
          padding: 1.2rem;
          flex-direction: column;
      }

      .faq-question {
          font-size: 0.95rem;
      }

      .adjustments-grid {
          grid-template-columns: 1fr;
      }

      .compact-input {
          width: 145px;
      }

      .momentum-table,
      .heatmap-table,
      .risk-table,
      .dist-table-inner {
          font-size: 0.85rem;
      }
  }

  .chart-title-row {
      display: flex;
      align-items: center;
      gap: 0.75rem;
  }



  @media (min-width: 769px) {
      .nav-chart-header {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto auto;
          column-gap: 0.75rem;
      }

      .nav-chart-header .chart-title-row {
          display: contents;
      }
  }

  @media (max-width: 768px) {
      .nav-chart-header .chart-title-row {
          justify-content: space-between;
          width: 100%;
          gap: 0.5rem;
      }

      .nav-chart-header .chart-title-row .card-title {
          padding-left: 0.65rem;
          margin-bottom: 0;
          font-size: 1.08rem;
          white-space: nowrap;
      }

      .nav-chart-header .chart-scale-toggle {
          flex: 0 0 auto;
      }

      .nav-chart-header .chart-scale-button {
          padding: 0 0.5rem;
          font-size: 0.78rem;
      }

      .nav-chart-header + .echart-container {
          height: 300px;
      }
  }
</style>

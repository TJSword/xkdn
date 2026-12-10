<template>
  <div class="page-wrapper">
    <main class="main-container">
      <!-- 策略中心已统一展示标题，暂时保留原页头供恢复。
      <div class="page-header">
        <router-link to="/home" class="back-button">
          ← 返回主页
        </router-link>

        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="rights" />
          含权策略
        </h1>
        <p class="subtitle">
          用可转债配售价值重新衡量正股，寻找含权更高、权利更便宜的阶段性机会。
        </p>
      </div>
      -->

      <StrategyLoading
        v-if="isLoading"
        title="正在同步含权策略"
        description="读取动态含权量、持仓与回测资料"
        monogram="RX"
        icon-type="rights"
        :steps="['含权排序', '组合持仓', '风险收益']"
      />

      <div v-else class="content-grid">
        <div class="strategy-intro-grid">
          <div class="content-card">
            <h2 class="card-title">策略简介</h2>
            <p class="card-description">
              含权策略围绕可转债发行前的正股机会展开，用量化方式寻找单位股价中嵌入更多配债价值的股票。策略以事件驱动和权利价值重估为基础，按照动态含权量对候选标的进行排序，选择排名靠前的 5 只股票等权持有，并在每个交易日更新行情。常规调仓安排在每周四；若持仓股到达股权登记日，则会生成临时调出建议。
            </p>
            <div class="strategy-facts-grid" aria-label="策略要素速览">
              <div class="strategy-fact-item">
                <span>配置标的</span>
                <strong>拟发行可转债的正股</strong>
              </div>
              <div class="strategy-fact-item">
                <span>持仓结构</span>
                <strong>动态含权前 5 只 · 等权分散</strong>
              </div>
              <div class="strategy-fact-item">
                <span>调仓节奏</span>
                <strong>周四 14:40 常规 · 登记日临时调出</strong>
              </div>
              <div class="strategy-fact-item">
                <span>参与提示</span>
                <strong>可能涉及创业板 / 科创板权限</strong>
              </div>
            </div>
          </div>

          <div class="content-card">
            <h2 class="card-title">组合思想</h2>
            <p class="card-description">
              本策略将“未来可配债权利”视为正股价格里会被市场逐步重估的隐含价值，不依赖对单只股票短期涨跌的主观判断，而是系统化捕捉权利价值重估过程：
            </p>
            <ul class="idea-list">
              <li><b>百元含权定价：</b>当发债确定性提高后，百元含权量越高的正股，单位股价中嵌入的转债配售价值越丰厚。</li>
              <li><b>事件催化关注：</b>配债权利越便宜、临近发行的标的，越容易吸引抢权资金与套利资金提前布局。</li>
              <li><b>分散与低换手纪律：</b>坚持 Top5 等权分散个股与事件落空风险，交易日跟踪检查、持仓不变则不操作以减少无效换手。</li>
            </ul>
          </div>
        </div>

        <div v-if="canViewPremiumContent" class="content-card">
          <div class="card-header-row holdings-header">
            <h2 class="card-title">最新持仓与调仓建议</h2>
            <div class="holdings-actions">
              <StrategyUpdateBadge accent="var(--rights-theme)" :stale="realtimeStale && realtimeRows.length > 0">
                数据更新：{{ latestPortfolioTimeText }}
              </StrategyUpdateBadge>
              <button v-if="canForceRefresh" class="icon-refresh-button" title="查看实时含权排名前10名" aria-label="查看实时含权排名前10名" @click="openRanking">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7M3 20h18" /></svg>
              </button>
              <button
                v-if="canForceRefresh"
                class="icon-refresh-button"
                :class="{ spinning: isRealtimeRefreshing }"
                :disabled="isRealtimeRefreshing"
                title="刷新含权策略数据"
                aria-label="刷新含权策略数据"
                @click="loadRealtime(true)"
              >
                ↻
              </button>
            </div>
          </div>
          <p class="card-description">
            {{ latestPortfolioDescription }}
          </p>
          <div v-if="latestPortfolioRows.length" class="table-wrapper">
            <table class="portfolio-table">
              <thead>
                <tr>
                  <th>代码</th>
                  <th>名称</th>
                  <th>价格</th>
                  <th>每股配售额</th>
                  <th :aria-sort="rightsSortDirection === 'desc' ? 'descending' : 'ascending'">
                    <button class="rights-sort-button" type="button" :aria-label="rightsSortDirection === 'desc' ? '动态含权量当前降序，点击升序排列' : '动态含权量当前升序，点击降序排列'" @click="rightsSortDirection = rightsSortDirection === 'desc' ? 'asc' : 'desc'">动态含权量 <span aria-hidden="true">{{ rightsSortDirection === 'desc' ? '↓' : '↑' }}</span></button>
                  </th>
                  <th>权重</th>
                  <th>股权登记日</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in sortedPortfolioRows" :key="`${row.code}-${row.bondName}`">
                  <td>{{ row.code }}</td>
                  <td>{{ row.name }}</td>
                  <td>{{ formatNumber(row.price, 2) }}</td>
                  <td>{{ formatNumber(row.ration, 3) }}</td>
                  <td class="text-red">{{ formatNumber(row.dynamicRights, 2) }}</td>
                  <td>{{ row.weight }}</td>
                  <td :class="['record-date-cell', { 'is-imminent': getRecordDateStatus(row.recordDate) }]">
                    <span>{{ formatRecordDate(row.recordDate) }}</span>
                    <small v-if="getRecordDateStatus(row.recordDate)">{{ getRecordDateStatus(row.recordDate) }}</small>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="empty-state">暂无最新组合数据。</div>
          <section class="rotation-watch" aria-labelledby="rotation-watch-title">
            <div class="rotation-watch-header">
              <div>
                <h3 id="rotation-watch-title" class="rotation-watch-title">未来轮入观察</h3>
                <p class="rotation-watch-description">展示当前持仓之外、值得持续关注的候选标的。</p>
              </div>
              <span class="rotation-watch-badge">观察中</span>
            </div>
            <div v-if="rotationWatchRows.length" class="rotation-candidate-grid">
              <article v-for="row in rotationWatchRows" :key="row.stockCode" class="rotation-candidate-card">
                <div class="rotation-candidate-card-header">
                  <span class="rotation-candidate-label">候选标的</span>
                  <span class="rotation-candidate-status">观察中</span>
                </div>
                <div class="rotation-candidate-security">
                  <strong>{{ row.stockName }}</strong>
                  <span>{{ row.stockCode }}</span>
                </div>
                <div class="rotation-candidate-data-grid">
                  <div>
                    <span>最新价</span>
                    <strong>{{ formatNumber(row.latestPrice, 2) }}</strong>
                  </div>
                  <div>
                    <span>动态含权量</span>
                    <strong class="text-red">{{ formatNumber(row.dynamicRights, 2) }}</strong>
                  </div>
                  <div>
                    <span>当前排名</span>
                    <strong>{{ row.currentRank ? `第 ${row.currentRank} 名` : '—' }}</strong>
                  </div>
                </div>
              </article>
            </div>
            <div v-else class="rotation-watch-empty">本周观察名单将在下一次策略刷新后展示。</div>
            <p class="rotation-watch-note">候选标的不计入当前持仓，不构成即时调仓建议。</p>
          </section>
          <template v-if="realtimeRows.length">
            <h3 class="card-subtitle">组合调仓指引</h3>
            <div class="adjustments-grid">
              <div class="adjustment-block">
                <h4 class="adjustment-title sell">↓ 建议调出</h4>
                <ul class="adjustment-list">
                  <li v-for="row in realtimeAdjustments.sells" :key="`sell-${row.stockCode}`" class="adjustment-item">
                    <span class="adjustment-security">
                      {{ row.stockName }} ({{ row.stockCode }})
                      <small>{{ row.reason }}</small>
                    </span>
                    <span class="action-badge sell">调出</span>
                  </li>
                  <li v-if="realtimeAdjustments.sells.length === 0" class="adjustment-item-empty">今日无调出建议</li>
                </ul>
              </div>
              <div class="adjustment-block">
                <h4 class="adjustment-title buy">↑ 建议调入</h4>
                <ul class="adjustment-list">
                  <li v-for="row in realtimeAdjustments.buys" :key="`buy-${row.stockCode}`" class="adjustment-item">
                    <span class="adjustment-security">
                      {{ row.stockName }} ({{ row.stockCode }})
                      <small>{{ row.reason }}</small>
                    </span>
                    <span class="action-badge buy">调入</span>
                  </li>
                  <li v-if="realtimeAdjustments.buys.length === 0" class="adjustment-item-empty">今日无调入建议</li>
                </ul>
              </div>
            </div>
          </template>
        </div>
        <StrategyPremiumLock
          v-else
          title="最新持仓与调仓建议"
          description="最新持仓、动态含权量及调入调出建议属于会员内容，开通后可查看完整操作指引。"
          accent="#8f97d8"
          :highlights="['前 5 高含权正股持仓', '周四 14:40 与登记日预警', '实时排名与分时换仓对比']"
          :preview-columns="['股票名称', '动态含权量', '当前排名', '登记日', '操作']"
        />

        <div class="content-card">
          <div class="card-header-row nav-chart-header">
            <div class="chart-title-row">
              <h2 class="card-title">含权策略 vs 沪深300</h2>
              <div class="chart-scale-toggle" aria-label="净值坐标类型">
                <button type="button" :class="['chart-scale-button', { active: chartScaleMode === 'value' }]" :aria-pressed="chartScaleMode === 'value'" @click="chartScaleMode = 'value'">线性</button>
                <button type="button" :class="['chart-scale-button', { active: chartScaleMode === 'log' }]" :aria-pressed="chartScaleMode === 'log'" @click="chartScaleMode = 'log'">对数</button>
              </div>
            </div>
            <ChartDateRangePicker
              v-model:start="dateRangeStart"
              v-model:end="dateRangeEnd"
              :min-date="chartMinDate"
              :max-date="chartMaxDate"
              accent="#8f97d8"
              @apply="applyDateRangeSelection"
            />
          </div>
          <v-chart class="echart-container" :option="navChartOption" autoresize />
          <div class="stats-bar">
            <div class="stat-item">
              <div class="stat-label">累计收益</div>
              <div class="stat-value-small highlight">{{ strategyStats.totalReturn }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">年化收益</div>
              <div class="stat-value-small">{{ strategyStats.annualizedReturn }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">波动率</div>
              <div class="stat-value-small">{{ strategyStats.volatility }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">夏普比率</div>
              <div class="stat-value-small">{{ strategyStats.sharpe }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">最大回撤</div>
              <div class="stat-value-small negative">{{ strategyStats.maxDrawdown }}%</div>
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
                  <th v-for="month in monthLabels" :key="month">{{ month }}</th>
                  <th>年度</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in monthlyRows" :key="row.year">
                  <td class="year-col">{{ row.year }}</td>
                  <td v-for="(month, index) in monthLabels" :key="month" :style="getHeatmapStyle(row.months[index])" class="cell-val">
                    <button
                      v-if="row.months[index] !== null"
                      class="month-return-button"
                      type="button"
                      :aria-label="`查看 ${row.year} 年 ${index + 1} 月每日涨跌`"
                      @click="openMonthlyCalendar(row.year, index + 1, row.months[index] as string)"
                    >
                      {{ row.months[index] }}%
                    </button>
                  </td>
                  <td :style="getHeatmapStyle(row.total)" class="year-total">{{ row.total }}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">深度风险分析</h2>

          <div class="risk-summary-grid">
            <div class="risk-box">
              <div class="risk-label">卡玛比率 (Calmar)</div>
              <div class="risk-main-val">{{ strategyStats.calmar }}</div>
              <div class="risk-sub-val">年化收益 / 最大回撤</div>
            </div>
            <div class="risk-box">
              <div class="risk-label">盈利 / 总月份</div>
              <div class="risk-main-val">{{ monthlySummary.profitableMonths }} / {{ monthlySummary.totalMonths }}</div>
              <div class="risk-sub-val">月度胜率: {{ monthlySummary.winRate }}%</div>
            </div>
            <div class="risk-box">
              <div class="risk-label">索提诺比率</div>
              <div class="risk-main-val">{{ sortinoRatio }}</div>
              <div class="risk-sub-val">衡量策略的下行风险调整收益</div>
            </div>
          </div>

          <h3 class="risk-sub-title">回撤深度分布（频率统计）</h3>
          <div class="table-container dist-table-container">
            <div class="dist-table-inner">
              <div class="dist-header-row">
                <div v-for="item in drawdownDistribution" :key="item.range" class="dist-col">{{ item.range }}</div>
              </div>
              <div class="dist-bar-row">
                <div v-for="item in drawdownDistribution" :key="item.range" class="dist-col">
                  <div class="dist-block rights-theme" :style="{ opacity: item.count > 0 ? 1 : 0.6 }">
                    {{ item.count }}
                  </div>
                </div>
              </div>
              <div class="dist-label-row">
                <div class="dist-col">次数</div>
              </div>
            </div>
          </div>

          <h3 class="risk-sub-title risk-detail-title">历史重大回撤明细 (Top 10)</h3>
          <div class="table-container risk-table-container">
            <table class="risk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>开始日期</th>
                  <th>谷底日期</th>
                  <th>修复日期</th>
                  <th>最大回撤</th>
                  <th>回撤期(天)</th>
                  <th>修复期(天)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in drawdownRows" :key="`${row.startDate}-${row.troughDate}`">
                  <td>{{ index + 1 }}</td>
                  <td>{{ row.startDate }}</td>
                  <td>{{ row.troughDate }}</td>
                  <td>{{ row.endDate }}</td>
                  <td class="negative">{{ row.drawdown }}%</td>
                  <td>{{ row.ddDays }}</td>
                  <td>{{ row.fixDays }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">常见问题 (FAQ)</h2>
          <div class="faq-container">
            <div v-for="(item, index) in faqList" :key="item.question" class="faq-item">
              <button class="faq-question" @click="toggleFaq(index)">
                <span>{{ item.question }}</span>
                <span :class="['faq-icon', { 'is-open': openFaqIndex === index }]">+</span>
              </button>
              <div v-if="openFaqIndex === index" class="faq-answer">
                <p>{{ item.answer }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <el-dialog v-if="canForceRefresh" v-model="rankingVisible" class="rights-ranking-dialog" title="实时含权排名 · 前10名" width="min(960px, 94vw)" align-center append-to-body>
        <div class="ranking-toolbar"><span>{{ rankingUpdatedAt ? '查询时间：' + new Date(rankingUpdatedAt).toLocaleString('zh-CN', { hour12: false }) : '尚未获取排名' }} · 持仓截至 {{ rankingHoldingsDate || '暂无正式快照' }}</span><div><el-button :disabled="comparisonStocks.length < 2 || rankingLoading" @click="openComparison">分时对比</el-button><el-button :loading="rankingLoading" @click="loadRanking">刷新排名</el-button></div></div>
        <p v-if="rankingError" role="alert" class="text-red">{{ rankingError }}{{ rankingRows.length ? '，当前保留上次查询结果。' : '' }}</p>
        <div v-if="rankingRows.length" v-loading="rankingLoading" class="table-wrapper ranking-table-wrapper">
          <table class="portfolio-table ranking-table">
            <thead><tr><th>排名</th><th>代码</th><th>名称</th><th>最新价</th><th>当日涨跌幅</th><th>动态含权量</th><th>当前状态</th></tr></thead>
            <tbody><tr v-for="row in rankingRows" :key="row.stockCode + row.bondName" :class="{ 'ranking-held': row.isHolding }"><td>{{ row.currentRank }}</td><td>{{ row.stockCode }}</td><td>{{ row.stockName }}</td><td>{{ formatNumber(row.latestPrice, 2) }}<small v-if="row.source === 'jisilu'" title="未取得完整实时行情，使用集思录可用字段"> *</small></td><td><span :class="{ 'text-red': (row.changePct ?? 0) > 0, 'text-green': (row.changePct ?? 0) < 0 }">{{ formatChangePct(row.changePct) }}</span></td><td>{{ formatNumber(row.dynamicRights, 2) }}</td><td><span class="ranking-status-badge" :class="{ 'ranking-holding-badge': row.isHolding }">{{ row.isHolding ? '持仓中' : '候选' }}</span></td></tr></tbody>
          </table>
        </div>
        <StrategyLoading
          v-else-if="rankingLoading"
          mode="panel"
          icon-type="rights"
          title="正在加载实时含权排名"
          description="计算动态含权量与前 10 名排序"
        />
        <p v-else-if="!rankingError">暂无可用排名。</p>
        <p v-if="rankingOutsideHoldings.length">未进入当前前10名的持仓：{{ rankingOutsideHoldings.map(row => row.stockName + ' ' + row.stockCode).join('、') }}。正式持仓保持不变。</p>
      </el-dialog>
      <el-dialog v-if="canForceRefresh" v-model="comparisonVisible" class="rights-ranking-dialog" title="换仓分时对比" width="min(1100px, 94vw)" align-center append-to-body destroy-on-close>
        <RightsIntradayComparison v-if="comparisonVisible" :stocks="comparisonStocks" :initial-pairs="initialComparisonPairs" />
      </el-dialog>
      <MonthlyReturnCalendarModal
        :calendar="selectedMonthlyCalendar"
        :has-previous="!!previousCalendarMonth"
        :has-next="!!nextCalendarMonth"
        accent="#8f97d8"
        @close="closeMonthlyCalendar"
        @navigate="goToAdjacentCalendarMonth"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
  import { computed, inject, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import ChartDateRangePicker from '@/components/ChartDateRangePicker.vue'
  import StrategyUpdateBadge from '@/components/StrategyUpdateBadge.vue'
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import { alignHs300Closes, loadHs300Daily } from '@/services/hs300Benchmark'
  import MonthlyReturnCalendarModal from '@/components/MonthlyReturnCalendarModal.vue'
  import RightsIntradayComparison from '@/components/RightsIntradayComparison.vue'
  import { suggestComparisonPairs } from '@/services/rightsIntraday'
  import type { ComparisonContext } from '@/services/rightsIntraday'
  import { useMonthlyReturnCalendar } from '@/composables/useMonthlyReturnCalendar'
  import { useUserStore } from '@/store/user'
  import { use } from 'echarts/core'
  import { CanvasRenderer } from 'echarts/renderers'
  import { LineChart } from 'echarts/charts'
  import { GridComponent, LegendComponent, TooltipComponent, MarkLineComponent } from 'echarts/components'
  import VChart from 'vue-echarts'
  import { createStrategyLiveMarker } from '@/utils/strategyLiveMarker'
  import {
      calculateDrawdownAnalysis,
      calculateMonthlyReturns,
      calculateMonthlySummary,
      calculateSortinoRatio,
      calculateStats,
      formatBacktestPeriod,
      prepareStrategySeries,
      includeInitialReturn
  } from '@/utils/strategyMetrics'
  import type {
      DrawdownDistributionItem,
      DrawdownEvent,
      MonthlyReturnRow,
      MonthlySummary,
      StrategyStats
  } from '@/utils/strategyMetrics'

  use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent, MarkLineComponent])

  interface RightsStrategyData {
      dateList: string[]
      strategyData: number[]
      dailyReturn?: number[]
  }

  interface RealtimeRow {
      stockCode: string
      stockName: string
      bondCode: string
      bondName: string
      progress: string
      progressDate: string
      recordDate: string
      latestPrice: number | null
      changePct?: number | null
      totalShares: number | null
      ration: number | null
      dynamicRights: number | null
      currentRank?: number | null
      weight?: number
      reason?: string
  }

  interface RealtimeAdjustments {
      buys: RealtimeRow[]
      sells: RealtimeRow[]
      unchanged: RealtimeRow[]
  }

  interface PortfolioDisplayRow {
      code: string
      name: string
      bondName: string
      price: number | string | null
      ration: number | string | null
      dynamicRights: number | string | null
      weight: string
      recordDate: string
  }

  const router = useRouter()
  const userStore: any = useUserStore()
  const showMessage: any = inject('showMessage')

  const isLoading = ref(true)
  const strategyData = ref<RightsStrategyData>({ dateList: [], strategyData: [] })
  const benchmarkCloses = ref<number[]>([])
  const strategySeries = ref({ dates: [] as string[], values: [] as number[] })
  const strategyStats = ref<StrategyStats>({
      totalReturn: '0.00',
      annualizedReturn: '0.00',
      volatility: '0.00',
      sharpe: '0.000',
      maxDrawdown: '0.00',
      calmar: '0.000'
  })
  const monthlyRows = ref<MonthlyReturnRow[]>([])
  const drawdownRows = ref<DrawdownEvent[]>([])
  const drawdownDistribution = ref<DrawdownDistributionItem[]>([])
  const monthlySummary = ref<MonthlySummary>({
      profitableMonths: 0,
      totalMonths: 0,
      winRate: '0.0'
  })
  const sortinoRatio = ref('0.000')
  const dateRangeStart = ref('')
  const dateRangeEnd = ref('')
  const chartMinDate = ref('')
  const chartMaxDate = ref('')
  type ChartScaleMode = 'value' | 'log'
  const chartScaleMode = ref<ChartScaleMode>('value')
  const chartIsCompact = ref(window.innerWidth <= 480)
  const selectedStartIndex = ref(0)
  const selectedEndIndex = ref(0)

  const realtimeRows = ref<RealtimeRow[]>([])
  const rotationWatchRows = ref<RealtimeRow[]>([])
  const realtimeUpdatedAt = ref('')
  const realtimeTradeDate = ref('')
  const realtimePreviousTradeDate = ref('')
  const realtimeChanged = ref(false)
  const realtimeRebalanced = ref(false)
  const realtimeAdjustments = ref<RealtimeAdjustments>({ buys: [], sells: [], unchanged: [] })
  const isRealtimeRefreshing = ref(false)
  const rankingVisible = ref(false)
  const comparisonVisible = ref(false)
  const initialComparisonPairs = ref<Array<{ sell: string; buy: string }>>([])
  async function openComparison() {
      await loadRanking()
      if (rankingError.value) return
      initialComparisonPairs.value = suggestComparisonPairs(rankingRows.value, rankingComparisonContext.value)
      comparisonVisible.value = true
  }
  const comparisonStocks = computed(() => [...new Map([...realtimeRows.value, ...rankingRows.value, ...rankingOutsideHoldings.value].map(row => [row.stockCode, { stockCode: row.stockCode, stockName: row.stockName }])).values()])
  const rankingLoading = ref(false)
  const rankingError = ref('')
  const rankingRows = ref<Array<RealtimeRow & { isHolding: boolean; source: string }>>([])
  const rankingUpdatedAt = ref('')
  const rankingHoldingsDate = ref('')
  const rankingComparisonContext = ref<ComparisonContext | null>(null)
  const rankingOutsideHoldings = ref<Array<{ stockCode: string; stockName: string }>>([])
  function openRanking() {
      rankingVisible.value = true
      void loadRanking()
  }
  async function loadRanking() {
      if (!canForceRefresh.value || rankingLoading.value) return
      rankingLoading.value = true
      rankingError.value = ''
      try {
          const res: any = await callCloudFunction({ name: 'strategyTaskGateway', data: { action: 'previewRightsRanking' }, parse: true })
          if (!res.result?.success) throw new Error(res.result?.message || '排名查询失败')
          const data = res.result.data
          rankingComparisonContext.value = data.comparisonContext || null
          rankingRows.value = data.rows
          rankingUpdatedAt.value = data.refreshedAt
          rankingHoldingsDate.value = data.holdingsDate
          rankingOutsideHoldings.value = data.holdingsOutsideTop10
      } catch (error: any) {
          throwIfAuthExpired(error)
          rankingError.value = error.message || '排名查询失败'
      } finally {
          rankingLoading.value = false
      }
  }
  const openFaqIndex = ref<number | null>(0)

  const canViewPremiumContent = computed(() => userStore.isVip || userStore.userInfo?.admin === true)
  const canForceRefresh = computed(() => userStore.userInfo?.admin === true)
  const monthLabels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
  const staticLatestDate = '2026-06-04'
  const staticLatestHoldings = [
      { code: '603339', name: '四方科技', bondName: '', price: 13.29, ration: '', dynamicRights: 24.88, weight: '20.00%', recordDate: '' },
      { code: '600456', name: '宝钛股份', bondName: '', price: 31.07, ration: '', dynamicRights: 23.49, weight: '20.00%', recordDate: '' },
      { code: '000422', name: '湖北宜化', bondName: '', price: 13.31, ration: '', dynamicRights: 22.93, weight: '20.00%', recordDate: '' },
      { code: '603809', name: '豪能股份', bondName: '', price: 9.99, ration: '', dynamicRights: 19.14, weight: '20.00%', recordDate: '' },
      { code: '300815', name: '玉禾田', bondName: '', price: 19.5, ration: '', dynamicRights: 19.1, weight: '20.00%', recordDate: '' }
  ]
  const faqList = [
      {
          question: '如何参与该策略？最低资金门槛是多少？',
          answer: '策略持仓可能包含创业板和科创板个股，因此参与者需要开通相应交易权限。历史回测中部分股票单价较高，考虑 Top5 等权配置和整手交易，理论上的最低资金门槛约为 10 万元。常规情况下，只需在每周四下午 2:40 确认信号并按建议调仓；但系统也会在每个交易日检查持仓是否到达股权登记日，因此其他交易日偶尔也可能产生临时调仓信号。请务必留意这类提示。'
      },
      {
          question: '拟买入的股票涨停了，如何处理？',
          answer: '拟买入的股票在调仓时涨停，当天暂不列入买入清单，对应原持仓暂时保留，其他股票照常调仓。下一交易日 14:40 会按最新动态含权量重新排序，再决定调出及补位，不会直接沿用前一天的买入名单；若拟买入股票仍涨停，则继续顺延。已到股权登记日的原持仓仍按规则调出。具体调仓安排以通知为准。'
      },
      {
          question: '该策略的核心思想是什么？',
          answer: '策略的主要收益来源，是事件窗口与发行确定性提升后的价值重估：在市场预期充分兑现之前提前布局，捕捉未来配债权利被重新定价的过程。同时，动态含权量会在股价下跌时自然上升，使组合更倾向于选择权利价值相对便宜的标的，形成一定的低买高卖和价值再平衡效果。通常能够推进到这一发行阶段的公司也经过了较多审核，基本面质量一般不会太差。'
      },
      {
          question: '为什么用动态含权量排序？',
          answer: '动态含权量会随股价变化而变化，可以在统一尺度下比较不同正股中嵌入的转债配售价值。其核心公式为：动态百元含权量 =（可转债发行规模 ÷ 正股总市值）× 100。其他条件不变时，股价下跌会使总市值下降、含权量上升，排序因此会更偏向配债权利相对便宜的标的。'
      }
  ]

  const toggleFaq = (index: number) => {
      openFaqIndex.value = openFaqIndex.value === index ? null : index
  }

  const navChartOption = computed(() => {
      const dates = strategySeries.value.dates || []
      const startIndex = selectedStartIndex.value
      const endIndex = selectedEndIndex.value || dates.length - 1
      const selectedDates = dates.slice(startIndex, endIndex + 1)
      const strategyDisplayData = getChartDisplayData(
          rebaseSeries(strategySeries.value.values, startIndex, initialStrategyValue.value).slice(startIndex, endIndex + 1)
      )
      const benchmarkDisplayData = getChartDisplayData(
          rebaseSeries(benchmarkCloses.value, startIndex).slice(startIndex, endIndex + 1)
      )
      return {
          color: ['#8f97d8', '#64748b'],
          tooltip: {
              trigger: 'axis',
              valueFormatter: (value: number) => formatNumber(chartScaleMode.value === 'log' ? 10 ** value : value, 2)
          },
          legend: { top: 0, textStyle: { color: '#d8e4f2' } },
          grid: getChartGridOption(),
          xAxis: {
              type: 'category',
              data: selectedDates,
              boundaryGap: false,
              axisLine: { lineStyle: { color: '#52677d' } },
              axisLabel: {
                  color: '#b0c4de',
                  hideOverlap: true,
                  showMinLabel: true,
                  showMaxLabel: true,
                  formatter: formatChartDateAxisLabel
              }
          },
          yAxis: getChartYAxisOption(strategyDisplayData, benchmarkDisplayData),
          series: [
              {
                  ...lineSeries('含权策略', strategyData.value.strategyData || []),
                  markLine: createStrategyLiveMarker(dates, '2026-06-06', selectedDates)
              },
              lineSeries('沪深300', benchmarkCloses.value)
          ]
      }
  })

  const realtimeStale = computed(() => {
      if (!realtimeUpdatedAt.value) return true
      return Date.now() - new Date(realtimeUpdatedAt.value).getTime() > 8 * 24 * 60 * 60 * 1000
  })

  const realtimeStatusText = computed(() => {
      if (!realtimeUpdatedAt.value) return '未初始化'
      const text = new Date(realtimeUpdatedAt.value).toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
      })
      return `${text}${realtimeStale.value ? ' · 可能过期' : ''}`
  })

  const backtestPeriodText = computed(() => {
      return formatBacktestPeriod(strategySeries.value.dates)
  })

  const latestPortfolioTimeText = computed(() => {
      if (realtimeRows.value.length) return realtimeStatusText.value
      return `回测更新 ${staticLatestDate}`
  })

  const latestPortfolioDescription = computed(() => {
      if (realtimeRows.value.length) {
          const comparison = realtimePreviousTradeDate.value
              ? `${realtimePreviousTradeDate.value} 与 ${realtimeTradeDate.value}`
              : realtimeTradeDate.value
          return realtimeChanged.value
              ? realtimeRebalanced.value
                  ? `根据 ${comparison} 的周度调仓结果生成操作建议，并更新未来轮入观察名单。`
                  : realtimeAdjustments.value.buys.length
                  ? `持仓股今日为股权登记日，已生成调出及补位调入建议。`
                  : `持仓股今日为股权登记日，已生成调出建议。`
              : `${realtimeTradeDate.value} 的最新持仓与上一交易日一致，本次无需调仓。`
      }
      return '实时快照未初始化时，先展示回测口径的最新 Top5 组合。'
  })

  const latestPortfolioRows = computed<PortfolioDisplayRow[]>(() => {
      if (realtimeRows.value.length) {
          return realtimeRows.value.slice(0, 5).map(row => ({
              code: row.stockCode,
              name: row.stockName,
              bondName: row.bondName,
              price: row.latestPrice,
              ration: row.ration,
              dynamicRights: row.dynamicRights,
              weight: `${((row.weight || 0.2) * 100).toFixed(2)}%`,
              recordDate: row.recordDate || ''
          }))
      }

      return staticLatestHoldings
  })

  const rightsSortDirection = ref<'asc' | 'desc'>('desc')
  const sortedPortfolioRows = computed(() => [...latestPortfolioRows.value].sort((a, b) => {
      const left = a.dynamicRights === null || a.dynamicRights === '' ? NaN : Number(a.dynamicRights)
      const right = b.dynamicRights === null || b.dynamicRights === '' ? NaN : Number(b.dynamicRights)
      if (!Number.isFinite(left)) return Number.isFinite(right) ? 1 : 0
      if (!Number.isFinite(right)) return -1
      return rightsSortDirection.value === 'desc' ? right - left : left - right
  }))

  function lineSeries(name: string, data: Array<number | null>) {
      const startIndex = selectedStartIndex.value
      const endIndex = selectedEndIndex.value || strategySeries.value.dates.length - 1
      const numericData = data.map(value => Number(value))
      const initialValue = name === '含权策略' ? initialStrategyValue.value : undefined
      const displayData = getChartDisplayData(rebaseSeries(numericData, startIndex, initialValue).slice(startIndex, endIndex + 1))

      return {
          name,
          type: 'line',
          data: displayData,
          symbol: 'none',
          smooth: false,
          lineStyle: { width: name === '策略' ? 3 : 1.8 }
      }
  }

  const CHART_REBASE_VALUE = 1000

  const initialStrategyValue = computed(() => {
      const series = strategySeries.value
      const raw = strategyData.value
      if (series.dates[0] !== raw.dateList[0] || series.values[0] !== raw.strategyData[0]) return undefined
      return includeInitialReturn(series, raw.dailyReturn?.[0]).values[0]
  })

  const rebaseSeries = (data: number[], startIndex: number, initialValue?: number) => {
      const startValue = startIndex === 0 && initialValue !== undefined
          ? initialValue
          : data.slice(startIndex).find(value => value > 0) ?? NaN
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
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } },
      axisLabel: { color: '#b0c4de', hideOverlap: true, ...(chartScaleMode.value === 'log' ? { formatter: formatLogAxisLabel } : {}) }
  })

  const getChartDisplayData = (data: Array<number | null>) =>
      chartScaleMode.value === 'log'
          ? data.map(value => (value !== null && value > 0 ? Math.log10(value) : null))
          : data

  const formatChartDateAxisLabel = (value: string) => {
      if (!chartIsCompact.value) return value
      const dates = strategySeries.value.dates
      const startDate = dateRangeStart.value || dates[0] || ''
      const endDate = dateRangeEnd.value || dates[dates.length - 1] || ''
      return startDate.slice(0, 4) === endDate.slice(0, 4) ? value.slice(5) : value.slice(0, 4)
  }

  const getChartGridOption = () => ({
      top: 52,
      left: chartIsCompact.value ? 8 : 28,
      right: chartIsCompact.value ? 24 : 36,
      bottom: 42,
      containLabel: true
  })

  const updateChartViewport = () => {
      chartIsCompact.value = window.innerWidth <= 480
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
      const dates = strategySeries.value.dates
      const maxIndex = dates.length - 1
      if (maxIndex < 0 || !date) return mode === 'start' ? 0 : maxIndex

      const exactIndex = dates.indexOf(date)
      if (exactIndex >= 0) return exactIndex

      if (mode === 'start') {
          const nextIndex = dates.findIndex(item => item >= date)
          return nextIndex >= 0 ? nextIndex : maxIndex
      }

      for (let index = maxIndex; index >= 0; index--) {
          if (dates[index] <= date) return index
      }

      return 0
  }

  const calendarDates = computed(() => strategySeries.value.dates)
  const calendarValues = computed(() => strategySeries.value.values)
  const {
      selectedMonthlyCalendar,
      previousCalendarMonth,
      nextCalendarMonth,
      openMonthlyCalendar,
      closeMonthlyCalendar,
      goToAdjacentCalendarMonth
  } = useMonthlyReturnCalendar({
      monthlyRows,
      chartDates: calendarDates,
      chartStrategyValues: calendarValues,
      dateRangeStart,
      dateRangeEnd,
      getDateIndex
  })

  const updateSelectedRangeMetrics = (startIndex: number, endIndex: number) => {
      const dates = strategySeries.value.dates
      const values = strategySeries.value.values
      const maxIndex = dates.length - 1
      if (maxIndex < 0) return

      const boundedStartIndex = clampIndex(startIndex, maxIndex)
      const boundedEndIndex = clampIndex(Math.max(endIndex, boundedStartIndex), maxIndex)
      const selected = {
          dates: dates.slice(boundedStartIndex, boundedEndIndex + 1),
          values: values.slice(boundedStartIndex, boundedEndIndex + 1)
      }
      const raw = strategyData.value
      const firstReturn = boundedStartIndex === 0 && selected.dates[0] === raw.dateList[0] && selected.values[0] === raw.strategyData[0]
          ? raw.dailyReturn?.[0] : undefined
      const { dates: selectedDates, values: selectedValues } = includeInitialReturn(selected, firstReturn)
      const drawdownAnalysis = calculateDrawdownAnalysis(selectedValues, selectedDates)

      selectedStartIndex.value = boundedStartIndex
      selectedEndIndex.value = boundedEndIndex
      dateRangeStart.value = dates[boundedStartIndex] || ''
      dateRangeEnd.value = dates[boundedEndIndex] || ''
      strategyStats.value = calculateStats(selectedValues, selectedDates)
      monthlyRows.value = calculateMonthlyReturns(selectedValues, selectedDates)
      monthlySummary.value = calculateMonthlySummary(monthlyRows.value)
      sortinoRatio.value = calculateSortinoRatio(selectedValues)
      drawdownRows.value = drawdownAnalysis.drawdowns.slice(0, 10)
      drawdownDistribution.value = drawdownAnalysis.distribution
  }

  const applyDateRangeSelection = () => {
      const maxIndex = strategySeries.value.dates.length - 1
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
      updateSelectedRangeMetrics(startIndex, endIndex)
  }

  async function loadStrategyData() {
      try {
          const [res, benchmark] = await Promise.all([
              callCloudFunction({ name: 'getRightsStrategySeries', data: { action: 'get' } }),
              loadHs300Daily()
          ])
          const backendData = res.result?.data as RightsStrategyData | undefined
          if (!res.result?.success || !backendData?.dateList?.length || !backendData?.strategyData?.length) {
              throw new Error(res.result?.message || '含权策略数据为空')
          }
          const series = prepareStrategySeries(backendData.dateList, backendData.strategyData)
          strategyData.value = backendData
          strategySeries.value = series
          benchmarkCloses.value = alignHs300Closes(series.dates, benchmark)
          chartMinDate.value = series.dates[0] || ''
          chartMaxDate.value = series.dates[series.dates.length - 1] || ''
          updateSelectedRangeMetrics(0, series.dates.length - 1)
      } catch (error) {
          throwIfAuthExpired(error)
          console.error('含权策略数据加载失败:', error)
          showMessage?.(error instanceof Error ? error.message : '含权策略数据加载失败', 'error')
      }
  }

  async function loadRealtime(forceRefresh = false) {
      if (!canViewPremiumContent.value) return
      if (forceRefresh) isRealtimeRefreshing.value = true
      try {
          const res: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: forceRefresh ? 'refreshRightsStrategy' : 'readRightsStrategy' },
              parse: true
          })
          const result = res.result || {}
          const data = result.data || {}
          realtimeRows.value = Array.isArray(data.portfolio) ? data.portfolio : Array.isArray(data.rows) ? data.rows : []
          rotationWatchRows.value = Array.isArray(data.rotationWatchlist) ? data.rotationWatchlist : []
          realtimeTradeDate.value = data.tradeDate || ''
          realtimePreviousTradeDate.value = data.previousTradeDate || ''
          realtimeChanged.value = data.changed === true
          realtimeRebalanced.value = data.rebalanced === true
          realtimeAdjustments.value = {
              buys: Array.isArray(data.adjustments?.buys) ? data.adjustments.buys : [],
              sells: Array.isArray(data.adjustments?.sells) ? data.adjustments.sells : [],
              unchanged: Array.isArray(data.adjustments?.unchanged) ? data.adjustments.unchanged : []
          }
          realtimeUpdatedAt.value = data.refreshedAt || ''
          if (forceRefresh) {
              const resultText = String(result.message || '数据刷新完成').replace(/[。；;，,\s]+$/g, '')
              showMessage?.(`数据已更新，${resultText}`, result.success ? 'success' : 'error')
          }
      } catch (error: any) {
          throwIfAuthExpired(error)
          if (forceRefresh) {
              showMessage?.(error.message || '实时含权数据刷新失败', 'error')
          }
      } finally {
          isRealtimeRefreshing.value = false
      }
  }

  function toNumber(value: unknown) {
      if (value === null || value === undefined || value === '') return null
      const number = Number(value)
      return Number.isFinite(number) ? number : null
  }

  function formatNumber(value: unknown, digits = 2) {
      const number = toNumber(value)
      return number === null ? '--' : number.toFixed(digits)
  }

  function formatChangePct(value: unknown) {
      const number = toNumber(value)
      return number === null ? '--' : `${number > 0 ? '+' : ''}${number.toFixed(2)}%`
  }

  function formatRecordDate(value: string) {
      return value ? value.replace(/-/g, '/') : '—'
  }

  function getRecordDateStatus(value: string) {
      if (!value) return ''
      const recordTime = new Date(`${value}T12:00:00+08:00`).getTime()
      const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
      }).formatToParts(new Date())
      const today = Object.fromEntries(parts.map(part => [part.type, part.value]))
      const todayTime = new Date(`${today.year}-${today.month}-${today.day}T12:00:00+08:00`).getTime()
      const days = Math.round((recordTime - todayTime) / (24 * 60 * 60 * 1000))
      if (days === 0) return '今日'
      return days > 0 && days <= 3 ? '临近' : ''
  }

  function formatPercent(value: unknown) {
      const number = toNumber(value)
      if (number === null) return '--'
      return `${number > 0 ? '+' : ''}${(number * 100).toFixed(2)}%`
  }

  function getHeatmapStyle(value: unknown) {
      const number = toNumber(value)
      if (number === null) return {}
      if (number === 0) return { backgroundColor: 'transparent' }

      const opacity = Math.min(Math.abs(number) / 8, 1)
      return {
          backgroundColor:
              number > 0
                  ? `rgba(217, 83, 79, ${0.15 + opacity * 0.7})`
                  : `rgba(92, 184, 92, ${0.15 + opacity * 0.7})`,
          color: '#fff',
          fontWeight: Math.abs(number) > 5 ? '700' : '400'
      }
  }

  onMounted(async () => {
      window.addEventListener('resize', updateChartViewport)
      const realtimeTask = canViewPremiumContent.value ? loadRealtime() : Promise.resolve()
      try {
          await loadStrategyData()
      } finally {
          isLoading.value = false
      }
      await realtimeTask
  })

  onUnmounted(() => window.removeEventListener('resize', updateChartViewport))
</script>

<style scoped lang="scss">
  .page-wrapper {
      --rights-theme: #8f97d8;
      --rights-theme-soft: rgb(143 151 216 / 12%);
      --rights-theme-border: rgb(143 151 216 / 35%);
      --rights-theme-hover: rgb(143 151 216 / 50%);
      --rights-accent: #f59e0b;

      padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      background: radial-gradient(circle at 15% 20%, rgb(143 151 216 / 14%), transparent 32%),
          radial-gradient(circle at 82% 18%, rgb(245 158 11 / 10%), transparent 30%), #121212;
      box-sizing: border-box;
  }

  .main-container {
      margin: 0 auto;
      width: 100%;
      max-width: var(--xk-page-max-width, 1200px);
      box-sizing: border-box;
  }

  .page-header {
      position: relative;
      margin-bottom: 3rem;
      text-align: center;
      opacity: 0;
      animation: fade-in-up 0.5s ease-out forwards;
  }

  .back-button {
      display: inline-block;
      margin-bottom: 1rem;
      font-size: 0.9rem;
      text-decoration: none;
      color: #b0c4de;
  }

  .back-button:hover {
      color: var(--rights-theme);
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
      letter-spacing: 0;
  }

  .title-icon {
      font-size: 2.8rem;
      color: var(--rights-theme);
      text-shadow: 0 0 15px rgb(143 151 216 / 80%);
  }

  .subtitle {
      font-size: 1.1rem;
      color: #b0c4de;
  }

  .card-description {
      margin-bottom: 1rem;
      font-size: 0.95rem;
      color: #b0c4de;
      line-height: 1.7;
  }

  .idea-list {
      margin: 0;
      padding-left: 1.5rem;
      color: #b0c4de;
      line-height: 1.75;
      list-style: none;
  }

  .idea-list li {
      position: relative;
      margin-bottom: 0.5rem;
  }

  .idea-list li:last-child {
      margin-bottom: 0;
  }

  .idea-list li::before {
      position: absolute;
      left: -1.35rem;
      color: var(--rights-theme);
      content: '✦';
      font-weight: 700;
  }

  .content-grid {
      display: grid;
      gap: 1.5rem;
  }

  .content-card {
      display: flex;
      padding: 1.5rem 2rem;
      min-width: 0;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      opacity: 0;
      transition: border-color 0.3s ease;
      backdrop-filter: blur(10px);
      flex-direction: column;
      animation: fade-in-up 0.5s ease-out forwards;
  }

  .content-card:hover {
      border-color: var(--rights-theme-hover);
  }

  .content-card:nth-child(1) {
      animation-delay: 0.2s;
  }

  .content-card:nth-child(2) {
      animation-delay: 0.3s;
  }

  .content-card:nth-child(3) {
      animation-delay: 0.4s;
  }

  .content-card:nth-child(4) {
      animation-delay: 0.5s;
  }

  .content-card:nth-child(5) {
      animation-delay: 0.6s;
  }

  .card-title {
      padding-left: 1rem;
      margin-top: 0;
      margin-bottom: 1rem;
      font-size: 1.4rem;
      color: #fff;
      font-weight: 700;
      border-left: 4px solid var(--rights-theme);
      letter-spacing: 0;
  }

  .card-header-row .card-title {
      margin-bottom: 0;
  }

  .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      gap: 1rem;
  }

  .holdings-header {
      margin-bottom: 0;
  }

  .holdings-actions {
      display: flex;
      align-items: center;
      gap: 0.45rem;
  }

  .icon-refresh-button {
      display: grid;
      padding: 0;
      width: 26px;
      height: 26px;
      font-size: 1rem;
      line-height: 1;
      color: #8392a5;
      background: rgb(0 0 0 / 16%);
      border: 1px solid rgb(255 255 255 / 6%);
      border-radius: 4px;
      cursor: pointer;
      place-items: center;
      transition: color 0.2s ease, border-color 0.2s ease;
  }

  .icon-refresh-button:hover {
      color: var(--rights-theme);
      border-color: var(--rights-theme-border);
  }

  .icon-refresh-button:disabled {
      cursor: wait;
      opacity: 0.6;
  }

  .icon-refresh-button.spinning {
      animation: spin 0.8s linear infinite;
  }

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

  .stats-bar .stat-item {
      text-align: center;
  }

  .stat-label {
      margin-bottom: 0.3rem;
      font-size: 0.8rem;
      color: #8392a5;
  }

  .stat-value-small {
      font-size: 1.1rem;
      color: #fff;
      font-weight: 700;
  }

  .stat-value-small.highlight {
      color: var(--rights-theme);
  }

  .stat-value-small.negative {
      color: #00c497;
  }

  .premium-lock-card {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 280px;
      text-align: center;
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
      background: var(--rights-theme-soft);
      border: 1px solid var(--rights-theme-border);
      border-radius: 50%;
      place-items: center;
  }

  .premium-lock-button {
      padding: 0.7rem 1.2rem;
      margin-top: 1rem;
      color: #fff;
      background: var(--rights-theme);
      border: 0;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 700;
  }

  .premium-lock-button:hover {
      background: #dc2626;
  }

  .card-subtitle {
      padding-bottom: 0.5rem;
      margin-top: 2rem;
      margin-bottom: 1rem;
      font-size: 1.1rem;
      color: #fff;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
      font-weight: 700;
  }

  .adjustments-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      margin-bottom: 1rem;
      gap: 2rem;
  }

  .adjustment-title {
      margin: 0 0 0.8rem;
      font-size: 1rem;
      font-weight: 600;
  }

  .adjustment-title.sell {
      color: #d9534f;
  }

  .adjustment-title.buy {
      color: #5cb85c;
  }

  .adjustment-list {
      display: flex;
      padding: 0;
      margin: 0;
      list-style: none;
      flex-direction: column;
      gap: 0.6rem;
  }

  .adjustment-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem 0.8rem;
      font-size: 0.9rem;
      color: #b0c4de;
      background: rgb(255 255 255 / 5%);
      border-radius: 6px;
  }

  .adjustment-security {
      display: flex;
      min-width: 0;
      flex-direction: column;
  }

  .adjustment-security small {
      margin-top: 0.15rem;
      font-size: 0.75rem;
      color: #8392a5;
  }

  .adjustment-item-empty {
      padding: 0.5rem 0;
      font-size: 0.9rem;
      color: #8392a5;
  }

  .action-badge {
      padding: 0.2rem 0.6rem;
      font-size: 0.8rem;
      color: #fff;
      border-radius: 10px;
      font-weight: 700;
  }

  .action-badge.buy {
      background-color: rgb(92 184 92 / 70%);
  }

  .action-badge.sell {
      background-color: rgb(217 83 79 / 70%);
  }

  .table-wrapper,
  .heatmap-wrapper {
      overflow-x: auto;
      width: 100%;
  }

  .table-container {
      overflow-x: auto;
      margin-bottom: 1.5rem;
      border-radius: 8px;
  }

  .heatmap-container {
      margin-bottom: 0;
  }

  .portfolio-table,
  .heatmap-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
  }

  .portfolio-table {
      margin-top: 1rem;
      min-width: 880px;
  }

  .portfolio-table th,
  .portfolio-table td {
      padding: 0.8rem 1rem;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
      text-align: left;
      white-space: nowrap;
  }

  .portfolio-table th {
      font-size: 0.9rem;
      color: #fff;
      font-weight: 700;
  }

  .portfolio-table td {
      color: #b0c4de;
  }
  .ranking-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 0 0 1.25rem; flex-wrap: wrap; color: #b0c4de; font-size: 0.85rem; }
  :global(.rights-ranking-dialog) { --el-dialog-bg-color: #1b2233; --el-text-color-primary: #eef2f8; --el-text-color-regular: #b0c4de; --el-border-color: rgb(255 255 255 / 10%); --el-fill-color-blank: #1b2233; --el-mask-color: rgb(27 34 51 / 85%); max-height: calc(100dvh - 32px); overflow-y: auto; padding: 0; background: linear-gradient(125deg, #20252c, #20233c); border: 1px solid rgb(176 196 222 / 30%); border-radius: 12px; box-shadow: 0 24px 64px rgb(0 0 0 / 45%); }
  :global(.rights-ranking-dialog .el-dialog__header) { padding: 1.5rem 2rem 0; }
  :global(.rights-ranking-dialog .el-dialog__title) { display: block; padding-left: 1rem; border-left: 4px solid #8f97d8; font-size: 1.2rem; font-weight: 700; }
  :global(.rights-ranking-dialog .el-dialog__body) { padding: 1.5rem 2rem; }
  .ranking-table-wrapper { border: 1px solid rgb(176 196 222 / 18%); border-radius: 8px; }
  .ranking-table { width: 100%; min-width: 720px; margin-top: 0; font-variant-numeric: tabular-nums; }
  .ranking-table thead { background: rgb(255 255 255 / 4%); }
  .ranking-table tbody tr:last-child td { border-bottom: 0; }
  .ranking-table th { color: #fff; }
  .ranking-table td { color: #b0c4de; }
  .ranking-held { background: rgb(248 113 113 / 10%); }
  .ranking-status-badge { display: inline-block; box-sizing: content-box; width: 3em; padding: 2px 8px; border: 1px solid rgb(176 196 222 / 24%); border-radius: 12px; color: #b0c4de; background: rgb(176 196 222 / 8%); font-size: 0.75rem; text-align: center; }
  .ranking-holding-badge { border-color: rgb(143 151 216 / 28%); color: #c4c9ee; background: rgb(143 151 216 / 12%); }
  @media (max-width: 640px) { :global(.rights-ranking-dialog .el-dialog__header) { padding: 1.25rem 1rem 0; } :global(.rights-ranking-dialog .el-dialog__body) { padding: 1.25rem 1rem; } }

  .rights-sort-button {
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
  }

  .rights-sort-button span {
      color: #38bdf8;
  }

  .rights-sort-button:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: 4px;
  }

  .record-date-cell {
      font-variant-numeric: tabular-nums;
  }

  .record-date-cell.is-imminent {
      color: #fbbf24;
      font-weight: 600;
  }

  .record-date-cell small {
      display: inline-flex;
      align-items: center;
      padding: 0.16rem 0.36rem;
      margin-left: 0.38rem;
      font-size: 0.68rem;
      line-height: 1;
      color: #fde68a;
      background: rgb(251 191 36 / 12%);
      border: 1px solid rgb(251 191 36 / 22%);
      border-radius: 999px;
      font-weight: 500;
  }

  .portfolio-table tr:last-child td {
      border-bottom: none;
  }

  .rotation-watch {
      padding: 1.15rem;
      margin-top: 1.75rem;
      background: linear-gradient(135deg, rgb(143 151 216 / 8%), rgb(15 23 42 / 18%));
      border: 1px solid rgb(143 151 216 / 22%);
      border-radius: 10px;
  }

  .rotation-watch-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1rem;
  }

  .rotation-watch-title {
      margin: 0;
      font-size: 1.05rem;
      color: #fff;
      font-weight: 700;
  }

  .rotation-watch-description,
  .rotation-watch-note {
      margin: 0.35rem 0 0;
      font-size: 0.82rem;
      line-height: 1.6;
      color: #9fb2cc;
  }

  .rotation-watch-badge,
  .rotation-candidate-status {
      display: inline-flex;
      align-items: center;
      width: fit-content;
      white-space: nowrap;
      border-radius: 999px;
  }

  .rotation-watch-badge {
      padding: 0.25rem 0.55rem;
      font-size: 0.74rem;
      color: #d9ddfa;
      background: rgb(143 151 216 / 13%);
      border: 1px solid rgb(143 151 216 / 24%);
  }

  .rotation-candidate-grid {
      display: grid;
      margin-top: 1rem;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.8rem;
  }

  .rotation-candidate-card {
      padding: 0.9rem;
      background: rgb(0 0 0 / 18%);
      border: 1px dashed rgb(176 196 222 / 24%);
      border-radius: 8px;
  }

  .rotation-candidate-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
  }

  .rotation-candidate-label {
      font-size: 0.88rem;
      color: #d8e8ff;
      font-weight: 600;
  }

  .rotation-candidate-status {
      padding: 0.2rem 0.45rem;
      font-size: 0.7rem;
      color: #8392a5;
      background: rgb(131 146 165 / 10%);
  }

  .rotation-candidate-security {
      display: flex;
      align-items: baseline;
      margin-top: 0.9rem;
      gap: 0.5rem;
  }

  .rotation-candidate-security strong {
      font-size: 1rem;
      color: #fff;
  }

  .rotation-candidate-security span {
      font-size: 0.78rem;
      color: #8392a5;
      font-variant-numeric: tabular-nums;
  }

  .rotation-candidate-data-grid {
      display: grid;
      margin-top: 1rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.6rem;
  }

  .rotation-candidate-data-grid div {
      display: grid;
      gap: 0.25rem;
  }

  .rotation-candidate-data-grid span {
      overflow: hidden;
      font-size: 0.7rem;
      color: #8392a5;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .rotation-candidate-data-grid strong {
      overflow: hidden;
      font-size: 0.88rem;
      color: #d8e8ff;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
  }

  .rotation-watch-empty {
      padding: 1rem 0;
      margin-top: 0.75rem;
      font-size: 0.85rem;
      color: #8392a5;
      text-align: center;
      border: 1px dashed rgb(176 196 222 / 20%);
      border-radius: 8px;
  }

  .rotation-watch-note {
      padding-top: 0.85rem;
      margin-top: 0.9rem;
      border-top: 1px solid rgb(255 255 255 / 8%);
  }

  .heatmap-table {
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

  .heatmap-table .year-col {
      text-align: center;
      color: #fff;
      font-weight: 700;
  }

  .heatmap-table .cell-val,
  .heatmap-table .year-total {
      text-align: center;
  }

  .heatmap-table .year-total {
      font-weight: 700;
  }

  .text-red {
      color: #ff6b6b;
  }

  .text-green {
      color: #5ee2a0;
  }

  .risk-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      margin-bottom: 2rem;
      gap: 1.5rem;
  }

  .risk-box {
      display: flex;
      justify-content: center;
      padding: 1.5rem 1rem;
      text-align: center;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 5%);
      border-radius: 8px;
      flex-direction: column;
      gap: 0.45rem;
  }

  .risk-label {
      margin: 0;
      font-size: 0.85rem;
      color: #8392a5;
      line-height: 1.4;
  }

  .risk-main-val {
      margin: 0;
      font-size: 1.4rem;
      color: var(--rights-theme);
      font-weight: 700;
      line-height: 1.2;
  }

  .risk-sub-val {
      margin: 0;
      font-size: 0.8rem;
      color: #b0c4de;
      line-height: 1.4;
  }

  .risk-sub-title {
      margin: 0 0 1.2rem;
      font-size: 1.1rem;
      color: #fff;
      font-weight: 700;
  }

  .risk-detail-title {
      margin-top: 2rem;
  }

  .risk-table-container {
      box-shadow: inset 0 -1px 0 rgb(255 255 255 / 14%);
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
      border-right: 1px solid rgb(255 255 255 / 5%);
      flex: 1;
  }

  .dist-col:last-child {
      border-right: 0;
  }

  .dist-bar-row {
      align-items: center;
      height: 40px;
      background: rgb(0 0 0 / 20%);
  }

  .dist-block.rights-theme {
      padding: 0.3rem 0;
      margin: 0 4px;
      color: #fff;
      background: linear-gradient(145deg, #b91c1c, var(--rights-theme));
      border-radius: 4px;
      font-weight: 700;
  }

  .risk-table {
      width: 100%;
      min-width: 700px;
      border-collapse: collapse;
  }

  .risk-table th {
      padding: 0.8rem;
      font-weight: 700;
      text-align: center;
      white-space: nowrap;
      color: #fff;
      background: rgb(0 0 0 / 20%);
      border: 1px solid rgb(255 255 255 / 10%);
  }

  .risk-table td {
      padding: 0.8rem;
      font-size: 0.9rem;
      text-align: center;
      white-space: nowrap;
      color: #b0c4de;
      border: 1px solid rgb(255 255 255 / 10%);
  }

  .risk-table tbody tr:last-child td {
      border-bottom-color: rgb(255 255 255 / 16%);
  }

  .risk-table .negative {
      color: #00c497;
  }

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
      color: var(--rights-theme);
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

  .faq-answer p {
      margin: 0;
  }

  .loading-panel,
  .empty-state {
      display: grid;
      min-height: 180px;
      text-align: center;
      color: #b0c4de;
      place-items: center;
  }

  .loader {
      width: 28px;
      height: 28px;
      border: 3px solid rgb(255 255 255 / 18%);
      border-top-color: var(--rights-theme);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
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

  @keyframes spin {
      to {
          transform: rotate(360deg);
      }
  }

  @media (max-width: 920px) {
      .adjustments-grid {
          grid-template-columns: 1fr;
      }

      .rotation-candidate-grid {
          grid-template-columns: 1fr;
      }

      .stats-bar {
          padding: 0.8rem;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 0.75rem 0.5rem;
      }

      .stats-bar .stat-item:nth-child(-n + 3) {
          grid-column: span 2;
      }

      .stats-bar .stat-item:nth-child(n + 4) {
          grid-column: span 3;
      }

      .stats-bar .stat-item {
          padding: 0.35rem 0.2rem;
      }

      .risk-summary-grid {
          grid-template-columns: 1fr;
      }

      .card-header-row {
          align-items: flex-start;
          flex-direction: column;
      }

      .holdings-actions { align-self: flex-end; max-width: 100%; }

  }

  @media (max-width: 560px) {
      .main-title {
          align-items: flex-start;
          font-size: 1.75rem;
          line-height: 1.25;
      }

      .title-icon {
          font-size: 1.9rem;
      }

      .content-card {
          padding: 1rem;
      }

      .stats-bar {
          margin-top: 0.75rem;
      }

      .stat-label {
          font-size: 0.75rem;
      }

      .stat-value-small {
          font-size: 1rem;
      }

      .rotation-watch {
          padding: 1rem;
      }

      .rotation-watch-header {
          flex-direction: column;
          gap: 0.6rem;
      }

  }
  .chart-title-row { display: flex; align-items: center; gap: 0.75rem; }
  .chart-scale-toggle { display: inline-flex; align-items: center; box-sizing: border-box; height: 34px; padding: 2px; background: rgb(0 0 0 / 28%); border: 1px solid rgb(176 196 222 / 24%); border-radius: 7px; }
  .chart-scale-button { display: inline-flex; align-items: center; height: 28px; padding: 0 0.65rem; font: inherit; font-size: 0.82rem; line-height: 1; color: #b0c4de; background: transparent; border: 0; border-radius: 5px; cursor: pointer; }
  .chart-scale-button.active { color: #fff; background: var(--rights-theme); }
  .chart-scale-button:focus-visible { outline: 2px solid var(--rights-theme-hover); outline-offset: 1px; }
  @media (min-width: 769px) { .nav-chart-header { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; column-gap: 0.75rem; } .nav-chart-header .chart-title-row { display: contents; } }
  @media (max-width: 768px) { .nav-chart-header { align-items: flex-start; flex-direction: column; } .nav-chart-header .chart-title-row { justify-content: space-between; gap: 0.5rem; width: 100%; } .nav-chart-header .chart-title-row .card-title { padding-left: 0.65rem; margin-bottom: 0; font-size: 1.08rem; white-space: nowrap; } .nav-chart-header .chart-scale-toggle { flex: 0 0 auto; } .nav-chart-header .chart-scale-button { padding: 0 0.5rem; font-size: 0.78rem; } .nav-chart-header + .echart-container { height: 300px; } }
</style>

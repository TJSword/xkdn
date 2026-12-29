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
              含权策略围绕可转债发行前的正股机会展开，通过量化模型综合评估发行进度确定性、事件时间窗口与隐含配债价值，筛选更具性价比的正股组合；同时引入持仓排名缓冲与风控退出机制，在降低无效换手的同时，于股权登记日等关键事件边界坚决离场并补位。
            </p>
            <div class="strategy-facts-grid" aria-label="策略要素速览">
              <div class="strategy-fact-item">
                <span>配置标的</span>
                <strong>拟发行可转债的优质正股</strong>
              </div>
              <div class="strategy-fact-item">
                <span>持仓结构</span>
                <strong>4 只精选正股 · 目标等权配置</strong>
              </div>
              <div class="strategy-fact-item">
                <span>调仓节奏</span>
                <strong>交易日尾盘检查 · 信号触发调仓</strong>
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
              <li><b>事件窗口与进度过滤：</b>结合发行审核进度与排队时间窗口进行多维筛选，过滤长期滞留或不确定性较高的标的，聚焦临近发行窗口的机会。</li>
              <li><b>隐含含权与排名缓冲：</b>以动态配债价值为核心进行综合排序，并对已有持仓设置排名缓冲区，减少震荡行情下的无效换手。</li>
              <li><b>尾盘纪律与事件退出：</b>每个交易日尾盘检查组合信号，未触发条件时静默持有；到达股权登记日或触发风控退出条件时坚决离场并补位。</li>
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
          <div class="holdings-note">
            <strong>前 4 买入，前 9 持有</strong>
            <span>本期排名依据 {{ realtimeTradeDate || staticLatestDate }} 尾盘数据生成；现有持仓跌出持仓缓冲区、到达股权登记日或触发风控条件时调出。</span>
          </div>
          <div class="rank-rule-strip" aria-label="排名缓冲规则">
            <span class="entry">第 1—4 名 · 买入候选区</span>
            <span class="buffer">第 5—9 名 · 持有缓冲区</span>
            <span class="exit">第 10 名以后 · 退出区</span>
          </div>
          <div class="position-management-note">
            <strong>组合与风控规则</strong>
            <span>模型结合发行进度与含权价值综合排序，目标持有 4 只等权配置（各 25%）；单只持仓在跌出持仓区、到达股权登记日或触发持有期风控时自动轮换。</span>
          </div>
          <div class="portfolio-view-header">
            <h3 class="section-heading">持仓与排名</h3>
            <div class="portfolio-view-toggle" aria-label="持仓与排名视图">
              <button type="button" :class="{ active: portfolioView === 'holdings' }" :aria-pressed="portfolioView === 'holdings'" @click="portfolioView = 'holdings'">
                <span>当前持仓</span><em>{{ sortedPortfolioRows.length }}</em>
              </button>
              <button type="button" :class="{ active: portfolioView === 'ranking' }" :aria-pressed="portfolioView === 'ranking'" @click="portfolioView = 'ranking'">
                <span>完整排名</span><em>{{ rankingCandidateRows.length }}</em>
              </button>
            </div>
          </div>
          <p class="adjustment-note">
            {{ portfolioView === 'holdings'
              ? '当前持仓按本期综合排名由前到后展示；位于第 5—9 名的已有持仓仍处于持有缓冲区。'
              : '排名前 4 只作为新股买入候选，第 5—9 名只对已有持仓提供缓冲，不代表组合同时持有 9 只股票。' }}
          </p>
          <div class="table-container combined-table-container">
            <table class="combined-portfolio-table" :class="{ 'is-ranking-view': portfolioView === 'ranking' }">
              <thead>
                <tr>
                  <th>本期排名</th><th>股票代码</th><th>股票名称</th><th>最新价</th><th>动态含权量</th><th>公告日期</th><th>股权登记日</th><th>排名区域</th><th>最新权重</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in displayedPortfolioRows"
                  :key="`${portfolioView}-${row.stockCode}`"
                  :class="{
                    'ranking-buffer-start': portfolioView === 'ranking' && row.currentRank === 5,
                    'ranking-exit-start': portfolioView === 'ranking' && row.currentRank === 10,
                    'portfolio-ranking-row': portfolioCodes.has(row.stockCode)
                  }"
                >
                  <td class="rank-cell">{{ row.currentRank || '池外' }}</td>
                  <td class="code-cell">{{ row.stockCode }}</td>
                  <td class="name-cell">{{ row.stockName }}</td>
                  <td>{{ formatNumber(row.latestPrice, 2) }}</td>
                  <td class="rights-cell">{{ formatNumber(row.dynamicRights, 2) }}</td>
                  <td
                    :class="[
                      'announce-date-cell',
                      {
                        'is-timeout-exceeded': canForceRefresh && isTimeoutExceeded(getStageNaturalDays(row)),
                        'is-timeout-near': canForceRefresh && isTimeoutNear(getStageNaturalDays(row))
                      }
                    ]"
                  >
                    <span>{{ formatRecordDate(row.stageDate || row.progressDate || '') }}</span>
                    <small v-if="canForceRefresh && getStageNaturalDays(row) !== null">{{ getStageNaturalDays(row) }}天</small>
                  </td>
                  <td :class="['record-date-cell', { 'is-imminent': getRecordDateStatus(row.recordDate) }]">
                    <span>{{ formatRecordDate(row.recordDate) }}</span>
                    <small v-if="getRecordDateStatus(row.recordDate)">{{ getRecordDateStatus(row.recordDate) }}</small>
                  </td>
                  <td><span :class="['rank-zone-badge', getRankZoneClass(row.currentRank)]">{{ getRankZoneLabel(row.currentRank) }}</span></td>
                  <td :class="{ 'target-weight': portfolioCodes.has(row.stockCode) }">{{ formatWeight(getRowWeight(row)) }}</td>
                </tr>
                <tr v-if="!displayedPortfolioRows.length"><td colspan="9">暂无持仓与排名数据</td></tr>
              </tbody>
            </table>
          </div>
          <template v-if="realtimeRows.length">
            <h3 class="card-subtitle">调仓安排</h3>
            <p class="adjustment-note">{{ latestPortfolioDescription }}</p>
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
          :highlights="['4 只精选含权正股（目标等权）', '交易日尾盘检查与事件风控', '持仓与完整排名实时追踪']"
          :preview-columns="['股票名称', '动态含权量', '公告日期', '排名区域', '最新权重']"
        />

        <div class="content-card">
          <div class="card-header-row nav-chart-header">
            <div class="chart-title-row">
              <h2 class="card-title">含权策略 vs 沪深300</h2>
              <div class="chart-scale-toggle" style="--xk-scale-accent: #8f97d8" aria-label="净值坐标类型">
                <span :class="['chart-scale-thumb', { 'is-log': chartScaleMode === 'log' }]" aria-hidden="true" />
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
      createEvilBenchmarkSeriesVisual,
      createEvilStrategyLineVisual,
      EVIL_CHART_BASE_OPTIONS,
      formatEvilComparisonTooltip
  } from '@/plugins/echarts/evilChartPreset'
  import {
      extractRightsRealtimeWeightSources,
      mergeRightsPortfolioWeights,
      type RightsWeightHolding
  } from '@/utils/rightsWeights'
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
      latestHoldings?: RightsWeightHolding[]
      latestClosingHoldings?: RightsWeightHolding[]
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
      tier?: number | null
      stageLabel?: string
      stageDate?: string
      daysInStage?: number | null
  }

  interface RealtimeAdjustments {
      buys: RealtimeRow[]
      sells: RealtimeRow[]
      unchanged: RealtimeRow[]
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
  const realtimeCandidates = ref<RealtimeRow[]>([])
  const realtimeWeightSources = ref<RightsWeightHolding[][]>([])
  const portfolioView = ref<'holdings' | 'ranking'>('holdings')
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
  const comparisonStocks = computed(() => [...new Map([...realtimeRows.value, ...realtimeCandidates.value, ...rankingRows.value, ...rankingOutsideHoldings.value].map(row => [row.stockCode, { stockCode: row.stockCode, stockName: row.stockName }])).values()])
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
  const staticLatestDate = '2026-12-11'
  const staticLatestHoldings: RealtimeRow[] = [
      {
          stockCode: '600368',
          stockName: '五洲交通',
          bondCode: '',
          bondName: '',
          progress: '',
          progressDate: '2026-08-21',
          recordDate: '',
          latestPrice: 4.04,
          totalShares: null,
          ration: null,
          dynamicRights: 46.13,
          currentRank: 1,
          weight: 0.2351,
          stageDate: '2026-08-21'
      },
      {
          stockCode: '301631',
          stockName: '壹连科技',
          bondCode: '',
          bondName: '',
          progress: '',
          progressDate: '2026-10-26',
          recordDate: '',
          latestPrice: 45.56,
          totalShares: null,
          ration: null,
          dynamicRights: 20.18,
          currentRank: 2,
          weight: 0.2283,
          stageDate: '2026-10-26'
      },
      {
          stockCode: '688372',
          stockName: '伟测科技',
          bondCode: '',
          bondName: '',
          progress: '',
          progressDate: '2026-11-13',
          recordDate: '',
          latestPrice: 96.98,
          totalShares: null,
          ration: null,
          dynamicRights: 12.2,
          currentRank: 5,
          weight: 0.2713,
          stageDate: '2026-11-13'
      },
      {
          stockCode: '603043',
          stockName: '广州酒家',
          bondCode: '',
          bondName: '',
          progress: '',
          progressDate: '2026-11-06',
          recordDate: '',
          latestPrice: 15.48,
          totalShares: null,
          ration: null,
          dynamicRights: 8.84,
          currentRank: 6,
          weight: 0.2653,
          stageDate: '2026-11-06'
      }
  ]
  const faqList = [
      {
          question: '如何参与该策略？最低资金门槛是多少？',
          answer: '策略持仓可能包含创业板和科创板个股，因此参与者需要开通相应交易权限。历史回测中部分股票单价较高，考虑 4 只等权配置（每只目标仓位 25%）和整手交易，建议资金门槛约为 10 万元以上。系统会在每个交易日尾盘自动检查综合排名及事件风控条件；若当天存在股权登记日、风控退出或涨停暂缓补位等安排，早盘也会提前发送预提醒，具体以通知为准。'
      },
      {
          question: '拟买入的股票涨停了，如何处理？',
          answer: '拟买入的股票在调仓时涨停，当天暂不列入买入清单，对应符合继续持有条件的原持仓暂时保留，其他股票照常调仓。下一交易日尾盘会按最新综合排名重新评估调出及补位，不会直接沿用前一天的买入名单；若拟买入股票仍涨停，则继续顺延。已到股权登记日或触发风控退出条件的原持仓仍按规则离场。具体调仓安排以通知为准。'
      },
      {
          question: '该策略的核心思想是什么？',
          answer: '策略的主要收益来源，是事件窗口与发行确定性提升后的价值重估：在市场预期充分兑现之前提前布局，捕捉未来配债权利被重新定价的过程。同时，动态含权量会在股价下跌时自然上升，使组合更倾向于选择权利价值相对便宜的标的，形成一定的低买高卖和价值再平衡效果。通常能够推进到这一发行阶段的公司也经过了较多审核，基本面质量一般不会太差。'
      },
      {
          question: '为什么用动态含权量排序？',
          answer: '动态含权量会随股价变化而变化，可以在统一尺度下比较不同正股中嵌入的转债配售价值。其他条件不变时，股价下跌会使单位股价对应的配售权利相对更便宜，模型在结合发行进度与风控过滤后进行排序，自然会更偏向权利价值更具性价比的标的，形成一定的低买高卖与再平衡效果。'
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
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
          animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
          color: ['#8f97d8', '#94a3b8'],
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
          legend: { top: 2, ...EVIL_CHART_BASE_OPTIONS.legend },
          grid: getChartGridOption(),
          xAxis: {
              type: 'category',
              data: selectedDates,
              boundaryGap: false,
              axisTick: { show: false },
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisLabel: {
                  color: '#8fa3b8',
                  fontSize: 11,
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
                  ...createEvilStrategyLineVisual('#8f97d8'),
                  smooth: 0.2,
                  markLine: createStrategyLiveMarker(dates, '2026-12-12', selectedDates)
              },
              {
                  ...lineSeries('沪深300', benchmarkCloses.value),
                  ...createEvilBenchmarkSeriesVisual('rgba(148, 163, 184, 0.72)'),
                  smooth: 0.2
              }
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
                  ? `根据 ${comparison} 的最新综合排名生成调入与调出安排。`
                  : realtimeAdjustments.value.buys.length
                  ? `持仓股今日到达股权登记日或触发风控退出条件，已生成调出及补位调入建议。`
                  : `持仓股今日到达股权登记日或触发风控退出条件，已生成调出建议。`
              : `${realtimeTradeDate.value} 的最新持仓与上一交易日一致，本次无需调仓。`
      }
      return '实时快照未初始化时，先展示当前参考的最新 4 只组合。'
  })

  const activePortfolioSource = computed(() =>
      realtimeRows.value.length ? realtimeRows.value.slice(0, 4) : staticLatestHoldings
  )

  const candidatesByCode = computed(() =>
      new Map(realtimeCandidates.value.map(row => [row.stockCode, row]))
  )

  const enrichedPortfolio = computed<RealtimeRow[]>(() => {
      const baseRows = activePortfolioSource.value.map(row => {
          const candidate = candidatesByCode.value.get(row.stockCode)
          return candidate ? { ...row, ...candidate, weight: row.weight ?? candidate.weight ?? 0.25 } : { ...row, weight: row.weight ?? 0.25 }
      })
      return mergeRightsPortfolioWeights(baseRows, [
          ...realtimeWeightSources.value,
          strategyData.value.latestClosingHoldings,
          strategyData.value.latestHoldings
      ])
  })

  const portfolioCodes = computed(() => new Set(enrichedPortfolio.value.map(row => row.stockCode)))
  const portfolioByCode = computed(() => new Map(enrichedPortfolio.value.map(row => [row.stockCode, row])))

  const sortedPortfolioRows = computed(() => [...enrichedPortfolio.value].sort((left, right) => {
      const leftRank = Number.isInteger(left.currentRank) ? Number(left.currentRank) : Number.POSITIVE_INFINITY
      const rightRank = Number.isInteger(right.currentRank) ? Number(right.currentRank) : Number.POSITIVE_INFINITY
      return leftRank - rightRank
  }))

  const rankingCandidateRows = computed<RealtimeRow[]>(() => {
      if (realtimeCandidates.value.length) {
          return realtimeCandidates.value.map((row, index) => ({
              ...row,
              currentRank: row.currentRank ?? index + 1
          }))
      }
      return sortedPortfolioRows.value
  })

  const displayedPortfolioRows = computed(() =>
      portfolioView.value === 'holdings' ? sortedPortfolioRows.value : rankingCandidateRows.value
  )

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
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine,
      axisLabel: { color: '#8fa3b8', fontSize: 11, hideOverlap: true, ...(chartScaleMode.value === 'log' ? { formatter: formatLogAxisLabel } : {}) }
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

  async function loadRealtimeWeights() {
      if (!canViewPremiumContent.value) return
      try {
          const res: any = await callCloudFunction({
              name: 'getRightsRealtimeInfo',
              data: { action: 'get' }
          })
          const payload = res.result?.data
          if (payload?.hasHoldingsAccess === false) {
              realtimeWeightSources.value = []
              return
          }
          const sources = extractRightsRealtimeWeightSources(payload)
          if (sources.length) {
              realtimeWeightSources.value = sources
          }
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('含权策略实时权重读取失败，使用兜底权重:', error)
      }
  }

  async function loadRealtime(forceRefresh = false) {
      if (!canViewPremiumContent.value) return
      if (forceRefresh) isRealtimeRefreshing.value = true
      const weightsTask = forceRefresh ? loadRealtimeWeights() : Promise.resolve()
      try {
          const res: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: forceRefresh ? 'refreshRightsStrategy' : 'readRightsStrategy' },
              parse: true
          })
          const result = res.result || {}
          const data = result.data || {}
          realtimeRows.value = Array.isArray(data.portfolio) ? data.portfolio : Array.isArray(data.rows) ? data.rows : []
          realtimeCandidates.value = Array.isArray(data.candidates) ? data.candidates : []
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
          await weightsTask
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

  function getShanghaiTodayDate() {
      const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
      }).formatToParts(new Date())
      const today = Object.fromEntries(parts.map(part => [part.type, part.value]))
      return `${today.year}-${today.month}-${today.day}`
  }

  function getStageNaturalDays(row: RealtimeRow) {
      const stageDate = String(row.stageDate || row.progressDate || '').trim().replace(/\//g, '-')
      if (/^\d{4}-\d{2}-\d{2}$/.test(stageDate)) {
          const startTime = new Date(`${stageDate}T12:00:00+08:00`).getTime()
          const todayTime = new Date(`${getShanghaiTodayDate()}T12:00:00+08:00`).getTime()
          if (Number.isFinite(startTime) && Number.isFinite(todayTime)) {
              return Math.max(0, Math.round((todayTime - startTime) / (24 * 60 * 60 * 1000)))
          }
      }
      return toNumber(row.daysInStage)
  }

  function isTimeoutExceeded(days?: number | null) {
      const number = toNumber(days)
      return number !== null && number > 120
  }

  function isTimeoutNear(days?: number | null) {
      const number = toNumber(days)
      return number !== null && number >= 100 && number <= 120
  }

  function getRankZoneClass(rank?: number | null) {
      return !rank || rank > 9 ? 'exit' : rank <= 4 ? 'entry' : 'buffer'
  }

  function getRankZoneLabel(rank?: number | null) {
      return !rank || rank > 9 ? '退出区' : rank <= 4 ? '买入候选区' : '持有缓冲区'
  }

  function getRowWeight(row: RealtimeRow) {
      return portfolioByCode.value.get(row.stockCode)?.weight
  }

  function formatWeight(value?: number | null) {
      const number = toNumber(value)
      if (number === null) return '—'
      const pct = Math.abs(number) <= 1 ? number * 100 : number
      return `${pct.toFixed(2)}%`
  }

  function getRecordDateStatus(value: string) {
      if (!value) return ''
      const recordTime = new Date(`${value}T12:00:00+08:00`).getTime()
      const todayTime = new Date(`${getShanghaiTodayDate()}T12:00:00+08:00`).getTime()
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
      const realtimeTask = canViewPremiumContent.value
          ? Promise.all([loadRealtime(), loadRealtimeWeights()])
          : Promise.resolve()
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
      animation-delay: 0.03s;
  }

  .content-card:nth-child(2) {
      animation-delay: 0.06s;
  }

  .content-card:nth-child(3) {
      animation-delay: 0.09s;
  }

  .content-card:nth-child(4) {
      animation-delay: 0.12s;
  }

  .content-card:nth-child(5) {
      animation-delay: 0.15s;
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
      margin-bottom: 1rem;
  }

  .holdings-actions {
      display: flex;
      align-items: center;
      gap: 0.45rem;
  }

  .holdings-note {
      display: flex;
      align-items: center;
      padding: 0.75rem 0.9rem;
      margin-bottom: 0.85rem;
      background: var(--rights-theme-soft);
      border: 1px solid var(--rights-theme-border);
      border-radius: 8px;
      gap: 0.7rem;
  }

  .holdings-note strong {
      flex: 0 0 auto;
      font-size: 0.85rem;
      color: #c4c9ee;
      line-height: 1.6;
  }

  .holdings-note span {
      font-size: 0.82rem;
      color: #aebfd3;
      line-height: 1.6;
  }

  .rank-rule-strip {
      display: grid;
      margin-bottom: 1.25rem;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.65rem;
  }

  .rank-rule-strip span {
      padding: 0.55rem 0.7rem;
      font-size: 0.8rem;
      text-align: center;
      border-radius: 7px;
      font-weight: 600;
  }

  .rank-rule-strip .entry {
      color: #86efac;
      background: rgb(34 197 94 / 10%);
      border: 1px solid rgb(34 197 94 / 28%);
  }

  .rank-rule-strip .buffer {
      color: #c4c9ee;
      background: rgb(143 151 216 / 12%);
      border: 1px solid rgb(143 151 216 / 30%);
  }

  .rank-rule-strip .exit {
      color: #fca5a5;
      background: rgb(217 83 79 / 10%);
      border: 1px solid rgb(217 83 79 / 28%);
  }

  .position-management-note {
      display: flex;
      align-items: flex-start;
      padding: 0.75rem 0.9rem;
      margin: -0.35rem 0 1.25rem;
      background: rgb(143 151 216 / 8%);
      border: 1px solid rgb(143 151 216 / 24%);
      border-radius: 8px;
      gap: 0.7rem;
  }

  .position-management-note strong {
      font-size: 0.85rem;
      color: #c4c9ee;
      flex: 0 0 auto;
      line-height: 1.6;
  }

  .position-management-note span {
      font-size: 0.82rem;
      color: #aebfd3;
      line-height: 1.6;
  }

  .portfolio-view-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
      gap: 0.75rem;
  }

  .portfolio-view-header .section-heading {
      margin-bottom: 0;
  }

  .section-heading {
      margin: 0 0 0.75rem;
      font-size: 1.05rem;
      color: #fff;
  }

  .portfolio-view-toggle {
      display: inline-flex;
      gap: 0.45rem;
  }

  .portfolio-view-toggle button {
      display: inline-flex;
      align-items: center;
      padding: 0.38rem 0.5rem 0.38rem 0.7rem;
      font-size: 0.8rem;
      color: #94a3b8;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 999px;
      cursor: pointer;
      gap: 0.45rem;
      transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
  }

  .portfolio-view-toggle button:hover {
      color: #d8e4f2;
      border-color: rgb(143 151 216 / 38%);
  }

  .portfolio-view-toggle button.active {
      color: #c4c9ee;
      background: rgb(143 151 216 / 14%);
      border-color: rgb(143 151 216 / 45%);
      box-shadow: inset 0 0 0 1px rgb(143 151 216 / 10%);
  }

  .portfolio-view-toggle em {
      display: grid;
      min-width: 1.45rem;
      height: 1.45rem;
      font-size: 0.72rem;
      color: #9fb2cc;
      background: rgb(0 0 0 / 24%);
      border-radius: 999px;
      place-items: center;
      font-style: normal;
      font-weight: 700;
  }

  .portfolio-view-toggle button.active em {
      color: #16182c;
      background: var(--rights-theme);
  }

  .adjustment-note {
      margin: 0 0 1rem;
      font-size: 0.82rem;
      color: #9fb2cc;
      line-height: 1.6;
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

  .combined-table-container {
      margin-bottom: 0;
      overflow-x: auto;
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
  }

  .combined-portfolio-table {
      width: 100%;
      min-width: 820px;
      border-collapse: collapse;
      font-variant-numeric: tabular-nums;
  }

  .combined-portfolio-table th,
  .combined-portfolio-table td {
      padding: 0.72rem 0.5rem;
      font-size: 0.8rem;
      text-align: center;
      white-space: nowrap;
      border-bottom: 1px solid rgb(255 255 255 / 7%);
  }

  .combined-portfolio-table th {
      color: #d8e4f2;
      background: rgb(0 0 0 / 25%);
      font-weight: 700;
  }

  .combined-portfolio-table td {
      color: #b0c4de;
  }

  .combined-portfolio-table tbody tr:last-child td {
      border-bottom: 0;
  }

  .combined-portfolio-table tbody tr:hover {
      background: rgb(143 151 216 / 10%);
  }

  .combined-portfolio-table .rank-cell {
      color: #d8e4f2;
      font-weight: 700;
  }

  .combined-portfolio-table .code-cell {
      font-family: monospace;
      font-size: 0.82rem;
      letter-spacing: 0.02em;
      color: #94a3b8;
      font-weight: 600;
  }

  .combined-portfolio-table .name-cell {
      color: #fff;
      font-weight: 700;
  }

  .combined-portfolio-table .rights-cell {
      color: #ff6b6b;
      font-weight: 700;
  }

  .announce-date-cell {
      font-variant-numeric: tabular-nums;
  }

  .announce-date-cell small {
      display: inline-flex;
      align-items: center;
      padding: 0.14rem 0.34rem;
      margin-left: 0.32rem;
      font-size: 0.68rem;
      line-height: 1;
      color: #9fb2cc;
      background: rgb(148 163 184 / 12%);
      border: 1px solid rgb(148 163 184 / 22%);
      border-radius: 999px;
  }

  .announce-date-cell.is-timeout-near {
      color: #fbbf24;
      font-weight: 600;
  }

  .announce-date-cell.is-timeout-near small {
      color: #fde68a;
      background: rgb(251 191 36 / 14%);
      border-color: rgb(251 191 36 / 28%);
  }

  .announce-date-cell.is-timeout-exceeded {
      color: #fca5a5;
      font-weight: 600;
  }

  .announce-date-cell.is-timeout-exceeded small {
      color: #fecaca;
      background: rgb(239 68 68 / 18%);
      border-color: rgb(239 68 68 / 36%);
  }

  .rank-zone-badge {
      display: inline-block;
      padding: 0.18rem 0.48rem;
      font-size: 0.75rem;
      border-radius: 999px;
      font-weight: 600;
  }

  .rank-zone-badge.entry {
      color: #86efac;
      background: rgb(34 197 94 / 12%);
      border: 1px solid rgb(34 197 94 / 30%);
  }

  .rank-zone-badge.buffer {
      color: #c4c9ee;
      background: rgb(143 151 216 / 14%);
      border: 1px solid rgb(143 151 216 / 32%);
  }

  .rank-zone-badge.exit {
      color: #fca5a5;
      background: rgb(217 83 79 / 12%);
      border: 1px solid rgb(217 83 79 / 30%);
  }

  .ranking-buffer-start td {
      border-top: 2px solid rgb(143 151 216 / 42%);
  }

  .ranking-exit-start td {
      border-top: 2px solid rgb(217 83 79 / 40%);
  }

  .portfolio-ranking-row {
      background: rgb(143 151 216 / 9%);
  }

  .portfolio-ranking-row:hover {
      background: rgb(143 151 216 / 14%);
  }

  .is-ranking-view .portfolio-ranking-row {
      background: rgb(143 151 216 / 22%);
  }

  .is-ranking-view .portfolio-ranking-row:hover {
      background: rgb(143 151 216 / 28%);
  }

  .target-weight {
      color: #c4c9ee !important;
      font-weight: 700;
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

      .holdings-note {
          align-items: flex-start;
          flex-direction: column;
          gap: 0.3rem;
      }

      .rank-rule-strip {
          grid-template-columns: 1fr;
      }

      .position-management-note {
          flex-direction: column;
          gap: 0.3rem;
      }

      .portfolio-view-header {
          align-items: flex-start;
          flex-direction: column;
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

  }
  .chart-title-row { display: flex; align-items: center; gap: 0.75rem; }

  @media (min-width: 769px) { .nav-chart-header { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; column-gap: 0.75rem; } .nav-chart-header .chart-title-row { display: contents; } }
  @media (max-width: 768px) { .nav-chart-header { align-items: flex-start; flex-direction: column; } .nav-chart-header .chart-title-row { justify-content: space-between; gap: 0.5rem; width: 100%; } .nav-chart-header .chart-title-row .card-title { padding-left: 0.65rem; margin-bottom: 0; font-size: 1.08rem; white-space: nowrap; } .nav-chart-header .chart-scale-toggle { flex: 0 0 auto; } .nav-chart-header .chart-scale-button { padding: 0 0.5rem; font-size: 0.78rem; } .nav-chart-header + .echart-container { height: 300px; } }
</style>

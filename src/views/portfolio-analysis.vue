<template>
  <div class="page-wrapper" :style="cssVars">
    <div class="main-container">

      <div class="page-header">
        <router-link to="/home" class="back-button">
          ← 返回主页
        </router-link>

        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="portfolio-lab" />
          组合实验室
        </h1>
        <p class="subtitle">
          基于真实数据。自由配置，探索组合的化学反应。
        </p>
      </div>

      <StrategyLoading
        v-if="!dataReady"
        title="正在准备组合实验室"
        description="对齐策略数据与可用回测区间"
        monogram="LAB"
        icon-type="portfolio-lab"
        :steps="['策略数据', '时间交集', '分析模型']"
      />

      <div v-else class="content-card config-card">
        <div class="card-header-row">
          <h2 class="card-title no-margin">参数配置</h2>
          <div class="config-header-actions">
            <button
              type="button"
              class="conservative-help-trigger"
              @mouseenter="showMetricTooltip($event, metricHelpText.conservativeFactor)"
              @focus="showMetricTooltip($event, metricHelpText.conservativeFactor)"
              @mouseleave="hideMetricTooltip"
              @blur="hideMetricTooltip"
            >
              <span>保守系数</span>
              <span class="info-icon">i</span>
            </button>
            <div :class="['weight-indicator', { 'warning': totalWeight !== 100 }]">
              总权重: {{ totalWeight }}%
              <span v-if="totalWeight !== 100" class="warning-text">(目标 100%)</span>
            </div>
          </div>
        </div>

        <div class="config-grid">
          <div class="strategy-inputs">
            <div v-for="strat in strategies" :key="strat.id" class="input-row">
              <div class="strategy-label-cell">
                <input
                  :id="`strategy-${strat.id}`"
                  class="strategy-checkbox"
                  type="checkbox"
                  v-model="strat.selected"
                  :aria-label="strat.name"
                  @change="handleSelectionChange"
                />
                <button
                  v-if="hasStrategyAction(strat.id)"
                  type="button"
                  class="strategy-name-action"
                  :title="getStrategyActionTitle(strat.id)"
                  @click.stop.prevent="handleStrategyActionClick(strat)"
                >
                  {{ strat.name }}
                </button>
                <label v-else class="name strategy-name-label" :for="`strategy-${strat.id}`" :title="strat.description">
                  {{ strat.name }}
                </label>
                <span
                  v-if="strat.id === ALL_WEATHER_ID && leverageConfig.enabled"
                  class="inline-leverage-badge"
                >
                  {{ formatLeverageMultiplier(cleanLeverageMultiplier) }}
                </span>
              </div>
              <div class="slider-container" :class="{ disabled: !strat.selected }">
                <input type="range" v-model.number="strat.weight" min="0" max="100" step="5" :disabled="!strat.selected">
                <div class="number-input-wrapper">
                  <input type="number" v-model.number="strat.weight" :disabled="!strat.selected">
                  <span class="unit">%</span>
                </div>
              </div>
              <label class="conservative-field" :class="{ disabled: !strat.selected }">
                <span>保守系数</span>
                <input
                  type="number"
                  v-model.number="strat.conservativeFactor"
                  min="0"
                  max="1"
                  step="0.05"
                  :disabled="!strat.selected"
                  @change="normalizeConservativeFactor(strat)"
                />
              </label>
            </div>
          </div>

          <div class="action-area">
            <div class="date-picker-group">
              <label>回测时间范围 (已自动对齐交集)</label>
              <div class="date-inputs">
                <input type="date" v-model="startDate" :min="minDate" :max="maxDate" class="cyber-input" />
                <span class="separator">至</span>
                <input type="date" v-model="endDate" :min="minDate" :max="maxDate" class="cyber-input" />
              </div>
            </div>

            <div class="action-buttons">
              <button type="button" class="rebalance-setting-trigger" @click="openRebalanceModal">
                <span class="rebalance-setting-summary">
                  <span>再平衡</span>
                  <strong>{{ rebalanceRuleText }}</strong>
                </span>
                <span class="rebalance-setting-action">设置</span>
              </button>

              <button class="run-btn" @click="runAnalysis" :disabled="isLoading || totalWeight !== 100 || !dataReady">
                {{ dataStatusText }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <StrategyLoading
        v-if="isLoading && dataReady"
        mode="panel"
        title="正在计算组合结果"
        description="合成净值、相关性与风险收益指标"
        monogram="CALC"
        icon-type="portfolio-lab"
      />

      <div v-if="showRebalanceModal" class="modal-backdrop" @click.self="closeRebalanceModal">
        <div class="leverage-modal rebalance-modal">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">再平衡设置</h2>
              <p class="modal-subtitle">选择本次组合回测恢复目标权重的触发方式。</p>
            </div>
            <button type="button" class="modal-close" @click="closeRebalanceModal">×</button>
          </div>

          <div class="rebalance-options">
            <label :class="['rebalance-option', { active: rebalanceDraft.mode === 'threshold' }]">
              <input v-model="rebalanceDraft.mode" type="radio" value="threshold" />
              <span>
                <strong>相对阈值偏离再平衡</strong>
                <small>任一策略的相对权重偏离超过阈值后，整体恢复目标权重。</small>
              </span>
            </label>

            <label v-if="rebalanceDraft.mode === 'threshold'" class="rebalance-parameter-field">
              <span>偏离阈值</span>
              <div class="rebalance-number-input">
                <input
                  v-model.number="rebalanceDraft.threshold"
                  type="number"
                  min="1"
                  max="100"
                  step="5"
                  class="cyber-input"
                />
                <span>%</span>
              </div>
            </label>

            <label :class="['rebalance-option', { active: rebalanceDraft.mode === 'time' }]">
              <input v-model="rebalanceDraft.mode" type="radio" value="time" />
              <span>
                <strong>时间再平衡</strong>
                <small>按自然季度、自然半年或自然年，在周期首个共同交易日收盘后恢复目标权重。</small>
              </span>
            </label>

            <label v-if="rebalanceDraft.mode === 'time'" class="rebalance-parameter-field">
              <span>再平衡频率</span>
              <select v-model.number="rebalanceDraft.intervalMonths" class="cyber-input">
                <option :value="3">每三个月</option>
                <option :value="6">每半年（六个月）</option>
                <option :value="12">每年一次</option>
                <option :value="24">每两年一次</option>
              </select>
            </label>

            <div v-if="rebalanceDraft.mode === 'time'" class="rebalance-time-note">
              <strong>时间点说明</strong>
              <p>{{ rebalanceDraftTimeDescription }}</p>
              <p>“共同交易日”是所选策略均有有效净值数据的日期。</p>
            </div>
          </div>

          <p class="modal-footnote">回测首日为初始建仓，不计入再平衡次数。</p>

          <div class="modal-actions">
            <button type="button" class="modal-secondary-btn" @click="closeRebalanceModal">取消</button>
            <button type="button" class="modal-primary-btn" @click="confirmRebalanceSettings">应用</button>
          </div>
        </div>
      </div>

      <div v-if="showLeverageModal" class="modal-backdrop" @click.self="closeLeverageModal">
        <div class="leverage-modal">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">全天候杠杆设置</h2>
              <p class="modal-subtitle">设置只作用于组合中的全天候策略成分。</p>
            </div>
            <button type="button" class="modal-close" @click="closeLeverageModal">×</button>
          </div>

          <label class="modal-toggle-row">
            <input type="checkbox" v-model="leverageConfig.enabled" />
            <span>启用杠杆增强</span>
          </label>

          <div v-if="!allWeatherSelected" class="modal-note">
            当前未勾选全天候策略，配置会在勾选后参与回测。
          </div>

          <div class="modal-fields">
            <label class="modal-field">
              <span>杠杆倍数</span>
              <input
                type="number"
                v-model.number="leverageConfig.multiplier"
                min="1"
                max="3"
                step="0.1"
                class="cyber-input"
                :disabled="!leverageConfig.enabled"
              />
            </label>
            <label class="modal-field">
              <span>融资成本 (%/年)</span>
              <input
                type="number"
                v-model.number="leverageConfig.financingRate"
                min="0"
                max="30"
                step="0.1"
                class="cyber-input"
                :disabled="!leverageConfig.enabled"
              />
            </label>
          </div>

          <div class="leverage-metrics">
            <div>
              <span>总持仓</span>
              <strong>{{ leverageExposureText }}</strong>
            </div>
            <div>
              <span>融资部分</span>
              <strong>{{ leverageBorrowedText }}</strong>
            </div>
            <div>
              <span>当前状态</span>
              <strong>{{ leverageStatusText }}</strong>
            </div>
          </div>

          <p class="modal-footnote">
            融资成本按自然日折算，只对超过 100% 的融资部分扣减。
          </p>

          <div class="modal-actions">
            <button type="button" class="modal-secondary-btn" @click="closeLeverageModal">取消</button>
            <button type="button" class="modal-primary-btn" @click="confirmLeverageSettings">完成</button>
          </div>
        </div>
      </div>

      <div v-if="activeStrategyInfo" class="modal-backdrop" @click.self="closeStrategyInfoModal">
        <div class="strategy-info-modal">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">{{ activeStrategyInfo.title }}</h2>
              <p class="modal-subtitle">{{ activeStrategyInfo.subtitle }}</p>
            </div>
            <button type="button" class="modal-close" @click="closeStrategyInfoModal">×</button>
          </div>

          <div class="strategy-info-body">
            <p v-for="paragraph in activeStrategyInfo.paragraphs" :key="paragraph">
              {{ paragraph }}
            </p>
          </div>

          <div class="modal-actions">
            <button type="button" class="modal-primary-btn" @click="closeStrategyInfoModal">我知道了</button>
          </div>
        </div>
      </div>

      <div
        v-if="metricTooltip.visible"
        :class="['metric-floating-tooltip', `metric-floating-tooltip--${metricTooltip.placement}`]"
        :style="{ left: metricTooltip.x + 'px', top: metricTooltip.y + 'px' }"
      >
        {{ metricTooltip.text }}
      </div>

      <div v-if="analysisDone" class="analysis-results">

        <div class="content-card">
          <h2 class="card-title">净值走势对比</h2>
          <p class="card-description">
            粗线为合成的组合策略 (再平衡：{{ rebalanceRuleText }}，单边交易费用: {{ formatPlainPercent(TRANSACTION_FEE_RATE) }})，细线为各成分策略。区间：{{ startDate }} 至 {{ endDate }}
          </p>
          <div
            :class="['leverage-result-strip', 'transaction-cost-strip', { 'has-leverage': leverageSummary.enabled }]"
          >
            <div>
              <span>再平衡规则</span>
              <strong>{{ rebalanceRuleText }}</strong>
            </div>
            <div>
              <span>再平衡次数</span>
              <strong>{{ transactionCostSummary.rebalanceCount }} 次</strong>
            </div>
            <div>
              <span>单边交易费用</span>
              <strong>{{ formatPlainPercent(TRANSACTION_FEE_RATE) }}</strong>
            </div>
            <div>
              <span>累计交易费用</span>
              <strong>{{ transactionCostSummary.totalCost }}%</strong>
            </div>
            <div v-if="leverageSummary.enabled">
              <span>全天候杠杆</span>
              <strong>{{ formatLeverageMultiplier(leverageSummary.multiplier) }}</strong>
            </div>
            <div v-if="leverageSummary.enabled">
              <span>融资成本</span>
              <strong>{{ formatPlainPercent(leverageSummary.financingRate) }}/年</strong>
            </div>
            <div v-if="leverageSummary.enabled">
              <span>累计扣减</span>
              <strong>{{ leverageSummary.totalFinancingCost }}%</strong>
            </div>
          </div>
          <div ref="chartContainer" class="echart-container"></div>
        </div>

        <div class="content-card">
          <h2 class="card-title">策略表现对比统计</h2>
          <div class="table-container" style="margin-top: 1rem;">
            <table class="comparison-table experience-table">
              <thead>
                <tr>
                  <th class="sticky-col-header">策略名称</th>
                  <th>总收益率</th>
                  <th>年化收益</th>
                  <th>保守后年化</th>
                  <th>年化波动率</th>
                  <th>夏普比率</th>
                  <th>最大回撤</th>
                  <th>卡玛比率</th>
                </tr>
              </thead>
              <tbody>
                <tr class="highlight-row">
                  <td class="sticky-col">🧪 组合策略</td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'totalReturn', true, 'return')">
                    {{ portfolioStats.totalReturn }}%
                  </td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'annualizedReturn', true, 'return')">
                    {{ portfolioStats.annualizedReturn }}%
                  </td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'conservativeAnnualizedReturn', true, 'return')">
                    {{ portfolioStats.conservativeAnnualizedReturn }}%
                  </td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'volatility', false)">
                    {{ portfolioStats.volatility }}%
                  </td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'sharpe', true)">
                    {{ portfolioStats.sharpe }}
                  </td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'maxDrawdown', true, 'drawdown')">
                    {{ portfolioStats.maxDrawdown }}%
                  </td>
                  <td :class="getPerformanceCellClass(portfolioStats, 'calmar', true)">
                    {{ portfolioStats.calmar }}
                  </td>
                </tr>
                <tr v-for="stat in individualStats" :key="stat.name">
                  <td class="sticky-col">{{ stat.name }}</td>
                  <td :class="getPerformanceCellClass(stat, 'totalReturn', true, 'return')">
                    {{ stat.totalReturn }}%
                  </td>
                  <td :class="getPerformanceCellClass(stat, 'annualizedReturn', true, 'return')">
                    {{ stat.annualizedReturn }}%
                  </td>
                  <td :class="getPerformanceCellClass(stat, 'conservativeAnnualizedReturn', true, 'return')">
                    {{ stat.conservativeAnnualizedReturn }}%
                  </td>
                  <td :class="getPerformanceCellClass(stat, 'volatility', false)">
                    {{ stat.volatility }}%
                  </td>
                  <td :class="getPerformanceCellClass(stat, 'sharpe', true)">
                    {{ stat.sharpe }}
                  </td>
                  <td :class="getPerformanceCellClass(stat, 'maxDrawdown', true, 'drawdown')">
                    {{ stat.maxDrawdown }}%
                  </td>
                  <td :class="getPerformanceCellClass(stat, 'calmar', true)">
                    {{ stat.calmar }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">持有体验指标</h2>
          <p class="card-description">
            用更贴近日常持有感受的指标，观察策略是否经常创新高、正收益周期是否稳定，以及最长需要等待多久重新创新高。
          </p>
          <div class="table-container" style="margin-top: 1rem;">
            <table class="comparison-table experience-table holding-experience-table">
              <thead>
                <tr>
                  <th class="sticky-col-header">策略名称</th>
                  <th>创新高率</th>
                  <th>日胜率</th>
                  <th>周胜率</th>
                  <th>月胜率</th>
                  <th>年胜率</th>
                  <th>最长未创新高</th>
                  <th>
                    收益偏度
                    <span
                      class="metric-help"
                      tabindex="0"
                      @mouseenter="showMetricTooltip($event, metricHelpText.returnSkewness)"
                      @focus="showMetricTooltip($event, metricHelpText.returnSkewness)"
                      @mouseleave="hideMetricTooltip"
                      @blur="hideMetricTooltip"
                    >
                      ?
                    </span>
                  </th>
                  <th>
                    溃疡指数
                    <span
                      class="metric-help"
                      tabindex="0"
                      @mouseenter="showMetricTooltip($event, metricHelpText.ulcerIndex)"
                      @focus="showMetricTooltip($event, metricHelpText.ulcerIndex)"
                      @mouseleave="hideMetricTooltip"
                      @blur="hideMetricTooltip"
                    >
                      ?
                    </span>
                  </th>
                  <th>
                    收益痛苦比
                    <span
                      class="metric-help"
                      tabindex="0"
                      @mouseenter="showMetricTooltip($event, metricHelpText.gainPainRatio)"
                      @focus="showMetricTooltip($event, metricHelpText.gainPainRatio)"
                      @mouseleave="hideMetricTooltip"
                      @blur="hideMetricTooltip"
                    >
                      ?
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr class="highlight-row">
                  <td class="sticky-col">🧪 组合策略</td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'highWatermarkRate', true, 'rate')">
                    {{ portfolioExperienceStats.highWatermarkRate }}%
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'dailyWinRate', true, 'rate')">
                    {{ portfolioExperienceStats.dailyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'weeklyWinRate', true, 'rate')">
                    {{ portfolioExperienceStats.weeklyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'monthlyWinRate', true, 'rate')">
                    {{ portfolioExperienceStats.monthlyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'yearlyWinRate', true, 'rate')">
                    {{ portfolioExperienceStats.yearlyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'longestNoHighDays', false, 'noHigh')">
                    {{ portfolioExperienceStats.longestNoHighDays }}天
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'returnSkewness', true, 'skewness')">
                    {{ portfolioExperienceStats.returnSkewness }}
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'ulcerIndex', false, 'ulcer')">
                    {{ portfolioExperienceStats.ulcerIndex }}%
                  </td>
                  <td :class="getExperienceCellClass(portfolioExperienceStats, 'gainPainRatio', true, 'gainPain')">
                    {{ portfolioExperienceStats.gainPainRatio }}
                  </td>
                </tr>
                <tr v-for="stat in individualExperienceStats" :key="stat.name">
                  <td class="sticky-col">{{ stat.name }}</td>
                  <td :class="getExperienceCellClass(stat, 'highWatermarkRate', true, 'rate')">
                    {{ stat.highWatermarkRate }}%
                  </td>
                  <td :class="getExperienceCellClass(stat, 'dailyWinRate', true, 'rate')">
                    {{ stat.dailyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(stat, 'weeklyWinRate', true, 'rate')">
                    {{ stat.weeklyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(stat, 'monthlyWinRate', true, 'rate')">
                    {{ stat.monthlyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(stat, 'yearlyWinRate', true, 'rate')">
                    {{ stat.yearlyWinRate }}%
                  </td>
                  <td :class="getExperienceCellClass(stat, 'longestNoHighDays', false, 'noHigh')">
                    {{ stat.longestNoHighDays }}天
                  </td>
                  <td :class="getExperienceCellClass(stat, 'returnSkewness', true, 'skewness')">
                    {{ stat.returnSkewness }}
                  </td>
                  <td :class="getExperienceCellClass(stat, 'ulcerIndex', false, 'ulcer')">
                    {{ stat.ulcerIndex }}%
                  </td>
                  <td :class="getExperienceCellClass(stat, 'gainPainRatio', true, 'gainPain')">
                    {{ stat.gainPainRatio }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">组合月度/年度收益表</h2>
          <p class="card-description">颜色深浅代表涨跌幅强度。</p>
          <div class="table-container heatmap-container">
            <table class="heatmap-table">
              <thead>
                <tr>
                  <th class="sticky-col-header">年份</th>
                  <th v-for="m in 12" :key="m">{{ m }}月</th>
                  <th>年度</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="yearData in monthlyReturns" :key="yearData.year">
                  <td class="sticky-col year-cell">{{ yearData.year }}</td>
                  <td v-for="(val, idx) in yearData.months" :key="idx" :style="getHeatmapStyle(val)" class="month-cell">
                    {{ val !== null ? val + '%' : '-' }}
                  </td>
                  <td class="year-total-cell" :style="getHeatmapStyle(yearData.total)">
                    {{ yearData.total }}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <div class="card-header-row">
            <div class="title-with-tooltip">
              <h2 class="card-title no-margin">蒙特卡洛未来模拟</h2>
              <div
                class="info-icon-wrapper"
                tabindex="0"
                @mouseenter="showMetricTooltip($event, metricHelpText.monteCarlo)"
                @focus="showMetricTooltip($event, metricHelpText.monteCarlo)"
                @mouseleave="hideMetricTooltip"
                @blur="hideMetricTooltip"
              >
                <span class="info-icon">i</span>
              </div>
            </div>

            <div class="year-selector">
              <label>预测时长：</label>
              <select v-model="mcYears" @change="runMonteCarlo" class="cyber-input select-arrow">
                <option :value="1">未来 1 年</option>
                <option :value="2">未来 2 年</option>
                <option :value="3">未来 3 年</option>
                <option :value="4">未来 4 年</option>
                <option :value="5">未来 5 年</option>
              </select>
            </div>
          </div>

          <p class="card-description">
            基于当前组合历史日收益重采样生成 1000 条潜在未来路径，并按保守系数折减历史平均收益。阴影区域代表 90% 的概率区间。
          </p>

          <div class="mc-layout">
            <div ref="mcChartContainer" class="echart-container mc-chart"></div>

            <div class="mc-stats">
              <div class="stat-box optimistic">
                <span class="label">乐观预期 (95分位)</span>
                <span class="value">+{{ mcStats.p95 }}%</span>
                <span class="sub">资产翻 {{ mcStats.p95X }} 倍</span>
              </div>
              <div class="stat-box median">
                <span class="label">中性预期 (中位数)</span>
                <span class="value">+{{ mcStats.p50 }}%</span>
                <span class="sub">资产翻 {{ mcStats.p50X }} 倍</span>
              </div>
              <div class="stat-box pessimistic">
                <span class="label">悲观预期 (5分位)</span>
                <span class="value" :class="{'negative': parseFloat(mcStats.p05) < 0}">{{ mcStats.p05 }}%</span>
                <span class="sub">资产变为 {{ mcStats.p05X }} 倍</span>
              </div>
              <div class="mc-risk-grid">
                <div class="mc-risk-item">
                  <span class="label">持有期限</span>
                  <span class="value">{{ mcYears }} 年</span>
                </div>
                <div class="mc-risk-item">
                  <span class="label">期末亏损概率</span>
                  <span class="value">{{ mcStats.lossProbability }}%</span>
                </div>
                <div class="mc-risk-item">
                  <span class="label">回撤超 10%</span>
                  <span class="value">{{ mcStats.drawdown10Probability }}%</span>
                </div>
                <div class="mc-risk-item">
                  <span class="label">回撤超 20%</span>
                  <span class="value">{{ mcStats.drawdown20Probability }}%</span>
                </div>
                <div class="mc-risk-item">
                  <span class="label">最大回撤中位数</span>
                  <span class="value">{{ mcStats.medianMaxDrawdown }}%</span>
                </div>
                <div class="mc-risk-item wide">
                  <span class="label">最差 5% 情景最大回撤</span>
                  <span class="value">{{ mcStats.tailMaxDrawdown }}%</span>
                </div>
              </div>

              <div class="mc-drawdown-distribution">
                <span class="label">模拟最大回撤分布</span>
                <div v-for="item in mcDrawdownDistribution" :key="item.range" class="mc-dd-row">
                  <span>{{ item.range }}</span>
                  <div class="mc-dd-bar-bg"><div class="mc-dd-bar" :style="{ width: item.percent + '%' }"></div></div>
                  <strong>{{ item.percent.toFixed(1) }}%</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid-two-col contribution-grid">

          <div class="content-card full-height">
            <h2 class="card-title">策略收益与风险贡献</h2>
            <p class="card-description">收益贡献按回测中的实际持仓盈亏累计；风险贡献按目标权重和日收益协方差计算。风险放大倍数高于 1，表示其波动贡献高于资金占比。</p>
            <div class="table-container">
              <table class="contribution-table">
                <thead>
                  <tr>
                    <th class="sticky-col-header">策略</th>
                    <th>资金占比</th>
                    <th>收益贡献</th>
                    <th>风险贡献</th>
                    <th>风险放大</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in strategyContributions" :key="item.name">
                    <td class="sticky-col">{{ item.name }}</td>
                    <td>{{ item.weight }}%</td>
                    <td :class="item.returnContributionValue >= 0 ? 'positive' : 'negative-return'">{{ item.returnContribution }}%</td>
                    <td>{{ item.riskContribution }}%</td>
                    <td :class="{ 'risk-warning': item.riskAmplificationValue > 1 }">{{ item.riskAmplification }}x</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="content-card full-height">
            <h2 class="card-title">尾部风险摘要</h2>
            <p class="card-description">基于历史日收益率：VaR/CVaR 反映单日极端损失，连续区间固定为 20 个交易日。</p>
            <div class="tail-risk-grid">
              <div class="tail-risk-item">
                <span class="tail-risk-label">95% VaR（单日）<span class="metric-help" tabindex="0" @mouseenter="showMetricTooltip($event, metricHelpText.var95)" @focus="showMetricTooltip($event, metricHelpText.var95)" @mouseleave="hideMetricTooltip" @blur="hideMetricTooltip">i</span></span>
                <strong>{{ tailRiskStats.var95 }}%</strong>
              </div>
              <div class="tail-risk-item">
                <span class="tail-risk-label">95% CVaR（单日）<span class="metric-help" tabindex="0" @mouseenter="showMetricTooltip($event, metricHelpText.cvar95)" @focus="showMetricTooltip($event, metricHelpText.cvar95)" @mouseleave="hideMetricTooltip" @blur="hideMetricTooltip">i</span></span>
                <strong>{{ tailRiskStats.cvar95 }}%</strong>
              </div>
              <div class="tail-risk-item"><span>最差月份</span><strong>{{ tailRiskStats.worstMonth }}%</strong><small>{{ tailRiskStats.worstMonthLabel }}</small></div>
              <div class="tail-risk-item"><span>最差连续 20 日</span><strong>{{ tailRiskStats.worstRollingPeriod }}%</strong><small>{{ tailRiskStats.worstRollingPeriodLabel }}</small></div>
            </div>
          </div>

        </div>

        <div class="content-card">
          <h2 class="card-title">滚动风险趋势</h2>
          <p class="card-description">60 个交易日滚动年化波动率与策略间平均相关性；相关性越高，组合分散化效果越弱。</p>
          <div class="rolling-chart-grid">
            <div ref="rollingVolatilityChartContainer" class="echart-container rolling-chart"></div>
            <div ref="rollingCorrelationChartContainer" class="echart-container rolling-chart"></div>
          </div>
        </div>

        <div class="grid-two-col">

          <div class="content-card full-height">
            <h2 class="card-title">策略相关性矩阵</h2>
            <p class="card-description">基于选中时间段内的日收益率计算。</p>
            <div class="correlation-grid" :style="{ gridTemplateColumns: `minmax(64px, 1.25fr) repeat(${individualStats.length}, minmax(0, 1fr))` }">
              <div class="correlation-corner">相关度</div>
              <div v-for="stat in individualStats" :key="stat.name" class="correlation-header" :title="stat.name">
                {{ getCorrelationLabel(stat.name) }}
              </div>
              <template v-for="(row, rIndex) in correlationMatrix" :key="rIndex">
                <div class="correlation-row-header" :title="individualStats[rIndex]?.name">
                  {{ getCorrelationLabel(individualStats[rIndex]?.name || '') }}
                </div>
                <div v-for="(val, cIndex) in row" :key="cIndex" class="correlation-cell" :style="getCorrelationStyle(val)">
                  {{ val.toFixed(2) }}
                </div>
              </template>
            </div>
          </div>

          <div class="content-card full-height">
            <h2 class="card-title">组合回撤深度分布</h2>
            <p class="card-description">统计不同回撤深度的出现频次。</p>
            <div class="drawdown-dist-chart">
              <div v-for="(item, index) in drawdownDistribution" :key="index" class="dist-row">
                <div class="dist-info">
                  <span class="dist-label">{{ item.range }}</span>
                  <span class="dist-count">{{ item.count }}次</span>
                </div>
                <div class="dist-bar-bg">
                  <div class="dist-bar" :style="{ width: item.percent + '%' }"></div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div class="content-card">
          <h2 class="card-title">历史重大回撤与最拖累策略 (Top 10)</h2>
          <p class="card-description">最拖累策略按该回撤从高点至谷底期间的实际持仓盈亏识别；回撤贡献表示该策略将组合从高点拉低了多少个绝对百分点，各策略贡献相加等于组合最大回撤。</p>
          <div class="table-container" style="margin-top: 1rem;">
            <table class=" risk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>开始日期</th>
                  <th>谷底日期</th>
                  <th>恢复日期</th>
                  <th>最大回撤</th>
                  <th>最拖累策略</th>
                  <th>
                    回撤贡献
                    <span
                      class="metric-help"
                      tabindex="0"
                      @mouseenter="showMetricTooltip($event, metricHelpText.drawdownContribution)"
                      @focus="showMetricTooltip($event, metricHelpText.drawdownContribution)"
                      @mouseleave="hideMetricTooltip"
                      @blur="hideMetricTooltip"
                    >i</span>
                  </th>
                  <th>回撤期</th>
                  <th>修复期</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(dd, index) in top10Drawdowns" :key="index">
                  <td>{{ index + 1 }}</td>
                  <td>{{ dd.startDate }}</td>
                  <td>{{ dd.troughDate }}</td>
                  <td>{{ dd.endDate }}</td>
                  <td class="negative">{{ dd.drawdown }}%</td>
                  <td>{{ dd.mostDragStrategy }}</td>
                  <td class="negative-return">{{ dd.mostDragContribution === '--' ? '--' : dd.mostDragContribution + '%' }}</td>
                  <td>{{ dd.ddDays }}天</td>
                  <td>{{ dd.fixDays }}天</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref, shallowRef, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
  import * as echarts from '@/plugins/echarts/core'
  import { XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/core'
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import {
      calculateCorrelation as calculateStrategyCorrelation,
      calculateDrawdownAnalysis as calculateStrategyDrawdownAnalysis,
      calculateMonthlyReturns as calculateStrategyMonthlyReturns,
      calculateStats as calculateStrategyStats,
      DEFAULT_TRADING_DAYS,
      getDailyReturns as getStrategyDailyReturns
  } from '@/utils/strategyMetrics'
  const mcYears = ref(1) // 默认预测1年
  const mcChartContainer = ref<HTMLElement | null>(null)
  const rollingVolatilityChartContainer = ref<HTMLElement | null>(null)
  const rollingCorrelationChartContainer = ref<HTMLElement | null>(null)
  let mcChart: echarts.ECharts | null = null
  let rollingVolatilityChart: echarts.ECharts | null = null
  let rollingCorrelationChart: echarts.ECharts | null = null
  const mcStats = ref({
      p95: '0',
      p50: '0',
      p05: '0',
      p95X: '1.0',
      p50X: '1.0',
      p05X: '1.0',
      lossProbability: '0.0',
      drawdown10Probability: '0.0',
      drawdown20Probability: '0.0',
      medianMaxDrawdown: '0.0',
      tailMaxDrawdown: '0.0'
  })
  const mcDrawdownDistribution = ref<Array<{ range: string; percent: number }>>([])

  // ============================================
  // 🎨 主题色：电光靛
  // ============================================
  const THEME_COLOR = '#6366f1'
  const ALL_WEATHER_ID = 'all_weather'
  const BONDS_ID = 'bonds'
  const JINGHONG_ID = 'jinghong'
  const RIGHTS_ID = 'rights_strategy'
  const MARKET_DATA_FUNCTION = 'getPortfolioMarketData'
  const FINANCING_DAYS = 365
  const TRANSACTION_FEE_RATE = 0.1
  const PORTFOLIO_ANALYSIS_CACHE_KEY = 'portfolio-analysis:strategy-data:v1'
  const PORTFOLIO_ANALYSIS_CACHE_VERSION = 1
  const PORTFOLIO_ANALYSIS_CACHE_MAX_AGE = 1000 * 60 * 60 * 24 * 14
  const PORTFOLIO_ANALYSIS_DATA_READY_MINUTE = 15 * 60 + 20
  const metricHelpText = {
      returnSkewness:
          '衡量日收益分布是否偏向右侧。数值越高，说明极端正收益相对更多；数值为负时，说明极端负收益更突出。',
      ulcerIndex:
          '衡量回撤带来的持有痛感。它会把每天低于历史高点的回撤幅度纳入均方计算，所以不只看跌得多深，也会把持续低于高点的时间计入。',
      gainPainRatio:
          '累计收益率除以溃疡指数。数值越高，说明每承受一单位回撤痛感，换来的收益越多。',
      conservativeFactor:
          '保守系数用于估算未来收益的兑现程度。它只作用于“策略表现对比统计”里的“保守后年化”，以及“蒙特卡洛未来模拟”的收益漂移假设；不改变净值走势、历史年化收益、历史波动、夏普、最大回撤、持有体验、相关性、月度收益和历史回撤明细。',
      var95:
          '可以把 VaR 理解为“多数日子的坏情况上限”。例如 1.33%，表示按历史表现估计，约 95% 的交易日单日亏损不会超过 1.33%；仍有约 5% 的日子可能亏得更多。',
      cvar95:
          '可以把 CVaR 理解为“最坏那 5% 日子的平均亏损”。它只看极端下跌日，所以通常比 VaR 更大，更接近遇到坏行情时可能承受的平均损失。',
      drawdownContribution:
          '表示该策略在这次回撤中，将组合净值从高点额外拉低了多少个绝对百分点。按高点至谷底期间的实际持仓盈亏计算，所有策略的贡献相加等于组合的最大回撤。',
      monteCarlo:
          '基于当前组合历史日收益做短周期重采样，生成 1000 条可能路径。上轨/中轨/下轨分别代表 95%、50%、5% 分位结果；右侧风险指标展示期末亏损概率和模拟路径中的回撤压力。它不是预测承诺，而是用历史波动结构观察未来可能区间。'
  }
  const strategyInfoMap: Record<string, { title: string; subtitle: string; paragraphs: string[] }> = {
      [BONDS_ID]: {
          title: '可转债回测日期说明',
          subtitle: '2022年8月交易新规前后的市场环境不可简单等同。',
          paragraphs: [
              '回测数据覆盖了 2018年1月2日至今的完整周期，但需要注意，可转债市场在 2022年8月实施了交易新规。',
              '在新规之前，沪市转债没有涨跌幅限制，市场波动结构、流动性和交易行为都与现在差异较大。',
              '因此，2022年8月之前的策略表现仅供参考。为了更准确地理解当前风险，建议重点关注 2022年8月1日之后的走势，这更接近现在的真实交易环境。'
          ]
      },
      [JINGHONG_ID]: {
          title: '惊鸿策略说明',
          subtitle: '自运行的可转债策略，暂不开放自助跟投。',
          paragraphs: [
              '惊鸿策略是我当前自行运行的可转债策略，属于内部实盘和托管观察策略。',
              '现阶段暂不对外开放公开配置或自助跟投。如果想参与，只能先通过托管方式进行。',
              '组合实验室中的惊鸿回测用于观察策略历史特征，不代表当前开放申购，也不构成具体交易指令。'
          ]
      },
      [RIGHTS_ID]: {
          title: '含权策略说明',
          subtitle: '事件驱动 + 权利价值重估策略。',
          paragraphs: [
              '含权策略用可转债配售价值重新衡量正股，重点观察单位股价中嵌入更多配售权利的阶段性机会。',
              '组合实验室中使用的是日线回测净值曲线，数据已统一截到 2026年6月4日，以便和其他策略做同区间组合分析。',
              '该策略权益属性较强，适合在组合层面观察相关性和回撤贡献，不代表单独满仓配置建议。'
          ]
      }
  }

  const cssVars = computed(() => {
      return {
          '--theme-color': THEME_COLOR,
          '--theme-shadow': `${THEME_COLOR}66`
      }
  })

  // --- 核心状态 ---
  const isLoading = ref(false)
  const dataReady = ref(false) // 数据是否加载完毕
  const analysisDone = ref(false)
  const showRebalanceModal = ref(false)
  const showLeverageModal = ref(false)
  const activeStrategyInfo = ref<{ title: string; subtitle: string; paragraphs: string[] } | null>(null)
  const metricTooltip = ref({
      visible: false,
      text: '',
      x: 0,
      y: 0,
      placement: 'top'
  })
  const chartContainer = ref<HTMLElement | null>(null)
  let myChart: echarts.ECharts | null = null

  // --- 原始数据存储 ---
  const rawDataMap = ref<Record<string, any>>({})

  const debugPortfolioCache = (...args: any[]) => {
      if (import.meta.env.DEV) {
        //   console.info('[portfolio-analysis-cache]', ...args)
      }
  }

  // --- 日期控制 ---
  const minDate = ref('')
  const maxDate = ref('')
  const startDate = ref('')
  const endDate = ref('')

  type RebalanceMode = 'threshold' | 'time'
  type TimeRebalanceIntervalMonths = 3 | 6 | 12 | 24
  const rebalanceConfig = ref({
      mode: 'threshold' as RebalanceMode,
      threshold: 30,
      intervalMonths: 12 as TimeRebalanceIntervalMonths
  })
  const rebalanceDraft = ref({ ...rebalanceConfig.value })

  const leverageConfig = ref({
      enabled: false,
      multiplier: 2.1,
      financingRate: 0
  })

  const leverageSummary = ref({
      enabled: false,
      multiplier: 1,
      financingRate: 0,
      totalFinancingCost: '0.00'
  })
  const transactionCostSummary = ref({
      rebalanceCount: 0,
      totalCost: '0.00'
  })

  // --- 策略定义 ---
  const strategies = ref([
      {
          id: 'all_weather',
          name: '全天候策略',
          weight: 15,
          selected: true,
          color: '#5ca8d8',
          conservativeFactor: 0.95,
          functionName: 'getAllWeatherData'
      },
      {
          id: 'bonds',
          name: '可转债策略',
          weight: 50,
          selected: true,
          color: '#a6b6c6',
          conservativeFactor: 0.6,
          functionName: 'getBondStrategyData'
      },
      {
          id: 'high_dividend',
          name: '高股息策略',
          weight: 5,
          selected: true,
          color: '#5bb8ad',
          conservativeFactor: 0.9,
          functionName: 'getHighDividendStrategyData'
      },
    
      {
          id: RIGHTS_ID,
          name: '含权策略',
          weight: 5,
          selected: true,
          color: '#8f97d8',
          conservativeFactor: 0.8,
          functionName: 'getRightsStrategySeries'
      }  ,
      {
          id: 'momentum',
          name: '动量策略',
          weight: 5,
          selected: true,
          color: '#d99262',
          conservativeFactor: 0.7,
          functionName: 'getMomentumStrategyData'
      },
      {
          id: 'micro_cap',
          name: '微盘股策略',
          weight: 20,
          selected: true,
          color: '#d9c06c',
          conservativeFactor: 0.8,
          functionName: 'getMicroCapStrategyData'
      },
      {
          id: 'jinghong',
          name: '惊鸿策略',
          weight: 0, // 建议初始设为 0，防止总权重直接超过 100% 导致报错
          selected: false, // 建议初始不选中，由用户手动勾选
          color: '#ff4081', // 🎨 推荐色：荧光玫红。在深色背景极具穿透力，且与蓝/橙/黄形成完美互补。
          conservativeFactor: 0.6,
          functionName: 'getJinghongStrategyData'
      },
      {
          id: 'nasdaq100',
          name: '纳斯达克100',
          description: '按国内交易日估值，取当日国内收盘前已知的最近一次纳指收盘点位，未折算汇率。',
          weight: 0,
          selected: false,
          color: '#a78bfa',
          conservativeFactor: 1,
          functionName: MARKET_DATA_FUNCTION
      },
      {
          id: 'gold_spot',
          name: '现货黄金',
          description: '上海黄金交易所 Au99.99 现货收盘价，人民币元/克。',
          weight: 0,
          selected: false,
          color: '#dca43c',
          conservativeFactor: 1,
          functionName: MARKET_DATA_FUNCTION
      }
  ])

  // 计算属性
  const totalWeight = computed(() => {
      return strategies.value
          .filter(s => s.selected)
          .reduce((sum, current) => sum + current.weight, 0)
  })

  const selectedStrategyNames = computed(() => {
      return strategies.value.filter(s => s.selected).map(s => s.name)
  })

  const allWeatherSelected = computed(() => {
      return strategies.value.some(s => s.id === ALL_WEATHER_ID && s.selected)
  })

  const cleanLeverageMultiplier = computed(() => {
      const value = Number(leverageConfig.value.multiplier)
      if (!Number.isFinite(value)) return 1
      return Math.min(3, Math.max(1, value))
  })

  const cleanFinancingRate = computed(() => {
      const value = Number(leverageConfig.value.financingRate)
      if (!Number.isFinite(value)) return 0
      return Math.min(30, Math.max(0, value))
  })

  const leverageEnabled = computed(() => {
      return (
          leverageConfig.value.enabled &&
          allWeatherSelected.value &&
          cleanLeverageMultiplier.value > 1
      )
  })

  const leverageExposureText = computed(() => {
      const exposure = leverageEnabled.value ? cleanLeverageMultiplier.value * 100 : 100
      return formatPlainPercent(exposure)
  })

  const leverageBorrowedText = computed(() => {
      const borrowed = leverageEnabled.value ? (cleanLeverageMultiplier.value - 1) * 100 : 0
      return formatPlainPercent(borrowed)
  })

  const leverageStatusText = computed(() => {
      if (!leverageConfig.value.enabled) return '未启用'
      if (cleanLeverageMultiplier.value <= 1) return '1x 不产生融资'
      return `${formatLeverageMultiplier(cleanLeverageMultiplier.value)} / ${formatPlainPercent(
          cleanFinancingRate.value
      )}/年`
  })

  const cleanRebalanceThreshold = computed(() => {
      const value = Number(rebalanceConfig.value.threshold)
      if (!Number.isFinite(value)) return 30
      return Math.min(100, Math.max(1, value))
  })

  const getTimeRebalanceLabel = (intervalMonths: TimeRebalanceIntervalMonths) => {
      if (intervalMonths === 3) return '每三个月'
      if (intervalMonths === 6) return '每半年'
      if (intervalMonths === 24) return '每两年一次'
      return '每年一次'
  }

  const getTimeRebalanceDescription = (intervalMonths: TimeRebalanceIntervalMonths) => {
      if (intervalMonths === 3) return '每年 1、4、7、10 月的第一个共同交易日收盘后执行。'
      if (intervalMonths === 6) return '每年 1 月和 7 月的第一个共同交易日收盘后执行。'
      if (intervalMonths === 24) return '以回测起始年份为基准，每隔两个自然年的 1 月执行。'
      return '每年 1 月的第一个共同交易日收盘后执行。'
  }

  const rebalanceDraftTimeDescription = computed(() => {
      return getTimeRebalanceDescription(rebalanceDraft.value.intervalMonths)
  })

  const rebalanceRuleText = computed(() => {
      if (rebalanceConfig.value.mode === 'time') {
          return getTimeRebalanceLabel(rebalanceConfig.value.intervalMonths)
      }
      return `相对偏离 ${formatPlainPercent(cleanRebalanceThreshold.value)}`
  })

  const dataStatusText = computed(() => {
      if (isLoading.value) return '正在计算...'
      if (!dataReady.value) return '正在加载数据...'
      if (totalWeight.value !== 100) return '请调整权重至 100%'
      return '开始回测'
  })

  // --- 结果数据 ---
  const portfolioStats = ref<any>({})
  const individualStats = ref<any[]>([])
  const portfolioExperienceStats = ref<any>({
      highWatermarkRate: '0.00',
      dailyWinRate: '0.00',
      weeklyWinRate: '0.00',
      monthlyWinRate: '0.00',
      yearlyWinRate: '0.00',
      longestNoHighDays: 0,
      returnSkewness: '0.000',
      ulcerIndex: '0.00',
      gainPainRatio: '0.000'
  })
  const individualExperienceStats = ref<any[]>([])
  const correlationMatrix = ref<number[][]>([])
  const strategyContributions = ref<any[]>([])
  const tailRiskStats = ref({
      var95: '0.00',
      cvar95: '0.00',
      worstMonth: '0.00',
      worstMonthLabel: '--',
      worstRollingPeriod: '0.00',
      worstRollingPeriodLabel: '--'
  })

  const rollingRiskData = ref({ dates: [] as string[], volatility: [] as number[], correlation: [] as number[] })
  const top10Drawdowns = ref<any[]>([])
  const drawdownDistribution = ref<any[]>([])
  const monthlyReturns = ref<any[]>([])

  // 临时存储图表数据
  const chartData = ref<any>(null)

  const formatPlainPercent = (value: number) => {
      const rounded = Math.round(value * 100) / 100
      return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2)}%`
  }

  const formatLeverageMultiplier = (value: number) => {
      const rounded = Math.round(value * 100) / 100
      return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(2)}x`
  }

  const getCleanConservativeFactor = (value: number) => {
      const numericValue = Number(value)
      if (!Number.isFinite(numericValue)) return 1
      return Math.min(1, Math.max(0, numericValue))
  }

  const normalizeConservativeFactor = (strat: any) => {
      strat.conservativeFactor = Number(getCleanConservativeFactor(strat.conservativeFactor).toFixed(2))
  }

  const getPortfolioConservativeFactor = (selectedStrats: any[]) => {
      const totalSelectedWeight = selectedStrats.reduce((sum, strat) => sum + Number(strat.weight || 0), 0)
      if (totalSelectedWeight <= 0) return 1

      return selectedStrats.reduce((sum, strat) => {
          return (
              sum +
              (Number(strat.weight || 0) / totalSelectedWeight) *
                  getCleanConservativeFactor(strat.conservativeFactor)
          )
      }, 0)
  }

  const applyConservativeAnnualizedReturn = (annualizedReturn: string | number, factor: number) => {
      const value = Number(annualizedReturn)
      if (!Number.isFinite(value)) return '0.00'

      const adjustedValue = value > 0 ? value * getCleanConservativeFactor(factor) : value
      return adjustedValue.toFixed(2)
  }

  const getStrategyDisplayName = (strat: any) => {
      if (strat.id === ALL_WEATHER_ID && leverageEnabled.value) {
          return `${strat.name} (${formatLeverageMultiplier(cleanLeverageMultiplier.value)})`
      }
      return strat.name
  }

  const hasStrategyAction = (strategyId: string) => {
      return [ALL_WEATHER_ID, BONDS_ID, JINGHONG_ID].includes(strategyId)
  }

  const getStrategyActionTitle = (strategyId: string) => {
      if (strategyId === ALL_WEATHER_ID) return '设置全天候杠杆和融资成本'
      if (strategyId === BONDS_ID) return '查看可转债回测日期说明'
      if (strategyId === JINGHONG_ID) return '查看惊鸿策略开放说明'
      return ''
  }

  const handleStrategyActionClick = (strat: any) => {
      if (strat.id === ALL_WEATHER_ID) {
          openLeverageModal()
          return
      }

      activeStrategyInfo.value = strategyInfoMap[strat.id] || null
  }

  const normalizeLeverageInputs = () => {
      leverageConfig.value.multiplier = cleanLeverageMultiplier.value
      leverageConfig.value.financingRate = cleanFinancingRate.value
  }

  const openRebalanceModal = () => {
      rebalanceDraft.value = { ...rebalanceConfig.value }
      showRebalanceModal.value = true
  }

  const closeRebalanceModal = () => {
      showRebalanceModal.value = false
  }

  const confirmRebalanceSettings = () => {
      const mode: RebalanceMode = rebalanceDraft.value.mode === 'time' ? 'time' : 'threshold'
      const thresholdValue = Number(rebalanceDraft.value.threshold)
      const threshold = Number.isFinite(thresholdValue)
          ? Math.min(100, Math.max(1, thresholdValue))
          : 30
      const intervalValue = Number(rebalanceDraft.value.intervalMonths)
      const intervalMonths: TimeRebalanceIntervalMonths = [3, 6, 12, 24].includes(intervalValue)
          ? (intervalValue as TimeRebalanceIntervalMonths)
          : 12
      const changed =
          rebalanceConfig.value.mode !== mode ||
          rebalanceConfig.value.threshold !== threshold ||
          rebalanceConfig.value.intervalMonths !== intervalMonths

      rebalanceConfig.value = { mode, threshold, intervalMonths }
      closeRebalanceModal()
      if (changed) analysisDone.value = false
  }

  const openLeverageModal = () => {
      showLeverageModal.value = true
  }

  const closeLeverageModal = () => {
      showLeverageModal.value = false
  }

  const closeStrategyInfoModal = () => {
      activeStrategyInfo.value = null
  }

  const showMetricTooltip = (event: MouseEvent | FocusEvent, text: string) => {
      const target = event.currentTarget as HTMLElement
      const rect = target.getBoundingClientRect()
      const tooltipHalfWidth = 160
      const viewportWidth = window.innerWidth || document.documentElement.clientWidth
      const placement = rect.top < 150 ? 'bottom' : 'top'
      const x = Math.min(
          Math.max(rect.left + rect.width / 2, tooltipHalfWidth + 12),
          viewportWidth - tooltipHalfWidth - 12
      )

      metricTooltip.value = {
          visible: true,
          text,
          x,
          y: placement === 'bottom' ? rect.bottom + 10 : rect.top - 10,
          placement
      }
  }

  const hideMetricTooltip = () => {
      metricTooltip.value.visible = false
  }

  const confirmLeverageSettings = () => {
      normalizeLeverageInputs()
      closeLeverageModal()
  }

  const getCalendarDayGap = (start: string, end: string) => {
      const startTime = new Date(start).getTime()
      const endTime = new Date(end).getTime()
      if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) return 1
      return Math.max(1, Math.round((endTime - startTime) / (1000 * 60 * 60 * 24)))
  }

  const parseDateAsUtc = (date: string) => {
      const [year, month, day] = date.split('-').map(Number)
      return new Date(Date.UTC(year, month - 1, day))
  }

  const getIsoWeekKey = (date: string) => {
      const current = parseDateAsUtc(date)
      current.setUTCDate(current.getUTCDate() + 4 - (current.getUTCDay() || 7))
      const yearStart = new Date(Date.UTC(current.getUTCFullYear(), 0, 1))
      const week = Math.ceil(((current.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
      return `${current.getUTCFullYear()}-W${String(week).padStart(2, '0')}`
  }

  const formatRate = (value: number) => {
      return Number.isFinite(value) ? (value * 100).toFixed(2) : '0.00'
  }

  const calculateWinRate = (returns: number[]) => {
      const validReturns = returns.filter(ret => Number.isFinite(ret))
      if (validReturns.length === 0) return '0.00'
      return formatRate(validReturns.filter(ret => ret > 0).length / validReturns.length)
  }

  const calculateReturnSkewness = (returns: number[]) => {
      const validReturns = returns.filter(ret => Number.isFinite(ret))
      if (validReturns.length < 2) return '0.000'

      const mean = validReturns.reduce((sum, ret) => sum + ret, 0) / validReturns.length
      const variance =
          validReturns.reduce((sum, ret) => sum + Math.pow(ret - mean, 2), 0) /
          validReturns.length
      const stdDev = Math.sqrt(variance)
      if (stdDev === 0) return '0.000'

      const skewness =
          validReturns.reduce((sum, ret) => sum + Math.pow((ret - mean) / stdDev, 3), 0) /
          validReturns.length
      return skewness.toFixed(3)
  }

  const calculateUlcerIndex = (prices: number[]) => {
      if (prices.length < 2 || prices[0] <= 0) return '0.00'

      let peak = prices[0]
      const squaredDrawdowns: number[] = []

      prices.forEach(price => {
          if (!Number.isFinite(price) || price <= 0) return
          if (price > peak) peak = price
          const drawdownPercent = ((price - peak) / peak) * 100
          squaredDrawdowns.push(Math.pow(drawdownPercent, 2))
      })

      if (squaredDrawdowns.length === 0) return '0.00'
      const meanSquaredDrawdown =
          squaredDrawdowns.reduce((sum, value) => sum + value, 0) / squaredDrawdowns.length
      return Math.sqrt(meanSquaredDrawdown).toFixed(2)
  }

  const calculateGainPainRatio = (prices: number[], ulcerIndex: string) => {
      const validPrices = prices.filter(price => Number.isFinite(price) && price > 0)
      if (validPrices.length < 2) return '0.000'

      const totalReturnPercent =
          ((validPrices[validPrices.length - 1] / validPrices[0]) - 1) * 100
      const ulcerValue = parseFloat(ulcerIndex)

      if (!Number.isFinite(ulcerValue) || ulcerValue <= 0) {
          return totalReturnPercent > 0 ? '∞' : '0.000'
      }

      return (totalReturnPercent / ulcerValue).toFixed(3)
  }

  const calculatePeriodReturns = (
      prices: number[],
      dates: string[],
      getPeriodKey: (date: string) => string
  ) => {
      const returns: number[] = []
      const length = Math.min(prices.length, dates.length)
      if (length < 2) return returns

      let currentKey = getPeriodKey(dates[1])
      let periodReturn = 1

      for (let i = 1; i < length; i++) {
          const key = getPeriodKey(dates[i])
          if (key !== currentKey) {
              returns.push(periodReturn - 1)
              periodReturn = 1
              currentKey = key
          }

          const prevPrice = prices[i - 1]
          const currentPrice = prices[i]
          const dailyReturn =
              Number.isFinite(prevPrice) && prevPrice > 0 && Number.isFinite(currentPrice)
                  ? currentPrice / prevPrice
                  : 1
          periodReturn *= dailyReturn
      }

      returns.push(periodReturn - 1)
      return returns
  }

  const calculateExperienceStats = (prices: number[], dates: string[]) => {
      const length = Math.min(prices.length, dates.length)
      if (length < 2 || prices[0] <= 0) {
          return {
              highWatermarkRate: '0.00',
              dailyWinRate: '0.00',
              weeklyWinRate: '0.00',
              monthlyWinRate: '0.00',
              yearlyWinRate: '0.00',
              longestNoHighDays: 0,
              returnSkewness: '0.000',
              ulcerIndex: '0.00',
              gainPainRatio: '0.000'
          }
      }

      const epsilon = 0.0000001
      let peak = prices[0]
      let highWatermarkDays = 1
      let noHighStartDate = ''
      let longestNoHighDays = 0

      for (let i = 1; i < length; i++) {
          const currentPrice = prices[i]
          if (!Number.isFinite(currentPrice)) continue

          if (currentPrice >= peak * (1 - epsilon)) {
              if (noHighStartDate) {
                  const noHighDays = getCalendarDayGap(noHighStartDate, dates[i])
                  if (noHighDays > longestNoHighDays) {
                      longestNoHighDays = noHighDays
                  }
                  noHighStartDate = ''
              }
              highWatermarkDays += 1
              peak = Math.max(peak, currentPrice)
          } else if (!noHighStartDate) {
              noHighStartDate = dates[i]
          }
      }

      if (noHighStartDate) {
          const noHighDays = getCalendarDayGap(noHighStartDate, dates[length - 1])
          if (noHighDays > longestNoHighDays) {
              longestNoHighDays = noHighDays
          }
      }

      const dailyReturns = getStrategyDailyReturns(prices)
      const weeklyReturns = calculatePeriodReturns(prices, dates, getIsoWeekKey)
      const monthlyPeriodReturns = calculatePeriodReturns(prices, dates, date => date.slice(0, 7))
      const yearlyReturns = calculatePeriodReturns(prices, dates, date => date.slice(0, 4))

      const ulcerIndex = calculateUlcerIndex(prices)

      return {
          highWatermarkRate: formatRate(highWatermarkDays / length),
          dailyWinRate: calculateWinRate(dailyReturns),
          weeklyWinRate: calculateWinRate(weeklyReturns),
          monthlyWinRate: calculateWinRate(monthlyPeriodReturns),
          yearlyWinRate: calculateWinRate(yearlyReturns),
          longestNoHighDays,
          returnSkewness: calculateReturnSkewness(dailyReturns),
          ulcerIndex,
          gainPainRatio: calculateGainPainRatio(prices, ulcerIndex)
      }
  }

  const resetLeverageSummary = () => {
      leverageSummary.value = {
          enabled: false,
          multiplier: 1,
          financingRate: 0,
          totalFinancingCost: '0.00'
      }
  }

  const applyLeverageToAllWeather = (baseCurve: number[], dates: string[]) => {
      if (!leverageEnabled.value || baseCurve.length < 2) {
          resetLeverageSummary()
          return baseCurve
      }

      const multiplier = cleanLeverageMultiplier.value
      const annualFinancingRate = cleanFinancingRate.value / 100
      const borrowedMultiplier = multiplier - 1
      const leveragedCurve = [1]
      let totalFinancingCost = 0

      for (let i = 1; i < baseCurve.length; i++) {
          const prevBaseValue = baseCurve[i - 1]
          const currentBaseValue = baseCurve[i]
          const baseReturn =
              Number.isFinite(prevBaseValue) && prevBaseValue > 0 && Number.isFinite(currentBaseValue)
                  ? currentBaseValue / prevBaseValue - 1
                  : 0
          const financingDays = getCalendarDayGap(dates[i - 1], dates[i])
          const periodFinancingRate = annualFinancingRate * (financingDays / FINANCING_DAYS)
          const previousLeveragedValue = leveragedCurve[i - 1]
          const financingCost = previousLeveragedValue * borrowedMultiplier * periodFinancingRate
          const leveragedReturn = multiplier * baseReturn - borrowedMultiplier * periodFinancingRate
          const nextValue = previousLeveragedValue * (1 + leveragedReturn)

          totalFinancingCost += financingCost
          leveragedCurve.push(Number.isFinite(nextValue) && nextValue > 0 ? nextValue : 0.000001)
      }

      leverageSummary.value = {
          enabled: true,
          multiplier,
          financingRate: cleanFinancingRate.value,
          totalFinancingCost: (totalFinancingCost * 100).toFixed(2)
      }

      return leveragedCurve
  }

  const isValidStrategyData = (data: any) => {
      return data && Array.isArray(data.dateList) && Array.isArray(data.strategyData) && data.dateList.length > 0
  }

  const getStrategyLatestDate = (data: any) => {
      if (!isValidStrategyData(data)) return ''
      const latestDate = typeof data.latestDate === 'string' ? data.latestDate : ''
      return latestDate || data.dateList[data.dateList.length - 1] || ''
  }

  const getShanghaiParts = (date = new Date()) => {
      const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          weekday: 'short',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          hourCycle: 'h23'
      }).formatToParts(date)

      return Object.fromEntries(parts.map(part => [part.type, part.value]))
  }

  const getShanghaiDateString = (date = new Date()) => {
      const parts = getShanghaiParts(date)
      return `${parts.year}-${parts.month}-${parts.day}`
  }

  const addDays = (dateString: string, days: number) => {
      const date = new Date(`${dateString}T12:00:00+08:00`)
      date.setUTCDate(date.getUTCDate() + days)
      return getShanghaiDateString(date)
  }

  const isWeekday = (dateString: string) => {
      const weekday = getShanghaiParts(new Date(`${dateString}T12:00:00+08:00`)).weekday
      return weekday !== 'Sat' && weekday !== 'Sun'
  }

  const getPreviousWeekday = (dateString: string) => {
      let current = dateString
      while (!isWeekday(current)) {
          current = addDays(current, -1)
      }
      return current
  }

  const getExpectedLatestTradingDate = () => {
      const parts = getShanghaiParts()
      const today = `${parts.year}-${parts.month}-${parts.day}`
      const minuteOfDay = Number(parts.hour) * 60 + Number(parts.minute)
      const candidate = isWeekday(today) && minuteOfDay >= PORTFOLIO_ANALYSIS_DATA_READY_MINUTE
          ? today
          : addDays(today, -1)
      return getPreviousWeekday(candidate)
  }

  const readStrategyDataCache = () => {
      try {
          const raw = window.localStorage.getItem(PORTFOLIO_ANALYSIS_CACHE_KEY)
          if (!raw) return null

          const cache = JSON.parse(raw)
          if (
              cache?.version !== PORTFOLIO_ANALYSIS_CACHE_VERSION ||
              !cache?.strategies ||
              Date.now() - Number(cache.updatedAt || 0) > PORTFOLIO_ANALYSIS_CACHE_MAX_AGE
          ) {
              return null
          }

          return cache
      } catch (error) {
        //   console.warn('portfolio analysis cache read failed:', error)
          return null
      }
  }

  const writeStrategyDataCache = () => {
      try {
          const cache = readStrategyDataCache()
          const strategiesCache = {
              ...(cache?.strategies || {}),
              ...rawDataMap.value
          }

          window.localStorage.setItem(
              PORTFOLIO_ANALYSIS_CACHE_KEY,
              JSON.stringify({
                  version: PORTFOLIO_ANALYSIS_CACHE_VERSION,
                  updatedAt: Date.now(),
                  strategies: strategiesCache
              })
          )
          debugPortfolioCache('write', {
              strategyIds: Object.keys(strategiesCache),
              latestDates: Object.fromEntries(
                  Object.entries(strategiesCache).map(([id, data]) => [id, getStrategyLatestDate(data)])
              )
          })
      } catch (error) {
        //   console.warn('portfolio analysis cache write failed:', error)
      }
  }

  const loadCachedStrategyData = (targetStrategies: any[]) => {
      const cache = readStrategyDataCache()
      if (!cache?.strategies) {
          debugPortfolioCache('read', {
              expectedLatestDate: getExpectedLatestTradingDate(),
              hitIds: [],
              missReasons: Object.fromEntries(targetStrategies.map(strategy => [strategy.id, 'empty']))
          })
          return []
      }

      const expectedLatestDate = getExpectedLatestTradingDate()
      const hitStrategies: any[] = []
      const missReasons: Record<string, string> = {}

      targetStrategies.forEach(strategy => {
          const data = cache.strategies[strategy.id]
          const latestDate = getStrategyLatestDate(data)
          if (isValidStrategyData(data) && latestDate >= expectedLatestDate) {
              rawDataMap.value[strategy.id] = data
              hitStrategies.push(strategy)
          } else {
              missReasons[strategy.id] = !isValidStrategyData(data)
                  ? 'missing-or-invalid'
                  : `stale:${latestDate || 'empty'}<${expectedLatestDate}`
          }
      })

      debugPortfolioCache('read', {
          expectedLatestDate,
          hitIds: hitStrategies.map(strategy => strategy.id),
          missReasons
      })

      return hitStrategies
  }

  const loadStrategyData = async (strategy: any) => {
      if (!strategy.functionName) {
          throw new Error(`${strategy.id} has no cloud function configured`)
      }

      const data = strategy.functionName === MARKET_DATA_FUNCTION ? { strategyId: strategy.id } : {}
      const response: any = await callCloudFunction({ name: strategy.functionName, data })
      const backendData = response.result?.data
      if (response.result?.success && isValidStrategyData(backendData)) {
          return backendData
      }

      throw new Error(`${strategy.functionName} returned no valid strategy data`)
  }

  const assertPortfolioLogin = async () => {
      await callCloudFunction({
          name: 'getPortfolioAnalysisData',
          data: { strategyIds: ['__auth_check__'] }
      })
  }

  const loadStrategyDataBatch = async (targetStrategies: any[]) => {
      if (targetStrategies.length === 0) return

      const cacheHitStrategies = loadCachedStrategyData(targetStrategies)
      const cacheHitIds = new Set(cacheHitStrategies.map(strategy => strategy.id))
      const uncachedStrategies = targetStrategies.filter(strategy => !cacheHitIds.has(strategy.id))
      const marketStrategies = uncachedStrategies.filter(strategy => strategy.functionName === MARKET_DATA_FUNCTION)
      const strategiesToFetch = uncachedStrategies.filter(strategy => strategy.functionName !== MARKET_DATA_FUNCTION)
      debugPortfolioCache('batch', {
          targetIds: targetStrategies.map(strategy => strategy.id),
          fetchIds: uncachedStrategies.map(strategy => strategy.id)
      })
      if (uncachedStrategies.length === 0) {
          await assertPortfolioLogin()
          return
      }
      const marketTask = marketStrategies.length
          ? Promise.all(marketStrategies.map(strategy => loadStrategyDataIntoMap(strategy))).then(() => writeStrategyDataCache())
          : Promise.resolve()
      if (strategiesToFetch.length === 0) {
          await marketTask
          return
      }

      try {
          const response: any = await callCloudFunction({
              name: 'getPortfolioAnalysisData',
              data: {
                  strategyIds: strategiesToFetch.map(strategy => strategy.id)
              }
          })
          const strategyDataMap = response.result?.data?.strategies || {}
          const missingStrategies: any[] = []

          strategiesToFetch.forEach(strategy => {
              const data = strategyDataMap[strategy.id]
              if (isValidStrategyData(data)) {
                  rawDataMap.value[strategy.id] = data
              } else {
                  missingStrategies.push(strategy)
              }
          })

          if (missingStrategies.length > 0) {
              const fallbackResponses = await Promise.all(missingStrategies.map(strategy => loadStrategyData(strategy)))
              fallbackResponses.forEach((data, index) => {
                  rawDataMap.value[missingStrategies[index].id] = data
              })
          }

          await marketTask
          writeStrategyDataCache()
      } catch (error) {
          throwIfAuthExpired(error)
          const responses = await Promise.all(strategiesToFetch.map(strategy => loadStrategyData(strategy)))
          responses.forEach((data, index) => {
              rawDataMap.value[strategiesToFetch[index].id] = data
          })
          await marketTask
          writeStrategyDataCache()
      }
  }

  const loadStrategyDataIntoMap = async (strategy: any) => {
      rawDataMap.value[strategy.id] = await loadStrategyData(strategy)
  }

  const loadMissingSelectedStrategyData = async () => {
      const missingStrategies = strategies.value.filter(
          strategy => strategy.selected && strategy.functionName && !rawDataMap.value[strategy.id]
      )

      if (missingStrategies.length === 0) return
      await loadStrategyDataBatch(missingStrategies)
  }

  // =======================================================
  // 1. 初始化：加载所有数据
  // =======================================================
  let runAnalysisTimer: number | null = null
  const handlePortfolioResize = () => {
      myChart?.resize()
      mcChart?.resize()
      rollingVolatilityChart?.resize()
      rollingCorrelationChart?.resize()
  }

  onMounted(async () => {
      window.addEventListener('resize', handlePortfolioResize)
      try {
          isLoading.value = true
          const cloudStrategies = strategies.value.filter(s => s.functionName && s.selected)
          await loadStrategyDataBatch(cloudStrategies)

          dataReady.value = true
          updateDateRangeLimits() // 计算初始日期范围
      } catch (error) {
          throwIfAuthExpired(error)
          console.error('组合分析数据加载失败:', error)
          dataReady.value = true
      } finally {
          isLoading.value = false
      }
  })

  onUnmounted(() => {
      window.removeEventListener('resize', handlePortfolioResize)
      if (runAnalysisTimer !== null) {
          window.clearTimeout(runAnalysisTimer)
          runAnalysisTimer = null
      }
      myChart?.dispose()
      mcChart?.dispose()
      rollingVolatilityChart?.dispose()
      rollingCorrelationChart?.dispose()
      myChart = null
      mcChart = null
      rollingVolatilityChart = null
      rollingCorrelationChart = null
  })

  const handleSelectionChange = async () => {
      try {
          isLoading.value = true
          await loadMissingSelectedStrategyData()
          updateDateRangeLimits()
      } catch (error) {
          throwIfAuthExpired(error)
          console.error('所选策略数据加载失败:', error)
      } finally {
          isLoading.value = false
      }
  }

  const getCommonDateList = (selectedStrats: any[]) => {
      if (selectedStrats.length === 0) return []

      let commonDates = [...(rawDataMap.value[selectedStrats[0].id]?.dateList || [])]

      for (let i = 1; i < selectedStrats.length; i++) {
          const nextDates = new Set(rawDataMap.value[selectedStrats[i].id]?.dateList || [])
          commonDates = commonDates.filter((d: string) => nextDates.has(d))
      }

      return commonDates.sort()
  }

  // =======================================================
  // 2. 核心逻辑：计算日期交集并设置限制
  // =======================================================
  const updateDateRangeLimits = () => {
      const selectedStrats = strategies.value.filter(s => s.selected)
      if (selectedStrats.length === 0) return

      const commonDates = getCommonDateList(selectedStrats)

      if (commonDates.length > 0) {
          minDate.value = commonDates[0]
          maxDate.value = commonDates[commonDates.length - 1]
          startDate.value = minDate.value
          endDate.value = maxDate.value
      } else {
          minDate.value = ''
          maxDate.value = ''
          startDate.value = ''
          endDate.value = ''
          alert('所选策略之间没有共同的时间交集！')
      }
  }

  // =======================================================
  // 3. 运行分析：数据处理与计算 (包含 NaN 修复 + 再平衡逻辑)
  // =======================================================
  const runAnalysis = async () => {
      if (!startDate.value || !endDate.value) return
      if (totalWeight.value !== 100) return

      isLoading.value = true

      if (runAnalysisTimer !== null) {
          window.clearTimeout(runAnalysisTimer)
      }
      runAnalysisTimer = window.setTimeout(() => {
          runAnalysisTimer = null
          calculateAllMetrics()
          analysisDone.value = true

          isLoading.value = false
          nextTick(() => {
              initChart()
              runMonteCarlo()
              initRollingRiskCharts()
          })
      }, 100)
  }

  const calculateAllMetrics = () => {
      const selectedStrats = strategies.value.filter(s => s.selected)

      if (selectedStrats.length === 0) return

      // 1. 确定计算用的日期列表 (基于 Map 匹配，解决 NaN 问题)
      const calcDateList = getCommonDateList(selectedStrats).filter(
          (d: string) => d >= startDate.value && d <= endDate.value
      )

      if (calcDateList.length < 2) {
          alert('回测区间至少需要两个共同交易日。')
          return
      }

      // 2. 数据清洗与归一化：构建 Map 映射
      const normalizedDataMap: Record<string, number[]> = {}

      selectedStrats.forEach(strat => {
          const rawObj = rawDataMap.value[strat.id]

          // 构建查找表: Date -> Value
          const datePriceMap: Record<string, number> = {}
          for (let i = 0; i < rawObj.dateList.length; i++) {
              datePriceMap[rawObj.dateList[i]] = rawObj.strategyData[i]
          }

          const alignedData: number[] = []
          calcDateList.forEach((date: string) => {
              const val = datePriceMap[date]
              if (val === undefined || isNaN(val)) {
                  // 容错：沿用前值
                  alignedData.push(alignedData.length > 0 ? alignedData[alignedData.length - 1] : 1)
              } else {
                  alignedData.push(val)
              }
          })

          // 归一化 (Start = 1.0)
          if (alignedData.length > 0) {
              const baseVal = alignedData[0]
              normalizedDataMap[strat.id] =
                  Number.isFinite(baseVal) && baseVal > 0
                      ? alignedData.map(v => v / baseVal)
                      : alignedData.map(() => 1)
          } else {
              normalizedDataMap[strat.id] = []
          }
      })

      if (selectedStrats.some(strat => strat.id === ALL_WEATHER_ID)) {
          normalizedDataMap[ALL_WEATHER_ID] = applyLeverageToAllWeather(
              normalizedDataMap[ALL_WEATHER_ID],
              calcDateList
          )
      } else {
          resetLeverageSummary()
      }

      // 3. 计算组合净值曲线 (核心：再平衡逻辑)
      const portfolioCurve: number[] = []
      const dailyPnlContributions: Record<string, number[]> = {}
      selectedStrats.forEach(strat => {
          dailyPnlContributions[strat.id] = [0]
      })
      const transactionFeeRateDecimal = TRANSACTION_FEE_RATE / 100
      let rebalanceCount = 0
      let totalTransactionCost = 0

      const rebalanceThreshold = cleanRebalanceThreshold.value / 100
      const rebalanceStartYear = Number(calcDateList[0].slice(0, 4))

      const getTimeRebalancePeriodIndex = (date: string) => {
          const year = Number(date.slice(0, 4))
          const monthIndex = Number(date.slice(5, 7)) - 1
          const intervalMonths = rebalanceConfig.value.intervalMonths
          if (intervalMonths === 24) return Math.floor((year - rebalanceStartYear) / 2)
          return year * (12 / intervalMonths) + Math.floor(monthIndex / intervalMonths)
      }

      // 初始状态：总资金为 1.0，按目标权重分配
      let currentTotalEquity = 1.0
      const currentHoldings: Record<string, number> = {}
      selectedStrats.forEach(s => {
          currentHoldings[s.id] = currentTotalEquity * (s.weight / 100)
      })

      // 第0天也就是初始状态
      portfolioCurve.push(currentTotalEquity)

      // 从第1天开始迭代
      for (let t = 1; t < calcDateList.length; t++) {
          let newTotalEquity = 0

          // A. 根据当日涨跌幅更新各持仓市值
          selectedStrats.forEach(s => {
              const prevPrice = normalizedDataMap[s.id][t - 1]
              const currPrice = normalizedDataMap[s.id][t]
              const dailyReturn =
                  Number.isFinite(prevPrice) && prevPrice > 0 && Number.isFinite(currPrice)
                      ? currPrice / prevPrice
                      : 1 // 当日涨幅因子

              const dailyPnl = currentHoldings[s.id] * (dailyReturn - 1)
              dailyPnlContributions[s.id].push(dailyPnl)
              currentHoldings[s.id] += dailyPnl
              newTotalEquity += currentHoldings[s.id]
          })

          currentTotalEquity = newTotalEquity

          // B. 检查是否需要再平衡
          let needsRebalance = false
          if (rebalanceConfig.value.mode === 'time') {
              const currentPeriodIndex = getTimeRebalancePeriodIndex(calcDateList[t])
              const previousPeriodIndex = getTimeRebalancePeriodIndex(calcDateList[t - 1])
              needsRebalance = currentPeriodIndex > previousPeriodIndex
          } else {
              for (const s of selectedStrats) {
                  const targetW = s.weight / 100
                  const currentW = currentHoldings[s.id] / currentTotalEquity

                  // 计算偏离度： |当前权重 - 目标权重| / 目标权重
                  const deviation = Math.abs(currentW - targetW) / targetW

                  if (deviation > rebalanceThreshold) {
                      needsRebalance = true
                      break // 只要有一个触发，就整体再平衡
                  }
              }
          }

          // C. 执行再平衡 (卖出/买入，重置为目标权重)
          if (needsRebalance) {
              const targetHoldings: Record<string, number> = {}
              const turnover = selectedStrats.reduce((sum, s) => {
                  targetHoldings[s.id] = currentTotalEquity * (s.weight / 100)
                  return sum + Math.abs(currentHoldings[s.id] - targetHoldings[s.id])
              }, 0)
              const transactionCost = turnover * transactionFeeRateDecimal

              selectedStrats.forEach(s => {
                  const strategyCost = Math.abs(currentHoldings[s.id] - targetHoldings[s.id]) * transactionFeeRateDecimal
                  dailyPnlContributions[s.id][dailyPnlContributions[s.id].length - 1] -= strategyCost
              })
              totalTransactionCost += transactionCost
              currentTotalEquity = Math.max(0.000001, currentTotalEquity - transactionCost)
              rebalanceCount += 1

              selectedStrats.forEach(s => {
                  currentHoldings[s.id] = currentTotalEquity * (s.weight / 100)
              })
          }

          // D. 记录当日组合净值
          portfolioCurve.push(currentTotalEquity)
      }

      // 4. 计算各项统计指标
      const portfolioConservativeFactor = getPortfolioConservativeFactor(selectedStrats)
      const rawPortfolioStats = calculateStrategyStats(portfolioCurve, calcDateList)
      portfolioStats.value = {
          ...rawPortfolioStats,
          conservativeAnnualizedReturn: applyConservativeAnnualizedReturn(
              rawPortfolioStats.annualizedReturn,
              portfolioConservativeFactor
          )
      }
      portfolioExperienceStats.value = calculateExperienceStats(portfolioCurve, calcDateList)
      transactionCostSummary.value = {
          rebalanceCount,
          totalCost: (totalTransactionCost * 100).toFixed(2)
      }

      individualStats.value = selectedStrats.map(strat => {
          const stats = calculateStrategyStats(normalizedDataMap[strat.id], calcDateList)
          return {
              name: getStrategyDisplayName(strat),
              conservativeAnnualizedReturn: applyConservativeAnnualizedReturn(
                  stats.annualizedReturn,
                  getCleanConservativeFactor(strat.conservativeFactor)
              ),
              ...stats
          }
      })

      individualExperienceStats.value = selectedStrats.map(strat => {
          const stats = calculateExperienceStats(normalizedDataMap[strat.id], calcDateList)
          return {
              name: getStrategyDisplayName(strat),
              ...stats
          }
      })

      // 5. 相关性矩阵
      const returnsMap: Record<string, number[]> = {}
      selectedStrats.forEach(strat => {
          returnsMap[strat.id] = getStrategyDailyReturns(normalizedDataMap[strat.id])
      })

      const matrix: number[][] = []
      for (let i = 0; i < selectedStrats.length; i++) {
          const row: number[] = []
          for (let j = 0; j < selectedStrats.length; j++) {
              if (i === j) {
                  row.push(1.0)
              } else {
                  const corr = calculateStrategyCorrelation(
                      returnsMap[selectedStrats[i].id],
                      returnsMap[selectedStrats[j].id]
                  )
                  row.push(corr)
              }
          }
          matrix.push(row)
      }
      correlationMatrix.value = matrix

      strategyContributions.value = calculateStrategyContributions(
          selectedStrats,
          returnsMap,
          dailyPnlContributions
      )
      tailRiskStats.value = calculateTailRiskStats(portfolioCurve, calcDateList)
      rollingRiskData.value = calculateRollingRiskData(
          calcDateList,
          getStrategyDailyReturns(portfolioCurve),
          selectedStrats.map(strat => returnsMap[strat.id])
      )

      // 6. Top 10 回撤 & 回撤分布
      const { drawdowns, distribution } = calculateStrategyDrawdownAnalysis(portfolioCurve, calcDateList)
      top10Drawdowns.value = drawdowns.map(drawdown => {
          const mostDrag = getMostDragStrategy(
              drawdown,
              calcDateList,
              selectedStrats,
              dailyPnlContributions,
              portfolioCurve
          )
          return {
              ...drawdown,
              mostDragStrategy: mostDrag.name,
              mostDragContribution: mostDrag.value
          }
      })
    //   console.log(drawdowns)
      drawdownDistribution.value = distribution

      // 7. 月度/年度收益
      monthlyReturns.value = calculateStrategyMonthlyReturns(portfolioCurve, calcDateList)

      // 保存数据给图表
      chartData.value = {
          dateList: calcDateList,
          portfolio: portfolioCurve,
          singles: normalizedDataMap,
          conservativeFactor: portfolioConservativeFactor
      }
  }

  const calculateStrategyContributions = (
      selectedStrats: any[],
      returnsMap: Record<string, number[]>,
      dailyPnlContributions: Record<string, number[]>
  ) => {
      const weights = selectedStrats.map(strat => Number(strat.weight || 0) / 100)
      const returns = selectedStrats.map(strat => returnsMap[strat.id] || [])
      const count = returns[0]?.length || 0
      const means = returns.map(series =>
          count > 0 ? series.reduce((sum, value) => sum + value, 0) / count : 0
      )
      const covariance = returns.map((series, rowIndex) =>
          returns.map((otherSeries, colIndex) => {
              if (count === 0) return 0
              return series.reduce(
                  (sum, value, index) =>
                      sum + (value - means[rowIndex]) * (otherSeries[index] - means[colIndex]),
                  0
              ) / count
          })
      )
      const portfolioVariance = covariance.reduce(
          (sum, row, rowIndex) =>
              sum + row.reduce((rowSum, value, colIndex) => rowSum + weights[rowIndex] * weights[colIndex] * value, 0),
          0
      )
      const portfolioDailyVolatility = Math.sqrt(Math.max(0, portfolioVariance))

      return selectedStrats.map((strat, index) => {
          const covarianceWithPortfolio = covariance[index].reduce(
              (sum, value, colIndex) => sum + value * weights[colIndex],
              0
          )
          const riskContribution =
              portfolioDailyVolatility > 0
                  ? (weights[index] * covarianceWithPortfolio) / portfolioDailyVolatility
                  : 0
          const riskShare =
              portfolioDailyVolatility > 0 ? (riskContribution / portfolioDailyVolatility) * 100 : 0
          const returnContributionValue = (dailyPnlContributions[strat.id] || []).reduce(
              (sum, value) => sum + value,
              0
          ) * 100
          const weightPercent = weights[index] * 100
          const riskAmplification = weightPercent > 0 ? riskShare / weightPercent : 0

          return {
              name: getStrategyDisplayName(strat),
              weight: weightPercent.toFixed(1),
              returnContributionValue,
              returnContribution: returnContributionValue.toFixed(2),
              riskContribution: riskShare.toFixed(1),
              riskAmplificationValue: riskAmplification,
              riskAmplification: riskAmplification.toFixed(2)
          }
      })
  }

  const calculateTailRiskStats = (prices: number[], dates: string[]) => {
      const dailyReturns = getStrategyDailyReturns(prices)
      const dailyTailCutoff = getPercentileValue(dailyReturns, 0.05)
      const tailReturns = dailyReturns.filter(value => value <= dailyTailCutoff)
      const cvar = tailReturns.length > 0
          ? tailReturns.reduce((sum, value) => sum + value, 0) / tailReturns.length
          : 0
      const monthlyValues: Array<{ label: string; value: number }> = []
      let monthStart = 0
      for (let index = 1; index < dates.length; index++) {
          if (dates[index].slice(0, 7) !== dates[monthStart].slice(0, 7)) {
              monthlyValues.push({
                  label: dates[monthStart].slice(0, 7),
                  value: prices[index - 1] / prices[monthStart] - 1
              })
              monthStart = index
          }
      }
      if (prices.length > 1) {
          monthlyValues.push({
              label: dates[monthStart]?.slice(0, 7) || '--',
              value: prices[prices.length - 1] / prices[monthStart] - 1
          })
      }
      const worstMonth = monthlyValues.reduce(
          (worst, value) => (value.value < worst.value ? value : worst),
          { label: '--', value: 0 }
      )
      let worstRollingPeriod = { label: '--', value: 0 }
      const rollingDays = 20
      for (let index = rollingDays; index < prices.length; index++) {
          const value = prices[index] / prices[index - rollingDays] - 1
          if (value < worstRollingPeriod.value) {
              worstRollingPeriod = {
                  label: `${dates[index - rollingDays]} 至 ${dates[index]}`,
                  value
              }
          }
      }

      return {
          var95: (Math.max(0, -dailyTailCutoff) * 100).toFixed(2),
          cvar95: (Math.max(0, -cvar) * 100).toFixed(2),
          worstMonth: (worstMonth.value * 100).toFixed(2),
          worstMonthLabel: worstMonth.label,
          worstRollingPeriod: (worstRollingPeriod.value * 100).toFixed(2),
          worstRollingPeriodLabel: worstRollingPeriod.label
      }
  }

  const calculateRollingRiskData = (
      dates: string[],
      portfolioReturns: number[],
      strategyReturns: number[][]
  ) => {
      const windowSize = 60
      const rollingData = { dates: [] as string[], volatility: [] as number[], correlation: [] as number[] }
      for (let index = windowSize - 1; index < portfolioReturns.length; index++) {
          const portfolioWindow = portfolioReturns.slice(index - windowSize + 1, index + 1)
          const mean = portfolioWindow.reduce((sum, value) => sum + value, 0) / windowSize
          const variance = portfolioWindow.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / (windowSize - 1)
          const correlations: number[] = []
          for (let left = 0; left < strategyReturns.length; left++) {
              for (let right = left + 1; right < strategyReturns.length; right++) {
                  correlations.push(
                      calculateStrategyCorrelation(
                          strategyReturns[left].slice(index - windowSize + 1, index + 1),
                          strategyReturns[right].slice(index - windowSize + 1, index + 1)
                      )
                  )
              }
          }
          rollingData.dates.push(dates[index + 1])
          rollingData.volatility.push(Math.sqrt(variance) * Math.sqrt(DEFAULT_TRADING_DAYS) * 100)
          rollingData.correlation.push(
              correlations.length > 0
                  ? correlations.reduce((sum, value) => sum + value, 0) / correlations.length
                  : 0
          )
      }
      return rollingData
  }

  const getCorrelationLabel = (name: string) => {
      return name.replace(/\s*\(.+\)$/, '').replace('策略', '')
  }

  const getMostDragStrategy = (
      drawdown: any,
      dates: string[],
      selectedStrats: any[],
      dailyPnlContributions: Record<string, number[]>,
      portfolioCurve: number[]
  ) => {
      const startIndex = dates.indexOf(drawdown.startDate)
      const troughIndex = dates.indexOf(drawdown.troughDate)
      if (startIndex < 0 || troughIndex <= startIndex) return { name: '--', value: '--' }

      const mostDrag = selectedStrats.reduce(
          (result, strat) => {
              const pnl = (dailyPnlContributions[strat.id] || [])
                  .slice(startIndex + 1, troughIndex + 1)
                  .reduce((sum, value) => sum + value, 0)
              return pnl < result.pnl ? { id: strat.id, name: getStrategyDisplayName(strat), pnl } : result
          },
          { id: '', name: '--', pnl: 0 }
      )
      const peakPortfolioValue = portfolioCurve[startIndex]
      if (!Number.isFinite(peakPortfolioValue) || peakPortfolioValue <= 0) {
          return { name: mostDrag.name, value: '--' }
      }
      return {
          name: mostDrag.name,
          value: ((mostDrag.pnl / peakPortfolioValue) * 100).toFixed(2)
      }
  }

  const getPercentileValue = (values: number[], percentile: number) => {
      if (values.length === 0) return 1
      const sortedValues = [...values].sort((a, b) => a - b)
      const index = (sortedValues.length - 1) * percentile
      const lowerIndex = Math.floor(index)
      const upperIndex = Math.ceil(index)

      if (lowerIndex === upperIndex) return sortedValues[lowerIndex]

      const weight = index - lowerIndex
      return sortedValues[lowerIndex] * (1 - weight) + sortedValues[upperIndex] * weight
  }

  const calculatePathMaxDrawdownDepth = (path: number[]) => {
      let peak = path[0] || 1
      let maxDrawdown = 0

      path.forEach(value => {
          if (value > peak) peak = value
          if (peak > 0) {
              const drawdown = (value - peak) / peak
              if (drawdown < maxDrawdown) maxDrawdown = drawdown
          }
      })

      return Math.abs(maxDrawdown)
  }

  const buildBootstrapReturnSequence = (returns: number[], days: number) => {
      const sequence: number[] = []
      const blockSize = Math.min(5, returns.length)

      while (sequence.length < days) {
          const maxStart = Math.max(0, returns.length - blockSize)
          const startIndex = Math.floor(Math.random() * (maxStart + 1))

          for (let i = 0; i < blockSize && sequence.length < days; i++) {
              sequence.push(returns[startIndex + i])
          }
      }

      return sequence
  }

  // --- 蒙特卡洛模拟核心逻辑：历史收益重采样 ---
  const runMonteCarlo = () => {
      if (!chartData.value || !chartData.value.portfolio) return

      const prices = chartData.value.portfolio
      const dailyReturns: number[] = []

      for (let i = 1; i < prices.length; i++) {
          if (prices[i - 1] > 0 && prices[i] > 0) {
              dailyReturns.push(prices[i] / prices[i - 1] - 1)
          }
      }

      if (dailyReturns.length === 0) return

      const conservativeFactor = getCleanConservativeFactor(chartData.value.conservativeFactor)
      const historicalMean =
          dailyReturns.reduce((sum, ret) => sum + ret, 0) / dailyReturns.length
      const simulationReturns =
          historicalMean > 0
              ? dailyReturns.map(ret => ret - historicalMean + historicalMean * conservativeFactor)
              : dailyReturns

      const days = mcYears.value * 252
      const simulationCount = 1000
      const paths: number[][] = []
      const finalValues: number[] = []
      const maxDrawdownDepths: number[] = []

      for (let simulation = 0; simulation < simulationCount; simulation++) {
          const sampledReturns = buildBootstrapReturnSequence(simulationReturns, days)
          const path = [1]

          sampledReturns.forEach(ret => {
              const previousValue = path[path.length - 1]
              const nextValue = previousValue * Math.max(0.000001, 1 + ret)
              path.push(nextValue)
          })

          paths.push(path)
          finalValues.push(path[path.length - 1])
          maxDrawdownDepths.push(calculatePathMaxDrawdownDepth(path))
      }

      const percentilesData = {
          p95: [] as number[],
          p50: [] as number[],
          p05: [] as number[]
      }

      const pickSortedPercentile = (sorted: number[], percentile: number) => {
          if (sorted.length === 0) return 0
          const index = (sorted.length - 1) * percentile
          const lower = Math.floor(index)
          const upper = Math.ceil(index)
          return lower === upper ? sorted[lower] : sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower)
      }
      for (let day = 0; day <= days; day++) {
          const dayValues = paths.map(path => path[day]).sort((a, b) => a - b)
          percentilesData.p95.push(pickSortedPercentile(dayValues, 0.95))
          percentilesData.p50.push(pickSortedPercentile(dayValues, 0.5))
          percentilesData.p05.push(pickSortedPercentile(dayValues, 0.05))
      }

      const final95 = percentilesData.p95[days]
      const final50 = percentilesData.p50[days]
      const final05 = percentilesData.p05[days]
      const lossProbability =
          finalValues.filter(value => value < 1).length / simulationCount
      const drawdown10Probability =
          maxDrawdownDepths.filter(value => value >= 0.1).length / simulationCount
      const drawdown20Probability =
          maxDrawdownDepths.filter(value => value >= 0.2).length / simulationCount

      mcStats.value = {
          p95: ((final95 - 1) * 100).toFixed(0),
          p95X: final95.toFixed(2),
          p50: ((final50 - 1) * 100).toFixed(0),
          p50X: final50.toFixed(2),
          p05: ((final05 - 1) * 100).toFixed(0),
          p05X: final05.toFixed(2),
          lossProbability: (lossProbability * 100).toFixed(1),
          drawdown10Probability: (drawdown10Probability * 100).toFixed(1),
          drawdown20Probability: (drawdown20Probability * 100).toFixed(1),
          medianMaxDrawdown: (getPercentileValue(maxDrawdownDepths, 0.5) * 100).toFixed(1),
          tailMaxDrawdown: (getPercentileValue(maxDrawdownDepths, 0.95) * 100).toFixed(1)
      }
      mcDrawdownDistribution.value = buildMonteCarloDrawdownDistribution(maxDrawdownDepths)

      initMonteCarloChart(days, percentilesData)
  }

  const buildMonteCarloDrawdownDistribution = (maxDrawdowns: number[]) => {
      const buckets = [0, 0, 0, 0, 0]
      maxDrawdowns.forEach(value => {
          if (value < 0.05) buckets[0]++
          else if (value < 0.1) buckets[1]++
          else if (value < 0.15) buckets[2]++
          else if (value < 0.2) buckets[3]++
          else buckets[4]++
      })
      const total = maxDrawdowns.length || 1
      return ['0% ~ 5%', '5% ~ 10%', '10% ~ 15%', '15% ~ 20%', '> 20%'].map((range, index) => ({
          range,
          percent: (buckets[index] / total) * 100
      }))
  }

  const initRollingRiskCharts = () => {
      const data = rollingRiskData.value
      if (data.dates.length === 0) return

      const createOption = (name: string, values: number[], color: string, formatter: (value: number) => string) => ({
          backgroundColor: 'transparent',
          title: { text: name, left: 'center', textStyle: { color: '#d6deff', fontSize: 13 } },
          tooltip: {
              trigger: 'axis',
              formatter: (params: any) => `${params[0].axisValue}<br/>${name}: ${formatter(params[0].value)}`
          },
          grid: { top: 42, left: 40, right: 18, bottom: 34 },
          xAxis: {
              type: 'category',
              data: data.dates,
              boundaryGap: false,
              axisLine: { lineStyle: { color: '#8392a5' } },
              axisLabel: { color: '#8392a5', formatter: (value: string) => value.slice(0, 7) }
          },
          yAxis: {
              type: 'value',
              scale: true,
              axisLine: { show: false },
              axisLabel: { color: '#8392a5', formatter },
              splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)' } }
          },
          series: [{
              type: 'line',
              data: values,
              showSymbol: false,
              smooth: true,
              lineStyle: { color, width: 2 },
              areaStyle: { color: `${color}22` }
          }]
      })

      if (rollingVolatilityChart) rollingVolatilityChart.dispose()
      if (rollingCorrelationChart) rollingCorrelationChart.dispose()
      if (rollingVolatilityChartContainer.value) {
          rollingVolatilityChart = echarts.init(rollingVolatilityChartContainer.value, XKDN_ECHARTS_THEME_NAME)
          rollingVolatilityChart.setOption(
              createOption('组合滚动年化波动率', data.volatility, '#ffb454', value => `${value.toFixed(1)}%`)
          )
      }
      if (rollingCorrelationChartContainer.value) {
          rollingCorrelationChart = echarts.init(rollingCorrelationChartContainer.value, XKDN_ECHARTS_THEME_NAME)
          rollingCorrelationChart.setOption(
              createOption('策略间平均滚动相关性', data.correlation, '#818cf8', value => value.toFixed(2))
          )
      }
  }

  const initMonteCarloChart = (days: number, data: any) => {
      if (!mcChartContainer.value) return
      if (mcChart) mcChart.dispose()
      mcChart = echarts.init(mcChartContainer.value, XKDN_ECHARTS_THEME_NAME)

      // 生成 X 轴标签 (未来第N天)
      const xData = Array.from({ length: days + 1 }, (_, i) => i)

      const option: any = {
          backgroundColor: 'transparent',
          tooltip: {
              trigger: 'axis',
              formatter: (params: any) => {
                  const day = params[0].axisValue
                  let html = `<strong>未来第 ${day} 交易日</strong><br/>`
                  params.forEach((p: any) => {
                      const val = ((p.value - 1) * 100).toFixed(1) + '%'
                      html += `${p.marker} ${p.seriesName}: ${val}<br/>`
                  })
                  return html
              }
          },
          grid: { top: '10%', left: '2%', right: '4%', bottom: '10%', containLabel: true },
          xAxis: {
              type: 'category',
              data: xData,
              axisLine: { lineStyle: { color: '#8392A5' } },
              axisLabel: {
                  formatter: (val: string) => {
                      const day = parseInt(val)
                      if (day % 126 === 0) return (day / 252).toFixed(1) + '年' // 每半年显示一次
                      return ''
                  }
              }
          },
          yAxis: {
              type: 'value',
              scale: true,
              splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } },
              axisLabel: {
                  color: '#8392A5',
                  formatter: (val: number) => ((val - 1) * 100).toFixed(0) + '%'
              }
          },
          series: [
              {
                  name: '乐观预期 (95%)',
                  type: 'line',
                  data: data.p95,
                  showSymbol: false,
                  lineStyle: { width: 0 }, // 不显示线，只显示区域
                  itemStyle: { color: '#00c497' },
                  areaStyle: {
                      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                          { offset: 0, color: 'rgba(0, 196, 151, 0.4)' },
                          { offset: 1, color: 'rgba(0, 196, 151, 0.1)' }
                      ]),
                      origin: 'start' // 关键：填充基准
                  }
              },
              {
                  name: '悲观预期 (5%)',
                  type: 'line',
                  data: data.p05,
                  showSymbol: false,
                  lineStyle: { width: 0 },
                  itemStyle: { color: '#ff5722' }
                  // 使用 stack 或者 z-index 技巧，或者简单的白色遮罩？
                  // ECharts 处理区间带最好是用 'confidence band' 技巧
                  // 简单做法：先画95的区域，再画05的区域（用背景色填充）覆盖下方？
                  // 更好做法：使用 areaStyle 的 origin，或者堆叠。
                  // 这里为了简单，我们让95填充全部，5填充下方并设为透明度高或背景色
                  // 修正：正确的区间画法通常需要两条线配合 areaStyle，或者自定义图形。
                  // 简化版：画三条线。
              },
              // 重新设计 Series 以实现漂亮的区间效果
              // 底层：95%线，填充到下层
              // 中层：5%线，填充白色(背景色)遮挡下方
              // 这在透明背景下无效。
              // === 最终方案：使用 ECharts 的 areaStyle 填充两条线之间的部分 (需要 visualMap 或者 stack 技巧，比较复杂) ===
              // === 替代方案：绘制三条线，中间填充半透明 ===
              {
                  name: '上界',
                  type: 'line',
                  data: data.p95,
                  showSymbol: false,
                  lineStyle: { width: 1, color: 'rgba(0, 196, 151, 0.5)' },
                  areaStyle: {
                      color: 'rgba(99, 102, 241, 0.15)', // 中间区域色
                      origin: 'start'
                  }
              },
              {
                  name: '下界',
                  type: 'line',
                  data: data.p05,
                  showSymbol: false,
                  lineStyle: { width: 1, color: 'rgba(255, 87, 34, 0.5)' },
                  areaStyle: {
                      color: '#1e1f29', // 用深色遮挡下方，模拟区间效果 (背景色需匹配card背景)
                      // 注意：这取决于你的Card背景。如果是半透明毛玻璃，这个遮挡会穿帮。
                      // 如果穿帮，建议只画线，或者不填充。
                      // 既然是 Cyberpunk，我们只画线和中位数。
                      opacity: 1
                  },
                  z: 5
              },
              {
                  name: '中性预期',
                  type: 'line',
                  data: data.p50,
                  showSymbol: false,
                  lineStyle: { width: 3, color: '#fff', type: 'dashed' },
                  z: 10
              }
          ]
      }

      // 修正：为了完美的区间效果，可以使用 'L' 型数据结构配合 custom series，但太复杂。
      // 修正2：简单粗暴效果好 -> 画一条线（中位数），画一个区域（上界），再画一个区域（下界，颜色为透明或背景色）。
      // 由于背景是复杂的渐变，遮挡法不可行。
      // 最终修正：只画三条线，加上微弱的填充。
      option.series = [
          {
              name: '乐观 (95%)',
              type: 'line',
              data: data.p95,
              showSymbol: false,
              lineStyle: { width: 1, color: '#00c497', opacity: 0.5 },
              areaStyle: { color: 'rgba(0, 196, 151, 0.1)' } // 淡淡的绿
          },
          {
              name: '中性',
              type: 'line',
              data: data.p50,
              showSymbol: false,
              lineStyle: { width: 2, color: '#ffffff' }
          },
          {
              name: '悲观 (5%)',
              type: 'line',
              data: data.p05,
              showSymbol: false,
              lineStyle: { width: 1, color: '#ff5722', opacity: 0.5 },
              areaStyle: { color: 'rgba(255, 87, 34, 0.1)' } // 淡淡的红
          }
      ]

      mcChart.setOption(option)
  }

  // --- ECharts 图表渲染 ---
  const initChart = () => {
      if (!chartContainer.value || !chartData.value) return
      if (myChart) myChart.dispose()
      myChart = echarts.init(chartContainer.value, XKDN_ECHARTS_THEME_NAME)

      const { dateList, portfolio, singles } = chartData.value
      const series = []

      // 单策略 (细线)
      const selectedStrats = strategies.value.filter(s => s.selected)
      selectedStrats.forEach(strat => {
          series.push({
              name: getStrategyDisplayName(strat),
              type: 'line',
              data: singles[strat.id],
              symbol: 'none',
              lineStyle: { width: 1, opacity: 0.3 },
              itemStyle: { color: strat.color }
          })
      })

      // 组合 (粗线高亮)
      series.push({
          name: '🧪 组合策略',
          type: 'line',
          data: portfolio,
          symbol: 'none',
          z: 10,
          lineStyle: { width: 3, shadowBlur: 10, shadowColor: THEME_COLOR },
          itemStyle: { color: THEME_COLOR },
          areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: THEME_COLOR + '4D' },
                  { offset: 1, color: THEME_COLOR + '00' }
              ])
          }
      })

      const option = {
          backgroundColor: 'transparent',
          tooltip: {
              trigger: 'axis',
              // 👇 关键：格式化 Tooltip 显示 4 位小数
              formatter: (params: any) => {
                  let res = `<strong>${params[0].name}</strong><br/>`
                  params.forEach((item: any) => {
                      const val = item.value ? Number(item.value).toFixed(4) : '--'
                      res += `${item.marker} ${item.seriesName}: <strong>${val}</strong><br/>`
                  })
                  return res
              }
          },
          legend: {
              data: ['🧪 组合策略', ...selectedStrats.map(s => getStrategyDisplayName(s))],
              textStyle: { color: '#b0c4de' },
              bottom: 0,
              type: 'scroll'
          },
          grid: { top: '10%', left: '2%', right: '3%', bottom: '15%', containLabel: true },
          xAxis: {
              type: 'category',
              data: dateList,
              axisLine: { lineStyle: { color: '#8392A5' } }
          },
          yAxis: {
              type: 'value',
              scale: true,
              splitLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
              axisLabel: { color: '#8392A5' }
          },
          series: series
      }

      myChart.setOption(option)
  }

  // 辅助样式函数
  const getValueColor = (val: string | number) =>
      Number(val) >= 0 ? 'highlight-red' : 'highlight-green'
  const getAllPerformanceStats = () => {
      return [portfolioStats.value, ...individualStats.value]
  }
  const isBestPerformanceValue = (stat: any, key: string, higherIsBetter: boolean) => {
      const values = getAllPerformanceStats()
          .map(item => Number(item[key]))
          .filter(value => Number.isFinite(value))
      const currentValue = Number(stat[key])

      if (values.length === 0 || !Number.isFinite(currentValue)) return false

      const bestValue = higherIsBetter ? Math.max(...values) : Math.min(...values)
      return Math.abs(currentValue - bestValue) < 0.000001
  }
  const getPerformanceCellClass = (
      stat: any,
      key: string,
      higherIsBetter: boolean,
      mode?: 'return' | 'drawdown'
  ) => {
      return [
          mode === 'return' ? getValueColor(stat[key]) : mode === 'drawdown' ? 'negative' : '',
          { 'experience-best': isBestPerformanceValue(stat, key, higherIsBetter) }
      ]
  }
  const parseExperienceValue = (val: string | number) => {
      if (val === '∞') return Number.POSITIVE_INFINITY
      const value = Number(val)
      return Number.isFinite(value) ? value : 0
  }
  const getAllExperienceStats = () => {
      return [portfolioExperienceStats.value, ...individualExperienceStats.value]
  }
  const isBestExperienceValue = (stat: any, key: string, higherIsBetter: boolean) => {
      const values = getAllExperienceStats().map(item => parseExperienceValue(item[key]))
      if (values.length === 0) return false

      const bestValue = higherIsBetter ? Math.max(...values) : Math.min(...values)
      const currentValue = parseExperienceValue(stat[key])

      if (!Number.isFinite(bestValue) || !Number.isFinite(currentValue)) {
          return bestValue === currentValue
      }

      return Math.abs(currentValue - bestValue) < 0.000001
  }
  const getExperienceBaseClass = (
      stat: any,
      key: string,
      mode: 'rate' | 'noHigh' | 'skewness' | 'ulcer' | 'gainPain'
  ) => {
      const value = stat[key]
      if (mode === 'noHigh') return getNoHighClass(value)
      if (mode === 'skewness') return getSkewnessClass(value)
      if (mode === 'ulcer') return getUlcerIndexClass(value)
      if (mode === 'gainPain') return getGainPainClass(value)
      return getExperienceRateClass(value)
  }
  const getExperienceCellClass = (
      stat: any,
      key: string,
      higherIsBetter: boolean,
      mode: 'rate' | 'noHigh' | 'skewness' | 'ulcer' | 'gainPain'
  ) => {
      return [
          getExperienceBaseClass(stat, key, mode),
          { 'experience-best': isBestExperienceValue(stat, key, higherIsBetter) }
      ]
  }
  const getExperienceRateClass = (val: string | number) => {
      const rate = Number(val)
      if (rate >= 60) return 'experience-strong'
      if (rate >= 50) return 'experience-mid'
      return 'experience-soft'
  }
  const getNoHighClass = (days: number | string) => {
      const value = Number(days)
      if (value <= 90) return 'experience-strong'
      if (value <= 365) return 'experience-mid'
      return 'experience-soft'
  }
  const getSkewnessClass = (val: string | number) => {
      const value = Number(val)
      if (value > 0.3) return 'experience-strong'
      if (value >= -0.3) return 'experience-mid'
      return 'experience-soft'
  }
  const getUlcerIndexClass = (val: string | number) => {
      const value = Number(val)
      if (value <= 5) return 'experience-strong'
      if (value <= 12) return 'experience-mid'
      return 'experience-soft'
  }
  const getGainPainClass = (val: string | number) => {
      if (val === '∞') return 'experience-strong'
      const value = Number(val)
      if (value >= 1.5) return 'experience-strong'
      if (value >= 1) return 'experience-mid'
      return 'experience-soft'
  }
  const getCorrelationStyle = (val: number) => {
      if (val >= 0.99) return { background: 'rgba(255,255,255,0.05)', color: '#fff' }
      if (val > 0) return { background: `rgba(255, 87, 34, ${val * 0.6})`, color: '#fff' }
      return { background: `rgba(0, 196, 151, ${Math.abs(val) * 0.6})`, color: '#fff' }
  }
  const getHeatmapStyle = (value: number | string | null) => {
      if (value === null || value === undefined) return {}
      const num = Number(value)
      if (num === 0) return { backgroundColor: 'transparent' }
      if (num > 0) {
          const opacity = Math.min(Math.abs(num) / 10, 1)
          return {
              backgroundColor: `rgba(255, 87, 34, ${0.15 + opacity * 0.7})`,
              color: '#fff',
              fontWeight: num > 5 ? 'bold' : 'normal'
          }
      } else {
          const opacity = Math.min(Math.abs(num) / 10, 1)
          return {
              backgroundColor: `rgba(0, 196, 151, ${0.15 + opacity * 0.7})`,
              color: '#fff',
              fontWeight: num < -5 ? 'bold' : 'normal'
          }
      }
  }
</script>

<style scoped>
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
      overflow-x: hidden;
      padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      box-sizing: border-box;
      background: radial-gradient(circle at 20% 50%, #1e1b4b, transparent 40%),
          radial-gradient(circle at 80% 20%, #312e81, transparent 40%), #121212;
      background-color: #121212;
  }

  .main-container {
      margin: 0 auto;
      width: 100%;
      max-width: var(--xk-page-max-width, 1200px);
      box-sizing: border-box;
  }

  /* 头部 */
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
      transition: color 0.3s;
  }

  .back-button:hover {
      color: var(--theme-color);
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
      text-shadow: 0 0 15px var(--theme-color);
  }

  .subtitle {
      margin-right: auto;
      margin-left: auto;
      max-width: 800px;
      font-size: 1.1rem;
      color: #b0c4de;
  }

  /* 卡片通用 */
  .content-card {
      padding: 1.5rem;
      margin-bottom: 1.5rem;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      transition: border-color 0.3s;
      backdrop-filter: blur(10px);
      animation: fadeInUp 0.5s ease-out forwards;
  }

  .content-card:hover {
      border-color: var(--theme-shadow);
  }

  .full-height {
      display: flex;
      height: 100%;
      flex-direction: column;
      box-sizing: border-box;
  }

  .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 0.8rem;
      margin-bottom: 1.2rem;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .card-title {
      padding-left: 0.8rem;
      margin: 0;
      font-size: 1.2rem;
      border-left: 4px solid var(--theme-color);
  }

  .card-description {
      margin-bottom: 1rem;
      font-size: 0.85rem;
      color: #b0c4de;
  }

  /* 配置区 */
  .weight-indicator {
      font-size: 0.95rem;
      color: #00c497;
      font-weight: bold;
  }

  .weight-indicator.warning {
      color: #ff5722;
  }

  .config-header-actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
  }

  .conservative-help-trigger {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0;
      font-size: 0.86rem;
      color: #b0c4de;
      background: transparent;
      border: none;
      gap: 0.4rem;
      font: inherit;
      cursor: help;
      line-height: 1;
  }

  .conservative-help-trigger:hover,
  .conservative-help-trigger:focus {
      color: #dfe5ff;
      outline: none;
  }

  .conservative-help-trigger:hover .info-icon,
  .conservative-help-trigger:focus .info-icon {
      color: var(--theme-color);
      border-color: var(--theme-color);
      box-shadow: 0 0 5px var(--theme-shadow);
  }

  .config-grid {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
  }

  .strategy-inputs {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.85rem;
  }

  .input-row {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 0.65rem 0.75rem;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 6px;
  }

  .strategy-label-cell {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      min-width: 100px;
      font-size: 0.9rem;
  }

  .strategy-checkbox {
      accent-color: var(--theme-color);
      width: 16px;
      height: 16px;
      cursor: pointer;
      flex-shrink: 0;
  }

  .strategy-name-label {
      cursor: pointer;
  }

  .strategy-name-action {
      padding: 0 0.05rem 0.08rem;
      color: #dfe5ff;
      background: transparent;
      border: none;
      text-shadow: 0 0 8px rgb(125 211 252 / 18%);
      transition: all 0.2s;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
      text-decoration-line: underline;
      text-decoration-style: dotted;
      text-decoration-thickness: 2px;
      text-decoration-color: rgb(99 102 241);
      text-underline-offset: 8px;
  }

  .strategy-name-action:hover {
      color: var(--theme-color);
      text-decoration-color: var(--theme-color);
      text-shadow: 0 0 10px var(--theme-shadow);
  }

  .inline-leverage-badge {
      padding: 0.05rem 0.28rem;
      font-size: 0.7rem;
      color: #fff;
      background: rgb(99 102 241 / 28%);
      border: 1px solid rgb(99 102 241 / 50%);
      border-radius: 4px;
      flex-shrink: 0;
      line-height: 1.3;
  }

  .slider-container {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 0.8rem;
  }

  .slider-container.disabled {
      opacity: 0.3;
      pointer-events: none;
  }

  .conservative-field {
      display: flex;
      align-items: center;
      font-size: 0.82rem;
      white-space: nowrap;
      color: #b0c4de;
      gap: 0.45rem;
      flex-shrink: 0;
  }

  .conservative-field.disabled {
      opacity: 0.35;
      pointer-events: none;
  }

  .conservative-field input {
      padding: 0.42rem 0.45rem;
      width: 74px;
      text-align: center;
      color: #fff;
      background: rgb(0 0 0 / 28%);
      border: 1px solid rgb(255 255 255 / 14%);
      border-radius: 4px;
      outline: none;
      box-sizing: border-box;
  }

  .conservative-field input:focus {
      border-color: var(--theme-color);
      box-shadow: 0 0 0 2px var(--theme-shadow);
  }

  input[type='range'] {
      flex: 1;
      accent-color: var(--theme-color);
  }

  .number-input-wrapper {
      position: relative;
      width: 60px;
  }

  .number-input-wrapper input {
      padding: 4px;
      width: 100%;
      font-size: 0.9rem;
      text-align: center;
      color: #fff;
      background: rgb(0 0 0 / 30%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 4px;
  }

  .number-input-wrapper .unit {
      position: absolute;
      top: 7px;
      right: 0;
      font-size: 0.7rem;
      color: #888;
  }

  /* 操作区 */
  .action-area {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 1px dashed rgb(255 255 255 / 10%);
      padding-top: 1.2rem;
      gap: 1rem;
  }

  .date-picker-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-size: 0.85rem;
      color: #b0c4de;
  }

  .date-inputs {
      display: flex;
      align-items: center;
      gap: 0.5rem;
  }

  .action-buttons {
      display: flex;
      align-items: stretch;
      gap: 0.75rem;
  }

  .rebalance-setting-trigger {
      display: flex;
      align-items: center;
      padding: 0.45rem 0.7rem;
      min-width: 190px;
      color: #d6deff;
      background: rgb(255 255 255 / 4%);
      border: 1px solid rgb(255 255 255 / 14%);
      border-radius: 6px;
      gap: 0.75rem;
      cursor: pointer;
  }

  .rebalance-setting-trigger:hover {
      border-color: var(--theme-color);
      box-shadow: 0 0 12px var(--theme-shadow);
  }

  .rebalance-setting-summary {
      display: flex;
      min-width: 0;
      text-align: left;
      flex: 1;
      flex-direction: column;
      gap: 0.15rem;
  }

  .rebalance-setting-summary span {
      font-size: 0.7rem;
      color: #8392a5;
  }

  .rebalance-setting-summary strong {
      font-size: 0.82rem;
      white-space: nowrap;
      color: #fff;
  }

  .rebalance-setting-action {
      font-size: 0.78rem;
      white-space: nowrap;
      color: var(--theme-color);
  }

  .date-inputs .cyber-input {
      display: inline-flex;
      align-items: center;
      padding: 0 0.6rem;
      height: 38px;
      box-sizing: border-box;
      line-height: 1;
  }

  .date-inputs .cyber-input::-webkit-datetime-edit {
      display: inline-flex;
      align-items: center;
      min-height: 100%;
  }

  .date-inputs .cyber-input::-webkit-calendar-picker-indicator {
      padding: 0;
      margin: 0;
      width: 16px;
      height: 16px;
      cursor: pointer;
  }

  .separator {
      display: inline-flex;
      align-items: center;
      height: 38px;
  }

  .cyber-input {
      padding: 0.5rem 0.6rem;
      font-size: 0.9rem;
      font-family: inherit;
      color: #fff;
      background: rgb(0 0 0 / 30%);
      border: 1px solid var(--theme-color);
      border-radius: 6px;
      outline: none;
      color-scheme: dark;
  }

  .run-btn {
      padding: 0.6rem 1.5rem;
      white-space: nowrap;
      color: #f4f5ff;
      background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--theme-color) 13%, transparent),
          transparent
      );
      border: 1px solid color-mix(in srgb, var(--theme-color) 72%, transparent);
      border-radius: 6px;
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--theme-color) 12%, transparent),
          0 0 16px var(--theme-shadow);
      transition: all 0.3s;
      font-weight: bold;
      cursor: pointer;
  }

  .run-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--theme-color) 20%, transparent),
          transparent
      );
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--theme-color) 24%, transparent),
          0 0 24px var(--theme-shadow);
  }

  .run-btn:disabled {
      color: #7f8997;
      background: rgb(255 255 255 / 3%);
      border-color: rgb(255 255 255 / 12%);
      opacity: 0.7;
      box-shadow: none;
      cursor: not-allowed;
  }

  .modal-backdrop {
      position: fixed;
      z-index: 1000;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 1rem;
      background: rgb(0 0 0 / 65%);
      inset: 0;
      backdrop-filter: blur(8px);
  }

  .leverage-modal {
      padding: 1.4rem;
      width: min(520px, 100%);
      background: #1b1c27;
      border: 1px solid rgb(99 102 241 / 45%);
      border-radius: 8px;
      box-shadow: 0 16px 50px rgb(0 0 0 / 45%);
  }

  .strategy-info-modal {
      padding: 1.4rem;
      width: min(560px, 100%);
      background: #1b1c27;
      border: 1px solid rgb(99 102 241 / 45%);
      border-radius: 8px;
      box-shadow: 0 16px 50px rgb(0 0 0 / 45%);
  }

  .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 0.8rem;
      margin-bottom: 1.2rem;
      gap: 1rem;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .modal-title {
      margin: 0 0 0.25rem;
      font-size: 1.15rem;
  }

  .modal-subtitle,
  .modal-footnote,
  .modal-note {
      margin: 0;
      font-size: 0.82rem;
      color: #b0c4de;
      line-height: 1.5;
  }

  .modal-close {
      width: 30px;
      height: 30px;
      font-size: 1rem;
      color: #fff;
      background: rgb(255 255 255 / 6%);
      border: 1px solid rgb(255 255 255 / 16%);
      border-radius: 6px;
      cursor: pointer;
      line-height: 1;
  }

  .modal-close:hover {
      color: var(--theme-color);
      border-color: var(--theme-color);
  }

  .modal-toggle-row {
      display: flex;
      align-items: center;
      margin-bottom: 1rem;
      font-size: 0.95rem;
      color: #fff;
      gap: 0.55rem;
      cursor: pointer;
  }

  .modal-toggle-row input {
      accent-color: var(--theme-color);
      width: 16px;
      height: 16px;
  }

  .modal-note {
      padding: 0.6rem 0.75rem;
      margin-bottom: 1rem;
      color: #f2d184;
      background: rgb(255 193 7 / 8%);
      border: 1px solid rgb(255 193 7 / 35%);
      border-radius: 6px;
  }

  .strategy-info-body {
      display: flex;
      margin: 1rem 0 0.25rem;
      font-size: 0.9rem;
      color: #d6deff;
      flex-direction: column;
      gap: 0.75rem;
      line-height: 1.75;
  }

  .strategy-info-body p {
      padding-left: 0.8rem;
      margin: 0;
      border-left: 3px solid rgb(99 102 241 / 35%);
  }

  .modal-fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-bottom: 1rem;
  }

  .modal-field {
      display: flex;
      font-size: 0.85rem;
      color: #b0c4de;
      flex-direction: column;
      gap: 0.45rem;
  }

  .modal-field .cyber-input {
      width: 100%;
      box-sizing: border-box;
  }

  .rebalance-options {
      display: flex;
      margin-bottom: 1rem;
      flex-direction: column;
      gap: 0.75rem;
  }

  .rebalance-option {
      display: flex;
      align-items: flex-start;
      padding: 0.85rem;
      color: #d6deff;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 8px;
      gap: 0.7rem;
      cursor: pointer;
  }

  .rebalance-option.active {
      background: rgb(99 102 241 / 10%);
      border-color: rgb(99 102 241 / 55%);
  }

  .rebalance-option input {
      margin-top: 0.2rem;
      width: 16px;
      height: 16px;
      accent-color: var(--theme-color);
  }

  .rebalance-option > span {
      display: flex;
      min-width: 0;
      flex-direction: column;
      gap: 0.3rem;
  }

  .rebalance-option strong {
      font-size: 0.92rem;
      color: #fff;
  }

  .rebalance-option small {
      font-size: 0.78rem;
      color: #8392a5;
      line-height: 1.5;
  }

  .rebalance-parameter-field {
      display: flex;
      align-items: center;
      padding: 0 0.85rem 0.25rem 2.55rem;
      font-size: 0.85rem;
      color: #b0c4de;
      gap: 0.75rem;
  }

  .rebalance-parameter-field .cyber-input {
      min-width: 140px;
      box-sizing: border-box;
  }

  .rebalance-number-input {
      display: flex;
      align-items: center;
      gap: 0.4rem;
  }

  .rebalance-number-input .cyber-input {
      width: 90px;
      min-width: 90px;
  }

  .rebalance-time-note {
      padding: 0.75rem 0.85rem;
      margin: 0 0.85rem;
      font-size: 0.8rem;
      color: #b0c4de;
      background: rgb(99 102 241 / 7%);
      border-left: 3px solid rgb(99 102 241 / 45%);
      border-radius: 4px;
      line-height: 1.55;
  }

  .rebalance-time-note strong {
      display: block;
      margin-bottom: 0.3rem;
      color: #fff;
  }

  .rebalance-time-note p {
      margin: 0;
  }

  .rebalance-time-note p + p {
      margin-top: 0.25rem;
      color: #8392a5;
  }

  .leverage-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.75rem;
      margin: 1rem 0;
  }

  .leverage-metrics > div {
      padding: 0.75rem;
      min-width: 0;
      background: rgb(255 255 255 / 4%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 6px;
  }

  .leverage-metrics span {
      display: block;
      margin-bottom: 0.35rem;
      font-size: 0.75rem;
      color: #8392a5;
  }

  .leverage-metrics strong {
      display: block;
      font-size: 0.95rem;
      color: #fff;
      overflow-wrap: anywhere;
  }

  .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.2rem;
  }

  .modal-secondary-btn,
  .modal-primary-btn {
      padding: 0.55rem 1rem;
      border: 1px solid transparent;
      border-radius: 6px;
      font-weight: bold;
      cursor: pointer;
  }

  .modal-secondary-btn {
      color: #b0c4de;
      background: transparent;
      border-color: rgb(255 255 255 / 18%);
  }

  .modal-primary-btn {
      color: #f4f5ff;
      background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--theme-color) 13%, transparent),
          transparent
      );
      border-color: color-mix(in srgb, var(--theme-color) 72%, transparent);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--theme-color) 12%, transparent),
          0 0 14px var(--theme-shadow);
  }

  .modal-secondary-btn:hover {
      color: #fff;
      border-color: var(--theme-color);
  }

  .modal-primary-btn:hover {
      background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--theme-color) 20%, transparent),
          transparent
      );
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--theme-color) 24%, transparent),
          0 0 20px var(--theme-shadow);
  }

  .leverage-result-strip {
      display: grid;
      padding: 0.75rem;
      margin-bottom: 1rem;
      background: rgb(99 102 241 / 8%);
      border: 1px solid rgb(99 102 241 / 28%);
      border-radius: 8px;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: 0.75rem;
  }

  .leverage-result-strip span {
      display: block;
      margin-bottom: 0.25rem;
      font-size: 0.75rem;
      color: #8392a5;
  }

  .leverage-result-strip strong {
      font-size: 0.95rem;
      color: #fff;
  }

  .experience-strong {
      color: #ffb454;
      font-weight: 700;
  }

  .experience-mid {
      color: #7dd3fc;
      font-weight: 700;
  }

  .experience-soft {
      color: #00c497;
      font-weight: 700;
  }

  .experience-best {
      position: relative;
      background: rgb(255 180 84 / 14%);
      box-shadow: inset 0 0 0 1px rgb(255 180 84 / 35%);
  }

  .experience-best::after {
      position: absolute;
      top: 2px;
      right: 4px;
      font-size: 0.62rem;
      color: #ffb454;
      content: '优';
      font-weight: 700;
      line-height: 1;
  }

  .metric-help {
      position: relative;
      display: inline-flex;
      justify-content: center;
      align-items: center;
      margin-left: 0.2rem;
      width: 12px;
      height: 12px;
      font-size: 9px;
      color: #b0c4de;
      border: 1px solid rgb(176 196 222 / 65%);
      border-radius: 50%;
      font-weight: 700;
      line-height: 1;
      cursor: help;
      vertical-align: middle;
  }

  .metric-help:hover,
  .metric-help:focus {
      color: var(--theme-color);
      border-color: var(--theme-color);
      outline: none;
  }

  .metric-floating-tooltip {
      position: fixed;
      z-index: 5000;
      padding: 0.65rem 0.75rem;
      width: 320px;
      max-width: calc(100vw - 24px);
      font-size: 0.78rem;
      text-align: left;
      white-space: normal;
      color: #d6deff;
      background: rgb(27 28 39 / 98%);
      border: 1px solid rgb(99 102 241 / 45%);
      border-radius: 6px;
      box-shadow: 0 8px 24px rgb(0 0 0 / 35%);
      font-weight: 400;
      line-height: 1.55;
      pointer-events: none;
  }

  .metric-floating-tooltip--top {
      transform: translate(-50%, -100%);
  }

  .metric-floating-tooltip--bottom {
      transform: translate(-50%, 0);
  }

  /* ECharts */
  .echart-container {
      width: 100%;
      height: 320px;
  }

  /* === 表格通用样式 === */
  .table-container {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
  }

  .table-container::-webkit-scrollbar {
      height: 6px;
  }

  .table-container::-webkit-scrollbar-thumb {
      background: rgb(255 255 255 / 20%);
      border-radius: 3px;
  }

  table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;

      /* min-width: 600px; */
  }

  th {
      padding: 0.8rem;
      white-space: nowrap;
      color: #b0c4de;
      background: rgb(0 0 0 / 30%);
      border: 1px solid rgb(255 255 255 / 10%);
      font-weight: normal;
  }

  td {
      padding: 0.8rem;
      text-align: center;
      white-space: nowrap;
      border: 1px solid rgb(255 255 255 / 10%);
  }

  /* 固定列样式 */
  .sticky-col {
      position: sticky;
      left: 0;
      z-index: 2;
      background: #1e1e1e;
      border-right: 1px solid rgb(255 255 255 / 20%);
  }

  .sticky-col-header {
      position: sticky;
      left: 0;
      z-index: 3;
      background: #252525;
  }

  .highlight-row .sticky-col {
      background: #2c2a4a;
  }

  .row-header {
      font-weight: bold;
      text-align: center;
  }

  .highlight-row {
      background: rgb(99 102 241 / 10%);
      font-weight: bold;
  }

  .highlight-red {
      color: #ff5722;
      font-weight: bold;
  }

  .highlight-green {
      color: #00c497;
      font-weight: bold;
  }

  .negative {
      color: #00c497;
      font-weight: bold;
  }

  .experience-table {
      min-width: 760px;
      font-size: 0.82rem;
  }

  .experience-table th,
  .experience-table td {
      padding: 0.65rem 0.42rem;
  }

  .experience-table .sticky-col,
  .experience-table .sticky-col-header {
      min-width: 92px;
  }

  .holding-experience-table {
      table-layout: fixed;
      width: 100%;
      min-width: 960px;
  }

  .holding-experience-table th,
  .holding-experience-table td {
      overflow: hidden;
      width: 10%;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .holding-experience-table .sticky-col,
  .holding-experience-table .sticky-col-header {
      width: 10%;
      min-width: 0;
  }

  /* === 热力图表格样式 === */
  .heatmap-table th {
      padding: 0.6rem 0.2rem;
      min-width: 40px;
      font-size: 0.85rem;
  }

  .heatmap-table td {
      padding: 0.6rem 0.2rem;
      font-size: 0.85rem;
  }

  .year-cell {
      font-weight: bold;
      color: #b0c4de;
  }

  .year-total-cell {
      font-weight: bold;
      border-left: 2px solid rgb(255 255 255 / 20%);
  }

  /* 双栏布局 */
  .grid-two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
      margin-bottom: 1.5rem;
  }

  /* 关键修复：防止Grid/Flex子项撑破容器 */
  .grid-two-col > * {
      min-width: 0;
  }

  .contribution-grid .content-card.full-height {
      height: 100%;
  }

  .contribution-grid {
      align-items: stretch;
  }

  .contribution-table {
      min-width: 0;
      table-layout: fixed;
      font-size: 0.76rem;
  }

  .contribution-table th,
  .contribution-table td {
      padding: 0.6rem 0.25rem;
  }

  .contribution-table th:first-child,
  .contribution-table td:first-child {
      width: 26%;
  }

  .contribution-table th:not(:first-child),
  .contribution-table td:not(:first-child) {
      width: 18.5%;
  }

  .positive {
      color: #ffb454;
      font-weight: 700;
  }

  .negative-return {
      color: #00c497;
      font-weight: 700;
  }

  .risk-warning {
      color: #ffb454;
      font-weight: 700;
  }

  .correlation-grid {
      display: grid;
      overflow: hidden;
      border-top: 1px solid rgb(255 255 255 / 10%);
      border-left: 1px solid rgb(255 255 255 / 10%);
      font-size: 0.74rem;
  }

  .correlation-grid > div {
      display: flex;
      min-width: 0;
      min-height: 39px;
      padding: 0.35rem 0.15rem;
      border-right: 1px solid rgb(255 255 255 / 10%);
      border-bottom: 1px solid rgb(255 255 255 / 10%);
      align-items: center;
      justify-content: center;
      text-align: center;
  }

  .correlation-corner,
  .correlation-header {
      color: #b0c4de;
      background: rgb(0 0 0 / 30%);
      overflow-wrap: anywhere;
  }

  .correlation-row-header {
      color: #d6deff;
      background: #1e1e1e;
      font-weight: 700;
      overflow-wrap: anywhere;
  }

  .correlation-cell {
      font-variant-numeric: tabular-nums;
  }

  .tail-risk-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.75rem;
      margin-top: 1rem;
  }

  .tail-risk-item {
      display: flex;
      min-height: 78px;
      padding: 0.85rem;
      background: rgb(255 255 255 / 3.5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 8px;
      flex-direction: column;
      gap: 0.25rem;
  }

  .tail-risk-item span,
  .tail-risk-item small {
      color: #b0c4de;
      font-size: 0.75rem;
  }

  .tail-risk-item strong {
      color: #00c497;
      font-size: 1.1rem;
  }

  .tail-risk-label {
      display: inline-flex;
      align-items: center;
      gap: 0.2rem;
  }

  .tail-risk-label .metric-help {
      margin-left: 0;
      width: 10px;
      height: 10px;
      font-size: 7px;
  }

  .rolling-chart-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
      margin-top: 1rem;
  }

  .rolling-chart {
      height: 260px;
  }

  /* 回撤分布图 */
  .drawdown-dist-chart {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding-top: 0.5rem;
  }

  .dist-row {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
  }

  .dist-info {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: #b0c4de;
  }

  .dist-bar-bg {
      overflow: hidden;
      width: 100%;
      height: 10px;
      background: rgb(255 255 255 / 5%);
      border-radius: 5px;
  }

  .dist-bar {
      min-width: 4px;
      height: 100%;
      background: linear-gradient(90deg, var(--theme-color), #a5b4fc);
      border-radius: 5px;
  }

  select.cyber-input {
      padding-right: 2rem; /* 给右侧箭头留位置 */
      background-position: right 0.5rem center;
      background-repeat: no-repeat;
      background-size: 1rem;
      appearance: none; /* 移除浏览器默认样式 */
      -webkit-appearance: none;
      -moz-appearance: none;
      cursor: pointer;

      /* 自定义下拉箭头 (使用 SVG 编码) */
      background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b0c4de' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
      line-height: 1.2;
  }

  select.cyber-input:hover {
      border-color: var(--theme-color);
  }

  select.cyber-input option {
      color: #fff;
      background-color: #1e1e2e; /* 下拉选项背景色 */
  }

  /* ============================================
                                                                                                                                     📱 移动端适配 (Media Queries)
                                                                                                                                     ============================================ */
  @media (max-width: 768px) {
      .page-wrapper {
          overflow-x: hidden;
      }

      .main-title {
          font-size: 1.6rem;
      }

      .config-card .card-header-row {
          align-items: flex-start;
          flex-direction: column;
          gap: 0.8rem;
      }

      .config-header-actions {
          justify-content: space-between;
          width: 100%;
      }

      .strategy-inputs {
          grid-template-columns: 1fr;
          gap: 1.2rem;
      }

      .input-row {
          display: grid;
          align-items: center;
          grid-template-columns: minmax(0, 1fr) 70px;
          gap: 0.7rem 0.85rem;
          padding: 0.85rem;
      }

      .strategy-label-cell {
          min-width: 0;
          grid-column: 1;
          grid-row: 1;
      }

      .strategy-name-label,
      .strategy-name-action {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
      }

      .slider-container {
          display: contents;
      }

      .slider-container > input[type='range'] {
          width: 100%;
          min-width: 0;
          grid-column: 1 / -1;
          grid-row: 2;
      }

      .slider-container .number-input-wrapper {
          width: 70px;
          grid-column: 2;
          grid-row: 1;
          justify-self: end;
      }

      .slider-container.disabled input[type='range'],
      .slider-container.disabled .number-input-wrapper {
          opacity: 0.3;
          pointer-events: none;
      }

      .conservative-field {
          grid-column: 1 / -1;
          grid-row: 3;
          justify-content: flex-end;
          width: 100%;
      }

      .slider-container .number-input-wrapper input,
      .conservative-field input {
          box-sizing: border-box;
          width: 70px;
          height: 32px;
          padding: 4px;
          font-size: 0.9rem;
          line-height: 1;
          background: rgb(0 0 0 / 30%);
          border: 1px solid rgb(255 255 255 / 20%);
      }

      .slider-container .number-input-wrapper input {
          padding-right: 16px;
      }

      .number-input-wrapper .unit {
          right: 7px;
      }

      .action-area {
          flex-direction: column;
          align-items: stretch;
      }

      .action-buttons {
          flex-direction: column;
      }

      .rebalance-setting-trigger {
          width: 100%;
          box-sizing: border-box;
      }

      .date-inputs {
          justify-content: space-between;
      }

      .cyber-input {
          flex: 1;
      }

      .run-btn {
          width: 100%;
      }

      .leverage-modal {
          padding: 1rem;
      }

      .strategy-info-modal {
          padding: 1rem;
      }

      .modal-fields,
      .leverage-metrics,
      .leverage-result-strip {
          grid-template-columns: 1fr;
      }

      .rebalance-parameter-field {
          align-items: stretch;
          padding-left: 0.85rem;
          flex-direction: column;
      }

      .rebalance-parameter-field .cyber-input {
          width: 100%;
      }

      .rebalance-time-note {
          margin: 0;
      }

      .modal-actions {
          flex-direction: column-reverse;
      }

      .modal-secondary-btn,
      .modal-primary-btn {
          width: 100%;
      }

      .grid-two-col {
          grid-template-columns: 1fr;
          gap: 1rem;
      }

      .rolling-chart-grid {
          grid-template-columns: 1fr;
      }

      /* 双重保险 */
      .grid-two-col > * {
          min-width: 0;
      }

      .content-card {
          padding: 1rem;
          margin-bottom: 1rem;
      }

      table {
          min-width: auto;
          font-size: 0.8rem;
      }

      .correlation-table th,
      .correlation-table td,
      .heatmap-table th,
      .heatmap-table td {
          padding: 0.4rem 0.2rem;
          font-size: 0.75rem;
          text-align: center;
          border-color: #373333;
      }
  }

  /* === 蒙特卡洛卡片样式 === */

  /* 标题栏布局 */
  .title-with-tooltip {
      position: relative; /* 所有的tooltip定位参考点 */
      display: flex;
      align-items: center;
      gap: 0.5rem;
  }

  /* 交互式Icon */
  .info-icon-wrapper {
      position: relative;
      cursor: pointer;
      display: flex;
      align-items: center;
      border-radius: 50%;
  }

  .info-icon-wrapper:focus {
      outline: none;
  }

  .info-icon {
      display: flex;
      justify-content: center;
      align-items: center;
      width: 12px;
      height: 12px;
      font-size: 10px;
      color: #b0c4de;
      border: 1px solid #b0c4de;
      border-radius: 50%;
      transition: all 0.3s;
      font-weight: bold;
  }

  .info-icon:hover,
  .info-icon-wrapper:hover .info-icon {
      color: var(--theme-color);
      border-color: var(--theme-color);
      box-shadow: 0 0 5px var(--theme-shadow);
  }

  /* 年份选择器 */
  .year-selector {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.9rem;
      color: #b0c4de;
  }

  .cyber-select {
      padding: 0.3rem 0.5rem;
      font-family: inherit;
      color: #fff;
      background: rgb(0 0 0 / 30%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 4px;
      outline: none;
      cursor: pointer;
  }

  .cyber-select:hover {
      border-color: var(--theme-color);
  }

  /* 蒙特卡洛布局：上图下指标 */
  .mc-layout {
      display: grid;
      align-items: stretch;
      margin-top: 1.5rem;
      grid-template-columns: 1fr;
      gap: 1rem;
  }

  .mc-chart {
      width: 100%;
      height: 360px;
      min-height: 360px;
      align-self: stretch;
  }

  /* 统计数据块 */
  .mc-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
  }

  .mc-risk-grid {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
  }

  .mc-risk-item {
      padding: 0.7rem;
      min-width: 0;
      background: rgb(255 255 255 / 3.5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 8px;
  }

  .mc-risk-item.wide {
      grid-column: auto;
  }

  .mc-risk-item .label {
      display: block;
      margin-bottom: 0.25rem;
      font-size: 0.72rem;
      color: #b0c4de;
  }

  .mc-risk-item .value {
      font-size: 1.05rem;
      color: #ffb454;
      font-weight: 700;
  }

  .mc-drawdown-distribution {
      display: flex;
      grid-column: 1 / -1;
      padding: 0.8rem;
      background: rgb(255 255 255 / 2.5%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
      flex-direction: column;
      gap: 0.45rem;
  }

  .mc-drawdown-distribution > .label {
      margin-bottom: 0.15rem;
      color: #b0c4de;
      font-size: 0.78rem;
  }

  .mc-dd-row {
      display: grid;
      grid-template-columns: 72px minmax(0, 1fr) 42px;
      align-items: center;
      gap: 0.5rem;
      color: #b0c4de;
      font-size: 0.72rem;
  }

  .mc-dd-row strong {
      color: #ffb454;
      font-size: 0.72rem;
      text-align: right;
  }

  .mc-dd-bar-bg {
      overflow: hidden;
      height: 7px;
      background: rgb(255 255 255 / 6%);
      border-radius: 4px;
  }

  .mc-dd-bar {
      height: 100%;
      min-width: 2px;
      background: linear-gradient(90deg, #818cf8, #ffb454);
      border-radius: 4px;
  }

  .stat-box {
      position: relative;
      display: flex;
      overflow: hidden;
      padding: 1rem;
      background: rgb(255 255 255 / 3%);
      border-radius: 8px;
      border-left: 4px solid #555;
      flex-direction: column;
  }

  .stat-box::after {
      position: absolute;
      top: -10px;
      right: -10px;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      opacity: 0.1;
      content: '';
  }

  .stat-box.optimistic {
      border-color: #00c497;
  }

  .stat-box.optimistic::after {
      background: #00c497;
  }

  .stat-box.median {
      border-color: #fff;
  }

  .stat-box.median::after {
      background: #fff;
  }

  .stat-box.pessimistic {
      border-color: #ff5722;
  }

  .stat-box.pessimistic::after {
      background: #ff5722;
  }

  .stat-box .label {
      margin-bottom: 0.2rem;
      font-size: 0.8rem;
      color: #b0c4de;
  }

  .stat-box .value {
      font-size: 1.5rem;
      font-weight: bold;
      color: #fff;
  }

  .stat-box .value.negative {
      color: var(--xk-color-down, #34d399);
  }

  .stat-box .sub {
      margin-top: 0.2rem;
      font-size: 0.75rem;
      color: #666;
  }

  /* 移动端适配 */
  @media (max-width: 768px) {
      .mc-layout {
          grid-template-columns: 1fr;
          gap: 1.5rem;
      }

      .mc-chart {
          height: 320px;
          min-height: 320px;
      }

      .mc-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.5rem;
      }

      .mc-risk-grid {
          grid-column: 1 / -1;
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .mc-risk-item.wide {
          grid-column: 1 / -1;
      }

      .stat-box {
          align-items: center;
          padding: 0.5rem;
          text-align: center;
      }

      .stat-box .label {
          overflow: hidden;
          width: 100%;
          font-size: 0.7rem;
          text-overflow: ellipsis;
          white-space: nowrap;
      }

      .stat-box .value {
          font-size: 1.1rem;
      }

      .card-header-row {
          flex-wrap: wrap; /* 允许标题和选择器换行 */
          gap: 0.8rem;
      }

      .year-selector {
          justify-content: space-between;
          width: 100%;
      }

      .title-with-tooltip {
          position: static;
      }
  }
</style>

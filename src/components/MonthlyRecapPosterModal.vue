<template>
  <Transition name="recap-modal-fade">
    <div v-if="visible && payload && stats" class="recap-backdrop" @click="handleClose">
      <section class="recap-dialog" role="dialog" aria-modal="true" aria-label="投资复盘海报" @click.stop>
        <div class="recap-dialog-header">
          <div>
            <h3>投资复盘海报</h3>
            <p>支持切换年度、月度、日报与收益率速览，一键导出高清 PNG 图片。</p>
          </div>
          <button type="button" class="recap-close-btn" aria-label="关闭复盘弹窗" @click="handleClose">×</button>
        </div>

        <div class="recap-controls">
          <div class="recap-controls-top">
            <div class="recap-mode-tabs" role="group" aria-label="切换复盘模式">
              <button
                type="button"
                :class="['recap-mode-btn', { active: mode === 'year' }]"
                @click="mode = 'year'"
              >
                年度复盘
              </button>
              <button
                type="button"
                :class="['recap-mode-btn', { active: mode === 'month' }]"
                @click="mode = 'month'"
              >
                月度复盘
              </button>
              <button
                type="button"
                :class="['recap-mode-btn', { active: mode === 'day' }]"
                @click="mode = 'day'"
              >
                每日复盘
              </button>
              <button
                v-if="hasOverviewTable"
                type="button"
                :class="['recap-mode-btn', { active: mode === 'overview' }]"
                @click="mode = 'overview'"
              >
                收益速览
              </button>
            </div>

            <button type="button" class="recap-export-btn" :disabled="exporting" @click="exportPoster">
              {{ exporting ? '正在渲染高清图片…' : mode === 'overview' ? '导出收益率速览 PNG' : '导出高清 PNG 长图' }}
            </button>
          </div>

          <div v-if="mode !== 'overview'" class="recap-toggle-row">
            <label v-if="hasAmounts" class="recap-toggle">
              <input v-model="hideAmounts" type="checkbox" />
              <span>脱敏分享</span>
            </label>
            <span v-else class="recap-privacy-note">已自动脱敏 · 仅展示收益率</span>

            <label v-if="stats.hasBenchmark" class="recap-toggle">
              <input v-model="showBenchmark" type="checkbox" />
              <span>对比沪深300</span>
            </label>

            <label class="recap-toggle">
              <input v-model="showHighlights" type="checkbox" />
              <span>高光与人设标签</span>
            </label>

            <label v-if="mode === 'year' && payload.annualTarget" class="recap-toggle">
              <input v-model="showAnnualTarget" type="checkbox" />
              <span>年度目标进度</span>
            </label>
          </div>

          <div v-else class="recap-toggle-row">
            <label class="recap-toggle">
              <input v-model="overviewLightTheme" type="checkbox" />
              <span>浅色卡片风格</span>
            </label>

            <label v-if="hasOverviewRange" class="recap-toggle">
              <input v-model="showOverviewRange" type="checkbox" />
              <span>显示查询区间</span>
            </label>

            <span class="recap-privacy-note">收益率表格已自动脱敏 · 仅展示百分比</span>
          </div>
        </div>

        <div class="recap-preview-scroll">
          <div
            ref="posterRef"
            :class="[
              'recap-poster',
              {
                'is-overview-mode': mode === 'overview',
                'is-overview-light': mode === 'overview' && overviewLightTheme
              }
            ]"
          >
            <div class="poster-top-rule"></div>

            <template v-if="mode === 'overview' && payload.overviewTable">
              <header class="overview-card-header">
                <div>
                  <div class="overview-kicker-row">
                    <span class="overview-kicker">INVESTMENT LEDGER</span>
                    <span class="overview-brand-pill">何以有数 · hyys.pro</span>
                  </div>
                  <h2>收益率速览</h2>
                  <p>{{ payload.overviewTable.subtitle || '时间加权收益率 · 已扣除资金流影响' }}</p>
                </div>
                <div v-if="showOverviewRange && hasOverviewRange" class="overview-range-meta">
                  <span>查询区间</span>
                  <strong>{{ payload.overviewTable.rangeLabel }}</strong>
                </div>
              </header>

              <div class="overview-divider-rule"></div>

              <div :class="['overview-table', { 'has-range': showOverviewRange && hasOverviewRange }]">
                <div class="overview-table-row overview-table-head">
                  <span>账户 / 策略</span>
                  <span>当日</span>
                  <span>本周</span>
                  <span>本月</span>
                  <span>本年</span>
                  <span v-if="showOverviewRange && hasOverviewRange">区间</span>
                </div>
                <div
                  v-for="row in payload.overviewTable.rows"
                  :key="`${row.type}-${row.name}`"
                  :class="['overview-table-row', { 'is-account': row.type === 'account' }]"
                >
                  <div class="overview-name">
                    <i :style="{ backgroundColor: row.color }"></i>
                    <strong>{{ row.name }}</strong>
                  </div>
                  <strong :class="getToneClass(row.day)">{{ formatPct(row.day) }}</strong>
                  <strong :class="getToneClass(row.week)">{{ formatPct(row.week) }}</strong>
                  <strong :class="getToneClass(row.month)">{{ formatPct(row.month) }}</strong>
                  <strong :class="getToneClass(row.year)">{{ formatPct(row.year) }}</strong>
                  <strong v-if="showOverviewRange && hasOverviewRange" :class="getToneClass(row.range)">
                    {{ formatPct(row.range) }}
                  </strong>
                </div>
              </div>

              <footer class="poster-footer overview-footer">
                <span>数据截至 {{ payload.asOfDate }}</span>
                <span>收益率仅作账户记录与复盘参考 · hyys.pro</span>
              </footer>
            </template>

            <template v-else>
              <header class="poster-header">
                <div class="poster-brand">
                  <span class="brand-dot"></span>
                  <span class="brand-name">何以有数</span>
                  <span class="brand-domain">hyys.pro</span>
                </div>
                <span class="poster-source-tag">{{ payload.sourceTag }}</span>
              </header>

              <div class="poster-hero">
                <h2>{{ posterTitle }}</h2>
                <p>{{ payload.accountName }} · 累计复盘 {{ payload.totalRecordDays }} 个交易日</p>

                <div v-if="showHighlights && stats.personaBadges.length" class="poster-badge-row">
                  <span
                    v-for="badge in stats.personaBadges"
                    :key="badge.label"
                    :class="['poster-persona-badge', `tone-${badge.tone}`]"
                  >
                    {{ badge.label }}
                  </span>
                </div>
              </div>

              <div class="poster-kpi-grid">
                <div class="poster-kpi-card poster-kpi-primary">
                  <span class="kpi-label">
                    {{ mode === 'year' ? '本年累计收益' : mode === 'month' ? '本月收益率' : '当日收益率' }}
                  </span>
                  <strong :class="['kpi-val', getToneClass(stats.headlineReturn)]">
                    {{ formatPct(stats.headlineReturn) }}
                  </strong>
                  <small v-if="!hideAmounts && activeProfitAmount != null">
                    {{ mode === 'day' ? '当日盈亏' : '区间盈亏' }} {{ formatSignedYuan(activeProfitAmount) }}
                  </small>
                  <small v-else-if="mode === 'day' && stats.latestNav != null">
                    最新净值 {{ stats.latestNav.toFixed(4) }}
                  </small>
                  <small v-else-if="mode === 'day'">
                    截至 {{ payload.asOfDate }}
                  </small>
                  <small v-else-if="payload.firstRecordDate">
                    记账起点 {{ payload.firstRecordDate }}
                  </small>
                </div>

                <div v-if="showBenchmark && stats.hasBenchmark" class="poster-kpi-card">
                  <span class="kpi-label">
                    {{
                      mode === 'day'
                        ? stats.excessReturn != null && stats.excessReturn >= 0
                          ? '当日跑赢沪深300'
                          : '相对沪深300'
                        : stats.excessReturn != null && stats.excessReturn >= 0
                          ? '跑赢沪深300'
                          : '相对沪深300'
                    }}
                  </span>
                  <strong :class="['kpi-val', getToneClass(stats.excessReturn)]">
                    {{ formatPct(stats.excessReturn) }}
                  </strong>
                  <small>同期沪深300 {{ formatPct(stats.benchmarkReturn) }}</small>
                </div>

                <div v-else-if="mode === 'day'" class="poster-kpi-card">
                  <span class="kpi-label">本月累计收益</span>
                  <strong :class="['kpi-val', getToneClass(payload.monthReturn)]">
                    {{ formatPct(payload.monthReturn) }}
                  </strong>
                  <small>本年累计 {{ formatPct(payload.yearReturn) }}</small>
                </div>

                <div v-else class="poster-kpi-card">
                  <span class="kpi-label">
                    {{ mode === 'year' && payload.annualizedReturn != null ? '年化参考 (XIRR)' : '当前回撤深度' }}
                  </span>
                  <strong
                    v-if="mode === 'year' && payload.annualizedReturn != null"
                    :class="['kpi-val', getToneClass(payload.annualizedReturn)]"
                  >
                    {{ formatPct(payload.annualizedReturn) }}
                  </strong>
                  <strong
                    v-else
                    :class="['kpi-val', (payload.currentDrawdown ?? 0) < 0 ? 'is-down' : 'is-up']"
                  >
                    {{ formatPct(payload.currentDrawdown) }}
                  </strong>
                  <small>
                    {{ payload.daysSinceHigh === 0 ? '今日处于净值新高' : '时间加权净值统计' }}
                  </small>
                </div>

                <div v-if="mode === 'day'" class="poster-kpi-card">
                  <span class="kpi-label">当前回撤深度</span>
                  <strong :class="['kpi-val', (payload.currentDrawdown ?? 0) < 0 ? 'is-down' : 'is-up']">
                    {{ formatPct(payload.currentDrawdown) }}
                  </strong>
                  <small v-if="payload.daysSinceHigh === 0">今日处于历史新高</small>
                  <small v-else-if="payload.daysSinceHigh != null">距历史前高 {{ payload.daysSinceHigh }} 日</small>
                  <small v-else-if="payload.maxDrawdown != null">
                    历史最大回撤 {{ formatPct(payload.maxDrawdown) }}
                  </small>
                  <small v-else>区间风险控制</small>
                </div>

                <div v-else class="poster-kpi-card">
                  <span class="kpi-label">{{ mode === 'year' ? '年内最大回撤' : '本月最大回撤' }}</span>
                  <strong :class="['kpi-val', (stats.periodMaxDrawdown ?? 0) < 0 ? 'is-down' : 'is-neutral']">
                    {{ formatPct(stats.periodMaxDrawdown) }}
                  </strong>
                  <small v-if="payload.daysSinceHigh === 0">当前已创历史新高</small>
                  <small v-else-if="payload.currentDrawdown != null">
                    当前回撤 {{ formatPct(payload.currentDrawdown) }}
                  </small>
                  <small v-else>区间风险控制</small>
                </div>
              </div>

              <section v-if="stats.chart.hasData" class="poster-section poster-chart-section">
                <div class="poster-section-head">
                  <h3>
                    {{
                      mode === 'year'
                        ? '年内累计收益走势'
                        : mode === 'month'
                          ? '本月累计收益走势'
                          : `近 ${stats.dailySeries.length} 日累计收益走势`
                    }}
                  </h3>
                  <div class="poster-chart-legend">
                    <span class="legend-item">
                      <i class="legend-line is-account"></i>我的账户
                    </span>
                    <span v-if="showBenchmark && stats.chart.hasBenchmark" class="legend-item">
                      <i class="legend-line is-bench"></i>沪深300
                    </span>
                  </div>
                </div>

                <div class="poster-svg-wrap">
                  <svg
                    :viewBox="`0 0 ${stats.chart.width} ${stats.chart.height}`"
                    :width="stats.chart.width"
                    :height="stats.chart.height"
                    class="poster-equity-svg"
                    aria-hidden="true"
                  >
                    <line
                      x1="42"
                      :y1="stats.chart.zeroY"
                      x2="476"
                      :y2="stats.chart.zeroY"
                      stroke="rgba(148, 163, 184, 0.28)"
                      stroke-width="1"
                      stroke-dasharray="3 3"
                    />
                    <path
                      :d="stats.chart.accountAreaPath"
                      fill="rgba(56, 189, 248, 0.12)"
                    />
                    <path
                      v-if="showBenchmark && stats.chart.hasBenchmark"
                      :d="stats.chart.benchmarkPath"
                      fill="none"
                      stroke="#94a3b8"
                      stroke-width="1.5"
                      stroke-dasharray="4 3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <path
                      :d="stats.chart.accountPath"
                      fill="none"
                      stroke="#38bdf8"
                      stroke-width="2.2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <circle
                      v-if="stats.chart.endPoint"
                      :cx="stats.chart.endPoint.x"
                      :cy="stats.chart.endPoint.y"
                      r="5"
                      fill="rgba(56, 189, 248, 0.26)"
                    />
                    <circle
                      v-if="stats.chart.endPoint"
                      :cx="stats.chart.endPoint.x"
                      :cy="stats.chart.endPoint.y"
                      r="2.6"
                      fill="#e0f2fe"
                    />

                    <text x="38" y="18" text-anchor="end" font-size="9" fill="#7f93a8">{{ stats.chart.maxLabel }}</text>
                    <text
                      x="38"
                      :y="stats.chart.zeroY + 3"
                      text-anchor="end"
                      font-size="9"
                      fill="#94a3b8"
                    >0%</text>
                    <text x="38" y="106" text-anchor="end" font-size="9" fill="#7f93a8">{{ stats.chart.minLabel }}</text>
                    <text x="42" y="120" text-anchor="start" font-size="9" fill="#7f93a8">{{ stats.chart.startDateLabel }}</text>
                    <text x="476" y="120" text-anchor="end" font-size="9" fill="#94a3b8">{{ stats.chart.endDateLabel }}</text>
                  </svg>
                </div>
              </section>

              <section v-if="showHighlights" class="poster-highlights-grid">
                <template v-if="mode === 'day'">
                  <div class="poster-highlight-tile">
                    <span>当前连势</span>
                    <strong :class="dayStreakClass">{{ dayStreakLabel }}</strong>
                    <small>近{{ stats.dailySeries.length }}日 {{ stats.winDays }}胜 / {{ stats.lossDays }}负</small>
                  </div>

                  <div class="poster-highlight-tile">
                    <span>本周累计</span>
                    <strong :class="getToneClass(payload.weekReturn)">{{ formatPct(payload.weekReturn) }}</strong>
                    <small>近{{ stats.dailySeries.length }}日回撤 {{ formatPct(stats.periodMaxDrawdown) }}</small>
                  </div>

                  <div class="poster-highlight-tile">
                    <span>本月累计</span>
                    <strong :class="getToneClass(payload.monthReturn)">{{ formatPct(payload.monthReturn) }}</strong>
                    <small>本年 {{ formatPct(payload.yearReturn) }}</small>
                  </div>

                  <div class="poster-highlight-tile">
                    <span>最新净值</span>
                    <strong>{{ stats.latestNav != null ? stats.latestNav.toFixed(4) : '—' }}</strong>
                    <small>最大回撤 {{ formatPct(payload.maxDrawdown) }}</small>
                  </div>
                </template>

                <template v-else>
                  <div class="poster-highlight-tile">
                    <span>创新高次数</span>
                    <strong>{{ stats.newHighCount }} 次</strong>
                    <small>
                      {{
                        payload.daysSinceHigh === 0
                          ? '今日创新高'
                          : payload.daysSinceHigh != null
                            ? `距前高 ${payload.daysSinceHigh} 日`
                            : '区间净值突破'
                      }}
                    </small>
                  </div>

                  <div class="poster-highlight-tile">
                    <span>交易日胜率</span>
                    <strong>{{ stats.winRatePct != null ? `${stats.winRatePct.toFixed(0)}%` : '—' }}</strong>
                    <small>{{ stats.winDays }}胜 / {{ stats.lossDays }}负</small>
                  </div>

                  <div class="poster-highlight-tile">
                    <span>最长连红</span>
                    <strong>{{ stats.longestWinStreak }} 天</strong>
                    <small v-if="mode === 'year' && payload.annualizedReturn != null">
                      年化 {{ formatPct(payload.annualizedReturn) }}
                    </small>
                    <small v-else-if="stats.worstDay">
                      最弱 {{ stats.worstDay.date.slice(5) }} {{ formatPct(stats.worstDay.value) }}
                    </small>
                    <small v-else>连续正收益纪录</small>
                  </div>

                  <div class="poster-highlight-tile">
                    <span>{{ highlightFourthTitle }}</span>
                    <strong :class="getToneClass(highlightFourthValue)">
                      {{ formatPct(highlightFourthValue) }}
                    </strong>
                    <small>{{ highlightFourthSub }}</small>
                  </div>
                </template>
              </section>

              <section v-if="mode === 'year' && payload.monthlyBars.length" class="poster-section">
                <div class="poster-section-head">
                  <h3>年内月度收益节奏</h3>
                  <span>单位 %</span>
                </div>
                <div class="poster-bars">
                  <div v-for="bar in payload.monthlyBars" :key="bar.label" class="poster-bar-col">
                    <span
                      :class="[
                        'bar-num',
                        getToneClass(bar.value),
                        { 'is-best-num': stats.bestMonth?.label === bar.label && (bar.value ?? 0) > 0 }
                      ]"
                    >
                      {{ bar.value == null ? '' : bar.value.toFixed(1) }}
                    </span>
                    <div class="bar-track">
                      <div
                        v-if="bar.value != null"
                        :class="[
                          'bar-fill',
                          bar.value >= 0 ? 'is-up' : 'is-down',
                          { 'is-best-bar': stats.bestMonth?.label === bar.label && bar.value > 0 }
                        ]"
                        :style="{ height: getBarHeight(bar.value) }"
                      ></div>
                    </div>
                    <span
                      :class="[
                        'bar-label',
                        { 'is-best-label': stats.bestMonth?.label === bar.label && (bar.value ?? 0) > 0 }
                      ]"
                    >
                      {{ bar.label }}
                    </span>
                  </div>
                </div>
              </section>

              <section v-else-if="mode === 'month' && stats.dailySeries.length" class="poster-section">
                <div class="poster-section-head">
                  <h3>本月每日收益节奏</h3>
                  <span>共 {{ stats.dailySeries.length }} 个交易日</span>
                </div>
                <div class="poster-daily-bars">
                  <div v-for="day in stats.dailySeries" :key="day.date" class="poster-daily-col">
                    <div
                      :class="['daily-bar-fill', day.value >= 0 ? 'is-up' : 'is-down']"
                      :style="{ height: getDailyBarHeight(day.value) }"
                    ></div>
                  </div>
                </div>
                <div class="poster-daily-axis">
                  <span>{{ stats.dailySeries[0].date.slice(5) }}</span>
                  <span>{{ stats.dailySeries[stats.dailySeries.length - 1].date.slice(5) }}</span>
                </div>
              </section>

              <section v-else-if="mode === 'day' && stats.dailySeries.length" class="poster-section">
                <div class="poster-section-head">
                  <h3>近 {{ stats.dailySeries.length }} 个交易日收益节奏</h3>
                  <span>单位 %</span>
                </div>
                <div
                  class="poster-day-bars"
                  :style="{ gridTemplateColumns: `repeat(${Math.max(stats.dailySeries.length, 5)}, minmax(0, 1fr))` }"
                >
                  <div
                    v-for="(day, idx) in stats.dailySeries"
                    :key="day.date"
                    :class="['poster-day-col', { 'is-today-col': idx === stats.dailySeries.length - 1 }]"
                  >
                    <span :class="['day-num', getToneClass(day.value)]">
                      {{ day.value > 0 ? '+' : '' }}{{ day.value.toFixed(1) }}
                    </span>
                    <div class="day-track">
                      <div
                        :class="[
                          'day-fill',
                          day.value >= 0 ? 'is-up' : 'is-down',
                          { 'is-today-bar': idx === stats.dailySeries.length - 1 }
                        ]"
                        :style="{ height: getDailyBarHeight(day.value) }"
                      ></div>
                    </div>
                    <span class="day-label">{{ day.date.slice(5) }}</span>
                  </div>
                </div>
              </section>

              <section v-if="sortedStrategies.length" class="poster-section">
                <div class="poster-section-head">
                  <h3>{{ mode === 'day' ? '当日策略表现与配置快照' : '子策略表现与配置快照' }}</h3>
                  <span>{{ mode === 'day' ? '当日 / 本月' : mode === 'year' ? '今年 / 本月' : '本月 / 今年' }}</span>
                </div>
                <div class="poster-strategies">
                  <div v-for="s in sortedStrategies" :key="s.name" class="poster-strategy-row">
                    <div class="poster-strategy-left">
                      <i :style="{ backgroundColor: s.color }"></i>
                      <strong>{{ s.name }}</strong>
                      <span v-if="stats.mvpStrategyName === s.name" class="strategy-mvp-tag">MVP</span>
                      <small v-if="s.weight != null">占比 {{ s.weight.toFixed(1) }}%</small>
                    </div>
                    <div v-if="mode === 'year'" class="poster-strategy-right">
                      <span :class="getToneClass(s.yearReturn)">{{ formatPct(s.yearReturn) }}</span>
                      <span class="sep">/</span>
                      <span class="muted-val">{{ formatPct(s.monthReturn) }}</span>
                    </div>
                    <div v-else-if="mode === 'month'" class="poster-strategy-right">
                      <span :class="getToneClass(s.monthReturn)">{{ formatPct(s.monthReturn) }}</span>
                      <span class="sep">/</span>
                      <span class="muted-val">{{ formatPct(s.yearReturn) }}</span>
                    </div>
                    <div v-else class="poster-strategy-right">
                      <span :class="getToneClass(s.dayReturn)">{{ formatPct(s.dayReturn) }}</span>
                      <span class="sep">/</span>
                      <span class="muted-val">{{ formatPct(s.monthReturn) }}</span>
                    </div>
                  </div>
                </div>
              </section>

              <section
                v-if="mode === 'year' && showAnnualTarget && payload.annualTarget"
                class="poster-section poster-target-section"
              >
                <div class="poster-section-head">
                  <h3>{{ payload.annualTarget.yearLabel }} 年度盈利目标进度</h3>
                  <span class="target-pct">{{ payload.annualTarget.progressPct.toFixed(1) }}%</span>
                </div>
                <div class="target-progress-track">
                  <div
                    class="target-progress-fill"
                    :style="{ width: `${Math.max(0, Math.min(100, payload.annualTarget.progressPct))}%` }"
                  ></div>
                </div>
                <div v-if="!hideAmounts && payload.annualTarget.targetProfit != null" class="target-amount-note">
                  <span>已实现 {{ formatSignedYuan(payload.annualTarget.currentProfit ?? 0) }}</span>
                  <span>目标 {{ formatSignedYuan(payload.annualTarget.targetProfit) }}</span>
                </div>
              </section>

              <footer class="poster-footer">
                <span>数据截至 {{ payload.asOfDate }}</span>
                <span>仅供个人复盘记录，不构成投资建议 · hyys.pro</span>
              </footer>
            </template>
          </div>
        </div>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  computePeriodRecapStats,
  type RecapPosterPayload,
  type RecapPosterTab
} from '@/utils/recapPosterMetrics'

export type {
  RecapAnnualTarget,
  RecapCurvePoint,
  RecapMode,
  RecapOverviewRow,
  RecapOverviewTable,
  RecapPosterPayload,
  RecapPosterTab,
  RecapStrategyRow
} from '@/utils/recapPosterMetrics'

const props = defineProps<{
  visible: boolean
  payload: RecapPosterPayload | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const showMessage: any = inject('showMessage', null)
const posterRef = ref<HTMLElement | null>(null)
const exporting = ref(false)

const mode = ref<RecapPosterTab>('year')
const hideAmounts = ref(true)
const showBenchmark = ref(true)
const showHighlights = ref(true)
const showAnnualTarget = ref(true)
const overviewLightTheme = ref(true)
const showOverviewRange = ref(false)

const hasOverviewTable = computed(() => Boolean(props.payload?.overviewTable?.rows?.length))
const hasOverviewRange = computed(
  () =>
    Boolean(props.payload?.overviewTable?.rangeLabel) &&
    (props.payload?.overviewTable?.rows || []).some(
      (r) => r.range != null && Number.isFinite(r.range)
    )
)

watch(
  () => props.visible,
  (open) => {
    if (open) {
      showOverviewRange.value = Boolean(props.payload?.overviewTable?.showRange)
    }
  }
)

watch(hasOverviewTable, (ok) => {
  if (!ok && mode.value === 'overview') {
    mode.value = 'year'
  }
})

const stats = computed(() => {
  if (!props.payload) return null
  return computePeriodRecapStats(props.payload, mode.value === 'overview' ? 'day' : mode.value)
})

const hasAmounts = computed(
  () =>
    props.payload?.dayProfitAmount != null ||
    props.payload?.monthProfitAmount != null ||
    props.payload?.yearProfitAmount != null ||
    props.payload?.annualTarget?.targetProfit != null
)

const activeProfitAmount = computed(() => {
  if (mode.value === 'day') return props.payload?.dayProfitAmount
  if (mode.value === 'year') return props.payload?.yearProfitAmount
  return props.payload?.monthProfitAmount
})

const posterTitle = computed(() => {
  if (!props.payload) return ''
  if (mode.value === 'year') return `${props.payload.activeYear} 年度投资复盘`
  if (mode.value === 'month') {
    const [year, month] = props.payload.activeMonth.split('-')
    return year && month ? `${year}年${Number(month)}月 投资复盘` : `${props.payload.activeMonth} 投资复盘`
  }
  const [y, m, d] = (props.payload.asOfDate || '').split('-')
  return y && m && d ? `${y}年${Number(m)}月${Number(d)}日 投资日报` : `${props.payload.asOfDate} 投资日报`
})

const dayStreakLabel = computed(() => {
  if (!stats.value) return '持平'
  if (stats.value.currentWinStreak > 0) return `${stats.value.currentWinStreak} 连红`
  if (stats.value.currentLossStreak > 0) return `${stats.value.currentLossStreak} 连绿`
  return '持平'
})

const dayStreakClass = computed(() => {
  if (!stats.value) return 'is-neutral'
  if (stats.value.currentWinStreak > 0) return 'is-up'
  if (stats.value.currentLossStreak > 0) return 'is-down'
  return 'is-neutral'
})

const highlightFourthTitle = computed(() => {
  if (mode.value === 'year' && stats.value?.bestMonth) return '年度最佳月份'
  return mode.value === 'year' ? '年内最强单日' : '本月最强单日'
})

const highlightFourthValue = computed(() => {
  if (mode.value === 'year' && stats.value?.bestMonth) return stats.value.bestMonth.value
  return stats.value?.bestDay?.value ?? null
})

const highlightFourthSub = computed(() => {
  if (mode.value === 'year' && stats.value?.bestMonth) {
    const dayHint = stats.value.bestDay ? ` · 最强日 ${stats.value.bestDay.date.slice(5)}` : ''
    return `${stats.value.bestMonth.label}${dayHint}`
  }
  return stats.value?.bestDay ? stats.value.bestDay.date.slice(5) : '暂无单日记录'
})

const sortedStrategies = computed(() => {
  const list = [...(props.payload?.strategies || [])]
  return list.sort((a, b) => {
    const av =
      mode.value === 'year' ? a.yearReturn : mode.value === 'month' ? a.monthReturn : a.dayReturn
    const bv =
      mode.value === 'year' ? b.yearReturn : mode.value === 'month' ? b.monthReturn : b.dayReturn
    return (bv ?? -Infinity) - (av ?? -Infinity)
  })
})

const maxAbsBar = computed(() => {
  const vals = (props.payload?.monthlyBars || []).map((b) => (b.value == null ? 0 : Math.abs(b.value)))
  return Math.max(1, ...vals)
})

const maxAbsDaily = computed(() => {
  const vals = (stats.value?.dailySeries || []).map((d) => Math.abs(d.value))
  return Math.max(0.5, ...vals)
})

function getBarHeight(val: number) {
  const ratio = Math.min(1, Math.abs(val) / maxAbsBar.value)
  return `${Math.max(10, Math.round(ratio * 100))}%`
}

function getDailyBarHeight(val: number) {
  const ratio = Math.min(1, Math.abs(val) / maxAbsDaily.value)
  return `${Math.max(14, Math.round(ratio * 100))}%`
}

function getToneClass(val: number | null | undefined) {
  if (val == null || !Number.isFinite(val) || Math.abs(val) < 0.005) return 'is-neutral'
  return val > 0 ? 'is-up' : 'is-down'
}

function formatPct(val: number | null | undefined) {
  if (val == null || !Number.isFinite(val)) return '—'
  return `${val > 0 ? '+' : ''}${val.toFixed(2)}%`
}

function formatSignedYuan(val: number) {
  const abs = Math.abs(val).toLocaleString('zh-CN', { maximumFractionDigits: 0 })
  return `${val > 0 ? '+' : val < 0 ? '-' : ''}¥${abs}`
}

function handleClose() {
  if (!exporting.value) emit('close')
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.visible) {
    handleClose()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleWindowKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleWindowKeydown)
})

async function exportPoster() {
  if (exporting.value || !posterRef.value || !props.payload) return
  exporting.value = true
  try {
    await nextTick()
    if (document.fonts?.ready) {
      await document.fonts.ready
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))
    })
    const { default: html2canvas } = await import('html2canvas')
    const el = posterRef.value
    const bgColor = mode.value === 'overview' && overviewLightTheme.value ? '#f6f7f4' : '#0b1220'
    const canvas = await html2canvas(el, {
      backgroundColor: bgColor,
      logging: false,
      scale: 2,
      useCORS: true,
      width: el.offsetWidth,
      height: el.offsetHeight,
      onclone: (clonedDoc) => {
        const style = clonedDoc.createElement('style')
        style.textContent = `
          .recap-poster .poster-source-tag,
          .recap-poster .poster-persona-badge {
            padding-top: 3px !important;
            padding-bottom: 7px !important;
          }
          .recap-poster .strategy-mvp-tag {
            padding-top: 1px !important;
            padding-bottom: 5px !important;
          }
          .recap-poster .overview-brand-pill {
            padding-top: 2px !important;
            padding-bottom: 6px !important;
          }
          .recap-poster .brand-dot,
          .recap-poster .poster-strategy-left i,
          .recap-poster .overview-name i,
          .recap-poster .legend-line {
            position: relative !important;
            top: 2px !important;
          }
          .recap-poster .overview-table-row > span,
          .recap-poster .overview-table-row > strong,
          .recap-poster .overview-name {
            position: relative !important;
            top: -1px !important;
          }
        `
        clonedDoc.head.appendChild(style)
      }
    })
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('海报渲染失败')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const dateSuffix = props.payload.asOfDate || 'latest'
    if (mode.value === 'overview') {
      link.download = `收益率速览-${dateSuffix}.png`
    } else if (mode.value === 'day') {
      link.download = `投资日报海报-${dateSuffix}.png`
    } else {
      const periodLabel = mode.value === 'year' ? props.payload.activeYear : props.payload.activeMonth
      link.download = `投资复盘海报-${periodLabel}-${dateSuffix}.png`
    }
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showMessage?.(mode.value === 'overview' ? '收益率速览图片已导出并下载' : '复盘海报已导出并下载', 'success')
  } catch (err: any) {
    showMessage?.(err?.message || '复盘海报导出失败', 'error')
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped>
.recap-backdrop {
  position: fixed;
  z-index: 2100;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  background: rgb(2 6 23 / 78%);
  inset: 0;
  backdrop-filter: blur(8px);
}

.recap-dialog {
  display: flex;
  padding: 1.2rem;
  width: min(100%, 620px);
  max-height: calc(100dvh - 2rem);
  background: linear-gradient(160deg, #131c2e, #0b1220);
  border: 1px solid rgb(148 163 184 / 24%);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgb(0 0 0 / 62%);
  flex-direction: column;
}

.recap-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.85rem;
  gap: 1rem;
}

.recap-dialog-header h3 {
  margin: 0 0 0.2rem;
  font-size: 1.08rem;
  color: #f8fafc;
}

.recap-dialog-header p {
  margin: 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.recap-close-btn {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  font-size: 1.3rem;
  line-height: 1;
  color: #94a3b8;
  cursor: pointer;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(148 163 184 / 20%);
  border-radius: 8px;
}

.recap-controls {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 0.7rem 0.85rem;
  margin-bottom: 0.9rem;
  background: rgb(2 6 23 / 46%);
  border: 1px solid rgb(148 163 184 / 15%);
  border-radius: 10px;
}

.recap-controls-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.recap-mode-tabs {
  display: inline-flex;
  padding: 0.18rem;
  background: rgb(15 23 42 / 90%);
  border: 1px solid rgb(148 163 184 / 20%);
  border-radius: 8px;
}

.recap-mode-btn {
  padding: 0.28rem 0.75rem;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  color: #94a3b8;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition: color 0.18s ease, background 0.18s ease;
}

.recap-mode-btn.active {
  font-weight: 600;
  color: #f8fafc;
  background: rgb(56 189 248 / 20%);
}

.recap-toggle-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem 0.9rem;
  align-items: center;
}

.recap-toggle {
  display: inline-flex;
  gap: 0.35rem;
  align-items: center;
  font-size: 0.76rem;
  color: #cbd5e1;
  cursor: pointer;
  user-select: none;
}

.recap-toggle input {
  margin: 0;
  accent-color: #38bdf8;
}

.recap-privacy-note {
  font-size: 0.75rem;
  color: #94a3b8;
}

.recap-export-btn {
  padding: 0.44rem 0.95rem;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  color: #0b1220;
  cursor: pointer;
  background: linear-gradient(135deg, #f5c451, #d99262);
  border: 0;
  border-radius: 8px;
}

.recap-export-btn:disabled {
  cursor: wait;
  opacity: 0.55;
}

.recap-preview-scroll {
  overflow: auto;
  border-radius: 12px;
}

.recap-poster {
  position: relative;
  overflow: hidden;
  padding: 1.4rem 1.35rem 1.2rem;
  width: 100%;
  min-width: 480px;
  color: #e2e8f0;
  background:
    radial-gradient(circle at 12% 8%, rgb(56 189 248 / 15%), transparent 42%),
    radial-gradient(circle at 88% 12%, rgb(245 196 81 / 11%), transparent 40%),
    linear-gradient(180deg, #0b1220 0%, #0f182a 100%);
  border: 1px solid rgb(148 163 184 / 22%);
  border-radius: 12px;
  box-sizing: border-box;
}

.poster-top-rule {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, #38bdf8, #f5c451, #2dd4bf);
}

.poster-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.9rem;
}

.poster-brand {
  display: flex;
  gap: 0.45rem;
  align-items: center;
}

.brand-dot {
  width: 8px;
  height: 8px;
  background: #f5c451;
  border-radius: 50%;
}

.brand-name {
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.2;
  color: #f8fafc;
}

.brand-domain {
  font-size: 0.72rem;
  line-height: 1.2;
  color: #38bdf8;
}

.poster-source-tag {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 5px 10px;
  font-size: 0.68rem;
  color: #94a3b8;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(148 163 184 / 20%);
  border-radius: 999px;
  line-height: 1;
  letter-spacing: 0.04em;
}

.poster-hero {
  margin-bottom: 0.95rem;
}

.poster-hero h2 {
  margin: 0 0 0.22rem;
  font-size: 1.34rem;
  color: #f8fafc;
}

.poster-hero p {
  margin: 0;
  font-size: 0.76rem;
  color: #8fa3bb;
}

.poster-badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.6rem;
}

.poster-persona-badge {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 5px 10px;
  font-size: 0.69rem;
  border-radius: 999px;
  font-weight: 600;
  line-height: 1;
}

.poster-persona-badge.tone-gold {
  color: #f6d586;
  background: rgb(245 196 81 / 12%);
  border: 1px solid rgb(245 196 81 / 34%);
}

.poster-persona-badge.tone-cyan {
  color: #7dd3fc;
  background: rgb(56 189 248 / 12%);
  border: 1px solid rgb(56 189 248 / 32%);
}

.poster-persona-badge.tone-emerald {
  color: #6ee7b7;
  background: rgb(16 185 129 / 12%);
  border: 1px solid rgb(16 185 129 / 32%);
}

.poster-persona-badge.tone-slate {
  color: #cbd5e1;
  background: rgb(148 163 184 / 12%);
  border: 1px solid rgb(148 163 184 / 28%);
}

.poster-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
  margin-bottom: 0.85rem;
}

.poster-kpi-card {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  padding: 0.72rem 0.78rem;
  background: rgb(15 23 42 / 80%);
  border: 1px solid rgb(148 163 184 / 16%);
  border-radius: 10px;
}

.poster-kpi-primary {
  border-color: rgb(56 189 248 / 28%);
}

.kpi-label {
  font-size: 0.7rem;
  color: #8fa3bb;
}

.kpi-val {
  font-size: 1.22rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
}

.poster-kpi-card small {
  font-size: 0.68rem;
  color: #94a3b8;
}

.is-up {
  color: #f87171;
}

.is-down {
  color: #4ade80;
}

.is-neutral {
  color: #e2e8f0;
}

.poster-chart-section {
  padding-bottom: 0.65rem;
}

.poster-chart-legend {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  font-size: 0.68rem;
  color: #94a3b8;
}

.legend-item {
  display: inline-flex;
  gap: 0.3rem;
  align-items: center;
  line-height: 1.2;
}

.legend-line {
  display: inline-block;
  width: 12px;
  height: 2px;
}

.legend-line.is-account {
  background: #38bdf8;
}

.legend-line.is-bench {
  border-top: 2px dashed #94a3b8;
}

.poster-svg-wrap {
  width: 100%;
}

.poster-equity-svg {
  display: block;
  width: 100%;
  height: auto;
}

.poster-highlights-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
  margin-bottom: 0.85rem;
}

.poster-highlight-tile {
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
  padding: 0.6rem 0.65rem;
  background: rgb(15 23 42 / 64%);
  border: 1px solid rgb(148 163 184 / 14%);
  border-radius: 9px;
}

.poster-highlight-tile span {
  font-size: 0.67rem;
  color: #7f93a8;
}

.poster-highlight-tile strong {
  font-size: 0.92rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #f1f5f9;
}

.poster-highlight-tile strong.is-up {
  color: #f87171;
}

.poster-highlight-tile strong.is-down {
  color: #4ade80;
}

.poster-highlight-tile small {
  font-size: 0.64rem;
  color: #8fa3bb;
  line-height: 1.35;
}

.poster-section {
  padding: 0.8rem 0.85rem;
  margin-bottom: 0.85rem;
  background: rgb(15 23 42 / 64%);
  border: 1px solid rgb(148 163 184 / 14%);
  border-radius: 10px;
}

.poster-section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
}

.poster-section-head h3 {
  margin: 0;
  font-size: 0.82rem;
  color: #e2e8f0;
}

.poster-section-head span {
  font-size: 0.7rem;
  color: #8fa3bb;
}

.poster-bars {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 0.3rem;
  align-items: end;
}

.poster-bar-col {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  align-items: center;
}

.bar-num {
  min-height: 12px;
  font-size: 0.6rem;
  font-variant-numeric: tabular-nums;
}

.bar-track {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  overflow: hidden;
  width: 100%;
  height: 44px;
  background: rgb(255 255 255 / 4%);
  border-radius: 4px;
}

.bar-fill {
  width: 100%;
  border-radius: 3px 3px 0 0;
}

.bar-fill.is-up {
  background: linear-gradient(180deg, #f87171, rgb(248 113 113 / 45%));
}

.bar-fill.is-down {
  background: linear-gradient(180deg, #4ade80, rgb(74 222 128 / 45%));
}

.bar-fill.is-best-bar {
  background: linear-gradient(180deg, #fca5a5 0%, #f87171 42%, rgb(248 113 113 / 52%) 100%);
}

.bar-num.is-best-num {
  font-weight: 700;
}

.bar-label {
  font-size: 0.64rem;
  color: #94a3b8;
}

.bar-label.is-best-label {
  font-weight: 600;
  color: #e2e8f0;
}

.poster-daily-bars {
  display: flex;
  align-items: flex-end;
  padding: 0 2px;
  height: 42px;
  background: rgb(255 255 255 / 3%);
  border-radius: 6px;
  gap: 3px;
}

.poster-daily-col {
  display: flex;
  flex: 1;
  align-items: flex-end;
  height: 100%;
}

.daily-bar-fill {
  width: 100%;
  border-radius: 2px 2px 0 0;
}

.daily-bar-fill.is-up {
  background: #f87171;
}

.daily-bar-fill.is-down {
  background: #4ade80;
}

.poster-daily-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 0.3rem;
  font-size: 0.64rem;
  color: #7f93a8;
}

.poster-strategies {
  display: grid;
  gap: 0.4rem;
}

.poster-strategy-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.28rem 0;
  font-size: 0.78rem;
  gap: 0.6rem;
  border-bottom: 1px dashed rgb(148 163 184 / 12%);
}

.poster-strategy-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.poster-strategy-left {
  display: flex;
  gap: 0.42rem;
  align-items: center;
  min-width: 0;
}

.poster-strategy-left i {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.poster-strategy-left strong {
  line-height: 1.2;
}

.poster-strategy-left small {
  font-size: 0.7rem;
  line-height: 1.2;
  color: #8fa3bb;
}

.strategy-mvp-tag {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 3px 6px;
  font-size: 0.62rem;
  color: #f6d586;
  background: rgb(245 196 81 / 14%);
  border: 1px solid rgb(245 196 81 / 38%);
  border-radius: 4px;
  font-weight: 700;
  line-height: 1;
}

.poster-strategy-right {
  display: flex;
  gap: 0.32rem;
  align-items: center;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.poster-strategy-right .sep {
  color: #475569;
}

.poster-strategy-right .muted-val {
  font-weight: 500;
  color: #94a3b8;
}

.poster-target-section .target-pct {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #7dd3fc;
}

.target-progress-track {
  overflow: hidden;
  height: 8px;
  background: rgb(255 255 255 / 7%);
  border-radius: 999px;
}

.target-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #38bdf8, #2dd4bf);
  border-radius: 999px;
}

.target-amount-note {
  display: flex;
  justify-content: space-between;
  margin-top: 0.42rem;
  font-size: 0.7rem;
  color: #8fa3bb;
}

.poster-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 0.25rem;
  font-size: 0.7rem;
  color: #64748b;
  gap: 0.6rem;
}

.poster-day-bars {
  display: grid;
  gap: 0.35rem;
  align-items: end;
}

.poster-day-col {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  align-items: center;
}

.day-num {
  min-height: 13px;
  font-size: 0.6rem;
  font-variant-numeric: tabular-nums;
}

.day-track {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  overflow: hidden;
  width: 100%;
  height: 44px;
  background: rgb(255 255 255 / 4%);
  border-radius: 5px;
}

.day-fill {
  width: 100%;
  border-radius: 3px 3px 0 0;
}

.day-fill.is-up {
  background: linear-gradient(180deg, #f87171, rgb(248 113 113 / 45%));
}

.day-fill.is-down {
  background: linear-gradient(180deg, #4ade80, rgb(74 222 128 / 45%));
}

.day-fill.is-today-bar.is-up {
  background: linear-gradient(180deg, #fca5a5 0%, #f87171 50%, rgb(248 113 113 / 62%) 100%);
}

.day-fill.is-today-bar.is-down {
  background: linear-gradient(180deg, #86efac 0%, #4ade80 50%, rgb(74 222 128 / 62%) 100%);
}

.day-label {
  font-size: 0.62rem;
  font-variant-numeric: tabular-nums;
  color: #8fa3bb;
}

.poster-day-col.is-today-col .day-num,
.poster-day-col.is-today-col .day-label {
  font-weight: 700;
  color: #f8fafc;
}

.overview-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
}

.overview-kicker-row {
  display: flex;
  gap: 0.55rem;
  align-items: center;
  margin-bottom: 0.45rem;
}

.overview-kicker {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #38bdf8;
}

.overview-brand-pill {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 4px 8px;
  font-size: 0.64rem;
  color: #94a3b8;
  background: rgb(255 255 255 / 6%);
  border: 1px solid rgb(148 163 184 / 20%);
  border-radius: 999px;
  line-height: 1;
}

.overview-card-header h2 {
  margin: 0 0 0.28rem;
  font-size: 1.55rem;
  line-height: 1.15;
  color: #f8fafc;
  letter-spacing: -0.02em;
}

.overview-card-header p {
  margin: 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.overview-range-meta {
  flex-shrink: 0;
  text-align: right;
}

.overview-range-meta span {
  display: block;
  margin-bottom: 0.2rem;
  font-size: 0.66rem;
  color: #8fa3bb;
}

.overview-range-meta strong {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  color: #e2e8f0;
}

.overview-divider-rule {
  margin: 1rem 0 0.9rem;
  height: 3px;
  background: linear-gradient(90deg, #38bdf8 0 24%, rgb(148 163 184 / 22%) 24% 100%);
  border-radius: 999px;
}

.overview-table {
  overflow: hidden;
  background: rgb(15 23 42 / 72%);
  border: 1px solid rgb(148 163 184 / 18%);
  border-radius: 10px;
}

.overview-table-row {
  display: grid;
  grid-template-columns: 1.45fr repeat(4, minmax(0, 1fr));
  align-items: center;
  min-height: 40px;
  border-top: 1px solid rgb(148 163 184 / 12%);
}

.overview-table.has-range .overview-table-row {
  grid-template-columns: 1.45fr repeat(5, minmax(0, 1fr));
}

.overview-table-row:first-child {
  border-top: 0;
}

.overview-table-row > span,
.overview-table-row > strong,
.overview-name {
  padding: 0 0.62rem;
  line-height: 1.2;
}

.overview-table-row > strong,
.overview-table-head span:not(:first-child) {
  text-align: right;
}

.overview-table-row > strong {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.overview-table-head {
  min-height: 34px;
  font-size: 0.7rem;
  color: #8fa3bb;
  background: rgb(255 255 255 / 4%);
}

.overview-table-row.is-account {
  background: rgb(56 189 248 / 10%);
}

.overview-name {
  display: flex;
  gap: 0.45rem;
  align-items: center;
  min-width: 0;
}

.overview-name i {
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.overview-name strong {
  overflow: hidden;
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #f1f5f9;
  line-height: 1.2;
}

.overview-footer {
  margin-top: 0.9rem;
}

.recap-poster.is-overview-light {
  color: #17212b;
  background: #f6f7f4;
  border-color: #dbe2df;
}

.recap-poster.is-overview-light .poster-top-rule {
  background: linear-gradient(90deg, #168d86, #20aaa1, #6fc7be);
}

.recap-poster.is-overview-light .overview-kicker {
  color: #168d86;
}

.recap-poster.is-overview-light .overview-brand-pill {
  color: #5b6873;
  background: #edf2ef;
  border-color: #dbe2df;
}

.recap-poster.is-overview-light .overview-card-header h2 {
  color: #17212b;
}

.recap-poster.is-overview-light .overview-card-header p,
.recap-poster.is-overview-light .overview-range-meta span,
.recap-poster.is-overview-light .overview-footer {
  color: #64707b;
}

.recap-poster.is-overview-light .overview-range-meta strong {
  color: #26313a;
}

.recap-poster.is-overview-light .overview-divider-rule {
  background: linear-gradient(90deg, #20aaa1 0 24%, #dce3df 24% 100%);
}

.recap-poster.is-overview-light .overview-table {
  background: #fff;
  border-color: #dbe2df;
}

.recap-poster.is-overview-light .overview-table-row {
  border-top-color: #e7ebe9;
}

.recap-poster.is-overview-light .overview-table-head {
  color: #7a858e;
  background: #edf2ef;
}

.recap-poster.is-overview-light .overview-table-row.is-account {
  background: #eef8f6;
}

.recap-poster.is-overview-light .overview-name strong {
  color: #25313b;
}

.recap-poster.is-overview-light .is-up {
  color: #d54d57;
}

.recap-poster.is-overview-light .is-down {
  color: #168d86;
}

.recap-poster.is-overview-light .is-neutral {
  color: #69747d;
}

.recap-modal-fade-enter-active,
.recap-modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.recap-modal-fade-enter-from,
.recap-modal-fade-leave-to {
  opacity: 0;
}
</style>

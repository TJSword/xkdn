<template>
  <div class="page-wrapper strategy-watch-page">
    <main class="main-container">
      <header class="page-header">
        <router-link v-if="userStore.isLoggedIn" to="/home" class="back-button">← 返回主页</router-link>
        <h1 class="main-title"><FeaturePageIcon type="strategy-watch" />策略全景</h1>
        <p class="subtitle">展开观察主力策略与观察池的当日走势，支持分时对比与策略相关性分析。</p>
      </header>

      <SegmentedTabs
        v-model="activeTab"
        class="view-tabs-bar"
        :items="tabItems"
        align="center"
        accent="#e5be73"
        aria-label="策略全景视图切换"
      />

      <!-- Tab 1：全部卡片 -->
      <section v-show="activeTab === 'cards'" class="cards-wall-section" aria-label="全部策略当日走势">
        <div class="card-group-block">
          <div class="group-head">
            <h2 class="group-title">
              <span class="group-bar" aria-hidden="true"></span>
              站内主力
              <span class="group-count">{{ coreStrategies.length }}</span>
            </h2>
          </div>

          <div class="strategy-card-grid">
            <article
              v-for="card in coreStrategies"
              :key="card.id"
              :class="[
                'nav-watch-card',
                {
                  'is-loading': isCardPrimaryLoading(card),
                  'is-syncing': isRealtimeSyncing && !isCardPrimaryLoading(card)
                }
              ]"
              :style="{ '--accent-color': card.color }"
              :aria-busy="isCardPrimaryLoading(card)"
              role="button"
              tabindex="0"
              @click="openDetailModal(card.id)"
              @keydown.enter="openDetailModal(card.id)"
              @keydown.space.prevent="openDetailModal(card.id)"
            >
              <div class="card-top-row">
                <span class="card-name-wrap">
                  <i class="card-dot" aria-hidden="true"></i>
                  <strong>{{ card.name }}</strong>
                </span>
                <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-time" aria-hidden="true"></span>
                <span v-else :class="['card-time', { 'is-discipline': card.isDisciplineCash, 'is-syncing': isRealtimeSyncing }]">
                  <i v-if="isRealtimeSyncing" class="sync-pulse-dot" aria-hidden="true"></i>
                  {{ formatCardTime(card) }}
                </span>
              </div>

              <div class="card-value-row">
                <span>当日涨幅</span>
                <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-value" aria-hidden="true"></span>
                <strong v-else :class="toneClass(card.todayReturn)">{{ formatSignedPct(card.todayReturn) }}</strong>
              </div>

              <div class="card-spark-box">
                <div v-if="isCardPrimaryLoading(card)" class="spark-skeleton" aria-hidden="true">
                  <svg viewBox="0 0 360 60" preserveAspectRatio="none" aria-hidden="true">
                    <line class="spark-skeleton-line" x1="0" x2="360" y1="30" y2="30" />
                    <path
                      class="spark-skeleton-wave"
                      d="M0,34 C45,22 90,42 135,28 C180,14 225,38 270,26 C315,18 338,32 360,24"
                    />
                  </svg>
                  <span class="spark-scan-beam"></span>
                </div>
                <svg
                  v-else-if="cardSparklines[card.id]?.intraday"
                  class="spark-svg-reveal"
                  viewBox="0 0 360 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient :id="`spark-grad-${card.id}`" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" :stop-color="card.color" stop-opacity="0.34" />
                      <stop offset="72%" :stop-color="card.color" stop-opacity="0.06" />
                      <stop offset="100%" :stop-color="card.color" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <line
                    class="spark-zero-line"
                    x1="0"
                    x2="360"
                    :y1="cardSparklines[card.id]?.intraday?.zeroY"
                    :y2="cardSparklines[card.id]?.intraday?.zeroY"
                  />
                  <path
                    class="spark-area-fade"
                    :fill="`url(#spark-grad-${card.id})`"
                    :d="cardSparklines[card.id]?.intraday?.areaPath"
                  />
                  <path
                    class="spark-line-glow"
                    :stroke="card.color"
                    :d="cardSparklines[card.id]?.intraday?.linePath"
                  />
                  <path
                    class="spark-line-main"
                    :stroke="card.color"
                    :d="cardSparklines[card.id]?.intraday?.linePath"
                  />
                </svg>
                <div v-else class="spark-empty">
                  {{ card.isDisciplineCash ? '纪律空仓' : userStore.isLoggedIn ? '暂无当日分时' : '登录后同步分时' }}
                </div>
                <span
                  v-if="!isCardPrimaryLoading(card) && cardSparklines[card.id]?.intraday"
                  class="sparkline-live-beacon is-beacon-enter"
                  :style="getSparkBeaconStyle(cardSparklines[card.id]?.intraday)"
                  aria-hidden="true"
                ></span>
              </div>

              <div class="card-return-grid">
                <span>
                  <em>本月</em>
                  <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-metric" aria-hidden="true"></span>
                  <strong v-else :class="toneClass(card.monthReturn)">{{ formatSignedPct(card.monthReturn) }}</strong>
                </span>
                <span>
                  <em>今年</em>
                  <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-metric" aria-hidden="true"></span>
                  <strong v-else :class="toneClass(card.yearReturn)">{{ formatSignedPct(card.yearReturn) }}</strong>
                </span>
                <span>
                  <em>近1年</em>
                  <span
                    v-if="isCardHistoryMetricsLoading(card) && card.oneYearReturn === null"
                    class="sk-pill sk-metric"
                    aria-hidden="true"
                  ></span>
                  <strong v-else :class="toneClass(card.oneYearReturn)">{{ formatSignedPct(card.oneYearReturn) }}</strong>
                </span>
                <span>
                  <em>当前回撤</em>
                  <span
                    v-if="isCardHistoryMetricsLoading(card) && card.currentDrawdown === null && card.isNewHigh === null"
                    class="sk-pill sk-metric"
                    aria-hidden="true"
                  ></span>
                  <strong v-else :class="card.isNewHigh === true ? 'tone-gold' : card.currentDrawdown !== null ? 'tone-down' : 'tone-flat'">
                    {{ card.isNewHigh === true ? '创新高' : formatDrawdownPct(card.currentDrawdown) }}
                  </strong>
                </span>
              </div>
            </article>
          </div>
        </div>

        <div class="card-group-block">
          <div class="group-head">
            <h2 class="group-title">
              <span class="group-bar is-watch" aria-hidden="true"></span>
              观察池
              <span class="group-count">{{ watchOnlyStrategies.length }}</span>
            </h2>
          </div>

          <div class="strategy-card-grid">
            <article
              v-for="card in watchOnlyStrategies"
              :key="card.id"
              :class="[
                'nav-watch-card',
                {
                  'is-loading': isCardPrimaryLoading(card),
                  'is-syncing': isRealtimeSyncing && !isCardPrimaryLoading(card)
                }
              ]"
              :style="{ '--accent-color': card.color }"
              :aria-busy="isCardPrimaryLoading(card)"
              role="button"
              tabindex="0"
              @click="openDetailModal(card.id)"
              @keydown.enter="openDetailModal(card.id)"
              @keydown.space.prevent="openDetailModal(card.id)"
            >
              <div class="card-top-row">
                <span class="card-name-wrap">
                  <i class="card-dot" aria-hidden="true"></i>
                  <strong>{{ card.name }}</strong>
                </span>
                <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-time" aria-hidden="true"></span>
                <span v-else :class="['card-time', { 'is-syncing': isRealtimeSyncing }]">
                  <i v-if="isRealtimeSyncing" class="sync-pulse-dot" aria-hidden="true"></i>
                  {{ formatCardTime(card) }}
                </span>
              </div>

              <div class="card-value-row">
                <span>{{ card.isRealtimeLoaded ? '当日涨幅' : '最新日涨跌' }}</span>
                <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-value" aria-hidden="true"></span>
                <strong v-else :class="toneClass(card.todayReturn)">{{ formatSignedPct(card.todayReturn) }}</strong>
              </div>

              <div class="card-spark-box">
                <div v-if="isCardPrimaryLoading(card)" class="spark-skeleton" aria-hidden="true">
                  <svg viewBox="0 0 360 60" preserveAspectRatio="none" aria-hidden="true">
                    <line class="spark-skeleton-line" x1="0" x2="360" y1="30" y2="30" />
                    <path
                      class="spark-skeleton-wave"
                      d="M0,34 C45,22 90,42 135,28 C180,14 225,38 270,26 C315,18 338,32 360,24"
                    />
                  </svg>
                  <span class="spark-scan-beam"></span>
                </div>
                <svg
                  v-else-if="cardSparklines[card.id]?.intraday"
                  class="spark-svg-reveal"
                  viewBox="0 0 360 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient :id="`spark-grad-${card.id}`" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" :stop-color="card.color" stop-opacity="0.34" />
                      <stop offset="72%" :stop-color="card.color" stop-opacity="0.06" />
                      <stop offset="100%" :stop-color="card.color" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <line
                    class="spark-zero-line"
                    x1="0"
                    x2="360"
                    :y1="cardSparklines[card.id]?.intraday?.zeroY"
                    :y2="cardSparklines[card.id]?.intraday?.zeroY"
                  />
                  <path
                    class="spark-area-fade"
                    :fill="`url(#spark-grad-${card.id})`"
                    :d="cardSparklines[card.id]?.intraday?.areaPath"
                  />
                  <path
                    class="spark-line-glow"
                    :stroke="card.color"
                    :d="cardSparklines[card.id]?.intraday?.linePath"
                  />
                  <path
                    class="spark-line-main"
                    :stroke="card.color"
                    :d="cardSparklines[card.id]?.intraday?.linePath"
                  />
                </svg>
                <svg
                  v-else-if="cardSparklines[card.id]?.history"
                  class="spark-svg-reveal"
                  viewBox="0 0 360 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient :id="`spark-hist-${card.id}`" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" :stop-color="card.color" stop-opacity="0.28" />
                      <stop offset="100%" :stop-color="card.color" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    class="spark-area-fade"
                    :fill="`url(#spark-hist-${card.id})`"
                    :d="cardSparklines[card.id]?.history?.areaPath"
                  />
                  <path
                    class="spark-line-glow"
                    :stroke="card.color"
                    :d="cardSparklines[card.id]?.history?.linePath"
                  />
                  <path
                    class="spark-line-main"
                    :stroke="card.color"
                    :d="cardSparklines[card.id]?.history?.linePath"
                  />
                </svg>
                <div v-else class="spark-empty">暂无分时数据</div>
                <span
                  v-if="!isCardPrimaryLoading(card) && cardSparklines[card.id]?.intraday"
                  class="sparkline-live-beacon is-beacon-enter"
                  :style="getSparkBeaconStyle(cardSparklines[card.id]?.intraday)"
                  aria-hidden="true"
                ></span>
              </div>

              <div class="card-return-grid">
                <span>
                  <em>本月</em>
                  <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-metric" aria-hidden="true"></span>
                  <strong v-else :class="toneClass(card.monthReturn)">{{ formatSignedPct(card.monthReturn) }}</strong>
                </span>
                <span>
                  <em>今年</em>
                  <span v-if="isCardPrimaryLoading(card)" class="sk-pill sk-metric" aria-hidden="true"></span>
                  <strong v-else :class="toneClass(card.yearReturn)">{{ formatSignedPct(card.yearReturn) }}</strong>
                </span>
                <span>
                  <em>近1年</em>
                  <span
                    v-if="isCardHistoryMetricsLoading(card) && card.oneYearReturn === null"
                    class="sk-pill sk-metric"
                    aria-hidden="true"
                  ></span>
                  <strong v-else :class="toneClass(card.oneYearReturn)">{{ formatSignedPct(card.oneYearReturn) }}</strong>
                </span>
                <span>
                  <em>当前回撤</em>
                  <span
                    v-if="isCardHistoryMetricsLoading(card) && card.currentDrawdown === null && card.isNewHigh === null"
                    class="sk-pill sk-metric"
                    aria-hidden="true"
                  ></span>
                  <strong v-else :class="card.isNewHigh === true ? 'tone-gold' : card.currentDrawdown !== null ? 'tone-down' : 'tone-flat'">
                    {{ card.isNewHigh === true ? '创新高' : formatDrawdownPct(card.currentDrawdown) }}
                  </strong>
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Tab 2：分时对比 -->
      <section v-show="activeTab === 'compare'" class="content-card">
        <div class="card-header-row">
          <div>
            <h2 class="card-title">分时对比</h2>
            <p class="card-desc">勾选需要对比的策略，在同一条 0% 基准线上观察当日分时走势。</p>
          </div>
          <label class="toggle-chip">
            <input v-model="showEqualWeightLine" type="checkbox" />
            <span class="toggle-dash" aria-hidden="true"></span>
            <span>叠加已选等权合成线</span>
          </label>
        </div>

        <div class="selector-groups">
          <div class="selector-group">
            <span class="selector-label">主力策略</span>
            <div class="chip-list">
              <button
                v-for="card in coreStrategies"
                :key="card.id"
                type="button"
                :class="['series-chip', { 'is-active': selectedRaceIds.includes(card.id) }]"
                :style="{ '--chip-color': card.color }"
                :disabled="card.intradayReturns.length < 2"
                @click="toggleRaceId(card.id)"
              >
                <i class="chip-dot"></i>
                <span>{{ card.shortName }}</span>
                <em :class="toneClass(card.todayReturn)">{{ formatSignedPct(card.todayReturn) }}</em>
              </button>
            </div>
          </div>

          <div class="selector-group">
            <span class="selector-label">观察池</span>
            <div class="chip-list">
              <button
                v-for="card in watchOnlyStrategies"
                :key="card.id"
                type="button"
                :class="['series-chip', { 'is-active': selectedRaceIds.includes(card.id) }]"
                :style="{ '--chip-color': card.color }"
                :disabled="card.intradayReturns.length < 2"
                @click="toggleRaceId(card.id)"
              >
                <i class="chip-dot"></i>
                <span>{{ card.name }}</span>
                <em :class="toneClass(card.todayReturn)">{{ formatSignedPct(card.todayReturn) }}</em>
              </button>
            </div>
          </div>
        </div>

        <StrategyLoading
          v-if="isCompareLoading"
          mode="panel"
          icon-type="strategy-watch"
          title="正在同步盘中分时"
          description="拉取主力与观察池分钟行情，请稍候"
        />
        <v-chart v-else-if="hasAnyCompareSeries" class="race-chart" :option="intradayRaceOption" autoresize />
        <div v-else class="empty-chart-box">当前暂无可对比的当日分时数据（登录后可自动同步站内主力策略）。</div>
      </section>

      <!-- Tab 3：策略相关性 -->
      <section v-show="activeTab === 'correlation'" class="content-card">
        <div class="corr-selector-panel">
          <div class="corr-selector-head">
            <span class="corr-selector-title">对比策略</span>
            <small class="corr-selected-hint">
              已选 {{ selectedCorrStrategies.length }} / {{ strategies.length }}（至少选 2 个）
            </small>
            <button
              v-if="!allCorrSelected"
              type="button"
              class="corr-select-all-btn"
              @click="selectAllCorrIds"
            >
              全选
            </button>
          </div>

          <div class="selector-groups">
            <div class="selector-group">
              <span class="selector-label">主力策略</span>
              <div class="chip-list">
                <button
                  v-for="card in coreStrategies"
                  :key="`corr-chip-${card.id}`"
                  type="button"
                  :class="['series-chip', { 'is-active': selectedCorrIds.includes(card.id) }]"
                  :style="{ '--chip-color': card.color }"
                  @click="toggleCorrId(card.id)"
                >
                  <i class="chip-dot"></i>
                  <span>{{ card.shortName }}</span>
                </button>
              </div>
            </div>

            <div class="selector-group">
              <span class="selector-label">观察池</span>
              <div class="chip-list">
                <button
                  v-for="card in watchOnlyStrategies"
                  :key="`corr-chip-${card.id}`"
                  type="button"
                  :class="['series-chip', { 'is-active': selectedCorrIds.includes(card.id) }]"
                  :style="{ '--chip-color': card.color }"
                  @click="toggleCorrId(card.id)"
                >
                  <i class="chip-dot"></i>
                  <span>{{ card.name }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="corr-toolbar">
          <div class="corr-controls-left">
            <div class="corr-preset-group" role="group" aria-label="相关性快捷时间">
              <button
                v-for="preset in CORRELATION_PRESETS"
                :key="preset"
                type="button"
                :class="['preset-btn', { 'is-active': activeCorrPreset === preset }]"
                @click="applyCorrPreset(preset)"
              >
                {{ preset }}
              </button>
            </div>

            <div class="corr-freq-group" role="group" aria-label="收益率频率">
              <button
                v-for="freq in CORRELATION_FREQUENCIES"
                :key="freq.key"
                type="button"
                :class="['preset-btn', { 'is-active': activeCorrFreq === freq.key }]"
                @click="activeCorrFreq = freq.key"
              >
                {{ freq.label }}
              </button>
            </div>
          </div>

          <div class="corr-date-group">
            <input
              v-model="corrStartDate"
              type="date"
              class="date-input"
              :min="dateBounds.minDate"
              :max="corrEndDate || dateBounds.maxDate"
              aria-label="开始日期"
              @change="handleCustomDateChange"
            />
            <span class="date-sep">至</span>
            <input
              v-model="corrEndDate"
              type="date"
              class="date-input"
              :min="corrStartDate || dateBounds.minDate"
              :max="dateBounds.maxDate"
              aria-label="结束日期"
              @change="handleCustomDateChange"
            />
            <span class="sample-count">
              共 {{ correlationResult.sampleCount }} {{ corrSampleUnit }}<template v-if="correlationResult.sampleCount < 3">（需至少 3 期）</template>
            </span>
          </div>
        </div>

        <div class="corr-scale-bar">
          <span>-1.0</span>
          <i class="corr-scale-gradient" aria-hidden="true"></i>
          <span>0</span>
          <i class="corr-scale-gradient is-pos" aria-hidden="true"></i>
          <span>+1.0</span>
        </div>

        <StrategyLoading
          v-if="isCorrelationLoading"
          mode="panel"
          icon-type="strategy-watch"
          title="正在计算相关性矩阵"
          description="同步各策略历史净值序列，请稍候"
        />
        <div v-else class="table-scroll">
          <table class="corr-table">
            <thead>
              <tr>
                <th class="sticky-col">策略</th>
                <th v-for="col in selectedCorrStrategies" :key="`col-${col.id}`">
                  <span class="corr-col-head">
                    <i class="mini-dot" :style="{ backgroundColor: col.color }"></i>
                    <span>{{ col.shortName }}</span>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in selectedCorrStrategies" :key="`row-${row.id}`">
                <th class="sticky-col corr-row-head">
                  <i class="mini-dot" :style="{ backgroundColor: row.color }"></i>
                  <span>{{ row.name }}</span>
                </th>
                <td
                  v-for="col in selectedCorrStrategies"
                  :key="`${row.id}-${col.id}`"
                  :class="['corr-cell', { 'is-diag': row.id === col.id }]"
                  :style="getCorrCellStyle(correlationResult.matrix[row.id]?.[col.id] ?? null, row.id === col.id)"
                  :title="`${row.name} × ${col.name}: ${formatCorrValue(correlationResult.matrix[row.id]?.[col.id] ?? null)}`"
                >
                  {{ formatCorrValue(correlationResult.matrix[row.id]?.[col.id] ?? null) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <!-- 策略详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      width="min(940px, 94vw)"
      align-center
      append-to-body
      destroy-on-close
      class="watch-detail-dialog"
    >
      <template #header>
        <div v-if="detailCard" class="detail-dialog-header">
          <div class="detail-title-group">
            <span class="detail-color-dot" :style="{ backgroundColor: detailCard.color }"></span>
            <h3>{{ detailCard.name }}</h3>
            <span :class="['detail-updated-time', { 'is-discipline': detailCard.isDisciplineCash }]">
              {{ detailCard.isDisciplineCash ? '纪律空仓' : `更新于 ${formatCardTime(detailCard)}` }}
            </span>
          </div>

          <div class="detail-header-right">
            <strong :class="['detail-today-val', toneClass(detailPeriodSeries?.periodReturn ?? detailCard.todayReturn)]">
              {{ formatSignedPct(detailPeriodSeries?.periodReturn ?? detailCard.todayReturn) }}
            </strong>
            <div class="detail-nav-btns">
              <button type="button" class="nav-step-btn" @click="stepDetail(-1)">← 上一个</button>
              <button type="button" class="nav-step-btn" @click="stepDetail(1)">下一个 →</button>
            </div>
          </div>
        </div>
      </template>

      <div v-if="detailCard && detailPeriodSeries" class="detail-body">
        <!-- 观察策略：分维度 Tab 展示 -->
        <template v-if="detailCard.kind === 'watch'">
          <SegmentedTabs
            v-model="detailActiveTab"
            class="detail-modal-tabs"
            :items="watchDetailTabItems"
            align="center"
            accent="#e5be73"
            aria-label="观察策略详情维度切换"
          />

          <div class="detail-scroll-area">
            <!-- Tab 1：走势与持仓 -->
            <div v-if="detailActiveTab === 'overview'" class="detail-tab-panel">
            <div class="detail-period-toolbar">
              <div class="detail-period-info">
                <strong>{{ detailPeriodSeries.label }}走势</strong>
                <small class="mono-cell">{{ detailPeriodSeries.rangeText }}</small>
              </div>
              <div class="corr-preset-group" role="group" aria-label="走势周期">
                <button
                  v-for="item in DETAIL_CHART_PERIODS"
                  :key="item.key"
                  type="button"
                  :class="['preset-btn', { 'is-active': detailPeriod === item.key }]"
                  @click="detailPeriod = item.key"
                >
                  {{ item.label }}
                </button>
              </div>
            </div>

            <div class="detail-chart-meta">
              <span class="mono-cell">
                区间收益 <em :class="toneClass(detailPeriodSeries.periodReturn)">{{ formatSignedPct(detailPeriodSeries.periodReturn) }}</em>
              </span>
              <span class="mono-cell">
                最低 <em :class="toneClass(detailPeriodSeries.low)">{{ formatSignedPct(detailPeriodSeries.low) }}</em>
                · 最高 <em :class="toneClass(detailPeriodSeries.high)">{{ formatSignedPct(detailPeriodSeries.high) }}</em>
                <template v-if="detailPeriodSeries.maxDrawdown !== null">
                  · 最大回撤 <em class="tone-down">{{ detailPeriodSeries.maxDrawdown.toFixed(2) }}%</em>
                </template>
              </span>
            </div>

            <v-chart v-if="detailPeriodSeries.hasData" class="detail-chart" :option="detailChartOption" autoresize />
            <div v-else class="empty-chart-box is-modal">当前周期暂无可展示的数据。</div>

            <div v-if="detailPeriod === 'day'" class="trend-stats-grid">
              <div class="core-stat-box">
                <span>本月</span>
                <strong :class="['mono-cell', toneClass(detailCard.monthReturn)]">{{ formatSignedPct(detailCard.monthReturn) }}</strong>
              </div>
              <div class="core-stat-box">
                <span>今年</span>
                <strong :class="['mono-cell', toneClass(detailCard.yearReturn)]">{{ formatSignedPct(detailCard.yearReturn) }}</strong>
              </div>
              <div class="core-stat-box">
                <span>近1年</span>
                <strong :class="['mono-cell', toneClass(detailCard.oneYearReturn)]">{{ formatSignedPct(detailCard.oneYearReturn) }}</strong>
              </div>
              <div class="core-stat-box">
                <span>当前回撤</span>
                <strong :class="['mono-cell', detailCard.isNewHigh === true ? 'tone-gold' : detailCard.currentDrawdown !== null ? 'tone-down' : 'tone-flat']">
                  {{ detailCard.isNewHigh === true ? '创新高' : formatDrawdownPct(detailCard.currentDrawdown) }}
                </strong>
              </div>
            </div>
            <div v-else-if="watchFullStats" class="trend-stats-grid is-five">
              <div class="core-stat-box">
                <span>累计收益</span>
                <strong class="mono-cell tone-gold">{{ watchFullStats.totalReturn }}%</strong>
              </div>
              <div class="core-stat-box">
                <span>年化收益</span>
                <strong :class="['mono-cell', toneClass(Number(watchFullStats.annualizedReturn))]">{{ watchFullStats.annualizedReturn }}%</strong>
              </div>
              <div class="core-stat-box">
                <span>波动率</span>
                <strong class="mono-cell">{{ watchFullStats.volatility }}%</strong>
              </div>
              <div class="core-stat-box">
                <span>夏普比率</span>
                <strong class="mono-cell">{{ watchFullStats.sharpe }}</strong>
              </div>
              <div class="core-stat-box">
                <span>历史最大回撤</span>
                <strong class="mono-cell tone-down">{{ watchFullStats.maxDrawdown }}%</strong>
              </div>
            </div>

            <div class="holdings-section-head">
              <strong>当前持仓（{{ detailCard.holdings.length }} 只）</strong>
              <span v-if="detailCard.ruleSummary" class="holdings-rule-hint">{{ detailCard.ruleSummary }}</span>
            </div>

            <div v-if="detailCard.holdings.length" class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>代码</th>
                    <th>股票名称</th>
                    <th>权重</th>
                    <template v-if="detailCard.hasLiveHoldingQuotes">
                      <th>现价 / 止盈价</th>
                      <th>当日涨跌</th>
                    </template>
                    <th v-if="detailCard.holdingExtraMetric">
                      {{ getHoldingExtraMetricLabel(detailCard.holdingExtraMetric) }}
                    </th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in detailCard.holdings"
                    :key="`${detailCard.id}-${row.takeProfitTriggered ? 'tp-' : ''}${row.code}`"
                    :class="{ 'is-take-profit': row.takeProfitTriggered === true }"
                  >
                    <td class="mono-cell code-cell">{{ row.code }}</td>
                    <td>
                      <span class="holding-name-cell">
                        <strong>{{ row.name }}</strong>
                        <em v-if="row.takeProfitTriggered" class="take-profit-badge">已止盈</em>
                      </span>
                    </td>
                    <td class="mono-cell">{{ row.weight.toFixed(1) }}%</td>
                    <template v-if="detailCard.hasLiveHoldingQuotes">
                      <td class="mono-cell">{{ formatPrice(row.currentPrice) }}</td>
                      <td
                        :class="[
                          'mono-cell',
                          'strong-num',
                          row.takeProfitTriggered ? 'take-profit-value' : toneClass(row.todayReturn)
                        ]"
                      >
                        {{ formatSignedPct(row.todayReturn) }}
                      </td>
                    </template>
                    <td v-if="detailCard.holdingExtraMetric" class="mono-cell">
                      {{ formatHoldingExtraMetric(row, detailCard.holdingExtraMetric) }}
                    </td>
                    <td>
                      <span v-if="row.takeProfitTriggered" class="role-tag is-tp">
                        已止盈{{ row.takeProfitTime ? ` ${row.takeProfitTime}` : '' }}
                      </span>
                      <span v-else class="role-tag">持有中</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="empty-chart-box is-modal">暂无当前持仓数据。</div>

            <section v-if="detailCard.rebalanceInfo" class="rebalance-summary-card">
              <div class="rebalance-summary-head">
                <div class="rebalance-title-wrap">
                  <strong>当日换仓</strong>
                  <span class="rebalance-date mono-cell">
                    {{ detailCard.rebalanceInfo.tradeDate }} {{ detailCard.rebalanceInfo.rebalanceTime }}
                  </span>
                </div>
                <span
                  v-if="detailCard.rebalanceInfo.phase === 'after-rebalance' && detailCard.rebalanceInfo.totalTurnoverPct !== null"
                  class="rebalance-meta mono-cell"
                >
                  换手 {{ detailCard.rebalanceInfo.totalTurnoverPct.toFixed(2) }}% · 滑点 {{ (detailCard.rebalanceInfo.slippageCostPct ?? 0).toFixed(3) }}%
                </span>
              </div>

              <div
                v-if="detailCard.rebalanceInfo.phase === 'after-rebalance' && (detailCard.rebalanceInfo.sold.length || detailCard.rebalanceInfo.bought.length)"
                class="rebalance-trades-grid"
              >
                <div class="rebalance-trade-column is-sell">
                  <div class="rebalance-col-head">
                    <h4 class="rebalance-col-title is-sell">↓ 当日调出</h4>
                    <span class="rebalance-col-count mono-cell">{{ detailCard.rebalanceInfo.sold.length }} 只</span>
                  </div>
                  <ul class="rebalance-trade-list">
                    <li
                      v-for="item in detailCard.rebalanceInfo.sold"
                      :key="`sell-${item.code}`"
                      class="rebalance-trade-item is-sell"
                    >
                      <div class="rebalance-item-main">
                        <strong class="rebalance-stock-name">{{ item.name }}</strong>
                        <span class="rebalance-stock-code mono-cell">{{ item.code }}</span>
                      </div>
                      <span class="trade-dir-badge is-sell">调出</span>
                    </li>
                    <li v-if="!detailCard.rebalanceInfo.sold.length" class="rebalance-item-empty">今日无调出</li>
                  </ul>
                </div>

                <div class="rebalance-trade-column is-buy">
                  <div class="rebalance-col-head">
                    <h4 class="rebalance-col-title is-buy">↑ 当日调入</h4>
                    <span class="rebalance-col-count mono-cell">{{ detailCard.rebalanceInfo.bought.length }} 只</span>
                  </div>
                  <ul class="rebalance-trade-list">
                    <li
                      v-for="item in detailCard.rebalanceInfo.bought"
                      :key="`buy-${item.code}`"
                      class="rebalance-trade-item is-buy"
                    >
                      <div class="rebalance-item-main">
                        <strong class="rebalance-stock-name">{{ item.name }}</strong>
                        <span class="rebalance-stock-code mono-cell">{{ item.code }}</span>
                      </div>
                      <span class="trade-dir-badge is-buy">调入</span>
                    </li>
                    <li v-if="!detailCard.rebalanceInfo.bought.length" class="rebalance-item-empty">今日无调入</li>
                  </ul>
                </div>
              </div>

              <p v-else-if="detailCard.rebalanceInfo.phase === 'after-rebalance'" class="rebalance-empty-text">
                今日 {{ detailCard.rebalanceInfo.rebalanceTime }} 已完成换仓检视，持仓未发生轮换（保持原持仓）。
              </p>
              <p
                v-else-if="detailCard.rebalanceInfo.isWeeklyStrategy && detailCard.rebalanceInfo.updatedMinute && detailCard.rebalanceInfo.updatedMinute >= detailCard.rebalanceInfo.rebalanceTime"
                class="rebalance-empty-text"
              >
                今日非周度调仓日，继续沿用既有持仓。
              </p>
              <p v-else class="rebalance-empty-text">
                待今日 {{ detailCard.rebalanceInfo.rebalanceTime }} 触发换仓检视，当前沿用上一交易日持仓。
              </p>
            </section>
          </div>

          <!-- Tab 2：月度收益 -->
          <div v-else-if="detailActiveTab === 'monthly'" class="detail-tab-panel">
            <div class="monthly-summary-grid">
              <div class="core-stat-box">
                <span>盈利 / 总月份</span>
                <strong class="mono-cell">{{ watchMonthlySummary.profitableMonths }} / {{ watchMonthlySummary.totalMonths }}</strong>
              </div>
              <div class="core-stat-box">
                <span>月度胜率</span>
                <strong class="mono-cell tone-gold">{{ watchMonthlySummary.winRate }}%</strong>
              </div>
              <div class="core-stat-box">
                <span>最佳单月</span>
                <strong class="mono-cell tone-up">
                  {{ watchMonthlyExtremes.best ? `${watchMonthlyExtremes.best.value}%` : '--' }}
                </strong>
                <small v-if="watchMonthlyExtremes.best" class="stat-sub mono-cell">{{ watchMonthlyExtremes.best.label }}</small>
              </div>
              <div class="core-stat-box">
                <span>最差单月</span>
                <strong class="mono-cell tone-down">
                  {{ watchMonthlyExtremes.worst ? `${watchMonthlyExtremes.worst.value}%` : '--' }}
                </strong>
                <small v-if="watchMonthlyExtremes.worst" class="stat-sub mono-cell">{{ watchMonthlyExtremes.worst.label }}</small>
              </div>
            </div>

            <div v-if="watchMonthlyRows.length" class="table-scroll">
              <table class="heatmap-table">
                <thead>
                  <tr>
                    <th class="sticky-year-col">年份</th>
                    <th v-for="month in MONTH_LABELS" :key="month">{{ month }}</th>
                    <th>年度</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in watchMonthlyRows" :key="row.year">
                    <td class="sticky-year-col year-col mono-cell">{{ row.year }}</td>
                    <td
                      v-for="(val, idx) in row.months"
                      :key="`${row.year}-${idx}`"
                      class="mono-cell"
                      :style="getHeatmapStyle(val)"
                    >
                      {{ val !== null ? `${val}%` : '--' }}
                    </td>
                    <td class="mono-cell year-total" :style="getHeatmapStyle(row.total)">{{ row.total }}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-else class="empty-chart-box is-modal">暂无月度收益数据。</div>
          </div>

          <!-- Tab 3：回撤与风险 -->
          <div v-else-if="detailActiveTab === 'risk'" class="detail-tab-panel">
            <div class="risk-summary-grid">
              <div class="risk-summary-box">
                <span>卡玛比率 (Calmar)</span>
                <strong class="mono-cell">{{ watchFullStats?.calmar ?? '--' }}</strong>
                <small>年化收益 / 最大回撤</small>
              </div>
              <div class="risk-summary-box">
                <span>索提诺比率</span>
                <strong class="mono-cell">{{ watchSortinoRatio }}</strong>
                <small>衡量下行风险调整收益</small>
              </div>
              <div class="risk-summary-box">
                <span>盈利 / 总月份</span>
                <strong class="mono-cell">{{ watchMonthlySummary.profitableMonths }} / {{ watchMonthlySummary.totalMonths }}</strong>
                <small>月度胜率：{{ watchMonthlySummary.winRate }}%</small>
              </div>
              <div class="risk-summary-box">
                <span>日盈亏比</span>
                <strong class="mono-cell">{{ watchProfitLossRatio }}</strong>
                <small>盈利日均涨幅 / 亏损日均跌幅</small>
              </div>
            </div>

            <section
              v-if="watchDrawdownAnalysis && watchDrawdownAnalysis.drawdowns.length"
              class="watch-drawdown-card"
            >
              <div class="drawdown-card-head">
                <div class="drawdown-title-wrap">
                  <h4 class="drawdown-card-title">历史回撤分析</h4>
                  <small class="mono-cell drawdown-card-range">{{ watchDrawdownAnalysis.rangeText }}</small>
                </div>
                <span class="mono-cell drawdown-card-summary">
                  历史最大回撤 <em class="tone-down">{{ watchDrawdownAnalysis.maxDrawdown }}%</em>
                  · 共 <strong>{{ watchDrawdownAnalysis.totalCount }}</strong> 次回撤
                </span>
              </div>

              <h5 class="drawdown-sub-title">回撤深度分布（频率统计）</h5>
              <div class="dd-distribution-grid">
                <div
                  v-for="item in watchDrawdownAnalysis.distribution"
                  :key="item.range"
                  class="dd-dist-cell"
                >
                  <span>{{ item.range }}</span>
                  <strong class="mono-cell" :style="{ opacity: item.count ? 1 : 0.45 }">{{ item.count }}</strong>
                  <small>次数</small>
                </div>
              </div>

              <h5 class="drawdown-sub-title is-detail">历史重大回撤明细（Top 10）</h5>
              <div class="table-scroll">
                <table class="data-table dd-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>开始日期</th>
                      <th>谷底日期</th>
                      <th>修复日期</th>
                      <th>最大回撤</th>
                      <th>回撤期(天)</th>
                      <th>修复期(天)</th>
                      <th>总持续(天)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="(row, index) in watchDrawdownAnalysis.drawdowns"
                      :key="`${row.startDate}-${row.troughDate}`"
                    >
                      <td class="mono-cell">{{ index + 1 }}</td>
                      <td class="mono-cell">{{ row.startDate }}</td>
                      <td class="mono-cell">{{ row.troughDate }}</td>
                      <td :class="['mono-cell', { 'is-unrecovered': row.endDate === '未修复' }]">
                        {{ row.endDate }}
                      </td>
                      <td class="mono-cell strong-num tone-down">{{ row.drawdown }}%</td>
                      <td class="mono-cell">{{ row.ddDays }}</td>
                      <td class="mono-cell">{{ row.fixDays }}</td>
                      <td class="mono-cell">{{ formatTotalDrawdownDays(row) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
            <div v-else class="empty-chart-box is-modal">暂无历史回撤数据。</div>
          </div>

          <!-- Tab 4：策略介绍 -->
          <div v-else class="detail-tab-panel">
            <div v-if="detailCard.intro" class="watch-intro-card">
              <p class="watch-intro-positioning">{{ detailCard.intro.positioning }}</p>

              <div class="watch-rule-pills">
                <span v-for="pill in detailCard.intro.rulePills" :key="pill" class="watch-rule-pill">
                  {{ pill }}
                </span>
              </div>

              <p class="watch-intro-profile">{{ detailCard.intro.profileSummary }}</p>

              <div class="watch-intro-more">
                <div class="intro-subblock">
                  <h4 class="intro-sub-title">核心逻辑</h4>
                  <ol class="intro-idea-list">
                    <li v-for="(idea, idx) in detailCard.intro.coreIdeas" :key="idea.title">
                      <span class="idea-index">{{ idx + 1 }}</span>
                      <div>
                        <strong>{{ idea.title }}</strong>
                        <p>{{ idea.detail }}</p>
                      </div>
                    </li>
                  </ol>
                </div>

                <div v-if="detailCard.intro.factorGroups?.length" class="intro-subblock">
                  <h4 class="intro-sub-title">选股维度</h4>
                  <div class="intro-factor-groups">
                    <div
                      v-for="fg in detailCard.intro.factorGroups"
                      :key="fg.group"
                      class="intro-factor-group"
                    >
                      <strong>{{ fg.group }}</strong>
                      <p class="intro-factor-summary">{{ fg.summary }}</p>
                    </div>
                  </div>
                </div>

                <div class="intro-subblock">
                  <h4 class="intro-sub-title">选股范围与排除条件</h4>
                  <p class="intro-universe">选股范围：{{ detailCard.intro.universe }}</p>
                  <p v-if="detailCard.intro.benchmark" class="intro-universe">参考基准：{{ detailCard.intro.benchmark }}</p>
                  <div class="intro-exclusion-list">
                    <span v-for="ex in detailCard.intro.exclusions" :key="ex" class="intro-exclusion-chip">
                      {{ ex }}
                    </span>
                  </div>
                </div>

                <div class="intro-subblock">
                  <h4 class="intro-sub-title">交易与仓位规则</h4>
                  <div class="intro-rule-table">
                    <div v-for="rule in detailCard.intro.tradingRules" :key="rule.label" class="intro-rule-row">
                      <span class="intro-rule-label">{{ rule.label }}</span>
                      <strong class="intro-rule-value">{{ rule.value }}</strong>
                      <span class="intro-rule-note">{{ rule.note }}</span>
                    </div>
                  </div>
                </div>

                <div class="intro-subblock">
                  <h4 class="intro-sub-title">风险与执行提示</h4>
                  <ul class="intro-risk-list">
                    <li v-for="note in detailCard.intro.riskNotes" :key="note">{{ note }}</li>
                  </ul>
                  <p class="intro-footnote">注：仅作策略思路与规则记录，不构成具体证券买卖或投资建议。</p>
                </div>
              </div>
            </div>

            <div v-else class="core-detail-info">
              <p class="core-desc">{{ detailCard.description }}</p>
              <p v-if="detailCard.ruleSummary" class="rule-line">运行规则：{{ detailCard.ruleSummary }}</p>
            </div>
          </div>
          </div>
        </template>

        <!-- 主力策略：保持简洁展示 -->
        <template v-else>
          <div class="detail-scroll-area">
            <div class="detail-tab-panel">
              <div class="detail-period-toolbar">
                <div class="detail-period-info">
                  <strong>{{ detailPeriodSeries.label }}走势</strong>
                  <small class="mono-cell">{{ detailPeriodSeries.rangeText }}</small>
                </div>
                <div class="corr-preset-group" role="group" aria-label="走势周期">
                  <button
                    v-for="item in DETAIL_CHART_PERIODS"
                    :key="item.key"
                    type="button"
                    :class="['preset-btn', { 'is-active': detailPeriod === item.key }]"
                    @click="detailPeriod = item.key"
                  >
                    {{ item.label }}
                  </button>
                </div>
              </div>

              <div class="detail-chart-meta">
                <span class="mono-cell">
                  区间收益 <em :class="toneClass(detailPeriodSeries.periodReturn)">{{ formatSignedPct(detailPeriodSeries.periodReturn) }}</em>
                </span>
                <span class="mono-cell">
                  最低 <em :class="toneClass(detailPeriodSeries.low)">{{ formatSignedPct(detailPeriodSeries.low) }}</em>
                  · 最高 <em :class="toneClass(detailPeriodSeries.high)">{{ formatSignedPct(detailPeriodSeries.high) }}</em>
                  <template v-if="detailPeriodSeries.maxDrawdown !== null">
                    · 最大回撤 <em class="tone-down">{{ detailPeriodSeries.maxDrawdown.toFixed(2) }}%</em>
                  </template>
                </span>
              </div>

              <v-chart v-if="detailPeriodSeries.hasData" class="detail-chart" :option="detailChartOption" autoresize />
              <div v-else class="empty-chart-box is-modal">当前周期暂无可展示的数据。</div>

              <div class="core-detail-info">
                <p class="core-desc">{{ detailCard.description }}</p>
                <div class="core-detail-stats">
                  <div class="core-stat-box">
                    <span>策略分类</span>
                    <strong>{{ detailCard.tag }}</strong>
                  </div>
                  <div class="core-stat-box">
                    <span>本月</span>
                    <strong :class="['mono-cell', toneClass(detailCard.monthReturn)]">
                      {{ formatSignedPct(detailCard.monthReturn) }}
                    </strong>
                  </div>
                  <div class="core-stat-box">
                    <span>今年</span>
                    <strong :class="['mono-cell', toneClass(detailCard.yearReturn)]">
                      {{ formatSignedPct(detailCard.yearReturn) }}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent
} from 'echarts/components'
import FeaturePageIcon from '@/components/FeaturePageIcon.vue'
import SegmentedTabs, { type SegmentedTabItem } from '@/components/SegmentedTabs.vue'
import StrategyLoading from '@/components/StrategyLoading.vue'
import { useUserStore } from '@/store/user'
import { getAuthSession, initializeAuthSession } from '@/services/authSession'
import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
import { callPublicOrAuthedFunction } from '@/services/publicMarketApi'
import {
  createEvilStrategyLineVisual,
  EVIL_CHART_BASE_OPTIONS,
  formatEvilMultiSeriesTooltip,
  formatEvilTooltipCard,
  hexToRgba
} from '@/plugins/echarts/evilChartPreset'
import {
  calculateDrawdownAnalysis,
  calculateMonthlyReturns,
  calculateMonthlySummary,
  calculateProfitLossRatio,
  calculateSortinoRatio,
  calculateStats,
  type DrawdownEvent
} from '@/utils/strategyMetrics'
import {
  applyCoreHistoryPayload,
  applyCoreRealtimePayload,
  applyWatchCloudPayload,
  applyWatchStaticSeed,
  buildDetailPeriodSeries,
  buildHistorySparklineGeometry,
  buildIntradaySparklineGeometry,
  computeCorrelationMatrixForRange,
  CORE_PORTFOLIO_STRATEGY_IDS,
  CORRELATION_FREQUENCIES,
  CORRELATION_PRESETS,
  createInitialStrategies,
  DETAIL_CHART_PERIODS,
  FULL_MINUTE_TIMELINE,
  getNextForegroundRealtimeSyncTarget,
  getShanghaiClockParts,
  isRealtimeRefreshWindow,
  PORTFOLIO_ID_TO_STRATEGY_ID,
  REALTIME_KEY_TO_STRATEGY_ID,
  resolveCorrelationPresetRange,
  resolveStrategiesDateBounds,
  WATCH_STRATEGY_REGISTRY,
  type CorrelationFrequency,
  type CorrelationPreset,
  type DetailChartPeriod,
  type HoldingExtraMetric,
  type SparklineGeometry,
  type WatchHoldingItem,
  type WatchStrategyView
} from '@/utils/strategyWatch'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent, MarkLineComponent])

const userStore = useUserStore()
const strategies = ref<WatchStrategyView[]>(createInitialStrategies())
const coreStrategies = computed(() => strategies.value.filter(item => item.kind === 'core'))
const watchOnlyStrategies = computed(() => strategies.value.filter(item => item.kind === 'watch'))

const isWatchLoading = ref(true)
const isCoreRealtimeLoading = ref(true)
const isCoreHistoryLoading = ref(true)
const isRealtimeSyncing = ref(false)

function isCardPrimaryLoading(card: WatchStrategyView): boolean {
  return card.kind === 'core'
    ? isCoreRealtimeLoading.value && !card.isRealtimeLoaded
    : isWatchLoading.value && !card.isRealData
}

function isCardHistoryMetricsLoading(card: WatchStrategyView): boolean {
  return card.kind === 'core'
    ? (isCoreRealtimeLoading.value || isCoreHistoryLoading.value) && !card.isHistoryLoaded
    : isWatchLoading.value && !card.isHistoryLoaded
}

const activeTab = ref('cards')
const tabItems: SegmentedTabItem[] = [
  { key: 'cards', label: '全部卡片' },
  { key: 'compare', label: '分时对比' },
  { key: 'correlation', label: '策略相关性' }
]

// 详情弹窗
type WatchDetailTab = 'overview' | 'monthly' | 'risk' | 'intro'
const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
const watchDetailTabItems: SegmentedTabItem[] = [
  { key: 'overview', label: '走势与持仓' },
  { key: 'monthly', label: '月度收益' },
  { key: 'risk', label: '回撤与风险' },
  { key: 'intro', label: '策略介绍' }
]

const detailVisible = ref(false)
const detailId = ref('')
const detailPeriod = ref<DetailChartPeriod>('day')
const detailActiveTab = ref<WatchDetailTab>('overview')
const detailCard = computed(() => strategies.value.find(item => item.id === detailId.value) || null)
const detailPeriodSeries = computed(() =>
  detailCard.value ? buildDetailPeriodSeries(detailCard.value, detailPeriod.value) : null
)

const watchFullStats = computed(() => {
  const card = detailCard.value
  if (!card || card.kind !== 'watch' || card.navValues.length < 2 || card.navDates.length < 2) {
    return null
  }
  return calculateStats(card.navValues, card.navDates)
})

const watchMonthlyRows = computed(() => {
  const card = detailCard.value
  if (!card || card.kind !== 'watch' || card.navValues.length < 2 || card.navDates.length < 2) {
    return []
  }
  return calculateMonthlyReturns(card.navValues, card.navDates)
})

const watchMonthlySummary = computed(() => calculateMonthlySummary(watchMonthlyRows.value))

const watchMonthlyExtremes = computed(() => {
  let best: { label: string; value: string; raw: number } | null = null
  let worst: { label: string; value: string; raw: number } | null = null
  for (const row of watchMonthlyRows.value) {
    for (let i = 0; i < row.months.length; i += 1) {
      const text = row.months[i]
      if (text === null) continue
      const num = Number(text)
      if (!Number.isFinite(num)) continue
      const label = `${row.year}-${String(i + 1).padStart(2, '0')}`
      if (!best || num > best.raw) best = { label, value: num > 0 ? `+${text}` : text, raw: num }
      if (!worst || num < worst.raw) worst = { label, value: num > 0 ? `+${text}` : text, raw: num }
    }
  }
  return { best, worst }
})

const watchSortinoRatio = computed(() => {
  const card = detailCard.value
  if (!card || card.kind !== 'watch' || card.navValues.length < 2) return '--'
  return calculateSortinoRatio(card.navValues)
})

const watchProfitLossRatio = computed(() => {
  const card = detailCard.value
  if (!card || card.kind !== 'watch' || card.navValues.length < 2) return '--'
  return calculateProfitLossRatio(card.navValues)
})

const watchDrawdownAnalysis = computed(() => {
  const card = detailCard.value
  if (!card || card.kind !== 'watch' || card.navValues.length < 2 || card.navDates.length < 2) {
    return null
  }
  const { drawdowns, distribution } = calculateDrawdownAnalysis(card.navValues, card.navDates)
  const totalCount = distribution.reduce((sum, item) => sum + item.count, 0)
  return {
    drawdowns,
    distribution,
    rangeText: `${card.navDates[0]} ~ ${card.navDates[card.navDates.length - 1]}`,
    totalCount,
    maxDrawdown: drawdowns[0]?.drawdown ?? null
  }
})

function formatTotalDrawdownDays(row: Pick<DrawdownEvent, 'ddDays' | 'fixDays'>): string {
  return typeof row.fixDays === 'number' ? String(row.ddDays + row.fixDays) : '-'
}

function getHeatmapStyle(value: string | null) {
  if (value === null) return {}
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return {}
  const opacity = Math.min(0.15 + Math.abs(numeric) / 8, 0.72)
  return {
    color: '#f8fafc',
    backgroundColor:
      numeric >= 0
        ? `rgba(239, 68, 68, ${opacity.toFixed(3)})`
        : `rgba(34, 197, 94, ${opacity.toFixed(3)})`
  }
}

function formatCardTime(card: WatchStrategyView): string {
  if (card.isDisciplineCash) return '纪律空仓'
  if (card.updatedAt) return card.updatedAt
  const lastPoint = card.intradayTimes[card.intradayTimes.length - 1]
  return lastPoint || card.latestDate?.slice(5) || '--'
}

function openDetailModal(id: string) {
  detailId.value = id
  detailActiveTab.value = 'overview'
  const target = strategies.value.find(item => item.id === id)
  detailPeriod.value = target && target.intradayReturns.length >= 2 ? 'day' : 'ytd'
  detailVisible.value = true
}

function stepDetail(delta: number) {
  const list = strategies.value
  if (!list.length) return
  const idx = list.findIndex(item => item.id === detailId.value)
  const nextIdx = (idx + delta + list.length) % list.length
  const nextCard = list[nextIdx]
  detailId.value = nextCard.id
  if (nextCard.kind !== 'watch') {
    detailActiveTab.value = 'overview'
  }
}

const detailChartOption = computed(() => {
  const card = detailCard.value
  const seriesData = detailPeriodSeries.value
  if (!card || !seriesData) return {}
  const isDay = seriesData.period === 'day'
  const isShortHistory = seriesData.period === 'month' || seriesData.period === 'ytd' || seriesData.period === '1y'
  return {
    animationDuration: 380,
    animationEasing: 'cubicOut' as const,
    backgroundColor: 'transparent',
    grid: { left: 56, right: 22, top: 22, bottom: 26 },
    tooltip: {
      trigger: 'axis',
      confine: true,
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => {
        const first = Array.isArray(params) ? params[0] : params
        const rawVal = first?.value
        if (rawVal === null || rawVal === undefined || !Number.isFinite(Number(rawVal))) return ''
        const val = Number(rawVal)
        return formatEvilTooltipCard(String(first?.axisValueLabel || ''), [
          {
            label: isDay ? card.name : `${card.name}（${seriesData.label}）`,
            value: formatSignedPct(val),
            color: card.color,
            valueColor: val > 0 ? '#f87171' : val < 0 ? '#34d399' : '#f1f5f9'
          }
        ])
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: seriesData.labels,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        hideOverlap: true,
        ...(isDay
          ? {
              interval: (_idx: number, value: string) =>
                value === '09:30' || value === '10:30' || value === '11:30' || value === '14:00' || value === '15:00'
            }
          : {
              formatter: (value: string) => (isShortHistory ? value.slice(5) : value.slice(0, 7))
            })
      }
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        formatter: (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`
      },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
    },
    series: [
      {
        name: card.name,
        type: 'line',
        connectNulls: isDay,
        smooth: isDay ? 0.18 : 0.12,
        data: seriesData.values,
        ...createEvilStrategyLineVisual(card.color),
        markLine: {
          silent: true,
          symbol: 'none',
          label: { show: false },
          lineStyle: { color: 'rgba(148, 180, 210, 0.36)', type: 'dashed', width: 1 },
          data: [{ yAxis: 0 }]
        }
      }
    ]
  }
})

// 分时对比
const selectedRaceIds = ref<string[]>([])
const showEqualWeightLine = ref(true)

function toggleRaceId(id: string) {
  const target = strategies.value.find(item => item.id === id)
  if (!target || target.intradayReturns.length < 2) return
  if (selectedRaceIds.value.includes(id)) {
    if (selectedRaceIds.value.length === 1) return
    selectedRaceIds.value = selectedRaceIds.value.filter(item => item !== id)
  } else {
    selectedRaceIds.value = [...selectedRaceIds.value, id]
  }
}

const selectedRaceItems = computed(() =>
  strategies.value.filter(item => selectedRaceIds.value.includes(item.id) && item.intradayReturns.length >= 2)
)

const hasAnyCompareSeries = computed(() => selectedRaceItems.value.length > 0)
const isCompareLoading = computed(
  () => !hasAnyCompareSeries.value && (isWatchLoading.value || isCoreRealtimeLoading.value)
)

function alignStrategyToMinuteTimeline(item: WatchStrategyView): Array<number | null> {
  if (item.isDisciplineCash) {
    return FULL_MINUTE_TIMELINE.map(() => 0)
  }
  const map = new Map<string, number>()
  for (let i = 0; i < Math.min(item.intradayTimes.length, item.intradayReturns.length); i += 1) {
    map.set(item.intradayTimes[i], item.intradayReturns[i])
  }
  return FULL_MINUTE_TIMELINE.map(t => (map.has(t) ? map.get(t) ?? null : null))
}

const intradayRaceOption = computed(() => {
  const alignedSeriesList = selectedRaceItems.value.map(item => ({
    item,
    data: alignStrategyToMinuteTimeline(item)
  }))

  const series: any[] = alignedSeriesList.map(({ item, data }) => ({
    name: item.name,
    type: 'line',
    connectNulls: true,
    showSymbol: false,
    symbol: 'circle',
    symbolSize: 6,
    smooth: 0.16,
    itemStyle: { color: item.color, borderColor: '#0b1320', borderWidth: 1.5 },
    lineStyle: {
      width: item.kind === 'watch' ? 2.4 : 1.85,
      color: item.color,
      opacity: item.kind === 'watch' ? 1 : 0.86,
      shadowColor: item.kind === 'watch' ? hexToRgba(item.color, 0.34) : 'transparent',
      shadowBlur: item.kind === 'watch' ? 10 : 0
    },
    data
  }))

  if (showEqualWeightLine.value && alignedSeriesList.length > 1) {
    const eqData = FULL_MINUTE_TIMELINE.map((_, idx) => {
      let sum = 0
      let count = 0
      for (const entry of alignedSeriesList) {
        const val = entry.data[idx]
        if (val !== null && Number.isFinite(val)) {
          sum += val
          count += 1
        }
      }
      return count === alignedSeriesList.length ? Number((sum / count).toFixed(2)) : null
    })

    series.push({
      name: '已选等权合成',
      type: 'line',
      connectNulls: true,
      showSymbol: false,
      symbol: 'circle',
      symbolSize: 6,
      smooth: 0.16,
      itemStyle: { color: '#f8fafc', borderColor: '#0b1320', borderWidth: 1.5 },
      lineStyle: {
        width: 2,
        type: 'dashed',
        color: 'rgba(248, 250, 252, 0.88)'
      },
      data: eqData
    })
  }

  if (series.length) {
    series[0].markLine = {
      silent: true,
      symbol: 'none',
      label: { show: false },
      lineStyle: { color: 'rgba(148, 180, 210, 0.36)', type: 'dashed', width: 1 },
      data: [{ yAxis: 0 }]
    }
  }

  return {
    animationDuration: 360,
    animationEasing: 'cubicOut' as const,
    animationDurationUpdate: 260,
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      confine: true,
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => formatEvilMultiSeriesTooltip(params, { unit: '%', decimals: 2, signed: true })
    },
    legend: {
      ...EVIL_CHART_BASE_OPTIONS.legend,
      top: 4,
      type: 'scroll'
    },
    grid: { left: 56, right: 20, top: 44, bottom: 28 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: FULL_MINUTE_TIMELINE,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        interval: (_idx: number, value: string) =>
          value === '09:30' || value === '10:30' || value === '11:30' || value === '14:00' || value === '15:00'
      }
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        formatter: (val: number) => `${val > 0 ? '+' : ''}${val.toFixed(1)}%`
      },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
    },
    series
  }
})

// 策略相关性
const selectedCorrIds = ref<string[]>(strategies.value.map(item => item.id))
const selectedCorrStrategies = computed(() =>
  strategies.value.filter(item => selectedCorrIds.value.includes(item.id))
)
const allCorrSelected = computed(() => selectedCorrIds.value.length === strategies.value.length)

function toggleCorrId(id: string) {
  if (selectedCorrIds.value.includes(id)) {
    if (selectedCorrIds.value.length <= 2) return
    selectedCorrIds.value = selectedCorrIds.value.filter(item => item !== id)
  } else {
    selectedCorrIds.value = [...selectedCorrIds.value, id]
  }
  syncCorrelationRangeToBounds()
}

function selectAllCorrIds() {
  selectedCorrIds.value = strategies.value.map(item => item.id)
  syncCorrelationRangeToBounds()
}

const dateBounds = computed(() =>
  resolveStrategiesDateBounds(
    selectedCorrStrategies.value.length ? selectedCorrStrategies.value : strategies.value
  )
)
const activeCorrPreset = ref<CorrelationPreset | 'custom'>('近1年')
const activeCorrFreq = ref<CorrelationFrequency>('daily')
const corrSampleUnit = computed(
  () => CORRELATION_FREQUENCIES.find(item => item.key === activeCorrFreq.value)?.unit ?? '个交易日'
)
const initialRange = resolveCorrelationPresetRange('近1年', dateBounds.value.minDate, dateBounds.value.maxDate)
const corrStartDate = ref(initialRange.startDate)
const corrEndDate = ref(initialRange.endDate)

function applyCorrPreset(preset: CorrelationPreset) {
  const next = resolveCorrelationPresetRange(preset, dateBounds.value.minDate, dateBounds.value.maxDate)
  activeCorrPreset.value = preset
  corrStartDate.value = next.startDate
  corrEndDate.value = next.endDate
}

function handleCustomDateChange() {
  activeCorrPreset.value = 'custom'
}

const correlationResult = computed(() =>
  computeCorrelationMatrixForRange(
    selectedCorrStrategies.value,
    corrStartDate.value,
    corrEndDate.value,
    activeCorrFreq.value
  )
)
const isCorrelationLoading = computed(
  () => (isWatchLoading.value || isCoreHistoryLoading.value) && correlationResult.value.sampleCount === 0
)

function getCorrCellStyle(val: number | null, isDiag: boolean) {
  if (isDiag) {
    return { backgroundColor: 'rgba(148, 163, 184, 0.14)', color: '#7d93ab' }
  }
  if (val === null || !Number.isFinite(val)) {
    return { backgroundColor: 'transparent', color: '#64748b' }
  }
  const clamped = Math.max(-1, Math.min(1, val))
  if (clamped < 0) {
    const t = Math.abs(clamped)
    const alpha = 0.08 + t * 0.62
    return {
      backgroundColor: `rgba(45, 212, 191, ${alpha.toFixed(3)})`,
      color: t > 0.45 ? '#ecfeff' : '#cbd5e1'
    }
  }
  const alpha = 0.06 + clamped * 0.62
  return {
    backgroundColor: `rgba(248, 113, 113, ${alpha.toFixed(3)})`,
    color: clamped > 0.45 ? '#fef2f2' : '#dbe5f0'
  }
}

function formatCorrValue(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '--'
  return val.toFixed(2)
}

function syncCorrelationRangeToBounds() {
  if (activeCorrPreset.value !== 'custom') {
    const next = resolveCorrelationPresetRange(
      activeCorrPreset.value,
      dateBounds.value.minDate,
      dateBounds.value.maxDate
    )
    corrStartDate.value = next.startDate
    corrEndDate.value = next.endDate
  }
}

function ensureDefaultRaceSelection() {
  if (selectedRaceIds.value.length) return
  const available = strategies.value.filter(item => item.intradayReturns.length >= 2)
  selectedRaceIds.value = available.slice(0, 5).map(item => item.id)
}

async function loadWatchStrategiesData() {
  const loadedFromCloud = new Set<string>()

  try {
    try {
      const res: any = await callPublicOrAuthedFunction({
        publicAction: 'readWatchStrategies',
        cloudFunctionName: 'getWatchStrategiesData',
        cloudFunctionData: { strategyIds: WATCH_STRATEGY_REGISTRY.map(item => item.id) }
      })
      const list = res?.result?.data?.strategies
      if (res?.result?.success && Array.isArray(list) && list.length) {
        const payloadMap = new Map<string, any>(list.map((entry: any) => [String(entry.id), entry]))
        strategies.value = strategies.value.map(item => {
          if (item.kind !== 'watch') return item
          const payload = payloadMap.get(item.id)
          if (!payload) return item
          loadedFromCloud.add(item.id)
          return applyWatchCloudPayload(item, payload)
        })
      }
    } catch (err) {
      console.warn('watch strategies cloud load failed, fallback to static baseline:', err)
    }

    // 未能从云端取到的观察策略，自动读取真实静态基线 JSON（无 mock）
    const missingMetas = WATCH_STRATEGY_REGISTRY.filter(meta => !loadedFromCloud.has(meta.id))
    if (missingMetas.length) {
      await Promise.all(
        missingMetas.map(async meta => {
          try {
            const resp = await fetch(meta.staticSeedUrl, { cache: 'no-store' })
            if (!resp.ok) return
            const seed = await resp.json()
            strategies.value = strategies.value.map(item =>
              item.id === meta.id ? applyWatchStaticSeed(item, seed) : item
            )
          } catch (err) {
            console.warn(`static baseline load failed for ${meta.id}:`, err)
          }
        })
      )
    }

    syncCorrelationRangeToBounds()
    ensureDefaultRaceSelection()
  } finally {
    isWatchLoading.value = false
  }
}

async function loadCoreStrategiesData() {
  try {
    await initializeAuthSession()
  } catch {
    isCoreRealtimeLoading.value = false
    isCoreHistoryLoading.value = false
    return
  }

  if (!getAuthSession()) {
    isCoreRealtimeLoading.value = false
    isCoreHistoryLoading.value = false
    return
  }

  const realtimeTask = callCloudFunction({
    name: 'getHomeDashboardData',
    data: { scope: 'realtime' }
  })
    .then((res: any) => {
      const realtimeMap = res?.result?.data?.realtime
      if (!res?.result?.success || !realtimeMap || typeof realtimeMap !== 'object') return
      strategies.value = strategies.value.map(item => {
        if (item.kind !== 'core') return item
        const matchedKey = Object.keys(REALTIME_KEY_TO_STRATEGY_ID).find(
          key => REALTIME_KEY_TO_STRATEGY_ID[key] === item.id
        )
        const payload = matchedKey ? realtimeMap[matchedKey] : null
        return payload ? applyCoreRealtimePayload(item, payload) : item
      })
    })
    .catch(err => {
      try {
        throwIfAuthExpired(err)
      } catch {
        // 登录过期由统一处理器处理
      }
      console.warn('strategy-watch realtime load failed:', err)
    })
    .finally(() => {
      isCoreRealtimeLoading.value = false
    })

  const historyTask = callCloudFunction({
    name: 'getPortfolioAnalysisData',
    data: { strategyIds: CORE_PORTFOLIO_STRATEGY_IDS }
  })
    .then((res: any) => {
      const strategyMap = res?.result?.data?.strategies
      if (!strategyMap || typeof strategyMap !== 'object') return
      strategies.value = strategies.value.map(item => {
        if (item.kind !== 'core') return item
        const matchedKey = Object.keys(PORTFOLIO_ID_TO_STRATEGY_ID).find(
          key => PORTFOLIO_ID_TO_STRATEGY_ID[key] === item.id
        )
        const source = matchedKey ? strategyMap[matchedKey] : null
        return source ? applyCoreHistoryPayload(item, source) : item
      })
    })
    .catch(err => {
      try {
        throwIfAuthExpired(err)
      } catch {
        // 登录过期由统一处理器处理
      }
      console.warn('strategy-watch history load failed:', err)
    })
    .finally(() => {
      isCoreHistoryLoading.value = false
    })

  await Promise.all([realtimeTask, historyTask])

  syncCorrelationRangeToBounds()
  ensureDefaultRaceSelection()
}

// 交易时段每整分钟 +15 秒同步（14:40-14:59 含 :45 错峰），切回页面按交易日与 60s 节流补拉
const WATCH_REALTIME_REFRESH_DEBOUNCE_MS = 300
const WATCH_REALTIME_REFRESH_MIN_INTERVAL_MS = 60 * 1000
let isPageMounted = false
let foregroundRealtimeSyncTimer: number | null = null
let visibilityRefreshTimer: number | null = null
let lastForegroundSyncSlotKey = ''
let lastRealtimeRefreshAt = 0
let realtimeRefreshPromise: Promise<void> | null = null
let tradingDayCache: { date: string; isOpen: boolean } | null = null
let tradingDayLookupPromise: Promise<boolean> | null = null

function clearForegroundRealtimeSyncTimer() {
  if (foregroundRealtimeSyncTimer !== null) {
    window.clearTimeout(foregroundRealtimeSyncTimer)
    foregroundRealtimeSyncTimer = null
  }
}

function clearVisibilityRefreshTimer() {
  if (visibilityRefreshTimer !== null) {
    window.clearTimeout(visibilityRefreshTimer)
    visibilityRefreshTimer = null
  }
}

async function isWatchTradingDay(dateKey: string): Promise<boolean> {
  if (tradingDayCache?.date === dateKey) return tradingDayCache.isOpen
  if (tradingDayLookupPromise) return tradingDayLookupPromise

  tradingDayLookupPromise = (async () => {
    if (getAuthSession()) {
      const res: any = await callCloudFunction({
        name: 'getHomeDashboardData',
        data: { scope: 'trading-calendar' }
      })
      const td = res?.result?.data?.tradingDay
      if (!res?.result?.success || td?.date !== dateKey || typeof td?.isOpen !== 'boolean') {
        throw new Error('交易日状态暂时无法确认')
      }
      tradingDayCache = { date: dateKey, isOpen: td.isOpen }
      return td.isOpen
    }

    const res: any = await callPublicOrAuthedFunction({
      publicAction: 'readTradingDayStatus',
      publicParams: { date: dateKey },
      cloudFunctionName: 'getQdiiQuota',
      cloudFunctionData: { action: 'tradingDay', date: dateKey }
    })
    const td = res?.result?.data
    if (!res?.result?.success || td?.date !== dateKey || typeof td?.isTradingDay !== 'boolean') {
      throw new Error('交易日状态暂时无法确认')
    }
    tradingDayCache = { date: dateKey, isOpen: td.isTradingDay }
    return td.isTradingDay
  })().finally(() => {
    tradingDayLookupPromise = null
  })

  return tradingDayLookupPromise
}

function refreshRealtimeSnapshots(): Promise<void> {
  if (realtimeRefreshPromise) return realtimeRefreshPromise

  isRealtimeSyncing.value = true

  const watchTask = callPublicOrAuthedFunction({
    publicAction: 'readWatchStrategies',
    cloudFunctionName: 'getWatchStrategiesData',
    cloudFunctionData: { strategyIds: WATCH_STRATEGY_REGISTRY.map(item => item.id) }
  })
    .then((res: any) => {
      const list = res?.result?.data?.strategies
      if (!res?.result?.success || !Array.isArray(list) || !list.length) return
      const payloadMap = new Map<string, any>(list.map((entry: any) => [String(entry.id), entry]))
      strategies.value = strategies.value.map(item => {
        if (item.kind !== 'watch') return item
        const payload = payloadMap.get(item.id)
        return payload ? applyWatchCloudPayload(item, payload) : item
      })
    })
    .catch(err => {
      console.warn('watch strategies realtime sync failed:', err)
    })

  const coreTask = getAuthSession()
    ? callCloudFunction({
        name: 'getHomeDashboardData',
        data: { scope: 'realtime' }
      })
        .then((res: any) => {
          const realtimeMap = res?.result?.data?.realtime
          if (!res?.result?.success || !realtimeMap || typeof realtimeMap !== 'object') return
          strategies.value = strategies.value.map(item => {
            if (item.kind !== 'core') return item
            const matchedKey = Object.keys(REALTIME_KEY_TO_STRATEGY_ID).find(
              key => REALTIME_KEY_TO_STRATEGY_ID[key] === item.id
            )
            const payload = matchedKey ? realtimeMap[matchedKey] : null
            return payload ? applyCoreRealtimePayload(item, payload) : item
          })
        })
        .catch(err => {
          try {
            throwIfAuthExpired(err)
          } catch {
            return
          }
          console.warn('core strategies realtime sync failed:', err)
        })
    : Promise.resolve()

  realtimeRefreshPromise = Promise.all([watchTask, coreTask])
    .then(() => {
      syncCorrelationRangeToBounds()
      ensureDefaultRaceSelection()
    })
    .finally(() => {
      realtimeRefreshPromise = null
      isRealtimeSyncing.value = false
    })

  return realtimeRefreshPromise
}

function scheduleForegroundRealtimeSync() {
  clearForegroundRealtimeSyncTimer()
  if (!isPageMounted || document.visibilityState !== 'visible') return

  const target = getNextForegroundRealtimeSyncTarget()
  if (!target) return
  if (tradingDayCache?.date === target.dateKey && !tradingDayCache.isOpen) return

  foregroundRealtimeSyncTimer = window.setTimeout(() => {
    foregroundRealtimeSyncTimer = null
    void runForegroundRealtimeSync(target.dateKey, target.slotKey)
  }, target.delayMs)
}

async function runForegroundRealtimeSync(expectedDateKey: string, slotKey: string) {
  if (!isPageMounted || document.visibilityState !== 'visible') return
  if (slotKey === lastForegroundSyncSlotKey) {
    scheduleForegroundRealtimeSync()
    return
  }

  try {
    const isOpen = await isWatchTradingDay(expectedDateKey)
    if (!isOpen) return
  } catch (error) {
    try {
      throwIfAuthExpired(error)
    } catch {
      return
    }
    console.warn('Strategy watch trading-day check failed:', error)
    scheduleForegroundRealtimeSync()
    return
  }

  if (!isPageMounted || document.visibilityState !== 'visible') return
  if (realtimeRefreshPromise) {
    scheduleForegroundRealtimeSync()
    return
  }

  lastForegroundSyncSlotKey = slotKey
  lastRealtimeRefreshAt = Date.now()
  void refreshRealtimeSnapshots().finally(() => {
    if (isPageMounted && document.visibilityState === 'visible') {
      scheduleForegroundRealtimeSync()
    }
  })
}

async function refreshOnVisibilityReturn() {
  if (!isPageMounted || document.visibilityState !== 'visible') return
  if (!isRealtimeRefreshWindow()) return
  if (realtimeRefreshPromise) return
  if (Date.now() - lastRealtimeRefreshAt < WATCH_REALTIME_REFRESH_MIN_INTERVAL_MS) return

  const { dateKey } = getShanghaiClockParts()
  try {
    if (!(await isWatchTradingDay(dateKey))) return
    if (!isPageMounted || document.visibilityState !== 'visible') return
    if (getShanghaiClockParts().dateKey !== dateKey || !isRealtimeRefreshWindow()) return
    if (realtimeRefreshPromise) return
    if (Date.now() - lastRealtimeRefreshAt < WATCH_REALTIME_REFRESH_MIN_INTERVAL_MS) return

    lastRealtimeRefreshAt = Date.now()
    await refreshRealtimeSnapshots()
  } catch (error) {
    try {
      throwIfAuthExpired(error)
    } catch {
      return
    }
    console.warn('Strategy watch visibility refresh failed:', error)
  }
}

function handleVisibilityChange() {
  clearVisibilityRefreshTimer()
  if (document.visibilityState !== 'visible') {
    clearForegroundRealtimeSyncTimer()
    return
  }

  scheduleForegroundRealtimeSync()
  visibilityRefreshTimer = window.setTimeout(() => {
    visibilityRefreshTimer = null
    void refreshOnVisibilityReturn()
  }, WATCH_REALTIME_REFRESH_DEBOUNCE_MS)
}

onMounted(async () => {
  isPageMounted = true
  document.addEventListener('visibilitychange', handleVisibilityChange)
  await Promise.all([loadWatchStrategiesData(), loadCoreStrategiesData()])
  lastRealtimeRefreshAt = Date.now()
  if (isPageMounted) {
    scheduleForegroundRealtimeSync()
  }
})

onUnmounted(() => {
  isPageMounted = false
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  clearForegroundRealtimeSyncTimer()
  clearVisibilityRefreshTimer()
})

// 格式化与 SVG 助手
function formatSignedPct(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '--'
  const num = Number(val)
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`
}

function formatDrawdownPct(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '--'
  return `${Number(val).toFixed(2)}%`
}

function formatPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '--'
  const num = Number(val)
  return num < 10 ? num.toFixed(3) : num.toFixed(2)
}

function getHoldingExtraMetricLabel(metric: HoldingExtraMetric): string {
  if (metric === 'marketCap') return '总市值'
  if (metric === 'turnoverAmount') return '成交额'
  return '股息率'
}

function formatMarketCap(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '--'
  return `${Number(val).toFixed(2)} 亿`
}

function formatTurnoverAmount(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '--'
  const num = Number(val)
  if (num >= 10000) return `${(num / 10000).toFixed(2)} 亿`
  if (num >= 1000) return `${Math.round(num)} 万`
  return `${num.toFixed(1)} 万`
}

function formatDividendYield(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '--'
  return `${Number(val).toFixed(2)}%`
}

function formatHoldingExtraMetric(row: WatchHoldingItem, metric: HoldingExtraMetric): string {
  if (metric === 'marketCap') return formatMarketCap(row.totalMarketCap)
  if (metric === 'turnoverAmount') return formatTurnoverAmount(row.turnoverAmount)
  return formatDividendYield(row.dividendYield)
}

function toneClass(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(Number(val)) || Number(val) === 0) return 'tone-flat'
  return Number(val) > 0 ? 'tone-up' : 'tone-down'
}

const cardSparklines = computed<
  Record<
    string,
    {
      intraday: SparklineGeometry | null
      history: { linePath: string; areaPath: string } | null
    }
  >
>(() => {
  const map: Record<
    string,
    {
      intraday: SparklineGeometry | null
      history: { linePath: string; areaPath: string } | null
    }
  > = {}
  for (const card of strategies.value) {
    const intraday = buildIntradaySparklineGeometry(card.intradayReturns, card.intradayTimes, 360, 60)
    const history =
      !intraday && card.kind === 'watch'
        ? buildHistorySparklineGeometry(card.navValues.slice(-60), 360, 60)
        : null
    map[card.id] = { intraday, history }
  }
  return map
})

function getSparkBeaconStyle(geometry: SparklineGeometry | null | undefined) {
  if (!geometry) return { left: '0%', top: '50%' }
  return {
    left: `${geometry.endXPercent}%`,
    top: `${geometry.endYPercent}%`
  }
}
</script>

<style scoped lang="scss">
.strategy-watch-page {
  --watch-accent: #e5be73;

  padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
  min-height: 100vh;
  color: var(--xk-text-primary);
  background:
    radial-gradient(ellipse 68% 42% at 16% 0%, rgb(229 190 115 / 14%), transparent 60%),
    radial-gradient(ellipse 56% 36% at 86% 6%, rgb(56 189 248 / 10%), transparent 62%),
    #060a10;
  box-sizing: border-box;
}

.main-container {
  margin: 0 auto;
  width: 100%;
  max-width: var(--xk-page-max-width, 1200px);
  box-sizing: border-box;
}

.view-tabs-bar {
  padding: 6px;
  margin: 0 auto 1.65rem;
  width: min(100%, 444px);
}

.view-tabs-bar :deep(.xk-tab) {
  justify-content: center;
  align-items: center;
  padding: 0.72rem 1.1rem;
  min-width: 0;
  line-height: 1.2;
  flex: 1 1 0;
}

/* 全部卡片网格 */
.cards-wall-section {
  display: flex;
  flex-direction: column;
  gap: 1.55rem;
}

.card-group-block {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.group-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.group-title {
  display: inline-flex;
  align-items: center;
  margin: 0;
  font-size: 1.02rem;
  color: #f1f6fb;
  gap: 0.5rem;
  font-weight: 700;
}

.group-bar {
  width: 3px;
  height: 15px;
  background: linear-gradient(180deg, #5ca8d8, #38bdf8);
  border-radius: 999px;
}

.group-bar.is-watch {
  background: linear-gradient(180deg, #e5be73, #f5d796);
}

.group-count {
  padding: 0.08rem 0.44rem;
  font-size: 0.72rem;
  font-family: var(--xk-font-mono);
  color: #9fb2c7;
  background: rgb(148 180 210 / 12%);
  border-radius: 999px;
}

.strategy-card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.95rem;
}

.nav-watch-card {
  position: relative;
  display: flex;
  overflow: hidden;
  padding: 1rem 1.05rem 0.9rem;
  min-width: 0;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 15%, transparent), transparent 58%),
    rgb(13 21 34 / 72%);
  border: 1px solid color-mix(in srgb, var(--accent-color) 30%, rgb(255 255 255 / 10%));
  border-radius: 12px;
  transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
  flex-direction: column;
  gap: 0.62rem;
  cursor: pointer;
}

.nav-watch-card::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent-color), transparent);
  content: '';
  opacity: 0;
  transition: opacity 0.22s ease;
}

.nav-watch-card:hover {
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 22%, transparent), transparent 62%),
    rgb(22 33 50 / 82%);
  border-color: var(--accent-color);
  box-shadow: 0 12px 28px rgb(0 0 0 / 34%);
  transform: translateY(-2px);
}

.nav-watch-card:hover::before {
  opacity: 0.95;
}

.nav-watch-card:focus-visible {
  outline: 2px solid var(--accent-color);
  outline-offset: 2px;
}

.card-top-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.card-name-wrap {
  display: inline-flex;
  align-items: center;
  overflow: hidden;
  min-width: 0;
  gap: 0.42rem;
}

.card-name-wrap strong {
  overflow: hidden;
  font-size: 0.95rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #f1f5f9;
}

.card-dot {
  width: 8px;
  height: 8px;
  background: var(--accent-color);
  border-radius: 50%;
  box-shadow: 0 0 8px color-mix(in srgb, var(--accent-color) 70%, transparent);
  flex-shrink: 0;
}

.card-time {
  display: inline-flex;
  align-items: center;
  font-size: 0.72rem;
  font-family: var(--xk-font-mono);
  white-space: nowrap;
  color: #94a3b8;
  flex: 0 0 auto;
  gap: 0.32rem;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.card-time.is-syncing {
  color: #cbd5e1;
}

.sync-pulse-dot {
  width: 5px;
  height: 5px;
  background: var(--accent-color);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--accent-color);
  animation: sync-dot-pulse 1.1s ease-in-out infinite;
  flex-shrink: 0;
}

.nav-watch-card.is-loading {
  cursor: progress;
}

.sk-pill {
  display: inline-block;
  background: linear-gradient(
    90deg,
    rgb(148 180 210 / 8%) 0%,
    rgb(148 180 210 / 20%) 50%,
    rgb(148 180 210 / 8%) 100%
  );
  background-size: 200% 100%;
  border-radius: 6px;
  animation: watch-shimmer 1.5s ease-in-out infinite;
}

.sk-time {
  width: 44px;
  height: 12px;
}

.sk-value {
  width: 86px;
  height: 24px;
}

.sk-metric {
  width: 46px;
  height: 14px;
}

.spark-skeleton {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 100%;
  background: rgb(148 180 210 / 4%);
  border: 1px solid rgb(148 180 210 / 10%);
  border-radius: 8px;
}

.spark-skeleton svg {
  display: block;
  width: 100%;
  height: 100%;
}

.spark-skeleton-line {
  stroke: rgb(148 163 184 / 16%);
  stroke-width: 1;
  stroke-dasharray: 4 4;
  vector-effect: non-scaling-stroke;
}

.spark-skeleton-wave {
  fill: none;
  stroke: color-mix(in srgb, var(--accent-color) 32%, rgb(148 180 210 / 22%));
  stroke-width: 1.5;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}

.spark-scan-beam {
  position: absolute;
  inset: 0;
  width: 38%;
  background: linear-gradient(
    90deg,
    transparent,
    color-mix(in srgb, var(--accent-color) 22%, rgb(255 255 255 / 12%)),
    transparent
  );
  animation: spark-scan-sweep 1.65s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  pointer-events: none;
}

.card-time.is-discipline,
.detail-updated-time.is-discipline {
  color: #f5eeb2;
}

.detail-updated-time {
  font-size: 0.76rem;
  font-family: var(--xk-font-mono);
  white-space: nowrap;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.card-value-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.card-value-row span {
  font-size: 0.74rem;
  color: #8ea3ba;
}

.card-value-row strong {
  font-size: 1.56rem;
  font-family: var(--xk-font-mono);
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.card-spark-box {
  position: relative;
  width: 100%;
  height: 58px;
}

.card-spark-box svg {
  display: block;
  overflow: visible;
  width: 100%;
  height: 100%;
}

.spark-empty {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  font-size: 0.74rem;
  color: #64748b;
  border: 1px dashed rgb(148 180 210 / 16%);
  border-radius: 8px;
}

.spark-zero-line {
  stroke: rgb(148 163 184 / 28%);
  stroke-width: 1;
  stroke-dasharray: 3 3;
  vector-effect: non-scaling-stroke;
}

.spark-area-fade {
  animation: spark-area-in 0.45s ease-out 0.14s backwards;
}

.spark-line-glow {
  fill: none;
  stroke-width: 4.5;
  opacity: 0.22;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.spark-line-main {
  fill: none;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.spark-svg-reveal {
  animation: spark-reveal-clip 0.55s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

.sparkline-live-beacon.is-beacon-enter {
  animation: spark-beacon-in 0.28s ease-out 0.42s backwards;
}

.sparkline-live-beacon {
  position: absolute;
  z-index: 3;
  width: 6px;
  height: 6px;
  background: #f8fafc;
  border: 1.5px solid var(--accent-color);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--accent-color), 0 0 14px color-mix(in srgb, var(--accent-color) 65%, transparent);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.sparkline-live-beacon::after {
  position: absolute;
  border: 1.5px solid var(--accent-color);
  border-radius: 50%;
  content: '';
  inset: -4px;
  animation: beacon-ring 2.2s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
}

.card-return-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  padding-top: 0.6rem;
  border-top: 1px solid rgb(148 180 210 / 12%);
  gap: 0.45rem 0.35rem;
}

.card-return-grid span {
  display: flex;
  flex-direction: column;
  gap: 0.14rem;
  min-width: 0;
}

.card-return-grid em {
  font-size: 0.66rem;
  font-style: normal;
  white-space: nowrap;
  color: #7d93ab;
}

.card-return-grid strong {
  font-size: 0.8rem;
  font-family: var(--xk-font-mono);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* 通用卡片容器 */
.content-card {
  padding: 1.3rem 1.4rem;
  background: linear-gradient(165deg, rgb(16 25 39 / 90%), rgb(9 15 25 / 95%));
  border: 1px solid rgb(148 180 210 / 16%);
  border-radius: 16px;
  box-shadow: 0 14px 36px rgb(0 0 0 / 28%);
}

.card-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  margin-bottom: 1rem;
  gap: 0.8rem;
}

.card-title {
  margin: 0 0 0.22rem;
  font-size: 1.08rem;
  color: #f1f6fb;
  font-weight: 700;
}

.card-desc {
  margin: 0;
  font-size: 0.82rem;
  color: #8ea3ba;
  line-height: 1.55;
}

/* 分时对比 */
.selector-groups {
  display: flex;
  flex-direction: column;
  margin-bottom: 0.9rem;
  gap: 0.58rem;
}

.selector-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.selector-label {
  width: 64px;
  font-size: 0.74rem;
  color: #7e94ad;
  flex-shrink: 0;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.44rem;
}

.series-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.66rem;
  font-size: 0.76rem;
  font-family: inherit;
  color: #96aac0;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(148 180 210 / 16%);
  border-radius: 999px;
  gap: 0.36rem;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}

.series-chip:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.series-chip .chip-dot {
  width: 7px;
  height: 7px;
  background: var(--chip-color);
  border-radius: 50%;
  opacity: 0.4;
}

.series-chip em {
  font-size: 0.71rem;
  font-family: var(--xk-font-mono);
  font-style: normal;
  font-variant-numeric: tabular-nums;
}

.series-chip.is-active {
  color: #f1f5f9;
  background: color-mix(in srgb, var(--chip-color) 14%, transparent);
  border-color: color-mix(in srgb, var(--chip-color) 52%, transparent);
}

.series-chip.is-active .chip-dot {
  opacity: 1;
  box-shadow: 0 0 8px var(--chip-color);
}

.toggle-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.32rem 0.74rem;
  font-size: 0.76rem;
  color: #c2d2e3;
  background: rgb(255 255 255 / 4%);
  border: 1px solid rgb(148 180 210 / 20%);
  border-radius: 999px;
  gap: 0.42rem;
  cursor: pointer;
  user-select: none;
}

.toggle-chip input {
  accent-color: #e5be73;
}

.toggle-dash {
  width: 14px;
  height: 0;
  border-top: 2px dashed rgb(248 250 252 / 86%);
}

.race-chart {
  overflow: hidden;
  width: 100%;
  height: 380px;
}

.empty-chart-box {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 280px;
  font-size: 0.86rem;
  color: #8ea3ba;
  background: rgb(11 19 31 / 55%);
  border: 1px dashed rgb(148 180 210 / 18%);
  border-radius: 12px;
}

.empty-chart-box.is-modal {
  height: 220px;
}

/* 策略相关性 */
.corr-selector-panel {
  display: flex;
  padding: 0.78rem 0.9rem;
  margin-bottom: 1rem;
  background: rgb(11 19 31 / 56%);
  border: 1px solid rgb(148 180 210 / 14%);
  border-radius: 12px;
  flex-direction: column;
  gap: 0.65rem;
}

.corr-selector-panel .selector-groups {
  margin-bottom: 0;
}

.corr-selector-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
}

.corr-selector-title {
  font-size: 0.84rem;
  color: #f1f5f9;
  font-weight: 700;
}

.corr-selected-hint {
  font-size: 0.74rem;
  color: #8ea3ba;
}

.corr-select-all-btn {
  padding: 0.16rem 0.58rem;
  margin-left: auto;
  font-size: 0.72rem;
  font-family: inherit;
  color: #f6d586;
  background: rgb(229 190 115 / 12%);
  border: 1px solid rgb(229 190 115 / 32%);
  border-radius: 999px;
  cursor: pointer;
}

.corr-select-all-btn:hover {
  color: #fef3c7;
  background: rgb(229 190 115 / 22%);
}

.corr-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 0.9rem;
  gap: 0.75rem;
}

.corr-controls-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.corr-preset-group,
.corr-freq-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 3px;
  background: rgb(7 12 20 / 72%);
  border: 1px solid rgb(148 180 210 / 18%);
  border-radius: 10px;
  gap: 2px;
}

.preset-btn {
  padding: 0.34rem 0.72rem;
  font-size: 0.78rem;
  font-family: inherit;
  white-space: nowrap;
  color: #8ea3ba;
  background: transparent;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.preset-btn:hover {
  color: #e2e8f0;
}

.preset-btn.is-active {
  color: #fef3c7;
  background: rgb(229 190 115 / 20%);
  box-shadow: inset 0 0 0 1px rgb(229 190 115 / 44%);
}

.corr-date-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.date-input {
  padding: 0.36rem 0.56rem;
  font-size: 0.78rem;
  font-family: var(--xk-font-mono);
  color: #e2e8f0;
  background: #0c1421;
  border: 1px solid rgb(148 180 210 / 22%);
  border-radius: 8px;
  outline: none;
  color-scheme: dark;
}

.date-input:focus {
  border-color: #e5be73;
}

.date-sep {
  font-size: 0.76rem;
  color: #7d93ab;
}

.sample-count {
  margin-left: 0.25rem;
  font-size: 0.76rem;
  font-family: var(--xk-font-mono);
  color: #8ea3ba;
}

.corr-scale-bar {
  display: inline-flex;
  align-items: center;
  margin-bottom: 0.75rem;
  font-size: 0.72rem;
  font-family: var(--xk-font-mono);
  color: #8ea3ba;
  gap: 0.45rem;
}

.corr-scale-gradient {
  display: inline-block;
  width: 72px;
  height: 8px;
  background: linear-gradient(90deg, rgb(45 212 191 / 72%), rgb(45 212 191 / 8%));
  border-radius: 999px;
}

.corr-scale-gradient.is-pos {
  background: linear-gradient(90deg, rgb(248 113 113 / 8%), rgb(248 113 113 / 72%));
}

.table-scroll {
  overflow-x: auto;
  border: 1px solid rgb(148 180 210 / 15%);
  border-radius: 12px;
}

.corr-table {
  width: 100%;
  font-size: 0.76rem;
  border-collapse: separate;
  border-spacing: 2px;
}

.corr-table th,
.corr-table td {
  padding: 0.58rem 0.36rem;
  text-align: center;
  white-space: nowrap;
  border-radius: 6px;
  font-variant-numeric: tabular-nums;
}

.corr-table .sticky-col {
  position: sticky;
  left: 0;
  z-index: 2;
  padding: 0.58rem 0.75rem;
  min-width: 142px;
  text-align: left;
  color: #dce6f2;
  background: #101a29;
}

.corr-col-head,
.corr-row-head {
  display: inline-flex;
  align-items: center;
  gap: 0.36rem;
  font-weight: 600;
}

.corr-row-head {
  display: flex;
}

.mini-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.corr-cell {
  min-width: 66px;
  font-family: var(--xk-font-mono);
  font-weight: 600;
}

.corr-cell.is-diag {
  font-weight: 400;
}

/* 详情弹窗 */
.detail-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  padding-right: 2rem;
  gap: 0.75rem;
}

.detail-title-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.detail-title-group h3 {
  margin: 0;
  font-size: 1.15rem;
  color: #f8fafc;
}

.detail-color-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.detail-header-right {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.detail-today-val {
  font-size: 1.35rem;
  font-family: var(--xk-font-mono);
  font-variant-numeric: tabular-nums;
}

.detail-nav-btns {
  display: inline-flex;
  gap: 0.4rem;
}

.nav-step-btn {
  padding: 0.3rem 0.62rem;
  font-size: 0.74rem;
  font-family: inherit;
  color: #c2d2e3;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(148 180 210 / 22%);
  border-radius: 7px;
  cursor: pointer;
}

.nav-step-btn:hover {
  color: #f8fafc;
  background: rgb(255 255 255 / 11%);
}

.detail-body {
  display: flex;
  overflow: hidden;
  max-height: calc(100dvh - 130px);
  flex-direction: column;
  gap: 0.85rem;
}

.detail-scroll-area {
  overflow: hidden auto;
  padding-right: 0.25rem;
  min-height: 0;
  flex: 1 1 auto;
}

.detail-period-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.detail-period-info {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.detail-period-info strong {
  font-size: 0.92rem;
  color: #f1f5f9;
}

.detail-period-info small {
  font-size: 0.75rem;
  color: #8ea3ba;
}

.detail-chart-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  font-size: 0.76rem;
  color: #8ea3ba;
  gap: 0.5rem;
}

.detail-chart-meta em {
  font-style: normal;
  font-weight: 600;
}

.detail-chart {
  overflow: hidden;
  width: 100%;
  height: 290px;
}

.data-table {
  width: 100%;
  font-size: 0.81rem;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 0.68rem 0.76rem;
  text-align: left;
  white-space: nowrap;
  border-bottom: 1px solid rgb(148 180 210 / 10%);
}

.data-table th {
  font-size: 0.73rem;
  color: #93a7be;
  background: rgb(20 32 48 / 85%);
  font-weight: 600;
}

.data-table tbody tr:hover td {
  background: rgb(255 255 255 / 3%);
}

.data-table tbody tr.is-take-profit td {
  background: linear-gradient(135deg, rgb(251 191 36 / 14%), rgb(255 255 255 / 3%));
  border-bottom-color: rgb(251 191 36 / 34%);
}

.data-table tbody tr.is-take-profit td:first-child {
  box-shadow: inset 3px 0 0 #fbbf24;
}

.data-table tbody tr.is-take-profit:hover td {
  background: linear-gradient(135deg, rgb(251 191 36 / 20%), rgb(255 255 255 / 5%));
}

.holding-name-cell {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.take-profit-badge {
  padding: 0.1rem 0.38rem;
  font-size: 0.64rem;
  font-style: normal;
  white-space: nowrap;
  color: #fde68a;
  background: rgb(245 158 11 / 18%);
  border: 1px solid rgb(251 191 36 / 42%);
  border-radius: 999px;
  line-height: 1.15;
  font-weight: 700;
}

.take-profit-value {
  color: #fbbf24;
  text-shadow: 0 0 10px rgb(251 191 36 / 28%);
}

.data-table tbody tr:last-child td {
  border-bottom: 0;
}

.mono-cell {
  font-family: var(--xk-font-mono);
  font-variant-numeric: tabular-nums;
}

.code-cell {
  color: #93c5fd;
}

.strong-num {
  font-weight: 700;
}

.role-tag {
  display: inline-flex;
  padding: 0.12rem 0.48rem;
  font-size: 0.68rem;
  color: #cbd5e1;
  background: rgb(148 163 184 / 12%);
  border-radius: 999px;
}

.role-tag.is-tp {
  color: #fde68a;
  background: rgb(245 158 11 / 18%);
  border: 1px solid rgb(251 191 36 / 42%);
}

.detail-modal-tabs {
  padding: 5px;
  margin: 0 auto;
  width: min(100%, 520px);
  flex: 0 0 auto;
}

.detail-modal-tabs :deep(.xk-tab) {
  justify-content: center;
  align-items: center;
  padding: 0.64rem 0.9rem;
  min-width: 0;
  line-height: 1.2;
  flex: 1 1 0;
}

.detail-tab-panel {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.85rem;
}

.trend-stats-grid,
.monthly-summary-grid,
.risk-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.65rem;
}

.trend-stats-grid.is-five {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.stat-sub {
  display: block;
  margin-top: 0.16rem;
  font-size: 0.68rem;
  color: #889eb5;
}

.holdings-section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  padding-top: 0.25rem;
  gap: 0.45rem 0.75rem;
}

.holdings-section-head strong {
  font-size: 0.9rem;
  color: #f1f5f9;
}

.holdings-rule-hint {
  font-size: 0.74rem;
  color: #f6d586;
}

.rebalance-summary-card {
  display: flex;
  padding: 0.82rem 0.95rem;
  background: rgb(11 19 31 / 72%);
  border: 1px solid rgb(148 180 210 / 16%);
  border-radius: 12px;
  flex-direction: column;
  gap: 0.62rem;
}

.rebalance-summary-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgb(148 180 210 / 12%);
  gap: 0.4rem 0.75rem;
}

.rebalance-title-wrap {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.rebalance-title-wrap strong {
  font-size: 0.88rem;
  color: #f1f5f9;
}

.rebalance-date {
  font-size: 0.73rem;
  color: #8ea3ba;
}

.rebalance-meta {
  font-size: 0.74rem;
  color: #f6d586;
}

.rebalance-trades-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.rebalance-trade-column {
  display: flex;
  padding: 0.72rem 0.82rem;
  min-width: 0;
  background: rgb(255 255 255 / 2.5%);
  border: 1px solid rgb(148 180 210 / 12%);
  border-radius: 10px;
  flex-direction: column;
  gap: 0.55rem;
}

.rebalance-trade-column.is-sell {
  background: linear-gradient(180deg, rgb(52 211 153 / 5%), rgb(255 255 255 / 2%));
  border-color: rgb(52 211 153 / 20%);
}

.rebalance-trade-column.is-buy {
  background: linear-gradient(180deg, rgb(248 113 113 / 5%), rgb(255 255 255 / 2%));
  border-color: rgb(248 113 113 / 20%);
}

.rebalance-col-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.rebalance-col-title {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 700;
}

.rebalance-col-title.is-sell {
  color: #6ee7b7;
}

.rebalance-col-title.is-buy {
  color: #fca5a5;
}

.rebalance-col-count {
  padding: 0.08rem 0.44rem;
  font-size: 0.7rem;
  color: #9fb2c7;
  background: rgb(148 180 210 / 10%);
  border-radius: 999px;
}

.rebalance-trade-list {
  display: flex;
  padding: 0;
  margin: 0;
  list-style: none;
  flex-direction: column;
  gap: 0.45rem;
}

.rebalance-trade-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.46rem 0.65rem;
  background: rgb(255 255 255 / 3.5%);
  border: 1px solid rgb(148 180 210 / 12%);
  border-radius: 7px;
  gap: 0.6rem;
}

.rebalance-trade-item.is-sell {
  border-color: rgb(52 211 153 / 20%);
}

.rebalance-trade-item.is-buy {
  border-color: rgb(248 113 113 / 20%);
}

.rebalance-item-main {
  display: flex;
  align-items: baseline;
  min-width: 0;
  gap: 0.45rem;
}

.rebalance-stock-name {
  overflow: hidden;
  font-size: 0.82rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #f1f5f9;
  font-weight: 600;
}

.rebalance-stock-code {
  font-size: 0.74rem;
  white-space: nowrap;
  color: #8ea3ba;
  flex-shrink: 0;
}

.trade-dir-badge {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0.14rem 0.48rem;
  font-size: 0.7rem;
  white-space: nowrap;
  border-radius: 6px;
  font-weight: 700;
  flex-shrink: 0;
}

.trade-dir-badge.is-sell {
  color: #6ee7b7;
  background: rgb(52 211 153 / 12%);
  border: 1px solid rgb(52 211 153 / 28%);
}

.trade-dir-badge.is-buy {
  color: #fca5a5;
  background: rgb(248 113 113 / 12%);
  border: 1px solid rgb(248 113 113 / 28%);
}

.rebalance-item-empty {
  padding: 0.42rem 0.15rem;
  font-size: 0.76rem;
  color: #7d93ab;
}

.rebalance-empty-text {
  margin: 0;
  font-size: 0.78rem;
  color: #9fb2c7;
  line-height: 1.5;
}

.heatmap-table {
  width: 100%;
  min-width: 780px;
  font-size: 0.73rem;
  border-collapse: separate;
  border-spacing: 2px;
  table-layout: fixed;
}

.heatmap-table th,
.heatmap-table td {
  padding: 0.56rem 0.18rem;
  text-align: center;
  white-space: nowrap;
  border-radius: 5px;
  font-variant-numeric: tabular-nums;
}

.heatmap-table th {
  font-size: 0.72rem;
  color: #93a7be;
  background: rgb(20 32 48 / 85%);
  font-weight: 600;
}

.heatmap-table .sticky-year-col {
  position: sticky;
  left: 0;
  z-index: 2;
  width: 62px;
  color: #dce6f2;
  background: #101a29;
}

.heatmap-table .year-col,
.heatmap-table .year-total {
  font-weight: 700;
}

.risk-summary-box {
  padding: 0.78rem 0.85rem;
  background: rgb(11 19 31 / 72%);
  border: 1px solid rgb(148 180 210 / 15%);
  border-radius: 10px;
}

.risk-summary-box span,
.risk-summary-box small {
  display: block;
}

.risk-summary-box span {
  margin-bottom: 0.28rem;
  font-size: 0.72rem;
  color: #93a7be;
}

.risk-summary-box strong {
  display: block;
  margin-bottom: 0.22rem;
  font-size: 1.18rem;
  color: #f6d586;
}

.risk-summary-box small {
  font-size: 0.68rem;
  color: #7d93ab;
}

.watch-intro-card {
  display: flex;
  padding: 0.92rem 1rem;
  background: rgb(11 19 31 / 72%);
  border: 1px solid rgb(229 190 115 / 22%);
  border-radius: 12px;
  flex-direction: column;
  gap: 0.65rem;
}

.watch-intro-positioning {
  margin: 0;
  font-size: 0.86rem;
  color: #f1f5f9;
  line-height: 1.55;
}

.watch-rule-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.42rem;
}

.watch-rule-pill {
  padding: 0.18rem 0.56rem;
  font-size: 0.72rem;
  color: #f6d586;
  background: rgb(229 190 115 / 10%);
  border: 1px solid rgb(229 190 115 / 22%);
  border-radius: 999px;
}

.watch-intro-profile {
  margin: 0;
  font-size: 0.78rem;
  color: #a9bdd3;
  line-height: 1.55;
}

.watch-intro-more {
  display: flex;
  padding-top: 0.75rem;
  border-top: 1px solid rgb(148 180 210 / 16%);
  flex-direction: column;
  gap: 0.9rem;
}

.intro-subblock {
  display: flex;
  flex-direction: column;
  gap: 0.48rem;
}

.intro-sub-title {
  margin: 0;
  font-size: 0.82rem;
  color: #f6d586;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.intro-idea-list {
  display: flex;
  padding: 0;
  margin: 0;
  list-style: none;
  flex-direction: column;
  gap: 0.48rem;
}

.intro-idea-list li {
  display: flex;
  align-items: flex-start;
  padding: 0.52rem 0.65rem;
  background: rgb(255 255 255 / 2.5%);
  border: 1px solid rgb(148 180 210 / 10%);
  border-radius: 8px;
  gap: 0.55rem;
}

.idea-index {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  margin-top: 0.1rem;
  width: 18px;
  height: 18px;
  font-size: 0.68rem;
  font-family: var(--xk-font-mono);
  color: #f6d586;
  background: rgb(229 190 115 / 16%);
  border-radius: 50%;
  flex-shrink: 0;
}

.intro-idea-list strong {
  display: block;
  margin-bottom: 0.15rem;
  font-size: 0.8rem;
  color: #f1f5f9;
}

.intro-idea-list p {
  margin: 0;
  font-size: 0.76rem;
  color: #9fb2c7;
  line-height: 1.5;
}

.intro-factor-groups {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.55rem;
}

.intro-factor-group {
  display: flex;
  padding: 0.62rem 0.72rem;
  background: rgb(255 255 255 / 2.5%);
  border: 1px solid rgb(148 180 210 / 12%);
  border-radius: 9px;
  flex-direction: column;
  gap: 0.3rem;
}

.intro-factor-group strong {
  font-size: 0.8rem;
  color: #f1f5f9;
}

.intro-factor-summary {
  margin: 0;
  font-size: 0.74rem;
  color: #9fb2c7;
  line-height: 1.5;
}

.intro-universe {
  margin: 0;
  font-size: 0.78rem;
  color: #dce6f2;
}

.intro-exclusion-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.38rem;
}

.intro-exclusion-chip {
  padding: 0.18rem 0.54rem;
  font-size: 0.72rem;
  color: #cbd5e1;
  background: rgb(148 163 184 / 10%);
  border: 1px solid rgb(148 180 210 / 14%);
  border-radius: 6px;
}

.intro-rule-table {
  display: flex;
  overflow: hidden;
  border: 1px solid rgb(148 180 210 / 14%);
  border-radius: 8px;
  flex-direction: column;
}

.intro-rule-row {
  display: grid;
  grid-template-columns: 98px 132px 1fr;
  align-items: baseline;
  padding: 0.48rem 0.7rem;
  font-size: 0.76rem;
  border-bottom: 1px solid rgb(148 180 210 / 10%);
  gap: 0.65rem;
}

.intro-rule-row:last-child {
  border-bottom: 0;
}

.intro-rule-label {
  color: #9fb2c7;
}

.intro-rule-value {
  color: #f6d586;
  font-weight: 700;
}

.intro-rule-note {
  color: #cbd5e1;
  line-height: 1.45;
}

.intro-risk-list {
  padding-left: 1.15rem;
  margin: 0;
  font-size: 0.76rem;
  color: #9fb2c7;
  line-height: 1.55;
}

.intro-risk-list li + li {
  margin-top: 0.25rem;
}

.intro-footnote {
  margin: 0.1rem 0 0;
  font-size: 0.72rem;
  color: #7d93ab;
}

.watch-drawdown-card {
  display: flex;
  padding: 0.92rem 1rem;
  background: rgb(11 19 31 / 72%);
  border: 1px solid rgb(148 180 210 / 16%);
  border-radius: 12px;
  flex-direction: column;
  gap: 0.72rem;
}

.drawdown-card-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid rgb(148 180 210 / 12%);
  gap: 0.45rem 0.75rem;
}

.drawdown-title-wrap {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.drawdown-card-title {
  margin: 0;
  font-size: 0.92rem;
  color: #f1f5f9;
  font-weight: 700;
}

.drawdown-card-range {
  font-size: 0.74rem;
  color: #8ea3ba;
}

.drawdown-card-summary {
  font-size: 0.76rem;
  color: #9fb2c7;
}

.drawdown-card-summary em {
  font-style: normal;
  font-weight: 700;
}

.drawdown-card-summary strong {
  color: #f6d586;
}

.drawdown-sub-title {
  margin: 0;
  font-size: 0.8rem;
  color: #f6d586;
  font-weight: 700;
}

.drawdown-sub-title.is-detail {
  margin-top: 0.25rem;
}

.dd-distribution-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.55rem;
}

.dd-dist-cell {
  display: grid;
  padding: 0.65rem 0.4rem;
  text-align: center;
  background: rgb(229 190 115 / 7%);
  border: 1px solid rgb(229 190 115 / 22%);
  border-radius: 8px;
  gap: 0.2rem;
}

.dd-dist-cell span,
.dd-dist-cell small {
  font-size: 0.68rem;
  color: #9fb2c7;
}

.dd-dist-cell strong {
  font-size: 1.05rem;
  color: #f6d586;
}

.dd-table {
  min-width: 680px;
}

.dd-table .is-unrecovered {
  color: #f6d586;
}

.core-detail-info {
  padding: 0.9rem 1rem;
  background: rgb(11 19 31 / 72%);
  border: 1px solid rgb(148 180 210 / 15%);
  border-radius: 12px;
}

.core-desc {
  margin: 0 0 0.55rem;
  font-size: 0.84rem;
  color: #cbd5e1;
  line-height: 1.6;
}

.rule-line {
  margin: 0;
  font-size: 0.78rem;
  color: #f6d586;
}

.core-detail-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 0.85rem;
  gap: 0.65rem;
}

.core-stat-box {
  padding: 0.6rem 0.75rem;
  color: #f1f5f9;
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(148 180 210 / 12%);
  border-radius: 9px;
}

.core-stat-box span {
  display: block;
  margin-bottom: 0.22rem;
  font-size: 0.7rem;
  color: #889eb5;
}

.core-stat-box strong {
  font-size: 0.9rem;
}

.tone-up {
  color: #f87171;
}

.tone-down {
  color: #34d399;
}

.tone-flat {
  color: #cbd5e1;
}

.tone-gold {
  color: #f6d586;
}

@keyframes beacon-ring {
  0% {
    opacity: 0.85;
    transform: scale(0.6);
  }

  100% {
    opacity: 0;
    transform: scale(2.1);
  }
}

@keyframes watch-shimmer {
  0% {
    background-position: 100% 0;
  }

  100% {
    background-position: -100% 0;
  }
}

@keyframes spark-scan-sweep {
  0% {
    transform: translateX(-110%);
  }

  100% {
    transform: translateX(310%);
  }
}

@keyframes spark-reveal-clip {
  from {
    clip-path: inset(-12px 100% -12px -12px);
  }

  to {
    clip-path: inset(-12px -12px -12px -12px);
  }
}

@keyframes spark-area-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes spark-beacon-in {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.4);
  }

  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes sync-dot-pulse {
  0%,
  100% {
    opacity: 0.4;
    transform: scale(0.8);
  }

  50% {
    opacity: 1;
    transform: scale(1.15);
  }
}

@media (max-width: 1024px) {
  .strategy-card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .strategy-card-grid,
  .core-detail-stats {
    grid-template-columns: 1fr;
  }

  .race-chart {
    height: 300px;
  }

  .intro-rule-row {
    grid-template-columns: 1fr;
    gap: 0.18rem;
  }

  .intro-factor-groups,
  .rebalance-trades-grid {
    grid-template-columns: 1fr;
  }

  .trend-stats-grid,
  .trend-stats-grid.is-five,
  .monthly-summary-grid,
  .risk-summary-grid,
  .dd-distribution-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 420px) {
  .card-return-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.55rem 0.65rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sparkline-live-beacon::after,
  .sparkline-live-beacon.is-beacon-enter,
  .sk-pill,
  .spark-scan-beam,
  .spark-svg-reveal,
  .spark-area-fade,
  .sync-pulse-dot {
    animation: none;
  }
}
</style>

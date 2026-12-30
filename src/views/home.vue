<template>
  <div
    class="home-page-wrapper"
    :class="{
      'contact-modal-open': isContactModalVisible,
      'intro-active': shouldPlayHomeIntro
    }"
  >
    <div class="home-tech-backdrop" aria-hidden="true">
      <div class="home-tech-grid"></div>
      <div class="home-tech-aurora home-tech-aurora-primary"></div>
      <div class="home-tech-aurora home-tech-aurora-secondary"></div>
      <div class="home-tech-vignette"></div>
    </div>
    <div v-if="isAdminScanVisible" class="admin-access-scan" aria-hidden="true"></div>
    <div class="main-container">
      <header class="home-masthead">
        <div class="home-brand">
          <h1 class="main-title" @click="handleBrandSecretTap">何以<span class="brand-signature">有数</span></h1>
        </div>
        <p class="subtitle">用数据理解市场，用纪律面对波动</p>
      </header>

      <section class="status-overview-strip" aria-label="市场与策略状态">
        <article
          :class="['status-overview-card', 'tech-interactive-card', 'market-thermometer-container', { 'is-interactive': isMarketSummaryReady }]"
          :style="{ '--temp-glow': marketTemperatureGlow }"
          :aria-busy="!isMarketSummaryReady"
          :aria-disabled="!isMarketSummaryReady && !marketDataLoadFailed"
          role="button"
          :tabindex="isMarketSummaryReady ? 0 : -1"
          :title="isMarketSummaryReady ? '点击查看详细图表' : undefined"
          @pointermove="handleTechCardMove($event, 2.2)"
          @pointerleave="handleTechCardLeave"
          @click="openModal"
          @keydown.enter="openModal"
          @keydown.space.prevent="openModal"
        >
          <span class="tech-card-spotlight" aria-hidden="true"></span>
          <span class="tech-card-border-beam" aria-hidden="true"></span>
          <div class="status-overview-head">
            <div class="status-overview-heading">
              <h2 class="status-overview-title">市场温度</h2>
              <span>市场情绪</span>
            </div>
            <button
              v-if="marketDataLoadFailed"
              type="button"
              class="market-data-retry"
              @click.stop="retryMarketData"
            >
              重试
            </button>
            <time v-else class="status-update-time">{{ latestDateTimeText }}</time>
          </div>

          <div class="market-overview-body">
            <div class="market-temperature-value">
              <strong>{{ animatedTemperature.toFixed(2) }}<small>°C</small></strong>
            </div>
            <div class="market-temperature-scale">
              <div class="thermometer-gauge">
                <span class="label cheap">冷</span>
                <div class="gauge-bar">
                  <div class="gauge-ticks" aria-hidden="true"></div>
                  <div class="indicator" :style="{ left: marketTemperaturePercent }">
                    <div class="indicator-head"></div>
                    <div class="indicator-line"></div>
                  </div>
                </div>
                <span class="label expensive">热</span>
              </div>
            </div>
          </div>
        </article>

        <article
          :class="['status-overview-card', 'tech-interactive-card', 'strategy-observation-card', { 'is-interactive': isStrategyObservationReady }]"
          :aria-busy="!isStrategyObservationReady"
          :aria-disabled="!isStrategyObservationReady"
          role="button"
          :tabindex="isStrategyObservationReady ? 0 : -1"
          :title="isStrategyObservationReady ? '点击查看策略横向观察' : undefined"
          @pointermove="handleTechCardMove($event, 2.2)"
          @pointerleave="handleTechCardLeave"
          @click="openStrategyObservationModal"
          @keydown.enter="openStrategyObservationModal"
          @keydown.space.prevent="openStrategyObservationModal"
        >
          <span class="tech-card-spotlight" aria-hidden="true"></span>
          <span class="tech-card-border-beam" aria-hidden="true"></span>
          <div class="status-overview-head">
            <div class="status-overview-heading">
              <h2 class="status-overview-title">策略状态</h2>
              <span>当前回撤</span>
            </div>
            <time class="status-update-time">{{ strategyObservationUpdatedAt || latestDateTimeText }}</time>
          </div>
          <div v-if="isStrategyObservationReady" class="strategy-status-list" aria-label="各策略当前回撤">
            <span
              v-for="item in strategyObservationSummary"
              :key="item.id"
              class="strategy-status-item"
              :class="item.statusClass"
              :title="`${item.name}：${item.status}，当前回撤 ${item.drawdownValue}`"
            >
              <span class="strategy-status-name">
                <i></i>
                <em>
                  {{ item.name.replace(/策略$/, '') }}<span
                    v-if="item.name.endsWith('策略')"
                    class="strategy-status-name-suffix"
                  >策略</span>
                </em>
              </span>
              <strong>{{ item.displayValue }}</strong>
              <span class="strategy-status-rail" aria-hidden="true"></span>
            </span>
          </div>
          <div v-else class="strategy-status-list strategy-status-list-loading" aria-label="策略状态加载中">
            <span v-for="item in 6" :key="`strategy-status-loading-${item}`" class="strategy-status-placeholder">
              <span class="strategy-status-placeholder-name"></span>
              <span class="strategy-status-placeholder-value"></span>
              <span class="strategy-status-placeholder-rail" aria-hidden="true"></span>
            </span>
          </div>
        </article>
      </section>

      <section
        class="realtime-nav-panel"
        aria-label="策略实时净值预览"
        :aria-busy="homeRealtimeRefreshState === 'refreshing'"
      >
        <span class="realtime-refresh-live" aria-live="polite">{{ homeRealtimeRefreshLiveMessage }}</span>
        <div class="home-section-head">
          <h2 class="home-section-title">
            <span class="section-accent-bar" aria-hidden="true"></span>
            <span>策略表现</span>
            <small class="section-en-tag" aria-hidden="true">REALTIME NAV</small>
          </h2>
          <span class="section-divider-line" aria-hidden="true"></span>
          <router-link to="/strategy-watch" class="section-entry-link">
            <span>策略全景</span>
          </router-link>
        </div>
        <div class="realtime-nav-grid realtime-six-grid">
          <article
            v-for="item in displayStrategyRealtimeNavs"
            :key="item.id"
            :class="[
              'realtime-nav-card',
              'realtime-six-card',
              'tech-interactive-card',
              {
                'is-refreshing': homeRealtimeRefreshState === 'refreshing',
                'is-interactive': item.isLoaded
              }
            ]"
            :style="{ '--accent-color': item.accent, '--card-beam-color': item.accent }"
            :aria-disabled="!item.isLoaded"
            role="button"
            :tabindex="item.isLoaded ? 0 : -1"
            @pointermove="handleTechCardMove($event, 3.4)"
            @pointerleave="handleTechCardLeave"
            @click="openRealtimeChartModal(item)"
            @keydown.enter="openRealtimeChartModal(item)"
          >
            <span class="tech-card-spotlight" aria-hidden="true"></span>
            <span class="tech-card-border-beam" aria-hidden="true"></span>
            <div class="realtime-card-top">
              <span class="strategy-name">{{ item.name }}</span>
              <span
                v-if="homeRealtimeRefreshState !== 'idle'"
                :class="['realtime-card-time', 'realtime-card-refresh-status', `is-${homeRealtimeRefreshState}`]"
              >
                <i v-if="homeRealtimeRefreshState === 'refreshing'" aria-hidden="true"></i>
                {{ homeRealtimeRefreshLabel }}
              </span>
              <span v-else class="realtime-card-time">{{ item.isLoaded ? item.updatedAt : '--' }}</span>
            </div>
            <div class="realtime-card-value">
              <span>当日涨幅</span>
              <strong :class="getRealtimeTone(item.dailyReturn, item.isLoaded)">
                {{ formatAnimatedRealtimePercent(item) }}
              </strong>
            </div>
            <div class="realtime-card-chart">
              <svg viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient :id="`spark-grad-${item.id}`" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" :stop-color="item.accent" stop-opacity="0.34" />
                    <stop offset="72%" :stop-color="item.accent" stop-opacity="0.06" />
                    <stop offset="100%" :stop-color="item.accent" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <line
                  v-if="item.isLoaded"
                  class="realtime-chart-zero-line"
                  x1="0"
                  x2="120"
                  :y1="sparklineZeroY(item)"
                  :y2="sparklineZeroY(item)"
                />
                <polygon
                  v-if="item.isLoaded"
                  :key="`${item.id}-preview-spark-area-${item.updatedAt}-${item.intraday.length}`"
                  class="realtime-chart-area"
                  :style="{ fill: `url(#spark-grad-${item.id})` }"
                  :points="sparklineAreaPoints(item)"
                />
                <polyline
                  v-if="item.isLoaded"
                  :key="`${item.id}-preview-spark-glow-${item.updatedAt}-${item.intraday.length}`"
                  class="realtime-chart-line-glow"
                  :points="sparklinePoints(item)"
                  pathLength="1"
                />
                <polyline
                  v-if="item.isLoaded"
                  :key="`${item.id}-preview-spark-line-${item.updatedAt}-${item.intraday.length}`"
                  class="realtime-chart-line"
                  :points="sparklinePoints(item)"
                  pathLength="1"
                />
              </svg>
              <span
                v-if="item.isLoaded && sparklineEndCoords(item)"
                class="sparkline-live-beacon"
                :style="{
                  left: `${sparklineEndCoords(item)!.xPercent}%`,
                  top: `${sparklineEndCoords(item)!.yPercent}%`
                }"
                aria-hidden="true"
              ></span>
            </div>
            <div class="realtime-return-grid">
              <span>
                <em>本月</em>
                <strong :class="getRealtimeTone(item.monthReturn, item.isLoaded)">
                  {{ formatRealtimePercent(item.monthReturn, item.isLoaded) }}
                </strong>
              </span>
              <span>
                <em>今年</em>
                <strong :class="getRealtimeTone(item.yearReturn, item.isLoaded)">
                  {{ formatRealtimePercent(item.yearReturn, item.isLoaded) }}
                </strong>
              </span>
            </div>
          </article>
        </div>
      </section>

      <section class="home-tools-section" aria-labelledby="home-tools-title">
        <div class="home-section-head">
          <h2 id="home-tools-title" class="home-section-title">
            <span class="section-accent-bar" aria-hidden="true"></span>
            <span>策略与工具</span>
            <small class="section-en-tag" aria-hidden="true">QUANT MODULES</small>
          </h2>
          <span class="section-divider-line" aria-hidden="true"></span>
        </div>
        <nav class="quick-menu-grid" aria-label="策略菜单">
          <button
            v-for="card in visibleFeatureCards"
            :key="card.id"
            type="button"
            :class="['quick-menu-card', 'tech-interactive-card', card.cssClass, { 'disabled-card': card.vipOnly && !userStore.isVip }]"
            @pointermove="handleTechCardMove($event, 2.8)"
            @pointerleave="handleTechCardLeave"
            @click="handleCardClick(card)"
          >
            <span class="tech-card-spotlight" aria-hidden="true"></span>
            <span class="tech-card-border-beam" aria-hidden="true"></span>
            <span v-if="!(card.vipOnly && !userStore.isVip)" class="quick-menu-arrow" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none">
                <path d="M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span v-if="card.vipOnly && !userStore.isVip" class="quick-menu-lock-overlay" aria-hidden="true">
              <span class="quick-menu-lock-badge">
                <svg viewBox="0 0 24 24" fill="none">
                  <rect x="5" y="11" width="14" height="10" rx="2.5" stroke="currentColor" stroke-width="1.7" />
                  <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
                  <circle cx="12" cy="16" r="1.25" fill="currentColor" />
                </svg>
                <span>PRO 专属</span>
              </span>
            </span>
            <span class="quick-menu-head">
              <span class="quick-menu-icon">
                <HomeTerminalIcon :type="card.iconType" />
              </span>
              <span class="quick-menu-title-wrap">
                <strong>{{ card.title }}</strong>
                <small v-if="card.vipOnly && !userStore.isVip">PRO</small>
              </span>
            </span>
            <span class="quick-menu-desc">{{ card.description }}</span>
          </button>
        </nav>
      </section>

      <footer class="user-actions-footer">
        <div class="command-dock">
          <span class="membership-status">
            <span class="membership-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none">
                <path
                  d="M3.2 14.2L2.2 6.6L6.6 9.8L10 4.2L13.4 9.8L17.8 6.6L16.8 14.2H3.2Z"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linejoin="round"
                />
                <path d="M4.2 16.5H15.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </span>
            <span>{{ membershipStatusText }}</span>
          </span>
          <span class="dock-divider" aria-hidden="true"></span>
          <div class="actions-wrapper">
            <button type="button" class="action-link action-button" @click="openRechargeModal">会员充值</button>
            <button type="button" class="action-link action-button" @click="openPasswordModal">修改密码</button>
            <button
              type="button"
              class="action-link action-button"
              :title="notificationEntryTitle"
              @click="openNotificationModal"
            >
              通知设置
            </button>
            <button type="button" class="action-link action-button" @click="openWelcomeModal(false)">新手指引</button>
            <button type="button" class="action-link action-button" @click="openContactModal">关注与交流</button>
            <button type="button" class="action-link action-button action-button-danger" :disabled="isLoggingOut" @click="isLogoutModalVisible = true">
              {{ isLoggingOut ? '正在退出…' : '退出登录' }}
            </button>
          </div>
        </div>
      </footer>
    </div>

    <HomeLogoutModal
      :visible="isLogoutModalVisible"
      :is-logging-out="isLoggingOut"
      @close="closeLogoutModal"
      @confirm="handleLogout"
    />

    <HomeContactModal
      :visible="isContactModalVisible"
      @close="closeContactModal"
    />

    <Transition name="modal-fade">
      <div v-if="isModalVisible" class="modal-backdrop" @click="closeModal">
        <div class="modal-content market-temp-modal-content" @click.stop>
          <div class="modal-header">
            <h3>市场温度与指数走势</h3>
            <ModalCloseButton aria-label="关闭市场温度弹窗" @click="closeModal" />
          </div>
          <div class="modal-body">
            <StrategyLoading
              v-if="marketHistoryLoadState === 'loading'"
              mode="panel"
              title="正在加载市场历史"
              description="同步市场温度与中证全指历史走势"
              monogram="MKT"
            />
            <div v-else-if="marketHistoryLoadState === 'error'" class="loading-state">
              <span>市场历史加载失败</span>
              <button type="button" class="market-data-retry" @click="fetchMarketHistory">重试</button>
            </div>
            <div v-else class="market-modal-chart-panel">
              <div class="market-modal-toolbar">
                <div class="xk-chips market-range-chips" role="group" aria-label="市场温度快捷时间范围">
                  <button
                    v-for="preset in MARKET_RANGE_PRESETS"
                    :key="preset.key"
                    type="button"
                    class="xk-chip"
                    :class="{ active: activeMarketRangePreset === preset.key }"
                    @click="applyMarketRangePreset(preset.key)"
                  >
                    {{ preset.label }}
                  </button>
                </div>
                <ChartDateRangePicker
                  v-model:start="marketRangeStart"
                  v-model:end="marketRangeEnd"
                  :min-date="marketMinDate"
                  :max-date="marketMaxDate"
                  accent="#38bdf8"
                  title="市场温度走势时间范围"
                  @apply="handleMarketCustomRangeApply"
                />
              </div>
              <div ref="echartContainer" class="echart-container"></div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div
        v-if="isStrategyObservationModalVisible"
        class="modal-backdrop strategy-observation-backdrop"
        @click="closeStrategyObservationModal"
      >
        <div
          class="modal-content strategy-observation-modal-content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="strategy-observation-title"
          @click.stop
        >
          <div class="modal-header">
            <div>
              <h3 id="strategy-observation-title">策略观察</h3>
            </div>
            <ModalCloseButton aria-label="关闭策略观察弹窗" @click="closeStrategyObservationModal" />
          </div>
          <StrategyLoading
            v-if="strategyObservationLoadState === 'loading'"
            mode="panel"
            title="正在分析策略状态"
            description="计算回撤、历史分位与风险温度，请稍候"
            icon-type="strategy-observation"
          />
          <div v-else-if="strategyObservationLoadState === 'error'" class="loading-state">
            <span>策略回撤数据加载失败</span>
            <button type="button" class="market-data-retry" @click="fetchStrategyObservationDetails">重试</button>
          </div>
          <div v-else class="strategy-observation-modal-body">
            <section
              v-if="hasObservationOverviewData"
              class="strategy-observation-overview-charts"
              aria-label="策略状态全景图"
            >
              <div class="strategy-observation-chart-card">
                <div class="strategy-observation-chart-header">
                  <span>趋势 × 风险象限</span>
                  <small>点击节点定位卡片</small>
                </div>
                <VChart
                  class="strategy-observation-chart"
                  :option="observationQuadrantOption"
                  autoresize
                  @click="handleObservationChartClick"
                />
              </div>
              <div class="strategy-observation-chart-card">
                <div class="strategy-observation-chart-header">
                  <span>回撤深度与历史分位</span>
                  <small>虚线为 80% 深跌修复线</small>
                </div>
                <VChart
                  class="strategy-observation-chart"
                  :option="observationDrawdownOption"
                  autoresize
                  @click="handleObservationChartClick"
                />
              </div>
            </section>

            <div class="strategy-observation-modal-list">
              <article
                v-for="item in strategyObservationItems"
                :key="item.id"
                :data-observation-id="item.id"
                class="strategy-observation-modal-item"
                :class="[item.statusClass, { 'is-highlighted': highlightedObservationId === item.id }]"
              >
                <div class="strategy-observation-modal-top">
                  <div>
                    <strong>{{ item.name }}</strong>
                    <span class="strategy-observation-status-pill">{{ item.status }}</span>
                    <em
                      class="strategy-observation-regime-pill"
                      :class="`tone-${getObservationRegimeTag(item).tone}`"
                    >
                      {{ getObservationRegimeTag(item).label }}
                    </em>
                  </div>
                  <time v-if="item.latestDate">{{ item.latestDate }}</time>
                </div>
                <p v-if="item.dataState === 'invalid'" class="strategy-observation-error">
                  数据异常：{{ item.errorMessage }}
                </p>
                <template v-else>
                  <section class="strategy-observation-section" aria-label="核心状态指标">
                    <div
                      class="strategy-observation-metric-grid strategy-observation-core-grid"
                      :class="item.isNewHigh ? 'is-new-high-grid' : 'is-drawdown-grid'"
                    >
                      <div
                        v-for="metric in getObservationCoreMetrics(item)"
                        :key="metric.key"
                        class="strategy-observation-metric"
                        :class="metric.tone ? `tone-${metric.tone}` : ''"
                      >
                        <span class="strategy-observation-metric-label">
                          {{ metric.label }}
                          <HelpTooltip
                            icon="help"
                            size="sm"
                            accent="#38bdf8"
                            title="指标说明"
                            :aria-label="`解释：${metric.label}`"
                            :max-width="320"
                            :text="metric.help"
                          />
                        </span>
                        <strong>{{ metric.display }}</strong>
                      </div>
                    </div>
                  </section>

                  <div v-if="!item.isNewHigh" class="strategy-observation-recovery-meter">
                    <div class="strategy-observation-recovery-meta">
                      <span>谷底 {{ formatOptionalObservationDrawdown(item.currentMaxDrawdownPercent) }}</span>
                      <strong>已修复 {{ formatObservationPercent(item.recoveryProgressPercent) }}</strong>
                      <span>前高 0.00%</span>
                    </div>
                    <div
                      class="strategy-observation-recovery-track"
                      :style="{ '--recovery-progress': `${getObservationRecoveryPercent(item)}%` }"
                      role="progressbar"
                      aria-valuemin="0"
                      aria-valuemax="100"
                      :aria-valuenow="getObservationRecoveryPercent(item)"
                      :aria-valuetext="`修复进度 ${formatObservationPercent(item.recoveryProgressPercent)}`"
                    >
                      <span class="strategy-observation-recovery-fill"></span>
                      <i class="strategy-observation-recovery-dot"></i>
                    </div>
                  </div>
                  <div v-else class="strategy-observation-newhigh-ribbon">
                    <i class="strategy-observation-newhigh-dot"></i>
                    <span>处于历史新高区间 · 连续 {{ item.consecutiveHighDays || 1 }} 个交易日创出新高</span>
                  </div>

                  <section class="strategy-observation-section" aria-label="正交状态温度">
                    <div
                      class="strategy-observation-metric-grid strategy-observation-temperature-grid"
                      :class="{ 'has-three-temps': getObservationTemperatureMetrics(item).length === 3 }"
                    >
                      <div
                        v-for="metric in getObservationTemperatureMetrics(item)"
                        :key="metric.key"
                        class="strategy-observation-temperature"
                        :class="`is-${metric.tone}`"
                      >
                        <div class="strategy-observation-temperature-label">
                          <span class="strategy-observation-metric-label">
                            {{ metric.label }}
                            <HelpTooltip
                              icon="help"
                              size="sm"
                              accent="#38bdf8"
                              title="指标说明"
                              :aria-label="`解释：${metric.label}`"
                              :max-width="320"
                              :text="metric.help"
                            />
                          </span>
                          <span class="strategy-observation-temp-value">
                            <em v-if="metric.tag">{{ metric.tag }}</em>
                            <strong>{{ metric.display }}</strong>
                          </span>
                        </div>
                        <div
                          v-if="metric.value !== null"
                          class="strategy-observation-progress"
                          :style="{ '--progress-value': `${metric.value}%` }"
                          role="progressbar"
                          aria-valuemin="0"
                          aria-valuemax="100"
                          :aria-valuenow="metric.value"
                          :aria-valuetext="`${metric.label} ${metric.display}`"
                        >
                          <span></span>
                        </div>
                        <p v-else-if="metric.note" class="strategy-observation-temperature-note">{{ metric.note }}</p>
                      </div>
                    </div>
                  </section>
                </template>
              </article>
            </div>
          </div>
          <p class="strategy-observation-disclaimer">
            以上数据根据策略历史净值计算，仅用于观察策略所处阶段，不代表明确交易建议。
          </p>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="selectedRealtimeNav" class="modal-backdrop realtime-chart-backdrop" @click="closeRealtimeChartModal">
        <div
          class="modal-content realtime-chart-modal-content"
          :style="{ '--accent-color': selectedRealtimeNav.accent }"
          @click.stop
        >
          <div class="modal-header realtime-chart-header">
            <div class="realtime-header-title-group">
              <span class="realtime-header-dot" aria-hidden="true"></span>
              <h3>{{ selectedRealtimeNav.name }}</h3>
              <span class="realtime-header-updated">
                更新于 {{ selectedRealtimeNav.isLoaded ? selectedRealtimeNav.updatedAt : '--' }}
              </span>
            </div>
            <div class="realtime-header-actions">
              <div class="realtime-modal-nav" role="group" aria-label="切换策略">
                <button
                  type="button"
                  title="上一个策略 (←)"
                  aria-label="上一个策略"
                  :disabled="(realtimeModalStrategyPosition?.total ?? 0) < 2"
                  @click="switchRealtimeModalStrategy(-1)"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14.5 6.5 9 12l5.5 5.5" />
                  </svg>
                </button>
                <span v-if="realtimeModalStrategyPosition" class="realtime-modal-nav-index">
                  {{ realtimeModalStrategyPosition.current }}/{{ realtimeModalStrategyPosition.total }}
                </span>
                <button
                  type="button"
                  title="下一个策略 (→)"
                  aria-label="下一个策略"
                  :disabled="(realtimeModalStrategyPosition?.total ?? 0) < 2"
                  @click="switchRealtimeModalStrategy(1)"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9.5 6.5 15 12l-5.5 5.5" />
                  </svg>
                </button>
              </div>
              <button
                type="button"
                class="realtime-modal-refresh-btn"
                :class="{ 'is-spinning': isRealtimeModalRefreshing }"
                :disabled="isRealtimeModalRefreshing || realtimeModalRefreshCooldownSec > 0"
                :title="realtimeModalRefreshTitle"
                aria-label="刷新最新走势、持仓与调仓状态"
                @click="refreshSelectedRealtimeModal(true)"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.68" />
                  <path d="M20 4.5v4.2h-4.2" />
                  <path d="M20 12a8 8 0 0 1-13.66 5.66L4 15.32" />
                  <path d="M4 19.5v-4.2h4.2" />
                </svg>
              </button>
              <router-link class="realtime-detail-link" :to="realtimeDetailRoutes[selectedRealtimeNav.id]" @click="closeRealtimeChartModal">
                <span>查看策略详情</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </router-link>
              <ModalCloseButton aria-label="关闭弹窗" @click="closeRealtimeChartModal" />
            </div>
          </div>

          <div class="realtime-modal-body">
            <div class="realtime-modal-primary">
              <div class="realtime-chart-metrics">
                <div>
                  <span>当日涨幅</span>
                  <strong :class="getRealtimeTone(selectedRealtimeNav.dailyReturn, selectedRealtimeNav.isLoaded)">
                    {{ formatRealtimePercent(selectedRealtimeNav.dailyReturn, selectedRealtimeNav.isLoaded) }}
                  </strong>
                </div>
                <div>
                  <span>本月涨幅</span>
                  <strong :class="getRealtimeTone(selectedRealtimeNav.monthReturn, selectedRealtimeNav.isLoaded)">
                    {{ formatRealtimePercent(selectedRealtimeNav.monthReturn, selectedRealtimeNav.isLoaded) }}
                  </strong>
                </div>
                <div>
                  <span>今年涨幅</span>
                  <strong :class="getRealtimeTone(selectedRealtimeNav.yearReturn, selectedRealtimeNav.isLoaded)">
                    {{ formatRealtimePercent(selectedRealtimeNav.yearReturn, selectedRealtimeNav.isLoaded) }}
                  </strong>
                </div>
              </div>
              <div class="realtime-chart-toolbar">
                <div class="realtime-chart-period-title">
                  <strong>{{ realtimeChartPeriods[realtimeChartPeriod] }}走势</strong>
                  <small v-if="realtimeChartPeriod === 'day'">09:30 – 15:00</small>
                  <small v-else-if="realtimeHistoryChart">{{ realtimeHistoryChart.range }}</small>
                  <small v-else class="realtime-chart-range-placeholder" aria-hidden="true">&nbsp;</small>
                </div>
                <div class="realtime-chart-periods" :data-period="realtimeChartPeriod" role="group" aria-label="走势周期">
                  <button
                    v-for="(label, period) in realtimeChartPeriods"
                    :key="period"
                    type="button"
                    :aria-pressed="realtimeChartPeriod === period"
                    @click="selectRealtimeChartPeriod(period)"
                  >{{ label }}</button>
                </div>
              </div>
              <div
                v-if="realtimeChartPeriod === 'day'"
                class="realtime-large-chart"
                @mousemove="handleRealtimeChartHover($event, selectedRealtimeNav)"
                @mouseleave="clearRealtimeChartHover"
              >
                <svg viewBox="0 0 640 260" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="0" y1="52" x2="640" y2="52" />
                  <line x1="0" y1="104" x2="640" y2="104" />
                  <line x1="0" y1="156" x2="640" y2="156" />
                  <line x1="0" y1="208" x2="640" y2="208" />
                  <line class="session-divider" x1="320" y1="0" x2="320" y2="260" />
                  <polygon
                    v-if="selectedRealtimeNav.isLoaded"
                    :key="`${selectedRealtimeNav.id}-large-area-${selectedRealtimeNav.updatedAt}-${selectedRealtimeNav.intraday.length}`"
                    class="realtime-chart-area"
                    :points="largeChartAreaPoints(selectedRealtimeNav)"
                  />
                  <line
                    v-if="selectedRealtimeNav.isLoaded"
                    class="zero-baseline"
                    x1="0"
                    :y1="largeChartZeroY(selectedRealtimeNav)"
                    x2="640"
                    :y2="largeChartZeroY(selectedRealtimeNav)"
                  />
                  <text
                    v-if="selectedRealtimeNav.isLoaded"
                    class="zero-baseline-label"
                    x="8"
                    :y="largeChartZeroLabelY(selectedRealtimeNav)"
                  >0%</text>
                  <polyline
                    v-if="selectedRealtimeNav.isLoaded"
                    :key="`${selectedRealtimeNav.id}-large-line-${selectedRealtimeNav.updatedAt}-${selectedRealtimeNav.intraday.length}`"
                    class="realtime-chart-line"
                    :points="largeChartPoints(selectedRealtimeNav)"
                    pathLength="1"
                  />
                  <template v-if="realtimeChartHover">
                    <line
                      class="hover-guide"
                      :x1="realtimeChartHover.plotX"
                      y1="0"
                      :x2="realtimeChartHover.plotX"
                      y2="260"
                    />
                    <circle
                      class="hover-point"
                      :cx="realtimeChartHover.plotX"
                      :cy="realtimeChartHover.plotY"
                      r="5"
                    />
                  </template>
                </svg>
                <div class="realtime-chart-axis">
                  <span
                    v-for="tick in realtimeChartAxis"
                    :key="tick.label"
                    :style="{ left: tick.left }"
                  >
                    {{ tick.label }}
                  </span>
                </div>
                <div
                  v-if="realtimeChartHover"
                  class="realtime-chart-tooltip"
                  :style="{ left: `${realtimeChartHover.x}px`, top: `${realtimeChartHover.y}px` }"
                >
                  <span>{{ realtimeChartHover.time }}</span>
                  <strong>{{ formatRealtimeAmount(realtimeChartHover.amount) }}</strong>
                  <em :class="getRealtimeTone(realtimeChartHover.change)">
                    {{ formatRealtimePercent(realtimeChartHover.change) }}
                  </em>
                </div>
              </div>
              <div v-else class="realtime-large-chart">
                <VChart
                  v-if="realtimeHistoryChart"
                  class="realtime-history-chart"
                  :option="realtimeHistoryChart.option"
                  autoresize
                />
                <div v-else class="realtime-history-chart realtime-history-status" role="status">
                  <StrategyLoading
                    v-if="realtimeHistory.loading"
                    mode="inline"
                    title="正在加载区间走势"
                    description="同步策略历史净值曲线"
                    monogram="NAV"
                  />
                  <template v-else-if="realtimeHistory.failed">
                    <span>走势加载失败</span>
                    <button type="button" @click="selectRealtimeChartPeriod(realtimeChartPeriod)">重试</button>
                  </template>
                  <span v-else>暂无该周期的走势数据</span>
                </div>
              </div>
            </div>

            <aside class="realtime-modal-aside" aria-label="调仓动态与实时持仓">
              <div v-if="isSelectedStrategyVipLocked" class="realtime-vip-lock-card">
                <div class="realtime-vip-lock-head">
                  <span class="realtime-vip-lock-badge">会员专享</span>
                  <span v-if="selectedStrategyScheduleLabel" class="realtime-vip-lock-schedule">{{ selectedStrategyScheduleLabel }}</span>
                </div>
                <h4>解锁今日调仓与实时持仓</h4>
                <p class="realtime-vip-lock-desc">
                  该策略的调仓动态与实时持仓仅对会员开放；「全天候策略」支持所有用户免费完整查看。
                </p>
                <ul class="realtime-vip-lock-list">
                  <li>
                    <strong>今日调仓动态</strong>
                    <span>同步查看当日是否触发换仓及具体调入 / 调出明细</span>
                  </li>
                  <li>
                    <strong>当前实时持仓</strong>
                    <span>查看最新持仓标的、权重比例与盘中涨跌表现</span>
                  </li>
                  <li>
                    <strong>自动调仓推送</strong>
                    <span>支持绑定微信 / Bark，信号触发时系统主动提醒</span>
                  </li>
                </ul>
                <button
                  type="button"
                  class="realtime-vip-lock-cta"
                  @click="closeRealtimeChartModal(); openRechargeModal()"
                >
                  开通会员解锁全部策略 ›
                </button>
              </div>
              <template v-else>
              <div
                v-if="rebalanceLoadingCardId === selectedRealtimeNav.id && !selectedRebalanceSignal"
                class="realtime-rebalance-banner is-loading"
              >
                <div class="realtime-rebalance-banner-head">
                  <div class="realtime-rebalance-banner-title">
                    <span class="realtime-rebalance-pill">核对中</span>
                    <strong>今日调仓动态</strong>
                  </div>
                </div>
                <p class="realtime-rebalance-banner-summary">正在同步最新调仓状态与执行清单…</p>
              </div>
              <div
                v-else-if="selectedRebalanceSignal"
                :class="['realtime-rebalance-banner', selectedRebalanceSignal.hasActionToday ? 'is-action' : 'is-calm']"
              >
                <div class="realtime-rebalance-banner-head">
                  <div class="realtime-rebalance-banner-title">
                    <span class="realtime-rebalance-pill">{{ selectedRebalanceSignal.actionLabel }}</span>
                    <strong>{{ selectedRebalanceSignal.isTradingDay === false ? '调仓动态' : '今日调仓动态' }}</strong>
                  </div>
                  <span class="realtime-rebalance-schedule">{{ selectedRebalanceSignal.scheduleText }}</span>
                </div>
                <p class="realtime-rebalance-banner-summary">{{ selectedRebalanceSignal.summary }}</p>
                <div v-if="selectedRebalanceSignal.extraWarnings.length" class="realtime-rebalance-warnings">
                  <span v-for="warn in selectedRebalanceSignal.extraWarnings" :key="warn">{{ warn }}</span>
                </div>
                <button
                  v-if="selectedRebalanceSignal.hasActionToday && selectedRebalanceSignal.holdingsLocked"
                  type="button"
                  class="realtime-rebalance-unlock"
                  @click="closeRealtimeChartModal(); openRechargeModal()"
                >
                  开通会员查看调入 / 调出明细 ›
                </button>
                <div
                  v-else-if="selectedRebalanceSignal.buys.length || selectedRebalanceSignal.sells.length"
                  class="realtime-rebalance-tags"
                >
                  <span
                    v-for="b in selectedRebalanceSignal.buys"
                    :key="`buy-${b.code}`"
                    class="realtime-rebalance-tag is-buy"
                  >
                    调入：{{ b.name }} ({{ b.code }})
                  </span>
                  <span
                    v-for="s in selectedRebalanceSignal.sells"
                    :key="`sell-${s.code}`"
                    class="realtime-rebalance-tag is-sell"
                  >
                    调出：{{ s.name }} ({{ s.code }})
                  </span>
                </div>
              </div>

              <section class="realtime-holdings-panel">
                <div class="realtime-holdings-head">
                  <strong>当前实时持仓</strong>
                  <span v-if="selectedRealtimeNav.hasHoldingsAccess !== false && selectedRealtimeNav.allocation?.length">
                    {{ selectedRealtimeNav.allocation.length }} 项
                  </span>
                </div>
                <button
                  v-if="selectedRealtimeNav.hasHoldingsAccess === false"
                  type="button"
                  class="realtime-allocation-locked"
                  @click="closeRealtimeChartModal(); openRechargeModal()"
                >
                  <span>会员可查看实时持仓配置</span>
                  <span class="realtime-allocation-unlock">开通会员解锁 ›</span>
                </button>
                <div v-else-if="selectedRealtimeNav.allocation?.length" class="realtime-holdings-list">
                  <div
                    v-for="asset in selectedRealtimeNav.allocation"
                    :key="asset.id"
                    :class="['realtime-holding-row', { 'is-take-profit': asset.takeProfitTriggered === true }]"
                  >
                    <div class="realtime-holding-name">
                      <span :title="asset.name">{{ asset.name }}</span>
                      <small v-if="asset.code">{{ asset.code }}</small>
                      <em v-if="asset.takeProfitTriggered === true" class="realtime-take-profit-badge">已止盈</em>
                    </div>
                    <div class="realtime-holding-figures">
                      <strong>{{ formatAllocationPercent(asset.weight) }}</strong>
                      <em
                        :class="
                          asset.takeProfitTriggered === true
                            ? 'realtime-take-profit-value'
                            : getRealtimeTone(asset.return ?? 0, asset.return !== null && asset.return !== undefined)
                        "
                      >
                        {{ formatRealtimePercent(asset.return ?? 0, asset.return !== null && asset.return !== undefined) }}
                      </em>
                    </div>
                  </div>
                </div>
                <p v-else class="realtime-holdings-empty">暂无实时持仓明细</p>
              </section>
              </template>
            </aside>
          </div>
        </div>
      </div>
    </Transition>

    <HomeWelcomeModal
      :visible="isWelcomeModalVisible"
      :show-trial-badge="isWelcomeTrialVisible"
      @close="isWelcomeModalVisible = false"
      @open-notification="openNotificationFromWelcome"
    />

    <HomePasswordModal
      :visible="isPasswordModalVisible"
      @close="isPasswordModalVisible = false"
    />

    <HomeNotificationModal
      :visible="isNotificationModalVisible"
      :intro-visible="isNotificationIntroModalVisible"
      :is-vip="Boolean(userStore.isVip)"
      :cached-settings="userStore.userInfo?.notificationSettings ?? null"
      @close="isNotificationModalVisible = false"
      @close-intro="isNotificationIntroModalVisible = false"
      @open-recharge="openRechargeModal"
      @updated="handleNotificationSettingsUpdated"
    />

    <HomeRechargeModal
      :visible="isRechargeModalVisible"
      @close="isRechargeModalVisible = false"
    />

  </div>
</template>

<script lang="ts">
  let hasPlayedHomeIntro = false
</script>

<script setup lang="ts">
  import { ref, computed, watch, nextTick, onMounted, onUnmounted, inject } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { auth } from '@/lib/cloudbase'
  import { invalidateAuthSession } from '@/services/authSession'
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import * as echarts from '@/plugins/echarts/core'
  import { XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/core'
  import {
      createEvilStrategyLineVisual,
      EVIL_CHART_BASE_OPTIONS,
      formatEvilMultiSeriesTooltip,
      formatEvilTooltipCard,
      hexToRgba
  } from '@/plugins/echarts/evilChartPreset'
  import VChart from 'vue-echarts'
  import { prepareStrategySeries, type StrategySeries } from '@/utils/strategyMetrics'
  import { getNotificationSummary } from '@/utils/notificationKey'
  import { useUserStore } from '@/store/user'
  import HomeTerminalIcon from '@/components/HomeTerminalIcon.vue'
  import HomeLogoutModal from '@/components/home/HomeLogoutModal.vue'
  import HomeContactModal from '@/components/home/HomeContactModal.vue'
  import HomeWelcomeModal from '@/components/home/HomeWelcomeModal.vue'
  import HomePasswordModal from '@/components/home/HomePasswordModal.vue'
  import HomeNotificationModal from '@/components/home/HomeNotificationModal.vue'
  import HomeRechargeModal from '@/components/home/HomeRechargeModal.vue'
  import '@/styles/home-account-modal.css'

  const showMessage: any = inject('showMessage')
  const userStore: any = useUserStore()
  const route = useRoute()
  const router = useRouter()
  const isLoggingOut = ref(false)
  const isLogoutModalVisible = ref(false)
  const closeLogoutModal = () => {
      if (!isLoggingOut.value) isLogoutModalVisible.value = false
  }
  const handleLogout = async () => {
      if (isLoggingOut.value) return
      isLoggingOut.value = true
      try {
          await userStore.logout()
          invalidateAuthSession()
          await router.replace('/login')
      } finally {
          isLoggingOut.value = false
      }
  }
  const shouldPlayHomeIntro = ref(!hasPlayedHomeIntro)
  hasPlayedHomeIntro = true

  // console.log(userStore.userInfo.admin)

  // --- 接口定义 ---
  interface FeatureCard {
      id: number
      title: string
      description: string
      iconType: string
      cssClass: string
      link: string
      vipOnly?: boolean
      adminOnly?: boolean
      capability?: string
  }
  interface StarDataItem {
      day: string
      star: number
      china_index: number
  }
  interface ProcessedDataItem extends StarDataItem {
      temperature: number
  }

  interface StrategyAllocation {
      id: string
      name: string
      code?: string
      weight: number
      targetWeight?: number
      return?: number | null
      takeProfitTriggered?: boolean
      takeProfitTime?: string
  }

  interface StrategyRealtimeNav {
      id: string
      name: string
      nav: number
      amount: number
      baseAmount?: number
      realtimeIndexValue?: number
      dailyReturn: number
      monthReturn: number
      yearReturn: number
      updatedAt: string
      updatedDate?: string
      updatedMinute?: string
      accent: string
      trend: number[]
      intraday: number[]
      intradayTimes?: string[]
      allocation?: StrategyAllocation[]
      hasHoldingsAccess?: boolean
      isLoaded?: boolean
      isDisciplineCash?: boolean
  }

  interface RealtimeChartHover {
      x: number
      y: number
      plotX: number
      plotY: number
      time: string
      amount: number
      change: number
  }

  interface StrategyObservationItem {
      id: string
      name: string
      dataState: 'ready' | 'invalid'
      errorMessage: string | null
      status: '回撤中' | '修复中' | '创新高' | '数据异常'
      statusClass: 'drawdown' | 'repairing' | 'new-high' | 'invalid'
      summary: string
      isNewHigh: boolean
      drawdownPercent: number | null
      currentMaxDrawdownPercent: number | null
      drawdownPercentile: number | null
      depthPercentile: number | null
      volatilityRatio: number | null
      es95Percentile: number | null
      ram60: number | null
      daysSinceLastHigh: number | null
      currentDrawdownDays: number | null
      currentRecoveryDays: number | null
      recoveryProgressPercent: number | null
      consecutiveHighDays: number | null
      trendTemperature: number | null
      repairTemperature: number | null
      inRepairZone: boolean | null
      riskPressure: number | null
      latestDate: string | null
  }

  interface StrategyObservationMetric {
      key: string
      label: string
      display: string
      help: string
      tone?: 'positive' | 'negative' | 'accent' | 'neutral'
  }

  interface StrategyObservationTemperatureMetric extends Omit<StrategyObservationMetric, 'tone'> {
      value: number | null
      note: string
      tone: 'trend' | 'repair' | 'risk-low' | 'risk-medium' | 'risk-high' | 'risk-neutral'
      tag: string
  }

  const strategyObservationItems = ref<StrategyObservationItem[]>([])
  const strategyObservationUpdatedAt = ref('')
  const strategyObservationLoadState = ref<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const highlightedObservationId = ref<string | null>(null)
  let observationHighlightTimer: number | null = null
  const strategyObservationHelpText = {
      currentDrawdown:
          '它是什么：当前净值距离本轮前高还有多少。\n怎么看：越接近 0，说明越接近收复前高；例如 -8% 表示当前仍低于前高约 8%。\n怎么算：（当前净值 ÷ 最近一次历史新高净值 - 1）× 100%。',
      drawdownPair:
          '它是什么：左侧是当前回撤（距前高），右侧是本轮最大回撤（峰到谷最深伤势）。\n怎么看：当前越接近 0 或越远离本轮最大回撤，说明修复越充分。\n怎么算：均为净值相对本轮历史最高净值的回撤幅度。',
      episodeDuration:
          '它是什么：合并展示本轮回撤阶段与修复阶段的持续自然日数。\n怎么看：下跌天数 + 修复天数 = 距上次创新高的总自然日数；用于配合回撤深度与修复进度判断节奏。\n怎么算：下跌天数＝峰值至谷底自然日；修复天数＝谷底至今自然日。',
      recoveryProgress:
          '它是什么：从谷底到旧前高的净值缺口已经填回多少，也就是“填坑进度”。\n怎么看：0% 表示仍在谷底，100% 表示回到旧前高；越高说明已填回的缺口越多。\n怎么算：（当前净值 - 谷底净值）÷（峰值净值 - 谷底净值）× 100%，并限制在 0%～100%。',
      consecutiveHighDays:
          '它是什么：截至当前，净值连续多少个交易日严格创出历史新高。\n怎么看：天数越多，表示近期创新高的延续性越强，但不代表未来必涨。\n怎么算：从当前向前回溯，连续统计“当日净值严格高于此前历史最高净值”的交易日数。',
      trendTemperature:
          '它是什么：综合 20、60、120、250 日风险调整动量，观察多个周期的趋势是否完整。\n怎么看：范围 0～100，越高表示多周期趋势越完整；越低表示趋势偏弱或分化，但它不是未来上涨概率。\n怎么算：各周期收益除以对应的正常波动得到 RAM，经曲线映射成分数后，按 15%／30%／35%／20% 加权。',
      repairTemperature:
          '它是什么：仅在进入深跌区（历史分位曾达 80%+）后激活，观察跌速、波动和中期方向是否企稳。\n怎么看：范围 0～100，越高代表修复证据越充分，但不代表一定反转。\n怎么算：将短期冲击缓和、波动降温与中期方向稳定分别映射为 0～100 分后等权平均；创新高后重置。',
      riskPressure:
          '它是什么：综合近期波动、尾部损失和短期下行冲击，观察当前风险是否升温。\n怎么看：范围 0～100，越高代表波动和尾部风险越热；与趋势温度不同，它不是越高越好。\n怎么算：30%×VR 历史分位 + 20%×20 日波动历史分位 + 25%×ES95 历史分位 + 25%×下行冲击严重度。',
      drawdownPercentile:
          '它是什么：当前回撤深于自身过去多少比例的有效观测。\n怎么看：分位越高，说明这次回撤对该策略自身越深、越少见；达到 80% 以上会触发“修复温度”观察。\n怎么算：在过去最多 756 个有效回撤中，统计小于等于当前回撤深度的比例；当前值不进入比较样本。'
  }

  const applyStrategyObservation = (observation: any) => {
      if (!Array.isArray(observation?.items)) return
      strategyObservationItems.value = observation.items
      strategyObservationUpdatedAt.value = observation.updatedAt || ''
  }

  const strategyObservationSummary = computed(() => {
      return strategyObservationItems.value.map(item => ({
          id: item.id,
          name: item.name,
          status: item.status,
          statusClass: item.statusClass,
          displayValue:
              item.dataState === 'invalid'
                  ? '数据异常'
                  : item.isNewHigh
                    ? '创新高'
                    : formatObservationDrawdown(item.drawdownPercent),
          drawdownValue: formatObservationDrawdown(item.drawdownPercent)
      }))
  })
  const isStrategyObservationReady = computed(() => strategyObservationSummary.value.length > 0)

  function formatObservationDrawdown(value: number | null | undefined) {
      if (!Number.isFinite(value)) return '数据不足'
      return Number(value) === 0 ? '0.00%' : `${Number(value).toFixed(2)}%`
  }

  const formatOptionalObservationDrawdown = (value: number | null | undefined) => {
      if (!Number.isFinite(value)) return '数据不足'
      return formatObservationDrawdown(Number(value))
  }

  const formatObservationPercent = (value: number | null | undefined, digits = 1) => {
      if (!Number.isFinite(value)) return '数据不足'
      return `${Math.max(0, Math.min(100, Number(value))).toFixed(digits)}%`
  }
  const formatPercentilePercent = (value: number | null | undefined) => {
      return formatObservationPercent(value, 1)
  }
  const formatObservationNumber = (value: number | null | undefined, digits = 2) => {
      return Number.isFinite(value) ? Number(value).toFixed(digits) : '数据不足'
  }

  const getObservationShortName = (name: string) => name.replace(/策略$/, '')

  const getObservationStatusColor = (statusClass: StrategyObservationItem['statusClass']) => {
      if (statusClass === 'new-high') return '#2dd4bf'
      if (statusClass === 'repairing') return '#60a5fa'
      if (statusClass === 'drawdown') return '#fb7185'
      return '#94a3b8'
  }

  const getObservationRegimeTag = (
      item: StrategyObservationItem
  ): { label: string; tone: 'calm' | 'warm' | 'caution' | 'repair' } => {
      if (item.dataState === 'invalid') return { label: '数据异常', tone: 'caution' }
      const risk = item.riskPressure ?? 0
      const trend = item.trendTemperature ?? 50
      const repair = item.repairTemperature ?? 0
      if (item.isNewHigh) {
          return risk >= 65
              ? { label: '顺风高波', tone: 'warm' }
              : { label: '顺风平稳', tone: 'calm' }
      }
      if (item.inRepairZone === true) {
          return repair >= 55
              ? { label: '深跌企稳', tone: 'repair' }
              : { label: '深跌承压', tone: 'caution' }
      }
      if (item.statusClass === 'repairing') {
          return risk >= 65
              ? { label: '修复高波', tone: 'warm' }
              : { label: '稳步修复', tone: 'repair' }
      }
      if (risk >= 65) return { label: '回撤高压', tone: 'caution' }
      if (trend >= 55) return { label: '强势浅调', tone: 'warm' }
      return { label: '常规回撤', tone: 'warm' }
  }

  const getObservationRiskTone = (
      value: number | null
  ): StrategyObservationTemperatureMetric['tone'] => {
      if (!Number.isFinite(value)) return 'risk-neutral'
      if (Number(value) < 40) return 'risk-low'
      if (Number(value) < 70) return 'risk-medium'
      return 'risk-high'
  }

  const getObservationTrendTag = (value: number | null) => {
      if (!Number.isFinite(value)) return ''
      if (Number(value) >= 60) return '偏强'
      if (Number(value) >= 40) return '中性'
      return '偏弱'
  }

  const getObservationRiskTag = (value: number | null) => {
      if (!Number.isFinite(value)) return ''
      if (Number(value) < 40) return '平稳'
      if (Number(value) < 70) return '升温'
      return '高压'
  }

  const getObservationRepairTag = (value: number | null) => {
      if (!Number.isFinite(value)) return ''
      if (Number(value) >= 60) return '证据充分'
      if (Number(value) >= 40) return '初步缓和'
      return '仍待观察'
  }

  const getObservationRecoveryPercent = (item: StrategyObservationItem) => {
      if (!Number.isFinite(item.recoveryProgressPercent)) return 0
      return Math.max(0, Math.min(100, Number(item.recoveryProgressPercent)))
  }

  const getObservationCoreMetrics = (item: StrategyObservationItem): StrategyObservationMetric[] => {
      if (item.isNewHigh) {
          return [
              {
                  key: 'currentDrawdown',
                  label: '当前回撤',
                  display: formatObservationDrawdown(item.drawdownPercent),
                  tone: 'positive',
                  help: strategyObservationHelpText.currentDrawdown
              },
              {
                  key: 'consecutiveHighDays',
                  label: '连续创新高',
                  display: `${item.consecutiveHighDays || 1}日`,
                  tone: 'positive',
                  help: strategyObservationHelpText.consecutiveHighDays
              }
          ]
      }
      return [
          {
              key: 'drawdownPair',
              label: '当前 / 最大回撤',
              display: `${formatObservationDrawdown(item.drawdownPercent)} / ${formatOptionalObservationDrawdown(item.currentMaxDrawdownPercent)}`,
              tone: 'negative',
              help: strategyObservationHelpText.drawdownPair
          },
          {
              key: 'drawdownPercentile',
              label: '回撤历史分位',
              display: formatPercentilePercent(item.drawdownPercentile),
              tone: (item.drawdownPercentile ?? 0) >= 80 ? 'negative' : 'neutral',
              help: strategyObservationHelpText.drawdownPercentile
          },
          {
              key: 'recoveryProgress',
              label: '修复进度',
              display: formatObservationPercent(item.recoveryProgressPercent),
              tone: 'accent',
              help: strategyObservationHelpText.recoveryProgress
          },
          {
              key: 'episodeDuration',
              label: '本轮历时',
              display: `跌 ${item.currentDrawdownDays ?? 0}日 / 修 ${item.currentRecoveryDays ?? 0}日`,
              tone: 'neutral',
              help: strategyObservationHelpText.episodeDuration
          }
      ]
  }

  const getObservationTemperatureMetrics = (
      item: StrategyObservationItem
  ): StrategyObservationTemperatureMetric[] => {
      const metrics: StrategyObservationTemperatureMetric[] = [
          {
              key: 'trendTemperature',
              label: '趋势温度',
              display: formatObservationNumber(item.trendTemperature, 1),
              value: item.trendTemperature,
              note: '计算窗口不足',
              tone: 'trend',
              tag: getObservationTrendTag(item.trendTemperature),
              help: strategyObservationHelpText.trendTemperature
          },
          {
              key: 'riskPressure',
              label: '风险压力',
              display: formatObservationNumber(item.riskPressure, 1),
              value: item.riskPressure,
              note: '计算窗口不足',
              tone: getObservationRiskTone(item.riskPressure),
              tag: getObservationRiskTag(item.riskPressure),
              help: strategyObservationHelpText.riskPressure
          }
      ]
      if (item.inRepairZone === true) {
          metrics.push({
              key: 'repairTemperature',
              label: '修复温度',
              display: formatObservationNumber(item.repairTemperature, 0),
              value: item.repairTemperature,
              note: '计算窗口不足',
              tone: 'repair',
              tag: getObservationRepairTag(item.repairTemperature),
              help: strategyObservationHelpText.repairTemperature
          })
      }
      return metrics
  }

  const clearObservationHighlightTimer = () => {
      if (observationHighlightTimer !== null) {
          window.clearTimeout(observationHighlightTimer)
          observationHighlightTimer = null
      }
  }

  const focusObservationCard = (strategyId: string) => {
      highlightedObservationId.value = strategyId
      clearObservationHighlightTimer()
      nextTick(() => {
          const modal = document.querySelector('.strategy-observation-modal-content')
          const card = modal?.querySelector(
              `.strategy-observation-modal-item[data-observation-id="${strategyId}"]`
          ) as HTMLElement | null
          card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      })
      observationHighlightTimer = window.setTimeout(() => {
          if (highlightedObservationId.value === strategyId) {
              highlightedObservationId.value = null
          }
          observationHighlightTimer = null
      }, 2200)
  }

  const handleObservationChartClick = (params: any) => {
      const strategyId = params?.data?.strategyId
      if (typeof strategyId === 'string' && strategyId) {
          focusObservationCard(strategyId)
      }
  }

  const hasObservationOverviewData = computed(() =>
      strategyObservationItems.value.some(item => item.dataState === 'ready')
  )

  const observationQuadrantOption = computed<echarts.EChartsOption>(() => {
      // Resolve smart label positions to avoid overlap when strategies cluster closely
      const rawPoints = strategyObservationItems.value.filter(
          item =>
              item.dataState === 'ready' &&
              Number.isFinite(item.trendTemperature) &&
              Number.isFinite(item.riskPressure)
      )
      const labelPositions = new Map<string, 'top' | 'bottom' | 'left' | 'right'>()
      const sortedForLayout = [...rawPoints].sort(
          (a, b) => Number(b.riskPressure) - Number(a.riskPressure)
      )
      for (const item of sortedForLayout) {
          const x = Number(item.trendTemperature)
          const y = Number(item.riskPressure)
          const neighbors = rawPoints.filter(other => {
              if (other.id === item.id) return false
              return (
                  Math.abs(Number(other.trendTemperature) - x) < 16 &&
                  Math.abs(Number(other.riskPressure) - y) < 14
              )
          })
          if (y > 82) {
              labelPositions.set(item.id, 'bottom')
          } else if (x > 82) {
              labelPositions.set(item.id, 'left')
          } else if (x < 18) {
              labelPositions.set(item.id, 'right')
          } else if (neighbors.length > 0) {
              const hasAbove = neighbors.some(n => Number(n.riskPressure) > y)
              const hasBelow = neighbors.some(n => Number(n.riskPressure) < y)
              const hasRight = neighbors.some(n => Number(n.trendTemperature) > x)
              if (hasAbove && hasBelow) {
                  labelPositions.set(item.id, hasRight ? 'left' : 'right')
              } else if (hasAbove) {
                  labelPositions.set(item.id, 'bottom')
              } else {
                  labelPositions.set(item.id, 'top')
              }
          } else {
              labelPositions.set(item.id, 'top')
          }
      }

      const points = rawPoints.map(item => {
          const x = Number(item.trendTemperature)
          const y = Number(item.riskPressure)
          const color = getObservationStatusColor(item.statusClass)
          const position = labelPositions.get(item.id) || 'top'
          return {
              name: getObservationShortName(item.name),
              value: [x, y],
              strategyId: item.id,
              item,
              itemStyle: {
                  color,
                  borderColor: '#0b1320',
                  borderWidth: 2,
                  shadowColor: hexToRgba(color, 0.55),
                  shadowBlur: 12
              },
              label: {
                  show: true,
                  position,
                  distance: 6,
                  formatter: getObservationShortName(item.name),
                  color: '#e2e8f0',
                  fontSize: 10.5,
                  fontWeight: 600,
                  backgroundColor: 'rgba(11, 19, 32, 0.72)',
                  padding: [1, 4],
                  borderRadius: 3
              }
          }
      })

      return {
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
          animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
          grid: { left: 44, right: 22, top: 32, bottom: 34 },
          tooltip: {
              trigger: 'item',
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              formatter: (params: any) => {
                  const item = params?.data?.item as StrategyObservationItem | undefined
                  if (!item) return ''
                  const regime = getObservationRegimeTag(item)
                  const statusColor = getObservationStatusColor(item.statusClass)
                  const rows = [
                      {
                          label: '当前状态',
                          value: `${item.status} · ${regime.label}`,
                          color: statusColor,
                          valueColor: statusColor
                      },
                      {
                          label: '当前回撤',
                          value: item.isNewHigh ? '0.00%（新高）' : formatObservationDrawdown(item.drawdownPercent),
                          color: item.isNewHigh ? '#2dd4bf' : '#fb7185'
                      },
                      {
                          label: '趋势温度',
                          value: formatObservationNumber(item.trendTemperature, 1),
                          color: '#38bdf8'
                      },
                      {
                          label: '风险压力',
                          value: formatObservationNumber(item.riskPressure, 1),
                          color: (item.riskPressure ?? 0) >= 70 ? '#fb7185' : (item.riskPressure ?? 0) >= 40 ? '#fbbf24' : '#34d399'
                      }
                  ]
                  if (item.inRepairZone === true) {
                      rows.push({
                          label: '修复温度',
                          value: formatObservationNumber(item.repairTemperature, 0),
                          color: '#2dd4bf'
                      })
                  }
                  return formatEvilTooltipCard(item.name, rows)
              }
          },
          xAxis: {
              type: 'value',
              min: 0,
              max: 100,
              interval: 25,
              name: '趋势温度',
              nameLocation: 'middle',
              nameGap: 20,
              nameTextStyle: { color: '#94a3b8', fontSize: 10.5 },
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisTick: { show: false },
              axisLabel: { color: '#8fa3b8', fontSize: 10 },
              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
          },
          yAxis: {
              type: 'value',
              min: 0,
              max: 100,
              interval: 25,
              name: '风险压力',
              nameGap: 10,
              nameTextStyle: { color: '#94a3b8', fontSize: 10.5, align: 'left', padding: [0, 0, 0, -24] },
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel: { color: '#8fa3b8', fontSize: 10 },
              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
          },
          series: [
              {
                  type: 'scatter',
                  symbolSize: 12,
                  cursor: 'pointer',
                  labelLayout: { moveOverlap: 'shiftY' },
                  data: points,
                  emphasis: {
                      scale: 1.35,
                      itemStyle: { borderColor: '#f8fafc', borderWidth: 2 }
                  },
                  markArea: {
                      silent: true,
                      label: {
                          show: true,
                          fontSize: 10,
                          color: 'rgba(148, 163, 184, 0.72)',
                          distance: 6
                      },
                      data: [
                          [
                              {
                                  xAxis: 0,
                                  yAxis: 50,
                                  itemStyle: { color: 'rgba(251, 113, 133, 0.045)' },
                                  label: { position: 'insideTopLeft' },
                                  name: '承压风控'
                              },
                              { xAxis: 50, yAxis: 100 }
                          ],
                          [
                              {
                                  xAxis: 50,
                                  yAxis: 50,
                                  itemStyle: { color: 'rgba(251, 191, 36, 0.045)' },
                                  label: { position: 'insideTopRight' },
                                  name: '顺风高波'
                              },
                              { xAxis: 100, yAxis: 100 }
                          ],
                          [
                              {
                                  xAxis: 0,
                                  yAxis: 0,
                                  itemStyle: { color: 'rgba(148, 163, 184, 0.03)' },
                                  label: { position: 'insideBottomLeft' },
                                  name: '低波休整'
                              },
                              { xAxis: 50, yAxis: 50 }
                          ],
                          [
                              {
                                  xAxis: 50,
                                  yAxis: 0,
                                  itemStyle: { color: 'rgba(45, 212, 191, 0.055)' },
                                  label: { position: 'insideBottomRight' },
                                  name: '顺风平稳'
                              },
                              { xAxis: 100, yAxis: 50 }
                          ]
                      ]
                  },
                  markLine: {
                      silent: true,
                      symbol: 'none',
                      lineStyle: { color: 'rgba(148, 180, 210, 0.22)', type: 'dashed', width: 1 },
                      label: { show: false },
                      data: [{ xAxis: 50 }, { yAxis: 50 }]
                  }
              }
          ]
      }
  })

  const observationDrawdownOption = computed<echarts.EChartsOption>(() => {
      const validItems = strategyObservationItems.value.filter(item => item.dataState === 'ready')
      const ordered = [...validItems].reverse()
      const categories = ordered.map(item => getObservationShortName(item.name))
      const data = ordered.map(item => {
          const pct = item.isNewHigh
              ? 0
              : Math.max(0, Math.min(100, Number(item.drawdownPercentile ?? 0)))
          const barColor = item.isNewHigh
              ? '#2dd4bf'
              : pct >= 80
                ? '#fb7185'
                : pct >= 50
                  ? '#fbbf24'
                  : '#60a5fa'
          return {
              value: Number(pct.toFixed(1)),
              strategyId: item.id,
              item,
              itemStyle: {
                  borderRadius: [0, 6, 6, 0],
                  color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                      { offset: 0, color: hexToRgba(barColor, 0.36) },
                      { offset: 1, color: barColor }
                  ])
              },
              label: {
                  show: true,
                  position: 'right' as const,
                  distance: 6,
                  color: item.isNewHigh ? '#2dd4bf' : pct >= 80 ? '#fda4af' : '#cbd5e1',
                  fontSize: 10.5,
                  fontWeight: 600,
                  backgroundColor: 'rgba(11, 19, 32, 0.86)',
                  padding: [2, 5],
                  borderRadius: 4,
                  formatter: item.isNewHigh
                      ? '创新高'
                      : `${formatObservationDrawdown(item.drawdownPercent)} · ${Math.round(pct)}%`
              }
          }
      })

      return {
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
          animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
          grid: { left: 54, right: 104, top: 26, bottom: 26 },
          tooltip: {
              trigger: 'axis',
              axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(148, 180, 210, 0.06)' } },
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              formatter: (params: any) => {
                  const first = Array.isArray(params) ? params[0] : params
                  const item = first?.data?.item as StrategyObservationItem | undefined
                  if (!item) return ''
                  const statusColor = getObservationStatusColor(item.statusClass)
                  const rows = [
                      {
                          label: '当前状态',
                          value: item.status,
                          color: statusColor,
                          valueColor: statusColor
                      },
                      {
                          label: '当前回撤',
                          value: item.isNewHigh ? '0.00%' : formatObservationDrawdown(item.drawdownPercent),
                          color: item.isNewHigh ? '#2dd4bf' : '#fb7185'
                      },
                      {
                          label: '本轮最大',
                          value: formatOptionalObservationDrawdown(item.currentMaxDrawdownPercent),
                          color: '#fda4af'
                      },
                      {
                          label: '回撤分位',
                          value: item.isNewHigh ? '0.0%' : formatPercentilePercent(item.drawdownPercentile),
                          color: (item.drawdownPercentile ?? 0) >= 80 ? '#fb7185' : '#60a5fa'
                      }
                  ]
                  if (!item.isNewHigh) {
                      rows.push({
                          label: '修复进度',
                          value: formatObservationPercent(item.recoveryProgressPercent),
                          color: '#2dd4bf'
                      })
                      rows.push({
                          label: '本轮历时',
                          value: `跌 ${item.currentDrawdownDays ?? 0}日 / 修 ${item.currentRecoveryDays ?? 0}日`,
                          color: '#94a3b8'
                      })
                  }
                  return formatEvilTooltipCard(item.name, rows)
              }
          },
          xAxis: {
              type: 'value',
              min: 0,
              max: 100,
              interval: 20,
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel: { color: '#8fa3b8', fontSize: 10, formatter: '{value}%' },
              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
          },
          yAxis: {
              type: 'category',
              data: categories,
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisTick: { show: false },
              axisLabel: { color: '#cbd5e1', fontSize: 11 }
          },
          series: [
              {
                  type: 'bar',
                  barWidth: 11,
                  cursor: 'pointer',
                  showBackground: true,
                  backgroundStyle: {
                      color: 'rgba(148, 163, 184, 0.1)',
                      borderRadius: 999
                  },
                  data,
                  markLine: {
                      silent: true,
                      symbol: 'none',
                      z: 1,
                      lineStyle: { color: 'rgba(251, 113, 133, 0.5)', type: 'dashed', width: 1 },
                      label: {
                          show: true,
                          position: 'end',
                          formatter: '80% 深跌线',
                          color: '#fda4af',
                          fontSize: 9.5,
                          distance: 4
                      },
                      data: [{ xAxis: 80 }]
                  }
              }
          ]
      }
  })

  const isStrategyObservationModalVisible = ref(false)
  const fetchStrategyObservationDetails = async () => {
      if (strategyObservationLoadState.value === 'loading') return
      strategyObservationLoadState.value = 'loading'
      try {
          const response: any = await callCloudFunction({
              name: 'getHomeDashboardData',
              data: { scope: 'strategy-observation' }
          })
          const observation = response.result?.data?.strategyObservation
          if (!response.result?.success || !Array.isArray(observation?.items)) {
              throw new Error(response.result?.message || 'strategy observation returned no data')
          }
          applyStrategyObservation(observation)
          strategyObservationLoadState.value = 'loaded'
      } catch (error) {
          throwIfAuthExpired(error)
          strategyObservationLoadState.value = 'error'
          console.warn('strategy observation details failed:', error)
      }
  }
  const openStrategyObservationModal = () => {
      if (!isStrategyObservationReady.value) return
      isStrategyObservationModalVisible.value = true
      if (strategyObservationLoadState.value !== 'loaded') void fetchStrategyObservationDetails()
  }
  const closeStrategyObservationModal = () => {
      isStrategyObservationModalVisible.value = false
      clearObservationHighlightTimer()
      highlightedObservationId.value = null
  }

  const strategyRealtimeNavs = ref<StrategyRealtimeNav[]>([
      {
          id: 'all-weather',
          name: '全天候策略',
          nav: 1.0968,
          amount: 0,
          dailyReturn: 0,
          monthReturn: Number.NaN,
          yearReturn: Number.NaN,
          updatedAt: '--',
          accent: '#5ca8d8',
          trend: [],
          intraday: [],
          isLoaded: false
      },
      {
          id: 'convertible',
          name: '可转债策略',
          nav: 1.3275,
          amount: 0,
          dailyReturn: 0,
          monthReturn: Number.NaN,
          yearReturn: Number.NaN,
          updatedAt: '--',
          accent: '#a6b6c6',
          trend: [],
          intraday: [],
          isLoaded: false
      },
      {
          id: 'high-dividend',
          name: '高股息策略',
          nav: 1,
          amount: 0,
          dailyReturn: 0,
          monthReturn: Number.NaN,
          yearReturn: Number.NaN,
          updatedAt: '--',
          accent: '#5bb8ad',
          trend: [],
          intraday: [],
          isLoaded: false
      },
      {
          id: 'rights',
          name: '含权策略',
          nav: 1.1846,
          amount: 0,
          dailyReturn: 0,
          monthReturn: Number.NaN,
          yearReturn: Number.NaN,
          updatedAt: '--',
          accent: '#8f97d8',
          trend: [],
          intraday: [],
          isLoaded: false
      },
      {
          id: 'momentum',
          name: '动量策略',
          nav: 1.5621,
          amount: 0,
          dailyReturn: 0,
          monthReturn: Number.NaN,
          yearReturn: Number.NaN,
          updatedAt: '--',
          accent: '#d99262',
          trend: [],
          intraday: [],
          isLoaded: false
      },
      {
          id: 'microcap',
          name: '微盘股策略',
          nav: 1.9388,
          amount: 0,
          dailyReturn: 0,
          monthReturn: Number.NaN,
          yearReturn: Number.NaN,
          updatedAt: '--',
          accent: '#d9c06c',
          trend: [],
          intraday: [],
          isLoaded: false
      }
  ])

  const displayStrategyRealtimeNavs = computed(() => strategyRealtimeNavs.value)

  const selectedRealtimeNav = ref<StrategyRealtimeNav | null>(null)
  const realtimeChartPeriods = { day: '当日', month: '本月', year: '今年' } as const
  type RealtimeChartPeriod = keyof typeof realtimeChartPeriods
  const realtimeChartPeriod = ref<RealtimeChartPeriod>('day')
  const realtimeHistory = ref<{ series: StrategySeries | null; loading: boolean; failed: boolean }>({
      series: null,
      loading: false,
      failed: false
  })
  const realtimeHistoryFunctions = {
      'all-weather': { name: 'getAllWeatherData', data: { action: 'get' } },
      convertible: { name: 'getBondStrategyData', parse: true },
      'high-dividend': { name: 'getHighDividendStrategyData', data: { action: 'get' } },
      rights: { name: 'getRightsStrategySeries', data: { action: 'get' } },
      momentum: { name: 'getMomentumStrategyData', data: { action: 'get' } },
      microcap: { name: 'getMicroCapStrategyData', data: { action: 'get' } }
  }
  const realtimeDetailRoutes: Record<string, string> = {
      'all-weather': '/strategies/all-weather',
      convertible: '/strategies/bonds',
      'high-dividend': '/strategies/high-dividend',
      rights: '/strategies/rights-strategy',
      momentum: '/strategies/momentum',
      microcap: '/strategies/micro-cap'
  }
  const realtimeChartHover = ref<RealtimeChartHover | null>(null)
  const realtimeChartTimes = ['09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '14:40', '15:00']
  const realtimeChartAxis = [
      { label: '09:30', left: '0%' },
      { label: '10:30', left: '25%' },
      { label: '11:30', left: 'calc(50% - 18px)' },
      { label: '13:00', left: 'calc(50% + 18px)' },
      { label: '14:00', left: '75%' },
      { label: '15:00', left: '100%' }
  ]

  const TRADING_MINUTES_PER_DAY = 240
  const MORNING_START_MINUTE = 9 * 60 + 30
  const MORNING_END_MINUTE = 11 * 60 + 30
  const AFTERNOON_START_MINUTE = 13 * 60
  const AFTERNOON_END_MINUTE = 15 * 60

  const formatRealtimePercent = (value: number, isLoaded = true) => {
      if (!isLoaded || !Number.isFinite(value)) return '--'
      return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
  }

  const formatRealtimeAmount = (value: number, isLoaded = true) => {
      if (!isLoaded) return '--'
      return value.toLocaleString('zh-CN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
      })
  }

  const formatAllocationPercent = (value: number) => {
      return `${(value * 100).toFixed(2)}%`
  }

  const getRealtimeTone = (value: number, isLoaded = true) => {
      if (!isLoaded || !Number.isFinite(value)) return 'neutral'
      if (value > 0) return 'positive'
      if (value < 0) return 'negative'
      return 'neutral'
  }

  const selectRealtimeChartPeriod = async (period: RealtimeChartPeriod) => {
      realtimeChartPeriod.value = period
      realtimeChartHover.value = null
      const item = selectedRealtimeNav.value
      const history = realtimeHistory.value
      if (period === 'day' || !item || history.series || history.loading) return

      history.loading = true
      history.failed = false
      try {
          const request = realtimeHistoryFunctions[item.id as keyof typeof realtimeHistoryFunctions]
          const { result } = await callCloudFunction(request)
          if (!result?.success) throw new Error(result?.message || '策略历史走势读取失败')
          const { dateList, strategyData } = result.data || {}
          history.series = prepareStrategySeries(
              Array.isArray(dateList) ? dateList : [],
              Array.isArray(strategyData) ? strategyData : []
          )
      } catch (error) {
          history.failed = true
          console.warn('策略历史走势读取失败:', error)
      } finally {
          history.loading = false
      }
  }

  const realtimeHistoryChart = computed(() => {
      const item = selectedRealtimeNav.value
      const series = realtimeHistory.value.series
      if (!item || !series || realtimeChartPeriod.value === 'day') return null

      const { dateKey } = getShanghaiTimeParts()
      const prefix = dateKey.slice(0, realtimeChartPeriod.value === 'month' ? 7 : 4)
      const dates = [...series.dates]
      const values = [...series.values]
      const realtimeValue = item.realtimeIndexValue ?? NaN
      if (item.updatedDate && item.updatedDate <= dateKey && item.updatedDate > (dates[dates.length - 1] || '') &&
          Number.isFinite(realtimeValue) && realtimeValue > 0) {
          dates.push(item.updatedDate)
          values.push(realtimeValue)
      }

      const first = dates.findIndex(date => date.startsWith(prefix) && date <= dateKey)
      if (first < 0) return null
      const afterLast = dates.findIndex(date => date > dateKey)
      const end = afterLast < 0 ? dates.length : afterLast
      const start = Math.max(0, first - 1)
      const base = values[start]
      const chartDates = dates.slice(start, end)
      const option: echarts.EChartsOption = {
          animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
          animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
          animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
          animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
          color: [item.accent],
          grid: { top: 14, right: 14, bottom: 10, left: 8, containLabel: true },
          tooltip: {
              trigger: 'axis',
              ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
              axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
              formatter: (params: any) =>
                  formatEvilMultiSeriesTooltip(params, { unit: '%', decimals: 2, signed: true })
          },
          xAxis: {
              type: 'category',
              boundaryGap: false,
              data: chartDates,
              axisTick: { show: false },
              axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
              axisLabel: { color: '#8fa3b8', fontSize: 11, hideOverlap: true, formatter: (date: string) => date.slice(5) }
          },
          yAxis: {
              type: 'value',
              axisLine: { show: false },
              axisTick: { show: false },
              axisLabel: { color: '#8fa3b8', fontSize: 11, formatter: '{value}%' },
              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
          },
          series: [{
              name: '累计涨幅',
              type: 'line',
              data: values.slice(start, end).map(value => Number(((value / base - 1) * 100).toFixed(4))),
              ...createEvilStrategyLineVisual(item.accent),
              showSymbol: chartDates.length <= 2,
              smooth: 0.22
          }]
      }
      const range = first === end - 1 ? dates[first] : `${dates[first]} – ${dates[end - 1]}`
      return { option, range }
  })

  const openRealtimeChartModal = (item: StrategyRealtimeNav) => {
      if (!item.isLoaded) return
      realtimeChartPeriod.value = 'day'
      realtimeHistory.value = { series: null, loading: false, failed: false }
      selectedRealtimeNav.value = item
      realtimeChartHover.value = null
      if (isStrategyVipLocked(item)) {
          clearRebalanceCheckpointTimer()
          return
      }
      void loadStrategyRebalanceSignal(item.id)
  }

  const closeRealtimeChartModal = () => {
      clearRebalanceCheckpointTimer()
      selectedRealtimeNav.value = null
      realtimeChartHover.value = null
  }

  const switchRealtimeModalStrategy = (step: -1 | 1) => {
      const current = selectedRealtimeNav.value
      const loadedList = displayStrategyRealtimeNavs.value.filter(item => item.isLoaded)
      if (!current || loadedList.length < 2) return
      const currentIdx = loadedList.findIndex(item => item.id === current.id)
      const baseIdx = currentIdx >= 0 ? currentIdx : 0
      const nextIdx = (baseIdx + step + loadedList.length) % loadedList.length
      openRealtimeChartModal(loadedList[nextIdx])
  }

  const realtimeModalStrategyPosition = computed(() => {
      const current = selectedRealtimeNav.value
      if (!current) return null
      const loadedList = displayStrategyRealtimeNavs.value.filter(item => item.isLoaded)
      if (!loadedList.length) return null
      const idx = loadedList.findIndex(item => item.id === current.id)
      return {
          current: idx >= 0 ? idx + 1 : 1,
          total: loadedList.length
      }
  })

  const handleRealtimeModalKeydown = (e: KeyboardEvent) => {
      if (!selectedRealtimeNav.value) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (e.key === 'Escape') {
          e.preventDefault()
          closeRealtimeChartModal()
      } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          switchRealtimeModalStrategy(-1)
      } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          switchRealtimeModalStrategy(1)
      }
  }

  const clampNumber = (value: number, min: number, max: number) => {
      return Math.min(Math.max(value, min), Math.max(min, max))
  }

  const parseTradingTime = (time?: string) => {
      if (!time) return null
      const match = time.match(/^(\d{1,2}):(\d{2})/)
      if (!match) return null
      const hours = Number(match[1])
      const minutes = Number(match[2])
      if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
      return hours * 60 + minutes
  }

  const getTradingProgress = (time?: string, fallbackIndex = 0, fallbackTotal = 1) => {
      const minute = parseTradingTime(time)
      if (minute === null) {
          return fallbackTotal <= 1 ? 0 : fallbackIndex / (fallbackTotal - 1)
      }

      if (minute <= MORNING_END_MINUTE) {
          return clampNumber((minute - MORNING_START_MINUTE) / TRADING_MINUTES_PER_DAY, 0, 0.5)
      }

      if (minute < AFTERNOON_START_MINUTE) return 0.5

      return clampNumber(
          (MORNING_END_MINUTE - MORNING_START_MINUTE + minute - AFTERNOON_START_MINUTE) / TRADING_MINUTES_PER_DAY,
          0.5,
          1
      )
  }

  const getMomentumChartSeries = (item: StrategyRealtimeNav) => {
      if (item.id !== 'momentum' || !item.isLoaded) return null
      const baseAmount = Number(item.baseAmount) > 0
          ? Number(item.baseAmount)
          : item.amount / (1 + item.dailyReturn / 100)
      if (!Number.isFinite(baseAmount) || baseAmount <= 0) return null
      const times = item.intradayTimes || []
      const firstMinute = parseTradingTime(times[0])
      if (item.intraday.length && (times.length !== item.intraday.length || firstMinute === null || firstMinute <= MORNING_START_MINUTE)) return null
      // 仅补展示用的零轴，不写入真实分钟数据；首个行情点前保持横线。
      const endMinute = item.intraday.length && firstMinute !== null
          ? Math.max(MORNING_START_MINUTE, firstMinute - 1)
          : clampNumber(parseTradingTime(item.updatedMinute || item.updatedAt) ?? MORNING_START_MINUTE, MORNING_START_MINUTE, AFTERNOON_END_MINUTE)
      const endTime = `${String(Math.floor(endMinute / 60)).padStart(2, '0')}:${String(endMinute % 60).padStart(2, '0')}`
      return {
          values: [baseAmount, baseAmount, ...item.intraday],
          times: ['09:30', endTime, ...times]
      }
  }

  const getRealtimeChartValues = (item: StrategyRealtimeNav) => {
      const momentumSeries = getMomentumChartSeries(item)
      if (momentumSeries) return momentumSeries.values
      if (item.isLoaded) return item.intraday.length >= 2 ? item.intraday : []
      return item.trend
  }

  const getRealtimeChartTimes = (item: StrategyRealtimeNav) => {
      const momentumSeries = getMomentumChartSeries(item)
      if (momentumSeries) return momentumSeries.times
      if (item.intraday.length >= 2 && item.intradayTimes?.length === item.intraday.length) return item.intradayTimes
      return undefined
  }

  const getRealtimeBaseAmount = (item: StrategyRealtimeNav) => {
      if (Number.isFinite(item.baseAmount) && Number(item.baseAmount) > 0) return Number(item.baseAmount)

      const denominator = 1 + item.dailyReturn / 100
      if (Number.isFinite(item.amount) && item.amount > 0 && denominator > 0) return item.amount / denominator

      return getRealtimeChartValues(item)[0] || 0
  }

  const getLargeChartScaleValues = (item: StrategyRealtimeNav) => {
      const values = getRealtimeChartValues(item)
      const baseAmount = getRealtimeBaseAmount(item)
      if (item.id === 'momentum' && baseAmount > 0 && values.every(value => value === baseAmount)) {
          return [baseAmount * 0.999, baseAmount * 1.001]
      }
      return baseAmount > 0 ? [...values, baseAmount] : values
  }

  const findNearestRealtimePoint = (item: StrategyRealtimeNav, ratio: number) => {
      const values = getRealtimeChartValues(item)
      const times = getRealtimeChartTimes(item)
      if (values.length === 0) return null

      let nearestIndex = 0
      let nearestDistance = Number.POSITIVE_INFINITY
      values.forEach((_, index) => {
          const progress = getTradingProgress(times?.[index], index, values.length)
          const distance = Math.abs(progress - ratio)
          if (distance < nearestDistance) {
              nearestIndex = index
              nearestDistance = distance
          }
      })

      if (item.id === 'momentum' && nearestIndex < values.length - item.intraday.length) return null

      return {
          index: nearestIndex,
          value: values[nearestIndex],
          time: times?.[nearestIndex] || realtimeChartTimes[nearestIndex] || item.updatedAt
      }
  }

  const handleRealtimeChartHover = (event: MouseEvent, item: StrategyRealtimeNav) => {
      if (getRealtimeChartValues(item).length === 0) return

      const chart = event.currentTarget as HTMLElement
      const svg = chart.querySelector('svg')
      const svgRect = svg?.getBoundingClientRect()
      const rect = svgRect || chart.getBoundingClientRect()
      const ratio = clampNumber((event.clientX - rect.left) / rect.width, 0, 1)
      const nearestPoint = findNearestRealtimePoint(item, ratio)
      if (!nearestPoint) {
          realtimeChartHover.value = null
          return
      }

      const values = getRealtimeChartValues(item)
      const amount = nearestPoint.value
      const baseAmount = getRealtimeBaseAmount(item) || amount
      const change = baseAmount ? ((amount - baseAmount) / baseAmount) * 100 : 0
      const chartRect = chart.getBoundingClientRect()
      const chartPoints = buildChartPointList(
          values,
          640,
          260,
          18,
          getRealtimeChartTimes(item),
          getLargeChartScaleValues(item)
      )
      const selectedPoint = chartPoints[nearestPoint.index]
      if (!selectedPoint) return
      const renderedX = (selectedPoint.x / 640) * rect.width + rect.left - chartRect.left
      const renderedY = (selectedPoint.y / 260) * rect.height + rect.top - chartRect.top

      realtimeChartHover.value = {
          x: clampNumber(renderedX, 88, chartRect.width - 88),
          y: clampNumber(renderedY, 58, chartRect.height - 28),
          plotX: selectedPoint.x,
          plotY: selectedPoint.y,
          time: nearestPoint.time,
          amount,
          change
      }
  }

  const clearRealtimeChartHover = () => {
      realtimeChartHover.value = null
  }

  const buildChartPointList = (
      values: number[],
      width: number,
      height: number,
      padding: number,
      times?: string[],
      scaleValues: number[] = values
  ) => {
      if (values.length === 0) return []
      const min = Math.min(...scaleValues)
      const max = Math.max(...scaleValues)
      const range = max - min || 1

      return values.map((value, index) => {
          const x = getTradingProgress(times?.[index], index, values.length) * width
          const y = height - padding - ((value - min) / range) * (height - padding * 2)
          return { x, y }
      })
  }

  const buildChartPoints = (
      values: number[],
      width: number,
      height: number,
      padding: number,
      times?: string[],
      scaleValues?: number[]
  ) => {
      return buildChartPointList(values, width, height, padding, times, scaleValues)
          .map(point => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
          .join(' ')
  }

  const buildChartAreaPoints = (chartPoints: Array<{ x: number; y: number }>, height: number, edgeExtension = 0) => {
      if (chartPoints.length === 0) return ''
      const firstPoint = chartPoints[0]
      const lastPoint = chartPoints[chartPoints.length - 1]
      const firstX = Math.max(0, firstPoint.x - edgeExtension)
      const lastX = lastPoint.x + edgeExtension
      const points = [
          `${firstX.toFixed(2)},${height}`,
          `${firstX.toFixed(2)},${firstPoint.y.toFixed(2)}`,
          ...chartPoints.map(point => `${point.x.toFixed(2)},${point.y.toFixed(2)}`),
          `${lastX.toFixed(2)},${lastPoint.y.toFixed(2)}`,
          `${lastX.toFixed(2)},${height}`
      ]

      return points.join(' ')
  }

  const sparklinePoints = (item: StrategyRealtimeNav) => {
      return buildChartPoints(getRealtimeChartValues(item), 120, 44, 4, getRealtimeChartTimes(item), item.id === 'momentum' ? getLargeChartScaleValues(item) : undefined)
  }

  const sparklineAreaPoints = (item: StrategyRealtimeNav) => {
      const values = getRealtimeChartValues(item)
      const chartPoints = buildChartPointList(values, 120, 44, 4, getRealtimeChartTimes(item), item.id === 'momentum' ? getLargeChartScaleValues(item) : undefined)
      return buildChartAreaPoints(chartPoints, 44, 1.6)
  }

  const largeChartPoints = (item: StrategyRealtimeNav) => {
      return buildChartPoints(
          getRealtimeChartValues(item),
          640,
          260,
          18,
          getRealtimeChartTimes(item),
          getLargeChartScaleValues(item)
      )
  }

  const largeChartAreaPoints = (item: StrategyRealtimeNav) => {
      const values = getRealtimeChartValues(item)
      const chartPoints = buildChartPointList(
          values,
          640,
          260,
          18,
          getRealtimeChartTimes(item),
          getLargeChartScaleValues(item)
      )
      return buildChartAreaPoints(chartPoints, 260, 2)
  }

  const largeChartZeroY = (item: StrategyRealtimeNav) => {
      const values = getRealtimeChartValues(item)
      if (values.length === 0) return 130
      const scaleValues = getLargeChartScaleValues(item)
      const min = Math.min(...scaleValues)
      const max = Math.max(...scaleValues)
      const range = max - min || 1
      const baseAmount = getRealtimeBaseAmount(item) || values[0]
      return 260 - 18 - ((baseAmount - min) / range) * (260 - 36)
  }

  const largeChartZeroLabelY = (item: StrategyRealtimeNav) => {
      return clampNumber(largeChartZeroY(item) - 7, 14, 250)
  }

  const allWeatherAssetNameMap: Record<string, string> = {
      freeCashFlow: '自由现金流',
      nasdaq100: '纳斯达克100',
      bond30y: '30年国债',
      gold9999: '黄金'
  }

  const normalizeWeight = (value: unknown) => {
      const number = Number(value)
      return Number.isFinite(number) ? number : 0
  }

  const normalizeDecimalReturn = (value: unknown) => {
      const number = Number(value)
      return Number.isFinite(number) ? number * 100 : null
  }

  const normalizePercentReturn = (value: unknown) => {
      const number = Number(value)
      return Number.isFinite(number) ? number : null
  }

  const getAssetReturnPercent = (asset: any) => {
      const directReturn = normalizeDecimalReturn(asset?.return)
          ?? normalizeDecimalReturn(asset?.dailyReturn)
          ?? normalizeDecimalReturn(asset?.currentReturn)
          ?? normalizePercentReturn(asset?.changePercent)
      if (directReturn !== null) return directReturn

      const currentPrice = Number(asset?.latestMinutePrice ?? asset?.price)
      const prevClose = Number(asset?.prevClose)
      return Number.isFinite(currentPrice) && Number.isFinite(prevClose) && prevClose !== 0
          ? (currentPrice / prevClose - 1) * 100
          : null
  }

  const buildAssetReturnMap = (payload: any) => {
      const map = new Map<string, number>()
      if (payload?.assetReturns && typeof payload.assetReturns === 'object') {
          Object.entries(payload.assetReturns).forEach(([id, value]) => {
              const returnPercent = normalizeDecimalReturn(value)
              if (returnPercent !== null) map.set(id, returnPercent)
          })
      }

      const assets = Array.isArray(payload?.assets) ? payload.assets : []
      assets.forEach((asset: any) => {
          const returnPercent = getAssetReturnPercent(asset)
          if (returnPercent === null) return
          ;[asset.id, asset.code, asset.fullCode, asset.secid].forEach(key => {
              if (key) map.set(String(key), returnPercent)
          })
      })

      return map
  }

  const getHoldingReturnPercent = (holding: any, assetReturnMap: Map<string, number>) => {
      const directReturn = getAssetReturnPercent(holding)
      if (directReturn !== null) return directReturn

      const keys = [holding?.id, holding?.code, holding?.fullCode, holding?.secid]
      for (const key of keys) {
          if (key && assetReturnMap.has(String(key))) return assetReturnMap.get(String(key)) ?? null
      }
      return null
  }

  const getMinuteValueFromTime = (value?: string) => {
      const match = String(value || '').match(/(\d{1,2}):(\d{2})/)
      if (!match) return null

      const hour = Number(match[1])
      const minute = Number(match[2])
      return Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : null
  }

  const getMinuteTextFromTimestamp = (value?: string) => {
      const match = String(value || '').match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\b/)
      return match ? `${match[1].padStart(2, '0')}:${match[2]}` : ''
  }

  const normalizeRealtimeDisplayMinute = (value?: string) => {
      const minuteText = getMinuteTextFromTimestamp(value)
      return minuteText.startsWith('15:') ? '15:00' : minuteText
  }

  const getRealtimePayloadDate = (payload: any) => {
      const dateValue = payload?.tradeDate || payload?.updatedAt || payload?.updatedMinute || payload?.baseDate
      const match = String(dateValue || '').match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
      return match ? `${match[1]}-${match[2]}-${match[3]}` : ''
  }

  const toRealtimePercent = (value: unknown) => {
      if (value === null || value === undefined || value === '') return NaN
      return Number(value) * 100
  }

  const fetchAllWeatherRealtime = async (sourcePayload?: any) => {
      try {
          const payload = sourcePayload || (await callCloudFunction({
              name: 'getAllWeatherRealtimeInfo',
              data: { action: 'get' }
          })).result?.data
          if (!payload) return

          const allWeatherItem = strategyRealtimeNavs.value.find(item => item.id === 'all-weather')
          if (!allWeatherItem) return

          const hasIntradayPayload = Array.isArray(payload.intraday)
          const rawIntraday = hasIntradayPayload ? payload.intraday : []
          const payloadUpdatedMinute = normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute)
          const payloadMinuteValue = getMinuteValueFromTime(payloadUpdatedMinute)
          const intraday =
              payloadMinuteValue === null
                  ? rawIntraday
                  : rawIntraday.filter((point: any) => {
                        const pointMinute = getMinuteValueFromTime(point?.time)
                        return pointMinute !== null && pointMinute <= payloadMinuteValue
                    })
          const intradayAmounts = intraday
              .map((point: any) => Number(point.strategyAmount ?? point.strategyValue ?? point.strategyIndexValue))
              .filter((value: number) => Number.isFinite(value))
          const intradayTimes = intraday
              .map((point: any) => point.time)
              .filter((time: string) => typeof time === 'string' && time.length > 0)
          const canViewHoldings = payload.hasHoldingsAccess !== false
          const weights = canViewHoldings ? payload.weights || payload.assetWeights || {} : {}
          const assetReturnMap = buildAssetReturnMap(payload)
          const allocation = Object.entries(weights).map(([id, weight]) => ({
              id,
              code: Array.isArray(payload.assets) ? payload.assets.find((asset: any) => asset.id === id)?.code : undefined,
              name: allWeatherAssetNameMap[id] || id,
              weight: normalizeWeight(weight),
              targetWeight: normalizeWeight(payload.targetWeights?.[id]),
              return: assetReturnMap.get(id) ?? null
          }))
          const amount = Number(payload.strategyAmount ?? payload.strategyValue ?? payload.strategyIndexValue)
          const baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
          const dailyReturn = Number(payload.dailyReturn) * 100
          const monthReturn = toRealtimePercent(payload.monthReturn)
          const yearReturn = toRealtimePercent(payload.yearReturn)

          Object.assign(allWeatherItem, {
              amount: Number.isFinite(amount) ? amount : allWeatherItem.amount,
              baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : allWeatherItem.baseAmount,
              dailyReturn: Number.isFinite(dailyReturn) ? dailyReturn : allWeatherItem.dailyReturn,
              monthReturn: Number.isFinite(monthReturn) ? monthReturn : allWeatherItem.monthReturn,
              yearReturn: Number.isFinite(yearReturn) ? yearReturn : allWeatherItem.yearReturn,
              updatedAt: payloadUpdatedMinute || allWeatherItem.updatedAt,
              updatedDate: getRealtimePayloadDate(payload) || allWeatherItem.updatedDate,
              realtimeIndexValue: Number(payload.strategyIndexValue ?? payload.strategyValue),
              updatedMinute: payloadUpdatedMinute || allWeatherItem.updatedMinute,
              trend: hasIntradayPayload ? intradayAmounts : allWeatherItem.trend,
              intraday: hasIntradayPayload ? intradayAmounts : allWeatherItem.intraday,
              intradayTimes: hasIntradayPayload && intradayTimes.length === intradayAmounts.length ? intradayTimes : [],
              allocation: canViewHoldings ? allocation : [],
              hasHoldingsAccess: canViewHoldings,
              isLoaded: true
          })
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('全天候实时净值读取失败，继续使用本地展示数据:', error)
      }
  }

  // --- 卡片数据定义 (已恢复原状) ---
  const fetchBondRealtime = async (sourcePayload?: any) => {
      try {
          const payload = sourcePayload || (await callCloudFunction({
              name: 'getBondRealtimeInfo',
              data: { action: 'get' }
          })).result?.data
          if (!payload) return

          const bondItem = strategyRealtimeNavs.value.find(item => item.id === 'convertible')
          if (!bondItem) return

          const intraday = Array.isArray(payload.intraday) ? payload.intraday : []
          const intradayAmounts = intraday
              .map((point: any) => Number(point.strategyAmount ?? point.strategyValue ?? point.strategyIndexValue))
              .filter((value: number) => Number.isFinite(value))
          const intradayTimes = intraday
              .map((point: any) => point.time)
              .filter((time: string) => typeof time === 'string' && time.length > 0)
          const canViewHoldings = payload.hasHoldingsAccess !== false
          const activeHoldings = Array.isArray(payload.activeHoldings) ? payload.activeHoldings : []
          const driftedHoldings = Array.isArray(payload.closingHoldings) ? payload.closingHoldings : []
          const holdings = canViewHoldings ? (driftedHoldings.length ? driftedHoldings : activeHoldings) : []
          const takeProfitEvents = canViewHoldings && Array.isArray(payload.takeProfitEvents)
              ? payload.takeProfitEvents
              : []
          const assetReturnMap = buildAssetReturnMap(payload)
          const allocation = [
              ...takeProfitEvents.map((event: any, index: number) => ({
                  id: `take-profit-${event.code || index}`,
                  code: event.code,
                  name: event.name || event.code || `Bond ${index + 1}`,
                  weight: Number.isFinite(Number(event.weight)) ? Number(event.weight) : 0,
                  return: Number(event.return) * 100,
                  takeProfitTriggered: true,
                  takeProfitTime: event.triggerTime
              })),
              ...holdings.map((holding: any, index: number) => ({
                  id: holding.code || `bond-${index}`,
                  code: holding.code,
                  name: holding.name || holding.code || `Bond ${index + 1}`,
                  weight: Number.isFinite(Number(holding.weight)) ? Number(holding.weight) : holdings.length ? 1 / holdings.length : 0,
                  return: getHoldingReturnPercent(holding, assetReturnMap)
              }))
          ]
          const amount = Number(payload.strategyAmount ?? payload.strategyValue ?? payload.strategyIndexValue)
          const baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
          const dailyReturn = Number(payload.dailyReturn) * 100
          const monthReturn = toRealtimePercent(payload.monthReturn)
          const yearReturn = toRealtimePercent(payload.yearReturn)

          Object.assign(bondItem, {
              amount: Number.isFinite(amount) ? amount : bondItem.amount,
              baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : bondItem.baseAmount,
              dailyReturn: Number.isFinite(dailyReturn) ? dailyReturn : bondItem.dailyReturn,
              monthReturn: Number.isFinite(monthReturn) ? monthReturn : bondItem.monthReturn,
              yearReturn: Number.isFinite(yearReturn) ? yearReturn : bondItem.yearReturn,
              updatedAt: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || bondItem.updatedAt,
              updatedDate: getRealtimePayloadDate(payload) || bondItem.updatedDate,
              realtimeIndexValue: Number(payload.strategyIndexValue ?? payload.strategyValue),
              updatedMinute: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || bondItem.updatedMinute,
              trend: intradayAmounts.length >= 2 ? intradayAmounts : bondItem.trend,
              intraday: intradayAmounts.length >= 2 ? intradayAmounts : bondItem.intraday,
              intradayTimes: intradayTimes.length === intradayAmounts.length ? intradayTimes : bondItem.intradayTimes,
              allocation: canViewHoldings ? allocation.length ? allocation : bondItem.allocation : [],
              hasHoldingsAccess: canViewHoldings,
              isLoaded: true
          })
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('Bond realtime data failed, fallback to local preview data:', error)
      }
  }

  const fetchRightsRealtime = async (sourcePayload?: any) => {
      try {
          const payload = sourcePayload || (await callCloudFunction({
              name: 'getRightsRealtimeInfo',
              data: { action: 'get' }
          })).result?.data
          if (!payload) return

          const rightsItem = strategyRealtimeNavs.value.find(item => item.id === 'rights')
          if (!rightsItem) return

          const intraday = Array.isArray(payload.intraday) ? payload.intraday : []
          const intradayAmounts = intraday
              .map((point: any) => Number(point.strategyAmount ?? point.strategyValue ?? point.strategyIndexValue))
              .filter((value: number) => Number.isFinite(value))
          const intradayTimes = intraday
              .map((point: any) => point.time)
              .filter((time: string) => typeof time === 'string' && time.length > 0)
          const canViewHoldings = payload.hasHoldingsAccess !== false
          const activeHoldings = Array.isArray(payload.activeHoldings) ? payload.activeHoldings : []
          const driftedHoldings = Array.isArray(payload.closingHoldings) ? payload.closingHoldings : []
          const holdings = canViewHoldings ? (driftedHoldings.length ? driftedHoldings : activeHoldings) : []
          const assetReturnMap = buildAssetReturnMap(payload)
          const allocation = holdings.map((holding: any, index: number) => ({
              id: holding.code || `rights-${index}`,
              code: holding.code,
              name: holding.name || holding.code || `Stock ${index + 1}`,
              weight: Number.isFinite(Number(holding.weight)) ? Number(holding.weight) : holdings.length ? 1 / holdings.length : 0,
              return: getHoldingReturnPercent(holding, assetReturnMap)
          }))
          const amount = Number(payload.strategyAmount ?? payload.strategyValue ?? payload.strategyIndexValue)
          const baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
          const dailyReturn = Number(payload.dailyReturn) * 100
          const monthReturn = toRealtimePercent(payload.monthReturn)
          const yearReturn = toRealtimePercent(payload.yearReturn)

          Object.assign(rightsItem, {
              amount: Number.isFinite(amount) ? amount : rightsItem.amount,
              baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : rightsItem.baseAmount,
              dailyReturn: Number.isFinite(dailyReturn) ? dailyReturn : rightsItem.dailyReturn,
              monthReturn: Number.isFinite(monthReturn) ? monthReturn : rightsItem.monthReturn,
              yearReturn: Number.isFinite(yearReturn) ? yearReturn : rightsItem.yearReturn,
              updatedAt: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || rightsItem.updatedAt,
              updatedDate: getRealtimePayloadDate(payload) || rightsItem.updatedDate,
              realtimeIndexValue: Number(payload.strategyIndexValue ?? payload.strategyValue),
              updatedMinute: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || rightsItem.updatedMinute,
              trend: intradayAmounts.length >= 2 ? intradayAmounts : rightsItem.trend,
              intraday: intradayAmounts.length >= 2 ? intradayAmounts : rightsItem.intraday,
              intradayTimes: intradayTimes.length === intradayAmounts.length ? intradayTimes : rightsItem.intradayTimes,
              allocation: canViewHoldings ? allocation.length ? allocation : rightsItem.allocation : [],
              hasHoldingsAccess: canViewHoldings,
              isLoaded: true
          })
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('Rights realtime data failed, fallback to local preview data:', error)
      }
  }

  const fetchMomentumRealtime = async (sourcePayload?: any) => {
      try {
          const payload = sourcePayload || (await callCloudFunction({
              name: 'getMomentumRealtimeInfo',
              data: { action: 'get' }
          })).result?.data
          if (!payload) return

          const momentumItem = strategyRealtimeNavs.value.find(item => item.id === 'momentum')
          if (!momentumItem) return

          const intraday = Array.isArray(payload.intraday) ? payload.intraday : []
          const intradayAmounts = intraday
              .map((point: any) => Number(point.strategyAmount ?? point.strategyValue ?? point.strategyIndexValue))
              .filter((value: number) => Number.isFinite(value))
          const intradayTimes = intraday
              .map((point: any) => point.time)
              .filter((time: string) => typeof time === 'string' && time.length > 0)
          const canViewHoldings = payload.hasHoldingsAccess !== false
          const holdings = canViewHoldings && Array.isArray(payload.activeHoldings) ? payload.activeHoldings : []
          const assetReturnMap = buildAssetReturnMap(payload)
          const allocation = holdings.map((holding: any, index: number) => ({
              id: holding.code || `momentum-${index}`,
              code: holding.code,
              name: holding.name || holding.code || `ETF ${index + 1}`,
              weight: Number.isFinite(Number(holding.weight)) ? Number(holding.weight) : holdings.length ? 1 / holdings.length : 0,
              return: getHoldingReturnPercent(holding, assetReturnMap)
          }))
          const amount = Number(payload.strategyAmount ?? payload.strategyValue ?? payload.strategyIndexValue)
          const baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
          const dailyReturn = Number(payload.dailyReturn) * 100
          const monthReturn = toRealtimePercent(payload.monthReturn)
          const yearReturn = toRealtimePercent(payload.yearReturn)

          Object.assign(momentumItem, {
              amount: Number.isFinite(amount) ? amount : momentumItem.amount,
              baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : momentumItem.baseAmount,
              dailyReturn: Number.isFinite(dailyReturn) ? dailyReturn : momentumItem.dailyReturn,
              monthReturn: Number.isFinite(monthReturn) ? monthReturn : momentumItem.monthReturn,
              yearReturn: Number.isFinite(yearReturn) ? yearReturn : momentumItem.yearReturn,
              updatedAt: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || momentumItem.updatedAt,
              updatedDate: getRealtimePayloadDate(payload) || momentumItem.updatedDate,
              realtimeIndexValue: Number(payload.strategyIndexValue ?? payload.strategyValue),
              updatedMinute: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || momentumItem.updatedMinute,
              trend: intradayAmounts,
              intraday: intradayAmounts,
              intradayTimes: intradayTimes.length === intradayAmounts.length ? intradayTimes : [],
              allocation: canViewHoldings ? allocation.length ? allocation : momentumItem.allocation : [],
              hasHoldingsAccess: canViewHoldings,
              isLoaded: true
          })
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('Momentum realtime data failed, fallback to local preview data:', error)
      }
  }

  const fetchMicroCapRealtime = async (sourcePayload?: any) => {
      try {
          const payload = sourcePayload || (await callCloudFunction({
              name: 'getMicroCapRealtimeInfo',
              data: { action: 'get' }
          })).result?.data
          if (!payload) return

          const microCapItem = strategyRealtimeNavs.value.find(item => item.id === 'microcap')
          if (!microCapItem) return

          const intraday = Array.isArray(payload.intraday) ? payload.intraday : []
          const intradayAmounts = intraday
              .map((point: any) => Number(point.strategyAmount ?? point.strategyValue ?? point.strategyIndexValue))
              .filter((value: number) => Number.isFinite(value))
          const intradayTimes = intraday
              .map((point: any) => point.time)
              .filter((time: string) => typeof time === 'string' && time.length > 0)
          const canViewHoldings = payload.hasHoldingsAccess !== false
          const showDisciplineCash = payload.disciplineCash === true
          const activeHoldings = Array.isArray(payload.activeHoldings) ? payload.activeHoldings : []
          const driftedHoldings = Array.isArray(payload.closingHoldings) ? payload.closingHoldings : []
          const holdings = canViewHoldings ? (driftedHoldings.length ? driftedHoldings : activeHoldings) : []
          const assetReturnMap = buildAssetReturnMap(payload)
          const allocation = !canViewHoldings && !showDisciplineCash
              ? []
              : showDisciplineCash
              ? [{ id: 'cash', name: '纪律空仓', weight: 1, return: 0 }]
              : holdings.slice(0, 10).map((holding: any, index: number) => ({
                  id: holding.code || `microcap-${index}`,
                  code: holding.code,
                  name: holding.name || holding.code || `Stock ${index + 1}`,
                  weight: Number.isFinite(Number(holding.weight)) ? Number(holding.weight) : holdings.length ? 1 / holdings.length : 0,
                  return: getHoldingReturnPercent(holding, assetReturnMap)
              }))
          const amount = Number(payload.strategyAmount ?? payload.strategyValue ?? payload.strategyIndexValue)
          const baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
          const dailyReturn = Number(payload.dailyReturn) * 100
          const monthReturn = toRealtimePercent(payload.monthReturn)
          const yearReturn = toRealtimePercent(payload.yearReturn)

          Object.assign(microCapItem, {
              amount: Number.isFinite(amount) ? amount : microCapItem.amount,
              baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : microCapItem.baseAmount,
              dailyReturn: Number.isFinite(dailyReturn) ? dailyReturn : microCapItem.dailyReturn,
              monthReturn: Number.isFinite(monthReturn) ? monthReturn : microCapItem.monthReturn,
              yearReturn: Number.isFinite(yearReturn) ? yearReturn : microCapItem.yearReturn,
              updatedAt: showDisciplineCash
                  ? '纪律空仓'
                  : normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || microCapItem.updatedAt,
              updatedDate: getRealtimePayloadDate(payload) || microCapItem.updatedDate,
              realtimeIndexValue: Number(payload.strategyIndexValue ?? payload.strategyValue),
              updatedMinute: normalizeRealtimeDisplayMinute(payload.updatedAt || payload.updatedMinute) || microCapItem.updatedMinute,
              trend: showDisciplineCash ? [] : intradayAmounts.length >= 2 ? intradayAmounts : microCapItem.trend,
              intraday: showDisciplineCash ? [] : intradayAmounts.length >= 2 ? intradayAmounts : microCapItem.intraday,
              intradayTimes: showDisciplineCash ? [] : intradayTimes.length === intradayAmounts.length ? intradayTimes : microCapItem.intradayTimes,
              allocation: showDisciplineCash || canViewHoldings ? allocation.length ? allocation : microCapItem.allocation : [],
              hasHoldingsAccess: showDisciplineCash || canViewHoldings,
              isDisciplineCash: showDisciplineCash,
              isLoaded: true
          })
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('Micro-cap realtime data failed, fallback to local preview data:', error)
      }
  }

  const fetchHighDividendRealtime = async (sourcePayload?: any) => {
      try {
          const payload = sourcePayload || (await callCloudFunction({
              name: 'getHighDividendRealtimeInfo',
              data: { action: 'get' }
          })).result?.data
          if (!payload) return

          const highDividendItem = strategyRealtimeNavs.value.find(item => item.id === 'high-dividend')
          if (!highDividendItem) return

          const intraday = Array.isArray(payload.intraday) ? payload.intraday : []
          const intradayAmounts = intraday
              .map((point: any) => Number(point.strategyAmount ?? point.strategyValue ?? point.strategyIndexValue))
              .filter((value: number) => Number.isFinite(value))
          const intradayTimes = intraday
              .map((point: any) => point.time)
              .filter((time: string) => typeof time === 'string' && time.length > 0)
          const canViewHoldings = payload.hasHoldingsAccess !== false
          const activeHoldings = Array.isArray(payload.activeHoldings) ? payload.activeHoldings : []
          const driftedHoldings = Array.isArray(payload.closingHoldings) ? payload.closingHoldings : []
          const holdings = canViewHoldings ? (driftedHoldings.length ? driftedHoldings : activeHoldings) : []
          const assetReturnMap = buildAssetReturnMap(payload)
          const allocation = canViewHoldings
              ? holdings.slice(0, 5).map((holding: any, index: number) => ({
                  id: holding.code || `high-dividend-${index}`,
                  code: holding.code,
                  name: holding.name || holding.code || `Stock ${index + 1}`,
                  weight: Number.isFinite(Number(holding.weight)) ? Number(holding.weight) : 0.2,
                  return: getHoldingReturnPercent(holding, assetReturnMap)
              }))
              : []
          const amount = Number(payload.strategyAmount ?? payload.strategyValue ?? payload.strategyIndexValue)
          const baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
          const dailyReturn = Number(payload.dailyReturn) * 100
          const monthReturn = toRealtimePercent(payload.monthReturn)
          const yearReturn = toRealtimePercent(payload.yearReturn)

          Object.assign(highDividendItem, {
              amount: Number.isFinite(amount) ? amount : highDividendItem.amount,
              baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : highDividendItem.baseAmount,
              dailyReturn: Number.isFinite(dailyReturn) ? dailyReturn : highDividendItem.dailyReturn,
              monthReturn: Number.isFinite(monthReturn) ? monthReturn : highDividendItem.monthReturn,
              yearReturn: Number.isFinite(yearReturn) ? yearReturn : highDividendItem.yearReturn,
              updatedAt: normalizeRealtimeDisplayMinute(payload.updatedMinute || payload.updatedAt) || highDividendItem.updatedAt,
              updatedDate: getRealtimePayloadDate(payload) || highDividendItem.updatedDate,
              realtimeIndexValue: Number(payload.strategyIndexValue ?? payload.strategyValue),
              updatedMinute: normalizeRealtimeDisplayMinute(payload.updatedMinute || payload.updatedAt) || highDividendItem.updatedMinute,
              trend: intradayAmounts.length >= 2 ? intradayAmounts : highDividendItem.trend,
              intraday: intradayAmounts.length >= 2 ? intradayAmounts : highDividendItem.intraday,
              intradayTimes: intradayTimes.length === intradayAmounts.length ? intradayTimes : highDividendItem.intradayTimes,
              allocation: canViewHoldings ? allocation.length ? allocation : highDividendItem.allocation : [],
              hasHoldingsAccess: canViewHoldings,
              isLoaded: true
          })
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('High-dividend realtime data failed, fallback to empty state:', error)
      }
  }

  const allFeatureCards = ref<FeatureCard[]>([
      {
          id: 1,
          title: '策略中心',
          description: '浏览六大策略的配置、持仓与表现，多维度比较策略差异。',
          iconType: 'strategy-observation',
          cssClass: 'all-weather',
          link: '/strategies'
      },
      {
          id: 10,
          title: '组合实验室',
          description: '自定义策略配比，回测组合相关性与风险收益特征。',
          iconType: 'portfolio-lab',
          cssClass: 'portfolio-lab', // 对应下面的 CSS
          link: '/portfolio-analysis' // 记得在 router 中注册这个路由
      },
      {
          id: 18,
          title: '老何实盘',
          description: '每日跟踪老何实盘净值、收益表现与持仓比例。',
          iconType: 'live-account',
          cssClass: 'live-account',
          link: '/live-account'
      },
      {
          id: 16,
          title: '转债全景',
          description: '跟踪价格分层、市场广度、估值位置与成交热度。',
          iconType: 'bond-market',
          cssClass: 'bond-market',
          link: '/bond-market'
      },
      {
          id: 15,
          title: '投资账本',
          description: '记录策略净值，诊断仓位偏移、回撤与创新高状态。',
          iconType: 'ledger',
          cssClass: 'investment-ledger',
          link: '/investment-ledger'
      },
      {
          id: 11,
          title: 'LOF溢价监控',
          description: '聚合场内价格、净值估算与申购状态，观察折溢价机会。',
          iconType: 'lof-monitor',
          cssClass: 'lof-monitor',
          link: '/lof'
      },
      {
          id: 19,
          title: '美股QDII监控',
          description: '跟踪纳指 ETF 实时折溢价轮动与美股 QDII 场外申购额度。',
          iconType: 'nasdaq-premium',
          cssClass: 'nasdaq-premium',
          link: '/etf-premium'
      },
      {
          id: 3,
          title: '投资小工具',
          description: '提供再平衡计算器等工具，辅助组合管理与科学决策。',
          iconType: 'tools',
          cssClass: 'handy-tools',
          link: '/tools'
      },
      {
          id: 14,
          title: '关于本站',
          description: '了解建站初衷、开发者、会员服务与联系方式。',
          iconType: 'about',
          cssClass: 'about-us',
          link: '/about'
      }
  ])

  const visibleFeatureCards = computed(() => {
      const capabilities = Array.isArray(userStore.userInfo?.capabilities)
          ? userStore.userInfo.capabilities
          : []
      return allFeatureCards.value.filter(card => {
          if (card.adminOnly && !(userStore.userInfo && userStore.userInfo.admin)) return false
          if (card.capability && !capabilities.includes(card.capability)) return false
          return true
      })
  })

  // --- 会员状态 ---
  const membershipExpiryDate = ref('加载中...')
  const isContactModalVisible = ref(false)
  const openContactModal = () => {
      isContactModalVisible.value = true
  }
  const closeContactModal = () => {
      isContactModalVisible.value = false
  }

  // --- 市场温度计与数据处理 ---
  const rawHistoryData = ref<StarDataItem[]>([])
  const processedMarketData = ref<ProcessedDataItem[]>([])
  const marketHistoryLoadState = ref<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  let minStar = ref(1.8)
  let maxStar = ref(5.98)

  const latestStar = ref(5.98)
  const latestTemperature = ref(0)
  const latestDate = ref('加载中...')
  const isMarketSummaryReady = computed(() => latestDate.value !== '加载中...')
  let pollingInterval: number | null = null

  function processDataWithLinearMapping() {
      const data = rawHistoryData.value
      if (!data || data.length === 0) return

      const allStars = data.map(item => item.star)
      minStar.value = Math.min(...allStars)
      maxStar.value = Math.max(...allStars)
      const starRange = maxStar.value - minStar.value

      if (starRange === 0) {
          processedMarketData.value = data.map(item => ({ ...item, temperature: 50 }))
      } else {
          processedMarketData.value = data.map(item => {
              const temp = 100 - ((item.star - minStar.value) / starRange) * 100
              return { ...item, temperature: temp }
          })
      }
      updateLatestTemperature(latestStar.value)
  }

  function updateLatestTemperature(starRating: number) {
      const range = maxStar.value - minStar.value
      if (range === 0) {
          latestTemperature.value = 50
          return
      }
      latestTemperature.value = 100 - ((starRating - minStar.value) / range) * 100
  }

  const applyMarketData = (marketData: any) => {
      const { today, history } = marketData || {}

      if (Number.isFinite(Number(marketData?.minStar))) minStar.value = Number(marketData.minStar)
      if (Number.isFinite(Number(marketData?.maxStar))) maxStar.value = Number(marketData.maxStar)

      if (today?.result) {
          latestStar.value = today.result.star
          latestDate.value = today.result.update_time
          updateLatestTemperature(latestStar.value)
      }

      if (history?.result) {
          rawHistoryData.value = history.result
          processDataWithLinearMapping()
      }
  }

  /**
   * [新函数] 通过一次调用获取所有市场数据（今日和历史）
   */
  const marketDataLoadFailed = ref(false)

  const fetchMarketData = () => {
      return callCloudFunction({
              name: 'getMarketData', // 调用我们新的合并函数
              data: {}
          })
          .then((res: any) => {
              if (res.result?.success) {
                  applyMarketData(res.result.data)
                  marketDataLoadFailed.value = false
              } else {
                  console.error('getMarketData 函数执行失败:', res.result?.error)
                  latestDate.value = '数据加载失败'
                  marketDataLoadFailed.value = true
              }
          })
          .catch((err: any) => {
              throwIfAuthExpired(err)
              console.error('调用 getMarketData 云函数失败:', err)
              latestDate.value = '数据加载失败'
              marketDataLoadFailed.value = true
          })
  }

  const retryMarketData = () => {
      void fetchHomeDashboardData()
  }

  const fetchMarketHistory = async () => {
      if (marketHistoryLoadState.value === 'loading') return
      marketHistoryLoadState.value = 'loading'
      try {
          const response: any = await callCloudFunction({
              name: 'getHomeDashboardData',
              data: { scope: 'market-history' }
          })
          const market = response.result?.data?.market
          if (!response.result?.success || !market?.history?.result) {
              throw new Error(response.result?.message || 'market history returned no data')
          }
          applyMarketData(market)
          marketHistoryLoadState.value = 'loaded'
      } catch (error) {
          throwIfAuthExpired(error)
          marketHistoryLoadState.value = 'error'
          console.warn('market history failed:', error)
      }
  }

  const HOME_DASHBOARD_CACHE_KEY = 'xkdn:home-dashboard-snapshot:v1'
  const HOME_DASHBOARD_CACHE_TTL_MS = 24 * 60 * 60 * 1000

  const getHomeDashboardCacheUid = () => String(userStore.userInfo?.uid || '').trim()

  const applyHomeDashboardPayload = async (payload: any, options: { fromCache?: boolean } = {}) => {
      if (!payload) return
      if (payload.market) {
          applyMarketData(payload.market)
          if (!options.fromCache) {
              marketDataLoadFailed.value = !payload.market?.today?.result
          }
      }
      if (!options.fromCache) {
          applyHomeTradingDay(payload.tradingDay)
      }
      if (payload.strategyObservation) {
          applyStrategyObservation(payload.strategyObservation)
      }

      const realtime = payload.realtime || {}
      const runSlot = (slotData: any, runner: (source?: any) => Promise<void>) => {
          if (options.fromCache && !slotData) return Promise.resolve()
          return runner(slotData)
      }
      await Promise.all([
          runSlot(realtime.allWeather, fetchAllWeatherRealtime),
          runSlot(realtime.bond, fetchBondRealtime),
          runSlot(realtime.highDividend, fetchHighDividendRealtime),
          runSlot(realtime.rights, fetchRightsRealtime),
          runSlot(realtime.momentum, fetchMomentumRealtime),
          runSlot(realtime.microCap, fetchMicroCapRealtime)
      ])
  }

  const readHomeDashboardSnapshot = () => {
      try {
          if (typeof window === 'undefined' || !window.localStorage) return null
          const raw = window.localStorage.getItem(HOME_DASHBOARD_CACHE_KEY)
          if (!raw) return null
          const cached = JSON.parse(raw)
          const currentUid = getHomeDashboardCacheUid()
          if (!cached || !cached.payload || typeof cached.savedAt !== 'number') return null
          if (currentUid && cached.uid && cached.uid !== currentUid) return null
          if (Date.now() - cached.savedAt > HOME_DASHBOARD_CACHE_TTL_MS) return null
          return cached.payload
      } catch {
          return null
      }
  }

  const writeHomeDashboardSnapshot = (payload: any) => {
      try {
          if (typeof window === 'undefined' || !window.localStorage || !payload) return
          const uid = getHomeDashboardCacheUid()
          window.localStorage.setItem(
              HOME_DASHBOARD_CACHE_KEY,
              JSON.stringify({
                  uid,
                  savedAt: Date.now(),
                  payload: {
                      market: payload.market || null,
                      realtime: payload.realtime || null,
                      strategyObservation: payload.strategyObservation || null
                  }
              })
          )
      } catch {
          // 本地存储受限时忽略快照写入
      }
  }

  const hydrateHomeDashboardFromCache = async () => {
      const cachedPayload = readHomeDashboardSnapshot()
      if (!cachedPayload) return
      try {
          await applyHomeDashboardPayload(cachedPayload, { fromCache: true })
      } catch (error) {
          console.warn('hydrate home dashboard snapshot failed:', error)
      }
  }

  const fetchHomeDashboardData = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'getHomeDashboardData',
              data: {}
          })
          const payload = response.result?.data
          if (!response.result?.success || !payload) {
              throw new Error(response.result?.message || 'getHomeDashboardData returned no data')
          }

          await applyHomeDashboardPayload(payload)
          writeHomeDashboardSnapshot(payload)
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('getHomeDashboardData failed, fallback to split requests:', error)
          await fetchMarketData()
          await Promise.all([
              fetchAllWeatherRealtime(),
              fetchBondRealtime(),
              fetchHighDividendRealtime(),
              fetchRightsRealtime(),
              fetchMomentumRealtime(),
              fetchMicroCapRealtime()
          ])
      }
  }

  const HOME_REALTIME_REFRESH_DEBOUNCE_MS = 300
  const HOME_REALTIME_REFRESH_MIN_INTERVAL_MS = 60 * 1000
  const HOME_REALTIME_REFRESH_FEEDBACK_MS = 1800
  const homeRealtimeRefreshState = ref<'idle' | 'refreshing' | 'success' | 'error'>('idle')
  let homeRealtimeRefreshTimer: number | null = null
  let homeRealtimeRefreshFeedbackTimer: number | null = null
  let homeRealtimeRefreshPromise: Promise<void> | null = null
  let homeRealtimeCalendarController: AbortController | null = null
  let homeTradingDay: { date: string; isOpen: boolean } | null = null

  const applyHomeTradingDay = (value: any) => {
      if (typeof value?.date === 'string' && typeof value?.isOpen === 'boolean') {
          homeTradingDay = { date: value.date, isOpen: value.isOpen }
      }
  }

  const isHomeTradingDay = async (dateKey: string) => {
      if (homeTradingDay?.date === dateKey) return homeTradingDay.isOpen
      const response: any = await callCloudFunction({
          name: 'getHomeDashboardData',
          data: { scope: 'trading-calendar' }
      })
      if (!response.result?.success) throw new Error('交易日状态暂时无法确认')
      applyHomeTradingDay(response.result.data?.tradingDay)
      if (homeTradingDay?.date !== dateKey) throw new Error('交易日状态暂时无法确认')
      return homeTradingDay.isOpen
  }
  let lastHomeRealtimeRefreshAt = 0
  let lastHomeRealtimeCloseCatchUpDate = ''
  const HOME_REALTIME_CLOSE_CATCH_UP_KEY = 'home-realtime-close-catch-up-date'

  const homeRealtimeRefreshLabel = computed(() => {
      if (homeRealtimeRefreshState.value === 'refreshing') return '更新中'
      if (homeRealtimeRefreshState.value === 'success') return '已更新'
      if (homeRealtimeRefreshState.value === 'error') return '更新失败'
      return ''
  })

  const homeRealtimeRefreshLiveMessage = computed(() => {
      if (homeRealtimeRefreshState.value === 'refreshing') return '正在更新日内走势'
      if (homeRealtimeRefreshState.value === 'success') return '日内走势已检查'
      if (homeRealtimeRefreshState.value === 'error') return '日内走势更新失败，继续显示已有数据'
      return ''
  })

  const setHomeRealtimeRefreshState = (state: 'idle' | 'refreshing' | 'success' | 'error') => {
      if (homeRealtimeRefreshFeedbackTimer) {
          window.clearTimeout(homeRealtimeRefreshFeedbackTimer)
          homeRealtimeRefreshFeedbackTimer = null
      }

      homeRealtimeRefreshState.value = state
      if (state === 'success' || state === 'error') {
          homeRealtimeRefreshFeedbackTimer = window.setTimeout(() => {
              homeRealtimeRefreshState.value = 'idle'
              homeRealtimeRefreshFeedbackTimer = null
          }, HOME_REALTIME_REFRESH_FEEDBACK_MS)
      }
  }

  const getShanghaiTimeParts = (date = new Date()) => {
      const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23'
      }).formatToParts(date)
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
      return {
          weekday: values.weekday,
          dateKey: `${values.year}-${values.month}-${values.day}`,
          minuteOfDay: Number(values.hour) * 60 + Number(values.minute)
      }
  }

  const isHomeRealtimeRefreshWindow = (date = new Date()) => {
      const { weekday, minuteOfDay } = getShanghaiTimeParts(date)
      if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)) return false

      return (
          (minuteOfDay >= 9 * 60 + 30 && minuteOfDay <= 11 * 60 + 30) ||
          (minuteOfDay >= 13 * 60 && minuteOfDay < 15 * 60)
      )
  }

  const getHomeRealtimeCatchUpTarget = (date = new Date()) => {
      const { weekday, dateKey, minuteOfDay } = getShanghaiTimeParts(date)
      if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)) return null

      if (minuteOfDay > 11 * 60 + 30 && minuteOfDay < 13 * 60) {
          return { dateKey, minuteOfDay: 11 * 60 + 30 }
      }
      if (minuteOfDay >= 15 * 60) {
          return { dateKey, minuteOfDay: 15 * 60 }
      }
      return null
  }

  const needsHomeRealtimeCatchUp = (date = new Date()) => {
      const target = getHomeRealtimeCatchUpTarget(date)
      if (!target) return false

      return strategyRealtimeNavs.value.some(item => {
          if (!item.isLoaded || item.updatedDate !== target.dateKey) return true
          const updatedMinute = getMinuteValueFromTime(item.updatedMinute || item.updatedAt)
          return updatedMinute === null || updatedMinute < target.minuteOfDay
      })
  }

  const fetchHomeRealtimeData = async (force = false) => {
      const response: any = await callCloudFunction({
          name: 'getHomeDashboardData',
          data: force ? { scope: 'realtime', force: true } : { scope: 'realtime' }
      })
      const realtime = response.result?.data?.realtime
      if (!response.result?.success || !realtime) {
          throw new Error(response.result?.message || 'getHomeDashboardData realtime returned no data')
      }

      await Promise.all([
          fetchAllWeatherRealtime(realtime.allWeather),
          fetchBondRealtime(realtime.bond),
          fetchHighDividendRealtime(realtime.highDividend),
          fetchRightsRealtime(realtime.rights),
          fetchMomentumRealtime(realtime.momentum),
          fetchMicroCapRealtime(realtime.microCap)
      ])
  }

  const refreshHomeRealtimeOnReturn = () => {
      const now = Date.now()
      const requestDate = new Date(now)
      const { dateKey, minuteOfDay } = getShanghaiTimeParts(requestDate)
      const isAfterClose = minuteOfDay >= 15 * 60
      const shouldRefresh = isHomeRealtimeRefreshWindow(requestDate) || needsHomeRealtimeCatchUp(requestDate)
      if (document.visibilityState !== 'visible' || !shouldRefresh) return
      if (homeRealtimeRefreshPromise) return
      if (now - lastHomeRealtimeRefreshAt < HOME_REALTIME_REFRESH_MIN_INTERVAL_MS) return

      if (isAfterClose) {
          try {
              lastHomeRealtimeCloseCatchUpDate = sessionStorage.getItem(HOME_REALTIME_CLOSE_CATCH_UP_KEY) || lastHomeRealtimeCloseCatchUpDate
          } catch { /* Storage may be unavailable; keep the in-page limit. */ }
          if (lastHomeRealtimeCloseCatchUpDate === dateKey) return
          // Count the attempt even if it fails or the backend still returns old data.
          lastHomeRealtimeCloseCatchUpDate = dateKey
          try {
              sessionStorage.setItem(HOME_REALTIME_CLOSE_CATCH_UP_KEY, dateKey)
          } catch { /* The in-page limit still applies. */ }
      }

      lastHomeRealtimeRefreshAt = now
      setHomeRealtimeRefreshState('refreshing')
      homeRealtimeRefreshPromise = fetchHomeRealtimeData()
          .then(() => {
              setHomeRealtimeRefreshState('success')
          })
          .catch(error => {
              setHomeRealtimeRefreshState('error')
              try {
                  throwIfAuthExpired(error)
              } catch {
                  return
              }
              console.warn('Home realtime refresh on tab return failed; keeping existing data:', error)
          })
          .finally(() => {
              homeRealtimeRefreshPromise = null
          })
  }

  const refreshHomeRealtimeAutomatically = async () => {
      if (document.visibilityState !== 'visible' || !isHomeRealtimeRefreshWindow()) return
      if (homeRealtimeCalendarController || homeRealtimeRefreshPromise) return
      if (Date.now() - lastHomeRealtimeRefreshAt < HOME_REALTIME_REFRESH_MIN_INTERVAL_MS) return

      const { dateKey } = getShanghaiTimeParts()
      const controller = new AbortController()
      homeRealtimeCalendarController = controller
      const timeout = window.setTimeout(() => controller.abort(), 8000)
      try {
          if (!await isHomeTradingDay(dateKey)) return
          // 查询期间可能切走页面、跨日或收盘，发起行情请求前重新检查。
          if (controller.signal.aborted || document.visibilityState !== 'visible') return
          if (getShanghaiTimeParts().dateKey !== dateKey || !isHomeRealtimeRefreshWindow()) return
          refreshHomeRealtimeOnReturn()
      } catch (error) {
          // 无法确认交易日时保留已有数据，不自动请求行情。
          throwIfAuthExpired(error)
          console.warn('Home trading calendar lookup failed:', error)
      } finally {
          window.clearTimeout(timeout)
          homeRealtimeCalendarController = null
      }
  }

  const handleHomeVisibilityChange = () => {
      if (homeRealtimeRefreshTimer) {
          window.clearTimeout(homeRealtimeRefreshTimer)
          homeRealtimeRefreshTimer = null
      }
      if (document.visibilityState !== 'visible') return

      homeRealtimeRefreshTimer = window.setTimeout(() => {
          homeRealtimeRefreshTimer = null
          void refreshHomeRealtimeAutomatically()
      }, HOME_REALTIME_REFRESH_DEBOUNCE_MS)
  }

  const handleHomeRealtimeRefreshKeydown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
      if (event.defaultPrevented) return

      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, button, a, [contenteditable="true"], [role="button"]')) return

      event.preventDefault()
      refreshHomeRealtimeOnReturn()
  }

  const isWelcomeModalVisible = ref(false)
  const isWelcomeTrialVisible = ref(false)
  const openWelcomeModal = (showTrial = false) => {
      isWelcomeTrialVisible.value = showTrial
      isWelcomeModalVisible.value = true
  }
  const openNotificationFromWelcome = () => {
      isWelcomeModalVisible.value = false
      openNotificationModal()
  }

  const handleCardClick = (card: FeatureCard) => {
      if (card.vipOnly && !userStore.isVip) {
          openRechargeModal()
      } else {
          router.push(card.link)
      }
  }

  const isRechargeModalVisible = ref(false)
  const openRechargeModal = () => {
      isRechargeModalVisible.value = true
  }

  const consumeRechargeQuery = () => {
      if (route.query.recharge !== '1') return
      openRechargeModal()
      const nextQuery = { ...route.query }
      delete nextQuery.recharge
      router.replace({ path: route.path, query: nextQuery })
  }

  // --- 🎹 键盘彩蛋逻辑 (Secret Codes) ---
  let keyBuffer = '' // 用于存储最近按下的键
  const isAdminScanVisible = ref(false)
  let adminScanTimer: number | null = null
  let brandTapCount = 0
  let brandTapTimer: number | null = null

  // 定义秘籍映射表：代码 -> 路由路径
  const secretCodes: Record<string, string> = {
      zz: '/admin',
      aa: '/strategy-ledger'
  }

  const hasManagedLedgerAccess = () => Boolean(
      userStore.userInfo?.admin ||
      (Array.isArray(userStore.userInfo?.capabilities) &&
          userStore.userInfo.capabilities.includes('managed_ledger:read'))
  )

  const triggerSecretNavigation = (path: string) => {
      isAdminScanVisible.value = true
      if (adminScanTimer !== null) window.clearTimeout(adminScanTimer)
      adminScanTimer = window.setTimeout(() => {
          adminScanTimer = null
          router.push(path)
      }, 420)
  }

  const handleBrandSecretTap = () => {
      if (!hasManagedLedgerAccess()) return
      brandTapCount += 1
      if (brandTapTimer !== null) window.clearTimeout(brandTapTimer)
      if (brandTapCount >= 3) {
          brandTapCount = 0
          brandTapTimer = null
          triggerSecretNavigation('/strategy-ledger')
          return
      }
      brandTapTimer = window.setTimeout(() => {
          brandTapCount = 0
          brandTapTimer = null
      }, 1200)
  }

  const handleSecretKeydown = (e: KeyboardEvent) => {
      // 1. 防误触：如果用户正在输入框(Input/Textarea)里打字，不触发秘籍
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      // 2. 记录按键：只记录单个字母按键，并转为小写
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
          keyBuffer += e.key.toLowerCase()
          // 保持缓存区短小精悍，只保留最后 3 个字符即可
          if (keyBuffer.length > 3) {
              keyBuffer = keyBuffer.slice(-3)
          }

          // 3. 匹配检测
          for (const [code, path] of Object.entries(secretCodes)) {
              if (keyBuffer.endsWith(code)) {
                  if (code === 'zz' && !userStore.userInfo?.admin) {
                      keyBuffer = ''
                      return
                  }
                  if (code === 'aa' && !hasManagedLedgerAccess()) {
                      keyBuffer = ''
                      return
                  }
                  triggerSecretNavigation(path)

                  // 清空缓存，防止连续误触发 (比如 cbcb)
                  keyBuffer = ''
                  break
              }
          }
      }
  }

  const handleMarketModalChartResize = () => {
      if (isModalVisible.value) myChart?.resize()
  }

  let welcomeModalTimer: number | null = null
  let isHomeMounted = false

  watch(
      () => route.query.recharge,
      (val) => {
          if (val === '1' && isHomeMounted) {
              consumeRechargeQuery()
          }
      }
  )

  onMounted(async () => {
      isHomeMounted = true
      consumeRechargeQuery()
      // 页面一挂载就注册入口，避免主页数据请求期间快捷键失效
      window.addEventListener('keydown', handleSecretKeydown)
      window.addEventListener('keydown', handleHomeRealtimeRefreshKeydown)
      window.addEventListener('keydown', handleRealtimeModalKeydown)
      window.addEventListener('resize', handleMarketModalChartResize)
      document.addEventListener('visibilitychange', handleHomeVisibilityChange)
      document.addEventListener('visibilitychange', handleForegroundRealtimeScheduleVisibility)

      // 先用本地快照秒开渲染，再拉取最新首页数据无感覆盖
      await hydrateHomeDashboardFromCache()
      await fetchHomeDashboardData()
      lastHomeRealtimeRefreshAt = Date.now()
      if (isHomeMounted) {
          scheduleForegroundRealtimeSync()
      }

      // --- 您 onMounted 中的其余逻辑保持不变 ---
      if (isHomeMounted && window.history.state && window.history.state.newUser) {
          welcomeModalTimer = window.setTimeout(() => {
              welcomeModalTimer = null
              if (isHomeMounted) openWelcomeModal(true)
          }, 500)

          const newState = { ...window.history.state, newUser: false }
          window.history.replaceState(newState, '')
      }
  })
  onUnmounted(() => {
      isHomeMounted = false
      if (pollingInterval) {
          clearInterval(pollingInterval)
      }
      if (myChart) {
          myChart.dispose()
          myChart = null
      }
      clearObservationHighlightTimer()

      if (welcomeModalTimer !== null) {
          window.clearTimeout(welcomeModalTimer)
          welcomeModalTimer = null
      }

      // 移除键盘监听
      window.removeEventListener('keydown', handleSecretKeydown)
      window.removeEventListener('keydown', handleHomeRealtimeRefreshKeydown)
      window.removeEventListener('keydown', handleRealtimeModalKeydown)
      window.removeEventListener('resize', handleMarketModalChartResize)
      document.removeEventListener('visibilitychange', handleHomeVisibilityChange)
      document.removeEventListener('visibilitychange', handleForegroundRealtimeScheduleVisibility)
      clearForegroundRealtimeSyncTimer()
      clearRebalanceCheckpointTimer()
      clearRealtimeModalCooldownTimer()
      homeRealtimeCalendarController?.abort()
      if (adminScanTimer !== null) {
          window.clearTimeout(adminScanTimer)
          adminScanTimer = null
      }
      if (brandTapTimer !== null) {
          window.clearTimeout(brandTapTimer)
          brandTapTimer = null
      }
      if (homeRealtimeRefreshTimer) {
          window.clearTimeout(homeRealtimeRefreshTimer)
          homeRealtimeRefreshTimer = null
      }
      if (homeRealtimeRefreshFeedbackTimer) {
          window.clearTimeout(homeRealtimeRefreshFeedbackTimer)
          homeRealtimeRefreshFeedbackTimer = null
      }
      cancelHomeVisualAnimations()
  })

  watch(latestStar, newStar => {
      updateLatestTemperature(newStar)
  })

  // --- 前台整分钟 +8 秒精准自动同步走势（与 6 个实时云函数 cron 触发点对齐） ---
  const FOREGROUND_SYNC_OFFSET_SECONDS = 8
  let foregroundRealtimeSyncTimer: number | null = null
  let lastForegroundSyncSlotKey = ''

  const clearForegroundRealtimeSyncTimer = () => {
      if (foregroundRealtimeSyncTimer !== null) {
          window.clearTimeout(foregroundRealtimeSyncTimer)
          foregroundRealtimeSyncTimer = null
      }
  }

  const getShanghaiClockWithSeconds = (nowMs = Date.now()) => {
      const date = new Date(nowMs)
      const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hourCycle: 'h23'
      }).formatToParts(date)
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
      const hour = Number(values.hour === '24' ? '0' : values.hour)
      const minute = Number(values.minute)
      const second = Number(values.second)
      const millisecond = nowMs % 1000
      return {
          weekday: values.weekday,
          dateKey: `${values.year}-${values.month}-${values.day}`,
          secOfDay: hour * 3600 + minute * 60 + second + millisecond / 1000
      }
  }

  const getNextForegroundRealtimeSyncTarget = (nowMs = Date.now()) => {
      const { weekday, dateKey, secOfDay } = getShanghaiClockWithSeconds(nowMs)
      if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)) return null

      // 云函数在交易时段每分钟 :00 触发（14:40-14:59 含权/可转债/动量在 :30 错峰触发），+8 秒等待入库完成后拉取
      const offset = FOREGROUND_SYNC_OFFSET_SECONDS
      const morningStart = 9 * 3600 + 30 * 60 + offset
      const morningEnd = 11 * 3600 + 30 * 60 + offset
      const afternoonStart = 13 * 3600 + offset
      const staggerStart = 14 * 3600 + 40 * 60 + offset
      const afternoonLastStagger = 14 * 3600 + 59 * 60 + 30 + offset
      const closeMain = 15 * 3600 + offset
      const closeCorrection = 15 * 3600 + 2 * 60 + offset

      const minNextSec = secOfDay + 1.2
      let nextSec: number | null = null

      if (minNextSec <= morningStart) {
          nextSec = morningStart
      } else if (minNextSec <= morningEnd) {
          const minutesFromStart = Math.ceil((minNextSec - morningStart) / 60)
          nextSec = morningStart + minutesFromStart * 60
      } else if (minNextSec <= afternoonStart) {
          nextSec = afternoonStart
      } else if (minNextSec <= staggerStart) {
          const minutesFromAfternoon = Math.ceil((minNextSec - afternoonStart) / 60)
          nextSec = afternoonStart + minutesFromAfternoon * 60
      } else if (minNextSec <= afternoonLastStagger) {
          const halfMinutesFromStagger = Math.ceil((minNextSec - staggerStart) / 30)
          nextSec = staggerStart + halfMinutesFromStagger * 30
      } else if (minNextSec <= closeMain) {
          nextSec = closeMain
      } else if (minNextSec <= closeCorrection) {
          nextSec = closeCorrection
      }

      if (nextSec === null) return null
      const delayMs = Math.max(1000, Math.round((nextSec - secOfDay) * 1000))
      const slotKey = `${dateKey}-${Math.round(nextSec)}`
      return { dateKey, delayMs, slotKey }
  }

  const runForegroundRealtimeSync = async (expectedDateKey: string, slotKey: string) => {
      if (!isHomeMounted || document.visibilityState !== 'visible') return
      if (slotKey === lastForegroundSyncSlotKey) {
          scheduleForegroundRealtimeSync()
          return
      }

      try {
          const isOpen = await isHomeTradingDay(expectedDateKey)
          if (!isOpen) return // 非交易日当天不再继续调度
      } catch (error) {
          try {
              throwIfAuthExpired(error)
          } catch {
              return
          }
          console.warn('Foreground realtime trading-day check failed:', error)
          scheduleForegroundRealtimeSync()
          return
      }

      if (!isHomeMounted || document.visibilityState !== 'visible') return
      if (homeRealtimeRefreshPromise) {
          scheduleForegroundRealtimeSync()
          return
      }

      lastForegroundSyncSlotKey = slotKey
      lastHomeRealtimeRefreshAt = Date.now()
      setHomeRealtimeRefreshState('refreshing')
      homeRealtimeRefreshPromise = fetchHomeRealtimeData()
          .then(() => {
              setHomeRealtimeRefreshState('success')
          })
          .catch(error => {
              setHomeRealtimeRefreshState('error')
              try {
                  throwIfAuthExpired(error)
              } catch {
                  return
              }
              console.warn('Foreground realtime scheduled refresh failed; keeping existing data:', error)
          })
          .finally(() => {
              homeRealtimeRefreshPromise = null
              if (isHomeMounted && document.visibilityState === 'visible') {
                  scheduleForegroundRealtimeSync()
              }
          })
  }

  const scheduleForegroundRealtimeSync = () => {
      clearForegroundRealtimeSyncTimer()
      if (!isHomeMounted || document.visibilityState !== 'visible') return

      const target = getNextForegroundRealtimeSyncTarget()
      if (!target) return

      // 若已缓存确认今天是非交易日，直接不挂定时器
      if (homeTradingDay?.date === target.dateKey && !homeTradingDay.isOpen) return

      foregroundRealtimeSyncTimer = window.setTimeout(() => {
          foregroundRealtimeSyncTimer = null
          void runForegroundRealtimeSync(target.dateKey, target.slotKey)
      }, target.delayMs)
  }

  const handleForegroundRealtimeScheduleVisibility = () => {
      if (document.visibilityState === 'visible') {
          scheduleForegroundRealtimeSync()
      } else {
          clearForegroundRealtimeSyncTimer()
      }
  }

  // --- 首页科技终端追光微倾与数字滚跳动效 ---
  const prefersReducedMotion = () => {
      return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  const canUseFinePointerEffects = () => {
      return (
          typeof window !== 'undefined' &&
          !prefersReducedMotion() &&
          window.matchMedia('(hover: hover) and (pointer: fine)').matches
      )
  }

  const techCardRafMap = new WeakMap<HTMLElement, number>()
  const handleTechCardMove = (event: PointerEvent, maxTilt = 3) => {
      if (event.pointerType !== 'mouse' || !canUseFinePointerEffects()) return
      const card = event.currentTarget as HTMLElement | null
      if (!card) return

      const clientX = event.clientX
      const clientY = event.clientY
      const prevRaf = techCardRafMap.get(card)
      if (prevRaf) window.cancelAnimationFrame(prevRaf)

      const rafId = window.requestAnimationFrame(() => {
          techCardRafMap.delete(card)
          const rect = card.getBoundingClientRect()
          if (!rect.width || !rect.height) return
          const relX = Math.max(0, Math.min(rect.width, clientX - rect.left))
          const relY = Math.max(0, Math.min(rect.height, clientY - rect.top))
          const normX = (relX / rect.width - 0.5) * 2
          const normY = (relY / rect.height - 0.5) * 2

          card.style.setProperty('--mx', `${relX.toFixed(1)}px`)
          card.style.setProperty('--my', `${relY.toFixed(1)}px`)
          card.style.setProperty('--tilt-x', `${(-normY * maxTilt).toFixed(2)}deg`)
          card.style.setProperty('--tilt-y', `${(normX * maxTilt).toFixed(2)}deg`)
          card.style.setProperty('--spot-opacity', '1')
      })
      techCardRafMap.set(card, rafId)
  }

  const handleTechCardLeave = (event: PointerEvent) => {
      const card = event.currentTarget as HTMLElement | null
      if (!card) return
      const prevRaf = techCardRafMap.get(card)
      if (prevRaf) {
          window.cancelAnimationFrame(prevRaf)
          techCardRafMap.delete(card)
      }
      card.style.setProperty('--tilt-x', '0deg')
      card.style.setProperty('--tilt-y', '0deg')
      card.style.setProperty('--spot-opacity', '0')
  }

  const animatedTemperature = ref(latestTemperature.value)
  let temperatureCountRaf: number | null = null
  const animatedRealtimeReturns = ref<Record<string, number>>({})
  const realtimeCountRafMap = new Map<string, number>()

  const cancelHomeVisualAnimations = () => {
      if (temperatureCountRaf !== null) {
          window.cancelAnimationFrame(temperatureCountRaf)
          temperatureCountRaf = null
      }
      realtimeCountRafMap.forEach(rafId => window.cancelAnimationFrame(rafId))
      realtimeCountRafMap.clear()
  }

  const animateNumericValue = (
      from: number,
      to: number,
      durationMs: number,
      onUpdate: (value: number) => void,
      onRegisterRaf: (id: number | null) => void
  ) => {
      if (!Number.isFinite(to) || prefersReducedMotion() || Math.abs(to - from) < 0.005) {
          onUpdate(to)
          onRegisterRaf(null)
          return
      }
      const startTime = performance.now()
      const delta = to - from
      const tick = (now: number) => {
          const progress = Math.min(1, (now - startTime) / durationMs)
          const eased = 1 - Math.pow(2, -10 * progress)
          onUpdate(progress >= 1 ? to : from + delta * eased)
          if (progress < 1) {
              onRegisterRaf(window.requestAnimationFrame(tick))
          } else {
              onRegisterRaf(null)
          }
      }
      onRegisterRaf(window.requestAnimationFrame(tick))
  }

  watch(latestTemperature, nextTemp => {
      if (temperatureCountRaf !== null) {
          window.cancelAnimationFrame(temperatureCountRaf)
          temperatureCountRaf = null
      }
      const start = Number.isFinite(animatedTemperature.value) ? animatedTemperature.value : 0
      animateNumericValue(
          start,
          nextTemp,
          620,
          value => {
              animatedTemperature.value = value
          },
          id => {
              temperatureCountRaf = id
          }
      )
  })

  watch(
      () => strategyRealtimeNavs.value.map(item => `${item.id}:${item.isLoaded ? item.dailyReturn : 'unloaded'}`),
      () => {
          strategyRealtimeNavs.value.forEach(item => {
              if (!item.isLoaded || !Number.isFinite(item.dailyReturn)) return
              const prevRaf = realtimeCountRafMap.get(item.id)
              if (prevRaf) {
                  window.cancelAnimationFrame(prevRaf)
                  realtimeCountRafMap.delete(item.id)
              }
              const current = animatedRealtimeReturns.value[item.id]
              const from = Number.isFinite(current) ? current : 0
              animateNumericValue(
                  from,
                  item.dailyReturn,
                  560,
                  value => {
                      animatedRealtimeReturns.value = {
                          ...animatedRealtimeReturns.value,
                          [item.id]: value
                      }
                  },
                  id => {
                      if (id === null) {
                          realtimeCountRafMap.delete(item.id)
                      } else {
                          realtimeCountRafMap.set(item.id, id)
                      }
                  }
              )
          })
      },
      { immediate: true }
  )

  const formatAnimatedRealtimePercent = (item: StrategyRealtimeNav) => {
      if (!item.isLoaded || !Number.isFinite(item.dailyReturn)) return '--'
      const displayVal = animatedRealtimeReturns.value[item.id]
      const value = Number.isFinite(displayVal) ? displayVal : item.dailyReturn
      return formatRealtimePercent(value, true)
  }

  const marketTemperatureGlow = computed(() => {
      const value = latestTemperature.value
      if (value < 35) return '#2dd4bf'
      if (value < 65) return '#fbbf24'
      return '#fb7185'
  })

  const sparklineZeroY = (item: StrategyRealtimeNav) => {
      const values = getRealtimeChartValues(item)
      if (values.length === 0) return 22
      const scaleValues = item.id === 'momentum' ? getLargeChartScaleValues(item) : values
      const min = Math.min(...scaleValues)
      const max = Math.max(...scaleValues)
      const range = max - min || 1
      const baseAmount = getRealtimeBaseAmount(item) || values[0]
      const y = 44 - 4 - ((baseAmount - min) / range) * (44 - 8)
      return Number(Math.max(4, Math.min(40, y)).toFixed(2))
  }

  const sparklineEndCoords = (item: StrategyRealtimeNav) => {
      const values = getRealtimeChartValues(item)
      if (values.length === 0) return null
      const points = buildChartPointList(
          values,
          120,
          44,
          4,
          getRealtimeChartTimes(item),
          item.id === 'momentum' ? getLargeChartScaleValues(item) : undefined
      )
      const lastPoint = points[points.length - 1]
      if (!lastPoint) return null
      return {
          xPercent: Number(((lastPoint.x / 120) * 100).toFixed(2)),
          yPercent: Number(((lastPoint.y / 44) * 100).toFixed(2))
      }
  }

  const marketTemperaturePercent = computed(() => {
      return `${Math.max(0, Math.min(100, latestTemperature.value))}%`
  })

  const latestDateTimeText = computed(() => {
      const match = latestDate.value.match(/(\d{4}-\d{1,2}-\d{1,2})\s+(\d{1,2}:\d{2})/)
      return match ? `${match[1]} ${match[2]}` : latestDate.value
  })

  // --- 模态框与 ECharts 逻辑 ---
  type MarketRangePresetKey = '1y' | '3y' | '5y' | '10y' | 'all'
  const MARKET_RANGE_PRESETS: Array<{ key: MarketRangePresetKey; label: string; years?: number }> = [
      { key: '1y', label: '近1年', years: 1 },
      { key: '3y', label: '近3年', years: 3 },
      { key: '5y', label: '近5年', years: 5 },
      { key: '10y', label: '近10年', years: 10 },
      { key: 'all', label: '全部' }
  ]

  const isModalVisible = ref(false)
  const echartContainer = ref<HTMLElement | null>(null)
  let myChart: echarts.ECharts | null = null
  let isSyncingMarketZoom = false

  function normalizeMarketDate(raw: string): string {
      const text = String(raw || '').trim()
      const sepMatch = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
      if (sepMatch) {
          return `${sepMatch[1]}-${sepMatch[2].padStart(2, '0')}-${sepMatch[3].padStart(2, '0')}`
      }
      const compactMatch = text.match(/^(\d{4})(\d{2})(\d{2})$/)
      if (compactMatch) {
          return `${compactMatch[1]}-${compactMatch[2]}-${compactMatch[3]}`
      }
      return text
  }

  const marketNormalizedDates = computed(() =>
      processedMarketData.value.map(item => normalizeMarketDate(item.day))
  )
  const marketMinDate = computed(() => marketNormalizedDates.value[0] || '')
  const marketMaxDate = computed(
      () => marketNormalizedDates.value[marketNormalizedDates.value.length - 1] || ''
  )
  const marketRangeStart = ref('')
  const marketRangeEnd = ref('')

  function clampMarketDate(value: string): string {
      if (!marketMinDate.value || !marketMaxDate.value) return ''
      if (!value || value < marketMinDate.value) return marketMinDate.value
      if (value > marketMaxDate.value) return marketMaxDate.value
      return value
  }

  function subtractMarketYears(dateStr: string, years: number): string {
      const [year, month, day] = dateStr.split('-').map(Number)
      if (!year || !month || !day) return marketMinDate.value
      const targetYear = year - years
      const maxDay = new Date(Date.UTC(targetYear, month, 0)).getUTCDate()
      const formatted = [targetYear, month, Math.min(day, maxDay)]
          .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
          .join('-')
      return clampMarketDate(formatted)
  }

  function marketDaysBetween(left: string, right: string): number {
      const leftTime = Date.parse(`${left}T00:00:00Z`)
      const rightTime = Date.parse(`${right}T00:00:00Z`)
      return Number.isFinite(leftTime) && Number.isFinite(rightTime)
          ? Math.abs(leftTime - rightTime) / 86_400_000
          : Number.POSITIVE_INFINITY
  }

  function findMarketRangeIndices(startDate: string, endDate: string): { startIndex: number; endIndex: number } {
      const dates = marketNormalizedDates.value
      if (!dates.length) return { startIndex: 0, endIndex: 0 }
      let startIndex = dates.findIndex(date => date >= startDate)
      if (startIndex === -1) startIndex = dates.length - 1
      let endIndex = dates.length - 1
      for (let index = dates.length - 1; index >= 0; index -= 1) {
          if (dates[index] <= endDate) {
              endIndex = index
              break
          }
          if (index === 0) endIndex = 0
      }
      if (startIndex > endIndex) startIndex = endIndex
      return { startIndex, endIndex }
  }

  const activeMarketRangePreset = computed<MarketRangePresetKey | 'custom'>(() => {
      if (!marketMinDate.value || !marketMaxDate.value) return 'all'
      const start = marketRangeStart.value || marketMinDate.value
      const end = marketRangeEnd.value || marketMaxDate.value
      if (start <= marketMinDate.value && end >= marketMaxDate.value) return 'all'
      if (end >= marketMaxDate.value) {
          const matched = MARKET_RANGE_PRESETS.find(
              preset =>
                  typeof preset.years === 'number' &&
                  marketDaysBetween(start, subtractMarketYears(marketMaxDate.value, preset.years)) <= 7
          )
          if (matched) return matched.key
      }
      return 'custom'
  })

  function syncMarketChartZoom(startDate: string, endDate: string) {
      if (!myChart || !marketNormalizedDates.value.length) return
      const { startIndex, endIndex } = findMarketRangeIndices(startDate, endDate)
      isSyncingMarketZoom = true
      try {
          myChart.dispatchAction({
              type: 'dataZoom',
              dataZoomIndex: 0,
              startValue: startIndex,
              endValue: endIndex
          })
      } finally {
          isSyncingMarketZoom = false
      }
  }

  function applyMarketRangePreset(key: MarketRangePresetKey) {
      if (!marketMinDate.value || !marketMaxDate.value) return
      if (key === 'all') {
          marketRangeStart.value = marketMinDate.value
          marketRangeEnd.value = marketMaxDate.value
      } else {
          const preset = MARKET_RANGE_PRESETS.find(item => item.key === key)
          if (!preset?.years) return
          const targetStart = subtractMarketYears(marketMaxDate.value, preset.years)
          const { startIndex } = findMarketRangeIndices(targetStart, marketMaxDate.value)
          marketRangeStart.value = marketNormalizedDates.value[startIndex] || targetStart
          marketRangeEnd.value = marketMaxDate.value
      }
      syncMarketChartZoom(marketRangeStart.value, marketRangeEnd.value)
  }

  function handleMarketCustomRangeApply() {
      if (!marketMinDate.value || !marketMaxDate.value) return
      const start = clampMarketDate(marketRangeStart.value)
      const end = clampMarketDate(marketRangeEnd.value)
      marketRangeStart.value = start <= end ? start : end
      marketRangeEnd.value = start <= end ? end : start
      syncMarketChartZoom(marketRangeStart.value, marketRangeEnd.value)
  }

  const openModal = () => {
      if (!isMarketSummaryReady.value) return
      isModalVisible.value = true
      if (marketHistoryLoadState.value !== 'loaded') void fetchMarketHistory()
  }
  const closeModal = () => {
      isModalVisible.value = false
  }
  const formatTimestamp = (timestamp: number) => {
      // 1. 处理无效输入
      // 如果 timestamp 是 null, undefined, 0, false 或空字符串，直接返回空字符串
      if (!timestamp) {
          return ''
      }

      // 确保输入是数字类型
      const ts = Number(timestamp)

      // 2. 自动判断并处理时间戳单位（秒或毫秒）
      // JavaScript 的 Date 对象构造函数需要毫秒级时间戳。
      // 如果时间戳的字符串长度是10位，我们假定它是以秒为单位，并将其乘以1000。
      const date = new Date(String(ts).length === 10 ? ts * 1000 : ts)

      // 3. 验证 Date 对象是否有效
      // 如果传入的 timestamp 无法解析成有效日期（例如非数字字符串），date.getTime() 会返回 NaN
      if (isNaN(date.getTime())) {
          console.error('Invalid timestamp provided:', timestamp)
          return '' // 或者可以返回 'Invalid Date'
      }

      // 4. 提取年、月、日、时、分、秒
      const Y = date.getFullYear()

      // getMonth() 返回的月份是从 0 开始的 (0-11)，所以需要加 1。
      // .toString().padStart(2, '0') 用于给个位数前面补 0，例如 1 月会变成 "01"。
      const M = (date.getMonth() + 1).toString().padStart(2, '0')
      const D = date.getDate().toString().padStart(2, '0')

      // 5. 拼接成最终的字符串格式（仅保留日期）
      return `${Y}-${M}-${D}`
  }

  // 【新增】创建 computed 属性来动态显示会员状态
  const membershipStatusText = computed(() => {
      // 在用户信息加载完成前，显示加载状态
      if (!userStore.userInfo) {
          return '会员状态加载中...'
      }

      // 如果用户是 VIP
      if (userStore.isVip) {
          // 返回格式化的到期时间
          return `会员有效期至: ${formatTimestamp(userStore.userInfo.vipExpiry)}`
      } else {
          // 如果用户不是 VIP，返回鼓励升级的文案
          return '升级会员，解锁全部特权'
      }
  })

  watch([isModalVisible, marketHistoryLoadState], ([isVisible, historyState]) => {
      if (isVisible && historyState === 'loaded' && processedMarketData.value.length > 0) {
          nextTick(() => {
              if (echartContainer.value) {
                  if (myChart) {
                      myChart.dispose()
                      myChart = null
                  }
                  const dates = processedMarketData.value.map(item => item.day)
                  const normalizedDates = marketNormalizedDates.value
                  const minDate = marketMinDate.value
                  const maxDate = marketMaxDate.value
                  if (
                      !marketRangeStart.value ||
                      !marketRangeEnd.value ||
                      marketRangeStart.value < minDate ||
                      marketRangeEnd.value > maxDate ||
                      marketRangeStart.value > marketRangeEnd.value
                  ) {
                      marketRangeStart.value = minDate
                      marketRangeEnd.value = maxDate
                  }
                  const { startIndex, endIndex } = findMarketRangeIndices(
                      marketRangeStart.value,
                      marketRangeEnd.value
                  )
                  myChart = echarts.init(echartContainer.value, XKDN_ECHARTS_THEME_NAME)
                  const temperatureValues = processedMarketData.value.map(item =>
                      item.temperature.toFixed(2)
                  )
                  const indexValues = processedMarketData.value.map(item => item.china_index)

                  const option: echarts.EChartsOption = {
                      animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
                      animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
                      animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
                      animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
                      tooltip: {
                          trigger: 'axis',
                          ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
                          axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
                          formatter: (params: any) => {
                              const items = Array.isArray(params) ? params : [params]
                              if (!items.length) return ''
                              const title = String(items[0].axisValueLabel || items[0].name || '')
                              const rows = items.map((p: any) => {
                                  const num = Number(p.value)
                                  const isTemp = p.seriesName === '市场温度'
                                  return {
                                      label: String(p.seriesName || ''),
                                      value: Number.isFinite(num)
                                          ? isTemp
                                              ? `${num.toFixed(2)} °C`
                                              : num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                                          : '--',
                                      color: isTemp ? '#38bdf8' : '#fbbf24'
                                  }
                              })
                              return formatEvilTooltipCard(title, rows)
                          }
                      },
                      legend: {
                          data: ['市场温度', '中证全指'],
                          ...EVIL_CHART_BASE_OPTIONS.legend,
                          top: 0
                      },
                      grid: { left: 52, right: 56, top: 44, bottom: 64 },
                      xAxis: {
                          type: 'category',
                          boundaryGap: false,
                          data: dates,
                          axisTick: { show: false },
                          axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
                          axisLabel: { color: '#8fa3b8', fontSize: 11, hideOverlap: true }
                      },
                      yAxis: [
                          {
                              type: 'value',
                              name: '市场温度',
                              position: 'left',
                              min: 0,
                              max: 100,
                              axisLine: { show: false },
                              axisTick: { show: false },
                              nameTextStyle: { color: '#38bdf8', fontSize: 11 },
                              axisLabel: { color: '#8fa3b8', fontSize: 11, formatter: '{value} °C' },
                              splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
                          },
                          {
                              type: 'value',
                              name: '中证全指',
                              position: 'right',
                              scale: true,
                              axisLine: { show: false },
                              axisTick: { show: false },
                              splitLine: { show: false },
                              nameTextStyle: { color: '#fbbf24', fontSize: 11 },
                              axisLabel: { color: '#8fa3b8', fontSize: 11 }
                          }
                      ],
                      dataZoom: [
                          { type: 'inside', startValue: startIndex, endValue: endIndex },
                          {
                              show: true,
                              type: 'slider',
                              startValue: startIndex,
                              endValue: endIndex,
                              height: 22,
                              bottom: 8,
                              backgroundColor: 'rgba(15, 24, 38, 0.72)',
                              borderColor: 'rgba(148, 180, 210, 0.18)',
                              fillerColor: 'rgba(56, 189, 248, 0.16)',
                              handleStyle: { color: '#38bdf8', borderColor: '#0b1320', borderWidth: 1.5 },
                              dataBackground: {
                                  lineStyle: { color: 'rgba(56, 189, 248, 0.35)' },
                                  areaStyle: { color: 'rgba(56, 189, 248, 0.1)' }
                              },
                              selectedDataBackground: {
                                  lineStyle: { color: '#38bdf8' },
                                  areaStyle: { color: 'rgba(56, 189, 248, 0.22)' }
                              },
                              textStyle: { color: '#8fa3b8', fontSize: 10 }
                          }
                      ],
                      series: [
                          {
                              name: '市场温度',
                              type: 'line',
                              yAxisIndex: 0,
                              smooth: 0.22,
                              data: temperatureValues,
                              ...createEvilStrategyLineVisual('#38bdf8')
                          },
                          {
                              name: '中证全指',
                              type: 'line',
                              yAxisIndex: 1,
                              smooth: 0.22,
                              showSymbol: false,
                              symbol: 'circle',
                              symbolSize: 7,
                              data: indexValues,
                              itemStyle: { color: '#fbbf24', borderColor: '#0b1320', borderWidth: 2 },
                              lineStyle: {
                                  width: 2,
                                  color: '#fbbf24',
                                  shadowColor: hexToRgba('#fbbf24', 0.35),
                                  shadowBlur: 10,
                                  cap: 'round',
                                  join: 'round'
                              }
                          }
                      ]
                  }
                  myChart.setOption(option)
                  myChart.on('datazoom', () => {
                      if (isSyncingMarketZoom || !myChart || !normalizedDates.length) return
                      const dz = (myChart.getOption() as any)?.dataZoom?.[0]
                      if (!dz) return
                      const lastIdx = normalizedDates.length - 1
                      const rawStart = Number.isFinite(Number(dz.startValue))
                          ? Math.round(Number(dz.startValue))
                          : Math.round(((Number(dz.start ?? 0)) / 100) * lastIdx)
                      const rawEnd = Number.isFinite(Number(dz.endValue))
                          ? Math.round(Number(dz.endValue))
                          : Math.round(((Number(dz.end ?? 100)) / 100) * lastIdx)
                      const clampedStart = Math.max(0, Math.min(lastIdx, rawStart))
                      const clampedEnd = Math.max(clampedStart, Math.min(lastIdx, rawEnd))
                      const nextStart = normalizedDates[clampedStart]
                      const nextEnd = normalizedDates[clampedEnd]
                      if (nextStart && marketRangeStart.value !== nextStart) {
                          marketRangeStart.value = nextStart
                      }
                      if (nextEnd && marketRangeEnd.value !== nextEnd) {
                          marketRangeEnd.value = nextEnd
                      }
                  })
              }
          })
      } else {
          if (myChart) {
              myChart.dispose()
              myChart = null
          }
      }
  })
  const isPasswordModalVisible = ref(false)
  const openPasswordModal = () => {
      isPasswordModalVisible.value = true
  }

  const isNotificationModalVisible = ref(false)
  const isNotificationIntroModalVisible = ref(false)
  const notificationEntryTitle = computed(() => {
      if (!userStore.isVip) return '查看通知功能介绍'
      const summary = getNotificationSummary(userStore.userInfo?.notificationSettings)
      if (summary.isActive) {
          const channelName = summary.channel === 'bark' ? 'Bark' : '企业微信'
          return `已开启${channelName}通知（已订阅 ${summary.subscriptionCount} 项）`
      }
      if (summary.isPartial) {
          return '通知配置未完成，点击检查渠道或订阅项'
      }
      return '点击配置策略调仓与监控通知'
  })
  const handleNotificationSettingsUpdated = (settings: any) => {
      userStore.updateNotificationSettings(settings)
  }
  const openNotificationModal = () => {
      if (!userStore.isVip) {
          isNotificationIntroModalVisible.value = true
          return
      }
      isNotificationModalVisible.value = true
  }

  interface HomeRebalanceTrade {
      code: string
      name: string
  }

  interface HomeRebalanceSignal {
      strategyId: string
      isTradingDay?: boolean
      tradeDate?: string
      scheduleText: string
      hasActionToday: boolean
      actionLabel: string
      summary: string
      extraWarnings: string[]
      buys: HomeRebalanceTrade[]
      sells: HomeRebalanceTrade[]
      holdingsLocked: boolean
      fetchedAt: number
  }

  const REBALANCE_CACHE_TTL_MS = 2 * 60 * 1000
  const REALTIME_MODAL_REFRESH_COOLDOWN_SEC = 6
  const rebalanceSignalsByCard = ref<Record<string, HomeRebalanceSignal>>({})
  const rebalanceLoadingCardId = ref<string | null>(null)
  const isRealtimeModalRefreshing = ref(false)
  const realtimeModalRefreshCooldownSec = ref(0)
  let realtimeModalCooldownTimer: number | null = null
  let rebalanceCheckpointTimer: number | null = null
  const autoRefreshedCheckpointKey = ref('')

  const STRATEGY_CHECKPOINT_TIME_MAP: Record<string, { hour: number; minute: number; second: number }> = {
      microcap: { hour: 14, minute: 20, second: 20 },
      convertible: { hour: 14, minute: 40, second: 20 },
      rights: { hour: 14, minute: 50, second: 20 },
      momentum: { hour: 14, minute: 50, second: 20 },
      'high-dividend': { hour: 9, minute: 30, second: 20 },
      'all-weather': { hour: 15, minute: 2, second: 20 }
  }

  const STRATEGY_SCHEDULE_LABEL_MAP: Record<string, string> = {
      'all-weather': '交易日 15:02 · 偏离≥30%再平衡',
      'high-dividend': '每周首交易日 09:30 调仓',
      microcap: '交易日 14:20 检查',
      convertible: '交易日 14:40 轮动',
      rights: '交易日 14:50 检查',
      momentum: '交易日 14:30 预演 · 14:50 确认'
  }

  const isStrategyVipLocked = (item: Pick<StrategyRealtimeNav, 'id' | 'hasHoldingsAccess'> | null | undefined) =>
      Boolean(item && item.id !== 'all-weather' && (item.hasHoldingsAccess === false || !userStore.isVip))

  const isSelectedStrategyVipLocked = computed(() => isStrategyVipLocked(selectedRealtimeNav.value))

  const selectedStrategyScheduleLabel = computed(() =>
      selectedRealtimeNav.value ? STRATEGY_SCHEDULE_LABEL_MAP[selectedRealtimeNav.value.id] || '' : ''
  )

  const realtimeModalRefreshTitle = computed(() => {
      if (isRealtimeModalRefreshing.value) return '正在刷新最新数据…'
      if (realtimeModalRefreshCooldownSec.value > 0) {
          return `${realtimeModalRefreshCooldownSec.value} 秒后可再次刷新`
      }
      return '刷新最新走势、持仓与调仓状态'
  })

  const getShanghaiSecondParts = (date = new Date()) => {
      const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hourCycle: 'h23'
      }).formatToParts(date)
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
      return {
          weekday: values.weekday,
          dateKey: `${values.year}-${values.month}-${values.day}`,
          secondOfDay: Number(values.hour) * 3600 + Number(values.minute) * 60 + Number(values.second)
      }
  }

  const clearRealtimeModalCooldownTimer = () => {
      if (realtimeModalCooldownTimer !== null) {
          window.clearInterval(realtimeModalCooldownTimer)
          realtimeModalCooldownTimer = null
      }
  }

  const startRealtimeModalCooldown = () => {
      clearRealtimeModalCooldownTimer()
      realtimeModalRefreshCooldownSec.value = REALTIME_MODAL_REFRESH_COOLDOWN_SEC
      realtimeModalCooldownTimer = window.setInterval(() => {
          if (realtimeModalRefreshCooldownSec.value <= 1) {
              realtimeModalRefreshCooldownSec.value = 0
              clearRealtimeModalCooldownTimer()
              return
          }
          realtimeModalRefreshCooldownSec.value -= 1
      }, 1000)
  }

  const clearRebalanceCheckpointTimer = () => {
      if (rebalanceCheckpointTimer !== null) {
          window.clearTimeout(rebalanceCheckpointTimer)
          rebalanceCheckpointTimer = null
      }
  }

  const scheduleRebalanceCheckpointAutoRefresh = (strategyId: string) => {
      clearRebalanceCheckpointTimer()
      const cp = STRATEGY_CHECKPOINT_TIME_MAP[strategyId]
      if (!cp) return

      const { weekday, dateKey, secondOfDay } = getShanghaiSecondParts()
      if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)) return

      const checkpointKey = `${dateKey}:${strategyId}`
      if (autoRefreshedCheckpointKey.value === checkpointKey) return

      const signal = rebalanceSignalsByCard.value[strategyId]
      if (signal?.isTradingDay === false) return
      const isWaitingToday =
          !signal ||
          signal.actionLabel.startsWith('等待') ||
          (!signal.hasActionToday && signal.tradeDate !== dateKey)
      if (!isWaitingToday) return

      const targetSec = cp.hour * 3600 + cp.minute * 60 + cp.second
      const remainingSec = targetSec - secondOfDay
      if (remainingSec <= 0 || remainingSec > 30 * 60) return

      rebalanceCheckpointTimer = window.setTimeout(() => {
          rebalanceCheckpointTimer = null
          if (!isHomeMounted || selectedRealtimeNav.value?.id !== strategyId) return
          if (document.visibilityState !== 'visible') return
          autoRefreshedCheckpointKey.value = checkpointKey
          void refreshSelectedRealtimeModal(false)
      }, remainingSec * 1000)
  }

  const loadStrategyRebalanceSignal = async (strategyId: string, options: { force?: boolean } = {}) => {
      if (strategyId !== 'all-weather' && !userStore.isVip) {
          clearRebalanceCheckpointTimer()
          return
      }
      const cached = rebalanceSignalsByCard.value[strategyId]
      if (!options.force && cached && Date.now() - cached.fetchedAt < REBALANCE_CACHE_TTL_MS) {
          if (selectedRealtimeNav.value?.id === strategyId) {
              scheduleRebalanceCheckpointAutoRefresh(strategyId)
          }
          return
      }

      rebalanceLoadingCardId.value = strategyId
      try {
          const response: any = await callCloudFunction({
              name: 'getHomeDashboardData',
              data: options.force
                  ? { scope: 'strategy-rebalance', strategyId, force: true }
                  : { scope: 'strategy-rebalance', strategyId }
          })
          const detail = response?.result?.data?.strategyRebalance
          if (!detail) return

          rebalanceSignalsByCard.value = {
              ...rebalanceSignalsByCard.value,
              [strategyId]: {
                  strategyId,
                  isTradingDay: detail.isTradingDay !== false,
                  tradeDate: String(detail.tradeDate || ''),
                  scheduleText: String(detail.scheduleText || ''),
                  hasActionToday: detail.hasActionToday === true,
                  actionLabel: String(detail.actionLabel || (detail.hasActionToday ? '今日调仓' : '今日无调仓')),
                  summary: String(detail.summary || ''),
                  extraWarnings: Array.isArray(detail.extraWarnings) ? detail.extraWarnings : [],
                  buys: Array.isArray(detail.buys) ? detail.buys : [],
                  sells: Array.isArray(detail.sells) ? detail.sells : [],
                  holdingsLocked: detail.holdingsLocked === true,
                  fetchedAt: Date.now()
              }
          }
          if (selectedRealtimeNav.value?.id === strategyId) {
              scheduleRebalanceCheckpointAutoRefresh(strategyId)
          }
      } catch (err) {
          throwIfAuthExpired(err)
      } finally {
          if (rebalanceLoadingCardId.value === strategyId) {
              rebalanceLoadingCardId.value = null
          }
      }
  }

  const refreshSelectedRealtimeModal = async (manual = true) => {
      const current = selectedRealtimeNav.value
      if (!current || isRealtimeModalRefreshing.value) return
      if (manual && realtimeModalRefreshCooldownSec.value > 0) return

      const strategyId = current.id
      const isLocked = isStrategyVipLocked(current)
      isRealtimeModalRefreshing.value = true
      try {
          if (isLocked) {
              await fetchHomeRealtimeData(true)
          } else {
              await Promise.all([
                  loadStrategyRebalanceSignal(strategyId, { force: true }),
                  fetchHomeRealtimeData(true)
              ])
          }
          const refreshedItem = strategyRealtimeNavs.value.find(item => item.id === strategyId)
          if (refreshedItem && selectedRealtimeNav.value?.id === strategyId) {
              selectedRealtimeNav.value = refreshedItem
          }
          if (manual) {
              showMessage?.(isLocked ? '已同步最新实时行情' : '已同步最新行情与调仓动态', 'success')
          }
      } catch (err) {
          throwIfAuthExpired(err)
          if (manual) {
              showMessage?.('刷新失败，请稍后重试', 'error')
          }
      } finally {
          isRealtimeModalRefreshing.value = false
          if (manual) {
              startRealtimeModalCooldown()
          }
      }
  }

  const selectedRebalanceSignal = computed(() =>
      selectedRealtimeNav.value ? (rebalanceSignalsByCard.value[selectedRealtimeNav.value.id] ?? null) : null
  )
</script>


<style scoped>
  .realtime-header-actions {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      flex-shrink: 0;
  }

  .realtime-detail-link {
      display: inline-flex;
      align-items: center;
      padding: 0 0.7rem;
      height: 32px;
      font-size: 0.8rem;
      text-decoration: none;
      white-space: nowrap;
      color: #8bd8ff;
      background: rgb(56 189 248 / 10%);
      border: 1px solid rgb(56 189 248 / 34%);
      border-radius: 8px;
      transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
      gap: 0.28rem;
      box-sizing: border-box;
  }

  .realtime-detail-link svg {
      display: block;
      width: 13px;
      height: 13px;
      fill: none;
      stroke: currentcolor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
  }

  .realtime-detail-link:hover {
      color: #e0f2fe;
      background: rgb(56 189 248 / 18%);
      border-color: rgb(56 189 248 / 55%);
  }

  .quick-menu-card.nasdaq-premium {
      --menu-accent: #60a5fa;
  }

  .admin-access-scan {
      position: fixed;
      inset: 0;
      z-index: 9999;
      overflow: hidden;
      pointer-events: none;
      background: rgb(24 255 143 / 3%);
  }

  .admin-access-scan::before {
      position: absolute;
      top: -10vh;
      left: 0;
      width: 100%;
      height: 3px;
      background: #34f89a;
      box-shadow: 0 0 10px #34f89a, 0 0 26px rgb(52 248 154 / 90%), 0 18px 42px rgb(52 248 154 / 38%);
      content: '';
      animation: admin-access-scan-line 420ms cubic-bezier(0.18, 0.72, 0.2, 1) forwards;
  }

  .admin-access-scan::after {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, transparent 0%, rgb(52 248 154 / 8%) 48%, transparent 52%);
      content: '';
      animation: admin-access-scan-glow 420ms ease-out forwards;
  }

  @keyframes admin-access-scan-line {
      0% {
          opacity: 0;
          transform: translateY(0);
      }

      10% {
          opacity: 1;
      }

      100% {
          opacity: 0;
          transform: translateY(120vh);
      }
  }

  @keyframes admin-access-scan-glow {
      0%, 100% {
          opacity: 0;
      }

      35% {
          opacity: 1;
      }
  }

  @keyframes home-title-calibrate {
      0% {
          letter-spacing: 0.12em;
          filter: blur(3px) brightness(0.72);
          text-shadow: 0 0 0 transparent;
      }

      58% {
          letter-spacing: 0.035em;
          filter: blur(0.6px) brightness(0.94);
          text-shadow: 0 0 14px rgb(148 210 255 / 28%);
      }

      100% {
          letter-spacing: 0;
          filter: blur(0) brightness(1);
          text-shadow: 0 0 15px rgb(255 255 255 / 10%);
      }
  }

  @keyframes home-module-lock {
      0%, 100% {
          box-shadow: inset 0 0 0 1px transparent, 0 0 0 transparent;
      }

      52% {
          box-shadow:
              inset 0 0 0 1px color-mix(in srgb, var(--lock-accent) 42%, transparent),
              0 0 18px color-mix(in srgb, var(--lock-accent) 11%, transparent);
      }
  }

  @keyframes home-signal-line {
      0% {
          opacity: 0;
          transform: scaleX(0.04);
      }

      28% {
          opacity: 0.95;
      }

      100% {
          opacity: 0;
          transform: scaleX(1);
      }
  }

  @keyframes home-frame-lock {
      0%, 100% {
          opacity: 0;
          transform: scale(0.992);
      }

      54% {
          opacity: 0.78;
          transform: scale(1);
      }
  }

  @keyframes home-corner-lock {
      0%, 100% {
          opacity: 0;
          transform: scale(0.985);
      }

      38%, 68% {
          opacity: 0.92;
          transform: scale(1);
      }
  }

  @keyframes home-icon-lock {
      0%, 100% {
          filter: none;
      }

      52% {
          filter: brightness(1.22) saturate(1.16) drop-shadow(0 0 7px color-mix(in srgb, var(--menu-accent, #60a5fa) 34%, transparent));
      }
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

  /* CSS样式部分 (恢复为您的原始样式) */
  .home-page-wrapper {
      display: flex;
      justify-content: center;
      align-items: flex-start;
      overflow-x: hidden;
      overflow-y: auto;
      padding: 1rem 1.25rem;
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      background: radial-gradient(ellipse at 35% 0, rgb(43 92 133 / 16%), transparent 55%), #090e15;
      background-color: #090e15;
      box-sizing: border-box;
  }

  .home-page-wrapper.contact-modal-open {
      overflow: hidden;
  }

  .main-container {
      padding-bottom: 1rem;
      width: 100%;
      max-width: 1200px;
      text-align: center;

      /* 给底部留出空间 */
  }

  .home-masthead {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.6rem 0 1rem;
      margin-bottom: 1rem;
  }

  .home-brand {
      display: flex;
      align-items: center;
  }

  .home-brand .main-title {
      margin: 0;
      font-size: 1.65rem;
      color: #e8f0f7;
      font-weight: 650;
      letter-spacing: 0.06em;
  }

  .brand-signature {
      color: #41c7e8;
  }

  .home-masthead .subtitle {
      margin: 0;
      font-size: 0.82rem;
      color: #8f9fb3;
      letter-spacing: 0.06em;
  }

  .home-section-title {
      display: flex;
      align-items: center;
      margin: 1.2rem 0 0.75rem;
      font-size: 0.92rem;
      text-align: left;
      color: #dce7f4;
      gap: 0.65rem;
      font-weight: 600;
      letter-spacing: 0.04em;
  }

  .status-overview-strip {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.9rem;
      margin: 0 auto 1.05rem;
      text-align: left;
  }

  .intro-active .main-title {
      animation: home-title-calibrate 0.58s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .intro-active .status-overview-card:first-child {
      --lock-accent: var(--overview-accent);

      animation: home-module-lock 0.52s 0.12s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .intro-active .status-overview-card:last-child {
      --lock-accent: var(--overview-accent);

      animation: home-module-lock 0.52s 0.16s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .intro-active .status-overview-card::before {
      opacity: 0;
      transform-origin: left center;
      animation: home-signal-line 0.44s 0.16s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .status-overview-card {
      --overview-accent: #38bdf8;

      position: relative;
      overflow: hidden;
      padding: 0.8rem 1rem;
      min-width: 0;
      min-height: 0;
      background: linear-gradient(120deg, rgb(126 195 231 / 5%), transparent 65%), #101822;
      border: 1px solid rgb(148 180 210 / 14%);
      border-radius: 14px;
      transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease;
      cursor: default;
  }

  .status-overview-card.is-interactive {
      cursor: pointer;
  }

  .status-overview-card::before {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--overview-accent), transparent);
      content: '';
      opacity: 0.3;
  }

  .status-overview-card:hover {
      transform: translateY(-2px);
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--overview-accent) 14%, transparent), transparent 62%),
          rgb(15 23 42 / 62%);
      border-color: color-mix(in srgb, var(--overview-accent) 58%, transparent);
  }

  .status-overview-card.is-interactive:focus-visible {
      outline: 2px solid #0af;
      outline-offset: 3px;
  }

  .status-overview-card.market-thermometer-container {
      --overview-accent: #38bdf8;

      text-align: left;
  }

  .market-thermometer-container:hover {
      border-color: rgb(56 189 248 / 58%);
  }

  .status-overview-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
  }

  .status-overview-heading {
      display: flex;
      align-items: baseline;
      overflow: hidden;
      min-width: 0;
      gap: 0.55rem;
  }

  .status-overview-title {
      overflow: hidden;
      margin: 0;
      min-width: 0;
      font-size: 1.08rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #fff;
      line-height: 1.25;
      font-weight: 700;
  }

  .status-overview-heading > span {
      flex: 0 0 auto;
      font-size: 0.7rem;
      color: var(--overview-accent);
      line-height: 1;
      font-weight: 600;
  }

  .status-update-time {
      flex: 0 0 auto;
      font-size: 0.72rem;
      color: #94a3b8;
      line-height: 1;
      font-variant-numeric: tabular-nums;
  }

  .market-overview-body {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 1.15rem;
      margin-top: 0.95rem;
  }

  .market-temperature-value {
      display: flex;
      align-items: baseline;
  }

  .market-temperature-value strong {
      font-size: 1.55rem;
      white-space: nowrap;
      color: #f8fafc;
      line-height: 1;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
  }

  .market-temperature-value small {
      margin-left: 0.08rem;
      font-size: 0.72rem;
      color: #94a3b8;
      font-weight: 700;
  }

  .market-temperature-scale {
      padding-bottom: 0.2rem;
      margin-top: 0.5rem;
      min-width: 0;
  }

  .thermometer-gauge {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      width: 100%;
  }

  .label {
      font-size: 0.7rem;
      font-weight: bold;
  }

  .label.cheap {
      color: #28a745;
  }

  .label.expensive {
      color: #ff4081;
  }

  .gauge-bar {
      position: relative;
      height: 8px;
      background: linear-gradient(to right, #28a745, #ffc107 50%, #ff4081);
      border-radius: 4px;
      flex-grow: 1;
  }

  .indicator {
      position: absolute;
      top: 50%;
      transform: translate(-50%, -50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: left 0.5s ease-out;
  }

  .indicator-head {
      position: absolute;
      top: -17px;
      width: 12px;
      height: 12px;
      background-color: #fff;
      border: 2px solid #121212;
      border-radius: 50%;
  }

  .indicator-line {
      position: absolute;
      top: -10px;
      width: 2px;
      height: 20px;
      background-color: #fff;
  }

  .strategy-observation-card {
      --overview-accent: #2dd4bf;
  }

  .strategy-status-list {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 0;
      align-items: center;
      margin-top: 0.76rem;
      width: 100%;
      min-height: 53px;
  }

  .strategy-status-list-loading {
      pointer-events: none;
  }

  .strategy-status-item {
      position: relative;
      display: grid;
      justify-items: center;
      align-content: center;
      overflow: hidden;
      padding: 0.1rem 0.28rem;
      min-width: 0;
      text-align: center;
      gap: 0.38rem;
  }

  .strategy-status-placeholder {
      position: relative;
      display: grid;
      justify-items: center;
      align-content: center;
      padding: 0.1rem 0.28rem 0.24rem;
      min-width: 0;
      gap: 0.38rem;
  }

  .strategy-status-item + .strategy-status-item::before {
      position: absolute;
      top: 8%;
      bottom: 8%;
      left: 0;
      width: 1px;
      background: linear-gradient(180deg, transparent, rgb(255 255 255 / 12%), transparent);
      content: '';
  }

  .strategy-status-placeholder + .strategy-status-placeholder::before {
      position: absolute;
      top: 8%;
      bottom: 8%;
      left: 0;
      width: 1px;
      background: linear-gradient(180deg, transparent, rgb(255 255 255 / 10%), transparent);
      content: '';
  }

  .strategy-status-placeholder-name,
  .strategy-status-placeholder-value {
      position: relative;
      overflow: hidden;
      background:
          linear-gradient(90deg, transparent, rgb(255 255 255 / 18%), transparent),
          rgb(148 163 184 / 16%);
      background-position: -120% 0, 0 0;
      background-size: 120% 100%, 100% 100%;
      border-radius: 999px;
      animation: strategy-status-skeleton 1.35s ease-in-out infinite;
  }

  .strategy-status-placeholder-name {
      width: min(64px, 82%);
      height: 14px;
  }

  .strategy-status-placeholder-value {
      width: min(74px, 88%);
      height: 18px;
      background:
          linear-gradient(90deg, transparent, rgb(45 212 191 / 24%), transparent),
          rgb(45 212 191 / 14%);
      background-position: -120% 0, 0 0;
      background-size: 120% 100%, 100% 100%;
  }

  .strategy-status-placeholder-rail {
      display: block;
      margin-top: 0.08rem;
      width: 68%;
      height: 2px;
      background: rgb(148 163 184 / 16%);
      border-radius: 999px;
  }

  .strategy-status-placeholder:nth-child(2n) .strategy-status-placeholder-value {
      width: min(66px, 82%);
  }

  .strategy-status-placeholder:nth-child(3n) .strategy-status-placeholder-name {
      width: min(54px, 72%);
  }

  .strategy-status-name {
      display: flex;
      justify-content: center;
      align-items: center;
      overflow: hidden;
      min-width: 0;
      max-width: 100%;
      gap: 0.3rem;
  }

  .strategy-status-name i {
      width: 5px;
      height: 5px;
      background: #94a3b8;
      border-radius: 50%;
      box-shadow: 0 0 8px currentcolor;
      flex: 0 0 auto;
  }

  .strategy-status-name em {
      overflow: hidden;
      font-size: 0.76rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #94a3b8;
      font-style: normal;
      line-height: 1.15;
  }

  .strategy-status-item strong {
      overflow: hidden;
      max-width: 100%;
      font-size: 1.02rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #e2e8f0;
      line-height: 1.1;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
  }

  .strategy-status-item.new-high .strategy-status-name i {
      color: #5eead4;
      background-color: #5eead4;
  }

  .strategy-status-item.new-high strong {
      color: #5eead4;
  }

  .strategy-status-item.repairing .strategy-status-name i {
      color: #93c5fd;
      background-color: #93c5fd;
  }

  .strategy-status-item.repairing strong {
      color: #93c5fd;
  }

  .strategy-status-item.drawdown .strategy-status-name i {
      color: #fda4af;
      background-color: #fda4af;
  }

  .strategy-status-item.drawdown strong {
      color: #fda4af;
  }

  .strategy-status-item.invalid .strategy-status-name i {
      color: #fbbf24;
      background-color: #fbbf24;
  }

  .strategy-status-item.invalid strong {
      color: #fde68a;
  }

  @keyframes strategy-status-skeleton {
      0% {
          background-position: -120% 0, 0 0;
      }

      100% {
          background-position: 220% 0, 0 0;
      }
  }

  .realtime-nav-panel {
      position: relative;
      padding: 0;
      margin: 0 auto 1.05rem;
      text-align: left;
  }

  .intro-active .realtime-six-card {
      --lock-accent: var(--accent-color);

      animation: home-module-lock 0.54s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .intro-active .realtime-six-card:nth-child(3),
  .intro-active .realtime-six-card:nth-child(4) {
      animation-delay: 0.24s;
  }

  .intro-active .realtime-six-card:nth-child(2),
  .intro-active .realtime-six-card:nth-child(5) {
      animation-delay: 0.28s;
  }

  .intro-active .realtime-six-card:nth-child(1),
  .intro-active .realtime-six-card:nth-child(6) {
      animation-delay: 0.32s;
  }

  .realtime-refresh-live {
      position: absolute;
      overflow: hidden;
      width: 1px;
      height: 1px;
      white-space: nowrap;
      clip-path: inset(50%);
  }

  .panel-kicker {
      display: inline-flex;
      align-items: center;
      padding: 0 0.55rem;
      height: 22px;
      font-size: 0.72rem;
      color: #bfdbfe;
      background: rgb(15 23 42 / 36%);
      border: 1px solid rgb(255 255 255 / 14%);
      border-radius: 999px;
      line-height: 1;
  }

  .realtime-card-value span {
      display: block;
      font-size: 0.72rem;
      color: #94a3b8;
      line-height: 1.3;
  }

  .realtime-nav-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(205px, 1fr));
      gap: 1.05rem 0.9rem;
  }

  .realtime-nav-card {
      position: relative;
      overflow: hidden;
      padding: 0.95rem;
      min-width: 0;
      min-height: 170px;
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 15%, transparent), transparent 58%),
          rgb(15 23 42 / 46%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 28%, rgb(255 255 255 / 10%));
      border-radius: 8px;
      transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease;
      cursor: default;
  }

  .realtime-nav-card.is-interactive {
      cursor: pointer;
  }

  .realtime-nav-card::before {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
      z-index: 2;
      height: 1px;
      background: linear-gradient(90deg, transparent, var(--accent-color), transparent);
      content: '';
      opacity: 0;
      pointer-events: none;
      transform: scaleX(0.04);
      transform-origin: center;
  }

  .intro-active .realtime-six-card::before {
      animation: home-signal-line 0.46s 0.34s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .realtime-nav-card::after {
      position: absolute;
      z-index: 2;
      background:
          linear-gradient(var(--accent-color), var(--accent-color)) top left / 10px 1px no-repeat,
          linear-gradient(var(--accent-color), var(--accent-color)) top left / 1px 10px no-repeat,
          linear-gradient(var(--accent-color), var(--accent-color)) right bottom / 10px 1px no-repeat,
          linear-gradient(var(--accent-color), var(--accent-color)) right bottom / 1px 10px no-repeat;
      content: '';
      opacity: 0;
      pointer-events: none;
      inset: 5px;
  }

  .intro-active .realtime-six-card::after {
      animation: home-corner-lock 0.48s 0.3s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .realtime-nav-card.is-refreshing::after {
      position: absolute;
      inset: 0;
      z-index: 0;
      background: linear-gradient(
          105deg,
          transparent 28%,
          color-mix(in srgb, var(--accent-color) 18%, transparent) 48%,
          transparent 68%
      );
      content: '';
      opacity: 1;
      pointer-events: none;
      transform: translateX(-120%);
      animation: realtime-card-refresh-sweep 1.35s ease-in-out infinite;
  }

  .realtime-nav-card.is-refreshing > :not(.tech-card-spotlight, .tech-card-border-beam) {
      position: relative;
      z-index: 1;
  }

  .realtime-nav-card.is-interactive:focus-visible {
      outline: 2px solid var(--accent-color);
      outline-offset: 3px;
  }

  .realtime-nav-card.is-interactive:hover {
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 21%, transparent), transparent 60%),
          rgb(30 41 59 / 62%);
      border-color: var(--accent-color);
      transform: translateY(-2px);
  }

  .realtime-card-top {
      display: flex;
      justify-content: space-between;
      gap: 0.6rem;
      align-items: center;
      margin-bottom: 0.75rem;
  }

  .strategy-name {
      min-width: 0;
      font-size: 1rem;
      color: #fff;
      font-weight: 700;
      line-height: 1.25;
  }

  .realtime-card-time {
      font-size: 0.72rem;
      color: #94a3b8;
      flex: 0 0 auto;
      line-height: 1;
  }

  .realtime-card-refresh-status {
      display: inline-flex;
      align-items: center;
      gap: 0.32rem;
  }

  .realtime-card-refresh-status i {
      width: 8px;
      height: 8px;
      border: 1.5px solid color-mix(in srgb, var(--accent-color) 35%, transparent);
      border-top-color: var(--accent-color);
      border-radius: 50%;
      animation: realtime-card-refresh-spin 0.75s linear infinite;
  }

  .realtime-card-refresh-status.is-refreshing,
  .realtime-card-refresh-status.is-success {
      color: color-mix(in srgb, var(--accent-color) 72%, white);
  }

  .realtime-card-refresh-status.is-error {
      color: #fda4af;
  }

  @keyframes realtime-card-refresh-spin {
      to {
          transform: rotate(360deg);
      }
  }

  @keyframes realtime-card-refresh-sweep {
      to {
          transform: translateX(120%);
      }
  }

  @media (prefers-reduced-motion: reduce) {
      .realtime-nav-card.is-refreshing::after,
      .realtime-card-refresh-status i {
          animation-duration: 3s;
      }
  }

  .realtime-nav-card.discipline-cash-card {
      background:
          linear-gradient(135deg, rgb(240 230 140 / 16%), transparent 56%),
          rgb(15 23 42 / 52%);
      border-color: rgb(240 230 140 / 50%);
  }

  .realtime-nav-card.discipline-cash-card .realtime-card-time {
      padding: 0.18rem 0.42rem;
      color: #f5eeb2;
      background: rgb(240 230 140 / 10%);
      border: 1px solid rgb(240 230 140 / 42%);
      border-radius: 999px;
  }

  .realtime-card-value {
      margin-bottom: 0.75rem;
  }

  .realtime-card-value strong {
      display: block;
      margin-top: 0.15rem;
      font-size: 1.55rem;
      color: #fff;
      line-height: 1;
      font-weight: 800;
      letter-spacing: 0;
  }

  .realtime-card-chart {
      margin-bottom: 0.55rem;
      width: 100%;
      height: 58px;
  }

  .realtime-nav-card.discipline-cash-card .realtime-card-chart {
      display: flex;
      justify-content: center;
      align-items: center;
  }

  .realtime-card-chart svg {
      display: block;
      overflow: hidden;
      width: 100%;
      height: 100%;
  }

  .realtime-nav-card.discipline-cash-card .realtime-card-chart svg {
      display: none;
  }

  .realtime-card-chart polygon {
      fill: var(--accent-color);
      opacity: 0.14;
  }

  .realtime-card-chart polyline {
      fill: none;
      stroke: var(--accent-color);
      stroke-width: 2.4;
      stroke-linecap: butt;
      stroke-linejoin: round;
      filter: none;
  }

  .realtime-chart-line {
      paint-order: stroke;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      animation: realtime-line-draw 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .realtime-card-chart .realtime-chart-line-glow {
      fill: none;
      opacity: 0.18;
      stroke: var(--accent-color);
      stroke-width: 5.2;
      stroke-linecap: butt;
      stroke-linejoin: round;
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      animation: realtime-line-draw 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .realtime-chart-area {
      opacity: 0;
      animation: realtime-area-fade 0.55s ease-out 0.28s forwards;
  }

  .realtime-return-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
  }

  .realtime-return-grid span {
      padding: 0.42rem 0.5rem;
      min-width: 0;
      background: rgb(255 255 255 / 3.5%);
      border: 1px solid rgb(255 255 255 / 6%);
      border-radius: 6px;
  }

  .realtime-return-grid em {
      display: block;
      margin-bottom: 0.22rem;
      font-size: 0.74rem;
      color: #94a3b8;
      line-height: 1.25;
      font-style: normal;
  }

  .realtime-return-grid strong {
      display: block;
      overflow: hidden;
      font-size: 0.86rem;
      line-height: 1.1;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .daily-return,
  .estimated-profit {
      font-weight: 700;
      white-space: nowrap;
  }

  .positive {
      color: #f87171 !important;
  }

  .negative {
      color: #22c55e !important;
  }

  .neutral {
      color: #cbd5e1 !important;
  }

  .quick-menu-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 0.8rem;
      margin: 0 auto;
  }

  .intro-active .quick-menu-card {
      --lock-accent: var(--menu-accent, #60a5fa);

      animation: home-module-lock 0.54s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .intro-active .quick-menu-card:nth-child(4n + 1) {
      animation-delay: 0.42s;
  }

  .intro-active .quick-menu-card:nth-child(4n + 2) {
      animation-delay: 0.45s;
  }

  .intro-active .quick-menu-card:nth-child(4n + 3) {
      animation-delay: 0.48s;
  }

  .intro-active .quick-menu-card:nth-child(4n) {
      animation-delay: 0.51s;
  }

  @media (prefers-reduced-motion: reduce) {
      .intro-active .main-title,
      .intro-active .status-overview-card,
      .intro-active .realtime-six-card,
      .intro-active .quick-menu-card,
      .intro-active .status-overview-card::before,
      .intro-active .realtime-six-card::before,
      .intro-active .realtime-six-card::after,
      .intro-active .quick-menu-card::after,
      .intro-active .quick-menu-icon {
          animation: none;
          filter: none;
          transform: none;
      }
  }

  .quick-menu-card {
      position: relative;
      display: grid;
      align-items: stretch;
      overflow: hidden;
      padding: 0.8rem 1rem;
      min-width: 0;
      min-height: 0;
      text-align: left;
      color: inherit;
      background: linear-gradient(135deg, rgb(151 184 211 / 3%), transparent), #0e151e;
      border: 1px solid rgb(148 180 210 / 11%);
      border-radius: 12px;
      transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;
      grid-template-rows: auto auto;
      align-content: start;
      gap: 0.7rem;
  }

  .quick-menu-card::before,
  .quick-menu-card::after {
      position: absolute;
      border-radius: inherit;
      content: '';
      pointer-events: none;
  }

  .quick-menu-card::before {
      background:
          radial-gradient(circle at 22% 20%, color-mix(in srgb, var(--menu-accent, #60a5fa) 24%, transparent), transparent 42%),
          radial-gradient(circle at 82% 82%, color-mix(in srgb, var(--menu-accent, #60a5fa) 16%, transparent), transparent 48%);
      opacity: 0;
      transition: opacity 0.2s ease;
      inset: -1px;
  }

  .quick-menu-card::after {
      border: 1px solid color-mix(in srgb, var(--menu-accent, #60a5fa) 22%, transparent);
      opacity: 0;
      box-shadow: inset 0 0 24px color-mix(in srgb, var(--menu-accent, #60a5fa) 8%, transparent);
      transition: opacity 0.2s ease;
      inset: 1px;
  }

  .intro-active .quick-menu-card::after {
      animation: home-frame-lock 0.5s 0.52s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .intro-active .quick-menu-icon {
      animation: home-icon-lock 0.48s 0.46s cubic-bezier(0.2, 0.72, 0.2, 1) backwards;
  }

  .quick-menu-card:hover {
      background: linear-gradient(135deg, color-mix(in srgb, var(--menu-accent, #60a5fa) 12%, transparent), color-mix(in srgb, var(--menu-accent, #60a5fa) 3%, transparent)), #101720;
      border-color: color-mix(in srgb, var(--menu-accent, #60a5fa) 40%, transparent);
      box-shadow: 0 0 12px color-mix(in srgb, var(--menu-accent, #60a5fa) 24%, transparent), 0 0 28px color-mix(in srgb, var(--menu-accent, #60a5fa) 12%, transparent), 0 8px 24px rgb(0 0 0 / 16%);
      transform: translateY(-2px);
  }

  .quick-menu-card:hover::before,
  .quick-menu-card:hover::after {
      opacity: 1;
  }

  .quick-menu-icon {
      display: grid;
      width: 42px;
      height: 42px;
      color: var(--menu-accent, #fff);
      place-items: center;
      line-height: 1;
  }

  .quick-menu-card .quick-menu-icon {
      filter: drop-shadow(0 0 3px color-mix(in srgb, var(--menu-accent) 65%, transparent));
      transition: filter 0.25s ease;
  }

  .quick-menu-card:hover .quick-menu-icon {
      filter: drop-shadow(0 0 6px color-mix(in srgb, var(--menu-accent) 85%, transparent));
  }

  .quick-menu-card.all-weather:hover .all-weather-visual-icon {
      --all-weather-outer-rotation: 150deg;
      --all-weather-inner-rotation: -200deg;
      --all-weather-core-rotation: 135deg;
      --all-weather-core-scale: 1.08;
      --all-weather-core-glow: 18px;
      --all-weather-dot-scale: 1.35;
  }

  .quick-menu-card:hover .strategy-menu-icon {
      --icon-orbit-outer-opacity: 0.7;
      --icon-orbit-outer-rotation: 145deg;
      --icon-orbit-inner-opacity: 0.5;
      --icon-orbit-inner-rotation: -190deg;
      --icon-node-scale: 1.3;
      --icon-glyph-scale: 1.06;
      --icon-glyph-glow: 5px;
  }

  .quick-menu-card.convertible-bond:hover .strategy-menu-icon {
      --convertible-flow-top-offset: -11;
      --convertible-flow-bottom-offset: 11;
      --convertible-paper-shift: -1px;
      --convertible-paper-glow: 5px;
      --convertible-chart-shift: -1.5px;
      --convertible-chart-glow: 6px;
      --convertible-spark-opacity: 1;
      --convertible-spark-scale: 1.35;
  }

  .quick-menu-card.rights-strategy:hover .strategy-menu-icon {
      --rights-ticket-shift: -2px;
      --rights-ticket-glow: 6px;
      --rights-stock-shift: -1px;
      --rights-stock-glow: 5px;
      --rights-value-glow: 7px;
      --rights-value-scale: 1.14;
      --rights-ranking-shift: -1px;
  }

  .quick-menu-card.momentum-strategy:hover .strategy-menu-icon {
      --momentum-bar-shift: -1px;
      --momentum-leader-glow: 6px;
      --momentum-line-glow: 5px;
      --momentum-line-shift: -1.5px;
      --momentum-spark-opacity: 1;
      --momentum-spark-scale: 1.35;
  }

  .quick-menu-card.micro-cap:hover .strategy-menu-icon {
      --micro-cap-node-scale: 1.12;
      --micro-cap-selected-opacity: 1;
      --micro-cap-glow: 5px;
  }

  .quick-menu-card.high-dividend:hover .strategy-menu-icon {
      --high-dividend-leaf-shift: -1.5px;
      --high-dividend-coin-scale: 1.1;
      --high-dividend-glow: 7px;
  }

  .quick-menu-card.portfolio-lab:hover .strategy-menu-icon {
      --lab-flow-offset: -9;
      --lab-input-glow: 5px;
      --lab-flask-glow: 6px;
      --lab-flask-shift: -1px;
      --lab-bubble-shift: -2px;
  }

  .quick-menu-card.lof-monitor:hover .strategy-menu-icon {
      --lof-market-glow: 6px;
      --lof-market-shift: -1.5px;
      --lof-spread-glow: 6px;
      --lof-point-scale: 1.3;
  }

  .quick-menu-card.handy-tools:hover .strategy-menu-icon {
      --tools-panel-glow: 5px;
      --tools-knob-glow: 5px;
      --tools-knob-shift: 3px;
      --tools-knob-two-shift: -3px;
      --tools-knob-three-shift: 2px;
  }

  .quick-menu-card.wealth-map:hover .strategy-menu-icon {
      --wealth-map-glow: 6px;
      --wealth-route-offset: -10;
      --wealth-pin-glow: 7px;
      --wealth-pin-shift: -2px;
  }

  .quick-menu-card.investment-ledger:hover .strategy-menu-icon {
      --ledger-page-shift: -1.5px;
      --ledger-line-glow: 8px;
      --ledger-dot-scale: 1.35;
  }

  .quick-menu-card.about-us:hover .strategy-menu-icon {
      --about-card-glow: 5px;
      --about-spark-glow: 6px;
      --about-spark-scale: 1.35;
  }

  .quick-menu-head {
      display: grid;
      align-items: center;
      min-width: 0;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 1rem;
  }

  .quick-menu-title-wrap {
      display: grid;
      min-width: 0;
      gap: 0.4rem;
  }

  .quick-menu-title-wrap strong {
      overflow: hidden;
      min-width: 0;
      font-size: 1rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #e5edf7;
      line-height: 1.15;
  }

  .quick-menu-title-wrap small {
      padding: 0.18rem 0.42rem;
      width: max-content;
      font-size: 0.68rem;
      color: var(--menu-accent, #94a3b8);
      border: 1px solid color-mix(in srgb, var(--menu-accent, #94a3b8) 55%, transparent);
      border-radius: 999px;
      font-weight: 700;
      line-height: 1;
  }

  .quick-menu-desc {
      display: block;
      font-size: 0.8rem;
      color: #94a3b6;
      line-height: 1.65;
  }

  .quick-menu-card.all-weather {
      --menu-accent: #5ca8d8;
  }

  .quick-menu-card.convertible-bond {
      --menu-accent: #a6b6c6;
  }

  .market-data-retry {
      padding: 0;
      font-size: 0.72rem;
      color: var(--overview-accent);
      background: none;
      border: 0;
      font: inherit;
      cursor: pointer;
  }

  .quick-menu-card.bond-market {
      --menu-accent: #f59e0b;
  }

  .quick-menu-card.rights-strategy {
      --menu-accent: #8f97d8;
  }

  .quick-menu-card.momentum-strategy {
      --menu-accent: #d99262;
  }

  .quick-menu-card.micro-cap {
      --menu-accent: #d9c06c;
  }

  .quick-menu-card.high-dividend {
      --menu-accent: #5bb8ad;
  }

  .quick-menu-card.live-account {
      --menu-accent: #5eb5d8;
  }

  .quick-menu-card.portfolio-lab {
      --menu-accent: #818cf8;
  }

  .quick-menu-card.handy-tools {
      --menu-accent: #c084fc;
  }

  .quick-menu-card.lof-monitor {
      --menu-accent: #22d3ee;
  }

  .quick-menu-card.about-us {
      --menu-accent: #cbd5e1;
  }

  .quick-menu-card.wealth-map {
      --menu-accent: #2dd4bf;
  }

  .quick-menu-card.investment-ledger {
      --menu-accent: #2dd4bf;
  }

  .quick-menu-card.strategy-ledger {
      --menu-accent: #a78bfa;
  }

  .features-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;

      /* 应用加载动画, 延迟0.6秒 */
      animation: fadeInUp 0.5s ease-out 0.6s forwards;
      opacity: 0;
  }

  .strategy-card {
      position: relative;
      display: flex;
      justify-content: center;
      overflow: hidden;
      padding: 1.2rem;
      min-height: 150px;
      text-align: center;
      text-decoration: none;
      color: inherit;

      /* 修改：使用更有质感的渐变背景 */
      background: linear-gradient(145deg, rgb(255 255 255 / 5%), rgb(255 255 255 / 2%));
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      transition: transform 0.4s ease, box-shadow 0.4s ease;
      cursor: pointer;
      backdrop-filter: blur(10px);
      flex-direction: column;
  }

  .disabled-card {
      /* 关键：为伪元素定位做准备 */
      position: relative;
      cursor: not-allowed;

      /* 我们不再使用 filter 和 opacity，因为覆盖层效果更好 */
  }

  /* 创建一个覆盖在卡片上方的“毛玻璃”层 */
  .disabled-card::after {
      /* 直接使用 emoji 作为锁图标 */
      position: absolute;
      top: 0;
      left: 0;
      z-index: 5;

      /* 与卡片圆角保持一致 */

      /* 图标样式与居中 */
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
      height: 100%;
      font-size: 2.5rem;
      color: rgb(255 255 255 / 70%);

      /* 覆盖层样式 */
      background-color: rgb(0 0 0 / 40%);

      /* 兼容 Safari */
      border-radius: 12px;

      /* 动画效果 */
      opacity: 0;
      transition: opacity 0.3s ease;
      content: '🔒';
      -webkit-backdrop-filter: blur(4px);
      backdrop-filter: blur(4px);
  }

  /* 当鼠标悬浮在禁用的卡片上时，显示覆盖层 */
  .disabled-card:hover::after {
      opacity: 1;
  }

  /* 让卡片原有内容在覆盖层之下，并稍微变暗 */
  .disabled-card .card-icon,
  .disabled-card .card-title,
  .disabled-card .card-description {
      opacity: 0.5;
      transition: opacity 0.3s ease;
  }

  /* 确保通用 hover 样式被修改 */
  .strategy-card:not(.disabled-card):hover {
      transform: translateY(-8px) scale(1.03);
  }

  .wealth-map:not(.quick-menu-card):hover {
      border-color: #2dd4bf;
      box-shadow: 0 0 15px #2dd4bf;
  }

  .wealth-map .card-icon {
      color: #2dd4bf;
  }

  .about-us:not(.quick-menu-card):hover {
      border-color: #ffc107;
      box-shadow: 0 0 15px #ffc107;
  }

  .about-us .card-icon {
      color: #ffc107;
  }

  .market-compass:not(.quick-menu-card):hover {
      /* 一种青色光晕 */
      border-color: #39cccc;
      box-shadow: 0 0 15px #39cccc;
  }

  .market-compass .card-icon {
      color: #39cccc;
  }

  .card-icon {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 0.6rem;

      /* 👇 新增以下 3 行，锁死图标容器的高度和布局 */
      height: 45px;
      font-size: 2.2rem;
  }

  .card-title {
      margin-bottom: 0.5rem;
      font-size: 1.2rem;
      font-weight: bold;
  }

  .card-description {
      font-size: 0.8rem;
      color: #b0c4de;
      line-height: 1.5;
  }

  .all-weather:not(.quick-menu-card):hover {
      border-color: #0af;
      box-shadow: 0 0 15px #0af;
  }

  .all-weather .card-icon {
      color: #0af;
  }

  /* 选项 A 样式 */

  /* 选项 B 样式 */
  .portfolio-lab:not(.quick-menu-card, .disabled-card):hover {
      border-color: #6366f1;

      /* 深邃的蓝紫光晕 */
      box-shadow: 0 0 15px #6366f1;
  }

  .portfolio-lab .card-icon {
      color: #6366f1;
  }

  .lof-monitor:not(.quick-menu-card):hover {
      border-color: #0af;
      box-shadow: 0 0 15px rgb(0 170 255 / 70%);
  }

  .lof-monitor .card-icon {
      filter: drop-shadow(0 0 8px rgb(0 170 255 / 55%));
  }

  .handy-tools:not(.quick-menu-card):hover {
      border-color: #8a2be2;
      box-shadow: 0 0 15px #8a2be2;
  }

  .handy-tools .card-icon {
      color: #8a2be2;
  }

  .micro-cap:not(.quick-menu-card):hover {
      border-color: #d9c06c;
      box-shadow: 0 0 15px #d9c06c;
  }

  .micro-cap .card-icon {
      color: #d9c06c;
  }

  /* --- 修改：ETF动量策略的卡片样式 (熔岩橙色系) --- */
  .momentum-strategy:not(.quick-menu-card, .disabled-card):hover {
      border-color: #d99262;

      /* 悬停时的光晕，改为橙红色 */
      box-shadow: 0 0 15px #d99262;
  }

  .momentum-strategy .card-icon {
      color: #d99262;

      /* 图标颜色 */
  }

  .micro-cap-admin {
      /* 背景改为深紫色渐变，区别于关于我们的黄色 */

      /* background: linear-gradient(145deg, rgba(157, 78, 221, 0.08), rgba(0, 0, 0, 0.3));
                                                                                                                      border: 1px solid rgba(157, 78, 221, 0.2); */
  }

  .micro-cap-admin:not(.quick-menu-card, .disabled-card):hover {
      /* 悬停时：显示香槟金色的边框和光晕，低调奢华 */
      border-color: #d4af37;
      box-shadow: 0 0 15px rgb(212 175 55 / 30%);
      transform: translateY(-8px) scale(1.03);
  }

  .micro-cap-admin .card-icon {
      color: #d4af37; /* 香槟金图标 */
  }

  .convertible-bond:not(.quick-menu-card):hover {
      border-color: #a6b6c6;
      box-shadow: 0 0 15px #a6b6c6;
  }

  .convertible-bond .card-icon {
      color: #a6b6c6;
  }

  .bond-market:not(.quick-menu-card):hover {
      border-color: #f59e0b;
      box-shadow: 0 0 15px rgb(245 158 11 / 70%);
  }

  .rights-strategy:not(.quick-menu-card):hover {
      border-color: #8f97d8;
      box-shadow: 0 0 15px #8f97d8;
  }

  .rights-strategy .card-icon {
      color: #8f97d8;
  }

  /* 页面底部会员信息的样式 */
  .user-actions-footer {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-top: 2rem;

      /* 使用一种柔和、不刺眼的颜色 */
      font-size: 0.9rem;
      text-align: center;

      /* 与上方网格保持足够距离 */
      color: #8392a5;
      font-weight: 500;
      gap: 0.8rem;
  }

  .actions-wrapper {
      display: flex;
      align-items: center;
      gap: 0.8rem;
  }

  .user-actions-footer,
  .actions-wrapper {
      gap: 0.8rem;
  }

  .membership-status {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
  }

  .membership-icon {
      display: inline-block;
      line-height: 1;
      transform: translateY(-1px);
  }

  .user-actions-footer .separator {
      color: rgb(131 146 165 / 50%);

      /* 分隔符颜色更淡一些 */
  }

  .user-actions-footer .action-link {
      /* 链接颜色与普通文本一致 */
      padding-top: 1px;
      color: #8392a5;
      transition: all 0.3s ease;
      border-bottom: 1px solid transparent;

      /* 准备一个透明的下划线，用于悬停效果 */
      cursor: pointer;

      /* 平滑过渡效果 */
  }

  .user-actions-footer .action-button {
      appearance: none;
      padding: 1px 0 0;
      background: none;
      border-top: 0;
      border-right: 0;
      border-bottom: 1px solid transparent;
      border-left: 0;
      font: inherit;
  }

  /* 鼠标悬停时，链接才变得突出 */
  .user-actions-footer .action-link:hover {
      color: #0af;

      /* 悬停时变为高亮色 */
      border-bottom-color: #0af;

      /* 显示下划线 */

      /* 修改：添加辉光效果 */
      text-shadow: 0 0 8px rgb(0 170 255 / 70%);
  }

  /* --- 之后的所有样式都恢复为您的原始版本 --- */

  .modal-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 1000;
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
      height: 100%;
      background-color: var(--xk-modal-backdrop);
      backdrop-filter: var(--xk-modal-blur);
  }

  .modal-content {
      padding: 1.5rem 2rem;
      width: 90%;
      max-width: 800px;
      background: var(--xk-modal-surface);
      border: 1px solid var(--xk-modal-border);
      border-radius: var(--xk-modal-radius);
      box-shadow: var(--xk-modal-shadow);
      transform: scale(1);
  }

  .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .modal-header h3 {
      margin: 0;
      font-size: 1.4rem;
  }

  .realtime-chart-backdrop {
      padding: 1rem;
      box-sizing: border-box;
  }

  .realtime-chart-modal-content {
      overflow-y: auto;
      padding: 1.35rem 1.45rem;
      width: min(1060px, calc(100vw - 2rem));
      max-width: 1060px;
      max-height: calc(100vh - 2rem);
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 11%, transparent), rgb(15 23 42 / 97%) 46%),
          rgb(15 23 42 / 96%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 38%, rgb(255 255 255 / 14%));
      border-radius: 14px;
      box-shadow: 0 24px 70px rgb(0 0 0 / 58%);
  }

  .realtime-chart-header {
      align-items: center;
      gap: 0.85rem;
      padding-bottom: 0.85rem;
      margin-bottom: 1rem;
  }

  .realtime-header-title-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 0.65rem;
      min-width: 0;
  }

  .realtime-header-dot {
      width: 9px;
      height: 9px;
      background: var(--accent-color);
      border-radius: 50%;
      box-shadow: 0 0 10px var(--accent-color);
      align-self: center;
      flex: 0 0 auto;
  }

  .realtime-chart-header h3 {
      margin: 0;
      font-size: 1.38rem;
      color: #fff;
      line-height: 1.2;
  }

  .realtime-header-updated {
      padding: 0.2rem 0.6rem;
      font-size: 0.74rem;
      white-space: nowrap;
      color: #94a3b8;
      background: rgb(255 255 255 / 4.5%);
      border: 1px solid rgb(148 163 184 / 18%);
      border-radius: 999px;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
  }

  .realtime-modal-nav {
      display: inline-flex;
      align-items: center;
      padding: 2px;
      height: 32px;
      background: rgb(15 23 42 / 78%);
      border: 1px solid rgb(148 163 184 / 22%);
      border-radius: 8px;
      box-sizing: border-box;
  }

  .realtime-modal-nav button {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0;
      width: 26px;
      height: 26px;
      color: #cbd5e1;
      background: transparent;
      border: 0;
      border-radius: 6px;
      transition: background 0.18s ease, color 0.18s ease, opacity 0.18s ease;
      box-sizing: border-box;
      line-height: 0;
      cursor: pointer;
  }

  .realtime-modal-nav button svg {
      display: block;
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentcolor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
  }

  .realtime-modal-nav button:hover:not(:disabled) {
      color: #fff;
      background: rgb(56 189 248 / 18%);
  }

  .realtime-modal-nav button:disabled {
      opacity: 0.35;
      cursor: not-allowed;
  }

  .realtime-modal-nav-index {
      padding: 0 0.2rem;
      min-width: 2.8ch;
      font-size: 0.72rem;
      text-align: center;
      color: #94a3b8;
      font-variant-numeric: tabular-nums;
      user-select: none;
  }

  .realtime-modal-refresh-btn {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0;
      width: 32px;
      height: 32px;
      color: #cbd5e1;
      background: rgb(15 23 42 / 78%);
      border: 1px solid rgb(148 163 184 / 22%);
      border-radius: 8px;
      transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
      box-sizing: border-box;
      line-height: 0;
      cursor: pointer;
  }

  .realtime-modal-refresh-btn svg {
      display: block;
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentcolor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
  }

  .realtime-modal-refresh-btn:hover:not(:disabled) {
      color: #fff;
      background: rgb(56 189 248 / 18%);
      border-color: rgb(56 189 248 / 44%);
  }

  .realtime-modal-refresh-btn:disabled {
      opacity: 0.42;
      cursor: not-allowed;
  }

  .realtime-modal-refresh-btn.is-spinning svg {
      animation: realtime-modal-spin 0.8s linear infinite;
  }

  @keyframes realtime-modal-spin {
      from {
          transform: rotate(0deg);
      }

      to {
          transform: rotate(360deg);
      }
  }

  .realtime-modal-body {
      display: grid;
      grid-template-columns: minmax(0, 1.42fr) minmax(300px, 1fr);
      gap: 1.15rem;
      align-items: stretch;
  }

  .realtime-modal-primary {
      display: flex;
      flex-direction: column;
      min-width: 0;
  }

  .realtime-modal-aside {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-width: 0;
  }

  .realtime-chart-metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.65rem;
      margin-bottom: 0.85rem;
  }

  .realtime-chart-metrics div {
      padding: 0.68rem 0.8rem;
      min-width: 0;
      background: rgb(255 255 255 / 4.5%);
      border: 1px solid rgb(255 255 255 / 9%);
      border-radius: 9px;
  }

  .realtime-chart-metrics span {
      display: block;
      margin-bottom: 0.28rem;
      font-size: 0.74rem;
      color: #94a3b8;
      line-height: 1.2;
  }

  .realtime-chart-metrics strong {
      display: block;
      overflow: hidden;
      min-width: 0;
      font-size: 1.15rem;
      font-variant-numeric: tabular-nums;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #f8fafc;
      line-height: 1.2;
  }

  .realtime-holdings-panel {
      display: flex;
      padding: 0.78rem 0.85rem;
      min-height: 0;
      background: rgb(8 14 24 / 58%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 20%, rgb(148 163 184 / 16%));
      border-radius: 10px;
      flex-direction: column;
      flex: 1 1 auto;
  }

  .realtime-holdings-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 0.52rem;
      margin-bottom: 0.5rem;
      gap: 0.5rem;
      border-bottom: 1px solid rgb(148 163 184 / 14%);
  }

  .realtime-holdings-head strong {
      font-size: 0.86rem;
      color: #f1f5f9;
  }

  .realtime-holdings-head span {
      font-size: 0.72rem;
      color: #94a3b8;
      font-variant-numeric: tabular-nums;
  }

  .realtime-holdings-list {
      display: flex;
      overflow-y: auto;
      padding-right: 0.15rem;
      max-height: 316px;
      flex-direction: column;
      gap: 0.34rem;
  }

  .realtime-holding-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.44rem 0.58rem;
      background: rgb(255 255 255 / 3.2%);
      border: 1px solid rgb(148 163 184 / 10%);
      border-radius: 7px;
      gap: 0.6rem;
  }

  .realtime-holding-row.is-take-profit {
      background: linear-gradient(135deg, rgb(251 191 36 / 14%), rgb(255 255 255 / 3%));
      border-color: rgb(251 191 36 / 48%);
  }

  .realtime-holding-name {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      min-width: 0;
  }

  .realtime-holding-name span {
      overflow: hidden;
      font-size: 0.8rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #e2e8f0;
      font-weight: 500;
  }

  .realtime-holding-name small {
      flex: 0 0 auto;
      font-size: 0.7rem;
      color: #8fa3bb;
      font-variant-numeric: tabular-nums;
  }

  .realtime-holding-figures {
      display: inline-flex;
      align-items: baseline;
      gap: 0.65rem;
      flex: 0 0 auto;
      font-variant-numeric: tabular-nums;
  }

  .realtime-holding-figures strong {
      min-width: 3.6rem;
      font-size: 0.82rem;
      text-align: right;
      color: #f8fafc;
      font-weight: 700;
  }

  .realtime-holding-figures em {
      min-width: 3.7rem;
      font-size: 0.78rem;
      text-align: right;
      font-style: normal;
      font-weight: 700;
  }

  .realtime-take-profit-badge {
      flex: 0 0 auto;
      padding: 0.1rem 0.34rem;
      font-size: 0.6rem;
      font-style: normal;
      white-space: nowrap;
      color: #fde68a;
      background: rgb(245 158 11 / 18%);
      border: 1px solid rgb(251 191 36 / 42%);
      border-radius: 999px;
      line-height: 1.15;
      font-weight: 700;
  }

  .realtime-holding-figures .realtime-take-profit-value {
      color: #fbbf24;
      text-shadow: 0 0 10px rgb(251 191 36 / 28%);
  }

  .realtime-holdings-empty {
      margin: 1rem 0;
      font-size: 0.8rem;
      text-align: center;
      color: #8fa3bb;
  }

  .realtime-allocation-locked {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.85rem 0.9rem;
      width: 100%;
      font-size: 0.82rem;
      text-align: left;
      color: #94a3b8;
      background: rgb(255 255 255 / 3.5%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 24%, rgb(255 255 255 / 10%));
      border-radius: 8px;
      transition: background 0.2s ease, border-color 0.2s ease;
      font: inherit;
      line-height: 1.4;
      cursor: pointer;
  }

  .realtime-allocation-locked:hover {
      background: color-mix(in srgb, var(--accent-color) 10%, rgb(255 255 255 / 4%));
      border-color: color-mix(in srgb, var(--accent-color) 48%, rgb(255 255 255 / 14%));
  }

  .realtime-allocation-unlock {
      font-weight: 600;
      color: var(--accent-color, #5ca8d8);
  }

  .realtime-chart-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.55rem;
      flex-wrap: wrap;
      gap: 0.5rem;
  }

  .realtime-chart-period-title {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0.45rem;
      color: #f8fafc;
  }

  .realtime-chart-period-title small {
      color: #94a3b8;
  }

  .realtime-chart-periods {
      position: relative;
      display: grid;
      padding: 3px;
      background: rgb(0 0 0 / 18%);
      border: 1px solid rgb(255 255 255 / 9%);
      border-radius: 8px;
      isolation: isolate;
      grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .realtime-chart-periods::before {
      position: absolute;
      z-index: -1;
      width: calc((100% - 6px) / 3);
      background: color-mix(in srgb, var(--accent-color) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--accent-color) 42%, transparent);
      border-radius: 6px;
      box-shadow: inset 0 0 14px color-mix(in srgb, var(--accent-color) 8%, transparent);
      transition: transform 200ms ease-out;
      inset: 3px auto 3px 3px;
      box-sizing: border-box;
      pointer-events: none;
      content: '';
  }

  .realtime-chart-periods[data-period='month']::before {
      transform: translateX(100%);
  }

  .realtime-chart-periods[data-period='year']::before {
      transform: translateX(200%);
  }

  .realtime-chart-periods button,
  .realtime-history-status button {
      padding: 0.4rem 0.65rem;
      white-space: nowrap;
      color: #cbd5e1;
      background: transparent;
      border: 0;
      border-radius: 5px;
      font: inherit;
      cursor: pointer;
  }

  .realtime-chart-periods button {
      min-width: 3.25rem;
      font-size: 0.8125rem;
      color: #9fb0c2;
      transition: color 180ms ease, background-color 180ms ease;
      font-weight: 600;
  }

  .realtime-chart-periods button:hover:not([aria-pressed='true']),
  .realtime-history-status button:hover {
      background: rgb(255 255 255 / 8%);
  }

  .realtime-chart-periods button[aria-pressed='true'] {
      color: color-mix(in srgb, var(--accent-color) 26%, white);
  }

  @media (prefers-reduced-motion: reduce) {
      .realtime-chart-periods::before,
      .realtime-chart-periods button {
          transition: none;
      }
  }

  .realtime-history-status {
      display: flex;
      justify-content: center;
      align-items: center;
      color: #94a3b8;
      gap: 0.5rem;
      cursor: default;
  }

  .realtime-history-status button {
      color: #f8fafc;
      background: rgb(255 255 255 / 6%);
  }

  .realtime-large-chart {
      position: relative;
      padding: 1rem 1rem 0.75rem;
      background:
          linear-gradient(180deg, color-mix(in srgb, var(--accent-color) 10%, transparent), transparent 58%),
          rgb(2 6 23 / 48%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 8px;
      cursor: crosshair;
  }

  .realtime-history-chart {
      width: 100%;
      height: calc(320px + 1.6rem);
  }

  .realtime-large-chart svg {
      display: block;
      overflow: hidden;
      width: 100%;
      height: 320px;
  }

  .realtime-large-chart line {
      stroke: rgb(255 255 255 / 8%);
      stroke-width: 1;
  }

  .realtime-large-chart .session-divider {
      stroke: rgb(255 255 255 / 14%);
      stroke-dasharray: 5 5;
   }

  .realtime-large-chart .zero-baseline {
      stroke: rgb(226 232 240 / 62%);
      stroke-width: 1.25;
      stroke-dasharray: 6 5;
  }

  .realtime-large-chart .zero-baseline-label {
      fill: rgb(226 232 240 / 82%);
      font-size: 11px;
      font-weight: 700;
      paint-order: stroke;
      pointer-events: none;
      stroke: rgb(2 6 23 / 88%);
      stroke-width: 3px;
  }

  .realtime-large-chart .hover-guide {
      stroke: color-mix(in srgb, var(--accent-color) 72%, white);
      stroke-width: 1.25;
      stroke-dasharray: 4 4;
      filter: drop-shadow(0 0 4px color-mix(in srgb, var(--accent-color) 48%, transparent));
      pointer-events: none;
  }

  .realtime-large-chart .hover-point {
      fill: var(--accent-color);
      stroke: #fff;
      stroke-width: 2;
      filter: drop-shadow(0 0 6px color-mix(in srgb, var(--accent-color) 68%, transparent));
      pointer-events: none;
  }

  .realtime-large-chart polygon {
      fill: var(--accent-color);
      opacity: 0.16;
  }

  .realtime-large-chart polyline {
      fill: none;
      stroke: var(--accent-color);
      stroke-width: 3;
      stroke-linecap: butt;
      stroke-linejoin: round;
      filter: drop-shadow(0 0 8px color-mix(in srgb, var(--accent-color) 55%, transparent));
  }

  @keyframes realtime-line-draw {
      to {
          stroke-dashoffset: 0;
      }
  }

  @keyframes realtime-area-fade {
      to {
          opacity: 0.16;
      }
  }

  .realtime-chart-axis {
      position: relative;
      margin-top: 0.6rem;
      height: 1rem;
      font-size: 0.76rem;
      color: #94a3b8;
      line-height: 1.2;
   }

  .realtime-chart-axis span {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      white-space: nowrap;
  }

  .realtime-chart-axis span:first-child {
      transform: translateX(0);
  }

  .realtime-chart-axis span:last-child {
      transform: translateX(-100%);
  }

  .realtime-chart-tooltip {
      position: absolute;
      z-index: 2;
      display: grid;
      padding: 0.58rem 0.68rem;
      min-width: 128px;
      color: #e5edf7;
      background: rgb(15 23 42 / 94%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 45%, rgb(255 255 255 / 18%));
      border-radius: 8px;
      box-shadow: 0 12px 26px rgb(0 0 0 / 36%);
      gap: 0.18rem;
      pointer-events: none;
      transform: translate(-50%, calc(-100% - 12px));
  }

  .realtime-chart-tooltip::after {
      position: absolute;
      bottom: -5px;
      left: 50%;
      width: 10px;
      height: 10px;
      background: rgb(15 23 42 / 94%);
      content: '';
      border-right: 1px solid color-mix(in srgb, var(--accent-color) 45%, rgb(255 255 255 / 18%));
      border-bottom: 1px solid color-mix(in srgb, var(--accent-color) 45%, rgb(255 255 255 / 18%));
      transform: translateX(-50%) rotate(45deg);
  }

  .realtime-chart-tooltip span {
      font-size: 0.72rem;
      color: #94a3b8;
      line-height: 1.2;
  }

  .realtime-chart-tooltip strong {
      font-size: 1rem;
      color: #fff;
      line-height: 1.15;
      font-weight: 800;
  }

  .realtime-chart-tooltip em {
      font-size: 0.75rem;
      font-style: normal;
      font-weight: 700;
      line-height: 1.2;
  }

  .strategy-observation-backdrop {
      padding: 1rem;
      background: rgb(0 0 0 / 70%);
      backdrop-filter: blur(8px);
  }

  .strategy-observation-modal-content {
      position: relative;
      overflow-x: hidden;
      overflow-y: auto;
      padding: 0.9rem 1rem;
      width: min(1200px, calc(100vw - 2rem));
      max-width: 1200px;
      max-height: calc(100vh - 2rem);
      background: #111827;
      border-color: rgb(255 255 255 / 18%);
      border-radius: 8px;
      box-shadow: 0 16px 50px rgb(0 0 0 / 45%);
      isolation: isolate;
  }

  .strategy-observation-modal-content::-webkit-scrollbar {
      width: 5px;
  }

  .strategy-observation-modal-content::-webkit-scrollbar-track {
      background: transparent;
  }

  .strategy-observation-modal-content::-webkit-scrollbar-thumb {
      background: #475569;
      border-radius: 999px;
  }

  .strategy-observation-modal-content .modal-header {
      align-items: center;
      padding: 0.15rem 0.1rem 0.72rem;
      margin-bottom: 0.65rem;
      border-bottom-color: rgb(125 211 252 / 17%);
  }

  .strategy-observation-modal-content .modal-header h3 {
      display: flex;
      align-items: center;
      margin: 0;
      font-size: 1.3rem;
      color: #fff;
      line-height: 1.2;
      letter-spacing: 0.02em;
  }

  .strategy-observation-modal-body {
      display: flex;
      flex-direction: column;
      gap: 0.78rem;
  }

  .strategy-observation-overview-charts {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.72rem;
  }

  .strategy-observation-chart-card {
      padding: 0.62rem 0.72rem 0.45rem;
      min-width: 0;
      background: rgb(15 23 42 / 58%);
      border: 1px solid rgb(148 163 184 / 16%);
      border-radius: 8px;
  }

  .strategy-observation-chart-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 0.5rem;
      margin-bottom: 0.25rem;
  }

  .strategy-observation-chart-header span {
      font-size: 0.82rem;
      font-weight: 600;
      color: #e2e8f0;
  }

  .strategy-observation-chart-header small {
      font-size: 0.68rem;
      color: #8fa3b8;
  }

  .strategy-observation-chart {
      width: 100%;
      height: 218px;
  }

  .strategy-observation-modal-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.72rem;
      align-items: stretch;
  }

  .strategy-observation-modal-item {
      --status-accent: #94a3b8;

      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 0.66rem 0.74rem 0.72rem;
      min-width: 0;
      background: rgb(15 23 42 / 62%);
      border: 1px solid rgb(148 163 184 / 18%);
      border-radius: 8px;
      box-shadow: none;
      transition: border-color 0.24s ease, box-shadow 0.24s ease, background 0.24s ease;
  }

  .strategy-observation-modal-item.is-highlighted {
      background: rgb(18 32 54 / 82%);
      border-color: rgb(56 189 248 / 72%);
      box-shadow: 0 0 0 1px rgb(56 189 248 / 38%), 0 10px 26px rgb(56 189 248 / 16%);
  }

  .strategy-observation-modal-item.new-high {
      --status-accent: #2dd4bf;
  }

  .strategy-observation-modal-item.repairing {
      --status-accent: #60a5fa;
  }

  .strategy-observation-modal-item.drawdown {
      --status-accent: #fb7185;
  }

  .strategy-observation-modal-item.invalid {
      --status-accent: #f59e0b;
  }

  .strategy-observation-modal-top {
      display: flex;
      justify-content: space-between;
      gap: 0.45rem;
      align-items: center;
      padding-bottom: 0.48rem;
      margin-bottom: 0.44rem;
      border-bottom: 1px solid color-mix(in srgb, var(--status-accent) 16%, transparent);
  }

  .strategy-observation-modal-top div {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      align-items: center;
      min-width: 0;
  }

  .strategy-observation-modal-top strong {
      font-size: 0.98rem;
      color: #f8fafc;
      line-height: 1.2;
  }

  .strategy-observation-status-pill {
      flex: 0 0 auto;
      padding: 0.14rem 0.46rem;
      font-size: 0.69rem;
      color: var(--status-accent);
      background: color-mix(in srgb, var(--status-accent) 10%, transparent);
      border: 1px solid color-mix(in srgb, var(--status-accent) 38%, transparent);
      border-radius: 999px;
      line-height: 1.2;
      box-shadow: 0 0 12px color-mix(in srgb, var(--status-accent) 12%, transparent);
  }

  .strategy-observation-regime-pill {
      flex: 0 0 auto;
      padding: 0.13rem 0.42rem;
      font-size: 0.66rem;
      font-style: normal;
      font-weight: 500;
      border: 1px solid rgb(148 163 184 / 24%);
      border-radius: 999px;
      line-height: 1.2;
  }

  .strategy-observation-regime-pill.tone-calm {
      color: #5eead4;
      background: rgb(45 212 191 / 10%);
      border-color: rgb(45 212 191 / 28%);
  }

  .strategy-observation-regime-pill.tone-repair {
      color: #93c5fd;
      background: rgb(96 165 250 / 10%);
      border-color: rgb(96 165 250 / 28%);
  }

  .strategy-observation-regime-pill.tone-warm {
      color: #fcd34d;
      background: rgb(251 191 36 / 10%);
      border-color: rgb(251 191 36 / 28%);
  }

  .strategy-observation-regime-pill.tone-caution {
      color: #fda4af;
      background: rgb(251 113 133 / 10%);
      border-color: rgb(251 113 133 / 30%);
  }

  .strategy-observation-modal-top time {
      flex: 0 0 auto;
      padding: 0.16rem 0.38rem;
      font-size: 0.66rem;
      color: #9fb0c5;
      background: rgb(15 23 42 / 52%);
      border: 1px solid rgb(148 163 184 / 11%);
      border-radius: 5px;
      line-height: 1.2;
  }

  .strategy-observation-section {
      padding-top: 0.44rem;
      margin-top: 0.42rem;
      border-top: 1px solid rgb(148 163 184 / 11%);
  }

  .strategy-observation-modal-top + .strategy-observation-section {
      padding-top: 0;
      margin-top: 0;
      border-top: 0;
  }

  .strategy-observation-metric-grid {
      display: grid;
      gap: 0.38rem;
  }

  .strategy-observation-core-grid.is-new-high-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .strategy-observation-core-grid.is-drawdown-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .strategy-observation-temperature-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .strategy-observation-temperature-grid.has-three-temps {
      grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .strategy-observation-metric,
  .strategy-observation-temperature {
      position: relative;
      padding: 0.36rem 0.48rem;
      min-width: 0;
      background: linear-gradient(145deg, rgb(51 65 85 / 34%), rgb(15 23 42 / 42%));
      border: 1px solid rgb(148 163 184 / 11%);
      border-radius: 7px;
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 2%);
      transition: background 0.2s ease, border-color 0.2s ease;
  }

  .strategy-observation-metric {
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-height: 48px;
  }

  .strategy-observation-metric:hover,
  .strategy-observation-temperature:hover {
      background: linear-gradient(145deg, rgb(51 65 85 / 48%), rgb(15 23 42 / 52%));
      border-color: color-mix(in srgb, var(--status-accent) 24%, #334155);
  }

  .strategy-observation-metric-label {
      display: inline-flex;
      gap: 0.22rem;
      align-items: center;
      max-width: 100%;
      font-size: 0.66rem;
      color: #9fb0c5;
      line-height: 1.25;
  }

  .strategy-observation-metric > strong {
      display: block;
      margin-top: 0.18rem;
      font-size: 0.84rem;
      overflow-wrap: anywhere;
      color: #f8fafc;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
  }

  .strategy-observation-metric.tone-positive > strong {
      color: #5eead4;
  }

  .strategy-observation-metric.tone-negative > strong {
      color: #fda4af;
  }

  .strategy-observation-metric.tone-accent > strong {
      color: #93c5fd;
  }

  .strategy-observation-recovery-meter {
      display: flex;
      flex-direction: column;
      gap: 0.28rem;
      padding: 0.36rem 0.48rem;
      margin-top: 0.42rem;
      background: rgb(15 23 42 / 44%);
      border: 1px solid rgb(148 163 184 / 10%);
      border-radius: 7px;
  }

  .strategy-observation-recovery-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.66rem;
      color: #8fa3b8;
      font-variant-numeric: tabular-nums;
  }

  .strategy-observation-recovery-meta strong {
      font-size: 0.7rem;
      color: #7dd3fc;
      font-weight: 600;
  }

  .strategy-observation-recovery-track {
      --recovery-progress: 0%;

      position: relative;
      height: 5px;
      background: linear-gradient(90deg, rgb(251 113 133 / 24%), rgb(96 165 250 / 18%), rgb(45 212 191 / 20%));
      border-radius: 999px;
  }

  .strategy-observation-recovery-fill {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      width: clamp(0%, var(--recovery-progress), 100%);
      background: linear-gradient(90deg, #fb7185, #60a5fa, #2dd4bf);
      border-radius: inherit;
  }

  .strategy-observation-recovery-dot {
      position: absolute;
      top: 50%;
      left: clamp(0%, var(--recovery-progress), 100%);
      width: 9px;
      height: 9px;
      background: #f8fafc;
      border: 2px solid #38bdf8;
      border-radius: 50%;
      box-shadow: 0 0 8px rgb(56 189 248 / 70%);
      transform: translate(-50%, -50%);
  }

  .strategy-observation-newhigh-ribbon {
      display: flex;
      align-items: center;
      gap: 0.42rem;
      padding: 0.4rem 0.52rem;
      margin-top: 0.42rem;
      font-size: 0.72rem;
      color: #99f6e4;
      background: linear-gradient(90deg, rgb(45 212 191 / 12%), rgb(45 212 191 / 4%));
      border: 1px solid rgb(45 212 191 / 20%);
      border-radius: 7px;
  }

  .strategy-observation-newhigh-dot {
      flex: 0 0 auto;
      width: 7px;
      height: 7px;
      background: #2dd4bf;
      border-radius: 50%;
      box-shadow: 0 0 10px rgb(45 212 191 / 75%);
  }

  .strategy-observation-temperature-label {
      display: flex;
      justify-content: space-between;
      gap: 0.42rem;
      align-items: center;
  }

  .strategy-observation-temp-value {
      display: inline-flex;
      align-items: baseline;
      gap: 0.3rem;
      white-space: nowrap;
  }

  .strategy-observation-temp-value em {
      font-size: 0.62rem;
      font-style: normal;
      color: color-mix(in srgb, var(--temperature-accent) 72%, #cbd5e1);
      opacity: 0.9;
  }

  .strategy-observation-temperature-label strong {
      font-size: 0.88rem;
      text-align: right;
      overflow-wrap: anywhere;
      color: color-mix(in srgb, var(--temperature-accent) 78%, #fff);
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
  }

  .strategy-observation-temperature.is-trend {
      --temperature-accent: #38bdf8;
  }

  .strategy-observation-temperature.is-repair {
      --temperature-accent: #2dd4bf;
  }

  .strategy-observation-temperature.is-risk-low {
      --temperature-accent: #34d399;
  }

  .strategy-observation-temperature.is-risk-medium {
      --temperature-accent: #fbbf24;
  }

  .strategy-observation-temperature.is-risk-high {
      --temperature-accent: #fb7185;
  }

  .strategy-observation-temperature.is-risk-neutral {
      --temperature-accent: #94a3b8;
  }

  .strategy-observation-temperature {
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--temperature-accent) 9%, transparent), transparent 70%),
          rgb(30 41 59 / 38%);
      border-color: color-mix(in srgb, var(--temperature-accent) 18%, #334155);
      border-radius: 7px;
  }

  .strategy-observation-progress {
      position: relative;
      overflow: hidden;
      margin-top: 0.3rem;
      height: 6px;
      background: rgb(148 163 184 / 16%);
      border: 1px solid rgb(148 163 184 / 8%);
      border-radius: 999px;
  }

  .strategy-observation-progress span {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      width: clamp(0%, var(--progress-value), 100%);
      background: linear-gradient(90deg, color-mix(in srgb, var(--temperature-accent) 45%, #1e293b), var(--temperature-accent));
      border-radius: inherit;
      box-shadow: 0 0 10px color-mix(in srgb, var(--temperature-accent) 42%, transparent);
  }

  .strategy-observation-temperature-note {
      display: flex;
      justify-content: center;
      align-items: center;
      overflow: hidden;
      margin: 0.18rem 0 0;
      height: 14px;
      font-size: 0.58rem;
      color: #a8b6c8;
      background: linear-gradient(90deg, rgb(71 85 105 / 14%), rgb(100 116 139 / 24%), rgb(71 85 105 / 14%));
      border: 1px solid rgb(148 163 184 / 12%);
      border-radius: 999px;
      line-height: 1;
      letter-spacing: 0.02em;
  }

  .strategy-observation-error {
      padding: 0.65rem;
      margin: 0;
      font-size: 0.78rem;
      color: #fde68a;
      background: rgb(245 158 11 / 10%);
      border: 1px solid rgb(245 158 11 / 22%);
      border-radius: 8px;
      line-height: 1.4;
  }

  .strategy-observation-disclaimer {
      padding: 0.5rem 0.62rem;
      margin: 0.7rem 0 0;
      font-size: 0.74rem;
      color: #9fb0c5;
      background: rgb(15 23 42 / 42%);
      border: 1px solid rgb(148 163 184 / 10%);
      border-radius: 8px;
      line-height: 1.45;
  }

  .modal-content.market-temp-modal-content {
      max-width: 880px;
  }

  .market-modal-chart-panel {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
  }

  .market-modal-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.65rem;
  }

  .market-range-chips .xk-chip {
      padding: 0.36rem 0.72rem;
      font-size: 0.8rem;
  }

  .market-range-chips .xk-chip:hover {
      color: #e0f2fe;
      border-color: rgb(56 189 248 / 36%);
  }

  .market-range-chips .xk-chip.active {
      color: #e0f2fe;
      background: rgb(56 189 248 / 16%);
      border-color: rgb(56 189 248 / 50%);
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 10%);
  }

  .echart-container {
      width: 100%;
      height: 450px;
  }

  .modal-fade-enter-active,
  .modal-fade-leave-active {
      transition: opacity 0.3s ease;
  }

  .modal-fade-enter-active .modal-content,
  .modal-fade-leave-active .modal-content {
      transition: transform 0.3s ease;
  }

  .modal-fade-enter-from,
  .modal-fade-leave-to {
      opacity: 0;
  }

  .modal-fade-enter-from .modal-content,
  .modal-fade-leave-to .modal-content {
      transform: scale(0.95);
  }

  @media (max-width: 1024px) {
      .main-container {
          padding-right: 1rem;
          padding-left: 1rem;
          width: 95%;
          max-width: none;
      }

      .realtime-nav-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .strategy-observation-modal-list {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .strategy-observation-overview-charts {
          grid-template-columns: 1fr;
      }

      .strategy-observation-core-grid.is-drawdown-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .strategy-status-item {
          padding-right: 0.06rem;
          padding-left: 0.06rem;
      }

      .strategy-status-name {
          gap: 0.16rem;
      }

      .strategy-status-name i {
          width: 4px;
          height: 4px;
      }

      .strategy-status-name em {
          font-size: 0.68rem;
      }

      .strategy-status-item strong {
          font-size: 0.88rem;
      }

      .quick-menu-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .features-grid {
          grid-template-columns: repeat(2, 1fr);
          gap: 1.2rem;
      }

      .main-title {
          font-size: 2rem;
      }
  }

  @media (max-width: 900px) {
      .status-overview-strip {
          grid-template-columns: 1fr;
          gap: 0.75rem;
      }
  }

  @media (max-width: 799px) {
      .quick-menu-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .quick-menu-title-wrap strong {
          display: box;
          overflow: hidden;
          text-overflow: clip;
          white-space: normal;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
      }

      .user-actions-footer {
          flex-direction: column;
          gap: 0.8rem;
          margin-top: 2rem;
      }

      .user-actions-footer .status-separator {
          display: none;
      }

      .actions-wrapper {
          flex-wrap: wrap;
          justify-content: center;
          gap: 0.45rem;
      }
  }

  @media (max-width: 768px) {
      .main-container {
          width: 100%;
      }

      .realtime-nav-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .strategy-observation-modal-list {
          grid-template-columns: 1fr;
      }

      .quick-menu-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .strategy-card {
          padding: 1rem;
          min-height: 140px;
      }

      .modal-content {
          overflow-y: auto;
          padding: 1.5rem 1.2rem;
          width: 80%;
          max-height: 90vh;
      }

      .modal-header h3 {
          font-size: 1.2rem;
      }

      .market-modal-toolbar {
          gap: 0.55rem;
      }

      .market-range-chips {
          width: 100%;
      }

      .echart-container {
          height: 350px;
      }

      .user-profile-bar {
          flex-direction: column;
          gap: 1rem;
          padding: 1rem;
      }

  }

  @media (max-width: 576px) {
      .home-page-wrapper {
          padding: 0.8rem 0.8rem 2rem;
      }

      .main-container {
          padding: 0;
      }

      .main-title {
          font-size: 1.55rem;
      }

      .subtitle {
          margin-bottom: 0.75rem;
          font-size: 0.82rem;
      }

      .status-overview-card {
          padding: 0.65rem 0.78rem;
      }

      .market-overview-body {
          gap: 0.75rem;
          margin-top: 0.8rem;
      }

      .market-temperature-value strong {
          font-size: 1.35rem;
      }

      .strategy-status-list {
          margin-top: 0.68rem;
          min-height: 45px;
      }

      .strategy-status-item {
          padding: 0.08rem 0.1rem;
          gap: 0.3rem;
      }

      .strategy-status-name {
          gap: 0.2rem;
      }

      .strategy-status-name em {
          font-size: 0.64rem;
      }

      .strategy-status-item strong {
          font-size: 0.82rem;
      }

      .status-overview-head {
          gap: 0.45rem;
      }

      .status-overview-heading {
          gap: 0.35rem;
      }

      .status-overview-title {
          font-size: 0.9rem;
      }

      .status-overview-heading > span {
          font-size: 0.6rem;
      }

      .status-update-time {
          font-size: 0.6rem;
      }

      .realtime-nav-panel {
          padding: 0;
      }

      .realtime-nav-grid {
          grid-template-columns: 1fr;
      }

      .realtime-nav-card {
          padding: 1.125rem 0.75rem 0.75rem;
          min-height: 0;
      }

      .realtime-card-top {
          display: flex;
          margin-bottom: 0.5rem;
      }

      .realtime-card-value {
          margin-bottom: 0.45rem;
      }

      .realtime-card-value strong {
          font-size: 1.4rem;
      }

      .realtime-card-chart {
          margin-bottom: 0.4rem;
          height: 44px;
      }

      .realtime-return-grid span {
          padding: 0.35rem 0.45rem;
      }

      .realtime-return-grid em {
          margin-bottom: 0.12rem;
      }

      .quick-menu-grid {
          grid-template-columns: 1fr;
          gap: 0.65rem;
      }

      .quick-menu-card {
          padding: 0.85rem;
          gap: 0.6rem;
      }

      .quick-menu-icon {
          width: 32px;
          height: 32px;
      }

      .quick-menu-icon .strategy-menu-icon {
          width: 32px;
          height: 32px;
      }

      .quick-menu-icon .all-weather-visual-icon {
          --all-weather-icon-size: 30px !important;
      }

      .quick-menu-head {
          gap: 0.5rem;
      }

      .quick-menu-title-wrap {
          gap: 0.2rem;
      }

      .quick-menu-title-wrap strong {
          font-size: 0.88rem;
      }

      .quick-menu-desc {
          font-size: 0.7rem;
          line-height: 1.6;
      }

      .realtime-chart-modal-content {
          padding: 1rem;
      }

      .strategy-observation-modal-content {
          padding: 1rem;
      }

      .strategy-observation-chart {
          height: 196px;
      }

      .strategy-observation-core-grid.is-drawdown-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .strategy-observation-temperature-grid,
      .strategy-observation-temperature-grid.has-three-temps {
          grid-template-columns: 1fr;
      }

      .realtime-chart-metrics {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.45rem;
      }

      .realtime-chart-metrics strong {
          font-size: 0.96rem;
      }

      .realtime-large-chart {
          padding: 0.75rem 0.75rem 0.6rem;
      }

      .realtime-large-chart svg {
          height: 230px;
      }

      .realtime-history-chart {
          height: calc(230px + 1.6rem);
      }

      .features-grid {
          grid-template-columns: 1fr;
      }

      .strategy-card {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 0.2rem 1rem 0.8rem;
          min-height: 140px;
          text-align: center;
          flex-direction: column;
      }

      .strategy-card .card-icon {
          margin: 0 0 0.75rem;
          font-size: 2.2rem;
      }

      .strategy-card .card-title {
          margin: 0 0 0.5rem;
          font-size: 1.15rem;
          line-height: 1.3;
      }

      .strategy-card .card-description {
          margin: 0;
          max-width: 90%;
          font-size: 0.85rem;
          color: #b0c4de;
          line-height: 1.5;
      }

      .membership-footer {
          margin-top: 2.5rem;
          font-size: 0.8rem;
      }

      .echart-container {
          height: 350px;
      }

      .user-actions-footer {
          flex-direction: column; /* 整体依然垂直，让“会员状态”在第一行 */
          gap: 0.8rem; /* 增加一点行间距 */
          margin-top: 2.5rem;
      }

      /* 只隐藏第一行的那个竖线（状态和按钮中间的） */
      .user-actions-footer .status-separator {
          display: none;
      }

      /* 注意：删掉或注释掉原代码中的 .user-actions-footer .separator { display: none; } */

      /* 因为我们需要让按钮中间的竖线显示出来 */

      /* 确保按钮组也是横向排列（虽然默认就是 flex-row，但写上更保险） */
      .actions-wrapper {
          display: flex;
          flex-direction: row;
          flex-wrap: wrap;
          justify-content: center;
          gap: 0.45rem;
      }
  }

  @media (max-width: 500px) {
      .strategy-status-name-suffix {
          display: none;
      }
  }

  @media (max-width: 460px) {
      .strategy-status-list {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          min-height: 0;
      }

      .strategy-status-item,
      .strategy-status-placeholder {
          padding: 0.42rem 0.2rem;
      }

      .strategy-status-item:nth-child(3n + 1)::before,
      .strategy-status-placeholder:nth-child(3n + 1)::before {
          display: none;
      }

      .strategy-status-item:nth-child(n + 4),
      .strategy-status-placeholder:nth-child(n + 4) {
          border-top: 1px solid rgb(148 163 184 / 10%);
      }

      .strategy-observation-backdrop {
          justify-content: center;
          align-items: center;
          padding: 0.75rem;
          width: auto;
          height: auto;
          box-sizing: border-box;
          inset: 0;
      }

      .modal-content.strategy-observation-modal-content {
          margin: auto;
          width: 100%;
          max-width: 1120px;
          max-height: calc(100dvh - 1.5rem);
          background-clip: padding-box;
          border-radius: 10px;
          box-sizing: border-box;
      }
  }

  @media (min-width: 360px) and (max-width: 576px) {
      .quick-menu-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }
  }

  /* 2. PRO 标签基础样式 */
  .pro-tag {
      position: absolute;
      top: 0;
      right: 0;
      z-index: 10; /* 确保层级高于禁用的蒙版 */
      overflow: hidden;
      padding: 4px 12px;
      font-size: 0.75rem;
      color: #121212;
      background: linear-gradient(135deg, #ffd700 0%, #ffa500 100%);
      box-shadow: -2px 2px 8px rgb(255 215 0 / 30%);
      font-weight: 900;
      border-bottom-left-radius: 12px;
      letter-spacing: 1px;
  }

  /* 3. 为 PRO 标签添加高级感的“扫光”动画 */
  .pro-tag::after {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 50%;
      height: 100%;
      background: linear-gradient(
          to right,
          rgb(255 255 255 / 0%) 0%,
          rgb(255 255 255 / 80%) 50%,
          rgb(255 255 255 / 0%) 100%
      );
      transform: skewX(-20deg);
      animation: proShine 3s infinite ease-in-out;
  }

  @keyframes proShine {
      0% {
          left: -100%;
      }

      20%,
      100% {
          left: 200%;
      } /* 留白时间让动画不会太晃眼 */
  }

  /* 5. 为卡片内的图标添加悬浮互动小动画 (Q弹效果) */
  .strategy-card:not(.disabled-card):hover .card-icon {
      animation: iconPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }

  @keyframes iconPop {
      0% {
          transform: scale(1);
      }

      50% {
          transform: scale(1.2) translateY(-4px);
      }

      100% {
          transform: scale(1.1) translateY(-2px);
      }
  }

  .realtime-six-grid {
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 0.6rem;
  }

  .realtime-six-card {
      padding: 1.125rem 0.85rem 0.95rem;
      min-height: 176px;
      background: linear-gradient(180deg, rgb(151 184 211 / 4%), transparent), #101822;
      border: 1px solid rgb(148 180 210 / 15%);
      border-radius: 14px;
      font-variant-numeric: tabular-nums;
  }

  .realtime-six-card.is-interactive:hover {
      background: linear-gradient(180deg, color-mix(in srgb, var(--accent-color) 6%, transparent), transparent), #14202c;
      border-color: color-mix(in srgb, var(--accent-color) 55%, transparent);
      box-shadow: 0 8px 24px rgb(0 0 0 / 20%);
  }

  .realtime-six-card .realtime-card-top {
      margin-bottom: 0.55rem;
  }

  .realtime-six-card .strategy-name {
      font-size: 0.88rem;
  }

  .realtime-six-card .realtime-card-time {
      font-size: 0.65rem;
  }

  .realtime-six-card .realtime-card-value {
      margin-bottom: 0.5rem;
  }

  .realtime-six-card .realtime-card-value span {
      height: 0.94rem;
      line-height: 0.94rem;
  }

  .realtime-six-card .realtime-card-value strong {
      overflow: hidden;
      margin-top: 0.4rem;
      height: 1.65rem;
      font-size: 1.65rem;
      white-space: nowrap;
      line-height: 1.65rem;
      font-weight: 650;
      letter-spacing: -0.035em;
  }

  .realtime-six-card .realtime-card-chart {
      margin-bottom: 0.42rem;
      height: 46px;
      flex-shrink: 0;
  }

  .realtime-six-card .realtime-return-grid {
      gap: 0.35rem;
  }

  .realtime-six-card .realtime-return-grid span {
      padding: 0.55rem 0 0;
      background: none;
      border: 0;
      border-top: 1px solid rgb(148 180 210 / 12%);
      border-radius: 0;
  }

  .realtime-six-card .realtime-return-grid em {
      height: 0.85rem;
      font-size: 0.68rem;
      line-height: 0.85rem;
  }

  .realtime-six-card .realtime-return-grid strong {
      height: 0.9rem;
      font-size: 0.78rem;
      line-height: 0.9rem;
  }

  @media (max-width: 1200px) {
      .realtime-six-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
      }
  }

  @media (max-width: 768px) {
      .realtime-six-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }
  }

  @media (max-width: 359px) {
      .realtime-six-grid {
          grid-template-columns: 1fr;
      }
  }



  .quick-menu-card:focus-visible {
      outline: 2px solid #8bd5f5;
      outline-offset: 3px;
  }

  .quick-menu-card:active {
      transform: translateY(0);
  }

  .realtime-six-card .realtime-chart-line-glow {
      opacity: 0.2;
  }

  .realtime-six-card .realtime-chart-area {
      opacity: 0.1;
  }

  .user-actions-footer {
      padding-top: 1.2rem;
      padding-bottom: 0.5rem;
  }

  @media (max-width: 768px) {
      .home-masthead {
          align-items: center;
          flex-direction: column;
          gap: 0.75rem;
          padding: 0 0 1.2rem;
          margin-bottom: 1.1rem;
      }

      .home-masthead .subtitle {
          font-size: 0.75rem;
      }

      .home-section-title {
          margin-top: 1.25rem;
      }

      .quick-menu-card {
          padding: 0.65rem 0.8rem;
      }

      .quick-menu-head {
          gap: 0.45rem;
      }

      .quick-menu-icon {
          width: 34px;
          height: 34px;
      }

      .realtime-six-card .realtime-card-top {
          flex-wrap: wrap;
          gap: 0.35rem;
      }

      .realtime-six-card .realtime-card-value strong {
          height: 1.4rem;
          font-size: 1.4rem;
          line-height: 1.4rem;
      }
  }

  /* 桌面字号与间距固定，卡片在 930–1271px 高度内伸缩，超出后保持上限。 */
  @media (min-width: 1258px) {
      .home-page-wrapper {
          align-items: flex-start;
          padding: 0 2rem;
      }

      .home-page-wrapper .main-container {
          --home-card-padding-y: 11.808px;
          --home-card-height-growth: clamp(0px, calc(100dvh - 930px), 341px);
          --home-tool-padding-y: calc(11.808px + var(--home-card-height-growth) * 12 / 341);

          display: flex;
          justify-content: center;
          padding: 12px 0;
          width: 1194px;
          max-width: 100%;
          min-height: clamp(937px, 100dvh, 1271px);
          flex-direction: column;
          gap: 20px;
          box-sizing: border-box;
          flex-shrink: 0;
      }

      .home-page-wrapper .home-masthead,
      .home-page-wrapper .status-overview-strip,
      .home-page-wrapper .realtime-nav-panel,
      .home-page-wrapper .home-tools-section,
      .home-page-wrapper .user-actions-footer {
          margin: 0;
          width: 100%;
          flex-shrink: 0;
      }

      .home-page-wrapper .home-masthead,
      .home-page-wrapper .user-actions-footer {
          padding: 0;
      }

      .home-page-wrapper .home-masthead {
          transform: translateY(-12px);
      }

      .home-page-wrapper .user-actions-footer {
          transform: translateY(12px);
      }

      .home-page-wrapper .home-section-title {
          margin: 0 0 0.65rem;
      }

      .home-page-wrapper .status-overview-card {
          padding: var(--home-card-padding-y) 1rem;
      }

      .home-page-wrapper .market-overview-body {
          margin-top: 0.75rem;
          transform: translateY(6px);
      }

      .home-page-wrapper .realtime-six-grid {
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 0.75rem;
      }

      .home-page-wrapper .quick-menu-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 0.75rem;
      }

      .home-page-wrapper .realtime-six-card {
          padding: 18px 0.75rem var(--home-card-padding-y);
          min-height: 0;
      }

      .home-page-wrapper .realtime-six-card .realtime-card-chart {
          height: calc(50.72px + var(--home-card-height-growth) * 10 / 341);
      }

      .home-page-wrapper .quick-menu-card {
          padding: var(--home-tool-padding-y) 1rem;
          gap: 0.5rem;
      }

      .home-page-wrapper .quick-menu-head {
          gap: 0.7rem;
      }

      .home-page-wrapper .quick-menu-icon {
          width: 42px;
          height: 42px;
      }

      .home-page-wrapper .quick-menu-title-wrap strong {
          font-size: 0.95rem;
      }

      .home-page-wrapper .quick-menu-desc {
          font-size: 0.78rem;
          line-height: 1.55;
      }
  }

  .quick-menu-icon > .strategy-menu-icon,
  .quick-menu-icon > .all-weather-visual-icon {
      width: 100%;
      height: 100%;
  }

  .quick-menu-card.all-weather .quick-menu-icon > .all-weather-visual-icon {
      width: 85%;
      height: 85%;
  }

  @media (prefers-reduced-motion: reduce) {
      .quick-menu-card,
      .realtime-six-card,
      .status-overview-card {
          transition: none;
      }
  }

  /* =========================================================================
     方案 C：量化终端 × Linear 暗黑玻璃光影（含移动端自适应与静谧模式降级）
     ========================================================================= */

  .home-page-wrapper {
      position: relative;
      isolation: isolate;
      background: #060a10;
      background-color: #060a10;
  }

  .home-tech-backdrop {
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
  }

  .home-tech-grid {
      position: absolute;
      background-size: 36px 36px, 36px 36px, 36px 36px;
      opacity: 0.9;
      transition: opacity 0.35s ease;
      inset: 0;
      background-image:
          linear-gradient(to right, rgb(125 211 252 / 5.5%) 1px, transparent 1px),
          linear-gradient(to bottom, rgb(125 211 252 / 5.5%) 1px, transparent 1px),
          radial-gradient(circle at 1px 1px, rgb(125 211 252 / 14%) 1px, transparent 0);
      -webkit-mask-image: radial-gradient(ellipse 84% 70% at 50% 18%, #000 18%, rgb(0 0 0 / 55%) 56%, transparent 92%);
      mask-image: radial-gradient(ellipse 84% 70% at 50% 18%, #000 18%, rgb(0 0 0 / 55%) 56%, transparent 92%);
  }

  .home-tech-aurora {
      position: absolute;
      border-radius: 999px;
      filter: blur(78px);
      will-change: transform, opacity;
      transition: opacity 0.35s ease;
  }

  .home-tech-aurora-primary {
      top: -18vh;
      left: 16%;
      width: min(68vw, 760px);
      height: min(42vh, 380px);
      background: radial-gradient(circle, rgb(14 165 233 / 22%) 0%, rgb(45 212 191 / 10%) 45%, transparent 74%);
      animation: home-aurora-drift 14s ease-in-out infinite alternate;
  }

  .home-tech-aurora-secondary {
      top: 10vh;
      right: 8%;
      width: min(52vw, 560px);
      height: min(38vh, 340px);
      background: radial-gradient(circle, rgb(99 102 241 / 16%) 0%, rgb(56 189 248 / 8%) 48%, transparent 74%);
      animation: home-aurora-drift 18s ease-in-out infinite alternate-reverse;
  }

  .home-tech-vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse 92% 84% at 50% 42%, transparent 52%, rgb(2 6 12 / 72%) 100%);
  }

  @keyframes home-aurora-drift {
      0% {
          opacity: 0.78;
          transform: translate3d(-16px, 0, 0) scale(1);
      }

      100% {
          opacity: 1;
          transform: translate3d(20px, 14px, 0) scale(1.06);
      }
  }

  .main-container {
      position: relative;
      z-index: 1;
      box-sizing: border-box;
  }

  /* 顶部 Masthead：极简金属质感品牌 */
  .home-brand .main-title {
      letter-spacing: 0.08em;
      text-shadow: 0 0 22px rgb(56 189 248 / 12%);
  }

  .brand-signature {
      color: #38bdf8;
      font-weight: inherit;
      line-height: inherit;
      text-shadow: 0 0 14px rgb(56 189 248 / 36%);
  }

  /* 区块标题：光柱 + 英文等宽编号 + 渐隐激光分隔线 */
  .home-section-head {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      margin: 1.25rem 0 0.78rem;
  }

  .home-section-head .home-section-title {
      margin: 0;
      gap: 0.55rem;
      flex: 0 0 auto;
  }

  .section-accent-bar {
      width: 3px;
      height: 14px;
      background: linear-gradient(180deg, #67e8f9 0%, #38bdf8 55%, rgb(56 189 248 / 20%) 100%);
      border-radius: 999px;
      box-shadow: 0 0 10px rgb(56 189 248 / 65%);
      flex: 0 0 auto;
  }

  .section-en-tag {
      font-size: 0.62rem;
      font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace;
      color: rgb(148 180 210 / 52%);
      font-weight: 600;
      letter-spacing: 0.14em;
      line-height: 1;
      transform: translateY(0.5px);
  }

  .section-divider-line {
      height: 1px;
      flex: 1 1 auto;
      background: linear-gradient(90deg, rgb(56 189 248 / 32%) 0%, rgb(148 180 210 / 12%) 35%, transparent 100%);
  }

  .section-entry-link {
      display: inline-flex;
      align-items: center;
      padding: 0.24rem 0.72rem;
      font-size: 0.78rem;
      font-weight: 600;
      text-decoration: none;
      white-space: nowrap;
      color: #f6d586;
      background: rgb(229 190 115 / 10%);
      border: 1px solid rgb(229 190 115 / 32%);
      border-radius: 999px;
      flex: 0 0 auto;
      transition: color 0.18s ease, background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, transform 0.16s ease;
  }

  .section-entry-link:hover {
      color: #fef3c7;
      background: rgb(229 190 115 / 18%);
      border-color: rgb(229 190 115 / 60%);
      box-shadow: 0 0 14px rgb(229 190 115 / 18%);
      transform: translateY(-1px);
  }

  /* 核心交互特效：探照光玻璃边框 + 3D 微倾视差 */
  .tech-interactive-card {
      --mx: 50%;
      --my: 50%;
      --tilt-x: 0deg;
      --tilt-y: 0deg;
      --spot-opacity: 0;

      position: relative;
      transform: perspective(920px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y)) translate3d(0, 0, 0);
      transition:
          transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
          border-color 0.22s ease,
          background 0.22s ease,
          box-shadow 0.25s ease;
      will-change: transform;
  }

  .tech-interactive-card:hover {
      transition:
          transform 0.09s linear,
          border-color 0.22s ease,
          background 0.22s ease,
          box-shadow 0.25s ease;
  }

  .tech-card-spotlight,
  .tech-card-border-beam {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      opacity: var(--spot-opacity);
      transition: opacity 0.28s ease;
  }

  .tech-card-spotlight {
      z-index: 1;
      background: radial-gradient(
          260px circle at var(--mx) var(--my),
          color-mix(in srgb, var(--card-beam-color, var(--overview-accent, var(--menu-accent, #38bdf8))) 14%, transparent),
          transparent 68%
      );
  }

  .tech-card-border-beam {
      z-index: 4;
      padding: 1px;
      background: radial-gradient(
          220px circle at var(--mx) var(--my),
          color-mix(in srgb, var(--card-beam-color, var(--overview-accent, var(--menu-accent, #38bdf8))) 88%, #fff 12%),
          transparent 68%
      );
      -webkit-mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
      mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
  }

  .tech-interactive-card > :not(.tech-card-spotlight, .tech-card-border-beam, .quick-menu-lock-overlay, .quick-menu-arrow) {
      position: relative;
      z-index: 2;
  }

  /* 顶部双状态卡玻璃质感与精密温度计重构 */
  .status-overview-card {
      background:
          linear-gradient(135deg, rgb(126 195 231 / 7%), transparent 56%),
          linear-gradient(180deg, rgb(17 27 40 / 88%), rgb(11 18 28 / 92%));
      border-color: rgb(148 180 210 / 16%);
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 8%),
          0 10px 28px rgb(0 0 0 / 28%);
      backdrop-filter: blur(12px);
  }

  .status-overview-card.is-interactive:hover {
      transform: perspective(920px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y)) translate3d(0, -2px, 0);
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 12%),
          0 14px 34px rgb(0 0 0 / 36%),
          0 0 24px color-mix(in srgb, var(--overview-accent) 14%, transparent);
  }

  .market-temperature-value strong {
      font-family: ui-monospace, 'DIN Alternate', 'Cascadia Code', 'Segoe UI', sans-serif;
      color: #f8fafc;
      text-shadow: 0 0 18px color-mix(in srgb, var(--temp-glow, #38bdf8) 42%, transparent);
  }

  .thermometer-gauge .label.cheap {
      color: #2dd4bf;
  }

  .thermometer-gauge .label.expensive {
      color: #fb7185;
  }

  .gauge-bar {
      height: 10px;
      background: linear-gradient(90deg, #0ea5e9 0%, #2dd4bf 26%, #fbbf24 58%, #f97316 80%, #fb7185 100%);
      border-radius: 999px;
      box-shadow:
          inset 0 1px 2px rgb(0 0 0 / 45%),
          0 0 14px color-mix(in srgb, var(--temp-glow, #38bdf8) 28%, transparent);
  }

  .gauge-ticks {
      position: absolute;
      background: repeating-linear-gradient(
          90deg,
          transparent 0,
          transparent calc(5% - 1px),
          rgb(6 10 16 / 46%) calc(5% - 1px),
          rgb(6 10 16 / 46%) 5%
      );
      border-radius: inherit;
      inset: 0;
      pointer-events: none;
  }

  .indicator-head {
      top: -17px;
      width: 11px;
      height: 11px;
      background-color: #f8fafc;
      border: 2px solid #09111a;
      box-shadow:
          0 0 0 2px color-mix(in srgb, var(--temp-glow, #38bdf8) 45%, transparent),
          0 0 12px var(--temp-glow, #38bdf8);
  }

  .indicator-line {
      top: -9px;
      width: 2px;
      height: 20px;
      background: linear-gradient(180deg, #fff 0%, var(--temp-glow, #38bdf8) 100%);
      box-shadow: 0 0 8px var(--temp-glow, #38bdf8);
  }

  /* 策略状态六通道底部发光状态轨 */
  .strategy-status-item {
      padding-bottom: 0.24rem;
  }

  .strategy-status-rail {
      display: block;
      margin-top: 0.08rem;
      width: 68%;
      height: 2px;
      background: rgb(148 163 184 / 24%);
      border-radius: 999px;
      box-shadow: 0 0 8px transparent;
      transition: width 0.25s ease, opacity 0.25s ease;
  }

  .strategy-status-item.new-high .strategy-status-rail {
      background: linear-gradient(90deg, transparent, #5eead4, transparent);
      box-shadow: 0 0 8px rgb(94 234 212 / 55%);
  }

  .strategy-status-item.repairing .strategy-status-rail {
      background: linear-gradient(90deg, transparent, #93c5fd, transparent);
      box-shadow: 0 0 8px rgb(147 197 253 / 45%);
  }

  .strategy-status-item.drawdown .strategy-status-rail {
      background: linear-gradient(90deg, transparent, #fda4af, transparent);
      box-shadow: 0 0 8px rgb(253 164 175 / 45%);
  }

  .strategy-status-item.invalid .strategy-status-rail {
      background: linear-gradient(90deg, transparent, #fbbf24, transparent);
      box-shadow: 0 0 8px rgb(251 191 36 / 45%);
  }

  .strategy-observation-card:hover .strategy-status-rail {
      width: 82%;
  }

  /* 中间 6 张策略表现卡：贴合圆角弧度的 HUD 角弧 + 不抬高卡片 + 折线渐变 & 脉动端点 */
  .realtime-six-card {
      background:
          linear-gradient(165deg, color-mix(in srgb, var(--accent-color) 11%, transparent) 0%, transparent 46%),
          linear-gradient(180deg, rgb(17 27 40 / 88%), rgb(10 17 27 / 94%));
      border: 1px solid color-mix(in srgb, var(--accent-color) 20%, rgb(148 180 210 / 15%));
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 8%),
          0 10px 26px rgb(0 0 0 / 28%);
      backdrop-filter: blur(12px);
  }

  .realtime-six-card::before {
      opacity: 0.36;
      transform: scaleX(0.42);
      transition: opacity 0.25s ease, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* 沿卡片圆角弧线精准贴合的四段发光角弧，绝不凸出圆角边框 */
  .realtime-six-card::after {
      background: none;
      border: 1.5px solid var(--accent-color);
      border-radius: inherit;
      opacity: 0.24;
      transition: opacity 0.24s ease, mask-size 0.26s cubic-bezier(0.22, 1, 0.36, 1), -webkit-mask-size 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      inset: 0;
      box-sizing: border-box;
      -webkit-mask-image:
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000);
      mask-image:
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000);
      -webkit-mask-position: top left, top right, bottom left, bottom right;
      mask-position: top left, top right, bottom left, bottom right;
      -webkit-mask-size: 16px 16px;
      mask-size: 16px 16px;
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
  }

  .realtime-six-card.is-refreshing {
      transform: none;
  }

  .realtime-six-card .realtime-card-top {
      flex-wrap: nowrap;
      gap: 0.3rem;
      height: 1.25rem;
      min-height: 1.25rem;
  }

  .realtime-six-card .strategy-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .realtime-six-card .realtime-card-time {
      white-space: nowrap;
  }

  .realtime-six-card.is-refreshing > .tech-card-spotlight,
  .realtime-six-card.is-refreshing > .tech-card-border-beam {
      position: absolute;
      inset: 0;
  }

  .realtime-six-card.is-refreshing::after {
      background: linear-gradient(
          105deg,
          transparent 28%,
          color-mix(in srgb, var(--accent-color) 18%, transparent) 48%,
          transparent 68%
      );
      border: 0;
      opacity: 1;
      -webkit-mask-image: none;
      mask-image: none;
  }

  .realtime-six-card.is-interactive:hover {
      transform: perspective(920px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y)) translate3d(0, 0, 0);
      background:
          linear-gradient(165deg, color-mix(in srgb, var(--accent-color) 16%, transparent) 0%, transparent 52%),
          linear-gradient(180deg, rgb(20 33 48 / 92%), rgb(12 20 32 / 96%));
      border-color: color-mix(in srgb, var(--accent-color) 62%, transparent);
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 14%),
          0 12px 28px rgb(0 0 0 / 34%),
          0 0 22px color-mix(in srgb, var(--accent-color) 16%, transparent);
  }

  .realtime-six-card.is-interactive.is-refreshing:hover {
      transform: none;
  }

  .realtime-six-card.is-interactive:hover::before {
      opacity: 0.95;
      transform: scaleX(1);
  }

  .realtime-six-card.is-interactive:hover:not(.is-refreshing)::after {
      opacity: 0.92;
      -webkit-mask-size: 22px 22px;
      mask-size: 22px 22px;
  }

  .realtime-six-card .realtime-card-value strong {
      font-family: ui-monospace, 'DIN Alternate', 'Cascadia Code', 'Segoe UI', sans-serif;
  }

  .realtime-six-card .realtime-card-value strong.positive {
      text-shadow: 0 0 16px rgb(248 113 113 / 34%);
  }

  .realtime-six-card .realtime-card-value strong.negative {
      text-shadow: 0 0 16px rgb(34 197 94 / 32%);
  }

  .realtime-card-chart {
      position: relative;
  }

  .realtime-chart-zero-line {
      stroke: rgb(148 163 184 / 24%);
      stroke-width: 0.8;
      stroke-dasharray: 2.5 2.5;
  }

  .realtime-six-card .realtime-chart-area {
      opacity: 0.95;
  }

  .realtime-six-card .realtime-chart-line-glow {
      opacity: 0.28;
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
      inset: -4px;
      content: '';
      animation: sparkline-beacon-ring 2.2s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
  }

  @keyframes sparkline-beacon-ring {
      0% {
          opacity: 0.85;
          transform: scale(0.6);
      }

      100% {
          opacity: 0;
          transform: scale(2.2);
      }
  }

  /* 下方策略与工具卡片：玻璃折射顶边 + 入口微箭标 + 科技锁态（替换原生 emoji） */
  .quick-menu-card {
      background:
          linear-gradient(145deg, color-mix(in srgb, var(--menu-accent, #60a5fa) 6%, transparent), transparent 52%),
          linear-gradient(180deg, rgb(16 25 37 / 86%), rgb(10 16 25 / 92%));
      border-color: rgb(148 180 210 / 14%);
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 7%),
          0 8px 22px rgb(0 0 0 / 24%);
      backdrop-filter: blur(10px);
  }

  .quick-menu-card:hover {
      transform: perspective(920px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y)) translate3d(0, -2.5px, 0);
      background:
          linear-gradient(145deg, color-mix(in srgb, var(--menu-accent, #60a5fa) 14%, transparent), color-mix(in srgb, var(--menu-accent, #60a5fa) 4%, transparent)),
          rgb(14 22 34 / 94%);
      border-color: color-mix(in srgb, var(--menu-accent, #60a5fa) 48%, transparent);
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 13%),
          0 0 16px color-mix(in srgb, var(--menu-accent, #60a5fa) 22%, transparent),
          0 12px 28px rgb(0 0 0 / 32%);
  }

  .quick-menu-card:active {
      transform: perspective(920px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0);
  }

  /* 方案 C + 做法 1：静止统一黑曜石 + 冰银暗金图标，悬浮点亮每张卡专属主题色 */
  .home-page-wrapper .quick-menu-card {
      background: linear-gradient(165deg, rgb(248 250 252 / 3.5%), transparent 46%), linear-gradient(180deg, rgb(15 23 35 / 90%), rgb(10 16 25 / 95%));
      border-color: rgb(203 213 225 / 13%);
  }

  .home-page-wrapper .quick-menu-card:hover {
      background:
          radial-gradient(circle at 18% 18%, color-mix(in srgb, var(--menu-accent, #e5be73) 14%, transparent), transparent 56%),
          linear-gradient(155deg, color-mix(in srgb, var(--menu-accent, #e5be73) 10%, transparent), color-mix(in srgb, var(--menu-accent, #e5be73) 2%, transparent) 52%, transparent),
          rgb(14 22 34 / 95%);
      border-color: color-mix(in srgb, var(--menu-accent, #e5be73) 44%, transparent);
      box-shadow:
          inset 0 1px 0 color-mix(in srgb, var(--menu-accent, #e5be73) 22%, rgb(255 255 255 / 10%)),
          0 0 18px color-mix(in srgb, var(--menu-accent, #e5be73) 18%, transparent),
          0 12px 28px rgb(0 0 0 / 34%);
  }

  .home-page-wrapper .quick-menu-card .quick-menu-head {
      gap: 0.82rem;
  }

  .home-page-wrapper .quick-menu-card .quick-menu-icon {
      display: grid;
      width: 34px;
      height: 34px;
      background: none;
      border: none;
      border-radius: 0;
      opacity: 0.94;
      filter: drop-shadow(0 1px 2px rgb(0 0 0 / 45%));
      box-shadow: none;
      transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), filter 0.24s ease;
      place-items: center;
  }

  .home-page-wrapper .quick-menu-icon > .home-terminal-icon {
      width: 30px;
      height: 30px;
  }

  .home-page-wrapper .quick-menu-card:hover .quick-menu-icon {
      opacity: 1;
      transform: translateY(-1px) scale(1.05);
      filter: brightness(1.12) drop-shadow(0 0 9px color-mix(in srgb, var(--menu-accent, #e5be73) 40%, transparent));
  }

  @media (max-width: 768px) {
      .home-page-wrapper .quick-menu-card .quick-menu-head {
          gap: 0.62rem;
      }

      .home-page-wrapper .quick-menu-card .quick-menu-icon {
          width: 28px;
          height: 28px;
      }

      .home-page-wrapper .quick-menu-icon > .home-terminal-icon {
          width: 25px;
          height: 25px;
      }
  }

  .quick-menu-arrow {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 3;
      display: grid;
      width: 20px;
      height: 20px;
      color: color-mix(in srgb, var(--menu-accent, #38bdf8) 78%, #e2e8f0);
      background: color-mix(in srgb, var(--menu-accent, #38bdf8) 10%, rgb(15 23 42 / 55%));
      border: 1px solid color-mix(in srgb, var(--menu-accent, #38bdf8) 26%, transparent);
      border-radius: 6px;
      opacity: 0;
      transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      place-items: center;
      transform: translate(-3px, 3px);
      pointer-events: none;
  }

  .quick-menu-arrow svg {
      width: 12px;
      height: 12px;
  }

  .quick-menu-card:hover .quick-menu-arrow {
      opacity: 1;
      transform: translate(0, 0);
  }

  .quick-menu-title-wrap small {
      color: #fde68a;
      background: linear-gradient(135deg, rgb(251 191 36 / 18%), rgb(245 158 11 / 8%));
      border-color: rgb(251 191 36 / 45%);
      box-shadow: 0 0 10px rgb(251 191 36 / 14%);
      letter-spacing: 0.06em;
  }

  /* 彻底覆盖旧的原生 🔒 emoji 锁遮罩，改用精致 SVG 科技锁 */
  .quick-menu-card.disabled-card::after {
      background: transparent;
      content: '';
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
  }

  .quick-menu-lock-overlay {
      position: absolute;
      z-index: 5;
      display: flex;
      justify-content: center;
      align-items: center;
      background:
          repeating-linear-gradient(
              -45deg,
              rgb(148 163 184 / 4%) 0,
              rgb(148 163 184 / 4%) 6px,
              transparent 6px,
              transparent 12px
          ),
          rgb(6 10 18 / 64%);
      border-radius: inherit;
      opacity: 0;
      transition: opacity 0.24s ease;
      inset: 0;
      -webkit-backdrop-filter: blur(4px);
      backdrop-filter: blur(4px);
      pointer-events: none;
  }

  .quick-menu-card.disabled-card:hover .quick-menu-lock-overlay,
  .quick-menu-card.disabled-card:focus-visible .quick-menu-lock-overlay {
      opacity: 1;
  }

  .quick-menu-lock-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.4rem 0.78rem;
      font-size: 0.76rem;
      color: #fde68a;
      background: linear-gradient(135deg, rgb(24 32 46 / 92%), rgb(12 18 28 / 96%));
      border: 1px solid rgb(251 191 36 / 42%);
      border-radius: 999px;
      box-shadow: 0 6px 20px rgb(0 0 0 / 42%), 0 0 16px rgb(251 191 36 / 18%);
      gap: 0.42rem;
      font-weight: 700;
      letter-spacing: 0.04em;
  }

  .quick-menu-lock-badge svg {
      width: 15px;
      height: 15px;
      color: #fbbf24;
      flex: 0 0 auto;
  }

  /* 底部悬浮玻璃 Dock 栏（Command Bar） */
  .user-actions-footer {
      padding: 0.25rem 0 0.5rem;
      margin-top: 1.5rem;
  }

  .command-dock {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0.48rem 0.78rem 0.48rem 0.95rem;
      max-width: 100%;
      background: linear-gradient(180deg, rgb(17 27 40 / 82%), rgb(10 17 26 / 88%));
      border: 1px solid rgb(148 180 210 / 18%);
      border-radius: 999px;
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 9%),
          0 12px 30px rgb(0 0 0 / 34%);
      gap: 0.85rem;
      -webkit-backdrop-filter: blur(16px);
      backdrop-filter: blur(16px);
  }

  .command-dock .membership-status {
      font-size: 0.8rem;
      white-space: nowrap;
      color: #cbd5e1;
      gap: 0.42rem;
      font-weight: 600;
  }

  .command-dock .membership-icon {
      display: inline-grid;
      place-items: center;
      width: 18px;
      height: 18px;
      color: #fbbf24;
      filter: drop-shadow(0 0 6px rgb(251 191 36 / 45%));
      transform: none;
  }

  .command-dock .membership-icon svg {
      width: 15px;
      height: 15px;
  }

  .dock-divider {
      width: 1px;
      height: 16px;
      background: linear-gradient(180deg, transparent, rgb(148 180 210 / 36%), transparent);
      flex: 0 0 auto;
  }

  .command-dock .actions-wrapper {
      display: flex;
      align-items: center;
      gap: 0.24rem;
  }

  .command-dock .action-link.action-button {
      padding: 0.34rem 0.68rem;
      font-size: 0.8rem;
      color: #9cb0c6;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 999px;
      transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      font-weight: 500;
      line-height: 1.2;
  }

  .command-dock .action-link.action-button:hover:not(:disabled) {
      color: #e0f2fe;
      background: rgb(56 189 248 / 12%);
      border-color: rgb(56 189 248 / 32%);
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 10%);
      text-shadow: 0 0 10px rgb(56 189 248 / 45%);
  }

  .command-dock .action-link.action-button-danger:hover:not(:disabled) {
      color: #fecdd3;
      background: rgb(244 63 94 / 12%);
      border-color: rgb(244 63 94 / 32%);
      text-shadow: 0 0 10px rgb(244 63 94 / 40%);
  }

  .command-dock .action-link.action-button:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: 2px;
  }

  /* 桌面单屏模式（>= 1258px）高度精密对齐 */
  @media (min-width: 1258px) {
      .home-page-wrapper .home-section-head {
          margin: 0 0 0.62rem;
      }

      .home-page-wrapper .user-actions-footer {
          padding: 0;
          margin: 0;
      }
  }

  /* 触控设备与移动端全面降级 & 专属布局适配 */
  @media (hover: none), (pointer: coarse) {
      .tech-card-spotlight,
      .tech-card-border-beam {
          display: none;
      }

      .tech-interactive-card,
      .status-overview-card.is-interactive:hover,
      .realtime-six-card.is-interactive:hover,
      .quick-menu-card:hover {
          transform: none;
      }

      .quick-menu-arrow {
          opacity: 0.55;
          transform: none;
      }
  }

  @media (max-width: 1024px) {
      .home-page-wrapper .main-container {
          padding-right: 0.25rem;
          padding-left: 0.25rem;
          width: 100%;
      }
  }

  @media (max-width: 768px) {
      .home-page-wrapper {
          padding: 0.85rem 0.85rem 1.25rem;
      }

      .home-page-wrapper .main-container {
          padding-right: 0;
          padding-left: 0;
      }

      .home-tech-grid {
          background-size: 28px 28px, 28px 28px, 28px 28px;
          opacity: 0.55;
      }

      .home-tech-aurora {
          filter: blur(56px);
          animation: none;
      }

      .home-masthead {
          gap: 0.45rem;
          padding: 0.1rem 0 0.8rem;
          margin-bottom: 0.7rem;
      }

      .home-brand .main-title {
          font-size: 1.55rem;
      }

      .home-section-head {
          margin: 1rem 0 0.6rem;
          gap: 0.6rem;
      }

      .market-overview-body {
          gap: 0.85rem;
          margin-top: 0.78rem;
      }

      .market-temperature-value strong {
          font-size: 1.38rem;
      }

      .realtime-six-card {
          padding: 0.85rem 0.72rem 0.78rem;
          min-height: 158px;
          border-radius: 12px;
      }

      .realtime-six-card::after {
          opacity: 0.18;
          -webkit-mask-size: 14px 14px;
          mask-size: 14px 14px;
      }

      .sparkline-live-beacon {
          width: 5px;
          height: 5px;
      }

      .quick-menu-arrow {
          top: 7px;
          right: 7px;
          width: 17px;
          height: 17px;
      }

      .quick-menu-arrow svg {
          width: 10px;
          height: 10px;
      }

      .quick-menu-lock-badge {
          padding: 0.3rem 0.58rem;
          font-size: 0.7rem;
      }

      /* 移动端 Dock 切换为全宽圆角磨砂控制台面板 */
      .user-actions-footer {
          padding: 0;
          margin-top: 1.45rem;
          width: 100%;
      }

      .command-dock {
          display: flex;
          padding: 0.8rem 0.75rem;
          width: 100%;
          border-radius: 16px;
          flex-direction: column;
          gap: 0.65rem;
          box-sizing: border-box;
      }

      .dock-divider {
          width: 100%;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgb(148 180 210 / 22%), transparent);
      }

      .command-dock .actions-wrapper {
          justify-content: center;
          width: 100%;
          flex-wrap: wrap;
          gap: 0.38rem;
      }

      .command-dock .action-link.action-button {
          padding: 0.42rem 0.74rem;
          min-height: 34px;
          font-size: 0.78rem;
          background: rgb(255 255 255 / 3.5%);
          border-color: rgb(148 180 210 / 12%);
      }
  }

  @media (max-width: 460px) {
      .home-page-wrapper {
          padding: 0.7rem 0.65rem 1.1rem;
      }

      .section-en-tag {
          display: none;
      }

      .market-overview-body {
          grid-template-columns: 1fr;
          gap: 0.62rem;
      }

      .market-temperature-scale {
          margin-top: 0.15rem;
      }

      .quick-menu-desc {
          font-size: 0.74rem;
          line-height: 1.5;
      }
  }

  .realtime-rebalance-banner {
      padding: 0.72rem 0.88rem;
      margin: 0;
      min-height: 76px;
      text-align: left;
      background: rgb(15 23 42 / 72%);
      border: 1px solid rgb(148 180 210 / 20%);
      border-radius: 10px;
      box-sizing: border-box;
  }

  .realtime-rebalance-banner.is-action {
      background: linear-gradient(135deg, rgb(245 158 11 / 12%), rgb(15 23 42 / 78%));
      border-color: rgb(245 158 11 / 36%);
  }

  .realtime-rebalance-banner.is-loading {
      padding: 0.55rem 0.9rem;
  }

  .realtime-rebalance-banner-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.35rem;
      flex-wrap: wrap;
      gap: 0.5rem;
  }

  .realtime-rebalance-banner-title {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.85rem;
      color: #f8fafc;
  }

  .realtime-rebalance-pill {
      padding: 0.14rem 0.5rem;
      font-size: 0.72rem;
      font-weight: 700;
      color: #cbd5e1;
      background: rgb(148 163 184 / 20%);
      border-radius: 999px;
  }

  .realtime-rebalance-banner.is-action .realtime-rebalance-pill {
      color: #0f172a;
      background: #fbbf24;
  }

  .realtime-rebalance-schedule {
      font-size: 0.75rem;
      color: #8fa3bb;
  }

  .realtime-rebalance-banner-summary {
      margin: 0;
      font-size: 0.8rem;
      color: #cbd5e1;
      line-height: 1.5;
  }

  .realtime-rebalance-warnings {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin-top: 0.45rem;
  }

  .realtime-rebalance-warnings span {
      padding: 0.16rem 0.48rem;
      font-size: 0.74rem;
      color: #fde68a;
      background: rgb(245 158 11 / 12%);
      border: 1px solid rgb(245 158 11 / 28%);
      border-radius: 6px;
  }

  .realtime-rebalance-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin-top: 0.55rem;
  }

  .realtime-rebalance-tag {
      padding: 0.2rem 0.5rem;
      font-size: 0.75rem;
      border-radius: 6px;
  }

  .realtime-rebalance-tag.is-buy {
      color: #fecaca;
      background: rgb(239 68 68 / 16%);
      border: 1px solid rgb(248 113 113 / 34%);
  }

  .realtime-rebalance-tag.is-sell {
      color: #a7f3d0;
      background: rgb(16 185 129 / 16%);
      border: 1px solid rgb(52 211 153 / 34%);
  }

  .realtime-rebalance-unlock {
      padding: 0.28rem 0.65rem;
      margin-top: 0.5rem;
      font-size: 0.76rem;
      color: #fde68a;
      background: rgb(245 158 11 / 14%);
      border: 1px solid rgb(245 158 11 / 38%);
      border-radius: 6px;
      font: inherit;
      cursor: pointer;
  }

  .realtime-vip-lock-card {
      display: flex;
      padding: 1.15rem 1.05rem;
      height: 100%;
      text-align: left;
      background:
          radial-gradient(circle at 92% 8%, rgb(245 196 81 / 12%), transparent 46%),
          linear-gradient(180deg, rgb(17 28 45 / 88%), rgb(10 18 30 / 94%));
      border: 1px solid rgb(245 196 81 / 24%);
      border-radius: 11px;
      flex-direction: column;
      box-sizing: border-box;
  }

  .realtime-vip-lock-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.75rem;
      flex-wrap: wrap;
      gap: 0.45rem;
  }

  .realtime-vip-lock-badge {
      padding: 0.16rem 0.54rem;
      font-size: 0.72rem;
      font-weight: 700;
      color: #f6d586;
      background: rgb(245 196 81 / 14%);
      border: 1px solid rgb(245 196 81 / 36%);
      border-radius: 999px;
  }

  .realtime-vip-lock-schedule {
      font-size: 0.74rem;
      color: #8fa3bb;
  }

  .realtime-vip-lock-card h4 {
      margin: 0 0 0.4rem;
      font-size: 1rem;
      font-weight: 700;
      color: #f8fafc;
  }

  .realtime-vip-lock-desc {
      margin: 0 0 0.9rem;
      font-size: 0.78rem;
      line-height: 1.55;
      color: #94a3b8;
  }

  .realtime-vip-lock-list {
      display: flex;
      flex-direction: column;
      gap: 0.62rem;
      padding: 0;
      margin: 0 0 1rem;
      list-style: none;
  }

  .realtime-vip-lock-list li {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 0.16rem;
      padding: 0.56rem 0.7rem 0.56rem 1.35rem;
      background: rgb(11 19 32 / 68%);
      border: 1px solid rgb(148 163 184 / 15%);
      border-radius: 8px;
  }

  .realtime-vip-lock-list li::before {
      position: absolute;
      top: 0.85rem;
      left: 0.62rem;
      width: 6px;
      height: 6px;
      background: #f5c451;
      border-radius: 50%;
      content: '';
  }

  .realtime-vip-lock-list strong {
      font-size: 0.82rem;
      font-weight: 600;
      color: #e2e8f0;
  }

  .realtime-vip-lock-list span {
      font-size: 0.73rem;
      line-height: 1.45;
      color: #8fa3bb;
  }

  .realtime-vip-lock-cta {
      padding: 0.62rem 1rem;
      margin-top: auto;
      width: 100%;
      font-size: 0.84rem;
      color: #f6d586;
      background: linear-gradient(135deg, rgb(245 196 81 / 18%), rgb(217 146 98 / 14%));
      border: 1px solid rgb(245 196 81 / 42%);
      border-radius: 8px;
      transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
  }

  .realtime-vip-lock-cta:hover {
      color: #0b1220;
      background: linear-gradient(135deg, #f5c451, #e0a653);
      border-color: transparent;
  }

  @media (max-width: 860px) {
      .realtime-modal-body {
          grid-template-columns: 1fr;
          gap: 0.9rem;
      }

      .realtime-holdings-list {
          max-height: none;
      }
  }

  @media (max-width: 576px) {
      .realtime-chart-header {
          flex-wrap: wrap;
          align-items: flex-start;
      }

      .realtime-header-actions {
          justify-content: space-between;
          width: 100%;
          gap: 0.5rem;
      }

      .realtime-chart-metrics div {
          padding: 0.55rem 0.5rem;
      }
  }

  @media (prefers-reduced-motion: reduce) {
      .home-tech-aurora,
      .sparkline-live-beacon::after {
          animation: none;
      }

      .tech-interactive-card {
          transform: none;
          transition: none;
      }
  }
</style>

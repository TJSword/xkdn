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
          <h1 class="main-title">何以<span class="brand-signature">有数</span></h1>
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
            <button type="button" class="action-link action-button" @click="openNotificationModal">通知设置</button>
            <button type="button" class="action-link action-button" @click="openContactModal">关注与交流</button>
            <button type="button" class="action-link action-button action-button-danger" :disabled="isLoggingOut" @click="isLogoutModalVisible = true">
              {{ isLoggingOut ? '正在退出…' : '退出登录' }}
            </button>
          </div>
        </div>
      </footer>
    </div>

    <Transition name="modal-fade">
      <div v-if="isLogoutModalVisible" class="modal-backdrop account-modal-backdrop" @click="closeLogoutModal" @keydown.esc="closeLogoutModal">
        <section
          class="modal-content account-modal-content logout-modal-content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          @click.stop
        >
          <div class="modal-header account-modal-header">
            <h3 id="logout-modal-title">退出登录</h3>
            <button type="button" class="modal-close-button" aria-label="关闭退出登录弹窗" :disabled="isLoggingOut" @click="closeLogoutModal">×</button>
          </div>
          <div class="modal-body notification-intro-body">
            <p>确定退出当前账号？退出后可使用其他账号登录。</p>
            <div class="notification-intro-actions">
              <button type="button" class="notification-intro-secondary" :disabled="isLoggingOut" @click="closeLogoutModal">
                取消
              </button>
              <button type="button" class="notification-intro-primary" :disabled="isLoggingOut" @click="handleLogout">
                {{ isLoggingOut ? '正在退出…' : '确认退出' }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div
        v-if="isContactModalVisible"
        class="modal-backdrop account-modal-backdrop contact-channel-backdrop"
        @click="closeContactModal"
        @wheel.self.prevent
        @touchmove.self.prevent
      >
        <section
          class="modal-content account-modal-content contact-channel-modal-content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-channel-title"
          @click.stop
        >
          <div class="modal-header account-modal-header">
            <h3 id="contact-channel-title">关注与交流</h3>
            <button class="modal-close-button" aria-label="关闭关注与交流弹窗" @click="closeContactModal">×</button>
          </div>
          <p class="contact-channel-intro">
            关注同名公众号获取市场观察与网站更新，或添加开发者微信加入交流群。
          </p>

          <div class="contact-channel-grid">
            <article class="contact-channel-card contact-channel-card--official">
              <span class="contact-channel-badge">微信公众号</span>
              <h4>关注「何以有数」</h4>
              <p>市场观察、策略思考、投资复盘与网站更新。</p>
              <div class="contact-channel-qr-frame">
                <img :src="officialAccountQrCode" alt="何以有数公众号二维码" class="contact-channel-qr-image">
              </div>
              <small>微信扫码关注 · 手机端可长按识别</small>
            </article>

            <article class="contact-channel-card contact-channel-card--group">
              <span class="contact-channel-badge">投资交流群</span>
              <h4>添加老何微信</h4>
              <p>添加后请备注“交流群”，我会邀请你加入。</p>
              <div class="contact-channel-qr-frame">
                <img :src="wechatQrCode" alt="开发者老何微信二维码" class="contact-channel-qr-image">
              </div>
              <button type="button" class="contact-channel-copy" @click="copyWeChatID">
                复制微信号 lib-young
              </button>
            </article>
          </div>
        </section>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isModalVisible" class="modal-backdrop" @click="closeModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h3>市场温度与指数走势</h3>
            <button class="modal-close-button" @click="closeModal">×</button>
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
            <div v-else ref="echartContainer" class="echart-container"></div>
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
          @click.stop="hideStrategyObservationTooltip"
        >
          <div class="modal-header">
            <div>
              <h3 id="strategy-observation-title">策略观察</h3>
            </div>
            <button class="modal-close-button" aria-label="关闭策略观察弹窗" @click="closeStrategyObservationModal">
              ×
            </button>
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
          <div v-else class="strategy-observation-modal-list">
            <article
              v-for="item in strategyObservationItems"
              :key="item.id"
              class="strategy-observation-modal-item"
              :class="item.statusClass"
            >
              <div class="strategy-observation-modal-top">
                <div>
                  <strong>{{ item.name }}</strong>
                  <span>{{ item.status }}</span>
                </div>
                <time v-if="item.latestDate">{{ item.latestDate }}</time>
              </div>
              <p v-if="item.dataState === 'invalid'" class="strategy-observation-error">
                数据异常：{{ item.errorMessage }}
              </p>
              <template v-else>
                <section class="strategy-observation-section" aria-label="回撤过程与判断依据">
                  <div
                    class="strategy-observation-metric-grid strategy-observation-analysis-grid"
                    style="grid-template-columns: repeat(4, minmax(0, 1fr))"
                  >
                    <div v-for="metric in getObservationAnalysisMetrics(item)" :key="metric.key" class="strategy-observation-metric">
                      <span class="strategy-observation-metric-label">
                        {{ metric.label }}
                        <button
                          type="button"
                          class="strategy-observation-help"
                          :aria-label="`解释：${metric.label}`"
                          :aria-expanded="isObservationTooltipExpanded(item.id, metric.key)"
                          @mouseenter="showStrategyObservationTooltip($event, item.id, metric.key, metric.help)"
                          @focus="showStrategyObservationTooltip($event, item.id, metric.key, metric.help)"
                          @mouseleave="hideUnpinnedStrategyObservationTooltip"
                          @blur="hideStrategyObservationTooltip"
                          @click.stop="pinStrategyObservationTooltip($event, item.id, metric.key, metric.help)"
                        >
                          ?
                        </button>
                      </span>
                      <strong>{{ metric.display }}</strong>
                    </div>
                  </div>
                </section>

                <section class="strategy-observation-section" aria-label="当前策略体感">
                  <div class="strategy-observation-metric-grid strategy-observation-temperature-grid">
                    <div
                      v-for="metric in getObservationTemperatureMetrics(item)"
                      :key="metric.key"
                      class="strategy-observation-temperature"
                    >
                      <div class="strategy-observation-temperature-label">
                        <span class="strategy-observation-metric-label">
                          {{ metric.label }}
                          <button
                            type="button"
                            class="strategy-observation-help"
                            :aria-label="`解释：${metric.label}`"
                            :aria-expanded="isObservationTooltipExpanded(item.id, metric.key)"
                            @mouseenter="showStrategyObservationTooltip($event, item.id, metric.key, metric.help)"
                            @focus="showStrategyObservationTooltip($event, item.id, metric.key, metric.help)"
                            @mouseleave="hideUnpinnedStrategyObservationTooltip"
                            @blur="hideStrategyObservationTooltip"
                            @click.stop="pinStrategyObservationTooltip($event, item.id, metric.key, metric.help)"
                          >
                            ?
                          </button>
                        </span>
                        <strong>{{ metric.display }}</strong>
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
          <p class="strategy-observation-disclaimer">
            以上数据根据策略历史净值计算，仅用于观察策略所处阶段，不代表明确交易建议。
          </p>
        </div>
      </div>
    </Transition>

    <Teleport to="body">
      <div
        v-if="strategyObservationTooltip.visible"
        :class="[
          'strategy-observation-tooltip',
          `strategy-observation-tooltip--${strategyObservationTooltip.placement}`
        ]"
        :style="{ left: `${strategyObservationTooltip.x}px`, top: `${strategyObservationTooltip.y}px` }"
        role="tooltip"
      >
        {{ strategyObservationTooltip.text }}
      </div>
    </Teleport>

    <Transition name="modal-fade">
      <div v-if="selectedRealtimeNav" class="modal-backdrop realtime-chart-backdrop" @click="closeRealtimeChartModal">
        <div
          class="modal-content realtime-chart-modal-content"
          :style="{ '--accent-color': selectedRealtimeNav.accent }"
          @click.stop
        >
          <div class="modal-header realtime-chart-header">
            <div>
              <h3>{{ selectedRealtimeNav.name }}</h3>
            </div>
            <div class="realtime-header-actions">
              <router-link class="realtime-detail-link" :to="realtimeDetailRoutes[selectedRealtimeNav.id]" @click="closeRealtimeChartModal">查看策略详情</router-link>
              <button class="modal-close-button" @click="closeRealtimeChartModal">×</button>
            </div>
          </div>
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
            <div>
              <span>更新时间</span>
              <strong>{{ selectedRealtimeNav.isLoaded ? selectedRealtimeNav.updatedAt : '--' }}</strong>
            </div>
          </div>
          <div v-if="selectedRealtimeNav.hasHoldingsAccess === false" class="realtime-allocation-locked">
            会员可查看持仓配置
          </div>
          <div v-else-if="selectedRealtimeNav.allocation?.length" class="realtime-allocation-section">
            <div class="realtime-allocation-strip">
            <div
              v-for="asset in selectedRealtimeNav.allocation"
              :key="asset.id"
              :class="[
                'realtime-allocation-item',
                {
                  'realtime-allocation-item--take-profit': asset.takeProfitTriggered === true
                }
              ]"
            >
              <div class="realtime-allocation-heading">
                <span :title="asset.name">{{ asset.name }}</span>
                <small v-if="asset.code" class="realtime-allocation-code">{{ asset.code }}</small>
                <small
                  v-if="asset.takeProfitTriggered === true"
                  class="realtime-take-profit-badge"
                >
                  已止盈
                </small>
              </div>
              <div class="realtime-allocation-values">
                <strong>{{ formatAllocationPercent(asset.weight) }}</strong>
                <em
                  :class="
                    asset.takeProfitTriggered === true
                      ? 'realtime-take-profit-value'
                      : getRealtimeTone(asset.return ?? 0, asset.return !== null && asset.return !== undefined)
                  "
                >
                  {{
                    formatRealtimePercent(asset.return ?? 0, asset.return !== null && asset.return !== undefined)
                  }}
                </em>
              </div>
            </div>
            </div>
          </div>
          <div class="realtime-chart-toolbar">
            <div class="realtime-chart-period-title">
              <strong>{{ realtimeChartPeriods[realtimeChartPeriod] }}走势</strong>
              <small v-if="realtimeChartPeriod === 'day'">09:30 – 15:00</small>
              <small v-else-if="realtimeHistoryChart">{{ realtimeHistoryChart.range }}</small>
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
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isWelcomeModalVisible" class="modal-backdrop" @click="closeWelcomeModal">
        <div class="modal-content welcome-modal-content" @click.stop>

          <div class="modal-header">
            <h3>🎉 欢迎！很高兴与你相遇</h3>
            <button class="modal-close-button" @click="closeWelcomeModal">×</button>
          </div>
          <div class="modal-body welcome-modal-body">
            <p>你好，我是本站开发者老何。很高兴你能发现这个小小的投研工具站。</p>
            <p>
              创建它的初衷很简单：将我多年投资路上踩过的坑、总结出的有效策略，系统化地分享出来，帮助更多朋友少走弯路。
            </p>

            <h4>在这里，你可以：</h4>
            <ul>
              <li><strong>跟踪市场情绪</strong>：通过首页“市场温度计”，直观把握市场冷暖。</li>
              <li><strong>探索量化策略</strong>：查看全天候、可转债等多个模型的每日动态。</li>
              <li><strong>获取决策辅助</strong>：使用投资小工具，科学管理你的组合。</li>
            </ul>

            <p class="highlight-box">
              我们已为您自动开启了 <strong>1天全功能VIP体验</strong>！<br>
              如果想加入交流群或充值会员，可以点击首页的“关于本站”卡片。
            </p>

            <button class="welcome-modal-button" @click="closeWelcomeModal">开始探索之旅</button>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isPasswordModalVisible" class="modal-backdrop account-modal-backdrop" @click="closePasswordModal">
        <div class="modal-content account-modal-content password-modal-content" @click.stop>
          <div class="modal-header account-modal-header">
            <h3>修改密码</h3>
            <button class="modal-close-button" @click="closePasswordModal">×</button>
          </div>
          <div class="modal-body">
            <p class="account-modal-intro">设置新的登录密码，长度不少于 6 位。</p>
            <form @submit.prevent="handlePasswordChange">
              <div class="form-group">
                <label for="currentPassword" class="input-label">当前密码</label>
                <input type="password" id="currentPassword" class="input-field" v-model="passwordData.currentPassword" placeholder=" "
                  autocomplete="current-password" required>
              </div>
              <div class="form-group">
                <label for="newPassword" class="input-label">新密码</label>
                <input type="password" id="newPassword" class="input-field" v-model="passwordData.newPassword" placeholder=" "
                  autocomplete="new-password" required>
              </div>
              <div class="form-group">
                <label for="confirmNewPassword" class="input-label">确认新密码</label>
                <input type="password" id="confirmNewPassword" class="input-field" v-model="passwordData.confirmNewPassword" placeholder=" "
                  autocomplete="new-password" required>
              </div>
              <button type="submit" class="submit-btn">确认修改</button>
            </form>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isNotificationIntroModalVisible" class="modal-backdrop account-modal-backdrop" @click="closeNotificationIntroModal">
        <div class="modal-content account-modal-content notification-intro-modal-content" @click.stop>
          <div class="modal-header account-modal-header">
            <h3>通知设置</h3>
            <button class="modal-close-button" @click="closeNotificationIntroModal">×</button>
          </div>
          <div class="modal-body notification-intro-body">
            <p>
              通知设置可以帮助你及时接收策略相关提醒，包括策略信号、调仓信号，以及 LOF 监控提醒。
            </p>
            <p>
              开启后，当系统检测到相关信号或触发监控条件时，会通过通知提醒你，方便你及时关注和处理。
            </p>
            <div class="notification-intro-vip">
              该功能仅会员可用。开通会员后，即可设置通知内容和提醒方式。
            </div>
            <div class="notification-intro-actions">
              <button class="notification-intro-secondary" type="button" @click="closeNotificationIntroModal">
                知道了
              </button>
              <button class="notification-intro-primary" type="button" @click="openNotificationRecharge">
                开通会员
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isNotificationModalVisible" class="modal-backdrop account-modal-backdrop">
        <div class="modal-content account-modal-content notification-modal-content" @click.stop>
          <div class="modal-header account-modal-header">
            <h3>通知设置</h3>
            <button class="modal-close-button" @click="closeNotificationModal">×</button>
          </div>
          <StrategyLoading
            v-if="notificationLoading"
            mode="panel"
            title="正在读取通知设置"
            description="同步通知渠道与策略订阅"
            icon-type="notification"
          />
          <StrategyLoading
            v-else-if="notificationSaving || notificationTesting"
            mode="panel"
            :title="notificationTesting ? '正在发送测试通知' : '正在保存通知设置'"
            :description="notificationTesting ? '连接通知渠道并等待发送结果' : '更新通知渠道与策略订阅规则'"
            icon-type="notification"
          />
          <form v-else @submit.prevent="saveNotificationSettings">
            <p class="account-modal-intro">选择提醒渠道，订阅你关注的策略。</p>
            <label class="notification-field">
              <span>Bark ID（iOS）</span>
              <input
                v-model.trim="notificationForm.barkKey"
                type="text"
                @input="handleBarkInput"
                placeholder="填写 Bark Key">
            </label>
            <label class="notification-field">
              <span>企业微信 ID（iOS / Android）</span>
              <input
                v-model.trim="notificationForm.wechatWebhookKey"
                type="text"
                @input="handleWechatInput"
                placeholder="填写 Webhook Key">
            </label>
            <p class="notification-channel-tip">
              Bark ID 和企业微信 ID 只能填写一个，企业微信同时支持 iOS 和 Android。
            </p>
            <div class="notification-test-row">
              <button
                class="notification-test-button"
                type="button"
                :disabled="notificationTestDisabled"
                @click="testNotificationSettings">
                {{ notificationTestButtonText }}
              </button>
              <span>发送一条测试消息，不会保存当前设置。</span>
            </div>
            <button class="notification-guide-trigger" type="button" @click="openNotificationGuideModal">
              不知道通知 ID 怎么获取？查看教程
            </button>

            <div class="notification-options">
              <label v-for="option in notificationStrategyOptions" :key="option.key" class="notification-option">
                <input v-model="notificationForm.subscriptions[option.key]" type="checkbox">
                <span class="notification-option-title">{{ option.label }}</span>
                <span class="notification-option-popover">
                  <strong>{{ option.label }}</strong>
                  <span><b>触发：</b>{{ option.trigger }}</span>
                  <span><b>内容：</b>{{ option.content }}</span>
                  <em>示例：{{ option.example }}</em>
                </span>
              </label>
            </div>
            <button class="submit-btn notification-save-button" type="submit" :disabled="notificationSaving">
              {{ notificationSaving ? '保存中...' : '保存设置' }}
            </button>
          </form>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isNotificationGuideVisible" class="modal-backdrop account-modal-backdrop notification-guide-backdrop" @click="closeNotificationGuideModal">
        <div class="modal-content account-modal-content notification-guide-modal-content" @click.stop>
          <div class="modal-header account-modal-header">
            <h3>通知 ID 获取教程</h3>
            <button class="modal-close-button" @click="closeNotificationGuideModal">×</button>
          </div>

          <div class="notification-guide">
            <div class="notification-guide-item">
              <div class="notification-guide-copy">
                <strong>Bark ID</strong>
                <p>下载 Bark App，打开后复制自己的 Bark Key 即可。</p>
              </div>
              <div class="notification-guide-gallery bark-guide-gallery">
                <button
                  v-for="(image, index) in barkGuideImages"
                  :key="image.src"
                  type="button"
                  @click="openNotificationImageViewer('bark', index)">
                  <img :src="image.src" :alt="image.alt">
                </button>
              </div>
            </div>

            <div class="notification-guide-item">
              <div class="notification-guide-copy">
                <strong>企业微信 ID</strong>
                <p>
                  下载企业微信 App 并完成注册，点击右上角「+」发起群聊并创建新企业，
                  进入群聊后点击右上角三个点，依次进入「消息通知」-「自定义消息推送」，
                  添加并配置机器人后复制 Webhook 里的 key。
                </p>
              </div>
              <div class="notification-guide-gallery wechat-guide-gallery">
                <button
                  v-for="(image, index) in wechatGuideImages"
                  :key="image.src"
                  type="button"
                  @click="openNotificationImageViewer('wechat', index)">
                  <img :src="image.src" :alt="image.alt">
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isNotificationImageViewerVisible" class="modal-backdrop notification-image-viewer-backdrop" @click="closeNotificationImageViewer">
        <div class="notification-image-viewer" @click.stop>
          <button class="image-viewer-close" type="button" @click="closeNotificationImageViewer">×</button>
          <div class="image-viewer-stage">
            <button
              v-if="currentGuideImageList.length > 1"
              class="image-viewer-nav image-viewer-prev"
              type="button"
              aria-label="上一张"
              @click="showPreviousGuideImage"></button>
            <img :src="currentGuideImage.src" :alt="currentGuideImage.alt">
            <button
              v-if="currentGuideImageList.length > 1"
              class="image-viewer-nav image-viewer-next"
              type="button"
              aria-label="下一张"
              @click="showNextGuideImage"></button>
          </div>
          <div class="image-viewer-caption">
            {{ currentGuideImageIndex + 1 }} / {{ currentGuideImageList.length }} · {{ currentGuideImage.title }}
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isVipModalVisible" class="modal-backdrop" @click="closeVipModal">
        <div class="modal-content vip-modal-content" @click.stop>
          <div class="modal-header">
            <h3>🚀 解锁 Pro 权限</h3>
            <button class="modal-close-button" @click="closeVipModal">×</button>
          </div>
          <div class="modal-body">
            <p class="vip-modal-desc">
              升级 Pro 会员，解锁全站所有投资策略。
            </p>

            <div class="price-tag">
              体验价 <span class="price-highlight">1元 / 周</span>
            </div>

            <p class="contact-prompt">
              开通会员或咨询，请添加开发者微信：
            </p>

            <div class="wechat-box">
              <span>lib-young</span>
            </div>

            <button class="vip-modal-button" @click="copyWeChatID">
              一键复制微信，立即开通
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isRechargeModalVisible" class="modal-backdrop account-modal-backdrop" @click="closeRechargeModal">
        <div class="modal-content account-modal-content recharge-modal-content" @click.stop>
          <div class="modal-header account-modal-header">
            <h3>会员充值</h3>
            <button class="modal-close-button" @click="closeRechargeModal">×</button>
          </div>
          <div class="modal-body">
            <div class="recharge-header">
              <p class="recharge-title">
                开通 <span class="plan-name-highlight">{{ selectedPlan.name }}</span>
              </p>
              <p class="recharge-price">
                实付金额: <span class="price-highlight">¥ {{ selectedPlan.price }}</span>
              </p>
            </div>

            <div class="payment-area">

              <StrategyLoading
                v-if="!paymentQrCode"
                mode="panel"
                title="正在生成支付订单"
                description="连接支付服务并创建二维码"
                monogram="PAY"
              />

              <div v-else class="qr-code-container">
                <p class="scan-tip">请使用支付宝扫一扫</p>
                <div class="qr-img-wrapper">
                  <img :src="paymentQrCode" alt="支付二维码" />
                </div>
                <p class="expire-tip">二维码有效期 5 分钟</p>

                <button class="text-btn" @click="paymentQrCode=''; handleGeneratePayment()">
                  刷新二维码
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<script lang="ts">
  let hasPlayedHomeIntro = false
</script>

<script setup lang="ts">
  import { ref, reactive, computed, watch, nextTick, onMounted, onUnmounted, inject } from 'vue'
  import { useRouter } from 'vue-router'
  import { auth } from '@/lib/cloudbase'
  import { invalidateAuthSession } from '@/services/authSession'
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import * as echarts from '@/plugins/echarts/core'
  import { XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/core'
  import VChart from 'vue-echarts'
  import { prepareStrategySeries, type StrategySeries } from '@/utils/strategyMetrics'
  import { useUserStore } from '@/store/user'
  import HomeTerminalIcon from '@/components/HomeTerminalIcon.vue'
  import wechatQrCode from '@/assets/images/wechat-qrcode.jpg'
  import officialAccountQrCode from '@/assets/images/wechat-official-account-qrcode.jpg'

  const showMessage: any = inject('showMessage')
  const userStore: any = useUserStore()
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

  interface FloatingTooltip {
      visible: boolean
      text: string
      x: number
      y: number
      placement: 'top' | 'bottom'
      key: string
      pinned: boolean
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
  }

  interface StrategyObservationTemperatureMetric extends StrategyObservationMetric {
      value: number | null
      note: string
  }

  const strategyObservationItems = ref<StrategyObservationItem[]>([])
  const strategyObservationUpdatedAt = ref('')
  const strategyObservationLoadState = ref<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const strategyObservationHelpText = {
      currentDrawdown:
          '它是什么：当前净值距离本轮前高还有多少。\n怎么看：越接近 0，说明越接近收复前高；例如 -8% 表示当前仍低于前高约 8%。\n怎么算：（当前净值 ÷ 最近一次历史新高净值 - 1）× 100%。',
      episodeMaxDrawdown:
          '它是什么：最近一轮从峰值到谷底最深跌了多少，描述这一轮的最深伤势。\n怎么看：负值越接近 0，本轮下跌越浅；绝对值越大，伤势越深。\n怎么算：（本轮最低净值 ÷ 本轮峰值净值 - 1）× 100%。它不是全历史最大回撤。',
      daysSinceHigh:
          '它是什么：净值在最近一次历史新高之下已经停留多久。\n怎么看：这是持续时间，没有简单的越高越好或越低越好，需要结合回撤深度和修复进度一起看。\n怎么算：当前日期与本轮峰值日期之间的自然日数。',
      drawdownDays:
          '它是什么：从本轮峰值跌到本轮最低点用了多久。\n怎么看：它描述下跌阶段的持续时间，本身没有单调好坏；较短可能是急跌，较长可能是缓慢下跌。\n怎么算：本轮峰值日期与本轮谷底日期之间的自然日数。',
      recoveryDays:
          '它是什么：从本轮最低点到当前已经过了多久。\n怎么看：它描述修复阶段的时长，本身没有单调好坏，需要结合修复进度判断；不代表期间每天都在上涨。\n怎么算：当前日期与本轮谷底日期之间的自然日数。',
      recoveryProgress:
          '它是什么：从谷底到旧前高的净值缺口已经填回多少，也就是“填坑进度”。\n怎么看：0% 表示仍在谷底，100% 表示回到旧前高；越高说明已填回的缺口越多。\n怎么算：（当前净值 - 谷底净值）÷（峰值净值 - 谷底净值）× 100%，并限制在 0%～100%。',
      consecutiveHighDays:
          '它是什么：截至当前，净值连续多少个交易日严格创出历史新高。\n怎么看：天数越多，表示近期创新高的延续性越强，但不代表未来必涨。\n怎么算：从当前向前回溯，连续统计“当日净值严格高于此前历史最高净值”的交易日数；没有时显示“—”。',
      trendTemperature:
          '它是什么：综合 20、60、120、250 日风险调整动量，观察多个周期的趋势是否完整。\n怎么看：范围 0～100，越高表示多周期趋势越完整；越低表示趋势偏弱或分化，但它不是未来上涨概率。\n怎么算：各周期收益除以对应的正常波动得到 RAM，经曲线映射成分数后，按 15%／30%／35%／20% 加权。',
      repairTemperature:
          '它是什么：观察一次深度回撤进入修复阶段后，跌速、波动和中期方向是否出现稳定迹象。\n怎么看：范围 0～100，采用连续计分；越高代表修复证据越充分，但不代表一定反转。\n怎么算：本轮回撤过程中，只要回撤历史分位或 Depth 历史分位曾达到 80%，就进入修复观察周期。启动后，将短期冲击缓和程度、波动降温程度和中期方向稳定程度分别平滑映射为 0～100 分，再等权平均；原来的 Shock=-1、VR=1、RAM=-0.25 分别对应各自证据约 50 分。即使当前分位回落到 80% 以下，仍持续展示修复温度，直到净值严格创新高后重置。若本轮从未进入深跌区，则显示“未进入修复区”。',
      riskPressure:
          '它是什么：综合近期波动、尾部损失和短期下行冲击，观察当前风险是否升温。\n怎么看：范围 0～100，越高代表波动和尾部风险越热；与趋势温度不同，它不是越高越好。\n怎么算：30%×VR 历史分位 + 20%×20 日波动历史分位 + 25%×ES95 历史分位 + 25%×下行冲击严重度。',
      drawdownPercentile:
          '它是什么：当前回撤深于自身过去多少比例的有效观测。\n怎么看：分位越高，说明这次回撤对该策略自身越深、越少见；它不是随后上涨的概率。\n怎么算：在过去最多 756 个有效回撤中，统计小于等于当前回撤深度的比例；当前值不进入比较样本。',
      depthPercentile:
          '它是什么：先用策略自身的 120 日波动调整回撤深度，再与自身历史比较。\n怎么看：分位越高，说明即使考虑策略本身的波动，这次回撤也属于较深水平。\n怎么算：Depth＝当前回撤深度 ÷ 120 日年化波动，再计算它在过去最多 756 个有效 Depth 中的历史分位。',
      volatilityRatio:
          '它是什么：VR 用来比较近期与中期波动，判断最近波动是在升温还是降温。\n怎么看：低于 1 表示近期波动降温，接近 1 表示变化不明显，高于 1 表示近期波动升温。\n怎么算：VR＝最近 20 日年化波动 ÷ 最近 120 日年化波动。',
      es95Percentile:
          '它是什么：观察近期极差交易日的平均损失，在该策略自身历史中处于什么位置。\n怎么看：分位越高，说明近期尾部损失相对自身历史越异常、风险越热。\n怎么算：先计算最近 250 日中最差约 5% 交易日的平均损失得到 ES95，再计算其在过去最多 756 个有效 ES95 中的历史分位。',
      ram60:
          '它是什么：RAM60 衡量最近 60 日收益相对于策略正常波动的方向和强弱。\n怎么看：大于 0 表示 60 日方向偏强，小于 0 表示偏弱，接近 0 表示方向不明显。\n怎么算：60 日收益 ÷［截至前一交易日的近 120 日年化波动率 × √（60÷252）］。'
  }
  const strategyObservationTooltip = ref<FloatingTooltip>({
      visible: false,
      text: '',
      x: 0,
      y: 0,
      placement: 'top',
      key: '',
      pinned: false
  })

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
  const formatObservationDays = (value: number | null | undefined) => {
      return Number.isFinite(value) ? `${value}日` : '数据不足'
  }

  const formatObservationNumber = (value: number | null | undefined, digits = 2) => {
      return Number.isFinite(value) ? Number(value).toFixed(digits) : '数据不足'
  }

  const getObservationProcessMetrics = (item: StrategyObservationItem): StrategyObservationMetric[] => [
      {
          key: 'currentDrawdown',
          label: '当前回撤',
          display: formatObservationDrawdown(item.drawdownPercent),
          help: strategyObservationHelpText.currentDrawdown
      },
      {
          key: 'episodeMaxDrawdown',
          label: '本轮最大回撤',
          display: formatOptionalObservationDrawdown(item.currentMaxDrawdownPercent),
          help: strategyObservationHelpText.episodeMaxDrawdown
      },
      {
          key: 'daysSinceHigh',
          label: '距上次创新高',
          display: formatObservationDays(item.daysSinceLastHigh),
          help: strategyObservationHelpText.daysSinceHigh
      },
      {
          key: 'drawdownDays',
          label: '本轮回撤',
          display: formatObservationDays(item.currentDrawdownDays),
          help: strategyObservationHelpText.drawdownDays
      },
      {
          key: 'recoveryDays',
          label: '本轮修复',
          display: formatObservationDays(item.currentRecoveryDays),
          help: strategyObservationHelpText.recoveryDays
      },
      {
          key: 'recoveryProgress',
          label: '修复进度',
          display: item.isNewHigh ? '— / 已创新高' : formatObservationPercent(item.recoveryProgressPercent),
          help: strategyObservationHelpText.recoveryProgress
      },
      {
          key: 'consecutiveHighDays',
          label: '连续创新高',
          display: item.consecutiveHighDays ? `${item.consecutiveHighDays}日` : '—',
          help: strategyObservationHelpText.consecutiveHighDays
      }
  ]

  const getObservationTemperatureMetrics = (
      item: StrategyObservationItem
  ): StrategyObservationTemperatureMetric[] => [
      {
          key: 'trendTemperature',
          label: '趋势温度',
          display: formatObservationNumber(item.trendTemperature, 1),
          value: item.trendTemperature,
          note: '计算窗口不足',
          help: strategyObservationHelpText.trendTemperature
      },
      {
          key: 'repairTemperature',
          label: '修复温度',
          display: item.inRepairZone === false ? '-' : formatObservationNumber(item.repairTemperature, 0),
          value: item.inRepairZone === false ? null : item.repairTemperature,
          note: item.inRepairZone === false ? '未进入深跌区' : '计算窗口不足',
          help: strategyObservationHelpText.repairTemperature
      },
      {
          key: 'riskPressure',
          label: '风险压力',
          display: formatObservationNumber(item.riskPressure, 1),
          value: item.riskPressure,
          note: '计算窗口不足',
          help: strategyObservationHelpText.riskPressure
      }
  ]

  const getObservationEvidenceMetrics = (item: StrategyObservationItem): StrategyObservationMetric[] => [
      {
          key: 'drawdownPercentile',
          label: '回撤历史分位',
          display: formatPercentilePercent(item.drawdownPercentile),
          help: strategyObservationHelpText.drawdownPercentile
      },
      {
          key: 'depthPercentile',
          label: 'Depth 历史分位',
          display: formatPercentilePercent(item.depthPercentile),
          help: strategyObservationHelpText.depthPercentile
      },
      {
          key: 'volatilityRatio',
          label: 'VR 20/120',
          display: formatObservationNumber(item.volatilityRatio),
          help: strategyObservationHelpText.volatilityRatio
      },
      {
          key: 'es95Percentile',
          label: 'ES95 历史分位',
          display: formatPercentilePercent(item.es95Percentile),
          help: strategyObservationHelpText.es95Percentile
      },
      {
          key: 'ram60',
          label: 'RAM60',
          display: formatObservationNumber(item.ram60),
          help: strategyObservationHelpText.ram60
      }
  ]

  const getObservationAnalysisMetrics = (item: StrategyObservationItem): StrategyObservationMetric[] => [
      ...getObservationProcessMetrics(item),
      ...getObservationEvidenceMetrics(item)
  ]

  const getObservationTooltipKey = (itemId: string, metricKey: string) => `${itemId}:${metricKey}`

  const isObservationTooltipExpanded = (itemId: string, metricKey: string) => {
      return strategyObservationTooltip.value.visible &&
          strategyObservationTooltip.value.key === getObservationTooltipKey(itemId, metricKey)
  }

  const showStrategyObservationTooltip = (
      event: MouseEvent | FocusEvent,
      itemId: string,
      metricKey: string,
      text: string,
      pinned = false
  ) => {
      const target = event.currentTarget as HTMLElement
      const rect = target.getBoundingClientRect()
      const tooltipHalfWidth = 160
      const viewportWidth = window.innerWidth || document.documentElement.clientWidth
      const placement = rect.top < 150 ? 'bottom' : 'top'
      const x = Math.min(
          Math.max(rect.left + rect.width / 2, tooltipHalfWidth + 12),
          viewportWidth - tooltipHalfWidth - 12
      )

      strategyObservationTooltip.value = {
          visible: true,
          text,
          x,
          y: placement === 'bottom' ? rect.bottom + 10 : rect.top - 10,
          placement,
          key: getObservationTooltipKey(itemId, metricKey),
          pinned
      }
  }

  const pinStrategyObservationTooltip = (
      event: MouseEvent,
      itemId: string,
      metricKey: string,
      text: string
  ) => {
      const key = getObservationTooltipKey(itemId, metricKey)
      if (
          strategyObservationTooltip.value.visible &&
          strategyObservationTooltip.value.key === key &&
          strategyObservationTooltip.value.pinned
      ) {
          hideStrategyObservationTooltip()
          return
      }
      showStrategyObservationTooltip(event, itemId, metricKey, text, true)
  }

  const hideStrategyObservationTooltip = () => {
      strategyObservationTooltip.value.visible = false
      strategyObservationTooltip.value.pinned = false
  }

  const hideUnpinnedStrategyObservationTooltip = () => {
      if (!strategyObservationTooltip.value.pinned) hideStrategyObservationTooltip()
  }

  const handleStrategyObservationEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && strategyObservationTooltip.value.visible) {
          hideStrategyObservationTooltip()
      }
  }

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
      hideStrategyObservationTooltip()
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
          color: [item.accent],
          grid: { top: 14, right: 14, bottom: 10, left: 8, containLabel: true },
          tooltip: {
              trigger: 'axis',
              valueFormatter: (value: any) => formatRealtimePercent(Number(value))
          },
          xAxis: {
              type: 'category',
              data: chartDates,
              axisLabel: { color: '#94a3b8', hideOverlap: true, formatter: (date: string) => date.slice(5) }
          },
          yAxis: {
              type: 'value',
              axisLabel: { color: '#94a3b8', formatter: '{value}%' },
              splitLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.10)' } }
          },
          series: [{
              name: '累计涨幅',
              type: 'line',
              data: values.slice(start, end).map(value => Number(((value / base - 1) * 100).toFixed(4))),
              showSymbol: chartDates.length <= 2,
              areaStyle: { opacity: 0.14 }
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
  }

  const closeRealtimeChartModal = () => {
      selectedRealtimeNav.value = null
      realtimeChartHover.value = null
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
      const endMinute = item.intraday.length
          ? Math.max(MORNING_START_MINUTE, firstMinute! - 1)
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
          title: '纳指溢价监控',
          description: '跟踪纳指 ETF 实时价格、参考净值与折溢价。',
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
      return allFeatureCards.value.filter(card => {
          return !card.adminOnly || (userStore.userInfo && userStore.userInfo.admin)
      })
  })

  // --- 会员状态 ---
  const membershipExpiryDate = ref('加载中...')
  const isVipModalVisible = ref(false)
  const openVipModal = () => {
      isVipModalVisible.value = true
  }
  const closeVipModal = () => {
      isVipModalVisible.value = false
  }

  const isContactModalVisible = ref(false)
  const openContactModal = () => {
      isContactModalVisible.value = true
  }
  const closeContactModal = () => {
      isContactModalVisible.value = false
  }

  let pageOverflowBeforeContactModal = ''
  let bodyOverflowBeforeContactModal = ''
  const setContactBackgroundScrollLock = (isLocked: boolean) => {
      if (isLocked) {
          pageOverflowBeforeContactModal = document.documentElement.style.overflow
          bodyOverflowBeforeContactModal = document.body.style.overflow
          document.documentElement.style.overflow = 'hidden'
          document.body.style.overflow = 'hidden'
          return
      }

      document.documentElement.style.overflow = pageOverflowBeforeContactModal
      document.body.style.overflow = bodyOverflowBeforeContactModal
  }

  watch(isContactModalVisible, setContactBackgroundScrollLock)

  const copyWeChatID = async () => {
      const wechatID = 'lib-young'
      try {
          // 使用 navigator.clipboard API 写入剪贴板
          await navigator.clipboard.writeText(wechatID)
          // 成功后给出提示
          showMessage('微信号已复制到剪贴板！', 'success')
      } catch (err) {
          // 如果失败（例如在非安全环境下），给出错误提示
          console.error('复制失败:', err)
          showMessage('复制失败，请手动复制。', 'error')
      }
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

  const fetchHomeRealtimeData = async () => {
      const response: any = await callCloudFunction({
          name: 'getHomeDashboardData',
          data: { scope: 'realtime' }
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
  const closeWelcomeModal = () => {
      isWelcomeModalVisible.value = false
  }

  const handleCardClick = (card: FeatureCard) => {
      if (card.vipOnly && !userStore.isVip) {
          // 不再使用 showMessage，而是打开我们的新弹窗
          openRechargeModal()
      } else {
          router.push(card.link)
      }
  }

  // -----------------------------------------------------
  // ======== 新增逻辑：会员充值功能 ========
  // -----------------------------------------------------
  const isRechargeModalVisible = ref(false)
  const isGeneratingQr = ref(false)
  const paymentQrCode = ref('')
  let pollTimer: any | null = null
  const currentOutTradeNo = ref('')

  // 定义套餐数据
  const rechargePlans = [
      {
          id: 'year',
          name: '实战年卡',
          price: 365,
          days: 365,
          isRecommend: false
      }
  ]

  // 默认选中年卡
  const selectedPlan = ref(rechargePlans[0])

  const selectPlan = (plan: any) => {
      if (paymentQrCode.value) {
          // 如果已经生成了二维码，切换套餐需要重置
          paymentQrCode.value = ''
          stopPolling()
      }
      selectedPlan.value = plan
  }
  const openRechargeModal = () => {
      isRechargeModalVisible.value = true

      // 确保选中第一个（也是唯一的）套餐
      selectedPlan.value = rechargePlans[0]

      // 清空旧二维码
      paymentQrCode.value = ''

      // 【核心修改】直接自动触发支付生成逻辑！
      // 建议加一个小延迟，防止弹窗还没渲染完就请求，体验更好
      if (rechargeOpenTimer !== null) {
          window.clearTimeout(rechargeOpenTimer)
      }
      rechargeOpenTimer = window.setTimeout(() => {
          rechargeOpenTimer = null
          if (!isRechargeModalVisible.value) return
          handleGeneratePayment()
      }, 300)
  }

  let rechargeOpenTimer: number | null = null
  let isCheckingPaymentStatus = false
  let paymentPollCount = 0
  const MAX_PAYMENT_POLL_COUNT = 100

  const closeRechargeModal = () => {
      if (rechargeOpenTimer !== null) {
          window.clearTimeout(rechargeOpenTimer)
          rechargeOpenTimer = null
      }
      stopPolling()
      isRechargeModalVisible.value = false
  }

  const stopPolling = () => {
      if (pollTimer) {
          clearInterval(pollTimer)
          pollTimer = null
      }
      paymentPollCount = 0
      isCheckingPaymentStatus = false
  }

  const resetRecharge = () => {
      stopPolling()
      paymentQrCode.value = ''
      isGeneratingQr.value = false
  }

  // 修改后的支付发起函数
  const handleGeneratePayment = async () => {
      if (isGeneratingQr.value || paymentQrCode.value) return

      // 1. 用户ID检查
      const realUserId = userStore.userInfo?._id || userStore.userInfo?.id
      if (!realUserId) {
          showMessage('无法获取用户ID，请尝试重新登录', 'error')
          return
      }

      isGeneratingQr.value = true

      try {
          showMessage('正在创建支付宝订单...', 'info')

          // 2. 发送选中的套餐数据（天数 days 和 金额 totalAmount）
          const requestData = {
              planId: selectedPlan.value.id, // 例如 'year', 'month'
              userId: realUserId
          }

          const res = await callCloudFunction({
              name: 'createAlipayOrder',
              data: requestData
          })

          const result = res.result

          if (result && result.success) {
              const { qrCodeBase64, outTradeNo } = result.data

              paymentQrCode.value = qrCodeBase64
              currentOutTradeNo.value = outTradeNo

              showMessage('订单创建成功，请扫码支付', 'success')

              stopPolling()
              pollTimer = setInterval(() => {
                  checkPaymentStatus()
              }, 3000)
          } else {
              throw new Error(result?.message || '生成订单失败')
          }
      } catch (error: any) {
          throwIfAuthExpired(error)
          console.error('支付下单失败:', error)
          showMessage(error.message || '支付服务暂不可用，请稍后再试', 'error')
      } finally {
          isGeneratingQr.value = false
      }
  }
  // -----------------------------------------------------
  // 新增：检查支付状态函数
  const checkPaymentStatus = async () => {
      if (!currentOutTradeNo.value || isCheckingPaymentStatus || !isRechargeModalVisible.value) return
      paymentPollCount += 1
      if (paymentPollCount > MAX_PAYMENT_POLL_COUNT) {
          stopPolling()
          showMessage('支付状态查询已超时，如已支付请刷新页面确认', 'warning')
          return
      }
      isCheckingPaymentStatus = true

      try {
          // 调用刚才新建的 checkAlipayStatus 云函数
          const res = await callCloudFunction({
              name: 'checkAlipayStatus',
              data: { outTradeNo: currentOutTradeNo.value }
          })

          const result = res.result
          if (result && result.success) {
              if (result.status === 'SUCCESS') {
                  // --- 支付成功逻辑 ---
                  stopPolling() // 1. 停止轮询
                  showMessage('🎉 支付成功！会员已到账', 'success')

                  // 2. 关闭充值弹窗
                  closeRechargeModal()

                  // 3. 刷新用户信息 (非常重要，否则看不到会员状态变化)
                  await userStore.refreshUserInfo()
              }
              // 如果是 PENDING，什么都不做，继续等下一次轮询
          }
      } catch (err) {
          throwIfAuthExpired(err)
          console.error('查询订单状态失败', err)
          // 查询失败不一定要停止轮询，可能是网络波动
      } finally {
          isCheckingPaymentStatus = false
      }
  }

  // --- 🎹 键盘彩蛋逻辑 (Secret Codes) ---
  let keyBuffer = '' // 用于存储最近按下的键
  const isAdminScanVisible = ref(false)
  let adminScanTimer: number | null = null

  // 定义秘籍映射表：代码 -> 路由路径
  const secretCodes: Record<string, string> = {
      zz: '/admin',
      aa: '/nav'
  }

  const handleSecretKeydown = (e: KeyboardEvent) => {
      // 1. 防误触：如果用户正在输入框(Input/Textarea)里打字，不触发秘籍
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      // 2. 记录按键：只记录单个字母按键，并转为小写
      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
          keyBuffer += e.key.toLowerCase()
          // 保持缓存区短小精悍，只保留最后 5 个字符即可
          // (因为你的指令只有2位，保留5位足够容错)
          if (keyBuffer.length > 3) {
              keyBuffer = keyBuffer.slice(-3)
          }

          // 3. 匹配检测
          for (const [code, path] of Object.entries(secretCodes)) {
              if (keyBuffer.endsWith(code)) {
                  // 管理员入口单独校验身份，净值入口无需管理员权限
                  if (code === 'zz' && !userStore.userInfo?.admin) {
                      keyBuffer = ''
                      return
                  }
                  // 匹配成功！
                  isAdminScanVisible.value = true
                  if (adminScanTimer !== null) window.clearTimeout(adminScanTimer)
                  adminScanTimer = window.setTimeout(() => {
                      adminScanTimer = null
                      router.push(path)
                  }, 420)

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

  onMounted(async () => {
      isHomeMounted = true
      // 页面一挂载就注册入口，避免主页数据请求期间快捷键失效
      window.addEventListener('keydown', handleSecretKeydown)
      window.addEventListener('keydown', handleHomeRealtimeRefreshKeydown)
      window.addEventListener('keydown', handleStrategyObservationEscape)
      window.addEventListener('scroll', hideStrategyObservationTooltip, true)
      window.addEventListener('resize', handleMarketModalChartResize)
      document.addEventListener('click', hideStrategyObservationTooltip)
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
              if (isHomeMounted) isWelcomeModalVisible.value = true
          }, 500)

          const newState = { ...window.history.state, newUser: false }
          window.history.replaceState(newState, '')
      }
  })
  onUnmounted(() => {
      isHomeMounted = false
      if (isContactModalVisible.value) {
          setContactBackgroundScrollLock(false)
      }
      if (pollingInterval) {
          clearInterval(pollingInterval)
      }
      if (myChart) {
          myChart.dispose()
          myChart = null
      }
      if (rechargeOpenTimer !== null) {
          window.clearTimeout(rechargeOpenTimer)
          rechargeOpenTimer = null
      }
      if (welcomeModalTimer !== null) {
          window.clearTimeout(welcomeModalTimer)
          welcomeModalTimer = null
      }
      stopPolling()

      // 移除键盘监听
      window.removeEventListener('keydown', handleSecretKeydown)
      window.removeEventListener('keydown', handleHomeRealtimeRefreshKeydown)
      window.removeEventListener('keydown', handleStrategyObservationEscape)
      window.removeEventListener('scroll', hideStrategyObservationTooltip, true)
      window.removeEventListener('resize', handleMarketModalChartResize)
      document.removeEventListener('click', hideStrategyObservationTooltip)
      document.removeEventListener('visibilitychange', handleHomeVisibilityChange)
      document.removeEventListener('visibilitychange', handleForegroundRealtimeScheduleVisibility)
      clearForegroundRealtimeSyncTimer()
      homeRealtimeCalendarController?.abort()
      if (adminScanTimer !== null) {
          window.clearTimeout(adminScanTimer)
          adminScanTimer = null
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

  // --- 模态框与 ECharts 逻辑 (无变化) ---
  const isModalVisible = ref(false)
  const echartContainer = ref<HTMLElement | null>(null)
  let myChart: echarts.ECharts | null = null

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
      const h = date.getHours().toString().padStart(2, '0')
      const m = date.getMinutes().toString().padStart(2, '0')
      // const s = date.getSeconds().toString().padStart(2, '0')

      // 5. 拼接成最终的字符串格式
      return `${Y}-${M}-${D} ${h}:${m}`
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
                  myChart = echarts.init(echartContainer.value, XKDN_ECHARTS_THEME_NAME)
                  const dates = processedMarketData.value.map(item => item.day)
                  const temperatureValues = processedMarketData.value.map(item =>
                      item.temperature.toFixed(2)
                  )
                  const indexValues = processedMarketData.value.map(item => item.china_index)

                  const option: echarts.EChartsOption = {
                      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
                      legend: { data: ['市场温度', '中证全指'], textStyle: { color: '#ccc' } },
                      grid: { left: '8%', right: '8%', bottom: '20%' },
                      xAxis: {
                          type: 'category',
                          data: dates,
                          axisLine: { lineStyle: { color: '#8392A5' } }
                      },
                      yAxis: [
                          {
                              type: 'value',
                              name: '市场温度',
                              position: 'left',
                              min: 0,
                              max: 100,
                              axisLine: { show: true, lineStyle: { color: '#5470C6' } },
                              axisLabel: { formatter: '{value} °C' }
                          },
                          {
                              type: 'value',
                              name: '中证全指',
                              position: 'right',
                              scale: true,
                              axisLine: { show: true, lineStyle: { color: '#91CC75' } },
                              axisLabel: { formatter: '{value}' }
                          }
                      ],
                      dataZoom: [
                          { type: 'inside', start: 0, end: 100 },
                          { show: true, type: 'slider', start: 0, end: 100, bottom: 10 }
                      ],
                      series: [
                          {
                              name: '市场温度',
                              type: 'line',
                              yAxisIndex: 0,
                              smooth: true,
                              data: temperatureValues,
                              itemStyle: { color: '#5470C6' }
                          },
                          {
                              name: '中证全指',
                              type: 'line',
                              yAxisIndex: 1,
                              smooth: true,
                              data: indexValues,
                              itemStyle: { color: '#91CC75' }
                          }
                      ]
                  }
                  myChart.setOption(option)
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
  const passwordData = reactive({
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: ''
  })

  const openPasswordModal = () => {
      isPasswordModalVisible.value = true
  }
  const closePasswordModal = () => {
      isPasswordModalVisible.value = false
      // 关闭时清空数据
      passwordData.currentPassword = ''
      passwordData.newPassword = ''
      passwordData.confirmNewPassword = ''
  }
  const handlePasswordChange = async () => {
      // 1. 前端校验
      if (
          !passwordData.currentPassword ||
          !passwordData.newPassword ||
          !passwordData.confirmNewPassword
      ) {
          showMessage('请填写所有字段！', 'error')
          return
      }
      if (passwordData.newPassword !== passwordData.confirmNewPassword) {
          showMessage('两次输入的新密码不一致！', 'error')
          return
      }
      if (passwordData.newPassword.length < 6) {
          showMessage('新密码长度不能少于6位！', 'error')
          return
      }

      try {
          showMessage('正在修改密码...', 'info')
          const userStore = useUserStore() // 获取 store 实例

          // 确保调用的是 updatePassword
          await userStore.updatePassword({
              currentPassword: passwordData.currentPassword,
              newPassword: passwordData.newPassword
          })

          showMessage('密码修改成功！', 'success')
          closePasswordModal() // 关闭弹窗
      } catch (error: any) {
          console.error('修改密码失败:', error)
          showMessage(error.message || '修改密码失败，请检查当前密码是否正确', 'error')
      }
  }

  const isNotificationModalVisible = ref(false)
  const isNotificationIntroModalVisible = ref(false)
  const notificationLoading = ref(false)
  const notificationSaving = ref(false)
  const notificationTesting = ref(false)
  const isNotificationGuideVisible = ref(false)
  const isNotificationImageViewerVisible = ref(false)
  const currentGuideImageGroup = ref<'wechat' | 'bark'>('wechat')
  const currentGuideImageIndex = ref(0)
  const wechatGuideImages = [
      {
          src: '/static/notification-guide/wechat-guide-1.png',
          alt: '企业微信点击发起群聊步骤图',
          title: '企业微信：点击发起群聊'
      },
      {
          src: '/static/notification-guide/wechat-guide-2.png',
          alt: '企业微信选择群成员并完成群聊步骤图',
          title: '企业微信：选择成员并完成群聊'
      },
      {
          src: '/static/notification-guide/wechat-guide-3.png',
          alt: '企业微信点击群聊右上角更多步骤图',
          title: '企业微信：点击群聊右上角更多'
      },
      {
          src: '/static/notification-guide/wechat-guide-4.png',
          alt: '企业微信进入消息推送步骤图',
          title: '企业微信：进入消息推送'
      },
      {
          src: '/static/notification-guide/wechat-guide-5.png',
          alt: '企业微信点击 Webhook 地址步骤图',
          title: '企业微信：点击 Webhook 地址'
      },
      {
          src: '/static/notification-guide/wechat-guide-6.png',
          alt: '企业微信复制 Webhook key 步骤图',
          title: '企业微信：复制 key 后面的内容'
      }
  ]
  const barkGuideImages = [
      {
          src: '/static/notification-guide/bark-id-guide.png',
          alt: 'Bark 复制 key 步骤图',
          title: 'Bark：复制自己的 Bark Key'
      }
  ]
  const currentGuideImageList = computed(() =>
      currentGuideImageGroup.value === 'wechat' ? wechatGuideImages : barkGuideImages
  )
  const currentGuideImage = computed(() => currentGuideImageList.value[currentGuideImageIndex.value])
  const notificationStrategyOptions = [
      {
          key: 'convertible',
          label: '可转债策略',
          trigger: '交易日 14:40 自动计算排名后通知；不调仓也会通知。',
          content: '有调仓时包含卖出、买入以及当前持仓；无调仓时提示继续持有并展示当前持仓。',
          example: '今日无调仓操作，继续持有。当前持仓：XX转债(123456)、YY转债(113000)。'
      },
      {
          key: 'high_dividend',
          label: '高股息策略',
          trigger: '每周第一个交易日 9:00 检查；仅在发生调仓时推送。',
          content: '计划执行时间、调出、调入及调仓后持仓；仓位止盈也属于调仓。',
          example: '计划于 2026-08-03 9:30 执行；调出 A 公司(600001)，调入 B 公司(600002)。'
      },
      {
          key: 'rights_strategy',
          label: '含权策略',
          trigger: '交易日 9:30，若当前持仓有股票当天到达股权登记日，发送下午 14:40 调仓预提醒；14:40 刷新后，仅有调入或调出时发送调仓通知。',
          content: '预提醒包含当天到达股权登记日的持仓及下午调仓时间；调仓通知包含交易日、卖出清单、买入清单及对应含权值。',
          example: '今日持仓中的 A公司(600000) 到达股权登记日，请于今天下午 14:40 查看调仓建议并及时调仓，具体调出、补位名单以届时更新为准。'
      },
      {
          key: 'momentum',
          label: '动量策略',
          trigger: '交易日 14:50 触发调仓；当动量标的切换时通知。',
          content: '卖出标的、买入标的、买入代码、近 20 日涨幅和调仓日期。',
          example: '卖出：中证1000价值ETF华夏；买入：纳指100ETF招商(159659)；近20日涨幅：6.23%。'
      },
      {
          key: 'micro_cap',
          label: '微盘股策略',
          trigger: '交易日 14:20 检查排名，数据更新完成后通知。',
          content: '提醒数据已更新，并附带更新时间。',
          example: '微盘股数据已更新，请及时查看最新持仓。更新时间：2026-06-15 14:20:08。'
        },
      {
          key: 'lof_premium',
          label: 'LOF 溢价',
          trigger: '交易日 14:30，从实时 LOF 刷新结果里筛选符合条件的基金。',
          content: '名称、代码、限购金额、T-2/T-1/实时溢价率；条件为可申购、限购金额小于 1 万元、实时溢价率大于 0。',
          example: '华宝油气LOF(162411) 限购金额：5,000元；T-2:1.20% T-1:0.85% 实时:1.56%。'
      },
      {
          key: 'nasdaq_rotation',
          label: '纳指溢价轮动',
          trigger: '交易时段检查，当前参考持仓与最低溢价 ETF 的溢价率差超过 1 个百分点并发生参考切换时推送。初始化不推送。',
          content: '调出、调入 ETF 代码、溢价率差及参考更新时间；属于策略参考，非实际成交。',
          example: '参考持仓：513870 → 159941；溢价率差：0.60 个百分点。'
      }
  ] as const
  const notificationForm = reactive({
      barkKey: '',
      wechatWebhookKey: '',
      subscriptions: {
          momentum: false,
          convertible: false,
          micro_cap: false,
          rights_strategy: false,
          lof_premium: false,
          high_dividend: false,
          nasdaq_rotation: false
      }
  })
  const notificationTestDisabled = computed(
      () =>
          notificationTesting.value ||
          notificationSaving.value ||
          (!notificationForm.barkKey && !notificationForm.wechatWebhookKey)
  )
  const notificationTestButtonText = computed(() => {
      if (notificationTesting.value) return '测试发送中...'
      if (notificationForm.barkKey) return '测试 Bark 通知'
      if (notificationForm.wechatWebhookKey) return '测试企业微信通知'
      return '发送测试通知'
  })

  const openNotificationModal = async () => {
      if (!userStore.isVip) {
          isNotificationIntroModalVisible.value = true
          return
      }

      isNotificationModalVisible.value = true
      notificationLoading.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'notificationSettings',
              data: { action: 'get' }
          })
          if (!response.result?.success) {
              throw new Error(response.result?.message || '通知设置加载失败')
          }
          applyNotificationSettings(response.result.settings)
      } catch (error: any) {
          throwIfAuthExpired(error)
          console.error('通知设置加载失败:', error)
          showMessage(error.message || '通知设置加载失败', 'error')
          closeNotificationModal()
      } finally {
          notificationLoading.value = false
      }
  }

  const closeNotificationModal = () => {
      isNotificationModalVisible.value = false
  }

  const closeNotificationIntroModal = () => {
      isNotificationIntroModalVisible.value = false
  }

  const openNotificationRecharge = () => {
      closeNotificationIntroModal()
      openRechargeModal()
  }

  const openNotificationGuideModal = () => {
      isNotificationGuideVisible.value = true
  }

  const closeNotificationGuideModal = () => {
      isNotificationGuideVisible.value = false
  }

  const openNotificationImageViewer = (group: 'wechat' | 'bark', index: number) => {
      currentGuideImageGroup.value = group
      currentGuideImageIndex.value = index
      isNotificationImageViewerVisible.value = true
  }

  const closeNotificationImageViewer = () => {
      isNotificationImageViewerVisible.value = false
  }

  const showPreviousGuideImage = () => {
      currentGuideImageIndex.value =
          (currentGuideImageIndex.value - 1 + currentGuideImageList.value.length) %
          currentGuideImageList.value.length
  }

  const showNextGuideImage = () => {
      currentGuideImageIndex.value = (currentGuideImageIndex.value + 1) % currentGuideImageList.value.length
  }

  const handleBarkInput = (event: Event) => {
      const value = (event.target as HTMLInputElement).value.trim()
      notificationForm.barkKey = value
      if (value) notificationForm.wechatWebhookKey = ''
  }

  const handleWechatInput = (event: Event) => {
      const value = (event.target as HTMLInputElement).value.trim()
      notificationForm.wechatWebhookKey = value
      if (value) notificationForm.barkKey = ''
  }

  const saveNotificationSettings = async () => {
      if (!userStore.isVip) return
      if (notificationForm.barkKey && notificationForm.wechatWebhookKey) {
          showMessage('Bark ID 和企业微信 ID 只能填写一个', 'error')
          return
      }

      notificationSaving.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'notificationSettings',
              data: {
                  action: 'update',
                  settings: {
                      barkKey: notificationForm.barkKey,
                      wechatWebhookKey: notificationForm.wechatWebhookKey,
                      subscriptions: { ...notificationForm.subscriptions }
                  }
              }
          })
          if (!response.result?.success) {
              throw new Error(response.result?.message || '通知设置保存失败')
          }
          applyNotificationSettings(response.result.settings)
          showMessage('通知设置已保存', 'success')
          closeNotificationModal()
      } catch (error: any) {
          throwIfAuthExpired(error)
          console.error('通知设置保存失败:', error)
          showMessage(error.message || '通知设置保存失败', 'error')
      } finally {
          notificationSaving.value = false
      }
  }

  const testNotificationSettings = async () => {
      if (!userStore.isVip) return
      if (notificationForm.barkKey && notificationForm.wechatWebhookKey) {
          showMessage('Bark ID 和企业微信 ID 只能填写一个', 'error')
          return
      }
      if (!notificationForm.barkKey && !notificationForm.wechatWebhookKey) {
          showMessage('请先填写 Bark ID 或企业微信 ID', 'error')
          return
      }

      notificationTesting.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'notificationSettings',
              data: {
                  action: 'test',
                  settings: {
                      barkKey: notificationForm.barkKey,
                      wechatWebhookKey: notificationForm.wechatWebhookKey,
                      subscriptions: { ...notificationForm.subscriptions }
                  }
              }
          })
          if (!response.result?.success) {
              throw new Error(response.result?.message || '测试通知发送失败')
          }
          showMessage('测试通知已发送，请检查手机或企业微信群', 'success')
      } catch (error: any) {
          throwIfAuthExpired(error)
          console.error('测试通知发送失败:', error)
          showMessage(error.message || '测试通知发送失败', 'error')
      } finally {
          notificationTesting.value = false
      }
  }

  const applyNotificationSettings = (settings: any = {}) => {
      notificationForm.barkKey = settings.barkKey || ''
      notificationForm.wechatWebhookKey = settings.wechatWebhookKey || ''
      notificationForm.subscriptions.momentum = settings.subscriptions?.momentum === true
      notificationForm.subscriptions.convertible = settings.subscriptions?.convertible === true
      notificationForm.subscriptions.micro_cap = settings.subscriptions?.micro_cap === true
      notificationForm.subscriptions.rights_strategy = settings.subscriptions?.rights_strategy === true
      notificationForm.subscriptions.lof_premium = settings.subscriptions?.lof_premium === true
      notificationForm.subscriptions.high_dividend = settings.subscriptions?.high_dividend === true
      notificationForm.subscriptions.nasdaq_rotation = settings.subscriptions?.nasdaq_rotation === true
  }
</script>


<style scoped>
  .realtime-header-actions { display: flex; align-items: center; gap: 1rem; }
  .realtime-detail-link { padding: .5rem .7rem; color: #8bd8ff; font-size: .85rem; text-decoration: none; border: 1px solid rgb(0 170 255 / 35%); border-radius: 6px; background: rgb(0 170 255 / 8%); white-space: nowrap; }
  .realtime-detail-link:hover { background: rgb(0 170 255 / 16%); }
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

  /* --- 浏览器自动填充样式 (保持不变) --- */
  .input-field:-webkit-autofill,
  .input-field:-webkit-autofill:hover,
  .input-field:-webkit-autofill:focus,
  .input-field:-webkit-autofill:active {
      -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
      -webkit-text-fill-color: #fff !important;
      caret-color: #fff;
      transition: background-color 5000s ease-in-out 0s;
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
      gap: 0.65rem;
      margin: 1.2rem 0 0.75rem;
      font-size: 0.92rem;
      color: #dce7f4;
      text-align: left;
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
      min-height: 0;
      min-width: 0;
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
      min-height: 49px;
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
      padding: 0.1rem 0.28rem;
      min-width: 0;
      gap: 0.46rem;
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
      height: 9px;
  }

  .strategy-status-placeholder-value {
      width: min(74px, 88%);
      height: 17px;
      background:
          linear-gradient(90deg, transparent, rgb(45 212 191 / 24%), transparent),
          rgb(45 212 191 / 14%);
      background-position: -120% 0, 0 0;
      background-size: 120% 100%, 100% 100%;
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
      min-height: 0;
      min-width: 0;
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
      color: var(--overview-accent);
      background: none;
      border: 0;
      font: inherit;
      font-size: 0.72rem;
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
  .portfolio-lab:not(.quick-menu-card):not(.disabled-card):hover {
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
  .momentum-strategy:not(.quick-menu-card):not(.disabled-card):hover {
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

  .micro-cap-admin:not(.quick-menu-card):not(.disabled-card):hover {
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
      background-color: rgb(0 0 0 / 70%);
      backdrop-filter: blur(8px);
  }

  .modal-content {
      padding: 1.5rem 2rem;
      width: 90%;
      max-width: 800px;
      background: #1e1e1e;
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 15px;
      box-shadow: 0 10px 30px rgb(0 0 0 / 50%);
      transform: scale(1);
  }

  .contact-channel-backdrop {
      inset: 0;
      padding: 1rem;
      height: auto;
      box-sizing: border-box;
      overscroll-behavior: none;
  }

  .contact-channel-modal-content {
      --account-modal-width: 760px;
  }

  .contact-channel-modal-content::-webkit-scrollbar {
      width: 4px;
  }

  .contact-channel-modal-content::-webkit-scrollbar-track {
      background: transparent;
  }

  .contact-channel-modal-content::-webkit-scrollbar-thumb {
      background: rgb(148 163 184 / 42%);
      border-radius: 999px;
  }

  .contact-channel-modal-content::-webkit-scrollbar-thumb:hover {
      background: rgb(148 163 184 / 62%);
  }

  .contact-channel-intro {
      margin: 0 0 1.25rem;
      color: #aab8c9;
      font-size: 0.92rem;
      line-height: 1.7;
  }

  .contact-channel-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
  }

  .contact-channel-card {
      display: flex;
      align-items: center;
      padding: 1.15rem;
      min-width: 0;
      background: rgb(7 12 20 / 56%);
      border: 1px solid rgb(148 163 184 / 16%);
      border-radius: 14px;
      flex-direction: column;
  }

  .contact-channel-card--official {
      border-color: rgb(7 193 96 / 32%);
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 4%);
  }

  .contact-channel-card--group {
      border-color: rgb(0 170 255 / 28%);
  }

  .contact-channel-badge {
      padding: 0.22rem 0.55rem;
      color: #d8e3ee;
      font-size: 0.72rem;
      background: rgb(255 255 255 / 8%);
      border-radius: 999px;
  }

  .contact-channel-card h4 {
      margin: 0.75rem 0 0.35rem;
      color: #fff;
      font-size: 1.12rem;
  }

  .contact-channel-card p {
      margin: 0;
      min-height: 3em;
      color: #98a8ba;
      font-size: 0.82rem;
      text-align: center;
      line-height: 1.5;
  }

  .contact-channel-qr-frame {
      padding: 0.55rem;
      margin-top: 0.9rem;
      width: min(100%, 210px);
      background: #fff;
      border-radius: 14px;
      box-shadow: 0 12px 28px rgb(0 0 0 / 28%);
  }

  .contact-channel-qr-image {
      display: block;
      width: 100%;
      border-radius: 8px;
      aspect-ratio: 1;
      object-fit: cover;
  }

  .contact-channel-card small {
      margin-top: 0.75rem;
      color: #8392a5;
      font-size: 0.74rem;
  }

  .contact-channel-copy {
      padding: 0.52rem 0.8rem;
      margin-top: 0.65rem;
      color: #cceeff;
      font: inherit;
      font-size: 0.78rem;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 28%);
      border-radius: 8px;
      transition: all 0.2s ease;
      cursor: pointer;
  }

  .contact-channel-copy:hover {
      color: #fff;
      background: rgb(0 170 255 / 18%);
      border-color: rgb(0 170 255 / 48%);
  }

  @media (max-width: 700px) {
      .contact-channel-modal-content {
          padding: 1.2rem;
          max-height: calc(100vh - 1.5rem);
      }

      .contact-channel-grid {
          grid-template-columns: 1fr;
      }

      .contact-channel-card p {
          min-height: auto;
      }

      .contact-channel-qr-frame {
          width: min(100%, 180px);
      }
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

  .modal-close-button {
      font-size: 2rem;
      color: #fff;
      background: transparent;
      border: none;
      cursor: pointer;
      line-height: 1;
  }

  .realtime-chart-backdrop {
      padding: 1rem;
      box-sizing: border-box;
  }

  .realtime-chart-modal-content {
      overflow-y: auto;
      padding: 1.35rem;
      width: min(920px, calc(100vw - 2rem));
      max-width: 920px;
      max-height: calc(100vh - 2rem);
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 12%, transparent), rgb(15 23 42 / 97%) 46%),
          rgb(15 23 42 / 96%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 38%, rgb(255 255 255 / 14%));
      border-radius: 10px;
      box-shadow: 0 24px 70px rgb(0 0 0 / 58%);
  }

  .realtime-chart-header {
      align-items: flex-start;
      margin-bottom: 1rem;
  }

  .realtime-chart-header h3 {
      margin: 0;
      font-size: 1.45rem;
      color: #fff;
      line-height: 1.2;
  }

  .realtime-chart-metrics {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.75rem;
      margin-bottom: 1rem;
  }

  .realtime-chart-metrics div {
      padding: 0.75rem;
      min-width: 0;
      background: rgb(255 255 255 / 4.5%);
      border: 1px solid rgb(255 255 255 / 9%);
      border-radius: 8px;
  }

  .realtime-chart-metrics span {
      display: block;
      margin-bottom: 0.35rem;
      font-size: 0.76rem;
      color: #94a3b8;
      line-height: 1.2;
  }

  .realtime-chart-metrics strong {
      display: block;
      overflow: hidden;
      min-width: 0;
      font-size: 1.05rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #f8fafc;
      line-height: 1.2;
  }

  .realtime-allocation-section {
      margin: -0.15rem 0 1rem;
  }

  .realtime-allocation-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.65rem;
  }

  .realtime-allocation-locked {
      padding: 0.78rem 0.9rem;
      margin: -0.15rem 0 1rem;
      font-size: 0.82rem;
      color: #94a3b8;
      background: rgb(255 255 255 / 3.5%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 20%, rgb(255 255 255 / 10%));
      border-radius: 8px;
      line-height: 1.4;
  }

  .realtime-allocation-item {
      position: relative;
      overflow: hidden;
      padding: 0.68rem 0.72rem;
      min-width: 0;
      background: rgb(255 255 255 / 3.5%);
      border: 1px solid color-mix(in srgb, var(--accent-color) 22%, rgb(255 255 255 / 10%));
      border-radius: 8px;
  }

  .realtime-allocation-item--take-profit {
      background:
          linear-gradient(135deg, rgb(251 191 36 / 16%), transparent 66%),
          rgb(255 255 255 / 4.5%);
      border-color: rgb(251 191 36 / 68%);
      box-shadow: inset 0 0 0 1px rgb(251 191 36 / 10%), 0 0 18px rgb(245 158 11 / 10%);
  }

  .realtime-allocation-item--take-profit::before {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
      height: 2px;
      background: linear-gradient(90deg, #f59e0b, #fcd34d 62%, transparent);
      content: '';
  }

  .realtime-allocation-heading {
      display: flex;
      align-items: center;
      min-width: 0;
      gap: 0.4rem;
  }

  .realtime-allocation-item span {
      display: block;
      flex: 1 1 auto;
      overflow: hidden;
      min-width: 0;
      font-size: 0.72rem;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #cbd5e1;
      line-height: 1.2;
  }

  .realtime-allocation-code {
      flex: 0 0 auto;
      font-size: 0.65rem;
      color: #94a3b8;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
  }

  .realtime-take-profit-badge {
      flex: 0 0 auto;
      padding: 0.12rem 0.34rem;
      font-size: 0.58rem;
      white-space: nowrap;
      color: #fde68a;
      background: rgb(245 158 11 / 18%);
      border: 1px solid rgb(251 191 36 / 42%);
      border-radius: 999px;
      line-height: 1.15;
      font-weight: 700;
  }

  .realtime-allocation-values {
      display: flex;
      justify-content: space-between;
      gap: 0.5rem;
      align-items: baseline;
      margin-top: 0.3rem;
      min-width: 0;
  }

  .realtime-allocation-item strong {
      display: block;
      font-size: 1rem;
      color: #f8fafc;
      line-height: 1.15;
      font-weight: 800;
  }

  .realtime-allocation-item em {
      flex: 0 0 auto;
      font-size: 0.82rem;
      line-height: 1.15;
      font-style: normal;
      font-weight: 700;
  }

  .realtime-allocation-item .realtime-take-profit-value {
      color: #fbbf24;
      text-shadow: 0 0 10px rgb(251 191 36 / 28%);
  }

  .realtime-chart-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.55rem;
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
      isolation: isolate;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      padding: 3px;
      border: 1px solid rgb(255 255 255 / 9%);
      border-radius: 8px;
      background: rgb(0 0 0 / 18%);
  }

  .realtime-chart-periods::before {
      position: absolute;
      z-index: -1;
      inset: 3px auto 3px 3px;
      box-sizing: border-box;
      width: calc((100% - 6px) / 3);
      border: 1px solid color-mix(in srgb, var(--accent-color) 42%, transparent);
      border-radius: 6px;
      background: color-mix(in srgb, var(--accent-color) 12%, transparent);
      box-shadow: inset 0 0 14px color-mix(in srgb, var(--accent-color) 8%, transparent);
      pointer-events: none;
      content: '';
      transition: transform 200ms ease-out;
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
      color: #cbd5e1;
      font: inherit;
      white-space: nowrap;
      border: 0;
      border-radius: 5px;
      background: transparent;
      cursor: pointer;
  }

  .realtime-chart-periods button {
      min-width: 3.25rem;
      color: #9fb0c2;
      font-size: 0.8125rem;
      font-weight: 600;
      transition: color 180ms ease, background-color 180ms ease;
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
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      color: #94a3b8;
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
      height: 320px;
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

  .strategy-observation-modal-content .modal-close-button {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      width: 30px;
      height: 30px;
      color: #94a3b8;
      background: rgb(15 23 42 / 68%);
      border: 0;
      border-radius: 9px;
      transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
  }

  .strategy-observation-modal-content .modal-close-button:hover {
      color: #e0f2fe;
      background: rgb(56 189 248 / 10%);
  }

  .strategy-observation-modal-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.72rem;
      align-items: start;
  }

  .strategy-observation-modal-item {
      --status-accent: #94a3b8;

      position: relative;
      overflow: hidden;
      padding: 0.62rem 0.68rem 0.68rem;
      min-width: 0;
      background: rgb(15 23 42 / 62%);
      border: 1px solid rgb(148 163 184 / 18%);
      border-radius: 8px;
      box-shadow: none;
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
      margin-bottom: 0.3rem;
      border-bottom: 1px solid color-mix(in srgb, var(--status-accent) 16%, transparent);
  }

  .strategy-observation-modal-top div {
      display: flex;
      gap: 0.5rem;
      align-items: center;
      min-width: 0;
  }

  .strategy-observation-modal-top strong {
      font-size: 1rem;
      color: #f8fafc;
      line-height: 1.2;
  }

  .strategy-observation-modal-top span {
      flex: 0 0 auto;
      padding: 0.16rem 0.46rem;
      font-size: 0.7rem;
      color: var(--status-accent);
      background: color-mix(in srgb, var(--status-accent) 10%, transparent);
      border: 1px solid color-mix(in srgb, var(--status-accent) 38%, transparent);
      border-radius: 999px;
      line-height: 1.2;
      box-shadow: 0 0 12px color-mix(in srgb, var(--status-accent) 12%, transparent);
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
      padding-top: 0.4rem;
      margin-top: 0.32rem;
      border-top: 1px solid rgb(148 163 184 / 12%);
  }

  .strategy-observation-modal-top + .strategy-observation-section {
      padding-top: 0;
      margin-top: 0;
      border-top: 0;
  }

  .strategy-observation-metric-grid {
      display: grid;
      gap: 0.34rem;
  }

  .strategy-observation-analysis-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .strategy-observation-temperature-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .strategy-observation-metric,
  .strategy-observation-temperature {
      position: relative;
      padding: 0.3rem 0.42rem;
      min-width: 0;
      background: linear-gradient(145deg, rgb(51 65 85 / 36%), rgb(15 23 42 / 42%));
      border: 1px solid rgb(148 163 184 / 11%);
      border-radius: 8px;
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
      margin-top: 0.17rem;
      font-size: 0.86rem;
      overflow-wrap: anywhere;
      color: #f8fafc;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
  }

  .strategy-observation-analysis-grid .strategy-observation-metric:nth-child(-n + 2) > strong {
      color: #fda4af;
  }

  .strategy-observation-analysis-grid .strategy-observation-metric:nth-child(6) > strong {
      color: #5eead4;
  }

  .strategy-observation-temperature-label {
      display: flex;
      justify-content: space-between;
      gap: 0.45rem;
      align-items: center;
  }

  .strategy-observation-temperature-label strong {
      font-size: 0.88rem;
      text-align: right;
      overflow-wrap: anywhere;
      color: #f8fafc;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
  }

  .strategy-observation-temperature:nth-child(1) {
      --temperature-accent: #38bdf8;
  }

  .strategy-observation-temperature:nth-child(2) {
      --temperature-accent: #2dd4bf;
  }

  .strategy-observation-temperature:nth-child(3) {
      --temperature-accent: #fb7185;
  }

  .strategy-observation-temperature {
      background:
          linear-gradient(135deg, color-mix(in srgb, var(--temperature-accent) 9%, transparent), transparent 70%),
          rgb(30 41 59 / 38%);
      border-color: color-mix(in srgb, var(--temperature-accent) 18%, #334155);
      border-radius: 6px;
  }

  .strategy-observation-temperature .strategy-observation-temperature-label strong {
      color: color-mix(in srgb, var(--temperature-accent) 78%, #fff);
  }

  .strategy-observation-help {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      padding: 0;
      width: 12px;
      height: 12px;
      font: inherit;
      font-size: 9px;
      color: #a8c4df;
      background: rgb(15 23 42 / 78%);
      border: 1px solid rgb(125 211 252 / 38%);
      border-radius: 50%;
      cursor: help;
      line-height: 1;
      font-weight: 800;
      flex: 0 0 auto;
      transition: color 0.18s ease, border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
  }

  .strategy-observation-help:hover,
  .strategy-observation-help:focus-visible,
  .strategy-observation-help[aria-expanded='true'] {
      color: #93c5fd;
      background: rgb(56 189 248 / 12%);
      border-color: #60a5fa;
      outline: none;
      box-shadow: 0 0 8px rgb(96 165 250 / 34%);
  }

  .strategy-observation-tooltip {
      position: fixed;
      z-index: 5000;
      box-sizing: border-box;
      padding: 2.05rem 0.86rem 0.78rem;
      width: 320px;
      max-width: calc(100vw - 24px);
      font-size: 0.78rem;
      text-align: left;
      white-space: pre-line;
      color: #d9e5f3;
      background:
          radial-gradient(circle at 0% 0%, rgb(56 189 248 / 13%), transparent 38%),
          rgb(10 18 32 / 98%);
      border: 1px solid rgb(125 211 252 / 38%);
      border-radius: 11px;
      box-shadow: 0 18px 46px rgb(0 0 0 / 52%), 0 0 22px rgb(56 189 248 / 12%);
      line-height: 1.65;
      pointer-events: none;
      backdrop-filter: blur(12px);
  }

  .strategy-observation-tooltip::before {
      position: absolute;
      top: 0.62rem;
      left: 0.86rem;
      padding: 0.14rem 0.42rem;
      font-size: 0.64rem;
      color: #7dd3fc;
      background: rgb(14 165 233 / 10%);
      border: 1px solid rgb(56 189 248 / 18%);
      border-radius: 999px;
      content: '指标说明';
      letter-spacing: 0.06em;
      line-height: 1.2;
      font-weight: 700;
  }

  .strategy-observation-tooltip--top {
      transform: translate(-50%, -100%);
  }

  .strategy-observation-tooltip--bottom {
      transform: translate(-50%, 0);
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

  .notification-modal-content {
      overflow: visible;
      padding: 2rem;
      width: min(520px, calc(100vw - 2rem));
      max-width: 520px;
      background: rgb(30 30 30 / 96%);
      box-sizing: border-box;
  }

  .notification-loading {
      padding: 2rem 0;
      text-align: center;
      color: #b0c4de;
  }

  .notification-intro-modal-content {
      padding: 2rem;
      width: min(460px, calc(100vw - 2rem));
      background: rgb(30 30 30 / 96%);
      box-sizing: border-box;
  }

  .notification-intro-body {
      text-align: left;
  }

  .notification-intro-body p {
      margin: 0 0 0.85rem;
      font-size: 0.92rem;
      color: #dce8f5;
      line-height: 1.75;
  }

  .notification-intro-vip {
      padding: 0.85rem 0.95rem;
      margin: 1rem 0 1.25rem;
      font-size: 0.86rem;
      color: #bde9ff;
      line-height: 1.65;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 28%);
      border-radius: 8px;
  }

  .notification-intro-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
  }

  .notification-intro-secondary,
  .notification-intro-primary {
      padding: 0.75rem 1rem;
      font-size: 0.9rem;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
  }

  .notification-intro-secondary {
      color: #dce8f5;
      background: rgb(255 255 255 / 7%);
      border: 1px solid rgb(255 255 255 / 16%);
  }

  .notification-intro-primary {
      color: #e8fffd;
      background: linear-gradient(90deg, rgb(56 189 248 / 9%), transparent);
      border: 1px solid rgb(56 189 248 / 72%);
      box-shadow: 0 0 0 1px rgb(56 189 248 / 12%), 0 0 16px rgb(56 189 248 / 10%);
  }

  .notification-intro-secondary:hover,
  .notification-intro-primary:hover {
      transform: translateY(-1px);
  }

  .notification-intro-secondary:hover {
      background: rgb(255 255 255 / 11%);
      border-color: rgb(255 255 255 / 24%);
  }

  .notification-intro-primary:hover {
      background: linear-gradient(90deg, rgb(56 189 248 / 14%), transparent);
      border-color: #38bdf8;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 20%), 0 0 22px rgb(56 189 248 / 18%);
  }

  .notification-field {
      display: grid;
      margin-bottom: 1.2rem;
      font-size: 0.8rem;
      color: #e0e0e0;
      gap: 0.5rem;
  }

  .notification-field input {
      padding: 0.75rem 0.85rem;
      width: 100%;
      color: #fff;
      background: rgb(255 255 255 / 7%);
      border: 1px solid rgb(255 255 255 / 18%);
      border-radius: 8px;
      outline: none;
      box-sizing: border-box;
  }

  .notification-field input:focus {
      border-color: #0af;
  }

  .notification-channel-tip {
      margin: -0.35rem 0 1.2rem;
      font-size: 0.78rem;
      color: #8392a5;
      line-height: 1.5;
  }

  .notification-test-row {
      display: grid;
      grid-template-columns: auto 1fr;
      align-items: center;
      gap: 0.65rem;
      margin: -0.35rem 0 1.2rem;
      font-size: 0.76rem;
      color: #8392a5;
      line-height: 1.45;
  }

  .notification-test-button {
      padding: 0.55rem 0.75rem;
      font-size: 0.8rem;
      white-space: nowrap;
      color: #bde9ff;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 28%);
      border-radius: 8px;
      box-sizing: border-box;
      font-weight: 700;
      cursor: pointer;
  }

  .notification-test-button:hover:not(:disabled) {
      color: #fff;
      background: rgb(0 170 255 / 16%);
  }

  .notification-test-button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
  }

  .notification-guide-trigger {
      padding: 0.75rem 0.9rem;
      margin-bottom: 1.25rem;
      width: 100%;
      font-size: 0.85rem;
      text-align: left;
      color: #bde9ff;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 28%);
      border-radius: 8px;
      box-sizing: border-box;
      cursor: pointer;
  }

  .notification-guide-trigger:hover {
      color: #fff;
      background: rgb(0 170 255 / 16%);
  }

  .notification-guide-modal-content {
      overflow-y: auto;
      padding: 2rem;
      width: min(880px, calc(100vw - 2rem));
      max-height: calc(100vh - 4rem);
      background: rgb(30 30 30 / 97%);
  }

  .notification-guide {
      padding: 1rem;
      color: #b0c4de;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 10px;
  }

  .notification-guide h4 {
      margin: 0 0 0.8rem;
      font-size: 0.95rem;
      color: #fff;
  }

  .notification-guide-item + .notification-guide-item {
      padding-top: 0.85rem;
      margin-top: 0.85rem;
      border-top: 1px solid rgb(255 255 255 / 9%);
  }

  .notification-guide-item {
      display: grid;
      gap: 0.75rem;
  }

  .notification-guide-item strong {
      display: block;
      margin-bottom: 0.35rem;
      font-size: 0.85rem;
      color: #dce8f5;
  }

  .notification-guide-item p {
      margin: 0;
      font-size: 0.78rem;
      line-height: 1.65;
  }

  .notification-guide-gallery {
      display: grid;
      gap: 0.55rem;
  }

  .notification-guide-gallery button {
      display: block;
      overflow: hidden;
      padding: 0;
      cursor: zoom-in;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 16%);
      border-radius: 8px;
  }

  .wechat-guide-gallery {
      grid-template-columns: repeat(6, max-content);
      overflow-x: auto;
      padding-bottom: 0.15rem;
  }

  .bark-guide-gallery {
      grid-template-columns: max-content;
      justify-content: start;
  }

  .bark-guide-gallery button {
      width: max-content;
      background: transparent;
  }

  .wechat-guide-gallery button {
      width: max-content;
      background: transparent;
  }

  .notification-guide-gallery img {
      display: block;
      width: auto;
      height: 130px;
      max-height: 130px;
      object-fit: contain;
      object-position: center;
      background: #fff;
      cursor: zoom-in;
      transition: transform 0.2s ease, border-color 0.2s ease;
  }

  .notification-guide-gallery button:hover {
      border-color: rgb(0 170 255 / 55%);
  }

  .notification-guide-gallery button:hover img {
      transform: scale(1.02);
  }

  .bark-guide-gallery img {
      background: transparent;
  }

  .bark-guide-gallery button:hover img {
      transform: none;
  }

  .notification-image-viewer-backdrop {
      z-index: 1300;
  }

  .notification-image-viewer {
      position: relative;
      display: grid;
      padding: 1.25rem;
      width: min(1100px, calc(100vw - 2rem));
      height: min(760px, calc(100vh - 2rem));
      background: rgb(12 16 22 / 96%);
      border: 1px solid rgb(255 255 255 / 14%);
      border-radius: 14px;
      box-shadow: 0 20px 60px rgb(0 0 0 / 55%);
      grid-template-rows: minmax(0, 1fr) auto;
  }

  .image-viewer-stage {
      position: relative;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 0;
  }

  .image-viewer-stage img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      min-height: 0;
      background: #fff;
      border-radius: 10px;
  }

  .image-viewer-close,
  .image-viewer-nav {
      position: absolute;
      z-index: 2;
      display: flex;
      justify-content: center;
      align-items: center;
      color: #fff;
      background: rgb(0 0 0 / 48%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 999px;
      cursor: pointer;
      backdrop-filter: blur(6px);
  }

  .image-viewer-close {
      top: 0.9rem;
      right: 0.9rem;
      z-index: 3;
      width: 36px;
      height: 36px;
      font-size: 1.5rem;
      line-height: 1;
  }

  .image-viewer-nav {
      top: 50%;
      padding: 0;
      width: 52px;
      height: 52px;
      font-size: 0;
      color: #111;
      background: transparent;
      border: 0;
      border-radius: 0;
      box-shadow: none;
      line-height: 1;
      transform: translateY(-50%);
  }

  .image-viewer-nav::before {
      display: block;
      font-size: 4rem;
      font-weight: 700;
      line-height: 1;
      text-shadow: 0 1px 2px rgb(255 255 255 / 80%), 0 0 8px rgb(255 255 255 / 45%);
  }

  .image-viewer-prev::before {
      content: '\2039';
  }

  .image-viewer-next::before {
      content: '\203A';
  }

  .image-viewer-prev {
      left: 1.75rem;
  }

  .image-viewer-next {
      right: 1.75rem;
  }

  .image-viewer-caption {
      padding-top: 0.9rem;
      font-size: 0.9rem;
      text-align: center;
      color: #dce8f5;
  }

  .notification-options {
      display: grid;
      overflow: visible;
      margin: 1.5rem 0;
      box-sizing: border-box;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.6rem;
  }

  .notification-option {
      position: relative;
      display: flex;
      justify-content: flex-start;
      align-items: center;
      padding: 0.65rem 0.75rem;
      width: 100%;
      min-height: 42px;
      font-size: 0.82rem;
      color: #dce8f5;
      background: rgb(255 255 255 / 6%);
      border-radius: 8px;
      gap: 0.35rem;
      box-sizing: border-box;
      cursor: pointer;
  }

  .notification-option input {
      flex: 0 0 auto;
      margin: 0;
  }

  .notification-option-title {
      flex: 1;
      white-space: nowrap;
  }

  .notification-option-popover {
      position: absolute;
      bottom: calc(100% + 10px);
      left: 50%;
      z-index: 20;
      display: grid;
      padding: 0.8rem 0.9rem;
      width: min(310px, calc(100vw - 3rem));
      text-align: left;
      color: #dce8f5;
      background: rgb(12 18 28 / 96%);
      border: 1px solid rgb(0 170 255 / 35%);
      border-radius: 10px;
      opacity: 0;
      box-shadow: 0 12px 28px rgb(0 0 0 / 38%);
      transition: opacity 0.18s ease, transform 0.18s ease;
      gap: 0.45rem;
      box-sizing: border-box;
      pointer-events: none;
      transform: translate(-50%, 6px);
  }

  .notification-option-popover::after {
      position: absolute;
      bottom: -6px;
      left: 50%;
      width: 10px;
      height: 10px;
      background: rgb(12 18 28 / 96%);
      content: '';
      border-right: 1px solid rgb(0 170 255 / 35%);
      border-bottom: 1px solid rgb(0 170 255 / 35%);
      transform: translateX(-50%) rotate(45deg);
  }

  .notification-option-popover strong {
      font-size: 0.86rem;
      color: #fff;
  }

  .notification-option-popover span,
  .notification-option-popover em {
      font-size: 0.76rem;
      line-height: 1.55;
  }

  .notification-option-popover b {
      color: #8fd8ff;
      font-weight: 700;
  }

  .notification-option-popover em {
      color: #b9c9dc;
      font-style: normal;
  }

  .notification-option:hover .notification-option-popover,
  .notification-option:focus-within .notification-option-popover {
      opacity: 1;
      transform: translate(-50%, 0);
  }

  .notification-save-button {
      padding: 0 16px;
      margin-top: 0;
      width: 100%;
      min-height: 44px;
      color: #e8fffd;
      background: linear-gradient(90deg, rgb(56 189 248 / 9%), transparent);
      border: 1px solid rgb(56 189 248 / 72%);
      border-radius: 7px;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 12%), 0 0 16px rgb(56 189 248 / 10%);
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
      font-weight: 700;
      cursor: pointer;
  }

  .notification-save-button:hover:not(:disabled) {
      background: linear-gradient(90deg, rgb(56 189 248 / 14%), transparent);
      border-color: #38bdf8;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 20%), 0 0 22px rgb(56 189 248 / 18%);
      transform: translateY(-1px);
  }

  .notification-save-button:disabled {
      cursor: wait;
      opacity: 0.65;
  }

  @media (width <= 576px) {
      .notification-test-row {
          grid-template-columns: 1fr;
      }

      .notification-test-button {
          width: 100%;
      }
  }

  .vip-modal-content {
      max-width: 450px;

      /* 弹窗可以小一些 */
      text-align: center;
  }

  .vip-modal-content .modal-body p {
      margin-bottom: 1rem;
      color: #e0e0e0;
      line-height: 1.7;
  }

  /* 微信ID的展示框样式 */
  .wechat-box {
      padding: 0.8rem 1rem;
      margin: 1.5rem auto;

      /* 让用户可以轻松选中并复制 */
      width: fit-content;
      font-size: 1.2rem;
      color: #fff;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 30%);
      border-radius: 8px;
      font-weight: bold;
      letter-spacing: 1px;
      user-select: all;
  }

  /* 弹窗按钮样式 */
  .vip-modal-button {
      padding: 0 16px;
      margin-top: 1rem;
      width: 100%;
      min-height: 44px;
      font-size: 0.95rem;
      color: #e8fffd;
      background: linear-gradient(90deg, rgb(56 189 248 / 9%), transparent);
      border: 1px solid rgb(56 189 248 / 72%);
      border-radius: 7px;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 12%), 0 0 16px rgb(56 189 248 / 10%);
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
      font-weight: 700;
      cursor: pointer;
  }

  .vip-modal-button:hover {
      background: linear-gradient(90deg, rgb(56 189 248 / 14%), transparent);
      border-color: #38bdf8;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 20%), 0 0 22px rgb(56 189 248 / 18%);
      transform: translateY(-1px);
  }

  .vip-modal-desc {
      margin-bottom: 1.5rem !important;
      font-size: 1rem;
      color: #e0e0e0;

      /* 增加与价格标签的间距 */
  }

  /* 新增：价格标签样式 */
  .price-tag {
      padding: 0.75rem;
      margin: 0 auto 1.5rem;
      width: fit-content;
      font-size: 0.9rem;
      color: #e0e0e0;
      background-color: rgb(255 215 0 / 10%);

      /* 淡金色背景 */
      border: 1px solid rgb(255 215 0 / 40%);

      /* 金色边框 */
      border-radius: 8px;
  }

  /* 新增：联系提示文本样式 */
  .contact-prompt {
      /* 使用次要文本颜色 */
      margin-bottom: 0.8rem !important;
      font-size: 0.9rem;
      color: #b0c4de;

      /* 减小与微信框的间距 */
  }

  /* ------------------------------------------- */

  /* ======== 新增：会员充值弹窗样式 ======== */

  /* ------------------------------------------- */


  .recharge-desc {
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
      color: #b0c4de;
  }

  .recharge-form {
      padding: 1rem;
      margin-bottom: 1.5rem;
      background: rgb(0 0 0 / 20%);
      border-radius: 10px;
  }

  .form-label {
      display: block;
      margin-bottom: 0.45rem;
      font-size: 1rem;
      color: #e0e0e0;
  }

  .number-input-group {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 1rem;
  }

  .week-input {
      width: 60px;
      font-size: 1.5rem;
      text-align: center;
      color: #fff;
      background: transparent;
      border: none;
      border-bottom: 2px solid #0af;
      font-weight: bold;
  }

  /* 去掉输入框的小箭头 */
  .week-input::-webkit-inner-spin-button,
  .week-input::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
  }

  .control-btn {
      display: flex;
      justify-content: center;
      align-items: center;
      width: 32px;
      height: 32px;
      font-size: 1.2rem;
      color: #fff;
      background: rgb(255 255 255 / 10%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 50%;
      transition: all 0.2s;
      cursor: pointer;
  }

  .control-btn:hover:not(:disabled) {
      background: #0af;
      border-color: #0af;
  }

  .control-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
  }

  .amount-display {
      margin-bottom: 2rem;
      font-size: 1.2rem;
  }

  .amount-display .label {
      margin-right: 0.5rem;
      color: #e0e0e0;
  }

  .amount-display .price {
      font-size: 1.8rem;
      color: #ffd700;
      font-weight: bold;
  }

  .ali-pay-btn {
      padding: 0.8rem;

      /* 支付宝蓝 */
      margin-top: 0;
      width: 100%;
      font-size: 1.1rem;
      color: #fff;
      background: #1677ff;
      border: none;
      border-radius: 8px;
      transition: transform 0.2s;
      font-weight: bold;
      cursor: pointer;
  }

  .ali-pay-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      background: #4096ff;
      box-shadow: 0 4px 12px rgb(22 119 255 / 40%);
  }

  .ali-pay-btn:disabled {
      background: #4a5568;
      cursor: wait;
  }

  .qr-code-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      animation: fadeInUp 0.3s ease-out;
  }

  .qr-img-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 10px;
      margin: 10px 0;
      width: 180px;
      height: 180px;
      background: #fff;
      border-radius: 8px;
  }

  .qr-img-wrapper img {
      width: 100%;
      height: 100%;
      object-fit: contain;
  }

  .scan-tip {
      margin-bottom: 0.5rem;
      color: #0af;
      font-weight: bold;
  }

  .expire-tip {
      margin-bottom: 1rem;
      font-size: 0.8rem;
      color: #8392a5;
  }

  .text-btn {
      font-size: 0.9rem;
      text-decoration: underline;
      color: #b0c4de;
      background: none;
      border: none;
      cursor: pointer;
  }

  .text-btn:hover {
      color: #fff;
  }

  /* ... 之后的响应式和其他样式都保持您原来的版本 ... */
  .welcome-modal-content {
      max-width: 600px;

      /* 可以比图表弹窗窄一些 */
  }

  .welcome-modal-body {
      text-align: left;
      line-height: 1.8;
      color: #e0e0e0;
  }

  .welcome-modal-body h4 {
      margin-top: 1.5rem;
      margin-bottom: 0.8rem;
      font-size: 1.1rem;
      color: #0af;
  }

  .welcome-modal-body ul {
      list-style-type: none;
      padding-left: 1rem;
  }

  .welcome-modal-body li {
      position: relative;
      padding-left: 1.5rem;
      margin-bottom: 0.7rem;
  }

  .welcome-modal-body li::before {
      position: absolute;
      top: 2px;
      left: 0;
      color: #28a745;
      content: '✓';
      font-weight: bold;
  }

  .welcome-modal-body p:last-of-type {
      margin-top: 1.5rem;
      text-align: center;
      color: #fff;
      font-weight: 500;
  }

  .welcome-modal-button {
      display: block;
      padding: 0 16px;
      margin: 1.5rem auto 0;
      width: 50%;
      min-height: 44px;
      font-size: 0.95rem;
      color: #e8fffd;
      background: linear-gradient(90deg, rgb(56 189 248 / 9%), transparent);
      border: 1px solid rgb(56 189 248 / 72%);
      border-radius: 7px;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 12%), 0 0 16px rgb(56 189 248 / 10%);
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
      font-weight: 700;
      cursor: pointer;
  }

  .welcome-modal-button:hover {
      background: linear-gradient(90deg, rgb(56 189 248 / 14%), transparent);
      border-color: #38bdf8;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 20%), 0 0 22px rgb(56 189 248 / 18%);
      transform: translateY(-1px);
  }

  .welcome-modal-body .highlight-box {
      padding: 1rem;
      margin: 1.5rem 0;
      text-align: center;
      color: #fff;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 30%);
      border-radius: 8px;
      line-height: 1.6;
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

      .strategy-observation-analysis-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
      }

      .strategy-observation-temperature-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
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
          display: -webkit-box;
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

      .echart-container {
          height: 350px;
      }

      .user-profile-bar {
          flex-direction: column;
          gap: 1rem;
          padding: 1rem;
      }

      .password-modal-content {
          padding: 1.5rem;
      }

      .password-modal-content .modal-header {
          margin-bottom: 1.5rem;
      }

      .password-modal-content .modal-header h3 {
          font-size: 1.15rem;
      }

      .password-modal-content .form-group {
          margin-bottom: 1.5rem;
      }

      .password-modal-content .submit-btn {
          margin-top: 0.5rem;
      }
  }

  @media (max-width: 576px) {
      .home-page-wrapper {
          padding: 0.8rem 0.8rem 2rem;
      }

      .wechat-guide-gallery {
          grid-template-columns: repeat(6, max-content);
      }

      .notification-guide-gallery img {
          height: 130px;
          max-height: 130px;
      }

      .notification-modal-content {
          overflow-x: hidden;
          overflow-y: auto;
          padding: 1.35rem 1rem;
          width: calc(100vw - 1.5rem);
          max-height: calc(100vh - 1.5rem);
      }

      .notification-options {
          grid-template-columns: 1fr;
      }

      .notification-option {
          display: grid;
          grid-template-columns: auto 1fr;
          column-gap: 0.5rem;
          row-gap: 0.55rem;
          align-items: center;
          min-width: 0;
      }

      .notification-option-title {
          min-width: 0;
      }

      .notification-option-popover {
          position: static;
          display: none;
          padding: 0.75rem 0.8rem;
          margin-top: 0.2rem;
          width: 100%;
          max-width: none;
          opacity: 1;
          transition: none;
          grid-column: 1 / -1;
          pointer-events: auto;
          transform: none;
      }

      .notification-option-popover::after {
          display: none;
      }

      .notification-option:hover .notification-option-popover,
      .notification-option:focus-within .notification-option-popover {
          display: grid;
          transform: none;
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

      .strategy-observation-analysis-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      }

      .strategy-observation-temperature-grid {
          grid-template-columns: 1fr;
      }

      .realtime-chart-metrics {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.55rem;
      }

      .realtime-allocation-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.55rem;
      }

      .realtime-large-chart {
          padding: 0.75rem 0.75rem 0.6rem;
      }

      .realtime-large-chart svg,
      .realtime-history-chart {
          height: 230px;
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

      .welcome-modal-button {
          width: 100%;
      }

      .welcome-modal-body ul {
          padding-left: 0.5rem;
      }

      .welcome-modal-body li {
          font-size: 0.9rem;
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

  /* 套餐选择网格 */
  .plans-grid {
      display: flex;
      justify-content: center; /* 居中 */
      margin-bottom: 20px;
  }

  /* 针对最后两个大套餐，让它们在小屏下占据更多空间，或者直接流式布局 */

  /* 这里我们为了简单，用 flex wrap 或者保持 grid */

  /* .plans-grid {
                                                                                          display: flex;
                                                                                          flex-wrap: wrap;
                                                                                          justify-content: space-between;
                                                                                      } */

  .plan-item {
      position: relative;
      padding: 10px 5px;
      margin-bottom: 10px;
      width: 100%; /* 或者设置一个固定宽度，比如 280px */
      max-width: 300px;
      text-align: center;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 10px;
      transition: all 0.3s ease;
      cursor: pointer;
  }

  .plan-item:hover {
      background: rgb(255 255 255 / 10%);
  }

  /* 选中状态 */
  .plan-item.active {
      background: rgb(255 215 0 / 15%);
      border-color: #ffd700;
      box-shadow: 0 0 10px rgb(255 215 0 / 20%);
  }

  /* 推荐样式 */
  .plan-item.recommend {
      border-color: #ff4081;
  }

  .plan-item.recommend.active {
      background: rgb(255 64 129 / 15%);
      box-shadow: 0 0 10px rgb(255 64 129 / 30%);
  }

  /* 标签 */
  .plan-tag {
      position: absolute;
      top: -8px;
      right: -5px;
      padding: 2px 6px;
      font-size: 0.7rem;
      color: white;
      background: #ff4081;
      border-radius: 4px;
      transform: scale(0.9);
  }

  .plan-item.active .plan-tag {
      background: #ff4081;
  }

  .plan-item.active.active .plan-tag {
      color: #000;

      /* 如果选中了非推荐的但有tag的 */
      background: #ffd700;
  }

  .plan-item.recommend .plan-tag {
      background: #ff4081;
  }

  .plan-name {
      margin-bottom: 5px;
      font-size: 0.9rem;
      color: #e0e0e0;
  }

  .plan-price {
      margin-bottom: 5px;
      color: #ffd700;
  }

  .plan-price .currency {
      font-size: 0.8rem;
  }

  .plan-price .num {
      font-size: 1.4rem;
      font-weight: bold;
  }

  .plan-duration {
      font-size: 0.8rem;
      color: #8392a5;
  }

  /* 调整原来的样式 */
  .recharge-modal-content {
      --account-modal-width: 480px;
  }

  /* 头部简明信息 */
  .recharge-header {
      margin-bottom: 2rem;
      text-align: center;
  }

  .recharge-title {
      margin-bottom: 0.5rem;
      font-size: 1.1rem;
      color: #e0e0e0;
  }

  .plan-name-highlight {
      margin: 0 4px;
      font-size: 1.2rem;
      color: #0af;
      font-weight: bold;
  }

  .price-highlight {
      margin-left: 5px;
      font-size: 1.5rem;
      color: #ffd700;
      font-weight: bold;
  }

  /* 加载状态容器 */
  .loading-state {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 200px; /* 占位高度，防止弹窗忽大忽小 */
      color: #8392a5;
      flex-direction: column;
  }

  /* 一个简单的纯CSS旋转加载圈 */
  .spinner {
      margin-bottom: 1rem;
      width: 40px;
      height: 40px;
      border: 3px solid rgb(255 255 255 / 10%);
      border-top-color: #0af;
      border-radius: 50%;
      animation: spin 1s ease-in-out infinite;
  }

  @keyframes spin {
      to {
          transform: rotate(360deg);
      }
  }

  @media (max-width: 576px) {
      .plans-grid {
          /* 移动端强制：一行2个 */
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
      }

      /* 让最后一个（2年卡）在手机上占满一行，显得霸气 */

      /* .plan-item:last-child {
                                                                                                                                                                                  width: 100%;
                                                                                                                                                                                  display: flex;
                                                                                                                                                                                  justify-content: space-between;
                                                                                                                                                                                  align-items: center;
                                                                                                                                                                                  padding: 0 20px;
                                                                                                                                                                                  height: 60px;
                                                                                                                                                                              } */
      .recharge-modal-content {
          padding: 1.5rem 1rem;
      }

      .contact-channel-backdrop {
          justify-content: center;
          align-items: center;
          padding: 0.75rem;
      }

      .modal-content.contact-channel-modal-content {
          padding: 1.2rem;
          margin: auto;
          width: min(100%, 360px);
          max-height: calc(100dvh - 1.5rem);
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

  .realtime-six-card .realtime-card-value strong {
      margin-top: 0.4rem;
      font-size: 1.65rem;
      font-weight: 650;
      letter-spacing: -0.035em;
  }

  .realtime-six-card .realtime-card-chart {
      margin-bottom: 0.42rem;
      height: 46px;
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
      font-size: 0.68rem;
  }

  .realtime-six-card .realtime-return-grid strong {
      font-size: 0.78rem;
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
          font-size: 1.4rem;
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
          flex-direction: column;
          justify-content: center;
          gap: 20px;
          padding: 12px 0;
          min-height: clamp(937px, 100dvh, 1271px);
          box-sizing: border-box;
          width: 1194px;
          max-width: 100%;
          flex-shrink: 0;
      }

      .home-page-wrapper .home-masthead,
      .home-page-wrapper .status-overview-strip,
      .home-page-wrapper .realtime-nav-panel,
      .home-page-wrapper .home-tools-section,
      .home-page-wrapper .user-actions-footer {
          flex-shrink: 0;
          width: 100%;
          margin: 0;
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
  /* 首页账号弹窗沿用「关注与交流」的视觉样式。 */
  .account-modal-backdrop {
      inset: 0;
      padding: 1rem;
      height: auto;
      box-sizing: border-box;
      overscroll-behavior: none;
  }

  .modal-content.account-modal-content {
      position: relative;
      overflow-y: auto;
      padding: 1.25rem;
      width: min(var(--account-modal-width, 440px), 100%);
      max-width: var(--account-modal-width, 440px);
      max-height: min(calc(100dvh - 2rem), 880px);
      text-align: left;
      font-size: 0.82rem;
      color: #dce8f5;
      background:
          radial-gradient(circle at 12% 8%, rgb(7 193 96 / 16%), transparent 32%),
          radial-gradient(circle at 88% 18%, rgb(0 170 255 / 15%), transparent 32%),
          #171a20;
      border: 1px solid rgb(255 255 255 / 14%);
      border-radius: 15px;
      box-shadow: 0 20px 60px rgb(0 0 0 / 45%);
      box-sizing: border-box;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      scrollbar-color: rgb(148 163 184 / 42%) transparent;
      -webkit-overflow-scrolling: touch;
  }

  .account-modal-content.notification-modal-content {
      --account-modal-width: 520px;
  }

  .account-modal-content.notification-guide-modal-content {
      --account-modal-width: 880px;
  }

  .account-modal-content .account-modal-header {
      position: sticky;
      top: -1.25rem;
      z-index: 5;
      align-items: center;
      padding: 0.85rem 1.25rem;
      margin: -1.25rem -1.25rem 1rem;
      text-align: left;
      background: linear-gradient(180deg, rgb(19 33 45 / 99%), rgb(18 31 43 / 97%));
      border-bottom: 1px solid rgb(148 163 184 / 12%);
      backdrop-filter: blur(14px);
  }

  .account-modal-content .account-modal-header h3 {
      margin: 0;
      font-size: 1.05rem;
      color: #f1f5f9;
      line-height: 1.35;
  }

  .account-modal-content .modal-close-button {
      display: grid;
      padding: 0;
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      place-items: center;
      font-size: 1.35rem;
      line-height: 1;
      color: #aab8c9;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 8px;
      cursor: pointer;
  }

  .account-modal-content .modal-close-button:hover:not(:disabled) {
      color: #fff;
      background: rgb(255 255 255 / 7%);
      border-color: rgb(148 163 184 / 16%);
  }

  .account-modal-intro,
  .account-modal-content .contact-channel-intro,
  .account-modal-content .notification-intro-body p {
      margin: 0 0 1rem;
      font-size: 0.82rem;
      color: #aab8c9;
      line-height: 1.65;
  }

  .account-modal-content .form-group {
      margin-bottom: 0.9rem;
  }

  .account-modal-content .input-label {
      display: block;
      margin-bottom: 0.4rem;
      font-size: 0.8rem;
      color: #b6c5d6;
  }

  .account-modal-content .input-field,
  .account-modal-content .notification-field input {
      padding: 0.6rem 0.75rem;
      width: 100%;
      min-height: 40px;
      font: inherit;
      font-size: 0.82rem;
      color: #f1f5f9;
      background: rgb(7 12 20 / 56%);
      border: 1px solid rgb(148 163 184 / 22%);
      border-radius: 10px;
      outline: none;
      box-sizing: border-box;
  }

  .account-modal-content .input-field:focus,
  .account-modal-content .notification-field input:focus {
      border-color: rgb(56 189 248 / 65%);
      box-shadow: 0 0 0 3px rgb(56 189 248 / 9%);
  }

  .account-modal-content .notification-option,
  .account-modal-content .recharge-header,
  .account-modal-content .payment-area {
      padding: 1rem;
      background: rgb(7 12 20 / 56%);
      border: 1px solid rgb(148 163 184 / 16%);
      border-radius: 14px;
  }

  .account-modal-content .notification-option {
      padding: 0.6rem 0.65rem;
      min-height: 38px;
      font-size: 0.8rem;
      border-radius: 10px;
  }

  .account-modal-content .notification-option:has(input:checked) {
      background: rgb(0 170 255 / 9%);
      border-color: rgb(0 170 255 / 32%);
  }

  .account-modal-content .notification-option input {
      accent-color: #38bdf8;
  }

  .account-modal-content .submit-btn,
  .account-modal-content .notification-intro-primary,
  .account-modal-content .notification-intro-secondary {
      padding: 0.6rem 0.85rem;
      min-height: 40px;
      font: inherit;
      font-size: 0.82rem;
      color: #cceeff;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 32%);
      border-radius: 10px;
      box-shadow: none;
      font-weight: 600;
      cursor: pointer;
  }

  .account-modal-content .submit-btn {
      margin-top: 0.5rem;
      width: 100%;
  }

  .account-modal-content .notification-intro-secondary {
      color: #b6c5d6;
      background: rgb(255 255 255 / 4%);
      border-color: rgb(148 163 184 / 20%);
  }

  .account-modal-content .submit-btn:hover:not(:disabled),
  .account-modal-content .notification-intro-primary:hover:not(:disabled) {
      color: #fff;
      background: rgb(0 170 255 / 18%);
      border-color: rgb(0 170 255 / 48%);
      box-shadow: none;
      transform: none;
  }

  .account-modal-content button:disabled {
      cursor: wait;
      opacity: 0.55;
  }

  .account-modal-content button:focus-visible {
      outline: 2px solid #38bdf8;
      outline-offset: 3px;
  }

  .account-modal-content .recharge-header {
      margin-bottom: 1rem;
      text-align: left;
      border-color: rgb(7 193 96 / 28%);
  }

  .account-modal-content .recharge-title {
      margin: 0 0 0.5rem;
      font-size: 0.82rem;
      color: #aab8c9;
  }

  .account-modal-content .plan-name-highlight {
      font-size: 0.9rem;
      color: #e8f0f7;
  }

  .account-modal-content .recharge-price {
      margin: 0;
      font-size: 0.82rem;
      color: #aab8c9;
  }

  .account-modal-content .price-highlight {
      font-size: 1.4rem;
      color: #79dcc6;
  }

  .account-modal-content .payment-area {
      text-align: center;
      border-color: rgb(0 170 255 / 28%);
  }

  .account-modal-content .qr-img-wrapper {
      margin: 0.8rem 0;
      width: min(190px, 100%);
      height: auto;
      aspect-ratio: 1;
      border-radius: 14px;
      box-sizing: border-box;
      box-shadow: 0 12px 28px rgb(0 0 0 / 28%);
  }

  .account-modal-content.contact-channel-modal-content {
      --account-modal-width: 700px;
  }

  .account-modal-content .contact-channel-card {
      padding: 1rem;
  }

  .account-modal-content .contact-channel-card h4 {
      margin-top: 0.65rem;
      font-size: 0.95rem;
  }

  .account-modal-content .contact-channel-card p {
      font-size: 0.78rem;
  }

  .account-modal-content .contact-channel-qr-frame {
      width: min(100%, 190px);
  }

  .account-modal-content .notification-field {
      margin-bottom: 0.9rem;
      gap: 0.4rem;
  }

  .account-modal-content .notification-options {
      margin: 1rem 0;
  }

  .account-modal-content .notification-guide-trigger {
      padding: 0.6rem 0.75rem;
      margin-bottom: 0.75rem;
      font-size: 0.8rem;
  }

  @media (min-width: 577px) {
      .account-modal-content .notification-option-popover {
          left: 0;
          display: none;
          transform: translateY(6px);
      }

      .account-modal-content .notification-option:nth-child(even) .notification-option-popover {
          right: 0;
          left: auto;
      }

      .account-modal-content .notification-option-popover::after {
          left: 20px;
      }

      .account-modal-content .notification-option:nth-child(even) .notification-option-popover::after {
          right: 20px;
          left: auto;
      }

      .account-modal-content .notification-option:hover .notification-option-popover,
      .account-modal-content .notification-option:focus-within .notification-option-popover {
          display: grid;
          transform: translateY(0);
      }
  }

  @media (max-width: 700px) {
      .account-modal-backdrop {
          padding: 0.75rem;
      }

      .modal-content.account-modal-content {
          padding: 1rem;
          margin: auto;
          max-height: calc(100dvh - 1.5rem);
      }

      .account-modal-content .account-modal-header {
          top: -1rem;
          padding: 0.75rem 1rem;
          margin: -1rem -1rem 0.9rem;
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
      inset: 0;
      background-image:
          linear-gradient(to right, rgb(125 211 252 / 5.5%) 1px, transparent 1px),
          linear-gradient(to bottom, rgb(125 211 252 / 5.5%) 1px, transparent 1px),
          radial-gradient(circle at 1px 1px, rgb(125 211 252 / 14%) 1px, transparent 0);
      background-size: 36px 36px, 36px 36px, 36px 36px;
      mask-image: radial-gradient(ellipse 84% 70% at 50% 18%, #000 18%, rgb(0 0 0 / 55%) 56%, transparent 92%);
      -webkit-mask-image: radial-gradient(ellipse 84% 70% at 50% 18%, #000 18%, rgb(0 0 0 / 55%) 56%, transparent 92%);
      opacity: 0.9;
      transition: opacity 0.35s ease;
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
      border-radius: 999px;
      background: linear-gradient(180deg, #67e8f9 0%, #38bdf8 55%, rgb(56 189 248 / 20%) 100%);
      box-shadow: 0 0 10px rgb(56 189 248 / 65%);
      flex: 0 0 auto;
  }

  .section-en-tag {
      font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace;
      font-size: 0.62rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      color: rgb(148 180 210 / 52%);
      line-height: 1;
      transform: translateY(0.5px);
  }

  .section-divider-line {
      height: 1px;
      flex: 1 1 auto;
      background: linear-gradient(90deg, rgb(56 189 248 / 32%) 0%, rgb(148 180 210 / 12%) 35%, transparent 100%);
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
      mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
      -webkit-mask:
          linear-gradient(#000 0 0) content-box,
          linear-gradient(#000 0 0);
      mask-composite: exclude;
      -webkit-mask-composite: xor;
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
      border-radius: 999px;
      background: linear-gradient(90deg, #0ea5e9 0%, #2dd4bf 26%, #fbbf24 58%, #f97316 80%, #fb7185 100%);
      box-shadow:
          inset 0 1px 2px rgb(0 0 0 / 45%),
          0 0 14px color-mix(in srgb, var(--temp-glow, #38bdf8) 28%, transparent);
  }

  .gauge-ticks {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: repeating-linear-gradient(
          90deg,
          transparent 0,
          transparent calc(5% - 1px),
          rgb(6 10 16 / 46%) calc(5% - 1px),
          rgb(6 10 16 / 46%) 5%
      );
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
      width: 68%;
      height: 2px;
      margin-top: 0.08rem;
      border-radius: 999px;
      background: rgb(148 163 184 / 24%);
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
      inset: 0;
      border-radius: inherit;
      border: 1.5px solid var(--accent-color);
      background: none;
      box-sizing: border-box;
      mask-image:
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000);
      -webkit-mask-image:
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000),
          linear-gradient(#000, #000);
      mask-position: top left, top right, bottom left, bottom right;
      -webkit-mask-position: top left, top right, bottom left, bottom right;
      mask-size: 16px 16px;
      -webkit-mask-size: 16px 16px;
      mask-repeat: no-repeat;
      -webkit-mask-repeat: no-repeat;
      opacity: 0.24;
      transition: opacity 0.24s ease, mask-size 0.26s cubic-bezier(0.22, 1, 0.36, 1), -webkit-mask-size 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .realtime-six-card.is-refreshing {
      transform: none;
  }

  .realtime-six-card .realtime-card-top {
      flex-wrap: nowrap;
      gap: 0.3rem;
      min-height: 1.25rem;
  }

  .realtime-six-card .strategy-name {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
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
      border: 0;
      mask-image: none;
      -webkit-mask-image: none;
      background: linear-gradient(
          105deg,
          transparent 28%,
          color-mix(in srgb, var(--accent-color) 18%, transparent) 48%,
          transparent 68%
      );
      opacity: 1;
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
      mask-size: 22px 22px;
      -webkit-mask-size: 22px 22px;
      opacity: 0.92;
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
      border-radius: 50%;
      background: #f8fafc;
      border: 1.5px solid var(--accent-color);
      box-shadow: 0 0 8px var(--accent-color), 0 0 14px color-mix(in srgb, var(--accent-color) 65%, transparent);
      transform: translate(-50%, -50%);
      pointer-events: none;
  }

  .sparkline-live-beacon::after {
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 1.5px solid var(--accent-color);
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
      place-items: center;
      width: 34px;
      height: 34px;
      background: none;
      border: none;
      border-radius: 0;
      box-shadow: none;
      opacity: 0.94;
      filter: drop-shadow(0 1px 2px rgb(0 0 0 / 45%));
      transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), filter 0.24s ease;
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
      place-items: center;
      width: 20px;
      height: 20px;
      border-radius: 6px;
      color: color-mix(in srgb, var(--menu-accent, #38bdf8) 78%, #e2e8f0);
      background: color-mix(in srgb, var(--menu-accent, #38bdf8) 10%, rgb(15 23 42 / 55%));
      border: 1px solid color-mix(in srgb, var(--menu-accent, #38bdf8) 26%, transparent);
      opacity: 0;
      transform: translate(-3px, 3px);
      transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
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
      content: '';
      background: transparent;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
  }

  .quick-menu-lock-overlay {
      position: absolute;
      inset: 0;
      z-index: 5;
      display: flex;
      justify-content: center;
      align-items: center;
      border-radius: inherit;
      background:
          repeating-linear-gradient(
              -45deg,
              rgb(148 163 184 / 4%) 0,
              rgb(148 163 184 / 4%) 6px,
              transparent 6px,
              transparent 12px
          ),
          rgb(6 10 18 / 64%);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      opacity: 0;
      transition: opacity 0.24s ease;
      pointer-events: none;
  }

  .quick-menu-card.disabled-card:hover .quick-menu-lock-overlay,
  .quick-menu-card.disabled-card:focus-visible .quick-menu-lock-overlay {
      opacity: 1;
  }

  .quick-menu-lock-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.42rem;
      padding: 0.4rem 0.78rem;
      border-radius: 999px;
      border: 1px solid rgb(251 191 36 / 42%);
      background: linear-gradient(135deg, rgb(24 32 46 / 92%), rgb(12 18 28 / 96%));
      box-shadow: 0 6px 20px rgb(0 0 0 / 42%), 0 0 16px rgb(251 191 36 / 18%);
      color: #fde68a;
      font-size: 0.76rem;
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
      margin-top: 1.5rem;
      padding: 0.25rem 0 0.5rem;
  }

  .command-dock {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.85rem;
      max-width: 100%;
      padding: 0.48rem 0.78rem 0.48rem 0.95rem;
      border-radius: 999px;
      border: 1px solid rgb(148 180 210 / 18%);
      background: linear-gradient(180deg, rgb(17 27 40 / 82%), rgb(10 17 26 / 88%));
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 9%),
          0 12px 30px rgb(0 0 0 / 34%);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
  }

  .command-dock .membership-status {
      gap: 0.42rem;
      color: #cbd5e1;
      font-size: 0.8rem;
      font-weight: 600;
      white-space: nowrap;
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
      border: 1px solid transparent;
      border-radius: 999px;
      background: transparent;
      color: #9cb0c6;
      font-size: 0.8rem;
      font-weight: 500;
      line-height: 1.2;
      transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .command-dock .action-link.action-button:hover:not(:disabled) {
      color: #e0f2fe;
      background: rgb(56 189 248 / 12%);
      border-color: rgb(56 189 248 / 32%);
      text-shadow: 0 0 10px rgb(56 189 248 / 45%);
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 10%);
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
          margin: 0;
          padding: 0;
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
          width: 100%;
          padding-left: 0.25rem;
          padding-right: 0.25rem;
      }
  }

  @media (max-width: 768px) {
      .home-page-wrapper {
          padding: 0.85rem 0.85rem 1.25rem;
      }

      .home-page-wrapper .main-container {
          padding-left: 0;
          padding-right: 0;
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
          mask-size: 14px 14px;
          -webkit-mask-size: 14px 14px;
          opacity: 0.18;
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
          margin-top: 1.45rem;
          padding: 0;
          width: 100%;
      }

      .command-dock {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
          width: 100%;
          padding: 0.8rem 0.75rem;
          border-radius: 16px;
          box-sizing: border-box;
      }

      .dock-divider {
          width: 100%;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgb(148 180 210 / 22%), transparent);
      }

      .command-dock .actions-wrapper {
          width: 100%;
          flex-wrap: wrap;
          justify-content: center;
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

<template>
  <div class="page-wrapper">
    <main class="main-container">
      <header class="page-header">
        <router-link to="/home" class="back-button">← 返回主页</router-link>
        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="ledger" />
          策略账本
        </h1>
        <p class="subtitle">多策略实时净值、成员看板与个人份额明细。</p>
      </header>

      <StrategyLoading
        v-if="isLoading && !dashboard"
        title="正在同步策略账本"
        description="读取最新净值走势、成员看板与个人份额"
        monogram="LEDGER"
        icon-type="ledger"
      />

      <section v-else-if="errorMessage && !dashboard" class="error-card" role="alert">
        <h2>策略账本暂时无法加载</h2>
        <p>{{ errorMessage }}</p>
        <button class="btn-primary" type="button" @click="loadDashboard">重新加载</button>
      </section>

      <div v-else-if="dashboard" class="ledger-body">
        <SegmentedTabs
          :model-value="activeTab"
          :items="mainTabItems"
          align="center"
          accent="#a78bfa"
          aria-label="策略账本视图"
          @change="value => (activeTab = value as MainTab)"
        />

        <!-- Tab: 成员看板 -->
        <section v-if="activeTab === 'board'" class="tab-panel">
          <template v-if="dashboard.strategies.length">
            <div class="scope-bar">
              <button
                v-for="strategy in dashboard.strategies"
                :key="strategy.strategyId"
                type="button"
                class="scope-pill"
                :class="{ 'is-active': selectedBoardStrategy?.strategyId === strategy.strategyId }"
                @click="boardScope = strategy.strategyId"
              >
                <i :style="{ backgroundColor: strategy.color }"></i>
                {{ strategy.name }}
              </button>
            </div>

            <div class="kpi-grid">
              <article class="kpi-card">
                <span>同舟人数</span>
                <strong>{{ activeBoard.memberCount }} 人</strong>
                <small>更新至 {{ activeBoard.latestDate || '--' }}</small>
              </article>
              <article class="kpi-card">
                <span>全员今日盈亏</span>
                <strong :class="returnClass(activeBoard.summary.totalDailyPnL)">
                  {{
                    activeBoard.summary.totalDailyPnL === null
                      ? '部分已隐藏'
                      : formatMoneyChange(activeBoard.summary.totalDailyPnL)
                  }}
                </strong>
                <small v-if="activeBoard.summary.dailyReturn !== null">
                  当日 {{ formatPercent(activeBoard.summary.dailyReturn) }}
                </small>
                <small v-else>有人开启了金额隐藏</small>
              </article>
              <article class="kpi-card">
                <span>全员总资产</span>
                <strong>
                  {{
                    activeBoard.summary.totalAssets === null
                      ? '部分已隐藏'
                      : formatMoney(activeBoard.summary.totalAssets)
                  }}
                </strong>
                <small v-if="activeBoard.summary.holdingReturn !== null">
                  整体持有 {{ formatPercent(activeBoard.summary.holdingReturn) }}
                </small>
                <small v-else>{{ activeBoard.visibleAmountCount }}/{{ activeBoard.memberCount }} 人展示金额</small>
              </article>
              <article v-if="selectedBoardStrategy" class="kpi-card">
                <span>{{ selectedBoardStrategy.name }} 净值</span>
                <strong>{{ selectedBoardStrategy.latestNav.toFixed(4) }}</strong>
                <small :class="returnClass(selectedBoardStrategy.cumulativeReturn)">
                  累计 {{ formatPercent(selectedBoardStrategy.cumulativeReturn) }} · 回撤
                  {{ formatPercent(selectedBoardStrategy.currentDrawdown) }}
                </small>
              </article>
            </div>

            <section class="content-card">
              <div class="card-header">
                <div>
                  <h2 class="card-title">成员看板</h2>
                </div>
                <button class="btn-ghost" type="button" :disabled="isLoading" @click="loadDashboard">
                  {{ isLoading ? '刷新中…' : '刷新数据' }}
                </button>
              </div>

              <div v-if="activeBoard.rows.length" class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID / 昵称</th>
                      <th>总资产</th>
                      <th>当日盈亏</th>
                      <th>当日收益率</th>
                      <th>持有收益</th>
                      <th>持有收益率</th>
                      <th>持有天数</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="row in activeBoard.rows"
                      :key="row.displayName"
                      :class="{ 'is-self-row': row.isSelf }"
                    >
                      <td class="name-cell">
                        <span>{{ row.displayName }}</span>
                        <em v-if="row.isSelf" class="self-badge">我</em>
                      </td>
                      <td>{{ row.amountHidden ? '已隐藏' : formatMoney(row.totalAssets) }}</td>
                      <td :class="row.amountHidden ? 'muted' : returnClass(row.dailyPnL)">
                        {{ row.amountHidden ? '已隐藏' : formatMoneyChange(row.dailyPnL) }}
                      </td>
                      <td :class="returnClass(row.dailyReturn)">
                        {{ formatPercent(row.dailyReturn) }}
                      </td>
                      <td :class="row.amountHidden ? 'muted' : returnClass(row.holdingProfit)">
                        {{ row.amountHidden ? '已隐藏' : formatMoneyChange(row.holdingProfit) }}
                      </td>
                      <td :class="row.holdingReturn === null ? 'muted' : returnClass(row.holdingReturn)">
                        {{ row.holdingReturn === null ? '本金已回' : formatPercent(row.holdingReturn) }}
                      </td>
                      <td>{{ row.holdingDays }} 天</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else class="empty-tip">暂无活跃持仓记录。</p>
            </section>
          </template>
          <p v-else class="empty-tip">暂无已授权的策略。</p>
        </section>

        <!-- Tab 2: 策略净值走势（含今日分时与当前持仓） -->
        <section v-else-if="activeTab === 'nav'" class="tab-panel">
          <div class="scope-bar">
            <button
              v-for="entry in navTabStrategies"
              :key="entry.key"
              type="button"
              class="scope-pill"
              :class="{ 'is-active': activeNavEntry?.key === entry.key }"
              @click="selectNavStrategy(entry.key)"
            >
              <i :style="{ backgroundColor: entry.color }"></i>
              <span>{{ entry.name }}</span>
              <em
                v-if="entry.live"
                class="scope-return-tag"
                :class="returnClass(entry.live.todayReturn)"
              >
                {{ formatLivePercent(entry.live.todayReturn) }}
              </em>
            </button>
          </div>

          <template v-if="activeNavEntry">
            <div v-if="activeNavEntry.ledger" class="kpi-grid">
              <article class="kpi-card">
                <span>{{ activeNavEntry.live ? '当日实时收益' : '当日涨跌幅' }}</span>
                <strong
                  :class="
                    returnClass(
                      activeNavEntry.live
                        ? activeNavEntry.live.todayReturn
                        : activeNavEntry.ledger.latestDailyReturn
                    )
                  "
                >
                  {{
                    activeNavEntry.live
                      ? formatLivePercent(activeNavEntry.live.todayReturn)
                      : formatPercent(activeNavEntry.ledger.latestDailyReturn)
                  }}
                </strong>
                <small>
                  {{
                    activeNavEntry.live
                      ? `更新于 ${formattedObsUpdatedAt}`
                      : `更新至 ${activeNavEntry.ledger.latestDate || '--'}`
                  }}
                </small>
              </article>
              <article class="kpi-card">
                <span>最新单位净值</span>
                <strong>{{ activeNavEntry.ledger.latestNav.toFixed(4) }}</strong>
                <small>更新至 {{ activeNavEntry.ledger.latestDate || '--' }}</small>
              </article>
              <article class="kpi-card">
                <span>累计涨跌幅</span>
                <strong :class="returnClass(activeNavEntry.ledger.cumulativeReturn)">
                  {{ formatPercent(activeNavEntry.ledger.cumulativeReturn) }}
                </strong>
                <small>交易日 {{ activeNavEntry.ledger.dailySeries.length }} 天</small>
              </article>
              <article class="kpi-card">
                <span>当前 / 最大回撤</span>
                <strong class="return-negative">
                  {{ formatPercent(activeNavEntry.ledger.currentDrawdown) }}
                </strong>
                <small>历史最大 {{ formatPercent(activeNavEntry.ledger.maxDrawdown) }}</small>
              </article>
            </div>
            <div v-else-if="activeNavEntry.live" class="kpi-grid">
              <article class="kpi-card">
                <span>当日收益</span>
                <strong :class="returnClass(activeNavEntry.live.todayReturn)">
                  {{ formatLivePercent(activeNavEntry.live.todayReturn) }}
                </strong>
                <small>更新于 {{ formattedObsUpdatedAt }}</small>
              </article>
              <article class="kpi-card">
                <span>累计收益率</span>
                <strong :class="returnClass(activeNavEntry.live.cumulativeReturn)">
                  {{ formatLivePercent(activeNavEntry.live.cumulativeReturn) }}
                </strong>
                <small>账户实时口径</small>
              </article>
              <article class="kpi-card">
                <span>当前持仓</span>
                <strong>{{ activeNavEntry.live.holdings.length }} 只</strong>
                <small>总市值 {{ formatMoney(activeLiveMarketValue) }}</small>
              </article>
            </div>

            <section class="content-card">
              <div class="card-header">
                <div>
                  <h2 class="card-title">{{ activeNavEntry.name }} 走势</h2>
                  <p v-if="activeNavEntry.ledger?.description" class="card-desc">
                    {{ activeNavEntry.ledger.description }}
                  </p>
                </div>
                <div class="nav-header-actions">
                  <span v-if="observation" class="obs-status-tag">
                    <i></i>更新于 {{ formattedObsUpdatedAt }}
                  </span>
                  <button
                    class="btn-ghost btn-sm"
                    type="button"
                    :disabled="obsLoading"
                    @click="loadObservation"
                  >
                    {{ obsLoading ? '刷新中…' : '刷新实时' }}
                  </button>
                  <div class="mode-switch">
                    <button
                      type="button"
                      :class="{ 'is-active': effectiveNavChartMode === 'intraday' }"
                      @click="navChartMode = 'intraday'"
                    >
                      今日分时
                    </button>
                    <button
                      v-if="activeNavEntry.ledger?.dailySeries.length"
                      type="button"
                      :class="{ 'is-active': effectiveNavChartMode === 'nav' }"
                      @click="navChartMode = 'nav'"
                    >
                      单位净值
                    </button>
                    <button
                      v-if="activeNavEntry.ledger?.dailySeries.length"
                      type="button"
                      :class="{ 'is-active': effectiveNavChartMode === 'drawdown' }"
                      @click="navChartMode = 'drawdown'"
                    >
                      历史回撤
                    </button>
                  </div>
                </div>
              </div>

              <template v-if="effectiveNavChartMode === 'intraday'">
                <v-chart
                  v-if="activeNavEntry.live"
                  class="chart-box"
                  :option="intradayChartOption"
                  autoresize
                />
                <p v-else-if="obsLoading" class="empty-tip">正在同步今日分时数据…</p>
                <div v-else class="obs-inline-error">
                  <p>{{ obsError || '暂无今日分时数据' }}</p>
                  <button class="btn-ghost btn-sm" type="button" @click="loadObservation">
                    重试
                  </button>
                </div>
              </template>
              <v-chart v-else class="chart-box" :option="navChartOption" autoresize />
            </section>

            <section v-if="activeNavEntry.live || obsLoading || obsError" class="content-card">
              <div class="card-header">
                <h2 class="card-title">{{ activeNavEntry.name }} 当前持仓</h2>
                <span v-if="activeNavEntry.live" class="count-pill">
                  {{ activeNavEntry.live.holdings.length }} 只
                </span>
              </div>
              <div v-if="activeNavEntry.live?.holdings.length" class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>股票代码</th>
                      <th>股票名称</th>
                      <th>持仓数量</th>
                      <th>成本价</th>
                      <th>现价</th>
                      <th>持仓市值</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="holding in activeNavEntry.live.holdings" :key="holding.stockCode">
                      <td class="code-cell">{{ holding.stockCode }}</td>
                      <td>{{ holding.stockName }}</td>
                      <td>{{ formatQuantity(holding.quantity) }}</td>
                      <td>{{ formatPrice(holding.costPrice) }}</td>
                      <td>{{ formatPrice(holding.currentPrice) }}</td>
                      <td>{{ formatMoney(holding.marketValue) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else-if="obsLoading" class="empty-tip">正在加载当前持仓…</p>
              <p v-else-if="obsError" class="empty-tip">{{ obsError }}</p>
              <p v-else class="empty-tip">当前没有可展示的持仓。</p>
              <p v-if="activeNavEntry.live" class="data-footnote">
                收益和持仓来自账户实时数据；持仓数据可能因调仓出现短暂更新滞后。
              </p>
            </section>

            <section v-if="activeNavEntry.ledger?.dailySeries.length" class="content-card">
              <div class="card-header">
                <h2 class="card-title">每日净值明细</h2>
                <span class="count-pill">共 {{ activeNavEntry.ledger.dailySeries.length }} 条</span>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>单位净值</th>
                      <th>当日涨跌幅</th>
                      <th>累计涨跌幅</th>
                      <th>当前回撤</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="day in paginatedNavRows" :key="day.date">
                      <td>{{ day.date }}</td>
                      <td>{{ day.nav.toFixed(4) }}</td>
                      <td :class="returnClass(day.dailyReturn)">{{ formatPercent(day.dailyReturn) }}</td>
                      <td :class="returnClass(day.cumulativeReturn)">
                        {{ formatPercent(day.cumulativeReturn) }}
                      </td>
                      <td :class="day.drawdown < 0 ? 'return-negative' : 'muted'">
                        {{ formatPercent(day.drawdown) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-if="navTotalPages > 1" class="pager">
                <button
                  type="button"
                  :disabled="navPage <= 1"
                  @click="navPage -= 1"
                >
                  上一页
                </button>
                <span>第 {{ navPage }} / {{ navTotalPages }} 页</span>
                <button
                  type="button"
                  :disabled="navPage >= navTotalPages"
                  @click="navPage += 1"
                >
                  下一页
                </button>
              </div>
            </section>
          </template>
          <p v-else class="empty-tip">暂无策略净值数据。</p>
        </section>

        <!-- Tab 3: 我的份额与流水 -->
        <section v-else class="tab-panel">
          <section v-if="!dashboard.myPortfolio" class="content-card empty-state-card">
            <h2>当前账号尚未绑定参与人档案</h2>
            <p v-if="dashboard.viewer.isAdmin">
              你是管理员，可前往
              <router-link to="/admin?tab=strategy-ledger">管理后台 → 策略账本</router-link>
              把自己的档案（如「老何」）绑定到当前账号，即可在此查看个人份额并自动同步到你的投资账本。
            </p>
            <p v-else>请联系管理员完成账号绑定。</p>
          </section>

          <template v-else-if="activeMyPosition">
            <div class="scope-bar">
              <button
                v-for="pos in dashboard.myPortfolio.positions"
                :key="pos.strategyId"
                type="button"
                class="scope-pill"
                :class="{ 'is-active': activeMyPosition.strategyId === pos.strategyId }"
                @click="mineStrategyId = pos.strategyId"
              >
                <i :style="{ backgroundColor: pos.strategyColor }"></i>
                {{ pos.strategyName }}
              </button>
            </div>

            <div class="kpi-grid">
              <article class="kpi-card">
                <span>当前资产</span>
                <strong>{{ formatMoney(activeMyPosition.totalAssets) }}</strong>
                <small>更新至 {{ activeMyPosition.latestDate || '--' }}</small>
              </article>
              <article class="kpi-card">
                <span>今日盈亏</span>
                <strong :class="returnClass(activeMyPosition.dailyPnL)">
                  {{ formatMoneyChange(activeMyPosition.dailyPnL) }}
                </strong>
                <small :class="returnClass(activeMyPosition.dailyReturn)">
                  当日 {{ formatPercent(activeMyPosition.dailyReturn) }}
                </small>
              </article>
              <article class="kpi-card">
                <span>累计净投入</span>
                <strong>{{ formatMoney(activeMyPosition.netContributed) }}</strong>
                <small>
                  转入 {{ formatMoney(activeMyPosition.totalInflow) }} / 转出
                  {{ formatMoney(activeMyPosition.totalOutflow) }}
                </small>
              </article>
              <article class="kpi-card">
                <span>持有收益 / 收益率</span>
                <strong :class="returnClass(activeMyPosition.holdingProfit)">
                  {{ formatMoneyChange(activeMyPosition.holdingProfit) }}
                </strong>
                <small>
                  {{
                    activeMyPosition.holdingReturn === null
                      ? '本金已收回'
                      : formatPercent(activeMyPosition.holdingReturn)
                  }}
                  <template v-if="activeMyPosition.xirr !== null">
                    · XIRR {{ activeMyPosition.xirr.toFixed(2) }}%
                  </template>
                </small>
              </article>
            </div>

            <article
              class="content-card position-card"
              :style="{ '--pos-color': activeMyPosition.strategyColor }"
            >
              <div class="position-head">
                <div class="position-title-group">
                  <span class="pos-dot"></span>
                  <strong class="position-title">{{ activeMyPosition.strategyName }} 份额明细</strong>
                  <span v-if="!activeMyPosition.isActiveHolder" class="pos-closed">已清仓</span>
                </div>
                <button
                  class="btn-ghost btn-sm"
                  type="button"
                  @click="exportPersonalExcel(activeMyPosition)"
                >
                  导出明细
                </button>
              </div>
              <div class="position-metrics">
                <div class="position-metric-tile">
                  <span>持有份额</span>
                  <strong>{{ formatShares(activeMyPosition.shares) }}</strong>
                </div>
                <div class="position-metric-tile">
                  <span>单位净值</span>
                  <strong>{{ activeMyPosition.nav.toFixed(4) }}</strong>
                </div>
                <div class="position-metric-tile">
                  <span>持有天数</span>
                  <strong>{{ activeMyPosition.holdingDays }} 天</strong>
                </div>
                <div class="position-metric-tile">
                  <span>建仓日期</span>
                  <strong>{{ activeMyPosition.joinDate || '--' }}</strong>
                </div>
                <div class="position-metric-tile">
                  <span>XIRR 年化</span>
                  <strong :class="activeMyPosition.xirr === null ? 'muted' : returnClass(activeMyPosition.xirr)">
                    {{ activeMyPosition.xirr === null ? '--' : `${activeMyPosition.xirr.toFixed(2)}%` }}
                  </strong>
                </div>
              </div>
            </article>

            <section v-if="activeMyPosition.dailyHistory.length" class="content-card">
              <div class="card-header">
                <h2 class="card-title">{{ activeMyPosition.strategyName }} 资产走势</h2>
              </div>
              <v-chart class="chart-box" :option="personalChartOption" autoresize />
            </section>

            <section class="content-card">
              <div class="card-header">
                <div>
                  <h2 class="card-title">投资账本同步</h2>
                  <p class="card-desc">
                    开启自动同步后，每次策略净值更新都会自动写入你的
                    <router-link to="/investment-ledger">投资账本</router-link>
                    （仅本人可见）。
                  </p>
                </div>
              </div>

              <div class="pref-list">
                <label
                  v-if="prefForm.strategies[activeMyPosition.strategyId]"
                  class="pref-switch"
                >
                  <input
                    v-model="prefForm.strategies[activeMyPosition.strategyId].enabled"
                    type="checkbox"
                  />
                  <span>自动同步「{{ activeMyPosition.strategyName }}」到站内「投资账本」</span>
                </label>

                <div
                  v-if="prefForm.strategies[activeMyPosition.strategyId]?.enabled"
                  class="sync-strategies-config"
                >
                  <div class="sync-strategy-row">
                    <el-select
                      v-model="prefForm.strategies[activeMyPosition.strategyId].mode"
                      class="ledger-pref-select sync-mode-select"
                      popper-class="strategy-ledger-popper"
                      @change="val => handleSyncModeChange(activeMyPosition!.strategyId, String(val))"
                    >
                      <el-option label="新建独立同步策略" value="create" />
                      <el-option label="接管我已有的账本策略" value="takeover" />
                    </el-select>
                    <el-select
                      v-if="prefForm.strategies[activeMyPosition.strategyId].mode === 'takeover'"
                      v-model="prefForm.strategies[activeMyPosition.strategyId].targetStrategyId"
                      class="ledger-pref-select sync-target-select"
                      popper-class="strategy-ledger-popper"
                      placeholder="选择要接管的策略"
                    >
                      <el-option
                        v-for="opt in takeoverOptions"
                        :key="opt.strategyId"
                        :label="opt.name"
                        :value="opt.strategyId"
                      />
                    </el-select>
                  </div>

                  <div
                    v-if="
                      prefForm.strategies[activeMyPosition.strategyId].enabled &&
                      prefForm.strategies[activeMyPosition.strategyId].mode === 'takeover'
                    "
                    class="takeover-scope-panel"
                  >
                    <span class="takeover-scope-label">同步范围</span>
                    <div class="takeover-scope-options">
                      <label
                        class="takeover-scope-option"
                        :class="{
                          'is-selected':
                            prefForm.strategies[activeMyPosition.strategyId].takeoverScope === 'all'
                        }"
                      >
                        <input
                          type="radio"
                          value="all"
                          :checked="
                            prefForm.strategies[activeMyPosition.strategyId].takeoverScope === 'all'
                          "
                          @change="setTakeoverScope(activeMyPosition.strategyId, 'all')"
                        />
                        <div class="scope-option-copy">
                          <strong>全部历史全量同步</strong>
                          <small>将策略全部历史记录同步至该账本，并在后续每个交易日自动更新。</small>
                        </div>
                      </label>

                      <label
                        class="takeover-scope-option"
                        :class="{
                          'is-selected':
                            prefForm.strategies[activeMyPosition.strategyId].takeoverScope ===
                            'from_date'
                        }"
                      >
                        <input
                          type="radio"
                          value="from_date"
                          :checked="
                            prefForm.strategies[activeMyPosition.strategyId].takeoverScope ===
                            'from_date'
                          "
                          @change="setTakeoverScope(activeMyPosition.strategyId, 'from_date')"
                        />
                        <div class="scope-option-copy">
                          <div class="scope-option-inline">
                            <strong>从选定日期起每日自动同步</strong>
                            <el-date-picker
                              v-if="
                                prefForm.strategies[activeMyPosition.strategyId].takeoverScope ===
                                'from_date'
                              "
                              v-model="
                                prefForm.strategies[activeMyPosition.strategyId].takeoverFromDate
                              "
                              type="date"
                              value-format="YYYY-MM-DD"
                              format="YYYY-MM-DD"
                              placeholder="选择起始日期"
                              :clearable="false"
                              :editable="false"
                              class="ledger-pref-date"
                              popper-class="strategy-ledger-popper"
                              @click.stop
                            />
                          </div>
                          <small>保留该日期之前的手动历史记录，仅从选定日期起每日自动同步。</small>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div class="pref-actions">
                <button
                  class="btn-primary"
                  type="button"
                  :disabled="prefSaving"
                  @click="savePreferences"
                >
                  {{ prefSaving ? '保存并同步中…' : '保存设置并立即同步' }}
                </button>
                <span v-if="prefFeedback" class="pref-feedback">{{ prefFeedback }}</span>
              </div>
            </section>

            <section class="content-card">
              <div class="card-header">
                <h2 class="card-title">我的出入金流水</h2>
                <span class="count-pill">{{ activeMyCashflows.length }} 笔</span>
              </div>
              <div v-if="activeMyCashflows.length" class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>确认日期</th>
                      <th>类型</th>
                      <th>金额</th>
                      <th>备注</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="cf in activeMyCashflows" :key="cf.cashflowId">
                      <td>{{ cf.date }}</td>
                      <td>{{ cf.type }}</td>
                      <td :class="returnClass(cf.amount)">{{ formatMoneyChange(cf.amount) }}</td>
                      <td>{{ cf.remark || '—' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else class="empty-tip">暂无出入金记录。</p>
            </section>
          </template>
          <p v-else class="empty-tip">暂无持仓策略记录。</p>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { BarChart, LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import VChart from 'vue-echarts'
import SegmentedTabs from '@/components/SegmentedTabs.vue'
import type { SegmentedTabItem } from '@/components/SegmentedTabs.vue'
import {
  getAccountObservation,
  getMemberDashboard,
  updateMyPreferences,
  type AccountObservationData,
  type LiveAccountObservation,
  type ManagedLedgerSyncConfig,
  type MemberDashboardData,
  type MemberStrategySummary,
  type PersonalPosition
} from '@/services/strategyLedger'
import { createXlsxBlob } from '@/utils/ledgerXlsxCodec'
import { throwIfAuthExpired } from '@/services/cloudFunction'
import {
  createEvilStrategyLineVisual,
  EVIL_CHART_BASE_OPTIONS,
  formatEvilTooltipCard
} from '@/plugins/echarts/evilChartPreset'

use([CanvasRenderer, LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent])

type MainTab = 'board' | 'nav' | 'mine'
type NavChartMode = 'intraday' | 'nav' | 'drawdown'

interface NavTabStrategyEntry {
  key: string
  name: string
  color: string
  ledger: MemberStrategySummary | null
  live: LiveAccountObservation | null
}

const route = useRoute()

const mainTabItems: SegmentedTabItem[] = [
  { key: 'nav', label: '策略净值' },
  { key: 'board', label: '成员看板' },
  { key: 'mine', label: '我的份额' }
]

const initialTabParam = String(route.query.tab || '')
const initialTab: MainTab =
  initialTabParam === 'board' || initialTabParam === 'mine' ? initialTabParam : 'nav'

const dashboard = ref<MemberDashboardData | null>(null)
const isLoading = ref(false)
const errorMessage = ref('')
const activeTab = ref<MainTab>(initialTab)
const boardScope = ref('')
const navStrategyId = ref('')
const mineStrategyId = ref('')
const navChartMode = ref<NavChartMode>('intraday')
const navPage = ref(1)
const navPageSize = 20

const observation = ref<AccountObservationData | null>(null)
const obsLoading = ref(false)
const obsError = ref('')
const OBS_STALE_REFRESH_MS = 5 * 60 * 1000
let lastObsLoadedAt = 0
const liveFallbackColors = ['#a78bfa', '#e5be73', '#38bdf8', '#34d399']
const tradingTimeline = buildTradingTimeline()

const prefSaving = ref(false)
const prefFeedback = ref('')
const prefForm = reactive({
  strategies: {} as Record<
    string,
    {
      enabled: boolean
      mode: 'create' | 'takeover'
      targetStrategyId: string
      takeoverScope: 'all' | 'from_date'
      takeoverFromDate: string
    }
  >
})

const showMessage = inject<
  (text: string, type?: 'info' | 'success' | 'error', duration?: number) => void
>('showMessage')

const selectedBoardStrategy = computed(
  () =>
    dashboard.value?.strategies.find(item => item.strategyId === boardScope.value) ||
    dashboard.value?.strategies[0] ||
    null
)

const activeBoard = computed(() => {
  const empty = {
    latestDate: '',
    memberCount: 0,
    visibleAmountCount: 0,
    allAmountsVisible: true,
    summary: {
      totalAssets: null,
      totalDailyPnL: null,
      dailyReturn: null,
      totalHoldingProfit: null,
      holdingReturn: null
    },
    rows: []
  }
  const strategyId = selectedBoardStrategy.value?.strategyId
  if (!strategyId) return empty
  return dashboard.value?.peerBoards?.[strategyId] || empty
})

const navTabStrategies = computed<NavTabStrategyEntry[]>(() => {
  const ledgerList = dashboard.value?.navStrategies?.length
    ? dashboard.value.navStrategies
    : dashboard.value?.strategies || []
  const liveAccounts = observation.value?.accounts || []
  const usedLiveIds = new Set<string>()

  const entries: NavTabStrategyEntry[] = ledgerList.map((strategy, index) => {
    const normalizedName = strategy.name.trim()
    let matched =
      liveAccounts.find(acc => acc.label.trim() === normalizedName && !usedLiveIds.has(acc.id)) ||
      null
    if (!matched && strategy.strategyId === 'jinghong') {
      matched = liveAccounts.find(acc => acc.id === 'account-1' && !usedLiveIds.has(acc.id)) || null
    } else if (!matched && strategy.strategyId === 'little_lion') {
      matched = liveAccounts.find(acc => acc.id === 'account-2' && !usedLiveIds.has(acc.id)) || null
    }
    if (matched) usedLiveIds.add(matched.id)
    return {
      key: strategy.strategyId,
      name: strategy.name,
      color: strategy.color || liveFallbackColors[index % liveFallbackColors.length],
      ledger: strategy,
      live: matched
    }
  })

  liveAccounts.forEach((acc, index) => {
    if (usedLiveIds.has(acc.id)) return
    entries.push({
      key: `live_${acc.id}`,
      name: acc.label,
      color: acc.label.includes('海狸')
        ? '#38bdf8'
        : liveFallbackColors[(entries.length + index) % liveFallbackColors.length],
      ledger: null,
      live: acc
    })
  })

  return entries
})

const activeNavEntry = computed<NavTabStrategyEntry | null>(() => {
  if (!navTabStrategies.value.length) return null
  return (
    navTabStrategies.value.find(item => item.key === navStrategyId.value) ||
    navTabStrategies.value[0]
  )
})

const activeNavStrategy = computed(() => activeNavEntry.value?.ledger || null)

const effectiveNavChartMode = computed<NavChartMode>(() => {
  const entry = activeNavEntry.value
  if (!entry) return 'intraday'
  if (!entry.ledger?.dailySeries.length) return 'intraday'
  return navChartMode.value
})

const activeLiveMarketValue = computed(() => {
  const holdings = activeNavEntry.value?.live?.holdings || []
  return holdings.reduce((sum, item) => sum + (Number.isFinite(Number(item.marketValue)) ? Number(item.marketValue) : 0), 0)
})

const formattedObsUpdatedAt = computed(() => {
  if (!observation.value?.updatedAt) return '--'
  return new Date(observation.value.updatedAt).toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
})

const activeMyPosition = computed(() => {
  const positions = dashboard.value?.myPortfolio?.positions || []
  if (!positions.length) return null
  return positions.find(item => item.strategyId === mineStrategyId.value) || positions[0]
})

const activeMyCashflows = computed(() => {
  const strategyId = activeMyPosition.value?.strategyId
  if (!strategyId) return []
  return (dashboard.value?.myPortfolio?.cashflows || []).filter(cf => cf.strategyId === strategyId)
})

const reversedNavRows = computed(() =>
  activeNavStrategy.value ? [...activeNavStrategy.value.dailySeries].reverse() : []
)
const navTotalPages = computed(() => Math.max(1, Math.ceil(reversedNavRows.value.length / navPageSize)))
const paginatedNavRows = computed(() => {
  const start = (navPage.value - 1) * navPageSize
  return reversedNavRows.value.slice(start, start + navPageSize)
})

const takeoverOptions = computed(() =>
  (dashboard.value?.myLedgerStrategies || []).filter(item => !item.archived)
)

const intradayChartOption = computed(() => {
  const entry = activeNavEntry.value
  const live = entry?.live
  if (!entry || !live) return {}

  const valuesByTime = new Map(live.series.map(point => [formatChartTime(point.time), point.value]))
  const seriesColor = entry.color || '#a78bfa'

  return {
    animationDuration: EVIL_CHART_BASE_OPTIONS.animationDuration,
    animationEasing: EVIL_CHART_BASE_OPTIONS.animationEasing,
    animationDurationUpdate: EVIL_CHART_BASE_OPTIONS.animationDurationUpdate,
    animationEasingUpdate: EVIL_CHART_BASE_OPTIONS.animationEasingUpdate,
    color: [seriesColor],
    grid: { left: 18, right: 18, top: 24, bottom: 18, containLabel: true },
    tooltip: {
      trigger: 'axis',
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params]
        const validItems = items.filter(
          (item: any) =>
            item.value !== null && item.value !== undefined && Number.isFinite(Number(item.value))
        )
        if (!validItems.length) return ''
        return formatEvilTooltipCard(
          String(items[0].axisValue),
          validItems.map((item: any) => {
            const num = Number(item.value)
            return {
              label: entry.name,
              value: formatLivePercent(num),
              color: seriesColor,
              valueColor: num > 0 ? '#f87171' : num < 0 ? '#34d399' : '#f1f5f9'
            }
          })
        )
      }
    },
    xAxis: {
      type: 'category',
      data: tradingTimeline,
      boundaryGap: false,
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisTick: { show: false },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        showMinLabel: true,
        showMaxLabel: true,
        interval: (_index: number, value: string) =>
          value !== '11:30' && (value.endsWith(':00') || value.endsWith(':30'))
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
        formatter: (value: number) => `${value.toFixed(1)}%`
      },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
    },
    series: [
      {
        name: entry.name,
        type: 'line',
        smooth: 0.2,
        connectNulls: true,
        data: tradingTimeline.map(time => valuesByTime.get(time) ?? null),
        ...createEvilStrategyLineVisual(seriesColor)
      }
    ]
  }
})

const navChartOption = computed(() => {
  const strategy = activeNavStrategy.value
  if (!strategy) return {}
  const dates = strategy.dailySeries.map(d => d.date)
  const isDrawdown = navChartMode.value === 'drawdown'
  const values = strategy.dailySeries.map(d =>
    isDrawdown ? Number((d.drawdown * 100).toFixed(2)) : Number(d.nav.toFixed(4))
  )
  const color = isDrawdown ? '#34d399' : strategy.color || '#a78bfa'

  return {
    ...EVIL_CHART_BASE_OPTIONS,
    grid: { left: 16, right: 16, top: 24, bottom: 20, containLabel: true },
    tooltip: {
      trigger: 'axis',
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params]
        if (!items.length) return ''
        const val = Number(items[0].value)
        return formatEvilTooltipCard(String(items[0].axisValue), [
          {
            label: isDrawdown ? '历史回撤' : `${strategy.name} 净值`,
            value: isDrawdown ? `${val.toFixed(2)}%` : val.toFixed(4),
            color
          }
        ])
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisTick: { show: false },
      axisLabel: { color: '#8fa3b8', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        formatter: (value: number) => (isDrawdown ? `${value.toFixed(1)}%` : value.toFixed(3))
      },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
    },
    series: [
      {
        name: isDrawdown ? '回撤' : '单位净值',
        type: 'line',
        smooth: 0.2,
        data: values,
        ...createEvilStrategyLineVisual(color)
      }
    ]
  }
})

const personalChartOption = computed(() => {
  const pos = activeMyPosition.value
  const series = pos?.dailyHistory || []
  if (!pos || !series.length) return {}
  const lineColor = pos.strategyColor || '#a78bfa'
  return {
    ...EVIL_CHART_BASE_OPTIONS,
    grid: { left: 16, right: 16, top: 28, bottom: 20, containLabel: true },
    legend: {
      top: 0,
      textStyle: { color: '#cbd5e1', fontSize: 12 }
    },
    tooltip: {
      trigger: 'axis',
      ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
      axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params]
        if (!items.length) return ''
        return formatEvilTooltipCard(
          String(items[0].axisValue),
          items.map((item: any) => ({
            label: String(item.seriesName),
            value: formatMoney(Number(item.value)),
            color: item.color
          }))
        )
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: series.map(item => item.date),
      axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } },
      axisTick: { show: false },
      axisLabel: { color: '#8fa3b8', fontSize: 11 }
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: '#8fa3b8',
        fontSize: 11,
        formatter: (val: number) => `${(val / 10000).toFixed(1)}万`
      },
      splitLine: EVIL_CHART_BASE_OPTIONS.splitLine
    },
    series: [
      {
        name: '总资产',
        type: 'line',
        smooth: 0.2,
        data: series.map(item => item.endingAssets),
        ...createEvilStrategyLineVisual(lineColor)
      },
      {
        name: '累计净投入',
        type: 'line',
        step: 'end',
        showSymbol: false,
        lineStyle: { width: 1.5, type: 'dashed', color: '#94a3b8' },
        itemStyle: { color: '#94a3b8' },
        data: series.map(item => Number((item.endingAssets - item.holdingProfit).toFixed(2)))
      }
    ]
  }
})

function buildTradingTimeline() {
  const timeline: string[] = []
  const appendSession = (startMinutes: number, endMinutes: number) => {
    for (let minutes = startMinutes; minutes <= endMinutes; minutes += 1) {
      const hour = Math.floor(minutes / 60).toString().padStart(2, '0')
      const minute = (minutes % 60).toString().padStart(2, '0')
      timeline.push(`${hour}:${minute}`)
    }
  }
  appendSession(9 * 60 + 30, 11 * 60 + 30)
  appendSession(13 * 60, 15 * 60)
  return timeline
}

function formatChartTime(value: number | string) {
  return new Date(Number(value)).toLocaleTimeString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

async function loadObservation() {
  if (obsLoading.value) return
  obsLoading.value = true
  obsError.value = ''
  try {
    observation.value = await getAccountObservation()
    lastObsLoadedAt = Date.now()
    if (!navTabStrategies.value.some(item => item.key === navStrategyId.value)) {
      navStrategyId.value = navTabStrategies.value[0]?.key || ''
    }
  } catch (error: any) {
    try {
      throwIfAuthExpired(error)
    } catch {
      return
    }
    obsError.value = error?.message || '实时分时与持仓加载失败'
  } finally {
    obsLoading.value = false
  }
}

function selectNavStrategy(strategyKey: string) {
  navStrategyId.value = strategyKey
  navPage.value = 1
  const nextEntry = navTabStrategies.value.find(item => item.key === strategyKey)
  if (nextEntry && !nextEntry.ledger?.dailySeries.length) {
    navChartMode.value = 'intraday'
  }
}

function formatShares(value: number) {
  return Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4
  })
}

function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getNextDateString(dateStr?: string) {
  const match = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return getTodayDateString()
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const next = new Date(Date.UTC(year, month - 1, day + 1))
  const y = next.getUTCFullYear()
  const m = String(next.getUTCMonth() + 1).padStart(2, '0')
  const d = String(next.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function setTakeoverScope(strategyId: string, scope: 'all' | 'from_date') {
  const entry = prefForm.strategies[strategyId]
  if (!entry) return
  entry.takeoverScope = scope
  if (scope === 'from_date' && !entry.takeoverFromDate) {
    const pos = dashboard.value?.myPortfolio?.positions.find(p => p.strategyId === strategyId)
    entry.takeoverFromDate = getNextDateString(pos?.latestDate)
  }
}

function handleSyncModeChange(strategyId: string, mode: string) {
  const entry = prefForm.strategies[strategyId]
  if (!entry) return
  if (mode === 'takeover') {
    const valid = takeoverOptions.value.some(opt => opt.strategyId === entry.targetStrategyId)
    if (!valid) entry.targetStrategyId = ''
  }
}

function hydratePreferencesForm(data: MemberDashboardData) {
  const mine = data.myPortfolio
  if (!mine) return
  const globalEnabled = Boolean(mine.ledgerSync?.enabled)
  const validTargets = new Set(
    (data.myLedgerStrategies || []).filter(item => !item.archived).map(item => item.strategyId)
  )
  const nextStrategies: typeof prefForm.strategies = {}
  for (const pos of mine.positions) {
    const saved = mine.ledgerSync?.strategies?.[pos.strategyId]
    const savedFromDate = saved?.takeoverFromDate || ''
    const mode = saved?.mode === 'takeover' ? 'takeover' : 'create'
    const rawTarget = saved?.targetStrategyId || ''
    const targetStrategyId =
      mode === 'takeover'
        ? validTargets.has(rawTarget)
          ? rawTarget
          : ''
        : rawTarget || `managed_${pos.strategyId}`
    nextStrategies[pos.strategyId] = {
      enabled: globalEnabled && Boolean(saved && saved.enabled !== false),
      mode,
      targetStrategyId,
      takeoverScope: savedFromDate ? 'from_date' : 'all',
      takeoverFromDate: savedFromDate
    }
  }
  prefForm.strategies = nextStrategies
}

async function loadDashboard() {
  if (isLoading.value) return
  isLoading.value = true
  errorMessage.value = ''
  try {
    const data = await getMemberDashboard()
    dashboard.value = data
    const allNavList = data.navStrategies?.length ? data.navStrategies : data.strategies
    if (!navTabStrategies.value.some(s => s.key === navStrategyId.value)) {
      navStrategyId.value = allNavList[0]?.strategyId || navTabStrategies.value[0]?.key || ''
    }
    if (!data.strategies.some(s => s.strategyId === boardScope.value)) {
      boardScope.value = data.strategies[0]?.strategyId || ''
    }
    if (!data.myPortfolio?.positions.some(p => p.strategyId === mineStrategyId.value)) {
      mineStrategyId.value = data.myPortfolio?.positions[0]?.strategyId || ''
    }
    hydratePreferencesForm(data)
  } catch (error: any) {
    try {
      throwIfAuthExpired(error)
    } catch {
      return
    }
    errorMessage.value = error?.message || '策略账本加载失败'
  } finally {
    isLoading.value = false
  }
}

async function savePreferences() {
  if (!dashboard.value?.myPortfolio || prefSaving.value) return
  prefSaving.value = true
  prefFeedback.value = ''
  try {
    const strategiesPayload: ManagedLedgerSyncConfig['strategies'] = {}
    for (const [strategyId, cfg] of Object.entries(prefForm.strategies)) {
      if (cfg.enabled && cfg.mode === 'takeover' && !cfg.targetStrategyId) {
        throw new Error('请选择要接管的已有账本策略')
      }
      if (
        cfg.enabled &&
        cfg.mode === 'takeover' &&
        cfg.takeoverScope === 'from_date' &&
        !cfg.takeoverFromDate
      ) {
        throw new Error('请选择同步起始日期')
      }
      strategiesPayload[strategyId] = {
        enabled: cfg.enabled,
        mode: cfg.mode,
        targetStrategyId: cfg.mode === 'takeover' ? cfg.targetStrategyId : `managed_${strategyId}`,
        takeoverFromDate:
          cfg.mode === 'takeover' && cfg.takeoverScope === 'from_date' ? cfg.takeoverFromDate : ''
      }
    }
    const anyEnabled = Object.values(strategiesPayload).some(cfg => cfg.enabled)
    const res = await updateMyPreferences({
      ledgerSync: {
        enabled: anyEnabled,
        strategies: strategiesPayload
      }
    })
    prefFeedback.value = res.syncResult?.paused
      ? '已保存并暂停同步'
      : res.syncResult
        ? `已保存，同步 ${res.syncResult.upserted} 条记录到投资账本`
        : '设置已保存'
    showMessage?.(prefFeedback.value, 'success')
    await loadDashboard()
  } catch (error: any) {
    const msg = error?.message || '保存设置失败'
    prefFeedback.value = msg
    showMessage?.(msg, 'error')
  } finally {
    prefSaving.value = false
  }
}

function exportPersonalExcel(pos: PersonalPosition) {
  const header = [
    '日期',
    '期初总金额',
    '期末总金额',
    '单位净值',
    '持有份额',
    '当日盈亏',
    '当日收益率(%)',
    '动账金额',
    '持有收益',
    '持有收益率(%)',
    '备注'
  ]
  const rows = [
    header,
    ...pos.dailyHistory.map(day => [
      day.date,
      day.openingAssets,
      day.endingAssets,
      day.nav,
      day.shares,
      day.dailyPnL,
      Number((day.dailyReturn * 100).toFixed(4)),
      day.cashFlow,
      day.holdingProfit,
      day.holdingReturn === null ? '' : Number((day.holdingReturn * 100).toFixed(4)),
      day.remark
    ])
  ]
  const blob = createXlsxBlob(rows)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${pos.strategyName}-${dashboard.value?.viewer.displayName || '我的份额'}.xlsx`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function formatMoney(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '--'
  return `¥${Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

function formatMoneyChange(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '--'
  const num = Number(value)
  const abs = Math.abs(num).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `${num > 0 ? '+' : num < 0 ? '-' : ''}¥${abs}`
}

function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '--'
  const pct = Number(value) * 100
  return `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`
}

function formatLivePercent(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '--'
  const pct = Number(value)
  return `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`
}

function formatQuantity(value: number | null | undefined) {
  return Number.isFinite(Number(value)) ? Number(value).toLocaleString('zh-CN') : '--'
}

function formatPrice(value: number | null | undefined) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(3) : '--'
}

function returnClass(value: number | null | undefined) {
  const num = Number(value)
  if (!Number.isFinite(num) || Math.abs(num) < 1e-8) return 'return-flat'
  return num > 0 ? 'return-positive' : 'return-negative'
}

watch(activeTab, tab => {
  if (tab === 'nav' && (!observation.value || Date.now() - lastObsLoadedAt >= OBS_STALE_REFRESH_MS)) {
    void loadObservation()
  }
})

function handleVisibilityChange() {
  if (
    document.visibilityState === 'visible' &&
    activeTab.value === 'nav' &&
    observation.value &&
    Date.now() - lastObsLoadedAt >= OBS_STALE_REFRESH_MS
  ) {
    void loadObservation()
  }
}

onMounted(() => {
  void loadDashboard()
  if (activeTab.value === 'nav') {
    void loadObservation()
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style scoped lang="scss">
.page-wrapper {
  padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
  min-height: 100vh;
  color: #f8fafc;
  background:
    radial-gradient(circle at 12% 14%, rgb(167 139 250 / 16%), transparent 34%),
    radial-gradient(circle at 86% 16%, rgb(229 190 115 / 11%), transparent 32%),
    #070b12;
  box-sizing: border-box;
}

.main-container {
  margin: 0 auto;
  width: 100%;
  max-width: var(--xk-page-max-width, 1200px);
}

.ledger-body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.scope-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.scope-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 0.95rem;
  font-size: 0.88rem;
  color: #cbd5e1;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 999px;
  transition: all 0.2s ease;
  gap: 0.45rem;
  cursor: pointer;
}

.scope-pill i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.scope-pill.is-active {
  color: #fff;
  background: rgb(167 139 250 / 22%);
  border-color: rgb(167 139 250 / 60%);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 0.9rem;
}

.kpi-card {
  display: flex;
  padding: 1.05rem 1.15rem;
  background: rgb(255 255 255 / 4.5%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 12px;
  flex-direction: column;
  gap: 0.35rem;
}

.kpi-card span {
  font-size: 0.82rem;
  color: #94a3b8;
}

.kpi-card strong {
  font-size: 1.45rem;
  font-variant-numeric: tabular-nums;
}

.kpi-card small {
  font-size: 0.78rem;
  color: #8fa3b8;
}

.content-card {
  padding: 1.2rem;
  background: rgb(255 255 255 / 4.5%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 14px;
  backdrop-filter: blur(8px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.card-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
}

.card-desc {
  margin: 0.25rem 0 0;
  font-size: 0.84rem;
  color: #94a3b8;
}

.card-desc a,
.empty-state-card a {
  text-decoration: underline;
  color: #c4b5fd;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}

th,
td {
  padding: 0.7rem 0.75rem;
  font-size: 0.9rem;
  text-align: left;
  white-space: nowrap;
  border-bottom: 1px solid rgb(255 255 255 / 7%);
}

th {
  color: #94a3b8;
  font-weight: 600;
}

.is-self-row td {
  background: rgb(167 139 250 / 10%);
}

.name-cell {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.self-badge,
.count-pill,
.pos-closed {
  padding: 1px 7px;
  font-size: 0.7rem;
  border-radius: 999px;
  font-style: normal;
  font-weight: 600;
}

.self-badge {
  color: #f5f3ff;
  background: rgb(167 139 250 / 45%);
}

.count-pill {
  color: #cbd5e1;
  background: rgb(148 163 184 / 18%);
}

.pos-closed {
  margin-left: 0.5rem;
  color: #fda4af;
  background: rgb(244 63 94 / 18%);
}

.chart-box {
  width: 100%;
  height: 320px;
}

.mode-switch {
  display: inline-flex;
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 8px;
}

.mode-switch button {
  padding: 0.35rem 0.8rem;
  font-size: 0.82rem;
  color: #94a3b8;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.mode-switch button.is-active {
  color: #fff;
  background: rgb(167 139 250 / 28%);
}

.position-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 0.9rem;
}

.position-card {
  padding: 1.1rem 1.25rem;
  border-top: 2px solid var(--pos-color, #a78bfa);
}

.position-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 0.85rem;
  margin-bottom: 0.95rem;
  border-bottom: 1px solid rgb(255 255 255 / 7%);
  gap: 0.75rem;
}

.position-title-group {
  display: flex;
  align-items: center;
  min-width: 0;
}

.position-title {
  font-size: 1rem;
  color: #f8fafc;
  font-weight: 700;
}

.pos-dot,
.inline-dot {
  display: inline-block;
  margin-right: 0.45rem;
  width: 8px;
  height: 8px;
  background: var(--pos-color, #a78bfa);
  border-radius: 50%;
  flex-shrink: 0;
}

.position-metrics {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
}

.position-metric-tile {
  display: flex;
  padding: 0.78rem 0.95rem;
  background: rgb(255 255 255 / 2.6%);
  border: 1px solid rgb(255 255 255 / 7%);
  border-radius: 10px;
  flex-direction: column;
  gap: 0.35rem;
}

.position-metric-tile span {
  font-size: 0.76rem;
  color: #94a3b8;
}

.position-metric-tile strong {
  font-size: 1.06rem;
  color: #f8fafc;
  font-variant-numeric: tabular-nums;
}

.pref-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.pref-switch {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  color: #e2e8f0;
  cursor: pointer;
}

.pref-switch input[type='checkbox'] {
  width: 15px;
  height: 15px;
  accent-color: #a78bfa;
  cursor: pointer;
}

.sync-strategies-config {
  display: flex;
  padding: 0.95rem 1rem;
  background: rgb(0 0 0 / 22%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 12px;
  flex-direction: column;
  gap: 0.85rem;
}

.sync-strategy-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
}

.sync-mode-select {
  width: 188px;
}

.sync-target-select {
  width: 168px;
}

.takeover-scope-panel {
  display: flex;
  padding-top: 0.8rem;
  border-top: 1px solid rgb(255 255 255 / 7%);
  flex-direction: column;
  gap: 0.55rem;
}

.takeover-scope-label {
  font-size: 0.8rem;
  color: #94a3b8;
  font-weight: 600;
}

.takeover-scope-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.65rem;
}

.takeover-scope-option {
  display: flex;
  align-items: flex-start;
  padding: 0.72rem 0.85rem;
  background: rgb(255 255 255 / 2.5%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 10px;
  transition: background 0.18s ease, border-color 0.18s ease;
  gap: 0.55rem;
  cursor: pointer;
}

.takeover-scope-option:hover {
  border-color: rgb(167 139 250 / 38%);
}

.takeover-scope-option.is-selected {
  background: rgb(167 139 250 / 10%);
  border-color: rgb(167 139 250 / 54%);
}

.takeover-scope-option input[type='radio'] {
  margin-top: 3px;
  accent-color: #a78bfa;
  flex-shrink: 0;
  cursor: pointer;
}

.scope-option-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
}

.scope-option-inline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.scope-option-copy strong {
  font-size: 0.86rem;
  color: #f1f5f9;
}

.scope-option-copy small {
  font-size: 0.76rem;
  color: #94a3b8;
  line-height: 1.45;
}

/* stylelint-disable selector-class-pattern */
.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date) {
  --el-date-editor-width: 118px;

  width: 118px;
  height: 32px;
}

.ledger-pref-select :deep(.el-select__wrapper),
.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__wrapper) {
  padding: 0 0.75rem;
  height: 36px;
  min-height: 36px;
  font-size: 0.85rem;
  background: rgb(15 23 42 / 78%);
  border-radius: 8px;
  box-shadow: 0 0 0 1px rgb(148 180 210 / 18%) inset;
  transition: box-shadow 0.18s ease;
}

.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__wrapper) {
  padding: 0 0.6rem;
  height: 32px;
  min-height: 32px;
}

.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__prefix-inner > :last-child) {
  margin-right: 6px;
}

.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__suffix) {
  display: none;
}

.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__inner) {
  padding-right: 0;
  color: #f8fafc;
}

.ledger-pref-select :deep(.el-select__wrapper:hover),
.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgb(167 139 250 / 48%) inset;
}

.ledger-pref-select :deep(.el-select__wrapper.is-focused),
.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__wrapper.is-focus) {
  box-shadow:
    0 0 0 1px rgb(167 139 250 / 72%) inset,
    0 0 0 3px rgb(167 139 250 / 14%);
}

.ledger-pref-select :deep(.el-select__caret),
.scope-option-inline :deep(.el-date-editor.el-input.ledger-pref-date .el-input__prefix) {
  color: #9fb2c7;
}

.ledger-pref-select :deep(.el-select__selected-item),
.ledger-pref-select :deep(.el-select__placeholder) {
  color: #f8fafc;
}

.ledger-pref-select :deep(.el-select__placeholder.is-transparent) {
  color: #7f93a8;
}
/* stylelint-enable selector-class-pattern */

.pref-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.8rem;
  margin-top: 1rem;
}

.pref-feedback {
  font-size: 0.85rem;
  color: #a7f3d0;
}

.btn-primary,
.btn-ghost {
  padding: 0.5rem 1rem;
  font-size: 0.88rem;
  border-radius: 8px;
  transition: opacity 0.2s ease, background 0.2s ease;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary {
  color: #f5f3ff;
  background: rgb(167 139 250 / 24%);
  border: 1px solid rgb(167 139 250 / 60%);
}

.btn-ghost {
  color: #e2e8f0;
  background: rgb(255 255 255 / 6%);
  border: 1px solid rgb(255 255 255 / 14%);
}

.btn-sm {
  padding: 0.3rem 0.65rem;
  font-size: 0.78rem;
}

.btn-primary:disabled,
.btn-ghost:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  font-size: 0.85rem;
  color: #cbd5e1;
}

.pager button {
  padding: 0.32rem 0.75rem;
  color: #e2e8f0;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 6px;
  cursor: pointer;
}

.pager button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.return-positive {
  color: #f87171;
}

.return-negative {
  color: #34d399;
}

.return-flat,
.muted {
  color: #94a3b8;
}

.error-card,
.empty-state-card {
  padding: 2rem;
  text-align: center;
  background: rgb(255 255 255 / 5%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 14px;
}

.empty-tip {
  margin: 1rem 0;
  text-align: center;
  color: #94a3b8;
}

.scope-return-tag {
  font-size: 0.78rem;
  font-style: normal;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.nav-header-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.obs-status-tag {
  display: inline-flex;
  align-items: center;
  font-size: 0.78rem;
  color: #94a3b8;
  gap: 0.35rem;
}

.obs-status-tag i {
  width: 6px;
  height: 6px;
  background: #34d399;
  border-radius: 50%;
}

.obs-inline-error {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2.5rem 1rem;
  color: #94a3b8;
  flex-direction: column;
  gap: 0.75rem;
}

.obs-inline-error p {
  margin: 0;
  font-size: 0.9rem;
}

.code-cell {
  font-family: var(--xk-font-mono);
  color: #cbd5e1;
}

.data-footnote {
  margin: 0.85rem 0 0;
  font-size: 0.76rem;
  color: #7f93a8;
}

@media (max-width: 900px) {
  .position-metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .takeover-scope-options {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .position-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

<style>
/* stylelint-disable selector-class-pattern */
.strategy-ledger-popper.el-popper {
  --el-bg-color-overlay: #101a28;
  --el-bg-color: #101a28;
  --el-border-color-light: rgb(167 139 250 / 24%);
  --el-border-color-lighter: rgb(148 180 210 / 12%);
  --el-text-color-primary: #f1f5f9;
  --el-text-color-regular: #cbd5e1;
  --el-text-color-secondary: #8ea3ba;
  --el-text-color-placeholder: #7f93a8;
  --el-fill-color-light: rgb(167 139 250 / 12%);
  --el-color-primary: #a78bfa;

  background: #101a28;
  border: 1px solid rgb(167 139 250 / 26%);
  border-radius: 10px;
  box-shadow: 0 16px 40px rgb(0 0 0 / 55%);
}

.strategy-ledger-popper.el-popper .el-popper__arrow::before {
  background: #101a28;
  border-color: rgb(167 139 250 / 26%);
}

.strategy-ledger-popper .el-select-dropdown__list {
  padding: 4px;
}

.strategy-ledger-popper .el-select-dropdown__item {
  padding: 0 12px;
  margin: 1px 0;
  height: 34px;
  font-size: 0.85rem;
  color: #cbd5e1;
  border-radius: 6px;
  line-height: 34px;
}

.strategy-ledger-popper .el-select-dropdown__item.is-hovering,
.strategy-ledger-popper .el-select-dropdown__item:hover {
  color: #f8fafc;
  background: rgb(167 139 250 / 14%);
}

.strategy-ledger-popper .el-select-dropdown__item.is-selected {
  color: #ddd6fe;
  background: rgb(167 139 250 / 20%);
  font-weight: 600;
}

.strategy-ledger-popper .el-date-picker {
  color: #cbd5e1;
  background: transparent;
}

.strategy-ledger-popper .el-date-picker__header-label,
.strategy-ledger-popper .el-picker-panel__icon-btn {
  color: #e2e8f0;
}

.strategy-ledger-popper .el-date-picker__header-label:hover,
.strategy-ledger-popper .el-picker-panel__icon-btn:hover {
  color: #a78bfa;
}

.strategy-ledger-popper .el-date-table th {
  color: #8ea3ba;
  border-bottom-color: rgb(148 180 210 / 12%);
}

.strategy-ledger-popper .el-date-table td.available:hover .el-date-table-cell__text {
  color: #f8fafc;
  background: rgb(167 139 250 / 18%);
}

.strategy-ledger-popper .el-date-table td.current:not(.disabled) .el-date-table-cell__text {
  color: #0b0714;
  background: #a78bfa;
  font-weight: 700;
}

.strategy-ledger-popper .el-date-table td.today .el-date-table-cell__text {
  color: #c4b5fd;
}

.strategy-ledger-popper .el-date-table td.current.today .el-date-table-cell__text {
  color: #0b0714;
}
/* stylelint-enable selector-class-pattern */
</style>

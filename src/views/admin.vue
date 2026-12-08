<template>
  <div class="page-wrapper">
    <div class="main-container">
      <div class="page-header">
        <router-link to="/home" class="back-button">← 返回首页</router-link>
        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="admin-center" :size="52" />
          管理中心
        </h1>
        <p class="subtitle">管理会员、数据源授权与策略数据刷新。</p>
      </div>

      <nav class="admin-tabs" aria-label="管理中心功能">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="['admin-tab', { active: activeTab === tab.key }]"
          type="button"
          @click="selectTab(tab.key)"
        >
          <strong>{{ tab.label }}</strong>
          <span>{{ tab.description }}</span>
        </button>
      </nav>

      <section v-if="activeTab === 'live-descriptions'" class="content-card admin-section">
        <h2 class="card-title">实盘策略说明</h2>
        <p class="card-description">编辑老何实盘页面的策略公开介绍，保存后用于策略悬停说明。</p>
        <p v-if="liveDescriptionsLoading">正在读取策略说明…</p>
        <p v-if="liveDescriptionsError" role="alert">{{ liveDescriptionsError }} <button type="button" @click="loadLiveDescriptions">重试</button></p>
        <p v-if="!liveDescriptionsLoading && !liveDescriptionsError && !liveStrategies.length">暂无实盘策略。</p>
      <form v-if="liveStrategies.length" class="description-form" @submit.prevent="saveDescription">
        <label for="description-strategy">策略</label>
        <div class="description-select"><select id="description-strategy" class="form-input" v-model="editingStrategyId" :disabled="savingDescription" @change="resetDescriptionDraft"><option v-for="strategy in liveStrategies" :key="strategy.strategyId" :value="strategy.strategyId">{{ strategy.name }}</option></select></div>
        <label for="strategy-description">公开说明</label>
        <textarea id="strategy-description" class="form-input" v-model="descriptionDraft" :disabled="savingDescription" maxlength="1000" rows="7" placeholder="填写策略的基本介绍、投资范围或执行思路" />
        <small>{{ descriptionDraft.length }} / 1000 · 保存后向所有可访问实盘页面的用户展示，请勿填写账户金额、个人信息或私密备注。</small>
        <p v-if="descriptionMessage" role="status">{{ descriptionMessage }}</p>
        <div class="description-actions"><button type="submit" class="button-primary" :disabled="savingDescription">{{ savingDescription ? '保存中…' : '保存说明' }}</button></div>
      </form>
      </section>

      <section v-if="activeTab === 'users'" class="content-card admin-section">
        <div class="card-header-with-toggle">
          <div>
            <h2 class="card-title">用户数据列表</h2>
            <p class="card-description">查看会员期限、通知渠道和订阅策略，支持快速调整用户资料。</p>
          </div>

          <div class="filter-group">
            <label class="checkbox-label">
              <input v-model="onlyActive" type="checkbox" class="filter-checkbox" />
              <span>仅显示生效会员</span>
            </label>

            <input v-model="searchPhone" type="text" placeholder="按手机号筛选..." class="search-input" />
          </div>
        </div>

        <div class="table-wrapper">
          <table class="portfolio-table">
            <thead>
              <tr>
                <th>手机号</th>
                <th>通知渠道</th>
                <th>通知策略</th>
                <th>备注</th>
                <th class="sortable-header" @click="toggleSort">
                  会员到期日
                  <span class="sort-icon">{{ sortIndicator }}</span>
                </th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="isLoading">
                <td colspan="6" class="no-data">
                  <StrategyLoading
                    mode="inline"
                    title="正在加载用户数据"
                    description="同步账号、会员和通知信息"
                    monogram="USR"
                  />
                </td>
              </tr>
              <tr v-else-if="users.length === 0">
                <td colspan="6" class="no-data">暂无匹配用户</td>
              </tr>
              <tr v-else v-for="user in users" :key="user.id">
                <td>{{ user.phone }}</td>
                <td class="channel-cell">
                  <span v-if="notificationChannelLabel(user)" class="channel-pill">
                    {{ notificationChannelLabel(user) }}
                  </span>
                  <span v-else>-</span>
                </td>
                <td class="subscription-cell">
                  <div v-if="activeSubscriptionLabels(user).length" class="subscription-tags">
                    <span
                      v-for="subscription in activeSubscriptionLabels(user)"
                      :key="subscription.key"
                      :class="['subscription-tag', `subscription-tag-${subscription.key}`]"
                    >
                      {{ subscription.tagLabel }}
                    </span>
                  </div>
                  <span v-else>-</span>
                </td>
                <td class="remark-cell" :title="user.remark">{{ user.remark || '-' }}</td>
                <td>{{ user.membershipExpiry }}</td>
                <td>
                  <div class="row-actions">
                    <button class="action-button edit-button" @click="openEditModal(user)">编辑资料</button>
                    <button class="action-button" @click="openRenewalModal(user)">会员调整</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="user-pagination">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="itemsPerPage"
            :page-sizes="[10, 20, 50, 100]"
            :pager-count="5"
            :total="totalUsers"
            :disabled="isLoading"
            layout="total, sizes, prev, pager, next, jumper"
            popper-class="admin-users-page-size-menu"
            background
          />
        </div>
      </section>

      <RecentPayments v-if="activeTab === 'users'" />

      <section
        v-if="activeTab === 'data-source'"
        class="content-card admin-section cookie-config-card"
        :class="{ expanded: expandedCookieSource === 'xueqiu' }"
      >
        <div
          class="cookie-card-summary-toggle"
          role="button"
          tabindex="0"
          :aria-expanded="expandedCookieSource === 'xueqiu'"
          aria-controls="xueqiu-cookie-editor"
          :aria-label="expandedCookieSource === 'xueqiu' ? '收起雪球 Cookie 编辑区' : '展开雪球 Cookie 编辑区'"
          @click="toggleCookieEditor('xueqiu')"
          @keydown.enter="toggleCookieEditor('xueqiu')"
          @keydown.space.prevent="toggleCookieEditor('xueqiu')"
        >
        <div class="card-header-with-toggle">
          <div>
            <h2 class="card-title">雪球 Cookie</h2>
            <p class="card-description">统一维护雪球授权 Cookie，供独立 Cookie 校验和外部服务使用。</p>
          </div>
          <div class="cookie-card-state">
            <span :class="['status-pill', cookieStatus.configured ? 'success' : 'warning']">
              {{ cookieStatus.configured ? '已配置' : '未配置' }}
            </span>
          </div>
        </div>

        <div class="cookie-summary-grid">
          <div class="cookie-summary-item">
            <span>脱敏预览</span>
            <strong>{{ cookieStatus.maskedCookie || '--' }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>更新时间</span>
            <strong>{{ formatDateTime(cookieStatus.updatedAt) }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>最近校验</span>
            <strong>{{ lastCookieCheck || '--' }}</strong>
          </div>
        </div>
        </div>

        <div
          v-if="expandedCookieSource === 'xueqiu'"
          id="xueqiu-cookie-editor"
          class="settings-panel cookie-editor-panel"
        >
          <label class="form-label" for="xueqiu-cookie">Cookie 内容</label>
          <textarea
            id="xueqiu-cookie"
            v-model="xueqiuCookie"
            class="cookie-textarea"
            placeholder="在这里粘贴雪球网页版请求头中的完整 Cookie"
          ></textarea>
          <p class="form-help">检查有效性只验证当前 Cookie；重置 Cookie 会重新登录，验证成功后再覆盖保存。</p>
          <div class="settings-actions">
            <button class="button-primary" type="button" :disabled="isSavingCookie || isCheckingCookie || isResettingCookie || !xueqiuCookie.trim()" @click="saveCookieData">
              {{ isSavingCookie ? '保存中...' : '保存 Cookie' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isCheckingCookie || isResettingCookie || isSavingCookie" @click="checkCookie">
              {{ isCheckingCookie ? '检查中...' : '检查有效性' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isResettingCookie || isCheckingCookie || isSavingCookie" @click="resetCookie">
              {{ isResettingCookie ? '重置中...' : '重置 Cookie' }}
            </button>
          </div>
        </div>
      </section>

      <section
        v-if="activeTab === 'data-source'"
        class="content-card admin-section cookie-config-card"
        :class="{ expanded: expandedCookieSource === 'jisilu' }"
      >
        <div
          class="cookie-card-summary-toggle"
          role="button"
          tabindex="0"
          :aria-expanded="expandedCookieSource === 'jisilu'"
          aria-controls="jisilu-cookie-editor"
          :aria-label="expandedCookieSource === 'jisilu' ? '收起集思录 Cookie 编辑区' : '展开集思录 Cookie 编辑区'"
          @click="toggleCookieEditor('jisilu')"
          @keydown.enter="toggleCookieEditor('jisilu')"
          @keydown.space.prevent="toggleCookieEditor('jisilu')"
        >
        <div class="card-header-with-toggle">
          <div>
            <h2 class="card-title">集思录 Cookie</h2>
            <p class="card-description">用于转债全景的实时列表和每日最新指数历史请求，与雪球 Cookie 独立保存。</p>
          </div>
          <div class="cookie-card-state">
            <span :class="['status-pill', jisiluCookieStatus.configured ? 'success' : 'warning']">
              {{ jisiluCookieStatus.configured ? '已配置' : '未配置' }}
            </span>
          </div>
        </div>

        <div class="cookie-summary-grid">
          <div class="cookie-summary-item">
            <span>脱敏预览</span>
            <strong>{{ jisiluCookieStatus.maskedCookie || '--' }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>更新时间</span>
            <strong>{{ formatDateTime(jisiluCookieStatus.updatedAt) }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>最近校验</span>
            <strong>{{ lastJisiluCookieCheck || '--' }}</strong>
          </div>
        </div>
        </div>

        <div
          v-if="expandedCookieSource === 'jisilu'"
          id="jisilu-cookie-editor"
          class="settings-panel cookie-editor-panel"
        >
          <label class="form-label" for="jisilu-cookie">Cookie 内容</label>
          <textarea
            id="jisilu-cookie"
            v-model="jisiluCookie"
            class="cookie-textarea"
            placeholder="在这里粘贴集思录网页版请求头中的完整 Cookie"
          ></textarea>
          <p class="form-help">检查有效性只验证当前 Cookie；重置 Cookie 会重新登录，验证成功后再覆盖保存。</p>
          <div class="settings-actions">
            <button class="button-primary" type="button" :disabled="isSavingJisiluCookie || isCheckingJisiluCookie || isResettingJisiluCookie || !jisiluCookie.trim()" @click="saveJisiluCookieData">
              {{ isSavingJisiluCookie ? '保存中...' : '保存 Cookie' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isCheckingJisiluCookie || isResettingJisiluCookie || isSavingJisiluCookie" @click="checkJisiluCookie">
              {{ isCheckingJisiluCookie ? '检查中...' : '检查有效性' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isResettingJisiluCookie || isCheckingJisiluCookie || isSavingJisiluCookie" @click="resetJisiluCookie">
              {{ isResettingJisiluCookie ? '重置中...' : '重置 Cookie' }}
            </button>
          </div>
        </div>
      </section>

      <section
        v-if="activeTab === 'data-source'"
        class="content-card admin-section cookie-config-card"
        :class="{ expanded: expandedCookieSource === 'guoren' }"
      >
        <div
          class="cookie-card-summary-toggle"
          role="button"
          tabindex="0"
          :aria-expanded="expandedCookieSource === 'guoren'"
          aria-controls="guoren-cookie-editor"
          :aria-label="expandedCookieSource === 'guoren' ? '收起果仁 Cookie 编辑区' : '展开果仁 Cookie 编辑区'"
          @click="toggleCookieEditor('guoren')"
          @keydown.enter="toggleCookieEditor('guoren')"
          @keydown.space.prevent="toggleCookieEditor('guoren')"
        >
        <div class="card-header-with-toggle">
          <div>
            <h2 class="card-title">果仁 Cookie</h2>
            <p class="card-description">用于果仁策略数据抓取，与其他数据源凭据独立保存。</p>
          </div>
          <div class="cookie-card-state">
            <span :class="['status-pill', guorenCookieStatus.configured ? 'success' : 'warning']">
              {{ guorenCookieStatus.configured ? '已配置' : '未配置' }}
            </span>
          </div>
        </div>

        <div class="cookie-summary-grid">
          <div class="cookie-summary-item">
            <span>脱敏预览</span>
            <strong>{{ guorenCookieStatus.maskedCookie || '--' }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>更新时间</span>
            <strong>{{ formatDateTime(guorenCookieStatus.updatedAt) }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>最近校验</span>
            <strong>{{ lastGuorenCookieCheck || '--' }}</strong>
          </div>
        </div>
        </div>

        <div
          v-if="expandedCookieSource === 'guoren'"
          id="guoren-cookie-editor"
          class="settings-panel cookie-editor-panel"
        >
          <label class="form-label" for="guoren-cookie">Cookie 内容</label>
          <textarea
            id="guoren-cookie"
            v-model="guorenCookie"
            class="cookie-textarea"
            placeholder="在这里粘贴果仁网页版请求头中的完整 Cookie"
          ></textarea>
          <p class="form-help">检查有效性只验证当前 Cookie；重置 Cookie 会重新登录，验证成功后再覆盖保存。</p>
          <div class="settings-actions">
            <button class="button-primary" type="button" :disabled="isSavingGuorenCookie || isCheckingGuorenCookie || isResettingGuorenCookie || !guorenCookie.trim()" @click="saveGuorenCookieData">
              {{ isSavingGuorenCookie ? '保存中...' : '保存 Cookie' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isCheckingGuorenCookie || isResettingGuorenCookie || isSavingGuorenCookie" @click="checkGuorenCookie">
              {{ isCheckingGuorenCookie ? '检查中...' : '检查有效性' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isResettingGuorenCookie || isCheckingGuorenCookie || isSavingGuorenCookie" @click="resetGuorenCookie">
              {{ isResettingGuorenCookie ? '重置中...' : '重置 Cookie' }}
            </button>
          </div>
        </div>
      </section>

      <section
        v-if="activeTab === 'data-source'"
        class="content-card admin-section cookie-config-card"
        :class="{ expanded: expandedCookieSource === 'tonghuashun' }"
      >
        <div
          class="cookie-card-summary-toggle"
          role="button"
          tabindex="0"
          :aria-expanded="expandedCookieSource === 'tonghuashun'"
          aria-controls="tonghuashun-cookie-editor"
          :aria-label="expandedCookieSource === 'tonghuashun' ? '收起同花顺 Cookie 编辑区' : '展开同花顺 Cookie 编辑区'"
          @click="toggleCookieEditor('tonghuashun')"
          @keydown.enter="toggleCookieEditor('tonghuashun')"
          @keydown.space.prevent="toggleCookieEditor('tonghuashun')"
        >
        <div class="card-header-with-toggle">
          <div>
            <h2 class="card-title">投资账本 Cookie</h2>
            <p class="card-description">用于账户观察页的两个实盘策略走势请求，完整凭证仅保存在云数据库。</p>
          </div>
          <div class="cookie-card-state">
            <span :class="['status-pill', tonghuashunCookieStatus.configured ? 'success' : 'warning']">
              {{ tonghuashunCookieStatus.configured ? '已配置' : '未配置' }}
            </span>
          </div>
        </div>

        <div class="cookie-summary-grid">
          <div class="cookie-summary-item">
            <span>凭证状态</span>
            <strong>{{ tonghuashunCookieStatus.maskedCookie || '--' }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>更新时间</span>
            <strong>{{ formatDateTime(tonghuashunCookieStatus.updatedAt) }}</strong>
          </div>
          <div class="cookie-summary-item">
            <span>最近校验</span>
            <strong>{{ lastTonghuashunCookieCheck || '--' }}</strong>
          </div>
        </div>
        </div>

        <div
          v-if="expandedCookieSource === 'tonghuashun'"
          id="tonghuashun-cookie-editor"
          class="settings-panel cookie-editor-panel"
        >
          <label class="form-label" for="tonghuashun-cookie">Cookie 内容</label>
          <textarea
            id="tonghuashun-cookie"
            v-model="tonghuashunCookie"
            class="cookie-textarea"
            placeholder="在这里粘贴同花顺网页版请求头中的完整 Cookie"
          ></textarea>
          <p class="form-help">保存后可使用“检查有效性”同时验证两个子账户，校验不会返回金额或持仓。</p>
          <div class="settings-actions">
            <button class="button-primary" type="button" :disabled="isSavingTonghuashunCookie || isCheckingTonghuashunCookie || !tonghuashunCookie.trim()" @click="saveTonghuashunCookieData">
              {{ isSavingTonghuashunCookie ? '保存中...' : '保存 Cookie' }}
            </button>
            <button class="button-secondary" type="button" :disabled="isCheckingTonghuashunCookie || isSavingTonghuashunCookie" @click="checkTonghuashunCookie">
              {{ isCheckingTonghuashunCookie ? '检查中...' : '检查有效性' }}
            </button>
          </div>
        </div>
      </section>

      <section
        v-if="activeTab === 'data-view'"
        class="content-card admin-section data-drawer-card"
        :class="{ expanded: isCandidateDrawerOpen }"
      >
        <div class="card-header-with-toggle data-drawer-header">
          <button
            class="data-drawer-toggle"
            type="button"
            :aria-expanded="isCandidateDrawerOpen"
            aria-controls="guoren-candidate-drawer"
            @click="isCandidateDrawerOpen = !isCandidateDrawerOpen"
          >
            <span class="data-drawer-chevron" aria-hidden="true"></span>
            <span class="data-drawer-heading">
              <span class="card-title">果仁微盘30策略信号</span>
              <span class="card-description">每个交易日 7:00 获取上一个实际交易日的全部果仁筛选结果，并按总市值升序展示。</span>
            </span>
          </button>
          <button
            class="button-secondary"
            :disabled="isLoadingGuorenCandidates || isRefreshingGuorenCandidates"
            @click="refreshGuorenCandidates"
          >
            {{ isRefreshingGuorenCandidates ? '更新中...' : '更新微盘30信号' }}
          </button>
        </div>

        <div v-show="isCandidateDrawerOpen" id="guoren-candidate-drawer" class="data-drawer-body">
          <StrategyLoading
            v-if="isLoadingGuorenCandidates"
            mode="inline"
            title="正在加载果仁微盘候选"
            description="同步上一交易日全部候选数据"
            monogram="DATA"
          />
          <template v-else-if="guorenCandidates">
            <p class="form-help collected-data-time">
              候选数量：{{ guorenCandidates.data.length }} · 数据日期：{{ guorenCandidates.tradeDate || '--' }} · 更新时间：{{ formatDateTime(guorenCandidates.updatedAt) }}
            </p>
            <div class="table-wrapper candidate-table-wrapper">
              <table class="portfolio-table collected-data-table candidate-data-table">
                <thead>
                  <tr>
                    <th>排名</th>
                    <th>股票名称</th>
                    <th>股票代码</th>
                    <th class="industry-cell">行业</th>
                    <th>收盘价</th>
                    <th>当日成交量（万）</th>
                    <th>20日换手率</th>
                    <th>总市值（亿元）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in guorenCandidates.data" :key="`${row.stockCode}-${row.rank}`">
                    <td>{{ row.rank }}</td>
                    <td>{{ row.stockName }}</td>
                    <td>{{ row.stockCode }}</td>
                    <td class="industry-cell">{{ row.industry || '--' }}</td>
                    <td>{{ formatCandidateClosePrice(row.closePrice) }}</td>
                    <td>{{ formatCandidateVolume(row.volume) }}</td>
                    <td>{{ formatCandidateTurnover(row.turnover20) }}</td>
                    <td>{{ formatCandidateMarketCap(row.marketCap) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
          <div v-else class="no-data">暂无果仁微盘候选数据</div>
        </div>
      </section>

      <section
        v-if="activeTab === 'data-view'"
        class="content-card admin-section data-drawer-card"
        :class="{ expanded: isSignalDrawerOpen }"
      >
        <div class="card-header-with-toggle data-drawer-header">
          <button
            class="data-drawer-toggle"
            type="button"
            :aria-expanded="isSignalDrawerOpen"
            aria-controls="guoren-signal-drawer"
            @click="isSignalDrawerOpen = !isSignalDrawerOpen"
          >
            <span class="data-drawer-chevron" aria-hidden="true"></span>
            <span class="data-drawer-heading">
              <span class="card-title">果仁微盘10策略信号</span>
              <span class="card-description">每个交易日 8:00 获取上一个实际交易日的果仁筛选结果，仅保留总市值升序前100名。</span>
            </span>
          </button>
          <button
            class="button-secondary"
            :disabled="isLoadingCollectedData || isRefreshingGuorenMicrocap"
            @click="refreshGuorenMicrocap"
          >
            {{ isRefreshingGuorenMicrocap ? '更新中...' : '更新微盘10信号' }}
          </button>
        </div>

        <div v-show="isSignalDrawerOpen" id="guoren-signal-drawer" class="data-drawer-body">
          <StrategyLoading
            v-if="isLoadingCollectedData"
            mode="inline"
            title="正在加载已采集信号"
            description="读取果仁微盘10策略筛选结果"
            monogram="SIG"
          />
          <template v-else-if="collectedData">
            <p class="form-help collected-data-time">
              候选数量：{{ collectedData.data.length }} · 数据日期：{{ collectedData.tradeDate || '--' }} · 更新时间：{{ formatDateTime(collectedData.updatedAt) }}
            </p>
            <div class="table-wrapper candidate-table-wrapper">
              <table class="portfolio-table collected-data-table candidate-data-table">
                <thead>
                  <tr>
                    <th>排名</th>
                    <th>股票名称</th>
                    <th>股票代码</th>
                    <th class="industry-cell">行业</th>
                    <th>收盘价</th>
                    <th>当日成交量（万）</th>
                    <th>20日换手率</th>
                    <th>总市值（亿元）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in collectedData.data" :key="`${row.stockCode}-${row.rank}`">
                    <td>{{ row.rank }}</td>
                    <td>{{ row.stockName }}</td>
                    <td>{{ row.stockCode }}</td>
                    <td class="industry-cell">{{ row.industry || '--' }}</td>
                    <td>{{ formatCandidateClosePrice(row.closePrice) }}</td>
                    <td>{{ row.volume == null ? '--' : formatCandidateVolume(row.volume) }}</td>
                    <td>{{ formatCandidateTurnover(row.turnover20) }}</td>
                    <td>{{ formatCandidateMarketCap(row.marketCap) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
          <div v-else class="no-data">暂无已采集数据</div>
        </div>
      </section>

      <section v-if="activeTab === 'refresh'" class="content-card admin-section">
        <div class="card-header-with-toggle">
          <div>
            <h2 class="card-title">手动更新任务</h2>
            <p class="card-description">选择需要补跑的数据任务，手动拉取并保存最新结果。</p>
          </div>
        </div>

        <div class="refresh-grid">
          <article v-for="item in refreshTasks" :key="item.key" class="refresh-card">
            <div class="refresh-card-content">
              <h3>{{ item.title }}</h3>
              <p>{{ item.description }}</p>
              <span v-if="item.lastRun" class="refresh-time">最近执行：{{ item.lastRun }}</span>
            </div>
            <button
              class="button-primary refresh-action"
              type="button"
              :disabled="refreshingKey === item.key"
              @click="runRefreshTask(item.key)"
            >
              {{ refreshingKey === item.key ? '更新中...' : item.actionLabel }}
            </button>
          </article>
        </div>
      </section>
    </div>

    <Transition name="modal-fade">
      <div v-if="isModalVisible" class="modal-backdrop" @click="closeModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h3>会员时长调整</h3>
            <button class="modal-close-button" @click="closeModal">×</button>
          </div>
          <div class="modal-body">
            <div v-if="selectedUser" class="modal-form">
              <div class="form-group">
                <label>当前用户手机号</label>
                <p class="info-text">{{ selectedUser.phone }}</p>
              </div>
              <div class="form-group">
                <label>当前到期时间</label>
                <p class="info-text">{{ selectedUser.membershipExpiry }}</p>
              </div>
              <div class="form-group">
                <label for="days-input">调整天数（正数增加，负数扣减）</label>
                <input id="days-input" v-model.number="daysToAdd" type="number" min="-3650" max="3650" step="1" class="form-input" placeholder="例如：30 或 -7" />
              </div>
              <div class="form-group">
                <label for="renewal-reason">调整原因（选填）</label>
                <textarea id="renewal-reason" v-model="adjustmentReason" class="form-input" maxlength="200" placeholder="可留空，最多 200 字"></textarea>
              </div>
              <div v-if="newExpiryDate" class="form-group">
                <label>调整后到期时间</label>
                <p class="info-text highlight">{{ newExpiryDate }}</p>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="button-secondary" @click="closeModal">取消</button>
            <button class="button-primary" :disabled="!daysToAdd || daysToAdd === 0 || isRenewing" @click="confirmRenewal">
              {{ isRenewing ? '调整中...' : '确认调整' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="modal-fade">
      <div v-if="isEditModalVisible" class="modal-backdrop" @click="closeEditModal">
        <div class="modal-content edit-modal-content" @click.stop>
          <div class="modal-header">
            <h3>编辑用户资料</h3>
            <button class="modal-close-button" @click="closeEditModal">×</button>
          </div>
          <form class="modal-form" @submit.prevent="saveUserProfile">
            <div class="form-group">
              <label>用户手机号</label>
              <p class="info-text">{{ editingUser?.phone }}</p>
            </div>
            <div class="form-group">
              <label for="admin-bark-key">Bark ID</label>
              <input
                id="admin-bark-key"
                v-model.trim="editForm.barkKey"
                class="form-input"
                type="text"
                placeholder="未配置"
                @input="handleAdminBarkInput"
              />
            </div>
            <div class="form-group">
              <label for="admin-wechat-key">企业微信 ID（iOS / Android）</label>
              <input
                id="admin-wechat-key"
                v-model.trim="editForm.wechatWebhookKey"
                class="form-input"
                type="text"
                placeholder="可填写 Key 或完整 Webhook 地址"
                @input="handleAdminWechatInput"
              />
              <span class="form-help">Bark ID 和企业微信 ID 只能填写一个。</span>
            </div>
            <div class="form-group">
              <label>通知策略</label>
              <div class="admin-notification-options">
                <label v-for="option in subscriptionOptions" :key="option.key" class="admin-notification-option">
                  <input v-model="editForm.subscriptions[option.key]" type="checkbox" />
                  <span class="admin-notification-option-title">{{ option.label }}</span>
                  <span class="admin-notification-popover">
                    <strong>{{ option.label }}</strong>
                    <span><b>触发：</b>{{ option.trigger }}</span>
                    <span><b>内容：</b>{{ option.content }}</span>
                    <em>示例：{{ option.example }}</em>
                  </span>
                </label>
              </div>
            </div>
            <div class="form-group">
              <label for="admin-user-remark">备注</label>
              <textarea
                id="admin-user-remark"
                v-model="editForm.remark"
                class="form-input remark-input"
                maxlength="500"
                placeholder="会员昵称、沟通记录等"
              ></textarea>
              <span class="character-count">{{ editForm.remark.length }}/500</span>
            </div>
            <div class="modal-footer">
              <button type="button" class="button-secondary" @click="closeEditModal">取消</button>
              <button type="submit" class="button-primary" :disabled="isSavingUser">
                {{ isSavingUser ? '保存中...' : '保存资料' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { getLiveOverview, saveLiveStrategyDescription } from '@/services/liveAccount'
import type { LiveStrategy } from '@/services/liveAccount'

  import { computed, inject, onMounted, ref, watch } from 'vue'
  import { callCloudFunction } from '@/services/cloudFunction'

  const showMessage: any = inject('showMessage')

  interface User {
      id: string
      phone: string
      membershipExpiry: string
      isVip: boolean
      barkKey: string
      wechatWebhookKey: string
      subscriptions: NotificationSubscriptions
      remark: string
  }

  interface NotificationSubscriptions {
      momentum: boolean
      convertible: boolean
      micro_cap: boolean
      rights_strategy: boolean
      lof_premium: boolean
      high_dividend: boolean
      nasdaq_rotation: boolean
  }

  type TabKey = 'users' | 'data-source' | 'data-view' | 'refresh' | 'live-descriptions'
  type RefreshTaskKey = 'lof' | 'rights' | 'micro_cap' | 'high_dividend' | 'bond_market'
  type CookieSource = 'xueqiu' | 'jisilu' | 'guoren' | 'tonghuashun'

  interface GuorenCandidateRow {
      rank: number
      stockName: string
      stockCode: string
      industry: string
      closePrice: number
      volume: number
      turnover20: number
      marketCap: number
  }

  interface GuorenCandidateData {
      data: GuorenCandidateRow[]
      tradeDate: string
      updatedAt: string
  }

  const tabs: Array<{ key: TabKey; label: string; description: string }> = [
      { key: 'users', label: '人员管理', description: '会员、通知、备注' },
      { key: 'data-source', label: '数据源配置', description: '统一维护访问凭据' },
      { key: 'data-view', label: '数据查看', description: '已采集数据总览' },
      { key: 'refresh', label: '数据更新', description: '手动补跑数据' },
      { key: 'live-descriptions', label: '实盘说明', description: '编辑策略公开介绍' }
  ]
const liveStrategies = ref<LiveStrategy[]>([])
const liveDescriptionsLoading = ref(false)
const liveDescriptionsError = ref('')
async function loadLiveDescriptions() {
  if (liveDescriptionsLoading.value) return
  liveDescriptionsLoading.value = true
  liveDescriptionsError.value = ''
  try {
    liveStrategies.value = (await getLiveOverview()).strategies
    editingStrategyId.value = liveStrategies.value[0]?.strategyId || ''
    resetDescriptionDraft()
  } catch (cause: any) {
    liveDescriptionsError.value = cause?.message || '读取策略说明失败'
  } finally {
    liveDescriptionsLoading.value = false
  }
}
const editingStrategyId = ref('')
const descriptionDraft = ref('')
const savingDescription = ref(false)
const descriptionMessage = ref('')
function resetDescriptionDraft() {
  descriptionDraft.value = liveStrategies.value.find(strategy => strategy.strategyId === editingStrategyId.value)?.description || ''
  descriptionMessage.value = ''
}

async function saveDescription() {
  if (savingDescription.value || !editingStrategyId.value) return
  savingDescription.value = true
  descriptionMessage.value = ''
  try {
    const saved = await saveLiveStrategyDescription(editingStrategyId.value, descriptionDraft.value)
    const strategy = liveStrategies.value.find(item => item.strategyId === saved.strategyId)
    if (strategy) strategy.description = saved.description
    descriptionDraft.value = saved.description
    descriptionMessage.value = '已保存，页面中的策略说明已更新。'
  } catch (cause: any) {
    descriptionMessage.value = cause?.message || '保存失败，请重试。'
  } finally {
    savingDescription.value = false
  }
}

  const activeTab = ref<TabKey>('users')

  const users = ref<User[]>([])
  const searchPhone = ref('')
  const isLoading = ref(true)
  const onlyActive = ref(true)
  const sortOrder = ref<'asc' | 'desc' | ''>('asc')
  const currentPage = ref(1)
  const itemsPerPage = ref(10)
  const totalUsers = ref(0)
  let debounceTimer: any = null
  let usersRequestId = 0

  const sortIndicator = computed(() => {
      if (sortOrder.value === 'asc') return '↑'
      if (sortOrder.value === 'desc') return '↓'
      return '↕'
  })

  const subscriptionOptions = [
      {
          key: 'convertible',
          label: '可转债策略',
          tagLabel: '可转债',
          trigger: '交易日 14:40 自动计算排名后通知；不调仓也会通知。',
          content: '有调仓时包含卖出、买入以及当前持仓；无调仓时提示继续持有并展示当前持仓。',
          example: '今日无调仓操作，继续持有。当前持仓：XX转债(123456)、YY转债(113000)。'
      },
      {
          key: 'high_dividend',
          label: '高股息策略',
          tagLabel: '高股息',
          trigger: '每周第一个交易日 9:00 检查；仅在发生调仓时推送。',
          content: '计划执行时间、调出、调入及调仓后持仓；仓位止盈也属于调仓。',
          example: '计划于 2026-08-03 9:30 执行；调出 A 公司，调入 B 公司。'
      },
      {
          key: 'rights_strategy',
          label: '含权策略',
          tagLabel: '含权',
          trigger: '交易日 9:30，若当前持仓有股票当天到达股权登记日，发送下午 14:40 调仓预提醒；14:40 刷新后，仅有调入或调出时发送调仓通知。',
          content: '预提醒包含当天到达股权登记日的持仓及下午调仓时间；调仓通知包含交易日、卖出清单、买入清单及对应含权值。',
          example: '今日持仓中的 A公司(600000) 到达股权登记日，请于今天下午 14:40 查看调仓建议并及时调仓，具体调出、补位名单以届时更新为准。'
      },
      {
          key: 'momentum',
          label: '动量策略',
          tagLabel: '动量',
          trigger: '交易日 14:50 触发调仓；当动量标的切换时通知。',
          content: '卖出标的、买入标的、买入代码、近 20 日涨幅和调仓日期。',
          example: '卖出：中证1000价值ETF华夏；买入：纳指100ETF招商(159659)。'
      },
      {
          key: 'micro_cap',
          label: '微盘股策略',
          tagLabel: '微盘股',
          trigger: '交易日 14:20 检查排名，数据更新完成后通知。',
          content: '提醒数据已更新，并附带更新时间。',
          example: '微盘股数据已更新，请及时查看最新持仓。'
      },
      {
          key: 'lof_premium',
          label: 'LOF 溢价',
          tagLabel: 'LOF溢价',
          trigger: '交易日 14:30，从实时 LOF 刷新结果里筛选符合条件的基金。',
          content: '名称、代码、限购金额、T-2/T-1/实时溢价率。',
          example: '华宝油气LOF(162411) 限购金额：5,000元；实时:1.56%。'
      },
      {
          key: 'nasdaq_rotation',
          label: '纳指溢价轮动',
          tagLabel: '纳指轮动',
          trigger: '交易时段检查，当前参考持仓与最低溢价 ETF 的溢价率差超过 1 个百分点并发生参考切换时推送。初始化不推送。',
          content: '调出、调入 ETF 代码、溢价率差及参考更新时间；属于策略参考，非实际成交。',
          example: '参考持仓：513870 → 159941；溢价率差：0.60 个百分点。'
      }
  ] as const

  const refreshTasks = ref([
      {
          key: 'lof' as RefreshTaskKey,
          title: 'LOF 溢价监控',
          description: '拉取并保存最新 LOF 场内价格、估值和折溢价数据。',
          actionLabel: '更新 LOF',
          lastRun: ''
      },
      {
          key: 'rights' as RefreshTaskKey,
          title: '含权策略',
          description: '刷新含权策略实时组合和调仓建议。',
          actionLabel: '更新含权',
          lastRun: ''
      },
      {
          key: 'micro_cap' as RefreshTaskKey,
          title: '微盘股策略',
          description: '刷新微盘 Top10 策略数据，使用腾讯行情与果仁候选排名。',
          actionLabel: '更新微盘',
          lastRun: ''
      },
      {
          key: 'high_dividend' as RefreshTaskKey,
          title: '高股息策略',
          description: '从果仁抓取最近一个已完成交易日的高股息持仓。',
          actionLabel: '更新高股息',
          lastRun: ''
      },
      {
          key: 'bond_market' as RefreshTaskKey,
          title: '转债全景',
          description: '请求当前集思录实时转债列表，并保存一份日内快照。',
          actionLabel: '更新转债',
          lastRun: ''
      }
  ])
  const refreshingKey = ref<RefreshTaskKey | ''>('')
  const cookieStatus = ref({
      configured: false,
      maskedCookie: '',
      updatedAt: ''
  })
  const xueqiuCookie = ref('')
  const isSavingCookie = ref(false)
  const isCheckingCookie = ref(false)
  const isResettingCookie = ref(false)
  const lastCookieCheck = ref('')
  const jisiluCookieStatus = ref({
      configured: false,
      maskedCookie: '',
      updatedAt: ''
  })
  const jisiluCookie = ref('')
  const isSavingJisiluCookie = ref(false)
  const isCheckingJisiluCookie = ref(false)
  const isResettingJisiluCookie = ref(false)
  const lastJisiluCookieCheck = ref('')
  const guorenCookieStatus = ref({
      configured: false,
      maskedCookie: '',
      updatedAt: ''
  })
  const guorenCookie = ref('')
  const isSavingGuorenCookie = ref(false)
  const isCheckingGuorenCookie = ref(false)
  const isResettingGuorenCookie = ref(false)
  const lastGuorenCookieCheck = ref('')
  const tonghuashunCookieStatus = ref({
      configured: false,
      maskedCookie: '',
      updatedAt: ''
  })
  const tonghuashunCookie = ref('')
  const isSavingTonghuashunCookie = ref(false)
  const isCheckingTonghuashunCookie = ref(false)
  const lastTonghuashunCookieCheck = ref('')
  const expandedCookieSource = ref<CookieSource | null>(null)
  const collectedData = ref<GuorenCandidateData | null>(null)
  const isLoadingCollectedData = ref(false)
  const isRefreshingGuorenMicrocap = ref(false)
  const isSignalDrawerOpen = ref(false)
  const guorenCandidates = ref<GuorenCandidateData | null>(null)
  const isLoadingGuorenCandidates = ref(false)
  const isRefreshingGuorenCandidates = ref(false)
  const isCandidateDrawerOpen = ref(false)

  function emptySubscriptions(): NotificationSubscriptions {
      return {
          momentum: false,
          convertible: false,
          micro_cap: false,
          rights_strategy: false,
          lof_premium: false,
          high_dividend: false,
          nasdaq_rotation: false
      }
  }

  const activeSubscriptionLabels = (user: User) =>
      subscriptionOptions.filter(option => user.subscriptions?.[option.key] === true)

  const notificationChannelLabel = (user: User) => {
      if (user.barkKey) return 'Bark'
      if (user.wechatWebhookKey) return '企业微信'
      return ''
  }

  const notificationChannelValue = (user: User) => user.barkKey || user.wechatWebhookKey || ''

  const fetchUsers = () => {
      const requestId = ++usersRequestId
      isLoading.value = true
      callCloudFunction({
          name: 'getUsers',
          parse: true,
          data: {
              searchPhone: searchPhone.value,
              page: currentPage.value,
              limit: itemsPerPage.value,
              onlyActive: onlyActive.value,
              sortOrder: sortOrder.value
          }
      })
          .then((res: any) => {
              if (requestId !== usersRequestId) return
              if (res.result?.success) {
                  users.value = res.result.data.users
                  totalUsers.value = res.result.data.total
              } else {
                  showMessage(res.result?.message || '获取失败', 'error')
                  users.value = []
                  totalUsers.value = 0
              }
          })
          .catch(() => {
              if (requestId !== usersRequestId) return
              showMessage('网络错误，无法加载用户数据', 'error')
              users.value = []
              totalUsers.value = 0
          })
          .finally(() => {
              if (requestId === usersRequestId) isLoading.value = false
          })
  }

  const fetchCookieStatus = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'xueqiuCookieConfig',
              data: { action: 'get' }
          })
          if (response.result?.success) {
              cookieStatus.value = {
                  configured: response.result.data.configured === true,
                  maskedCookie: response.result.data.maskedCookie || '',
                  updatedAt: response.result.data.updatedAt || ''
              }
              lastCookieCheck.value = formatDateTime(response.result.data.lastCheckedAt || '')
          }
      } catch (error) {
          console.error('读取雪球 Cookie 状态失败:', error)
      }
  }

  const fetchJisiluCookieStatus = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'jisiluCookieConfig',
              data: { action: 'get' }
          })
          if (response.result?.success) {
              jisiluCookieStatus.value = {
                  configured: response.result.data.configured === true,
                  maskedCookie: response.result.data.maskedCookie || '',
                  updatedAt: response.result.data.updatedAt || ''
              }
              lastJisiluCookieCheck.value = formatDateTime(response.result.data.lastCheckedAt || '')
          }
      } catch (error) {
          console.error('读取集思录 Cookie 状态失败:', error)
      }
  }

  const fetchGuorenCookieStatus = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'guorenCookieConfig',
              data: { action: 'get' }
          })
          if (response.result?.success) {
              guorenCookieStatus.value = {
                  configured: response.result.data.configured === true,
                  maskedCookie: response.result.data.maskedCookie || '',
                  updatedAt: response.result.data.updatedAt || ''
              }
              lastGuorenCookieCheck.value = formatDateTime(response.result.data.lastCheckedAt || '')
          }
      } catch (error) {
          console.error('读取果仁 Cookie 状态失败:', error)
      }
  }

  const fetchTonghuashunCookieStatus = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'tonghuashunAccountConfig',
              data: { action: 'get' }
          })
          if (response.result?.success) {
              tonghuashunCookieStatus.value = {
                  configured: response.result.data.configured === true,
                  maskedCookie: response.result.data.maskedCookie || '',
                  updatedAt: response.result.data.updatedAt || ''
              }
              lastTonghuashunCookieCheck.value = formatDateTime(response.result.data.lastCheckedAt || '')
          }
      } catch (error) {
          console.error('读取同花顺 Cookie 状态失败:', error)
      }
  }

  const fetchCollectedData = async () => {
      if (isLoadingCollectedData.value) return

      isLoadingCollectedData.value = true
      try {
          const response: any = await callCloudFunction({ name: 'getGuorenMicrocapData' })
          if (!response.result?.success) throw new Error(response.result?.message || '读取数据失败')
          collectedData.value = response.result.data || null
      } catch (error: any) {
          showMessage(error.message || '读取数据失败', 'error')
      } finally {
          isLoadingCollectedData.value = false
      }
  }

  const refreshGuorenMicrocap = async () => {
      if (isRefreshingGuorenMicrocap.value) return

      isRefreshingGuorenMicrocap.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'refreshGuorenMicrocap' }
          })
          const result = response.result || {}
          if (result.ok !== true) throw new Error(result.message || '获取最新果仁微盘10选股失败')

          await fetchCollectedData()
          showMessage(`已获取最新果仁微盘10选股，共 ${result.rowCount} 条`, 'success')
      } catch (error: any) {
          showMessage(error.message || '获取最新果仁微盘10选股失败', 'error')
      } finally {
          isRefreshingGuorenMicrocap.value = false
      }
  }

  const fetchGuorenCandidates = async () => {
      if (isLoadingGuorenCandidates.value) return

      isLoadingGuorenCandidates.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'readGuorenMicrocapCandidates' }
          })
          if (!response.result?.success) throw new Error(response.result?.message || '读取果仁微盘候选失败')
          guorenCandidates.value = response.result.data || null
      } catch (error: any) {
          showMessage(error.message || '读取果仁微盘候选失败', 'error')
      } finally {
          isLoadingGuorenCandidates.value = false
      }
  }

  const refreshGuorenCandidates = async () => {
      if (isRefreshingGuorenCandidates.value) return

      isRefreshingGuorenCandidates.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'refreshGuorenMicrocapCandidates' }
          })
          const result = response.result || {}
          if (result.ok !== true) throw new Error(result.message || '获取果仁微盘候选失败')

          await fetchGuorenCandidates()
          showMessage(`已获取 ${result.tradeDate} 的果仁微盘候选，共 ${result.rowCount} 条`, 'success')
      } catch (error: any) {
          showMessage(error.message || '获取果仁微盘候选失败', 'error')
      } finally {
          isRefreshingGuorenCandidates.value = false
      }
  }

  const selectTab = (tab: TabKey) => {
      activeTab.value = tab
      if (tab === 'data-source') loadDataSourceCookiesIfNeeded()
      if (tab === 'live-descriptions' && !liveStrategies.value.length) void loadLiveDescriptions()
      if (tab === 'data-view') {
          fetchCollectedData()
          fetchGuorenCandidates()
      }
  }

  const toggleCookieEditor = (source: CookieSource) => {
      expandedCookieSource.value = expandedCookieSource.value === source ? null : source
  }

  const toggleSort = () => {
      if (sortOrder.value === 'asc') {
          sortOrder.value = 'desc'
      } else if (sortOrder.value === 'desc') {
          sortOrder.value = ''
      } else {
          sortOrder.value = 'asc'
      }
      if (currentPage.value !== 1) currentPage.value = 1
      else fetchUsers()
  }

  watch([onlyActive, itemsPerPage], () => {
      if (currentPage.value !== 1) currentPage.value = 1
      else fetchUsers()
  })

  watch(searchPhone, () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => {
          if (currentPage.value !== 1) {
              currentPage.value = 1
          } else {
              fetchUsers()
          }
      }, 500)
  })

  watch(currentPage, () => {
      fetchUsers()
  })

  const isModalVisible = ref(false)
  const selectedUser = ref<User | null>(null)
  const daysToAdd = ref<number | null>(null)
  const adjustmentReason = ref('')
  const isRenewing = ref(false)

  const openRenewalModal = (user: User) => {
      selectedUser.value = user
      isModalVisible.value = true
  }

  const closeModal = () => {
      if (isRenewing.value) return
      isModalVisible.value = false
      selectedUser.value = null
      daysToAdd.value = null
      adjustmentReason.value = ''
  }

  const newExpiryDate = computed(() => {
      if (!selectedUser.value || daysToAdd.value === null || daysToAdd.value === 0) return ''
      const isNewUserOrExpired =
          selectedUser.value.membershipExpiry === '未设置' ||
          new Date(selectedUser.value.membershipExpiry) < new Date()
      const startDate = isNewUserOrExpired ? new Date() : new Date(selectedUser.value.membershipExpiry)
      startDate.setDate(startDate.getDate() + daysToAdd.value)
      return formatDateObject(startDate)
  })

  const confirmRenewal = () => {
      if (!selectedUser.value || !daysToAdd.value || isRenewing.value) return
      isRenewing.value = true

      callCloudFunction({
          name: 'renewMembership',
          parse: true,
          data: {
              userId: selectedUser.value.id,
              daysToAdd: daysToAdd.value,
              reason: adjustmentReason.value.trim()
          }
      })
          .then((res: any) => {
              if (res.result?.success) {
                  showMessage('操作成功！', 'success')
                  isRenewing.value = false
                  closeModal()
                  fetchUsers()
              } else {
                  showMessage(res.result?.message || '操作失败', 'error')
              }
          })
          .catch(() => {
              showMessage('未收到调整结果，请刷新用户列表核对到期时间后再试', 'error')
              fetchUsers()
          })
          .finally(() => {
              isRenewing.value = false
          })
  }

  const isEditModalVisible = ref(false)
  const isSavingUser = ref(false)
  const editingUser = ref<User | null>(null)
  const editForm = ref({
      barkKey: '',
      wechatWebhookKey: '',
      subscriptions: emptySubscriptions(),
      remark: ''
  })

  const openEditModal = (user: User) => {
      editingUser.value = user
      editForm.value = {
          barkKey: user.barkKey || '',
          wechatWebhookKey: user.wechatWebhookKey || '',
          subscriptions: {
              momentum: user.subscriptions?.momentum === true,
              convertible: user.subscriptions?.convertible === true,
              micro_cap: user.subscriptions?.micro_cap === true,
              rights_strategy: user.subscriptions?.rights_strategy === true,
              lof_premium: user.subscriptions?.lof_premium === true,
              high_dividend: user.subscriptions?.high_dividend === true,
              nasdaq_rotation: user.subscriptions?.nasdaq_rotation === true
          },
          remark: user.remark || ''
      }
      isEditModalVisible.value = true
  }

  const closeEditModal = () => {
      isEditModalVisible.value = false
      editingUser.value = null
      editForm.value = {
          barkKey: '',
          wechatWebhookKey: '',
          subscriptions: emptySubscriptions(),
          remark: ''
      }
  }

  const handleAdminBarkInput = (event: Event) => {
      const value = (event.target as HTMLInputElement).value.trim()
      editForm.value.barkKey = value
      if (value) editForm.value.wechatWebhookKey = ''
  }

  const handleAdminWechatInput = (event: Event) => {
      const value = (event.target as HTMLInputElement).value.trim()
      editForm.value.wechatWebhookKey = value
      if (value) editForm.value.barkKey = ''
  }

  const saveUserProfile = async () => {
      if (!editingUser.value) return
      if (editForm.value.barkKey && editForm.value.wechatWebhookKey) {
          showMessage('Bark ID 和企业微信 ID 只能填写一个', 'error')
          return
      }

      isSavingUser.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'updateAdminUser',
              data: {
                  userId: editingUser.value.id,
                  barkKey: editForm.value.barkKey,
                  wechatWebhookKey: editForm.value.wechatWebhookKey,
                  subscriptions: { ...editForm.value.subscriptions },
                  remark: editForm.value.remark
              }
          })

          if (!response.result?.success) throw new Error(response.result?.message || '保存失败')

          showMessage('用户资料已更新', 'success')
          closeEditModal()
          fetchUsers()
      } catch (error: any) {
          showMessage(error.message || '保存失败', 'error')
      } finally {
          isSavingUser.value = false
      }
  }

  const saveCookieData = async () => {
      if (!xueqiuCookie.value.trim()) {
          showMessage('Cookie 不能为空', 'warning')
          return
      }

      isSavingCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'xueqiuCookieConfig',
              data: {
                  action: 'update',
                  cookie: xueqiuCookie.value
              }
          })

          if (!response.result?.success) throw new Error(response.result?.message || '保存失败')

          showMessage('雪球 Cookie 已保存', 'success')
          xueqiuCookie.value = ''
          await fetchCookieStatus()
          expandedCookieSource.value = null
      } catch (error: any) {
          showMessage(error.message || 'Cookie 保存失败', 'error')
      } finally {
          isSavingCookie.value = false
      }
  }

  const checkCookie = async () => {
      if (isCheckingCookie.value) return

      isCheckingCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'checkXueqiuCookie' }
          })
          const result = response.result || {}
          const message = result.message || result.msg || result.data?.message
          await fetchCookieStatus()

          if (result.success === false || result.valid === false || result.data?.valid === false) {
              showMessage(message || 'Cookie 已失效，请重新设置', 'error')
              return
          }

          showMessage(message || 'Cookie 状态正常', 'success')
      } catch (error: any) {
          showMessage(error.message || 'Cookie 状态检查失败', 'error')
      } finally {
          isCheckingCookie.value = false
      }
  }

  const resetCookie = async () => {
      if (isResettingCookie.value) return

      isResettingCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'resetXueqiuCookie' }
          })
          const result = response.result || {}
          if (result.success === false) throw new Error(result.message || result.msg || 'Cookie 重置失败')
          lastCookieCheck.value = formatDateObject(new Date())
          showMessage(result.message || result.msg || '雪球 Cookie 已重置', 'success')
          await fetchCookieStatus()
      } catch (error: any) {
          showMessage(error.message || 'Cookie 重置失败', 'error')
      } finally {
          isResettingCookie.value = false
      }
  }

  const saveJisiluCookieData = async () => {
      if (!jisiluCookie.value.trim()) {
          showMessage('Cookie 不能为空', 'warning')
          return
      }

      isSavingJisiluCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'jisiluCookieConfig',
              data: {
                  action: 'update',
                  cookie: jisiluCookie.value
              }
          })
          if (!response.result?.success) throw new Error(response.result?.message || '保存失败')

          showMessage('集思录 Cookie 已保存', 'success')
          jisiluCookie.value = ''
          await fetchJisiluCookieStatus()
          expandedCookieSource.value = null
      } catch (error: any) {
          showMessage(error.message || 'Cookie 保存失败', 'error')
      } finally {
          isSavingJisiluCookie.value = false
      }
  }

  const checkJisiluCookie = async () => {
      if (isCheckingJisiluCookie.value) return

      isCheckingJisiluCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'checkJisiluCookie' }
          })
          const result = response.result || {}
          await fetchJisiluCookieStatus()
          if (result.success === false) throw new Error(result.message || 'Cookie 校验失败')
          showMessage(result.message || '集思录 Cookie 状态正常', 'success')
      } catch (error: any) {
          showMessage(error.message || 'Cookie 状态检查失败', 'error')
      } finally {
          isCheckingJisiluCookie.value = false
      }
  }

  const resetJisiluCookie = async () => {
      if (isResettingJisiluCookie.value) return

      isResettingJisiluCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'resetJisiluCookie' }
          })
          const result = response.result || {}
          if (result.success === false) throw new Error(result.message || 'Cookie 重置失败')
          lastJisiluCookieCheck.value = formatDateObject(new Date())
          showMessage(result.message || '集思录 Cookie 已重置', 'success')
          await fetchJisiluCookieStatus()
      } catch (error: any) {
          showMessage(error.message || 'Cookie 重置失败', 'error')
      } finally {
          isResettingJisiluCookie.value = false
      }
  }

  const saveGuorenCookieData = async () => {
      if (!guorenCookie.value.trim()) {
          showMessage('Cookie 不能为空', 'warning')
          return
      }

      isSavingGuorenCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'guorenCookieConfig',
              data: {
                  action: 'update',
                  cookie: guorenCookie.value
              }
          })
          if (!response.result?.success) throw new Error(response.result?.message || '保存失败')

          showMessage('果仁 Cookie 已保存', 'success')
          guorenCookie.value = ''
          await fetchGuorenCookieStatus()
          expandedCookieSource.value = null
      } catch (error: any) {
          showMessage(error.message || 'Cookie 保存失败', 'error')
      } finally {
          isSavingGuorenCookie.value = false
      }
  }

  const checkGuorenCookie = async () => {
      if (isCheckingGuorenCookie.value) return

      isCheckingGuorenCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'guorenCookieConfig',
              data: { action: 'check' }
          })
          const result = response.result || {}
          await fetchGuorenCookieStatus()
          if (result.success === false) throw new Error(result.message || 'Cookie 校验失败')
          showMessage(result.message || '果仁 Cookie 状态正常', 'success')
      } catch (error: any) {
          showMessage(error.message || 'Cookie 状态检查失败', 'error')
      } finally {
          isCheckingGuorenCookie.value = false
      }
  }

  const resetGuorenCookie = async () => {
      if (isResettingGuorenCookie.value) return

      isResettingGuorenCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'guorenCookieConfig',
              data: { action: 'reset' }
          })
          const result = response.result || {}
          if (result.success === false) throw new Error(result.message || 'Cookie 重置失败')
          lastGuorenCookieCheck.value = formatDateObject(new Date())
          showMessage(result.message || '果仁 Cookie 已重置', 'success')
          await fetchGuorenCookieStatus()
      } catch (error: any) {
          showMessage(error.message || 'Cookie 重置失败', 'error')
      } finally {
          isResettingGuorenCookie.value = false
      }
  }

  const saveTonghuashunCookieData = async () => {
      if (!tonghuashunCookie.value.trim()) {
          showMessage('Cookie 不能为空', 'warning')
          return
      }

      isSavingTonghuashunCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'tonghuashunAccountConfig',
              data: {
                  action: 'update',
                  cookie: tonghuashunCookie.value
              }
          })
          if (!response.result?.success) throw new Error(response.result?.message || '保存失败')

          showMessage('同花顺 Cookie 已保存', 'success')
          tonghuashunCookie.value = ''
          await fetchTonghuashunCookieStatus()
          expandedCookieSource.value = null
      } catch (error: any) {
          showMessage(error.message || 'Cookie 保存失败', 'error')
      } finally {
          isSavingTonghuashunCookie.value = false
      }
  }

  const checkTonghuashunCookie = async () => {
      if (isCheckingTonghuashunCookie.value) return

      isCheckingTonghuashunCookie.value = true
      try {
          const response: any = await callCloudFunction({
              name: 'tonghuashunAccountConfig',
              data: { action: 'check' }
          })
          const result = response.result || {}
          await fetchTonghuashunCookieStatus()
          if (result.success === false) throw new Error(result.message || 'Cookie 校验失败')
          showMessage(result.message || '两个子账户数据正常', 'success')
      } catch (error: any) {
          showMessage(error.message || 'Cookie 状态检查失败', 'error')
      } finally {
          isCheckingTonghuashunCookie.value = false
      }
  }

  const runRefreshTask = async (key: RefreshTaskKey) => {
      if (refreshingKey.value) return

      refreshingKey.value = key
      try {
          const callMap: Record<RefreshTaskKey, { name: string; data?: Record<string, any> }> = {
              lof: { name: 'strategyTaskGateway', data: { action: 'refreshLof' } },
              rights: { name: 'strategyTaskGateway', data: { action: 'refreshRightsStrategy' } },
              micro_cap: { name: 'strategyTaskGateway', data: { action: 'refreshMicroCap' } },
              high_dividend: { name: 'strategyTaskGateway', data: { action: 'refreshGuorenHighDividend' } },
              bond_market: { name: 'strategyTaskGateway', data: { action: 'refreshBondMarket' } }
          }
          const task = callMap[key]
          const response: any = await callCloudFunction({
              name: task.name,
              data: task.data || {},
              parse: true
          })
          const result = response.result || {}
          if (result.success === false) throw new Error(result.message || result.msg || '刷新失败')

          const current = refreshTasks.value.find(item => item.key === key)
          if (current) current.lastRun = formatDateObject(new Date())
          showMessage('刷新任务已完成', 'success')
      } catch (error: any) {
          showMessage(error.message || '刷新失败', 'error')
      } finally {
          refreshingKey.value = ''
      }
  }

  function formatDateObject(date: Date) {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}`
  }

  function formatDateTime(value: string) {
      if (!value) return '--'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return value
      return formatDateObject(date)
  }

  function formatCandidateMarketCap(value: number) {
      return Number.isFinite(value)
          ? (value / 100000000).toLocaleString('zh-CN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
          })
          : '--'
  }

  function formatCandidateClosePrice(value: number) {
      return Number.isFinite(value)
          ? value.toLocaleString('zh-CN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
          })
          : '--'
  }

  function formatCandidateVolume(value: number) {
      return Number.isFinite(value)
          ? (value / 10000).toLocaleString('zh-CN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
          })
          : '--'
  }

  function formatCandidateTurnover(value: number) {
      return Number.isFinite(value)
          ? `${(value * 100).toLocaleString('zh-CN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
          })}%`
          : '--'
  }

  let hasLoadedDataSourceCookies = false
  const loadDataSourceCookiesIfNeeded = () => {
      if (hasLoadedDataSourceCookies) return
      hasLoadedDataSourceCookies = true
      fetchCookieStatus()
      fetchJisiluCookieStatus()
      fetchGuorenCookieStatus()
      fetchTonghuashunCookieStatus()
  }

  onMounted(() => {
      fetchUsers()
  })

  onUnmounted(() => {
      if (debounceTimer) {
          clearTimeout(debounceTimer)
          debounceTimer = null
      }
  })
</script>

<style scoped>
.user-pagination { margin-top: 1rem; }
.user-pagination :deep(.el-pagination) { justify-content: flex-end; flex-wrap: wrap; gap: 0.5rem; --el-color-primary: #0af; --el-text-color-primary: #d8e4f2; --el-text-color-regular: #b0c4de; --el-text-color-placeholder: #8fa1b8; --el-fill-color: #262626; --el-fill-color-blank: #181818; --el-bg-color: #181818; --el-border-color: #424242; --el-disabled-bg-color: #262626; }
.user-pagination :deep(.el-select__wrapper),
.user-pagination :deep(.el-input__wrapper) { min-height: 36px; border-radius: 6px; background: rgb(0 0 0 / 25%); box-shadow: 0 0 0 1px rgb(255 255 255 / 12%) inset; }
.user-pagination :deep(.el-select__wrapper:hover),
.user-pagination :deep(.el-input__wrapper:hover) { box-shadow: 0 0 0 1px rgb(0 170 255 / 45%) inset; }
.user-pagination :deep(.el-select__wrapper.is-focused),
.user-pagination :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px #0af inset; }
.user-pagination :deep(.el-select__caret) { margin-right: 4px; color: #b0c4de; }
.user-pagination :deep(.el-pager li),
.user-pagination :deep(.btn-prev),
.user-pagination :deep(.btn-next) { min-width: 36px; height: 36px; margin: 0; border: 1px solid rgb(255 255 255 / 12%); border-radius: 6px; background: rgb(255 255 255 / 4%); color: #c9d8e8; }
.user-pagination :deep(.el-pager li:not(.is-disabled):hover),
.user-pagination :deep(.btn-prev:not(:disabled):hover),
.user-pagination :deep(.btn-next:not(:disabled):hover) { border-color: rgb(0 170 255 / 45%); color: #9bdcff; background: rgb(0 170 255 / 10%); }
.user-pagination :deep(.el-pager li.is-active) { border-color: rgb(0 170 255 / 55%); color: #dff6ff; background: rgb(0 170 255 / 18%); }
.user-pagination :deep(.btn-prev:disabled),
.user-pagination :deep(.btn-next:disabled) { color: #64748b; opacity: 0.5; }
:global(.admin-users-page-size-menu.el-popper) { --el-bg-color-overlay: #242424; --el-bg-color: #242424; --el-border-color-light: #424242; --el-text-color-regular: #b0c4de; --el-text-color-placeholder: #8fa1b8; --el-fill-color-light: #183442; --el-color-primary: #9bdcff; border: 1px solid #424242; border-radius: 8px; box-shadow: 0 10px 28px rgb(0 0 0 / 35%); }
:global(.admin-users-page-size-menu .el-select-dropdown__item.is-selected) { background: rgb(0 170 255 / 15%); color: #9bdcff; }
.description-form { display: grid; gap: 0.75rem; }
.description-form select, .description-form textarea { font: inherit; }
.description-select { position: relative; }
.description-select select { appearance: none; padding-right: 2.75rem; color-scheme: dark; }
.description-select option { background-color: #202020; color: #d8e4f2; }
.description-select option:checked { background-color: #183442; color: #dff6ff; }
.description-select::after { content: ''; position: absolute; right: 1rem; top: 50%; width: 7px; height: 7px; border-right: 1.5px solid #b0c4de; border-bottom: 1.5px solid #b0c4de; transform: translateY(-70%) rotate(45deg); pointer-events: none; }
.description-form textarea { resize: vertical; }
.description-form small { line-height: 1.6; color: #8fa1b8; }
.description-actions { display: flex; justify-content: flex-end; gap: 0.75rem; }

  :global(html),
  :global(body),
  :global(#app) {
      max-width: 100%;
      overflow-x: clip;
  }

  .page-wrapper {
      width: 100%;
      min-height: 100vh;
      padding: 32px 16px 56px;
      background: linear-gradient(180deg, #101820 0%, #17212c 45%, #101820 100%);
      color: #d8e4f2;
      box-sizing: border-box;
  }

  .main-container {
      width: min(1180px, 100%);
      margin: 0 auto;
  }

  .page-header {
      margin-bottom: 24px;
  }

  .back-button {
      display: inline-flex;
      color: #8fb3d9;
      text-decoration: none;
      margin-bottom: 18px;
  }

  .main-title {
      margin: 0;
      font-size: 34px;
      letter-spacing: 0;
      color: #f8fbff;
  }

  .title-icon {
      margin-right: 8px;
  }

  .subtitle {
      margin: 10px 0 0;
      color: #9fb2c8;
  }

  .admin-tabs {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 18px;
  }

  .admin-tab {
      border: 1px solid rgba(143, 179, 217, 0.26);
      background: rgba(255, 255, 255, 0.05);
      color: #b8c9da;
      border-radius: 8px;
      padding: 10px 16px;
      cursor: pointer;
  }

  .admin-tab.active {
      background: #2f80ed;
      color: #fff;
      border-color: #2f80ed;
  }

  .content-card {
      background: rgba(18, 29, 41, 0.92);
      border: 1px solid rgba(143, 179, 217, 0.18);
      border-radius: 8px;
      padding: 22px;
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.18);
  }

  .card-header-with-toggle {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      align-items: center;
      margin-bottom: 16px;
  }

  .card-title {
      margin: 0;
      font-size: 20px;
      color: #f4f8fd;
  }

  .filter-group,
  .row-actions,
  .settings-actions,
  .pagination-buttons {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
  }

  .checkbox-label {
      display: inline-flex;
      gap: 6px;
      align-items: center;
      color: #adbed0;
      font-size: 14px;
  }

  .search-input,
  .form-input,
  .cookie-textarea {
      width: 100%;
      border: 1px solid rgba(143, 179, 217, 0.26);
      background: rgba(5, 12, 20, 0.45);
      color: #edf5ff;
      border-radius: 8px;
      padding: 10px 12px;
      outline: none;
  }

  .search-input {
      width: 220px;
  }

  .table-wrapper {
      width: 100%;
      overflow: auto;
      border-radius: 8px;
      border: 1px solid rgba(143, 179, 217, 0.12);
  }

  .portfolio-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 920px;
  }

  .portfolio-table th,
  .portfolio-table td {
      padding: 13px 14px;
      border-bottom: 1px solid rgba(143, 179, 217, 0.12);
      text-align: left;
      vertical-align: middle;
  }

  .portfolio-table th {
      color: #9fbbe0;
      background: rgba(255, 255, 255, 0.04);
      font-weight: 600;
  }

  .sortable-header {
      cursor: pointer;
      user-select: none;
  }

  .key-cell,
  .remark-cell {
      max-width: 160px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
  }

  .subscription-tags {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
  }

  .subscription-tag {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 12px;
      color: #fff;
      background: #64748b;
  }

  .subscription-tag-momentum { background: #7c3aed; }
  .subscription-tag-convertible { background: #0284c7; }
  .subscription-tag-micro_cap { background: #16a34a; }
  .subscription-tag-rights_strategy { background: #dc2626; }
  .subscription-tag-lof_premium { background: #d97706; }

  .action-button,
  .button-primary,
  .button-secondary,
  .pagination-button {
      border: 0;
      border-radius: 8px;
      padding: 9px 13px;
      cursor: pointer;
      color: #fff;
      background: #334155;
      white-space: nowrap;
  }

  .button-primary,
  .edit-button {
      background: #2f80ed;
  }

  .button-secondary {
      background: rgba(148, 163, 184, 0.22);
      color: #dbe7f4;
  }

  button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
  }

  .pagination-controls {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
      margin-top: 16px;
      flex-wrap: wrap;
  }

  .pagination-button.active {
      background: #2f80ed;
  }

  .total-count,
  .form-help {
      color: #9fb2c8;
      font-size: 13px;
  }

  .no-data {
      text-align: center;
      color: #9fb2c8;
      padding: 32px;
  }

  .settings-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr);
      gap: 18px;
  }

  .settings-panel,
  .refresh-card {
      border: 1px solid rgba(143, 179, 217, 0.14);
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.035);
      padding: 18px;
  }

  .form-label {
      display: block;
      margin-bottom: 8px;
      color: #c9d8e8;
      font-weight: 600;
  }

  .cookie-textarea {
      min-height: 180px;
      resize: vertical;
      font-family: Consolas, Monaco, monospace;
      line-height: 1.5;
  }

  .status-pill {
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 13px;
  }

  .status-pill.success {
      color: #bbf7d0;
      background: rgba(34, 197, 94, 0.16);
  }

  .status-pill.warning {
      color: #fde68a;
      background: rgba(245, 158, 11, 0.16);
  }

  .summary-panel h3,
  .refresh-card h3 {
      margin: 0 0 12px;
      color: #eef6ff;
  }

  .summary-panel dl {
      margin: 0;
  }

  .summary-panel dl div {
      display: grid;
      grid-template-columns: 90px 1fr;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid rgba(143, 179, 217, 0.12);
  }

  .summary-panel dt {
      color: #9fb2c8;
  }

  .summary-panel dd {
      margin: 0;
      color: #e8f1fb;
      word-break: break-all;
  }

  .refresh-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
  }

  .refresh-card {
      display: grid;
      align-items: center;
      min-height: 0;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 16px;
  }

  .refresh-card p,
  .refresh-time {
      color: #9fb2c8;
      line-height: 1.6;
  }

  .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(2, 6, 12, 0.68);
  }

  .modal-content {
      width: min(560px, 100%);
      max-height: 90vh;
      overflow: auto;
      border-radius: 8px;
      border: 1px solid rgba(143, 179, 217, 0.22);
      background: #142131;
      color: #d8e4f2;
  }

  .edit-modal-content {
      width: min(680px, 100%);
  }

  .modal-header,
  .modal-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 18px 20px;
      border-bottom: 1px solid rgba(143, 179, 217, 0.12);
  }

  .modal-footer {
      justify-content: flex-end;
      border-top: 1px solid rgba(143, 179, 217, 0.12);
      border-bottom: 0;
  }

  .modal-header h3 {
      margin: 0;
  }

  .modal-close-button {
      border: 0;
      background: transparent;
      color: #cdd9e8;
      font-size: 24px;
      cursor: pointer;
  }

  .modal-body,
  .modal-form {
      padding: 20px;
  }

  .modal-form {
      display: grid;
      gap: 16px;
  }

  .form-group {
      display: grid;
      gap: 8px;
  }

  .form-group label {
      color: #c9d8e8;
      font-weight: 600;
  }

  .info-text {
      margin: 0;
      color: #eef6ff;
  }

  .info-text.highlight {
      color: #93c5fd;
      font-weight: 700;
  }

  .remark-input {
      min-height: 100px;
      resize: vertical;
  }

  .character-count {
      color: #8ba2b7;
      text-align: right;
      font-size: 12px;
  }

  .admin-notification-options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
  }

  .admin-notification-option {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      color: #d8e4f2;
  }

  .admin-notification-popover {
      position: absolute;
      left: 0;
      top: calc(100% + 8px);
      z-index: 2;
      display: none;
      width: min(320px, 80vw);
      box-sizing: border-box;
      padding: 12px;
      border-radius: 8px;
      background: #0f172a;
      box-shadow: 0 18px 38px rgba(0, 0, 0, 0.32);
      color: #dbeafe;
      line-height: 1.5;
  }

  .admin-notification-option:nth-last-child(-n + 2) .admin-notification-popover {
      top: auto;
      bottom: calc(100% + 8px);
  }

  .admin-notification-popover span,
  .admin-notification-popover em {
      display: block;
      margin-top: 6px;
      color: #b8c7d9;
  }

  .admin-notification-option:hover .admin-notification-popover,
  .admin-notification-option:focus-within .admin-notification-popover {
      display: block;
  }

  .modal-fade-enter-active,
  .modal-fade-leave-active {
      transition: opacity 0.18s ease;
  }

  .modal-fade-enter-from,
  .modal-fade-leave-to {
      opacity: 0;
  }

  @media (max-width: 860px) {
      .card-header-with-toggle,
      .settings-grid,
      .refresh-grid {
          grid-template-columns: 1fr;
      }

      .card-header-with-toggle {
          display: grid;
      }

      .refresh-grid {
          display: grid;
      }

      .settings-grid {
          display: grid;
      }

      .admin-notification-options {
          grid-template-columns: 1fr;
      }

      .search-input {
          width: 100%;
      }
  }

  /* Visual alignment with strategy detail pages */
  .page-wrapper {
      padding: 2.5rem 1rem 4rem;
      overflow-x: clip;
      max-width: 100%;
      box-sizing: border-box;
      color: #f4f7fb;
      background: #121212;
  }

  .main-container {
      width: min(1120px, 100%);
      max-width: 100%;
      overflow: clip;
      box-sizing: border-box;
  }

  .page-header {
      margin-bottom: 2.2rem;
      text-align: center;
      animation: fade-in-up 0.45s ease-out forwards;
  }

  .back-button {
      display: inline-block;
      margin-bottom: 1rem;
      color: #b0c4de;
      font-size: 0.9rem;
      transition: color 0.2s ease;
  }

  .back-button:hover {
      color: #0af;
  }

  .main-title {
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 0 0.6rem;
      color: #fff;
      font-size: 2.5rem;
      font-weight: 700;
      gap: 1rem;
  }

  .title-icon {
      display: inline-grid;
      width: 50px;
      height: 50px;
      margin: 0;
      color: #d7f5ff;
      background: rgb(0 170 255 / 12%);
      border: 1px solid rgb(0 170 255 / 34%);
      border-radius: 12px;
      box-shadow: 0 0 18px rgb(0 170 255 / 16%);
      place-items: center;
      font-size: 1.6rem;
  }

  .subtitle {
      margin: 0;
      color: #b0c4de;
      font-size: 1rem;
  }

  .admin-tabs {
      display: grid;
      margin-bottom: 1.5rem;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0.75rem;
      animation: fade-in-up 0.45s ease-out 0.06s both;
  }

  .admin-tab {
      display: grid;
      min-height: 70px;
      padding: 0.85rem 1rem;
      color: #b0c4de;
      text-align: left;
      background: rgb(0 0 0 / 22%);
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 8px;
      transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease;
      gap: 0.2rem;
  }

  .admin-tab strong {
      color: #f4f7fb;
      font-size: 0.98rem;
  }

  .admin-tab span {
      overflow: hidden;
      color: #8392a5;
      font-size: 0.78rem;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .admin-tab:hover,
  .admin-tab.active {
      color: #0af;
      background: rgb(0 170 255 / 10%);
      border-color: rgb(0 170 255 / 55%);
  }

  .admin-tab.active strong {
      color: #fff;
  }

  .admin-tab.active span {
      color: #9bdcff;
  }

  .content-card {
      padding: 1.25rem;
      overflow: hidden;
      box-sizing: border-box;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      box-shadow: none;
      backdrop-filter: blur(10px);
      animation: fade-in-up 0.45s ease-out 0.1s both;
  }

  .content-card:hover {
      border-color: rgb(0 170 255 / 38%);
  }

  .admin-section + .admin-section {
      margin-top: 1.25rem;
  }

  .cookie-config-card {
      padding: 1rem 1.1rem;
  }

  .cookie-config-card + .cookie-config-card {
      margin-top: 0.75rem;
  }

  .cookie-config-card.expanded {
      border-color: rgb(0 170 255 / 38%);
  }

  .cookie-config-card .card-header-with-toggle {
      align-items: center;
      margin-bottom: 0.75rem;
  }

  .cookie-card-summary-toggle {
      border-radius: 8px;
      outline: none;
      cursor: pointer;
  }

  .cookie-card-summary-toggle:focus-visible {
      box-shadow: 0 0 0 2px rgb(0 170 255 / 28%);
  }

  .cookie-card-state {
      display: flex;
      justify-content: flex-end;
      align-items: center;
  }

  .cookie-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.65rem;
  }

  .cookie-summary-item {
      display: grid;
      padding: 0.62rem 0.75rem;
      min-width: 0;
      background: rgb(0 0 0 / 16%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 6px;
      gap: 0.25rem;
  }

  .cookie-summary-item span {
      font-size: 0.76rem;
      color: #8392a5;
  }

  .cookie-summary-item strong {
      overflow: hidden;
      font-size: 0.86rem;
      color: #e8f1fb;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .cookie-editor-panel {
      margin-top: 0.85rem;
  }

  .cookie-editor-panel .cookie-textarea {
      min-height: 130px;
  }

  .card-header-with-toggle {
      align-items: flex-start;
      margin-bottom: 1.2rem;
      gap: 1rem;
  }

  .card-title {
      padding-left: 1rem;
      margin: 0 0 0.5rem;
      color: #fff;
      border-left: 4px solid #0af;
      font-size: 1.24rem;
      font-weight: 700;
  }

  .card-description {
      margin: 0;
      max-width: 680px;
      color: #b0c4de;
      font-size: 0.92rem;
      line-height: 1.7;
  }

  .filter-group {
      align-items: center;
      justify-content: flex-end;
      padding: 0.55rem;
      background: rgb(0 0 0 / 18%);
      border: 1px solid rgb(255 255 255 / 8%);
      border-radius: 8px;
  }

  .checkbox-label {
      min-height: 38px;
      color: #b0c4de;
      font-size: 0.86rem;
      white-space: nowrap;
      gap: 0.45rem;
  }

  .filter-checkbox,
  .admin-notification-option input {
      width: 16px;
      height: 16px;
      accent-color: #0af;
  }

  .search-input,
  .form-input,
  .cookie-textarea {
      color: #fff;
      background: rgb(0 0 0 / 28%);
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 6px;
      padding: 0.72rem 0.85rem;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
      box-sizing: border-box;
  }

  .search-input:focus,
  .form-input:focus,
  .cookie-textarea:focus {
      border-color: rgb(0 170 255 / 65%);
      box-shadow: 0 0 0 3px rgb(0 170 255 / 12%);
  }

  .search-input {
      width: 210px;
  }

  .table-wrapper {
      background: rgb(0 0 0 / 14%);
      border: 1px solid rgb(255 255 255 / 9%);
      overflow-x: hidden;
      max-width: 100%;
      box-sizing: border-box;
  }

  .portfolio-table th,
  .portfolio-table td {
      padding: 0.72rem 0.78rem;
      color: #b0c4de;
      border-bottom: 1px solid rgb(255 255 255 / 8%);
      font-size: 0.84rem;
      box-sizing: border-box;
  }

  .portfolio-table th {
      color: #fff;
      background: rgb(0 0 0 / 20%);
      font-size: 0.82rem;
      font-weight: 700;
      white-space: nowrap;
  }

  .portfolio-table tr:last-child td {
      border-bottom: 0;
  }

  .portfolio-table tbody tr:hover td {
      background: rgb(255 255 255 / 3%);
  }

  .subscription-tag {
      min-height: 21px;
      padding: 0.12rem 0.42rem;
      font-size: 0.7rem;
      border: 1px solid transparent;
  }

  .subscription-tag-momentum {
      color: #ffd3c5;
      background: rgb(255 87 34 / 18%);
      border-color: rgb(255 87 34 / 24%);
  }

  .subscription-tag-convertible {
      color: #d6f4ff;
      background: rgb(0 170 255 / 16%);
      border-color: rgb(0 170 255 / 24%);
  }

  .subscription-tag-micro_cap {
      color: #f7f0b2;
      background: rgb(240 230 140 / 14%);
      border-color: rgb(240 230 140 / 25%);
  }

  .subscription-tag-rights_strategy {
      color: #ffd2d2;
      background: rgb(239 68 68 / 16%);
      border-color: rgb(239 68 68 / 24%);
  }

  .subscription-tag-lof_premium {
      color: #ccf7ff;
      background: rgb(45 212 191 / 14%);
      border-color: rgb(45 212 191 / 24%);
  }

  .action-button,
  .button-primary,
  .button-secondary,
  .pagination-button {
      min-height: 32px;
      padding: 0.38rem 0.62rem;
      color: #d7e8fb;
      background: rgb(255 255 255 / 6%);
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 6px;
      transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, opacity 0.2s ease;
      font-weight: 600;
  }

  .button-primary,
  .edit-button {
      color: #dff6ff;
      background: rgb(0 170 255 / 10%);
      border-color: rgb(0 170 255 / 45%);
  }

  .action-button:hover:not(:disabled),
  .button-primary:hover:not(:disabled),
  .button-secondary:hover:not(:disabled),
  .pagination-button:hover:not(:disabled) {
      color: #fff;
      background: rgb(255 255 255 / 11%);
      border-color: rgb(0 170 255 / 45%);
  }

  .button-secondary {
      color: #cfdbe8;
      background: rgb(0 0 0 / 18%);
  }

  .pagination-controls {
      margin-top: 1rem;
      gap: 0.8rem;
  }

  .pagination-button.active {
      color: #fff;
      background: rgb(0 170 255 / 14%);
      border-color: rgb(0 170 255 / 55%);
  }

  .total-count,
  .form-help {
      color: #8392a5;
      font-size: 0.82rem;
      line-height: 1.7;
  }

  .settings-grid {
      align-items: stretch;
      grid-template-columns: minmax(0, 1.45fr) minmax(280px, 0.75fr);
      gap: 1rem;
  }

  .settings-panel,
  .refresh-card {
      position: relative;
      overflow: hidden;
      padding: 1rem;
      background: rgb(0 0 0 / 16%);
      border: 1px solid rgb(255 255 255 / 9%);
      border-radius: 8px;
  }

  .form-label {
      margin-bottom: 0.55rem;
      color: #f4f7fb;
  }

  .cookie-textarea {
      min-height: 210px;
  }

  .status-pill {
      align-self: flex-start;
      padding: 0.34rem 0.65rem;
      border: 1px solid transparent;
      font-size: 0.8rem;
      white-space: nowrap;
  }

  .status-pill.success {
      color: #b8fff8;
      background: rgb(78 205 196 / 12%);
      border-color: rgb(78 205 196 / 28%);
  }

  .status-pill.warning {
      color: #ffe7a4;
      background: rgb(244 201 93 / 12%);
      border-color: rgb(244 201 93 / 28%);
  }

  .summary-panel h3,
  .refresh-card h3 {
      margin: 0 0 0.8rem;
      color: #fff;
      font-size: 1rem;
  }

  .summary-panel dl div {
      grid-template-columns: 86px minmax(0, 1fr);
      padding: 0.7rem 0;
      border-bottom: 1px solid rgb(255 255 255 / 8%);
      gap: 0.75rem;
  }

  .summary-panel dt {
      color: #8392a5;
  }

  .summary-panel dd {
      color: #e8eef5;
  }

  .refresh-grid {
      gap: 1rem;
  }

  .refresh-card {
      min-height: 0;
      gap: 1rem;
  }

  .refresh-card::before {
      content: '';
      position: absolute;
      top: 1rem;
      bottom: 1rem;
      left: 0;
      width: 3px;
      background: #0af;
      border-radius: 999px;
  }

  .refresh-card p,
  .refresh-time {
      color: #b0c4de;
  }

  .refresh-card p {
      margin: 0;
      font-size: 0.9rem;
  }

  .refresh-time {
      display: inline-flex;
      margin-top: 0.8rem;
      color: #8392a5;
      font-size: 0.8rem;
  }

  .refresh-action {
      width: 7.5rem;
      white-space: nowrap;
  }

  .modal-backdrop {
      background: rgb(0 0 0 / 68%);
      backdrop-filter: blur(10px);
  }

  .modal-content {
      color: #f4f7fb;
      background: #101925;
      border: 1px solid rgb(124 201 255 / 20%);
      border-radius: 12px;
      box-shadow: 0 24px 80px rgb(0 0 0 / 42%);
  }

  .modal-header,
  .modal-footer {
      padding: 1rem 1.2rem;
      border-color: rgb(255 255 255 / 8%);
      gap: 0.8rem;
  }

  .modal-close-button {
      display: inline-grid;
      width: 32px;
      height: 32px;
      color: #b8cce2;
      background: rgb(255 255 255 / 6%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 8px;
      place-items: center;
      font-size: 1.2rem;
  }

  .modal-body,
  .modal-form {
      padding: 1.2rem;
  }

  .form-group label {
      color: #dce8f5;
  }

  .info-text.highlight {
      color: #0af;
  }

  .admin-notification-option {
      padding: 0.7rem;
      background: rgb(0 0 0 / 18%);
      border: 1px solid rgb(255 255 255 / 8%);
  }

  .admin-notification-popover {
      background: #101925;
      border: 1px solid rgb(124 201 255 / 20%);
      box-shadow: 0 18px 45px rgb(0 0 0 / 35%);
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

  @media (max-width: 860px) {
      .refresh-grid {
          grid-template-columns: 1fr;
      }

      .settings-grid {
          grid-template-columns: 1fr;
      }

      .filter-group {
          justify-content: stretch;
      }

      .overview-item {
          border-right: 0;
          border-bottom: 1px solid rgb(255 255 255 / 8%);
      }

      .overview-item:last-child {
          border-bottom: 0;
      }
  }

  @media (max-width: 640px) {
      .page-wrapper {
          padding: 2rem 0.8rem 3rem;
      }

      .admin-tabs {
          grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .refresh-card {
          align-items: stretch;
          grid-template-columns: 1fr;
      }

      .refresh-action {
          width: 100%;
      }

      .card-header-with-toggle {
          display: flex;
          align-items: stretch;
          flex-direction: column;
      }

      .cookie-config-card .card-header-with-toggle {
          align-items: stretch;
      }

      .cookie-card-state {
          justify-content: flex-start;
      }

      .cookie-summary-grid {
          grid-template-columns: 1fr;
      }

      .main-title {
          font-size: 2rem;
      }

      .title-icon {
          width: 44px;
          height: 44px;
      }

      .content-card {
          padding: 1rem;
      }

      .card-title {
          font-size: 1.15rem;
      }

      .settings-actions,
      .row-actions,
      .pagination-controls {
          align-items: stretch;
      }

      .settings-actions > button,
      .row-actions > button {
          flex: 1 1 auto;
      }
  }

  @media (max-width: 420px) {
      .admin-tabs {
          grid-template-columns: 1fr;
      }
  }

  .main-title .title-icon {
      width: 52px;
      height: 52px;
      margin: 0;
      color: #0af;
      background: transparent;
      border: 0;
      border-radius: 0;
      box-shadow: none;
      filter: drop-shadow(0 0 12px rgb(0 170 255 / 42%));
      font-size: initial;
  }

  .portfolio-table {
      min-width: 0;
      table-layout: fixed;
  }

  .portfolio-table th:nth-child(1),
  .portfolio-table td:nth-child(1) {
      width: 128px;
      padding-left: 1.1rem;
  }

  .portfolio-table th:nth-child(2),
  .portfolio-table td:nth-child(2) {
      width: 96px;
  }

  .portfolio-table th:nth-child(3),
  .portfolio-table td:nth-child(3) {
      width: 250px;
  }

  .portfolio-table th:nth-child(4),
  .portfolio-table td:nth-child(4) {
      width: 86px;
  }

  .portfolio-table th:nth-child(5),
  .portfolio-table td:nth-child(5) {
      width: 145px;
      white-space: nowrap;
  }

  .portfolio-table th:nth-child(6),
  .portfolio-table td:nth-child(6) {
      width: 150px;
      padding-right: 1.15rem;
  }

  .channel-cell {
      min-width: 0;
      white-space: nowrap;
  }

  .channel-pill {
      display: inline-flex;
      align-items: center;
      padding: 0.16rem 0.45rem;
      margin-right: 0.45rem;
      color: #dff6ff;
      background: rgb(0 170 255 / 10%);
      border: 1px solid rgb(0 170 255 / 34%);
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 700;
      vertical-align: middle;
      white-space: nowrap;
  }

  .subscription-tags {
      flex-wrap: wrap;
      gap: 0.3rem;
  }

  .subscription-tag {
      white-space: nowrap;
  }

  .row-actions {
      flex-wrap: nowrap;
      gap: 0.5rem;
      justify-content: flex-start;
  }

  .row-actions .action-button {
      padding-right: 0.65rem;
      padding-left: 0.65rem;
  }

  .data-drawer-card {
      padding: 0;
      transition: border-color 0.2s ease;
  }

  .data-drawer-card.expanded {
      border-color: rgb(0 170 255 / 38%);
  }

  .data-drawer-header {
      align-items: center;
      padding: 1rem 1.25rem;
      margin-bottom: 0;
  }

  .data-drawer-toggle {
      display: flex;
      flex: 1;
      align-items: center;
      padding: 0;
      min-width: 0;
      text-align: left;
      color: inherit;
      background: transparent;
      border: 0;
      outline: none;
      cursor: pointer;
      gap: 0.8rem;
  }

  .data-drawer-toggle:focus-visible {
      border-radius: 8px;
      box-shadow: 0 0 0 2px rgb(0 170 255 / 28%);
  }

  .data-drawer-heading {
      display: grid;
      min-width: 0;
      gap: 0.35rem;
  }

  .data-drawer-heading .card-title {
      padding-left: 0;
      margin: 0;
      border-left: 0;
  }

  .data-drawer-chevron {
      flex: 0 0 auto;
      width: 8px;
      height: 8px;
      margin-left: 0.3rem;
      color: #0af;
      border-right: 2px solid currentcolor;
      border-bottom: 2px solid currentcolor;
      transform: rotate(-45deg);
      transition: transform 0.2s ease;
  }

  .data-drawer-card.expanded .data-drawer-chevron {
      transform: rotate(45deg);
  }

  .data-drawer-body {
      padding: 0 1.25rem 1.25rem;
      border-top: 1px solid rgb(255 255 255 / 8%);
  }

  .data-drawer-body .collected-data-time {
      margin-top: 1rem;
  }

  .data-drawer-body .table-wrapper {
      overflow-x: auto;
  }

  .data-drawer-body .candidate-table-wrapper {
      overflow-x: auto;
  }

  .data-drawer-body .collected-data-table {
      min-width: 720px;
      table-layout: auto;
  }

  .data-drawer-body .candidate-data-table {
      width: 100%;
      min-width: 680px;
      table-layout: fixed;
  }

  .data-drawer-body .candidate-data-table th,
  .data-drawer-body .candidate-data-table td {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
  }

  .data-drawer-body .candidate-data-table th:nth-child(1),
  .data-drawer-body .candidate-data-table td:nth-child(1) {
      width: 7%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(2),
  .data-drawer-body .candidate-data-table td:nth-child(2) {
      width: 10%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(3),
  .data-drawer-body .candidate-data-table td:nth-child(3) {
      width: 11%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(4),
  .data-drawer-body .candidate-data-table td:nth-child(4) {
      width: 22%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(5),
  .data-drawer-body .candidate-data-table td:nth-child(5) {
      width: 9%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(6),
  .data-drawer-body .candidate-data-table td:nth-child(6) {
      width: 15%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(7),
  .data-drawer-body .candidate-data-table td:nth-child(7) {
      width: 13%;
  }

  .data-drawer-body .candidate-data-table th:nth-child(8),
  .data-drawer-body .candidate-data-table td:nth-child(8) {
      width: 13%;
  }

  .data-drawer-body .industry-cell {
      white-space: nowrap;
  }

  @media (max-width: 640px) {
      .data-drawer-header {
          align-items: stretch;
      }
  }
  @media (max-width: 640px) {
      .main-title .title-icon {
          width: 40px;
          height: 40px;
      }

      .portfolio-table {
          min-width: 760px;
      }

      .user-pagination :deep(.el-pagination__sizes),
      .user-pagination :deep(.el-pagination__jump) {
          display: none;
      }
  }
</style>

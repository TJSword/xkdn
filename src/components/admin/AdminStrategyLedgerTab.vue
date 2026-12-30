<template>
  <div class="admin-strategy-ledger">
    <section class="content-card admin-section">
      <div class="card-header-with-toggle">
        <div>
          <h2 class="card-title">策略账本管理</h2>
          <p class="card-description">
            每日收盘录一次总资产与出入金，自动完成份额守恒校验、全员看板刷新和已绑定用户的「投资账本」同步。
          </p>
        </div>
        <div class="header-status-group">
          <span v-if="workspace" :class="['status-pill', workspace.isBalanced ? 'success' : 'error']">
            {{ workspace.isBalanced ? '全部份额已守恒' : `发现 ${workspace.balanceErrors.length + workspace.validationErrors.length} 项异常` }}
          </span>
          <button class="button-secondary" type="button" :disabled="isLoading" @click="loadWorkspace">
            {{ isLoading ? '刷新中…' : '刷新' }}
          </button>
        </div>
      </div>

      <div class="sub-tabs" role="tablist">
        <button
          v-for="tab in subTabs"
          :key="tab.key"
          type="button"
          class="sub-tab-btn"
          :class="{ 'is-active': activeSubTab === tab.key }"
          @click="activeSubTab = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>

      <div v-if="workspace && !workspace.isBalanced" class="alert-box error">
        <strong>账本一致性告警：</strong>
        <p v-for="(err, idx) in [...workspace.validationErrors, ...workspace.balanceErrors].slice(0, 5)" :key="idx">
          {{ err.message }}
        </p>
      </div>
    </section>

    <StrategyLoading
      v-if="isLoading && !workspace"
      class="ledger-loading"
      mode="inline"
      title="正在加载策略账本后台"
      description="同步策略、参与人与流水记录"
      monogram="SLG"
    />

    <!-- 1. 每日落账 -->
    <template v-else-if="workspace && activeSubTab === 'daily'">
      <section class="content-card admin-section">
        <div class="card-header-with-toggle">
          <div>
            <h3 class="card-title">每日 10 秒落账</h3>
            <p class="card-description">无出入金时只需填收盘总资产点保存；有出入金请先在下方添加当日流水。</p>
          </div>
          <div class="inline-date-picker">
            <span class="date-picker-label">落账日期</span>
            <el-date-picker
              v-model="dailyForm.date"
              type="date"
              value-format="YYYY-MM-DD"
              format="YYYY-MM-DD"
              placeholder="选择落账日期"
              :clearable="false"
              :editable="false"
              class="ledger-date-picker"
              popper-class="admin-ledger-popper"
            />
          </div>
        </div>

        <div v-if="!workspace.strategies.length" class="empty-inline">
          <p>尚未初始化策略。</p>
          <button class="button-primary" type="button" @click="handleSeedStrategies">
            一键初始化「惊鸿策略」与「小狮子策略」
          </button>
        </div>

        <template v-else>
          <div class="daily-strategy-list">
            <div
              v-for="strategy in activeStrategies"
              :key="strategy.strategyId"
              class="daily-strategy-row"
            >
              <div class="daily-strategy-meta">
                <i class="dot" :style="{ backgroundColor: strategy.color }"></i>
                <div>
                  <strong>{{ strategy.name }}</strong>
                  <small>
                    上日 {{ strategy.latestDate || '--' }} · 收盘 {{ formatMoney(strategy.latestEndingAssets) }} ·
                    净值 {{ strategy.latestNav.toFixed(4) }}
                  </small>
                </div>
              </div>
              <input
                v-model="dailyForm.amounts[strategy.strategyId]"
                type="number"
                step="0.01"
                min="0"
                class="form-input daily-input"
                aria-label="今日收盘总资产"
                placeholder="今日收盘总资产"
              />
              <input
                v-model="dailyForm.notes[strategy.strategyId]"
                type="text"
                class="form-input daily-input"
                aria-label="管理员备注"
                placeholder="管理员备注"
              />
              <div class="daily-preview">
                <span>当日现金流 {{ formatMoneyChange(pendingCashflowSum(strategy.strategyId)) }}</span>
                <strong :class="returnClass(estimateDailyReturn(strategy))">
                  {{ formatPercent(estimateDailyReturn(strategy)) }}
                </strong>
              </div>
            </div>
          </div>

          <div v-if="dailyForm.newCashflows.length" class="cashflow-draft-panel">
            <div class="cashflow-draft-head">
              <div class="cashflow-draft-title">
                <h4>当日出入金流水</h4>
                <span class="cashflow-count-pill">{{ dailyForm.newCashflows.length }} 笔</span>
              </div>
              <div class="cashflow-draft-actions">
                <button class="button-secondary btn-xs" type="button" @click="addCashflowDraft">
                  + 继续添加
                </button>
                <button
                  class="button-secondary btn-xs"
                  type="button"
                  @click="dailyForm.newCashflows = []"
                >
                  清空
                </button>
              </div>
            </div>
            <div
              v-for="(cf, idx) in dailyForm.newCashflows"
              :key="idx"
              class="cashflow-draft-row"
            >
              <el-select
                v-model="cf.strategyId"
                class="ledger-select"
                popper-class="admin-ledger-popper"
                placeholder="选择策略"
              >
                <el-option
                  v-for="s in activeStrategies"
                  :key="s.strategyId"
                  :label="s.name"
                  :value="s.strategyId"
                />
              </el-select>
              <el-select
                v-model="cf.investorId"
                class="ledger-select"
                popper-class="admin-ledger-popper"
                placeholder="选择参与人"
                filterable
              >
                <el-option
                  v-for="inv in workspace.investors"
                  :key="inv.investorId"
                  :label="inv.displayName"
                  :value="inv.investorId"
                />
              </el-select>
              <input
                v-model="cf.amount"
                type="number"
                step="0.01"
                class="form-input"
                placeholder="转入正 / 转出负"
              />
              <el-select
                v-model="cf.type"
                class="ledger-select"
                popper-class="admin-ledger-popper"
                placeholder="类型"
              >
                <el-option
                  v-for="typeOpt in cashflowTypeOptions"
                  :key="typeOpt"
                  :label="typeOpt"
                  :value="typeOpt"
                />
              </el-select>
              <input v-model="cf.remark" type="text" class="form-input" placeholder="备注" />
              <button
                class="button-danger cashflow-remove-btn"
                type="button"
                @click="dailyForm.newCashflows.splice(idx, 1)"
              >
                移除
              </button>
            </div>
          </div>

          <div class="daily-footer-bar">
            <div class="daily-footer-left">
              <button class="add-cashflow-trigger" type="button" @click="addCashflowDraft">
                <span>+ 添加当日出入金流水</span>
                <em v-if="dailyForm.newCashflows.length">{{ dailyForm.newCashflows.length }}</em>
              </button>
              <span v-if="statusNotice" class="notice-text">{{ statusNotice }}</span>
            </div>
            <button
              class="save-daily-btn"
              type="button"
              :disabled="isSaving"
              @click="handleSaveDailyBatch"
            >
              {{ isSaving ? '校验并同步中…' : '保存当日落账并自动同步' }}
            </button>
          </div>
        </template>
      </section>

      <section v-if="selectedRecentNavStrategy" class="content-card admin-section">
        <div class="card-header-with-toggle recent-nav-header">
          <div class="recent-nav-title-group">
            <h3 class="card-title">最近 30 日母账</h3>
            <div v-if="activeStrategies.length > 1" class="recent-nav-tabs" role="tablist" aria-label="切换策略母账">
              <button
                v-for="s in activeStrategies"
                :key="s.strategyId"
                type="button"
                role="tab"
                class="recent-nav-tab"
                :class="{ 'is-active': selectedRecentNavStrategy.strategyId === s.strategyId }"
                :aria-selected="selectedRecentNavStrategy.strategyId === s.strategyId"
                @click="recentNavStrategyId = s.strategyId"
              >
                <i class="dot" :style="{ backgroundColor: s.color }"></i>
                <span>{{ s.name }}</span>
              </button>
            </div>
          </div>
          <span class="form-help">
            共 {{ selectedRecentNavStrategy.dayCount }} 天 · 活跃 {{ selectedRecentNavStrategy.memberCount }} 人
          </span>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>收盘总资产</th>
                <th>当日现金流</th>
                <th>单位净值</th>
                <th>总份额</th>
                <th>当日涨跌幅</th>
                <th>守恒</th>
                <th>备注</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="day in selectedRecentNavStrategy.recentDays" :key="day.date">
                <td>{{ day.date }}</td>
                <td>{{ formatMoney(day.endingAssets) }}</td>
                <td :class="returnClass(day.dayCashFlow)">{{ formatMoneyChange(day.dayCashFlow) }}</td>
                <td>{{ day.nav.toFixed(4) }}</td>
                <td>{{ day.totalShares.toFixed(4) }}</td>
                <td :class="returnClass(day.dailyReturn)">{{ formatPercent(day.dailyReturn) }}</td>
                <td>
                  <span :class="['status-pill', day.isBalanced ? 'success' : 'error']">
                    {{ day.isBalanced ? '正常' : `差 ${day.shareDiff}` }}
                  </span>
                </td>
                <td class="remark-cell">{{ day.adminNote || '-' }}</td>
                <td>
                  <button
                    class="button-danger btn-xs"
                    type="button"
                    @click="handleDeleteNav(selectedRecentNavStrategy.strategyId, day.date)"
                  >
                    删除
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <!-- 2. 参与人与账号绑定 -->
    <template v-else-if="workspace && activeSubTab === 'investors'">
      <section class="content-card admin-section">
        <div class="card-header-with-toggle">
          <div>
            <h3 class="card-title">参与人与账号绑定（{{ workspace.investors.length }} 人）</h3>
            <p class="card-description">按手机号搜索站内已注册用户绑定 UID，绑定后自动解锁「策略账本」入口并可同步进对方个人投资账本。</p>
          </div>
          <div class="action-group">
            <button class="button-primary" type="button" @click="openInvestorModal()">+ 新增参与人</button>
          </div>
        </div>

        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>昵称</th>
                <th>参与策略</th>
                <th>当前资产</th>
                <th>绑定账号</th>
                <th>自动同步</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!workspace.investors.length">
                <td colspan="6" class="no-data">暂无参与人，可先导入 Excel 或手动新增</td>
              </tr>
              <tr v-for="inv in workspace.investors" :key="inv.investorId">
                <td><strong>{{ inv.displayName }}</strong></td>
                <td>
                  <div v-if="investorStrategyBadges(inv).length" class="perm-pill-list">
                    <el-tooltip
                      v-for="badge in investorStrategyBadges(inv)"
                      :key="badge.strategyId"
                      :content="`${badge.name}已归档（成员看板已隐藏）`"
                      placement="top"
                      :disabled="!badge.archived"
                      popper-class="admin-ledger-popper"
                    >
                      <span
                        class="perm-pill"
                        :class="{ 'is-archived': badge.archived }"
                      >
                        <i class="dot" :style="{ backgroundColor: badge.color }"></i>
                        {{ badge.name }}
                      </span>
                    </el-tooltip>
                  </div>
                  <span v-else class="form-help">无持仓</span>
                </td>
                <td>{{ formatMoney(inv.totalAssets) }}</td>
                <td>
                  <span v-if="inv.uid" class="status-pill success">
                    {{ inv.boundPhone || inv.uid.slice(0, 8) }}
                    <template v-if="inv.boundRemark"> · {{ inv.boundRemark }}</template>
                  </span>
                  <span v-else class="form-help">未绑定</span>
                </td>
                <td>{{ inv.ledgerSync?.enabled ? '已开启' : '未开启' }}</td>
                <td>
                  <div class="row-actions">
                    <button class="action-button edit-button" type="button" @click="openBindModal(inv)">
                      绑定账号
                    </button>
                    <button class="action-button" type="button" @click="openInvestorModal(inv)">
                      编辑
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <!-- 3. 策略管理 -->
    <template v-else-if="workspace && activeSubTab === 'strategies'">
      <section class="content-card admin-section">
        <div class="card-header-with-toggle">
          <div>
            <h3 class="card-title">策略列表</h3>
            <p class="card-description">支持随时扩展多策略，每条策略独立计算单位净值与总份额。</p>
          </div>
          <div class="action-group">
            <button class="button-secondary" type="button" @click="handleSeedStrategies">
              初始化默认策略
            </button>
            <button class="button-primary" type="button" @click="openStrategyModal()">+ 新增策略</button>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>策略 ID</th>
                <th>名称</th>
                <th>最新日期</th>
                <th>总资产</th>
                <th>单位净值</th>
                <th>总份额</th>
                <th>成员数</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in workspace.strategies" :key="s.strategyId">
                <td><code>{{ s.strategyId }}</code></td>
                <td>
                  <i class="dot inline-dot" :style="{ backgroundColor: s.color }"></i>
                  {{ s.name }}
                </td>
                <td>{{ s.latestDate || '--' }}</td>
                <td>{{ formatMoney(s.latestEndingAssets) }}</td>
                <td>{{ s.latestNav.toFixed(4) }}</td>
                <td>{{ s.latestTotalShares.toFixed(4) }}</td>
                <td>{{ s.memberCount }} 人</td>
                <td>
                  <button class="action-button edit-button" type="button" @click="openStrategyModal(s)">
                    编辑
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <!-- 4. Excel 历史导入 -->
    <template v-else-if="workspace && activeSubTab === 'import'">
      <section class="content-card admin-section">
        <h3 class="card-title">腾讯文档 Excel 历史导入与逐格对账</h3>
        <p class="card-description">
          上传从腾讯文档导出的 <code>.xlsx</code> 文件。系统会先在后端试算并逐格比对净值、份额与个人资产，确认无误后再正式入库。
        </p>

        <label
          class="excel-dropzone"
          :class="{ 'is-dragging': isDraggingFile, 'has-file': Boolean(selectedFileName) }"
          @dragover.prevent="isDraggingFile = true"
          @dragleave.prevent="isDraggingFile = false"
          @drop.prevent="handleExcelFileDrop"
        >
          <input
            type="file"
            accept=".xlsx"
            class="sr-only-input"
            @change="handleExcelFileSelected"
          />
          <div class="dropzone-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="M12 18v-6" />
              <path d="m9.5 14.5 2.5-2.5 2.5 2.5" />
            </svg>
          </div>
          <div class="dropzone-copy">
            <template v-if="selectedFileName">
              <strong>{{ selectedFileName }}</strong>
              <span>{{ selectedFileSize }} · {{ parsedWorkbook ? '已解析完成' : importParseError ? '解析失败，请重新选择' : '正在解析…' }}</span>
            </template>
            <template v-else>
              <strong>点击选择或拖拽腾讯文档导出的 .xlsx 文件</strong>
              <span>支持《惊鸿策略净值记录.xlsx》《小狮子策略净值记录.xlsx》等多工作表文件</span>
            </template>
          </div>
          <span class="dropzone-action">{{ selectedFileName ? '重新选择' : '选择文件' }}</span>
        </label>

        <div v-if="parsedWorkbook" class="import-meta-grid">
          <label class="field-col">
            <span>策略 ID</span>
            <input v-model="importMeta.strategyId" class="form-input uniform-control" placeholder="策略 ID" />
          </label>
          <label class="field-col">
            <span>策略名称</span>
            <input v-model="importMeta.name" class="form-input uniform-control" placeholder="策略名称" />
          </label>
          <label class="field-col">
            <span>主题色</span>
            <div class="color-picker-field">
              <input v-model="importMeta.color" type="color" class="color-swatch-input" />
              <code class="color-hex-text">{{ importMeta.color }}</code>
            </div>
          </label>
        </div>

        <div v-if="importParseError" class="alert-box error">{{ importParseError }}</div>

        <div v-if="parsedWorkbook" class="import-preview-box">
          <div class="summary-grid">
            <div><span>母账表名</span><strong>{{ parsedWorkbook.masterSheetName }}</strong></div>
            <div><span>交易日数</span><strong>{{ parsedWorkbook.dailyRows.length }} 天</strong></div>
            <div><span>参与人数</span><strong>{{ parsedWorkbook.investors.length }} 人</strong></div>
            <div><span>出入金流水</span><strong>{{ parsedWorkbook.cashflows.length }} 笔</strong></div>
          </div>
          <p class="form-help">
            识别到的参与人：{{ parsedWorkbook.investors.join('、') }}
            <template v-if="parsedWorkbook.skippedSheets.length">
              （已跳过：{{ parsedWorkbook.skippedSheets.join('、') }}）
            </template>
          </p>

          <div v-if="parsedWorkbook.warnings.length" class="alert-box warn">
            <strong>本地现金流核对提示（{{ parsedWorkbook.warnings.length }} 条）：</strong>
            <p v-for="(warn, idx) in parsedWorkbook.warnings.slice(0, 10)" :key="idx">{{ warn }}</p>
          </div>

          <div class="action-bar">
            <button class="button-secondary" type="button" :disabled="isImporting" @click="runImport(true)">
              {{ isImporting ? '试算对账中…' : '第一步：后端试算并逐格对账' }}
            </button>
            <button
              class="button-primary"
              type="button"
              :disabled="isImporting || !importReport?.isBalanced"
              @click="runImport(false)"
            >
              第二步：确认无误，正式导入入库
            </button>
          </div>
        </div>

        <div v-if="importReport" class="import-report-box">
          <div class="summary-grid">
            <div>
              <span>份额守恒校验</span>
              <strong :class="importReport.isBalanced ? 'ok-text' : 'err-text'">
                {{ importReport.isBalanced ? '完全守恒 ✓' : '存在异常 ✗' }}
              </strong>
            </div>
            <div><span>最大净值误差</span><strong>{{ importReport.consistency.maxNavDiff }}</strong></div>
            <div><span>最大总份额误差</span><strong>{{ importReport.consistency.maxTotalSharesDiff }}</strong></div>
            <div><span>个人资产最大误差</span><strong>¥{{ importReport.consistency.maxAssetDiff }}</strong></div>
            <div><span>个人份额最大误差</span><strong>{{ importReport.consistency.maxShareDiff }}</strong></div>
            <div><span>将新建 / 复用档案</span><strong>{{ importReport.stats.newInvestorCount }} / {{ importReport.stats.reusedInvestorCount }} 人</strong></div>
          </div>

          <div
            v-if="importReport.validationErrors.length || importReport.balanceErrors.length"
            class="alert-box error"
          >
            <p v-for="(err, idx) in [...importReport.validationErrors, ...importReport.balanceErrors].slice(0, 10)" :key="idx">
              {{ err.message }}
            </p>
          </div>

          <div v-if="importReport.consistency.mismatchCount" class="alert-box warn">
            <strong>与原表格有 {{ importReport.consistency.mismatchCount }} 处差异（展示前 15 条）：</strong>
            <p v-for="(m, idx) in importReport.consistency.mismatches.slice(0, 15)" :key="idx">
              [{{ m.scope === 'master' ? '母账' : m.displayName }}] {{ m.date }} {{ m.field }}：原表 {{ m.expected }} / 重算 {{ m.actual }}（差 {{ m.diff }}）
            </p>
          </div>
        </div>
      </section>
    </template>

    <!-- Bind UID Modal -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="bindModal.visible" class="modal-backdrop" @click.self="bindModal.visible = false">
          <div class="modal-panel">
            <div class="modal-header">
              <h3>绑定账号 · {{ bindModal.investor?.displayName }}</h3>
              <ModalCloseButton aria-label="关闭" @click="bindModal.visible = false" />
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">搜索站内注册用户（手机号或备注）</label>
                <div class="search-row">
                  <input
                    v-model="bindModal.keyword"
                    type="text"
                    class="form-input"
                    placeholder="输入手机号或人员备注搜索..."
                    @keyup.enter="searchUsersForBind"
                  />
                  <button class="button-secondary" type="button" @click="searchUsersForBind">搜索</button>
                </div>

                <div v-if="bindModal.userResults.length" class="user-pick-list">
                  <button
                    v-for="u in bindModal.userResults"
                    :key="u.id"
                    type="button"
                    class="user-pick-item"
                    :class="{ 'is-selected': bindModal.uid === u.id }"
                    @click="selectBindUser(u)"
                  >
                    <strong>{{ u.phone || u.id }}</strong>
                    <span>{{ u.remark || '无备注' }} · {{ u.isVip ? '会员' : '普通用户' }}</span>
                  </button>
                </div>

                <div class="bound-current">
                  当前目标 UID：<code>{{ bindModal.uid || '未绑定' }}</code>
                  <button v-if="bindModal.uid" class="button-danger btn-xs" type="button" @click="clearBindUser">
                    清除绑定
                  </button>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="button-secondary" type="button" @click="bindModal.visible = false">取消</button>
              <button class="button-primary" type="button" :disabled="bindModal.saving" @click="saveBindModal">
                {{ bindModal.saving ? '保存中…' : '保存绑定' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Investor Modal -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="investorModal.visible" class="modal-backdrop" @click.self="investorModal.visible = false">
          <div class="modal-panel">
            <div class="modal-header">
              <h3>{{ investorModal.investorId ? '编辑参与人' : '新增参与人' }}</h3>
              <ModalCloseButton aria-label="关闭" @click="investorModal.visible = false" />
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">昵称</label>
                <input v-model="investorModal.displayName" class="form-input" maxlength="40" />
                <span class="form-help">可直接修改昵称，不影响历史流水。</span>
              </div>
              <div class="form-group">
                <label class="form-label">按策略归档状态</label>
                <div v-if="activeStrategies.length" class="strategy-archive-list">
                  <div
                    v-for="s in activeStrategies"
                    :key="s.strategyId"
                    class="strategy-archive-row"
                  >
                    <div class="strategy-archive-meta">
                      <i class="dot" :style="{ backgroundColor: s.color }"></i>
                      <span>{{ s.name }}</span>
                      <small class="holding-tag">
                        {{ investorModal.activeStrategyIds.includes(s.strategyId) ? '持仓中' : '未持仓' }}
                      </small>
                    </div>
                    <div class="archive-toggle" role="group" :aria-label="`${s.name}归档状态`">
                      <button
                        type="button"
                        class="archive-toggle-btn"
                        :class="{ 'is-active': !isStrategyArchivedInModal(s.strategyId) }"
                        @click="setStrategyArchivedInModal(s.strategyId, false)"
                      >
                        活跃
                      </button>
                      <button
                        type="button"
                        class="archive-toggle-btn is-archive-option"
                        :class="{ 'is-active': isStrategyArchivedInModal(s.strategyId) }"
                        @click="setStrategyArchivedInModal(s.strategyId, true)"
                      >
                        已归档
                      </button>
                    </div>
                  </div>
                </div>
                <span class="form-help">
                  仅对所选策略生效：归档后在该策略成员看板隐藏并收回该策略查看权限，不影响其他策略。
                </span>
              </div>
            </div>
            <div class="modal-footer">
              <button class="button-secondary" type="button" @click="investorModal.visible = false">取消</button>
              <button class="button-primary" type="button" @click="saveInvestorModal">保存</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Strategy Modal -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div v-if="strategyModal.visible" class="modal-backdrop" @click.self="strategyModal.visible = false">
          <div class="modal-panel">
            <div class="modal-header">
              <h3>{{ strategyModal.editing ? '编辑策略' : '新增策略' }}</h3>
              <ModalCloseButton aria-label="关闭" @click="strategyModal.visible = false" />
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label class="form-label">策略 ID（英文/数字/下划线）</label>
                <input
                  v-model="strategyModal.strategyId"
                  class="form-input"
                  :disabled="strategyModal.editing"
                  placeholder="例如 jinghong"
                />
              </div>
              <div class="form-group">
                <label class="form-label">策略名称</label>
                <input v-model="strategyModal.name" class="form-input" maxlength="24" />
              </div>
              <div class="modal-two-col">
                <div class="form-group">
                  <label class="form-label">主题色</label>
                  <div class="color-picker-field">
                    <input v-model="strategyModal.color" type="color" class="color-swatch-input" />
                    <code class="color-hex-text">{{ strategyModal.color }}</code>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">排序</label>
                  <input
                    v-model.number="strategyModal.sortOrder"
                    type="number"
                    min="0"
                    class="form-input uniform-control"
                  />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">策略简介（圈内可见）</label>
                <input v-model="strategyModal.description" class="form-input" maxlength="500" />
              </div>
            </div>
            <div class="modal-footer">
              <button class="button-secondary" type="button" @click="strategyModal.visible = false">取消</button>
              <button class="button-primary" type="button" @click="saveStrategyModal">保存</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { callCloudFunction } from '@/services/cloudFunction'
import {
  adminBindInvestorUid,
  adminDeleteDailyNav,
  adminGetWorkspace,
  adminImportWorkbook,
  adminSaveDailyBatch,
  adminSaveInvestor,
  adminSaveStrategy,
  adminSeedDefaultStrategies,
  type AdminInvestorRow,
  type AdminStrategyRow,
  type AdminWorkspaceData,
  type WorkbookImportReport
} from '@/services/strategyLedger'
import { parseXlsxSheets } from '@/utils/ledgerXlsxCodec'
import { parseManagedStrategyWorkbook, type ParsedManagedWorkbook } from '@/utils/strategyLedgerXlsx'

type SubTab = 'daily' | 'investors' | 'strategies' | 'import'

const subTabs: Array<{ key: SubTab; label: string }> = [
  { key: 'daily', label: '每日落账' },
  { key: 'investors', label: '参与人与绑定' },
  { key: 'strategies', label: '策略管理' },
  { key: 'import', label: 'Excel 历史导入' }
]

const cashflowTypeOptions = ['建仓', '加仓', '减仓', '清仓', '调整'] as const

const activeSubTab = ref<SubTab>('daily')
const recentNavStrategyId = ref('')
const workspace = ref<AdminWorkspaceData | null>(null)
const isLoading = ref(false)
const isSaving = ref(false)
const isImporting = ref(false)
const statusNotice = ref('')

const dailyForm = reactive({
  date: '',
  amounts: {} as Record<string, string>,
  notes: {} as Record<string, string>,
  newCashflows: [] as Array<{
    strategyId: string
    investorId: string
    amount: string
    type: string
    remark: string
  }>
})

const parsedWorkbook = ref<ParsedManagedWorkbook | null>(null)
const importParseError = ref('')
const importReport = ref<WorkbookImportReport | null>(null)
const importMeta = reactive({ strategyId: '', name: '', color: '#a78bfa' })
const isDraggingFile = ref(false)
const selectedFileName = ref('')
const selectedFileSize = ref('')

const bindModal = reactive({
  visible: false,
  saving: false,
  investor: null as AdminInvestorRow | null,
  keyword: '',
  userResults: [] as Array<{ id: string; phone: string; remark: string; isVip: boolean }>,
  uid: ''
})

const investorModal = reactive({
  visible: false,
  investorId: '',
  displayName: '',
  archivedStrategyIds: [] as string[],
  activeStrategyIds: [] as string[],
  hideAmountFromPeers: false,
  adminNote: ''
})

const strategyModal = reactive({
  visible: false,
  editing: false,
  strategyId: '',
  name: '',
  color: '#a78bfa',
  sortOrder: 0,
  description: ''
})

const showMessage = inject<
  (text: string, type?: 'info' | 'success' | 'error', duration?: number) => void
>('showMessage')

const activeStrategies = computed(() =>
  (workspace.value?.strategies || []).filter(item => !item.archived)
)

const selectedRecentNavStrategy = computed(() => {
  if (!activeStrategies.value.length) return null
  return (
    activeStrategies.value.find(item => item.strategyId === recentNavStrategyId.value) ||
    activeStrategies.value[0]
  )
})

function investorStrategyBadges(inv: AdminInvestorRow) {
  const activeSet = new Set(inv.activeStrategyIds || [])
  const archivedSet = new Set(inv.archivedStrategyIds || [])
  return activeStrategies.value
    .filter(s => activeSet.has(s.strategyId) || archivedSet.has(s.strategyId))
    .map(s => ({
      strategyId: s.strategyId,
      name: s.name,
      color: s.color || '#a78bfa',
      archived: archivedSet.has(s.strategyId)
    }))
}

function isStrategyArchivedInModal(strategyId: string) {
  return investorModal.archivedStrategyIds.includes(strategyId)
}

function setStrategyArchivedInModal(strategyId: string, archived: boolean) {
  const next = new Set(investorModal.archivedStrategyIds)
  if (archived) {
    next.add(strategyId)
  } else {
    next.delete(strategyId)
  }
  investorModal.archivedStrategyIds = [...next]
}

function notify(text: string, type: 'info' | 'success' | 'error' = 'info') {
  statusNotice.value = text
  showMessage?.(text, type)
}

async function loadWorkspace() {
  isLoading.value = true
  try {
    const data = await adminGetWorkspace()
    workspace.value = data
    if (!dailyForm.date) dailyForm.date = data.defaultEntryDate
    for (const s of data.strategies) {
      if (!(s.strategyId in dailyForm.amounts)) dailyForm.amounts[s.strategyId] = ''
      if (!(s.strategyId in dailyForm.notes)) dailyForm.notes[s.strategyId] = ''
    }
  } catch (error: any) {
    notify(error?.message || '加载策略账本后台失败', 'error')
  } finally {
    isLoading.value = false
  }
}

function pendingCashflowSum(strategyId: string) {
  return dailyForm.newCashflows
    .filter(cf => cf.strategyId === strategyId)
    .reduce((sum, cf) => sum + (Number(cf.amount) || 0), 0)
}

function estimateDailyReturn(strategy: AdminStrategyRow) {
  const ending = Number(dailyForm.amounts[strategy.strategyId])
  if (!dailyForm.amounts[strategy.strategyId] || !Number.isFinite(ending)) return 0
  if (strategy.latestEndingAssets <= 0) return 0
  const cf = pendingCashflowSum(strategy.strategyId)
  return (ending - strategy.latestEndingAssets - cf) / strategy.latestEndingAssets
}

function addCashflowDraft() {
  dailyForm.newCashflows.push({
    strategyId: activeStrategies.value[0]?.strategyId || '',
    investorId: workspace.value?.investors[0]?.investorId || '',
    amount: '',
    type: '加仓',
    remark: ''
  })
}

async function handleSeedStrategies() {
  try {
    const res = await adminSeedDefaultStrategies()
    notify(res.created.length ? `已初始化：${res.created.join(', ')}` : '默认策略已存在', 'success')
    await loadWorkspace()
  } catch (error: any) {
    notify(error?.message || '初始化失败', 'error')
  }
}

async function handleSaveDailyBatch() {
  if (!dailyForm.date || isSaving.value) return
  const entries = activeStrategies.value
    .filter(s => dailyForm.amounts[s.strategyId] !== '' && dailyForm.amounts[s.strategyId] !== undefined)
    .map(s => ({
      strategyId: s.strategyId,
      endingAssets: Number(dailyForm.amounts[s.strategyId]),
      adminNote: dailyForm.notes[s.strategyId] || ''
    }))
  const newCashflows = dailyForm.newCashflows.map(cf => ({
    strategyId: cf.strategyId,
    investorId: cf.investorId,
    amount: Number(cf.amount),
    type: cf.type,
    remark: cf.remark
  }))
  if (!entries.length && !newCashflows.length) {
    notify('请至少填一个策略的收盘总资产', 'error')
    return
  }
  isSaving.value = true
  try {
    const res = await adminSaveDailyBatch({ date: dailyForm.date, entries, newCashflows })
    notify(
      `落账成功（${res.savedEntries} 策略 / ${res.savedCashflows} 流水），已同步 ${res.syncReport.totalUpserted} 条个人账本记录`,
      'success'
    )
    dailyForm.newCashflows = []
    for (const entry of entries) {
      dailyForm.amounts[entry.strategyId] = ''
      dailyForm.notes[entry.strategyId] = ''
    }
    await loadWorkspace()
  } catch (error: any) {
    notify(error?.message || '保存落账失败', 'error')
  } finally {
    isSaving.value = false
  }
}

async function handleDeleteNav(strategyId: string, date: string) {
  if (!window.confirm(`确认删除 ${date} 的收盘总资产记录吗？`)) return
  try {
    await adminDeleteDailyNav(strategyId, date)
    notify(`已删除 ${date} 记录`, 'success')
    await loadWorkspace()
  } catch (error: any) {
    notify(error?.message || '删除失败', 'error')
  }
}

function openInvestorModal(inv?: AdminInvestorRow) {
  investorModal.investorId = inv?.investorId || ''
  investorModal.displayName = inv?.displayName || ''
  investorModal.archivedStrategyIds = inv?.archivedStrategyIds ? [...inv.archivedStrategyIds] : []
  investorModal.activeStrategyIds = inv?.activeStrategyIds ? [...inv.activeStrategyIds] : []
  investorModal.hideAmountFromPeers = Boolean(inv?.hideAmountFromPeers)
  investorModal.adminNote = inv?.adminNote || ''
  investorModal.visible = true
}

async function saveInvestorModal() {
  try {
    await adminSaveInvestor({
      investorId: investorModal.investorId || undefined,
      displayName: investorModal.displayName,
      archivedStrategyIds: [...investorModal.archivedStrategyIds],
      hideAmountFromPeers: investorModal.hideAmountFromPeers,
      adminNote: investorModal.adminNote
    })
    investorModal.visible = false
    notify('参与人已保存', 'success')
    await loadWorkspace()
  } catch (error: any) {
    notify(error?.message || '保存失败', 'error')
  }
}

function openStrategyModal(s?: AdminStrategyRow) {
  strategyModal.editing = Boolean(s)
  strategyModal.strategyId = s?.strategyId || ''
  strategyModal.name = s?.name || ''
  strategyModal.color = s?.color || '#a78bfa'
  strategyModal.sortOrder = s?.sortOrder ?? (workspace.value?.strategies.length || 0)
  strategyModal.description = s?.description || ''
  strategyModal.visible = true
}

async function saveStrategyModal() {
  try {
    await adminSaveStrategy({
      strategyId: strategyModal.strategyId,
      name: strategyModal.name,
      color: strategyModal.color,
      sortOrder: strategyModal.sortOrder,
      description: strategyModal.description
    })
    strategyModal.visible = false
    notify('策略已保存', 'success')
    await loadWorkspace()
  } catch (error: any) {
    notify(error?.message || '保存策略失败', 'error')
  }
}

function openBindModal(inv: AdminInvestorRow) {
  bindModal.investor = inv
  bindModal.uid = inv.uid || ''
  bindModal.keyword = inv.boundPhone || ''
  bindModal.userResults = []
  bindModal.visible = true
}

async function searchUsersForBind() {
  try {
    const res: any = await callCloudFunction({
      name: 'getUsers',
      data: { page: 1, limit: 10, searchKeyword: bindModal.keyword }
    })
    if (!res.result?.success) throw new Error(res.result?.message || '搜索用户失败')
    bindModal.userResults = res.result.data.users || []
  } catch (error: any) {
    notify(error?.message || '搜索用户失败', 'error')
  }
}

function selectBindUser(user: { id: string; phone: string }) {
  bindModal.uid = user.id
}

function clearBindUser() {
  bindModal.uid = ''
}

async function saveBindModal() {
  if (!bindModal.investor || bindModal.saving) return
  bindModal.saving = true
  try {
    await adminBindInvestorUid({
      investorId: bindModal.investor.investorId,
      uid: bindModal.uid
    })
    bindModal.visible = false
    notify('绑定设置已保存', 'success')
    await loadWorkspace()
  } catch (error: any) {
    notify(error?.message || '保存绑定失败', 'error')
  } finally {
    bindModal.saving = false
  }
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

async function processExcelFile(file?: File) {
  importParseError.value = ''
  parsedWorkbook.value = null
  importReport.value = null
  if (!file) {
    selectedFileName.value = ''
    selectedFileSize.value = ''
    return
  }
  selectedFileName.value = file.name
  selectedFileSize.value = formatFileSize(file.size)
  try {
    const sheets = await parseXlsxSheets(file)
    const parsed = parseManagedStrategyWorkbook(sheets, file.name)
    parsedWorkbook.value = parsed
    importMeta.strategyId = parsed.strategy.strategyId
    importMeta.name = parsed.strategy.name
    importMeta.color = parsed.strategy.color
  } catch (error: any) {
    importParseError.value = error?.message || '解析 Excel 失败'
  }
}

async function handleExcelFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  await processExcelFile(file)
  input.value = ''
}

async function handleExcelFileDrop(event: DragEvent) {
  isDraggingFile.value = false
  const file = event.dataTransfer?.files?.[0]
  if (!file) return
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    selectedFileName.value = file.name
    selectedFileSize.value = formatFileSize(file.size)
    parsedWorkbook.value = null
    importReport.value = null
    importParseError.value = '仅支持 .xlsx 格式的 Excel 工作簿'
    return
  }
  await processExcelFile(file)
}

async function runImport(dryRun: boolean) {
  if (!parsedWorkbook.value || isImporting.value) return
  if (!dryRun && !window.confirm(`确认将「${importMeta.name}」的历史数据正式导入并覆盖该策略现有数据吗？`)) {
    return
  }
  isImporting.value = true
  try {
    const report = await adminImportWorkbook({
      dryRun,
      strategy: {
        strategyId: importMeta.strategyId,
        name: importMeta.name,
        color: importMeta.color
      },
      dailyRows: parsedWorkbook.value.dailyRows,
      investors: parsedWorkbook.value.investors,
      cashflows: parsedWorkbook.value.cashflows,
      expectedCheckpoints: parsedWorkbook.value.expectedCheckpoints
    })
    importReport.value = report
    if (!dryRun) {
      notify(
        `导入完成！共 ${report.stats.dayCount} 天，${report.stats.investorCount} 人，${report.stats.cashflowCount} 笔流水`,
        'success'
      )
      await loadWorkspace()
    } else {
      notify(
        report.isBalanced ? '试算校验通过，份额完全守恒！' : '试算发现异常，请先核查',
        report.isBalanced ? 'success' : 'error'
      )
    }
  } catch (error: any) {
    notify(error?.message || (dryRun ? '试算失败' : '导入失败'), 'error')
  } finally {
    isImporting.value = false
  }
}

function formatMoney(value: number) {
  return `¥${Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

function formatMoneyChange(value: number) {
  const num = Number(value || 0)
  const abs = Math.abs(num).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
  return `${num > 0 ? '+' : num < 0 ? '-' : ''}¥${abs}`
}

function formatPercent(value: number) {
  const pct = Number(value || 0) * 100
  return `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`
}

function returnClass(value: number) {
  if (!Number.isFinite(value) || Math.abs(value) < 1e-8) return ''
  return value > 0 ? 'pos-text' : 'neg-text'
}

onMounted(() => {
  void loadWorkspace()
})
</script>

<style scoped>
@import './admin-common.css';

.card-description {
  max-width: none;
}

.header-status-group,
.action-group {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.status-pill.error {
  color: #fecaca;
  background: rgb(239 68 68 / 16%);
  border-color: rgb(239 68 68 / 38%);
}

.sub-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  padding: 4px;
  margin-top: 0.5rem;
  background: rgb(10 18 30 / 68%);
  border: 1px solid rgb(148 180 210 / 16%);
  border-radius: 10px;
  gap: 4px;
}

.sub-tab-btn {
  padding: 0.42rem 0.92rem;
  font-size: 0.85rem;
  font-family: inherit;
  color: #9cb0c6;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 7px;
  transition:
    color var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    background var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    border-color var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    box-shadow var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease),
    transform var(--xk-dur-fast, 140ms) var(--xk-ease-out, ease);
  font-weight: 500;
  cursor: pointer;
}

.sub-tab-btn:hover:not(.is-active) {
  color: #eef6ff;
  background: rgb(56 189 248 / 8%);
}

.sub-tab-btn:active {
  transform: scale(0.98);
}

.sub-tab-btn.is-active {
  color: #fff;
  background: linear-gradient(135deg, rgb(56 189 248 / 22%), rgb(14 165 233 / 12%));
  border-color: rgb(56 189 248 / 50%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 12%),
    0 0 12px rgb(56 189 248 / 16%);
  font-weight: 600;
}

.alert-box {
  padding: 0.8rem 1rem;
  margin-top: 1rem;
  font-size: 0.86rem;
  border-radius: 8px;
  line-height: 1.5;
}

.alert-box.error {
  color: #fecaca;
  background: rgb(239 68 68 / 14%);
  border: 1px solid rgb(239 68 68 / 35%);
}

.alert-box.warn {
  color: #fde68a;
  background: rgb(245 158 11 / 12%);
  border: 1px solid rgb(245 158 11 / 32%);
}

.alert-box p {
  margin: 0.25rem 0 0;
}

.ledger-loading {
  margin-top: 1.5rem;
}

.inline-date-picker {
  display: flex;
  align-items: center;
  font-size: 0.88rem;
  white-space: nowrap;
  gap: 0.55rem;
}

.date-picker-label {
  font-size: 0.86rem;
  color: #9fb2c7;
}

/* stylelint-disable selector-class-pattern */
.inline-date-picker :deep(.el-date-editor.el-input) {
  width: 118px;
  height: 38px;
}

.inline-date-picker :deep(.el-input__suffix) {
  display: none;
}

.ledger-select {
  width: 100%;
}

.inline-date-picker :deep(.el-input__wrapper),
.ledger-select :deep(.el-select__wrapper) {
  padding: 0 0.75rem;
  height: 38px;
  min-height: 38px;
  font-size: 0.86rem;
  background: rgb(0 0 0 / 28%);
  border-radius: 6px;
  box-shadow: 0 0 0 1px rgb(255 255 255 / 12%) inset;
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
}

.inline-date-picker :deep(.el-input__wrapper) {
  padding: 0 0.6rem;
}

.inline-date-picker :deep(.el-input__prefix-inner > :last-child) {
  margin-right: 6px;
}

.inline-date-picker :deep(.el-input__inner) {
  padding-right: 0;
  color: #f8fafc;
}

.inline-date-picker :deep(.el-input__wrapper:hover),
.ledger-select :deep(.el-select__wrapper:hover) {
  box-shadow: 0 0 0 1px rgb(0 170 255 / 45%) inset;
}

.inline-date-picker :deep(.el-input__wrapper.is-focus),
.ledger-select :deep(.el-select__wrapper.is-focused) {
  box-shadow:
    0 0 0 1px rgb(0 170 255 / 70%) inset,
    0 0 0 3px rgb(0 170 255 / 12%);
}

.inline-date-picker :deep(.el-input__prefix),
.ledger-select :deep(.el-select__caret) {
  color: #9fb2c7;
}

.ledger-select :deep(.el-select__selected-item),
.ledger-select :deep(.el-select__placeholder) {
  color: #f8fafc;
}

.ledger-select :deep(.el-select__placeholder.is-transparent) {
  color: #7f93a8;
}
/* stylelint-enable selector-class-pattern */

.daily-strategy-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.daily-strategy-row {
  display: grid;
  align-items: center;
  padding: 0.65rem 0.85rem;
  background: rgb(0 0 0 / 20%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 10px;
  grid-template-columns: minmax(190px, 1.2fr) minmax(170px, 1fr) minmax(170px, 1fr) auto;
  gap: 0.8rem;
}

.daily-input {
  padding: 0.45rem 0.75rem;
  height: 38px;
  font-size: 0.86rem;
}

.daily-strategy-meta {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.daily-strategy-meta small {
  display: block;
  margin-top: 2px;
  font-size: 0.78rem;
  color: #94a3b8;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.inline-dot {
  display: inline-block;
  margin-right: 6px;
}

.field-col {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.8rem;
  color: #94a3b8;
}

.daily-preview {
  display: flex;
  align-items: flex-end;
  font-size: 0.8rem;
  white-space: nowrap;
  color: #94a3b8;
  flex-direction: column;
  gap: 0.2rem;
}

.daily-preview strong {
  font-size: 1.05rem;
}

.cashflow-draft-panel {
  padding: 0.75rem 0.85rem;
  margin-top: 0.75rem;
  background: rgb(0 0 0 / 20%);
  border: 1px solid rgb(56 189 248 / 22%);
  border-radius: 10px;
}

.cashflow-draft-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
  gap: 0.5rem;
}

.cashflow-draft-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.cashflow-draft-head h4 {
  margin: 0;
  font-size: 0.9rem;
  color: #e2e8f0;
}

.cashflow-count-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.1rem 0.5rem;
  font-size: 0.74rem;
  color: #7dd3fc;
  background: rgb(0 170 255 / 16%);
  border: 1px solid rgb(56 189 248 / 32%);
  border-radius: 999px;
}

.cashflow-draft-actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.cashflow-draft-row {
  display: grid;
  align-items: center;
  margin-top: 0.5rem;
  grid-template-columns: 1fr 1fr 1fr 0.8fr 1.2fr auto;
  gap: 0.5rem;
}

.cashflow-draft-row .form-input {
  padding: 0.45rem 0.75rem;
  height: 38px;
  font-size: 0.86rem;
}

.cashflow-remove-btn {
  padding: 0 0.65rem;
  height: 30px;
  min-height: 30px;
  font-size: 0.78rem;
  font-weight: 500;
}

.daily-footer-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  padding-top: 0.9rem;
  margin-top: 0.95rem;
  border-top: 1px solid rgb(255 255 255 / 8%);
  gap: 0.75rem;
}

.daily-footer-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.add-cashflow-trigger {
  display: inline-flex;
  align-items: center;
  padding: 0 0.95rem;
  height: 38px;
  font-size: 0.85rem;
  color: #b8cde3;
  background: rgb(255 255 255 / 3%);
  border: 1px dashed rgb(148 180 210 / 32%);
  border-radius: 8px;
  transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease;
  gap: 0.45rem;
  font-weight: 500;
  cursor: pointer;
}

.add-cashflow-trigger:hover {
  color: #e0f2fe;
  background: rgb(0 170 255 / 10%);
  border-color: rgb(56 189 248 / 55%);
}

.add-cashflow-trigger em {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0 0.4rem;
  min-width: 18px;
  height: 18px;
  font-size: 0.74rem;
  color: #dff6ff;
  background: rgb(0 170 255 / 24%);
  border-radius: 999px;
  font-style: normal;
  font-weight: 700;
}

.save-daily-btn {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0 1.35rem;
  height: 38px;
  font-size: 0.88rem;
  white-space: nowrap;
  color: #eef8ff;
  background: linear-gradient(135deg, rgb(14 165 233 / 30%), rgb(56 189 248 / 16%));
  border: 1px solid rgb(56 189 248 / 58%);
  border-radius: 8px;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 14%), 0 6px 18px rgb(0 170 255 / 16%);
  transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
  font-weight: 600;
  cursor: pointer;
}

.save-daily-btn:hover:not(:disabled) {
  color: #fff;
  background: linear-gradient(135deg, rgb(14 165 233 / 44%), rgb(56 189 248 / 24%));
  border-color: rgb(56 189 248 / 82%);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 18%), 0 8px 22px rgb(0 170 255 / 26%);
}

.save-daily-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.action-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.8rem;
  margin-top: 1rem;
}

.notice-text {
  font-size: 0.86rem;
  color: #a7f3d0;
}

.table-wrapper {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}

.data-table th,
.data-table td {
  padding: 0.62rem 0.65rem;
  font-size: 0.86rem;
  text-align: left;
  white-space: nowrap;
  border-bottom: 1px solid rgb(255 255 255 / 8%);
}

.data-table th {
  color: #94a3b8;
}

.no-data {
  padding: 1.5rem;
  text-align: center;
  color: #94a3b8;
}

.row-actions {
  display: flex;
  gap: 0.45rem;
}

.btn-xs {
  padding: 0.25rem 0.55rem;
  min-height: 26px;
  font-size: 0.76rem;
}

.sr-only-input {
  position: absolute;
  overflow: hidden;
  padding: 0;
  margin: -1px;
  width: 1px;
  height: 1px;
  white-space: nowrap;
  border: 0;
  clip: rect(0, 0, 0, 0);
}

.excel-dropzone {
  display: flex;
  align-items: center;
  padding: 1rem 1.15rem;
  margin-top: 1rem;
  background: linear-gradient(135deg, rgb(255 255 255 / 4%), rgb(0 170 255 / 4%));
  border: 1.5px dashed rgb(148 163 184 / 35%);
  border-radius: 12px;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
  gap: 0.95rem;
  cursor: pointer;
}

.excel-dropzone:hover,
.excel-dropzone.is-dragging {
  background: linear-gradient(135deg, rgb(0 170 255 / 10%), rgb(167 139 250 / 10%));
  border-color: rgb(0 170 255 / 65%);
  box-shadow: 0 0 0 3px rgb(0 170 255 / 12%);
}

.excel-dropzone.has-file {
  background: linear-gradient(135deg, rgb(52 211 153 / 8%), rgb(0 170 255 / 6%));
  border-style: solid;
  border-color: rgb(52 211 153 / 45%);
}

.dropzone-icon {
  display: grid;
  width: 42px;
  height: 42px;
  color: #38bdf8;
  background: rgb(56 189 248 / 12%);
  border: 1px solid rgb(56 189 248 / 28%);
  border-radius: 10px;
  flex-shrink: 0;
  place-items: center;
}

.excel-dropzone.has-file .dropzone-icon {
  color: #34d399;
  background: rgb(52 211 153 / 14%);
  border-color: rgb(52 211 153 / 32%);
}

.dropzone-icon svg {
  width: 21px;
  height: 21px;
}

.dropzone-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 0.2rem;
}

.dropzone-copy strong {
  overflow: hidden;
  font-size: 0.92rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #f1f5f9;
}

.dropzone-copy span {
  font-size: 0.79rem;
  color: #94a3b8;
}

.dropzone-action {
  display: inline-flex;
  align-items: center;
  padding: 0 0.9rem;
  height: 34px;
  font-size: 0.82rem;
  white-space: nowrap;
  color: #dff6ff;
  background: rgb(0 170 255 / 14%);
  border: 1px solid rgb(0 170 255 / 42%);
  border-radius: 8px;
  font-weight: 600;
  flex-shrink: 0;
}

.import-meta-grid {
  display: grid;
  margin-top: 0.95rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.8rem;
}

.uniform-control {
  height: 42px;
  line-height: normal;
}

.color-picker-field {
  display: flex;
  align-items: center;
  padding: 0 0.75rem;
  height: 42px;
  background: rgb(0 0 0 / 28%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 6px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  box-sizing: border-box;
  gap: 0.6rem;
}

.color-picker-field:focus-within {
  border-color: rgb(0 170 255 / 65%);
  box-shadow: 0 0 0 3px rgb(0 170 255 / 12%);
}

.color-swatch-input {
  padding: 0;
  width: 26px;
  height: 26px;
  background: transparent;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 5px;
  flex-shrink: 0;
  cursor: pointer;
}

.color-swatch-input::-webkit-color-swatch-wrapper {
  padding: 0;
}

.color-swatch-input::-webkit-color-swatch {
  border: 0;
  border-radius: 4px;
}

.color-hex-text {
  font-size: 0.86rem;
  text-transform: uppercase;
  color: #e2e8f0;
  letter-spacing: 0.03em;
}

.modal-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
}

.modal-two-col .form-label {
  margin-bottom: 0;
}

.import-preview-box,
.import-report-box {
  padding: 1rem;
  margin-top: 1rem;
  background: rgb(0 0 0 / 22%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 10px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.summary-grid div {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.summary-grid span {
  font-size: 0.78rem;
  color: #94a3b8;
}

.summary-grid strong {
  font-size: 1.05rem;
}

.ok-text {
  color: #34d399;
}

.err-text {
  color: #f87171;
}

.pos-text {
  color: #f87171;
}

.neg-text {
  color: #34d399;
}

.empty-inline {
  padding: 1.5rem 0;
  text-align: center;
}

.modal-backdrop {
  position: fixed;
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
  background: var(--xk-modal-backdrop);
  backdrop-filter: var(--xk-modal-blur);
  inset: 0;
}

.modal-panel {
  overflow: auto;
  width: min(560px, 100%);
  max-height: 90vh;
  color: #f4f7fb;
  background: var(--xk-modal-surface);
  border: 1px solid var(--xk-modal-border);
  border-radius: var(--xk-modal-radius);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 7%), var(--xk-modal-shadow);
}

.modal-header,
.modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.2rem;
  border-bottom: 1px solid rgb(255 255 255 / 8%);
  gap: 0.8rem;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.06rem;
  color: #f8fafc;
  font-weight: 700;
}

.modal-body {
  display: grid;
  padding: 1.2rem;
  gap: 16px;
}

.modal-body .form-group {
  display: grid;
  gap: 8px;
}

.modal-body .form-label {
  margin-bottom: 0;
  font-size: 0.88rem;
  color: #dce8f5;
  font-weight: 600;
}

.modal-body .form-input {
  padding: 0.45rem 0.75rem;
  height: 38px;
  font-size: 0.86rem;
}

.modal-body .color-picker-field {
  height: 38px;
}

.modal-footer {
  justify-content: flex-end;
  border-top: 1px solid rgb(255 255 255 / 8%);
  border-bottom: 0;
}

.modal-footer > button {
  padding: 0.4rem 0.95rem;
  min-height: 34px;
  font-size: 0.86rem;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-active .modal-panel,
.modal-fade-leave-active .modal-panel {
  transition: transform 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .modal-panel,
.modal-fade-leave-to .modal-panel {
  transform: scale(0.96);
}

.search-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.search-row .form-input {
  height: 38px;
}

.search-row > button {
  padding: 0 0.9rem;
  height: 38px;
  font-size: 0.86rem;
  flex-shrink: 0;
}

.user-pick-list {
  display: flex;
  overflow-y: auto;
  max-height: 180px;
  flex-direction: column;
  gap: 0.4rem;
}

.user-pick-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.55rem 0.75rem;
  color: #e2e8f0;
  background: rgb(255 255 255 / 4%);
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 8px;
  cursor: pointer;
}

.user-pick-item.is-selected {
  background: rgb(0 170 255 / 18%);
  border-color: rgb(0 170 255 / 65%);
}

.bound-current {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.86rem;
  color: #cbd5e1;
}

.perm-pill-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}

.perm-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-size: 0.78rem;
  color: #e2e8f0;
  background: rgb(255 255 255 / 6%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 999px;
  gap: 0.35rem;
}

.perm-pill.is-archived {
  color: #fde68a;
  background: rgb(245 158 11 / 14%);
  border-color: rgb(245 158 11 / 38%);
  cursor: help;
}

.strategy-archive-list {
  display: flex;
  padding: 0.55rem 0.7rem;
  background: rgb(0 0 0 / 24%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 8px;
  flex-direction: column;
  gap: 0.5rem;
}

.strategy-archive-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.35rem 0.2rem;
  gap: 0.75rem;
}

.strategy-archive-row + .strategy-archive-row {
  padding-top: 0.55rem;
  border-top: 1px solid rgb(255 255 255 / 6%);
}

.strategy-archive-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.88rem;
  color: #e2e8f0;
}

.holding-tag {
  padding: 1px 6px;
  font-size: 0.72rem;
  color: #9fb2c7;
  background: rgb(148 163 184 / 14%);
  border-radius: 999px;
}

.archive-toggle {
  display: inline-flex;
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 6px;
  flex-shrink: 0;
}

.archive-toggle-btn {
  padding: 0.25rem 0.65rem;
  font-size: 0.78rem;
  color: #9fb2c7;
  background: transparent;
  border: 0;
  transition: background 0.18s ease, color 0.18s ease;
  cursor: pointer;
}

.archive-toggle-btn.is-active {
  color: #f8fafc;
  background: rgb(0 170 255 / 24%);
  font-weight: 600;
}

.archive-toggle-btn.is-archive-option.is-active {
  color: #fde68a;
  background: rgb(245 158 11 / 22%);
}

.recent-nav-header {
  align-items: center;
}

.recent-nav-title-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.9rem;
}

.recent-nav-title-group .card-title {
  margin-bottom: 0;
}

.recent-nav-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.recent-nav-tab {
  display: inline-flex;
  align-items: center;
  padding: 0.28rem 0.72rem;
  font-size: 0.82rem;
  color: #cbd5e1;
  background: rgb(255 255 255 / 4%);
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 999px;
  transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
  gap: 0.4rem;
  cursor: pointer;
}

.recent-nav-tab:hover {
  border-color: rgb(0 170 255 / 42%);
}

.recent-nav-tab.is-active {
  color: #f8fafc;
  background: rgb(0 170 255 / 20%);
  border-color: rgb(0 170 255 / 58%);
  font-weight: 600;
}

@media (max-width: 900px) {
  .daily-strategy-row {
    grid-template-columns: 1fr;
  }

  .cashflow-draft-row {
    grid-template-columns: 1fr 1fr;
  }

  .import-meta-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .daily-footer-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .save-daily-btn {
    width: 100%;
  }

  .excel-dropzone {
    flex-wrap: wrap;
  }

  .modal-two-col {
    grid-template-columns: 1fr;
  }
}
</style>

<style>
/* stylelint-disable selector-class-pattern */
.admin-ledger-popper.el-popper {
  --el-bg-color-overlay: #101a28;
  --el-bg-color: #101a28;
  --el-border-color-light: rgb(148 180 210 / 22%);
  --el-border-color-lighter: rgb(148 180 210 / 12%);
  --el-text-color-primary: #f1f5f9;
  --el-text-color-regular: #cbd5e1;
  --el-text-color-secondary: #8ea3ba;
  --el-text-color-placeholder: #7f93a8;
  --el-fill-color-light: rgb(56 189 248 / 12%);
  --el-color-primary: #38bdf8;

  background: #101a28;
  border: 1px solid rgb(148 180 210 / 24%);
  border-radius: 10px;
  box-shadow: 0 16px 40px rgb(0 0 0 / 55%);
}

.admin-ledger-popper.el-popper .el-popper__arrow::before {
  background: #101a28;
  border-color: rgb(148 180 210 / 24%);
}

.admin-ledger-popper .el-select-dropdown__list {
  padding: 4px;
}

.admin-ledger-popper .el-select-dropdown__item {
  padding: 0 12px;
  margin: 1px 0;
  height: 34px;
  font-size: 0.86rem;
  color: #cbd5e1;
  border-radius: 6px;
  line-height: 34px;
}

.admin-ledger-popper .el-select-dropdown__item.is-hovering,
.admin-ledger-popper .el-select-dropdown__item:hover {
  color: #f8fafc;
  background: rgb(56 189 248 / 13%);
}

.admin-ledger-popper .el-select-dropdown__item.is-selected {
  color: #7dd3fc;
  background: rgb(0 170 255 / 18%);
  font-weight: 600;
}

.admin-ledger-popper .el-date-picker {
  color: #cbd5e1;
  background: transparent;
}

.admin-ledger-popper .el-date-picker__header-label,
.admin-ledger-popper .el-picker-panel__icon-btn {
  color: #e2e8f0;
}

.admin-ledger-popper .el-date-picker__header-label:hover,
.admin-ledger-popper .el-picker-panel__icon-btn:hover {
  color: #38bdf8;
}

.admin-ledger-popper .el-date-table th {
  color: #8ea3ba;
  border-bottom-color: rgb(148 180 210 / 12%);
}

.admin-ledger-popper .el-date-table td.available:hover .el-date-table-cell__text {
  color: #f8fafc;
  background: rgb(56 189 248 / 18%);
}

.admin-ledger-popper .el-date-table td.current:not(.disabled) .el-date-table-cell__text {
  color: #06101c;
  background: #38bdf8;
  font-weight: 700;
}

.admin-ledger-popper .el-date-table td.today .el-date-table-cell__text {
  color: #38bdf8;
}

.admin-ledger-popper .el-date-table td.current.today .el-date-table-cell__text {
  color: #06101c;
}
/* stylelint-enable selector-class-pattern */
</style>

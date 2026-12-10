<template>
  <div class="page-wrapper">
    <div class="main-container">

      <!-- 策略中心已统一展示标题，暂时保留原页头供恢复。
      <div class="page-header">
        <router-link to="/home" class="back-button">
          ← 返回主页
        </router-link>
        <h1 class="main-title">
          <FeaturePageIcon class="title-icon" type="micro-cap" />
          微盘股策略
        </h1>
        <p class="subtitle">
          用量化纪律追踪指数，捕捉市场深处的规模因子。
        </p>
      </div>
      -->

      <StrategyLoading
        v-if="isLoading"
        title="正在同步微盘股策略"
        description="读取最新组合、纪律状态与回测数据"
        monogram="MICRO"
        icon-type="micro-cap"
        :steps="['组合筛选', '纪律状态', '风险收益']"
      />

      <div v-else class="content-grid">

        <div class="strategy-intro-grid">
          <div class="content-card risk-warning-card">
            <h2 class="card-title">极端风险警告</h2>
            <p class="card-description">
              微盘股策略是所有策略中风险等级最高的。该策略所追踪的指数成分股普遍规模小、基本面不确定性强，导致整体波动极为剧烈，可能在短期内出现超过50%甚至更多的净值回撤。
              同时，成分股的流动性风险可能传导至策略本身。<strong>本策略只适合风险承受能力极强的投资者，且投入资金必须是完全可以承受损失的闲钱。</strong>
            </p>
            <p class="card-description">
              参与本策略须严守仓位红线：严禁叠加杠杆，切勿动用短期备用资金，做好承受极端流动性收缩与连续回撤的准备。
            </p>
            <div class="strategy-facts-grid" aria-label="策略要素速览">
              <div class="strategy-fact-item">
                <span>配置标的</span>
                <strong>A 股主板小市值股票</strong>
              </div>
              <div class="strategy-fact-item">
                <span>持仓结构</span>
                <strong>10 只股票 · 目标单只 10%</strong>
              </div>
              <div class="strategy-fact-item">
                <span>调仓节奏</span>
                <strong>交易日 14:20 检查 · 前 10 买 / 前 20 持</strong>
              </div>
              <div class="strategy-fact-item">
                <span>风控红线</span>
                <strong>卫星仓位 ≤ 20% · 仅用闲钱严禁杠杆</strong>
              </div>
            </div>
          </div>

          <div class="content-card">
            <h2 class="card-title">组合思想</h2>
            <p class="card-description">
              本策略并非主动挖掘个股，而是通过量化模型紧密追踪<b>万得微盘股指数</b>，旨在系统性地捕获A股市场的“规模因子”溢价。
            </p>
            <ul class="idea-list">
              <li><b>规模因子溢价：</b> 学术与历史数据均表明，长期来看，小市值公司的整体回报率倾向于超越大市值公司。本策略的目标正是捕获这种由“规模”这一因子本身带来的系统性超额收益。</li>
              <li><b>每日排名检查：</b> 模型在每个交易日根据最新市场数据更新候选排名。现有持仓仍在前20名便继续持有，空位从前10名补足，以减少不必要的换手。</li>
              <li><b>作为“卫星”配置：</b> 鉴于微盘股的高波动特性，它适合作为投资组合中的“卫星”部分，用以增强整体收益弹性。建议配置比例不超过总投资资产的20%，并做好长期持有的准备。</li>
              <li><b>仓位动态再平衡：</b> 每日检查实际权重，单只持仓超过 12% 时降至 10% 并补给低权重标的，避免单一微盘股过度主导组合波动。</li>
            </ul>
          </div>
        </div>
        <div v-if="canViewPremiumContent" class="content-card">
          <div class="holdings-card-header">
            <h2 class="card-title">最新持仓与调仓建议</h2>
            <div class="holdings-actions">
              <StrategyUpdateBadge accent="#d9c06c">更新时间：{{ formattedDate }}</StrategyUpdateBadge>
              <button v-if="isAdmin" type="button" class="ranking-icon-button" title="查看实时微盘排名前20名"
                aria-label="查看实时微盘排名前20名" @click="openRanking">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7M3 20h18" />
                </svg>
              </button>
            </div>
          </div>
          <div class="holdings-note">
            <strong>前 10 买入，前 20 持有</strong>
            <span>模型每日根据最新市场数据生成候选排名；现有持仓位于前 20 名便继续持有，排名第 21 名及以后才调出。</span>
          </div>
          <div class="rank-rule-strip" aria-label="排名缓冲规则">
            <span class="entry">第 1—10 名 · 买入候选区</span>
            <span class="buffer">第 11—20 名 · 持有缓冲区</span>
            <span class="exit">第 21 名以后 · 退出区</span>
          </div>
          <div class="position-management-note">
            <strong>仓位管理</strong>
            <span>每日根据实际持仓检查权重；单只持仓严格超过 12% 时降至 10%，释放资金依次分配给当前权重最低的其他持仓。</span>
          </div>
          <div class="portfolio-view-header">
            <h3 class="section-heading">持仓与排名</h3>
            <div class="portfolio-view-toggle" aria-label="持仓与排名视图">
              <button type="button" :class="{ active: portfolioView === 'holdings' }" :aria-pressed="portfolioView === 'holdings'" @click="portfolioView = 'holdings'">
                <span>当前持仓</span><em>{{ latestPortfolio.length }}</em>
              </button>
              <button type="button" :class="{ active: portfolioView === 'ranking' }" :aria-pressed="portfolioView === 'ranking'" @click="portfolioView = 'ranking'">
                <span>完整排名</span><em>{{ rankings.length }}</em>
              </button>
            </div>
          </div>
          <p class="ranking-note">
            {{ portfolioView === 'holdings'
              ? '当前持仓按本期排名由前到后展示；未触发排名或权重阈值时，不进行每日等权再平衡。'
              : '前 10 名作为新股买入候选，第 11—20 名只为已有持仓提供缓冲，不代表组合同时持有 20 只股票。' }}
          </p>
          <div v-if="portfolioView === 'holdings'" class="allocation-section">
            <h3 class="section-heading">调仓测算</h3>
            <div class="calculator-toolbar">
              <div class="calc-left">
                <div class="input-wrapper">
                  <span class="currency-symbol">¥</span>
                  <input type="number" v-model="inputAmount" class="compact-input" placeholder="策略总资产" @keyup.enter="handleCalculate" />
                </div>
                <button class="calc-btn-compact" :disabled="isCalculating" @click="handleCalculate">
                  {{ isCalculating ? '检查最新数据...' : '计算' }}
                </button>
                <button class="calc-btn-compact outline" @click="openHoldingsModal">
                  我的持仓
                </button>
              </div>

              <div v-if="hasCalculated" class="calc-right-group">

                <div class="stats-row">
                  <div class="summary-tag">
                    <span class="label">计划买入</span>
                    <span class="value highlight">{{ calcSummary.totalPlanned.toFixed(0) }}</span>
                  </div>
                  <div class="summary-tag">
                    <span class="label">利用率</span>
                    <span class="value" :class="{'warn': parseFloat(calcSummary.utilization) < 95}">
                      {{ calcSummary.utilization }}
                    </span>
                  </div>
                  <div class="summary-tag">
                    <span class="label">结余</span>
                    <span class="value">{{ (Number(inputAmount) - calcSummary.totalPlanned).toFixed(0) }}</span>
                  </div>
                </div>

                <button class="apply-result-btn" @click="requestApplyPlan">
                  录入此结果
                </button>
              </div>
            </div>
          </div>

          <h3 v-if="portfolioView === 'holdings'" class="card-subtitle portfolio-table-title">当前持仓明细（{{ latestPortfolio.length }}只）</h3>
          <div v-if="portfolioView === 'holdings'" class="table-wrapper">
            <table class="data-table portfolio-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>代码</th>
                  <th>名称</th>
                  <th>现价</th>
                  <th>策略权重</th>
                  <th v-if="hasCalculated" class="calc-col-head">建议手数</th>
                  <th v-if="hasCalculated" class="calc-col-head">计划金额</th>
                  <th v-if="hasCalculated" class="calc-col-head">实际占比</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in latestPortfolio" :key="item.code">
                  <td>{{ item.rank || '20名以外' }}</td>
                  <td class="code-font">{{ item.code }}</td>
                  <td>{{ item.name }}</td>
                  <td>{{ item.price.toFixed(2) }}</td>
                  <td class="strategy-weight">{{ formatStrategyWeight(item.weight) }}</td>

                  <template v-if="hasCalculated">
                    <td class="calc-col-cell">
                      <span class="calc-val">{{ allocationData.get(item.code)?.shares || 0 }}</span>
                    </td>
                    <td class="calc-col-cell">
                      <span class="calc-val">{{ allocationData.get(item.code)?.cost.toFixed(0) || 0 }}</span>
                    </td>
                    <td class="calc-col-cell">
                      <span class="calc-val">{{ allocationData.get(item.code)?.weight || '0%' }}</span>
                    </td>
                  </template>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-else class="table-wrapper">
            <table class="data-table portfolio-table ranking-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>代码</th>
                  <th>名称</th>
                  <th>现价</th>
                  <th>总市值（亿元）</th>
                  <th>行业</th>
                  <th>排名区域</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in rankings"
                  :key="`ranking-${item.code}`"
                  :class="{ 'portfolio-ranking-row': portfolioCodes.has(item.code) }"
                >
                  <td>{{ item.rank }}</td>
                  <td class="code-font">{{ item.code }}</td>
                  <td>{{ item.name }}</td>
                  <td>{{ Number(item.price).toFixed(2) }}</td>
                  <td>{{ formatMarketCap(item.mktCap) }}</td>
                  <td>{{ item.industry || '--' }}</td>
                  <td><span class="rank-zone-badge" :class="getRankZoneClass(item.rank)">{{ getRankZoneLabel(item.rank) }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          <template v-if="portfolioView === 'holdings'">
            <h3 class="card-subtitle" style="margin-top: 2rem;">{{ hasCalculated ? '我的调仓结果' : '本期策略调仓' }}</h3>
            <p class="ranking-note">
              <template v-if="hasCalculated">根据我的持仓与本次测算的目标持仓生成，以下为需要买卖的股数。</template>
              <template v-else-if="strategyRebalance">
                {{ strategyRebalance.date }} · 根据本期与上一期策略实际持仓生成，无需输入资金即可查看。
                <span v-if="strategyRebalance.weightRebalanceRequired">本期另有仓位权重调整，个人买卖股数请结合“我的持仓”进行测算。</span>
              </template>
              <template v-else>暂未获取到本期策略调仓数据。</template>
            </p>
            <div class="adjustments-grid">
              <div class="adjustment-block">
                <h4 class="adjustment-title sell">⬇️ 建议调出</h4>
                <ul class="adjustment-list">
                  <li v-for="item in displayedSellList" :key="item.code" class="adjustment-item">
                    <div class="item-left">
                      <span class="stock-name">{{ item.name }}</span>
                      <span class="code-tiny">{{ item.code }}</span>
                    </div>
                    <div class="adj-right">
                      <span v-if="item.shares" class="shares-badge">{{ item.shares }}股</span>
                      <span class="action-badge" :class="item.subType">{{ item.action }}</span>
                    </div>
                  </li>
                  <li v-if="displayedSellList.length === 0" class="adjustment-item-empty">{{ hasCalculated ? '本次无需卖出' : strategyRebalance ? '本期无个股调出' : '暂无调出数据' }}</li>
                </ul>
              </div>

              <div class="adjustment-block">
                <h4 class="adjustment-title buy">⬆️ 建议调入</h4>
                <ul class="adjustment-list">
                  <li v-for="item in displayedBuyList" :key="item.code" class="adjustment-item">
                    <div class="item-left">
                      <span class="stock-name">{{ item.name }}</span>
                      <span class="code-tiny">{{ item.code }}</span>
                    </div>
                    <div class="adj-right">
                      <span v-if="item.shares" class="shares-badge">{{ item.shares }}股</span>
                      <span class="action-badge" :class="item.subType">{{ item.action }}</span>
                    </div>
                  </li>
                  <li v-if="displayedBuyList.length === 0" class="adjustment-item-empty">{{ hasCalculated ? '本次无需买入' : strategyRebalance ? '本期无个股调入' : '暂无调入数据' }}</li>
                </ul>
              </div>
            </div>
          </template>

        </div>
        <StrategyPremiumLock
          v-else
          title="最新持仓与调仓建议"
          description="核心持仓、资金测算和组合调仓指引属于会员内容，开通后可查看完整执行方案。"
          accent="#d9c06c"
          :highlights="['10 只小市值核心持仓', '每日 14:20 排名缓冲调仓', '仓位与调仓资金测算']"
          :preview-columns="['股票名称', '实时排名', '目标权重', '持仓区间', '建议']"
        />

        <div class="content-card">
          <div class="card-header-row nav-chart-header">
            <div class="chart-title-row">
              <h2 class="card-title no-margin">微盘股策略 vs 沪深300</h2>
              <div class="chart-scale-toggle" aria-label="净值坐标类型">
                <button type="button" :class="['chart-scale-button', { active: chartScaleMode === 'value' }]" :aria-pressed="chartScaleMode === 'value'" @click="setChartScaleMode('value')">线性</button>
                <button type="button" :class="['chart-scale-button', { active: chartScaleMode === 'log' }]" :aria-pressed="chartScaleMode === 'log'" @click="setChartScaleMode('log')">对数</button>
              </div>
            </div>
            <ChartDateRangePicker
              v-model:start="dateRangeStart"
              v-model:end="dateRangeEnd"
              :min-date="chartMinDate"
              :max-date="chartMaxDate"
              accent="#d9c06c"
              @apply="applyDateRangeSelection"
            />
          </div>

          <div ref="chartContainer" class="echart-container"></div>

          <div class="stats-bar">
            <div class="stat-item">
              <div class="stat-label">总收益</div>
              <div class="stat-value highlight">{{ strategyStats.totalReturn }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">年化收益</div>
              <div class="stat-value">{{ strategyStats.annualizedReturn }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">波动率</div>
              <div class="stat-value">{{ strategyStats.volatility }}%</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">夏普比率</div>
              <div class="stat-value">{{ strategyStats.sharpe }}</div>
            </div>
            <div class="stat-item">
              <div class="stat-label">最大回撤</div>
              <div class="stat-value negative">{{ strategyStats.maxDrawdown }}%</div>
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
                  <th v-for="m in 12" :key="m">{{ m }}月</th>
                  <th>年度</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="yearData in monthlyReturns" :key="yearData.year">
                  <td class="year-col">{{ yearData.year }}</td>
                  <td v-for="(val, idx) in yearData.months" :key="idx" :style="getHeatmapStyle(val)" class="cell-val">
                    <button
                      v-if="val !== null"
                      class="month-return-button"
                      type="button"
                      :aria-label="`查看 ${yearData.year} 年 ${idx + 1} 月每日涨跌`"
                      @click="openMonthlyCalendar(yearData.year, idx + 1, val)"
                    >
                      {{ val }}%
                    </button>
                  </td>
                  <td class="year-total" :style="getHeatmapStyle(yearData.total)">
                    {{ yearData.total }}%
                  </td>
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
              <div class="risk-label"> 月度胜率: {{ monthlySummary.winRate }}%</div>
              <div class="risk-main-val">{{ monthlySummary.profitableMonths }} / {{ monthlySummary.totalMonths }}</div>
              <div class="risk-sub-val">盈利月数 / 总月数</div>
            </div>
            <div class="risk-box">
              <div class="risk-label">盈亏比</div>
              <div class="risk-main-val">{{ profitLossRatio }}</div>
              <div class="risk-sub-val">日均盈利 / 日均亏损</div>
            </div>
          </div>

          <h3 class="card-subtitle no-border">回撤深度分布 (频率统计)</h3>
          <div class="table-container dist-table-container">
            <div class="dist-table-inner">
              <div class="dist-header-row">
                <div class="dist-col" v-for="item in drawdownDist" :key="item.range">{{ item.range }}</div>
              </div>
              <div class="dist-bar-row">
                <div class="dist-col" v-for="item in drawdownDist" :key="item.range">
                  <div class="dist-block yellow-theme" :style="{ opacity: item.count > 0 ? 1 : 0.6 }">
                    {{ item.count }}
                  </div>
                </div>
              </div>
              <div class="dist-label-row">
                <div class="dist-col">次数</div>
              </div>
            </div>
          </div>

          <h3 class="card-subtitle no-border" style="margin-top: 2rem;">历史重大回撤明细 (Top 10)</h3>
          <div class="table-wrapper">
            <table class="data-table risk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>开始日期</th>
                  <th>谷底日期</th>
                  <th>恢复日期</th>
                  <th>最大回撤</th>
                  <th>回撤期(天)</th>
                  <th>修复期(天)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in topDrawdowns" :key="index">
                  <td>{{ index + 1 }}</td>
                  <td>{{ item.startDate }}</td>
                  <td>{{ item.troughDate }}</td>
                  <td>{{ item.endDate }}</td>
                  <td>{{ item.drawdown }}%</td>
                  <td>{{ item.ddDays }}</td>
                  <td>{{ item.fixDays }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="content-card">
          <h2 class="card-title">常见问题 (FAQ)</h2>
          <div class="faq-container">
            <div v-for="(item, index) in faqList" :key="index" class="faq-item">
              <button class="faq-question" @click="toggleFaq(index)">
                <span>{{ item.question }}</span>
                <span :class="['faq-icon', { 'is-open': openFaqIndex === index }]">+</span>
              </button>
              <div v-if="openFaqIndex === index" class="faq-answer">
                <p style="white-space: pre-line;">{{ item.answer }}</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
  <div v-if="showHoldingsModal" class="modal-overlay" @click.self="closeHoldingsModal">
    <div class="modal-content">
      <div class="modal-header">
        <h3>我的当前持仓</h3>
        <span class="close-icon" @click="closeHoldingsModal">×</span>
      </div>

      <div class="modal-body">
        <div v-for="(row, index) in editingHoldings" :key="index" class="holding-row">
          <div class="input-group">
            <input type="text" v-model="row.code" maxlength="6" placeholder="代码 (6位)" @input="handleCodeInput(row)"
              class="modal-input code" />
          </div>
          <div class="stock-name-display">{{ row.name || '---' }}</div>
          <div class="input-group">
            <input type="number" v-model.number="row.shares" placeholder="股数" class="modal-input shares" />
          </div>
          <button class="delete-btn" @click="removeHoldingRow(index)">🗑️</button>
        </div>

        <button class="add-row-btn" @click="addHoldingRow">
          + 添加股票
        </button>
      </div>

      <div class="modal-footer">
        <button class="modal-btn cancel" @click="closeHoldingsModal">取消</button>
        <button class="modal-btn save" @click="saveHoldings">保存持仓</button>
      </div>
    </div>
  </div>

  <div v-if="showConfirmModal" class="modal-overlay" @click.self="showConfirmModal = false">
    <div class="modal-content confirm-dialog">
      <div class="modal-header no-border">
        <h3 class="confirm-title">确认更新</h3>
      </div>

      <div class="modal-body text-center">
        <p class="confirm-text">
          是否将当前的 <strong>计算结果</strong> 更新为您的最新持仓？
        </p>
        <p class="confirm-subtext">
          更新后，下次计算将基于这个新持仓进行建议。
        </p>
      </div>

      <div class="modal-footer center-footer">
        <button class="modal-btn cancel" @click="showConfirmModal = false">取消</button>
        <button class="modal-btn confirm-primary" @click="executeApplyPlan">确定更新</button>
      </div>
    </div>
  </div>

  <el-dialog v-if="isAdmin" v-model="rankingVisible" class="micro-ranking-dialog" title="实时微盘排名 · 前20名"
    width="min(960px, 94vw)" align-center append-to-body>
    <div class="ranking-toolbar">
      <span>
        {{ rankingPreview ? '查询时间：' + new Date(rankingPreview.refreshedAt).toLocaleString('zh-CN', { hour12: false }) : '尚未获取排名' }}
        · 持仓截至 {{ rankingPreview?.holdingsDate || '暂无正式快照' }}
      </span>
      <div>
        <el-button :disabled="rankingLoading || comparisonStocks.length < 2" @click="openComparison">分时对比</el-button>
        <el-button :loading="rankingLoading" @click="loadRanking">刷新排名</el-button>
      </div>
    </div>
    <p v-if="rankingError" role="alert" class="text-red">{{ rankingError }}{{ rankingPreview ? '，当前保留上次查询结果。' : '' }}</p>
    <p v-else-if="rankingPreview?.comparisonWarning" class="ranking-note">{{ rankingPreview.comparisonWarning }}</p>
    <div v-if="rankingPreview?.rows.length" v-loading="rankingLoading" class="table-wrapper">
      <table class="data-table portfolio-table ranking-table">
        <thead>
          <tr><th>排名</th><th>代码</th><th>名称</th><th>最新价</th><th>总市值（亿元）</th><th>行业</th><th>当前状态</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in rankingPreview.rows" :key="row.code" :class="{ 'portfolio-ranking-row': row.isHolding }">
            <td>{{ row.rank }}</td>
            <td class="code-font">{{ row.code }}</td>
            <td>{{ row.name }}</td>
            <td>{{ row.price.toFixed(2) }}</td>
            <td>{{ formatMarketCap(row.mktCap) }}</td>
            <td>{{ row.industry || '--' }}</td>
            <td>
              <span class="ranking-status-badge" :class="{ 'ranking-holding-badge': row.isHolding }">{{ row.isHolding ? '持仓中' : '候选' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <StrategyLoading
      v-else-if="rankingLoading"
      mode="panel"
      icon-type="micro-cap"
      title="正在加载实时微盘排名"
      description="拉取候选池市值排序与涨跌停状态"
    />
    <p v-else-if="!rankingError">暂无可用排名。</p>
    <p v-if="rankingOutsideHoldings.length" class="ranking-note">
      未进入当前前20名的持仓：{{ rankingOutsideHoldings.map(row => row.name + ' ' + row.code).join('、') }}
    </p>
  </el-dialog>
  <el-dialog v-if="isAdmin" v-model="comparisonVisible" class="micro-ranking-dialog" title="换仓分时对比"
    width="min(1100px, 94vw)" align-center append-to-body destroy-on-close>
    <RightsIntradayComparison v-if="comparisonVisible && rankingPreview" :stocks="comparisonStocks"
      :initial-pairs="rankingPreview.comparisonPairs" />
  </el-dialog>
  <MonthlyReturnCalendarModal
    :calendar="selectedMonthlyCalendar"
    :has-previous="!!previousCalendarMonth"
    :has-next="!!nextCalendarMonth"
    accent="#d9c06c"
    @close="closeMonthlyCalendar"
    @navigate="goToAdjacentCalendarMonth"
  />
</template>

<script setup lang="ts">
  import { computed, ref, shallowRef, onMounted, onUnmounted, nextTick, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import * as echarts from '@/plugins/echarts/core'
  import { XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/core'
  import { createStrategyLiveMarker } from '@/utils/strategyLiveMarker'
  import { useUserStore } from '@/store/user'
  import ChartDateRangePicker from '@/components/ChartDateRangePicker.vue'
  import StrategyUpdateBadge from '@/components/StrategyUpdateBadge.vue'
  import MonthlyReturnCalendarModal from '@/components/MonthlyReturnCalendarModal.vue'
  import RightsIntradayComparison from '@/components/RightsIntradayComparison.vue'
  import { useMonthlyReturnCalendar } from '@/composables/useMonthlyReturnCalendar'
  const router = useRouter()
  const userStore = useUserStore()
  const isAdmin = computed(() => userStore.userInfo?.admin === true)
  const canViewPremiumContent = computed(() => userStore.isVip || isAdmin.value)
  // 引入云开发 SDK (请确保路径与您项目一致，通常是 @/lib/cloudbase 或类似的)
  import { callCloudFunction, throwIfAuthExpired } from '@/services/cloudFunction'
  import { alignHs300Closes, loadHs300Daily, type Hs300Daily } from '@/services/hs300Benchmark'
  import axios from 'axios'
  import {
      calculateDrawdownAnalysis,
      calculateMonthlyReturns,
      calculateMonthlySummary,
      calculateProfitLossRatio,
      calculateStats,
      formatBacktestPeriod,
      prepareStrategySeries
  } from '@/utils/strategyMetrics'
  import type { DrawdownEvent, MonthlySummary, StrategyStats } from '@/utils/strategyMetrics'
  import { calculateMicroCapAllocation } from '@/utils/microCapAllocation'
  const showMessage: any = inject('showMessage')
  const hasCalculated = ref(false) // 新增开关
  const strategyStats = ref<StrategyStats>({
      totalReturn: '0.00',
      annualizedReturn: '0.00',
      volatility: '0.00',
      sharpe: '0.000',
      maxDrawdown: '0.00',
      calmar: '0.000'
  })
  const monthlySummary = ref<MonthlySummary>({
      profitableMonths: 0,
      totalMonths: 0,
      winRate: '0.0'
  })
  const monthlyReturns = ref<any[]>([])
  const profitLossRatio = ref('0.000')
  const backtestPeriodText = ref('回测周期: --')
  const dateRangeStart = ref('')
  const dateRangeEnd = ref('')
  const chartMinDate = ref('')
  const chartMaxDate = ref('')
  const realtimeUpdatedAt = ref('')

  // --- 新增：资金分配计算器逻辑 ---
  const inputAmount = ref<number | null>(null) // 用户输入的金额
  const allocationData = ref<Map<string, any>>(new Map()) // 存储计算结果 Key: stockCode
  const calcSummary = ref({
      totalPlanned: 0,
      utilization: '0.00%',
      msg: ''
  })

  // 1. [新增] 定义全市场股票映射
  const allStockMap = shallowRef<Record<string, string>>({})

  // 2. [新增] 获取映射关系的函数
  const fetchStockMap = async () => {
      if (!canViewPremiumContent.value) return
      const cached = (window as any).__xkdnStockMapCache as Record<string, string> | undefined
      if (cached) {
          allStockMap.value = cached
          return
      }

      try {
          const res = await axios.get('./static/stock_map.json')
          if (res.data) {
              ;(window as any).__xkdnStockMapCache = res.data
              allStockMap.value = res.data
          }
      } catch (err) {
          console.error('无法加载股票代码映射表', err)
      }
  }

  const showHoldingsModal = ref(false)
  // 用户真实的持仓数据 (模拟从云端获取)
  const userHoldings = ref<any[]>([])

  watch(
      () => userStore.userInfo,
      newVal => {
          if (newVal && newVal.holdings) {
              // 深拷贝一份，防止直接修改 store 数据
              userHoldings.value = JSON.parse(JSON.stringify(newVal.holdings))
          }
      },
      { immediate: true, deep: true }
  )
  const editingHoldings = ref<any[]>([])
  // 2. [新增] 弹窗相关逻辑
  const openHoldingsModal = () => {
      // 1. 深拷贝当前持仓数据
      editingHoldings.value = JSON.parse(JSON.stringify(userHoldings.value))

      // 2. 【核心修改】只在这里进行排序
      // 这样只会影响“我的持仓”弹窗里的显示顺序
      // 不会影响主页面的策略排名，也不会影响计算逻辑
      editingHoldings.value.sort((a: any, b: any) => {
          const codeA = a.code ? String(a.code) : ''
          const codeB = b.code ? String(b.code) : ''
          // localeCompare 可以保证 "00" 开头的排在 "60" 开头的前面
          return codeA.localeCompare(codeB)
      })

      // 3. 如果是空的，默认加一行
      if (editingHoldings.value.length === 0) {
          addHoldingRow()
      }

      // 4. 显示弹窗
      showHoldingsModal.value = true
  }

  const closeHoldingsModal = () => {
      showHoldingsModal.value = false
  }

  const addHoldingRow = () => {
      editingHoldings.value.push({ code: '', name: '', shares: '' })
  }

  const removeHoldingRow = (index: number) => {
      editingHoldings.value.splice(index, 1)
  }

  // 简单的本地查找名称逻辑
  const handleCodeInput = (row: any) => {
      // 仅当输入达到 6 位时才查询
      if (row.code && row.code.length === 6) {
          const code = row.code

          // 优先 1: 查全市场映射表
          if (allStockMap.value[code]) {
              row.name = allStockMap.value[code]
          }
          // 优先 2: 查当前策略列表 (兜底，万一JSON没更新)
          else {
              const foundInStrategy = latestPortfolio.value.find((s: any) => s.code === code)
              if (foundInStrategy) {
                  row.name = foundInStrategy.name
              } else {
                  row.name = '未知/新股'
              }
          }
      } else {
          // 输入不足6位，清空名字
          row.name = ''
      }
  }

  const saveHoldings = async () => {
      // 1. 过滤无效数据
      const validHoldings = editingHoldings.value.filter(
          (h: any) => h.code.length === 6 && h.shares > 0
      )

      try {
          // 2. 【改这里】不再直接调云函数，而是调用 Store 的 action
          await userStore.updateHoldings(validHoldings)

          showMessage('持仓保存成功', 'success')
          closeHoldingsModal()

          // 3. 重新触发策略计算（因为 store 更新了，watch 会自动更新 userHoldings，这里只需要重新计算建议）
          if (hasCalculated.value) {
              calculateWithCurrentData()
          }
      } catch (err: any) {
          throwIfAuthExpired(err)
          console.error(err)
          showMessage(err.message || '保存失败', 'error')
      }
  }
  // 修改为 async 函数，因为涉及到云端保存
  const applyPlanToHoldings = async () => {
      if (!hasCalculated.value) return

      const newHoldings: any[] = []

      // 1. 遍历计算结果，构建新的持仓数组
      allocationData.value.forEach((val: any, code: string) => {
          if (val.shares > 0) {
              const stockInfo = latestPortfolio.value.find((s: any) => s.code === code)
              newHoldings.push({
                  code: code,
                  name: stockInfo ? stockInfo.name : '未知',
                  shares: val.shares
              })
          }
      })

      // 2. 【核心修改】调用 Store 的方法保存到云端
      try {
          await userStore.updateHoldings(newHoldings)

          showMessage('已将目标组合录入为当前持仓！', 'success')

          // 3. 保存成功后，重新触发一下计算
          // 此时“当前持仓”和“目标持仓”应该是一致的，
          // 所以下方的“调仓建议”应该会变为空（或显示无操作），这是符合逻辑的。
          calculateWithCurrentData()
      } catch (err: any) {
          throwIfAuthExpired(err)
          console.error(err)
          showMessage(err.message || '录入失败', 'error')
      }
  }
  const formatStrategyWeight = (value: number | null | undefined) =>
      Number.isFinite(Number(value)) ? `${(Number(value) * 100).toFixed(2)}%` : '--'
  const formatMarketCap = (value: number | null | undefined) =>
      Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '--'
  const getRankZoneClass = (rank: number) => Number(rank) <= 10 ? 'entry' : 'buffer'
  const getRankZoneLabel = (rank: number) => Number(rank) <= 10 ? '买入候选区' : '持有缓冲区'

  // 计算使每只股票至少可以买入1手的最小资金门槛
  const minThreshold = computed(() => {
      if (!latestPortfolio.value || latestPortfolio.value.length === 0) return 0
      const fallbackWeight = 1 / latestPortfolio.value.length
      return Math.ceil(Math.max(...latestPortfolio.value.map((stock: any) => {
          const weight = Number(stock.weight)
          const targetWeight = Number.isFinite(weight) && weight > 0 ? weight : fallbackWeight
          return stock.price * 100 / targetWeight
      })))
  })

  // 执行计算 (修复保底1手分配的瀑布流算法)
  const calculateWithCurrentData = () => {
      if (!canViewPremiumContent.value) {
          showMessage('开通会员后可查看调仓测算。', 'warning')
          return
      }

      const stocks = latestPortfolio.value
      const totalFunds = Number(inputAmount.value)

      // 1. 基础校验
      if (!totalFunds || totalFunds <= 0) {
          showMessage('请输入有效的投资金额！', 'error')
          return
      }
      if (totalFunds < minThreshold.value) {
          showMessage(
              `资金量过小，无法按目标权重配置。\n当前策略建议最低起投金额为：${minThreshold.value}元\n(按每只股票至少1手计算)`,
              'error'
          )
          return
      }

      // 2. 以用户当前持仓权重为基准：不超过12%保持不动，严格超过12%才降至10%。
      const allocationRows = calculateMicroCapAllocation(stocks, userHoldings.value, totalFunds)
      const tempMap = new Map()
      let totalAllocated = 0
      allocationRows.forEach(item => {
          totalAllocated += item.cost
          tempMap.set(item.code, {
              shares: item.shares,
              cost: item.cost,
              weight: `${(item.weight * 100).toFixed(2)}%`
          })
      })

      // 4. 更新状态
      allocationData.value = tempMap
      calcSummary.value = {
          totalPlanned: totalAllocated,
          utilization: ((totalAllocated / totalFunds) * 100).toFixed(2) + '%',
          msg: '计算完成'
      }

      // --- 下方为你原有的 调仓建议 (Diff 算法) 代码，无需变动 ---
      const newBuyList: any[] = []
      const newSellList: any[] = []

      const allCodes = new Set([
          ...latestPortfolio.value.map((s: any) => s.code),
          ...userHoldings.value.map((h: any) => h.code)
      ])

      allCodes.forEach(code => {
          const targetData = allocationData.value.get(code)
          const targetShares = targetData ? targetData.shares : 0

          const currentData = userHoldings.value.find((h: any) => h.code === code)
          const currentShares = currentData ? currentData.shares : 0

          let stockName = currentData?.name
          if (!stockName) {
              const s = latestPortfolio.value.find((item: any) => item.code === code)
              stockName = s ? s.name : code
          }

          const diff = targetShares - currentShares

          if (diff > 0) {
              const isNewEntry = currentShares === 0
              newBuyList.push({
                  code,
                  name: stockName,
                  action: isNewEntry ? '全新买入' : '增持',
                  subType: isNewEntry ? 'new-buy' : 'add-buy',
                  shares: diff
              })
          } else if (diff < 0) {
              const isClearance = targetShares === 0
              newSellList.push({
                  code,
                  name: stockName,
                  action: isClearance ? '全部卖出' : '减持',
                  subType: isClearance ? 'clear-sell' : 'cut-sell',
                  shares: Math.abs(diff)
              })
          }
      })

      newSellList.sort((a, b) => (a.subType === 'clear-sell' ? -1 : 1))
      newBuyList.sort((a, b) => (a.subType === 'new-buy' ? -1 : 1))

      buyList.value = newBuyList
      sellList.value = newSellList

      hasCalculated.value = true
  }
  // ... (保留原有的 fetchStrategyData, chart 等逻辑)
  // --- 1. 基础数据 ---
  const formattedDate = ref('加载中...')
  const isLoading = ref(true)
  const isCalculating = ref(false)
  let viewFetchPromise: Promise<any> | null = null

  // --- 2. 持仓与调仓数据 ---
  const latestPortfolio: any = ref([]) // 核心持仓
  const rankings: any = ref([]) // 策略候选前20名
  const portfolioView = ref<'holdings' | 'ranking'>('holdings')
  const portfolioCodes = computed(() => new Set(latestPortfolio.value.map((item: any) => item.code)))
  const portfolioByCode = computed(() => new Map(latestPortfolio.value.map((item: any) => [item.code, item])))
  type RankingStock = { code: string; name: string }
  type RankingPreview = {
      rows: (RankingStock & { rank: number; price: number; mktCap: number; industry: string; isHolding: boolean })[]
      holdings: RankingStock[]
      holdingsDate: string
      refreshedAt: string
      comparisonPairs: { sell: string; buy: string }[]
      comparisonWarning: string
  }
  const rankingVisible = ref(false)
  const comparisonVisible = ref(false)
  const rankingLoading = ref(false)
  const rankingError = ref('')
  const rankingPreview = ref<RankingPreview | null>(null)
  const rankingOutsideHoldings = computed(() =>
      rankingPreview.value?.holdings.filter(holding => !rankingPreview.value?.rows.some(row => row.code === holding.code)) || []
  )
  const comparisonStocks = computed(() => [
      ...(rankingPreview.value?.rows || []),
      ...rankingOutsideHoldings.value
  ].map(row => ({ stockCode: row.code, stockName: row.name })))

  function openRanking() {
      rankingVisible.value = true
      void loadRanking()
  }

  async function loadRanking() {
      if (!isAdmin.value || rankingLoading.value) return
      rankingLoading.value = true
      rankingError.value = ''
      try {
          const response = await callCloudFunction({
              name: 'strategyTaskGateway',
              data: { action: 'previewMicroCapRanking' },
              parse: true
          })
          if (!response.result?.success) throw new Error(response.result?.message || '排名查询失败')
          rankingPreview.value = response.result.data
      } catch (error) {
          throwIfAuthExpired(error)
          rankingError.value = error instanceof Error ? error.message : '排名查询失败'
      } finally {
          rankingLoading.value = false
      }
  }

  async function openComparison() {
      await loadRanking()
      if (rankingVisible.value && isAdmin.value && !rankingError.value && comparisonStocks.value.length >= 2) {
          comparisonVisible.value = true
      }
  }

  const sellList: any = ref([]) // 建议卖出
  const buyList: any = ref([]) // 建议买入
  const strategyRebalance = ref<{
      date: string
      out: { code: string; name: string }[]
      in: { code: string; name: string }[]
      weightRebalanceRequired: boolean
  } | null>(null)
  const displayedSellList = computed(() => hasCalculated.value ? sellList.value :
      (strategyRebalance.value?.out || []).map(item => ({
          code: item.code, name: item.name, action: '策略调出', subType: 'clear-sell'
      })))
  const displayedBuyList = computed(() => hasCalculated.value ? buyList.value :
      (strategyRebalance.value?.in || []).map(item => ({
          code: item.code, name: item.name, action: '策略调入', subType: 'new-buy'
      })))

  // --- 3. 获取云端数据函数 ---
  const STRATEGY_RETURN_COOLDOWN_MS = 2 * 60 * 1000
  let lastStrategyFetchAt = 0

  const fetchStrategyData = async () => {
      if (!canViewPremiumContent.value) return

      if (viewFetchPromise) {
          return viewFetchPromise
      }

      const request = (async () => {
          try {
              const res: any = await callCloudFunction({
                  name: 'getMicroCapData10'
              })

              if (res.result.success && res.result.data) {
                  lastStrategyFetchAt = Date.now()
                  const data = res.result.data
                  const versionChanged =
                      formattedDate.value !== '加载中...' &&
                      formattedDate.value !== data.updated_at

                  formattedDate.value = data.updated_at
                  strategyRebalance.value = Array.isArray(data.rebalanceOut) && Array.isArray(data.rebalanceIn)
                      ? {
                          date: data.tradeDate || data.date_str || data.updated_at,
                          out: data.rebalanceOut,
                          in: data.rebalanceIn,
                          weightRebalanceRequired: data.weightRebalanceRequired === true
                      }
                      : null

                  rankings.value = (Array.isArray(data.ranking) ? data.ranking : []).map(
                      (item: any, index: number) => ({
                          ...item,
                          rank: Number.isFinite(Number(item.rank)) ? Number(item.rank) : index + 1
                      })
                  )
                  const rankingByCode = new Map(
                      rankings.value.map((item: any) => [item.code, item.rank])
                  )
                  const portfolio = Array.isArray(data.portfolio) && data.portfolio.length
                      ? data.portfolio
                      : rankings.value.slice(0, 10)
                  latestPortfolio.value = portfolio.map((item: any, index: number) => ({
                      ...item,
                      rank: Number.isFinite(Number(item.rank))
                          ? Number(item.rank)
                          : rankingByCode.get(item.code) || index + 1,
                      weight: Number.isFinite(Number(item.weight)) && Number(item.weight) > 0
                          ? Number(item.weight)
                          : 0.1
                  }))

                  if (versionChanged) {
                      hasCalculated.value = false
                      allocationData.value = new Map()
                      buyList.value = []
                      sellList.value = []
                  }

                  return {
                      success: true,
                      message: ''
                  }
              }

              console.warn('未获取到有效数据:', res.result.msg)
              return {
                  success: false,
                  message: res.result.message || res.result.msg || '暂时无法获取策略数据'
              }
          } catch (err) {
              throwIfAuthExpired(err)
              console.error('云函数调用失败', err)
              return {
                  success: false,
                  message: '网络异常，暂时无法获取最新策略数据'
              }
          }
      })()

      viewFetchPromise = request

      try {
          return await request
      } finally {
          if (viewFetchPromise === request) {
              viewFetchPromise = null
          }
      }
  }

  const handleCalculate = async () => {
      if (!canViewPremiumContent.value || isCalculating.value) {
          if (!canViewPremiumContent.value) {
              showMessage('开通会员后可查看调仓测算。', 'warning')
          }
          return
      }

      isCalculating.value = true
      try {
          const result = await fetchStrategyData()
          if (!result?.success) {
              showMessage(result?.message || '暂时无法获取最新策略数据', 'warning')
              return
          }
          calculateWithCurrentData()
      } finally {
          isCalculating.value = false
      }
  }

  // --- 4. 图表逻辑 (保持原样，也可以后续换成真实数据) ---
  const chartContainer = ref<HTMLElement | null>(null)
  let myChart: echarts.ECharts | null = null
  const CHART_REBASE_VALUE = 1000
  type ChartScaleMode = 'value' | 'log'
  const chartScaleMode = ref<ChartScaleMode>('value')
  const chartDates = ref<string[]>([])
  const chartStrategyValues = ref<number[]>([])
  const chartBenchmarkValues = ref<number[]>([])

  const toFiniteSeries = (data: any[] = [], length: number) =>
      Array.from({ length }, (_, index) => {
          const value = Number(data[index])
          return Number.isFinite(value) ? value : NaN
      })

  const rebaseSeries = (data: number[], startIndex: number) => {
      const startValue = data.slice(startIndex).find(value => value > 0) ?? NaN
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
  const formatChartTooltip = (params: any[]) => {
      const items = Array.isArray(params) ? params : [params]
      if (!items.length) return ''
      const lines = [items[0].axisValueLabel || items[0].name || '']
      items.forEach(item => {
          const plottedValue = Number(item.value)
          const value = chartScaleMode.value === 'log' ? 10 ** plottedValue : plottedValue
          const valueLabel = Number.isFinite(value)
              ? value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : '--'
          lines.push(`${item.marker || ''}${item.seriesName} ${valueLabel}`)
      })
      return lines.join('<br/>')
  }

  const getChartYAxisOption = (...seriesList: Array<Array<number | null>>) => ({
      type: 'value',
      ...(chartScaleMode.value === 'log'
          ? { ...getAdaptiveLogYAxisRange(...seriesList), splitNumber: 5, scale: true }
          : { ...getAdaptiveYAxisRange(...seriesList), scale: true }),
      splitLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
      axisLabel: { color: '#8392A5', hideOverlap: true, ...(chartScaleMode.value === 'log' ? { formatter: formatLogAxisLabel } : {}) }
  })

  const getChartDisplayData = (data: Array<number | null>) =>
      chartScaleMode.value === 'log'
          ? data.map(value => (value !== null && value > 0 ? Math.log10(value) : null))
          : data

  const isCompactChart = () => (chartContainer.value?.clientWidth || window.innerWidth) <= 480
  const formatChartDateAxisLabel = (value: string) => {
      if (!isCompactChart()) return value
      const startDate = dateRangeStart.value || chartDates.value[0] || ''
      const endDate = dateRangeEnd.value || chartDates.value[chartDates.value.length - 1] || ''
      return startDate.slice(0, 4) === endDate.slice(0, 4) ? value.slice(5) : value.slice(0, 4)
  }
  const getChartGridOption = () => ({ top: 52, left: isCompactChart() ? 8 : 28, right: isCompactChart() ? 24 : 36, bottom: 42, containLabel: true })
  const setChartScaleMode = (mode: ChartScaleMode) => {
      if (chartScaleMode.value === mode) return
      chartScaleMode.value = mode
      applyChartRange(getDateIndex(dateRangeStart.value, 'start'), getDateIndex(dateRangeEnd.value, 'end'))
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
      const maxIndex = chartDates.value.length - 1
      if (maxIndex < 0 || !date) return mode === 'start' ? 0 : maxIndex

      const exactIndex = chartDates.value.indexOf(date)
      if (exactIndex >= 0) return exactIndex

      if (mode === 'start') {
          const nextIndex = chartDates.value.findIndex(item => item >= date)
          return nextIndex >= 0 ? nextIndex : maxIndex
      }

      for (let index = maxIndex; index >= 0; index--) {
          if (chartDates.value[index] <= date) return index
      }

      return 0
  }

  const {
      selectedMonthlyCalendar,
      previousCalendarMonth,
      nextCalendarMonth,
      openMonthlyCalendar,
      closeMonthlyCalendar,
      goToAdjacentCalendarMonth
  } = useMonthlyReturnCalendar({
      monthlyRows: monthlyReturns,
      chartDates,
      chartStrategyValues,
      dateRangeStart,
      dateRangeEnd,
      getDateIndex
  })

  const updateRangeMetrics = (startIndex: number, endIndex: number) => {
      const selectedPairs = chartDates.value
          .slice(startIndex, endIndex + 1)
          .map((date, index) => ({ date, value: chartStrategyValues.value[startIndex + index] }))
          .filter(item => Number.isFinite(item.value))

      const selectedDates = selectedPairs.map(item => item.date)
      const selectedValues = selectedPairs.map(item => item.value)
      const drawdownAnalysis = calculateDrawdownAnalysis(selectedValues, selectedDates)

      backtestPeriodText.value = formatBacktestPeriod(selectedDates)
      strategyStats.value = calculateStats(selectedValues, selectedDates)
      profitLossRatio.value = calculateProfitLossRatio(selectedValues)
      monthlyReturns.value = calculateMonthlyReturns(selectedValues, selectedDates)
      monthlySummary.value = calculateMonthlySummary(monthlyReturns.value)
      drawdownDist.value = drawdownAnalysis.distribution
      topDrawdowns.value = drawdownAnalysis.drawdowns
  }

  const applyChartRange = (startIndex: number, endIndex: number, shouldUpdateChart = true) => {
      const maxIndex = chartDates.value.length - 1
      if (maxIndex < 0) return

      const boundedStartIndex = clampIndex(startIndex, maxIndex)
      const boundedEndIndex = clampIndex(Math.max(endIndex, boundedStartIndex), maxIndex)
      const selectedDates = chartDates.value.slice(boundedStartIndex, boundedEndIndex + 1)
      const strategyDisplayData = getChartDisplayData(
          rebaseSeries(chartStrategyValues.value, boundedStartIndex).slice(boundedStartIndex, boundedEndIndex + 1)
      )
      const benchmarkDisplayData = getChartDisplayData(
          rebaseSeries(chartBenchmarkValues.value, boundedStartIndex).slice(boundedStartIndex, boundedEndIndex + 1)
      )

      dateRangeStart.value = chartDates.value[boundedStartIndex] || ''
      dateRangeEnd.value = chartDates.value[boundedEndIndex] || ''
      updateRangeMetrics(boundedStartIndex, boundedEndIndex)

      if (!myChart || !shouldUpdateChart) return

      myChart.setOption({
          xAxis: { data: selectedDates },
          yAxis: getChartYAxisOption(strategyDisplayData, benchmarkDisplayData),
          series: [{ data: strategyDisplayData, markLine: createStrategyLiveMarker(chartDates.value, '2025-10-27', selectedDates) }, { data: benchmarkDisplayData }]
      }, { replaceMerge: ['yAxis'] })
  }

  const applyDateRangeSelection = () => {
      const maxIndex = chartDates.value.length - 1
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
      applyChartRange(startIndex, endIndex)
  }

  const initChart = (dates: any, strategyData: any, benchmarkData: any) => {
      if (!chartContainer.value) return
      if (myChart) myChart.dispose()

      chartDates.value = Array.isArray(dates) ? dates : []
      chartStrategyValues.value = toFiniteSeries(strategyData, chartDates.value.length)
      chartBenchmarkValues.value = toFiniteSeries(benchmarkData, chartDates.value.length)
      chartMinDate.value = chartDates.value[0] || ''
      chartMaxDate.value = chartDates.value[chartDates.value.length - 1] || ''

      const initialStrategyDisplayData = getChartDisplayData(rebaseSeries(chartStrategyValues.value, 0))
      const initialBenchmarkDisplayData = getChartDisplayData(rebaseSeries(chartBenchmarkValues.value, 0))
      myChart = echarts.init(chartContainer.value, XKDN_ECHARTS_THEME_NAME)

      const option = {
          backgroundColor: 'transparent',
          tooltip: { trigger: 'axis', formatter: formatChartTooltip },
          grid: getChartGridOption(),
          legend: { data: ['微盘股策略', '沪深300'], textStyle: { color: '#b0c4de' }, top: 0 },
          xAxis: {
              type: 'category',
              data: dates,
              axisLine: { lineStyle: { color: '#8392A5' } },
              axisLabel: { color: '#8392A5', hideOverlap: true, showMinLabel: true, showMaxLabel: true, formatter: formatChartDateAxisLabel }
          },
          yAxis: getChartYAxisOption(initialStrategyDisplayData, initialBenchmarkDisplayData),
          series: [
              {
                  name: '微盘股策略',
                  type: 'line',
                  data: initialStrategyDisplayData,
                  markLine: createStrategyLiveMarker(chartDates.value, '2025-10-27'),
                  itemStyle: { color: '#d9c06c' },
                  showSymbol: false,
                  lineStyle: { width: 2 }
              },
              {
                  name: '沪深300',
                  type: 'line',
                  data: initialBenchmarkDisplayData,
                  itemStyle: { color: '#5470c6' },
                  showSymbol: false,
                  lineStyle: { width: 1, type: 'dashed' },
                  areaStyle: { opacity: 0.1, color: '#5470c6' }
              }
          ]
      }
      myChart.setOption(option)
      applyChartRange(0, chartDates.value.length - 1, false)
  }

  // --- 5. 热力图与辅助数据 (保持原样) ---
  monthlyReturns.value = [
      {
          year: 2025,
          months: [
              '-0.05',
              '12.88',
              '-1.80',
              '0.40',
              '10.27',
              '10.27',
              '7.67',
              '1.23',
              '5.46',
              '7.72',
              '5.10',
              '-2.26'
          ],
          total: '72.04'
      },
      {
          year: 2024,
          months: [
              '0.18',
              '-4.90',
              '17.12',
              '0.29',
              '1.52',
              '-10.97',
              '10.58',
              '4.66',
              '26.03',
              '15.62',
              '12.36',
              '-9.70'
          ],
          total: '73.06'
      },
      {
          year: 2023,
          months: [
              '-0.00',
              '5.02',
              '-4.07',
              '0.07',
              '4.24',
              '5.93',
              '10.51',
              '1.59',
              '3.36',
              '2.53',
              '6.92',
              '1.77'
          ],
          total: '44.12'
      },
      {
          year: 2022,
          months: [
              '0.04',
              '9.15',
              '5.58',
              '-0.72',
              '13.34',
              '6.19',
              '10.11',
              '2.86',
              '-6.13',
              '5.19',
              '12.20',
              '-5.17'
          ],
          total: '63.92'
      },
      {
          year: 2021,
          months: [
              '0.24',
              '9.49',
              '8.78',
              '-0.18',
              '10.52',
              '5.29',
              '-1.31',
              '8.85',
              '0.01',
              '-2.89',
              '12.70',
              '8.68'
          ],
          total: '77.21'
      },
      {
          year: 2020,
          months: [
              '0.20',
              '15.34',
              '3.81',
              '-0.48',
              '3.26',
              '2.71',
              '11.22',
              '8.62',
              '-3.57',
              '0.17',
              '5.92',
              '-7.90'
          ],
          total: '44.15'
      },
      {
          year: 2019,
          months: [
              '-0.02',
              '23.15',
              '13.47',
              '0.61',
              '6.42',
              '5.01',
              '1.79',
              '-2.49',
              '3.29',
              '3.00',
              '-2.93',
              '9.04'
          ],
          total: '75.57'
      },
      {
          year: 2018,
          months: [
              '0.04',
              '-7.32',
              '13.57',
              '-0.10',
              '2.03',
              '-12.79',
              '5.97',
              '-6.67',
              '2.16',
              '-1.56',
              '13.35',
              '-3.50'
          ],
          total: '1.83'
      },
      {
          year: 2017,
          months: [
              '0.20',
              '4.61',
              '-6.32',
              '-0.30',
              '-7.62',
              '2.52',
              '-7.48',
              '12.64',
              '0.52',
              '0.12',
              '-6.91',
              '-2.84'
          ],
          total: '-12.04'
      },
      {
          year: 2016,
          months: [
              '-1.48',
              '1.78',
              '29.00',
              '-0.16',
              '-1.20',
              '7.19',
              '-1.93',
              '8.70',
              '6.42',
              '4.32',
              '6.43',
              '4.18'
          ],
          total: '79.47'
      },
      {
          year: 2015,
          months: [
              '0.20',
              '8.26',
              '27.69',
              '-0.04',
              '44.18',
              '-2.01',
              '-15.22',
              '-5.77',
              '1.82',
              '29.94',
              '23.85',
              '20.89'
          ],
          total: '209.56'
      },
      {
          year: 2014,
          months: [
              '-0.47',
              '6.66',
              '1.83',
              '-0.38',
              '5.43',
              '9.57',
              '12.58',
              '11.62',
              '20.81',
              '2.01',
              '5.76',
              '-13.22'
          ],
          total: '76.82'
      },
      {
          year: 2013,
          months: [
              '0.00',
              '7.09',
              '-3.85',
              '-0.28',
              '19.13',
              '-12.81',
              '14.25',
              '11.10',
              '6.80',
              '0.21',
              '14.21',
              '-1.12'
          ],
          total: '63.62'
      }
  ]

  const getHeatmapStyle = (value: any) => {
      if (value === null || value === undefined) return {}
      if (value === 0) return { backgroundColor: 'transparent' }
      if (value > 0) {
          const opacity = Math.min(Math.abs(value) / 15, 1)
          return {
              backgroundColor: `rgba(255, 87, 34, ${0.2 + opacity * 0.8})`,
              color: '#fff',
              fontWeight: value > 10 ? 'bold' : 'normal'
          }
      } else {
          const opacity = Math.min(Math.abs(value) / 15, 1)
          return {
              backgroundColor: `rgba(0, 196, 151, ${0.2 + opacity * 0.8})`,
              color: '#fff',
              fontWeight: value < -10 ? 'bold' : 'normal'
          }
      }
  }

  const getValueColorClass = (val: number) => {
      if (val > 0) return 'text-red'
      if (val < 0) return 'text-green'
      return ''
  }

  // --- FAQ & 风险数据 (保持不变) ---
  const drawdownDist = ref([
      { range: '0%~10%', count: 193 },
      { range: '10%~20%', count: 11 },
      { range: '20%~30%', count: 1 },
      { range: '30%~40%', count: 2 },
      { range: '40%~50%', count: 0 },
      { range: '>50%', count: 1 }
  ])
  const topDrawdowns = ref<DrawdownEvent[]>([
      {
          startDate: '2015-06-12',
          troughDate: '2015-07-08',
          endDate: '2015-11-24',
          drawdown: '-50.92',
          rawDd: -0.5092435194746736,
          ddDays: 26,
          fixDays: 139
      },
      {
          startDate: '2017-03-20',
          troughDate: '2018-10-18',
          endDate: '2019-02-25',
          drawdown: '-33.91',
          rawDd: -0.3390770332197848,
          ddDays: 577,
          fixDays: 130
      },
      {
          startDate: '2024-01-31',
          troughDate: '2024-02-07',
          endDate: '2024-02-27',
          drawdown: '-33.73',
          rawDd: -0.33725746954900077,
          ddDays: 7,
          fixDays: 20
      },
      {
          startDate: '2024-05-17',
          troughDate: '2024-06-06',
          endDate: '2024-09-24',
          drawdown: '-21.18',
          rawDd: -0.21177939390773315,
          ddDays: 20,
          fixDays: 110
      },
      {
          startDate: '2024-12-12',
          troughDate: '2025-01-02',
          endDate: '2025-03-18',
          drawdown: '-18.07',
          rawDd: -0.18069585108981195,
          ddDays: 21,
          fixDays: 75
      },
      {
          startDate: '2020-09-08',
          troughDate: '2021-02-08',
          endDate: '2021-03-01',
          drawdown: '-17.12',
          rawDd: -0.17118920909998162,
          ddDays: 153,
          fixDays: 21
      },
      {
          startDate: '2016-02-24',
          troughDate: '2016-02-29',
          endDate: '2016-03-18',
          drawdown: '-15.48',
          rawDd: -0.15476190476190474,
          ddDays: 5,
          fixDays: 18
      },
      {
          startDate: '2014-11-28',
          troughDate: '2014-12-23',
          endDate: '2015-03-09',
          drawdown: '-14.94',
          rawDd: -0.14941677189467428,
          ddDays: 25,
          fixDays: 76
      },
      {
          startDate: '2016-05-05',
          troughDate: '2016-05-18',
          endDate: '2016-06-28',
          drawdown: '-14.42',
          rawDd: -0.14424527862902423,
          ddDays: 13,
          fixDays: 41
      },
      {
          startDate: '2013-05-30',
          troughDate: '2013-06-25',
          endDate: '2013-08-01',
          drawdown: '-13.22',
          rawDd: -0.13217296487973187,
          ddDays: 26,
          fixDays: 37
      }
  ])
  const openFaqIndex = ref<number | null>(0)
  const toggleFaq = (index: number) => {
      openFaqIndex.value = openFaqIndex.value === index ? null : index
  }
  const faqList = ref([
      {
          question: '我如何参与该策略？',
          answer: '本策略通过量化模型筛选符合要求的股票，并在每个交易日14:20检查排名：现有持仓仍在前20名便继续持有，出现调入调出信号时再按页面建议执行。'
      },
      {
          question: '为什么前10名买入、前20名持有？',
          answer: '前10名是新股票的买入候选区；已经持有的股票只要仍在前20名，就继续持有。第11—20名仅为现有持仓提供排名缓冲，不会作为新股买入，也不代表组合会同时持有20只股票。这样可以减少排名小幅波动造成的不必要换手。'
      },
      {
          question: '策略何时更新，什么情况下需要调仓？',
          answer: '策略在每个交易日14:20检查最新排名。只有组合出现股票调入或调出时，才需要根据页面提示换股；若组合成分没有变化，则按“今日无需调仓”处理。单只股票权重超过12%属于个人持仓管理，不作为换股通知的触发条件，需要用户自行检查和减仓。'
      },
      {
          question: '10支股票我应该如何分配资金？',
          answer: '首次建仓及新调入股票以10%为目标。策略不会每天把全部持仓恢复等权；只有单只权重严格超过12%时，才将其削减到10%，释放资金依次补给当前权重最低的其他持仓。'
      },
      {
          question: '我应该如何管理实际持仓权重？',
          answer: '建议在每个交易日收盘后，以证券账户中的实际持仓市值计算各股票权重。若单只股票权重严格超过12%，请自行将其减至约10%。由于每位用户的买入价格、持仓股数和资金变化不同，网页无法持续自动跟踪个人账户权重，页面数据仅作为检查与调仓参考。'
      },
      {
          question: '遇到涨停、跌停或停牌时如何处理？',
          answer: '待调出的持仓若处于涨停，本次不卖出并继续保留，也不会为该席位补入新股；待调入的股票若处于跌停，策略会跳过它，并从剩余前10名中顺延寻找其他未持有且可买入的股票。停牌持仓继续保留，新停牌股票不买入。'
      },
      {
          question: '策略走势是否考虑交易成本？',
          answer: '策略走势在发生调仓时，会按照单边0.1%的滑点，对实际买入和卖出换手分别计提成本。该数值用于模拟成交价格偏差，不等同于券商佣金、印花税等实际费用，真实交易成本请以个人账户为准。'
      },
      {
          question: '策略在1月和4月会空仓吗？',
          answer: '不会。当前策略全年保持满仓运行，1月和4月也不例外。模型每天根据最新排名检查持仓，满足调出条件时才更换个股，不会因月份切换为空仓。'
      },
      {
          question: '我应该配置多少比例？',
          answer: '微盘股属于高风险、高弹性的进攻型策略，旨在博取Alpha超额收益。但该策略对流动性极其敏感，若遇市场黑天鹅或资金面收紧，净值波动将显著放大。因此，建议将其作为投资组合中的“卫星资产”，配置比例严格控制在20%以内，以平衡整体风险。'
      }
  ])

  const applyStrategyData = (data: any, benchmark: Hs300Daily) => {
          const series = prepareStrategySeries(data.dateList, data.strategyData)
          const benchmarkData = alignHs300Closes(series.dates, benchmark)
          const drawdownAnalysis = calculateDrawdownAnalysis(series.values, series.dates)

          backtestPeriodText.value = formatBacktestPeriod(series.dates)
          strategyStats.value = calculateStats(series.values, series.dates)
          profitLossRatio.value = calculateProfitLossRatio(series.values)
          monthlyReturns.value = calculateMonthlyReturns(series.values, series.dates)
          monthlySummary.value = calculateMonthlySummary(monthlyReturns.value)
          drawdownDist.value = drawdownAnalysis.distribution
          topDrawdowns.value = drawdownAnalysis.drawdowns
          initChart(series.dates, series.values, benchmarkData)
  }

  const fetchRealtimeStatus = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'getMicroCapRealtimeInfo',
              data: { action: 'get' }
          })
          const payload = response.result?.data
          if (!response.result?.success || !payload) return

          realtimeUpdatedAt.value = payload.updatedAt || payload.updatedMinute || ''
      } catch (error) {
          throwIfAuthExpired(error)
          console.warn('微盘实时状态读取失败:', error)
      }
  }

  const getlocalData = async () => {
      try {
          const response: any = await callCloudFunction({
              name: 'getMicroCapStrategyData',
              data: { action: 'get' }
          })
          const payload = response.result?.data
          if (!response.result?.success || !payload?.dateList?.length || !payload?.strategyData?.length) {
              throw new Error(response.result?.message || '微盘股策略数据为空')
          }
          return payload
      } catch (error) {
          throwIfAuthExpired(error)
          console.error('微盘股策略数据加载失败:', error)
          showMessage?.(error instanceof Error ? error.message : '微盘股策略数据加载失败', 'error')
          return null
      }
  }

  // --- 生命周期 ---
  const refreshStrategyDataOnReturn = () => {
      if (
          document.visibilityState === 'visible' &&
          canViewPremiumContent.value &&
          Date.now() - lastStrategyFetchAt >= STRATEGY_RETURN_COOLDOWN_MS
      ) {
          fetchStrategyData()
      }
  }

  const handleResize = () => {
      myChart?.resize()
      myChart?.setOption({ grid: getChartGridOption() })
  }

  let isMicroCapUnmounted = false

  onMounted(async () => {
      isMicroCapUnmounted = false
      document.addEventListener('visibilitychange', refreshStrategyDataOnReturn)
      window.addEventListener('resize', handleResize)

      const chartDataPromise = Promise.all([getlocalData(), loadHs300Daily()])
      const loadingTasks: Promise<any>[] = [fetchRealtimeStatus()]
      if (canViewPremiumContent.value) {
          loadingTasks.push(fetchStrategyData(), fetchStockMap())
      }

      const [[chartData, benchmark]] = await Promise.all([chartDataPromise, ...loadingTasks])
      if (isMicroCapUnmounted) return
      isLoading.value = false
      if (chartData) {
          try {
              await nextTick()
              if (isMicroCapUnmounted) return
              applyStrategyData(chartData, benchmark)
          } catch (error) {
              console.error('微盘股策略数据处理失败:', error)
              showMessage?.(error instanceof Error ? error.message : '微盘股策略数据处理失败', 'error')
          }
      }
  })

  onUnmounted(() => {
      isMicroCapUnmounted = true
      document.removeEventListener('visibilitychange', refreshStrategyDataOnReturn)
      window.removeEventListener('resize', handleResize)
      myChart?.dispose()
      myChart = null
  })

  // [新增] 控制确认弹窗显示
  const showConfirmModal = ref(false)

  // 1. [修改] 点击“录入此结果”按钮时触发的函数
  const requestApplyPlan = () => {
      // 先检查登录，没登录直接拦截，不弹确认框
      if (!userStore.isLoggedIn) {
          showMessage('请先登录后保存数据', 'warning')
          return
      }

      if (!hasCalculated.value) return

      // 打开确认弹窗
      showConfirmModal.value = true
  }

  // 2. [修改] 真正的执行函数 (原 applyPlanToHoldings 改名或修改内容)
  const executeApplyPlan = async () => {
      // 关闭弹窗
      showConfirmModal.value = false

      const newHoldings: any[] = []

      // ... 原有的构建 newHoldings 逻辑 ...
      allocationData.value.forEach((val: any, code: string) => {
          if (val.shares > 0) {
              const stockInfo = latestPortfolio.value.find((s: any) => s.code === code)
              newHoldings.push({
                  code: code,
                  name: stockInfo ? stockInfo.name : '未知',
                  shares: val.shares
              })
          }
      })

      try {
          await userStore.updateHoldings(newHoldings)
          showMessage('已将目标组合录入为当前持仓！', 'success')
          calculateWithCurrentData() // 使用刚录入的持仓刷新本地调仓结果
      } catch (err: any) {
          console.error(err)
          showMessage(err.message || '录入失败', 'error')
      }
  }
</script>

<style scoped>
  /* =========================================
                                                                                                                                                                                                                                            全局与基础样式 (Theme: #d9c06c / Khaki)
                                                                                                                                                                                                                                            ========================================= */
  :global(body),
  :global(html) {
      overflow-x: clip;
      padding: 0;
      margin: 0;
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

  .page-wrapper {
      padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom);
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      box-sizing: border-box;

      /* 微盘股主题色背景渐变 */
      background: radial-gradient(circle at 15% 50%, #4a4a2a, transparent 40%),
          radial-gradient(circle at 85% 50%, #4a4a2a, transparent 40%), #121212;
      background-color: #121212;
  }

  .main-container {
      margin: 0 auto;
      width: 100%;
      max-width: var(--xk-page-max-width, 1200px);
      box-sizing: border-box;
  }

  /* 页面头部 */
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
  }

  .back-button:hover {
      color: #d9c06c;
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
      font-size: 2.8rem;
      color: #d9c06c;
      text-shadow: 0 0 15px #d9c06c;
  }

  .subtitle {
      font-size: 1.1rem;
      color: #b0c4de;
  }

  /* 内容卡片 */
  .content-grid {
      display: grid;
      gap: 1.5rem;
  }

  .content-card {
      padding: 1.5rem 2rem;
      min-width: 0;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      backdrop-filter: blur(10px);
      animation: fadeInUp 0.5s ease-out forwards;
  }

  .content-card:hover {
      border-color: rgb(217 192 108 / 50%); /* Theme color hover */
  }

  .card-title {
      padding-left: 1rem;
      margin-top: 0;
      margin-bottom: 1rem;
      font-size: 1.4rem;
      color: #fff;
      font-weight: bold;
      border-left: 4px solid #d9c06c; /* Theme border */
  }

  .card-title.no-margin {
      margin-bottom: 0;
  }

  .card-title.no-border {
      border-left: none;
      padding-left: 0;
  }

  .card-description {
      margin-bottom: 1rem;
      font-size: 0.95rem;
      color: #b0c4de;
      line-height: 1.8;
  }

  .idea-list {
      list-style-type: none;
      padding-left: 1.5rem;
      color: #b0c4de;
      line-height: 1.8;
  }

  .idea-list li {
      position: relative;
      margin-bottom: 0.5rem;
  }

  .idea-list li::before {
      content: '✔';
      position: absolute;
      left: -1.5rem;
      color: #d9c06c;
  }

  /* 风险卡片特殊样式 */
  .risk-warning-card {
      border-left-color: #dc3545;
  }

  .risk-warning-card .card-title {
      color: #f87171;
      border-left-color: #dc3545;
  }

  /* =========================================
                                                                                                                                                                                                                                                                                                                                       新增模块样式：最新持仓与调仓
                                                                                                                                                                                                                                                                                                                                       ========================================= */
  .holdings-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      gap: 1rem;
  }

  .holdings-card-header .card-title {
      margin-bottom: 0;
  }

  .holdings-actions {
      display: flex;
      align-items: center;
      gap: 0.45rem;
  }

  .ranking-icon-button {
      display: grid;
      width: 26px;
      height: 26px;
      padding: 0;
      color: #b0c4de;
      background: rgb(0 0 0 / 16%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 4px;
      cursor: pointer;
      place-items: center;
  }

  .ranking-icon-button:hover {
      color: #f4dda0;
      border-color: rgb(217 192 108 / 42%);
  }

  :global(.el-dialog.micro-ranking-dialog) {
      --el-dialog-bg-color: #1b2233;
      --el-text-color-primary: #eef2f8;
      --el-text-color-regular: #b0c4de;
      --el-border-color: rgb(255 255 255 / 10%);
      --el-fill-color-blank: #1b2233;
      --el-mask-color: rgb(27 34 51 / 85%);

      max-height: calc(100dvh - 32px);
      overflow-y: auto;
      padding: 0;
      background: linear-gradient(125deg, #20252c, #20233c);
      border: 1px solid rgb(176 196 222 / 30%);
      border-radius: 12px;
  }

  :global(.micro-ranking-dialog .el-dialog__header) {
      padding: 1.5rem 2rem 0;
  }

  :global(.micro-ranking-dialog .el-dialog__title) {
      display: block;
      padding-left: 1rem;
      border-left: 4px solid #d9c06c;
      font-size: 1.2rem;
      font-weight: 700;
  }

  :global(.micro-ranking-dialog .el-dialog__body) {
      padding: 1.5rem 2rem;
  }

  @media (max-width: 640px) {
      :global(.micro-ranking-dialog .el-dialog__header) {
          padding: 1.25rem 1rem 0;
      }

      :global(.micro-ranking-dialog .el-dialog__body) {
          padding: 1.25rem 1rem;
      }
  }

  .ranking-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1rem;
      font-size: 0.85rem;
  }

  .holdings-note {
      display: flex;
      align-items: center;
      padding: 0.75rem 0.9rem;
      margin-bottom: 0.85rem;
      background: rgb(217 192 108 / 8%);
      border: 1px solid rgb(217 192 108 / 24%);
      border-radius: 8px;
      gap: 0.7rem;
  }

  .holdings-note strong {
      font-size: 0.85rem;
      color: #d9c06c;
      flex: 0 0 auto;
      line-height: 1.6;
  }

  .holdings-note span {
      font-size: 0.82rem;
      color: #aebfd3;
      line-height: 1.6;
  }

  .rank-rule-strip {
      display: grid;
      margin-bottom: 0.9rem;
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
      color: #fff8a8;
      background: rgb(217 192 108 / 13%);
      border: 1px solid rgb(217 192 108 / 34%);
  }

  .rank-rule-strip .buffer {
      color: #d8d3a5;
      background: rgb(217 192 108 / 6%);
      border: 1px solid rgb(217 192 108 / 18%);
  }

  .rank-rule-strip .exit {
      color: #fca5a5;
      background: rgb(217 83 79 / 9%);
      border: 1px solid rgb(217 83 79 / 25%);
  }

  .position-management-note {
      display: flex;
      align-items: flex-start;
      padding: 0.75rem 0.9rem;
      margin-bottom: 1.25rem;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 9%);
      border-left: 3px solid rgb(217 192 108 / 60%);
      border-radius: 8px;
      gap: 0.7rem;
  }

  .position-management-note strong {
      font-size: 0.85rem;
      color: #f4dda0;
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

  .section-heading {
      margin: 0;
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
      padding: 0.4rem 0.55rem 0.4rem 0.75rem;
      font-size: 0.82rem;
      color: #94a3b8;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 999px;
      cursor: pointer;
      gap: 0.45rem;
      transition:
          color 0.2s ease,
          background-color 0.2s ease,
          border-color 0.2s ease;
  }

  .portfolio-view-toggle button:hover {
      color: #d8e4f2;
      border-color: rgb(217 192 108 / 28%);
  }

  .portfolio-view-toggle button.active {
      color: #f4dda0;
      background: rgb(217 192 108 / 10%);
      border-color: rgb(217 192 108 / 38%);
      box-shadow: inset 0 0 0 1px rgb(217 192 108 / 6%);
  }

  .portfolio-view-toggle em {
      display: grid;
      min-width: 1.4rem;
      height: 1.4rem;
      font-size: 0.72rem;
      background: rgb(0 0 0 / 18%);
      border-radius: 999px;
      place-items: center;
      font-style: normal;
      font-weight: 700;
  }

  .portfolio-view-toggle button.active em {
      color: #1c1917;
      background: #d9c06c;
  }

  .ranking-note {
      margin: 0 0 1rem;
      font-size: 0.82rem;
      color: #9fb2cc;
      line-height: 1.6;
  }

  .allocation-section {
      padding-top: 1rem;
      margin-top: 1rem;
      border-top: 1px solid rgb(255 255 255 / 8%);
  }

  .allocation-section .section-heading {
      margin-bottom: 0.75rem;
  }

  .allocation-section .calculator-toolbar {
      margin-bottom: 0;
  }

  .portfolio-table-title {
      margin-top: 1.5rem;
  }

  .ranking-table {
      min-width: 760px;
  }

  .portfolio-ranking-row {
      background: rgb(217 192 108 / 14%);
  }

  .ranking-status-badge {
      display: inline-block;
      box-sizing: content-box;
      width: 3em;
      padding: 2px 8px;
      border: 1px solid rgb(176 196 222 / 24%);
      border-radius: 12px;
      color: #b0c4de;
      background: rgb(176 196 222 / 8%);
      font-size: 0.75rem;
      text-align: center;
  }

  .ranking-holding-badge {
      border-color: rgb(212 175 55 / 30%);
      color: #f4dda0;
      background: rgb(212 175 55 / 12%);
  }

  .rank-zone-badge {
      display: inline-block;
      padding: 0.18rem 0.48rem;
      font-size: 0.75rem;
      border-radius: 999px;
      font-weight: 600;
  }

  .rank-zone-badge.entry {
      color: #1b190b;
      background: linear-gradient(135deg, #fff8a8, #d4af37);
      border: 1px solid rgb(255 248 168 / 72%);
      font-weight: 700;
      box-shadow: 0 0 10px rgb(217 192 108 / 12%);
  }

  .rank-zone-badge.buffer {
      color: #f4dda0;
      background: rgb(212 175 55 / 12%);
      border: 1px solid rgb(212 175 55 / 30%);
  }

  .strategy-weight {
      color: #d9c06c !important;
      font-weight: 700;
  }

  @media (max-width: 768px) {
      .holdings-card-header,
      .holdings-note,
      .position-management-note,
      .portfolio-view-header {
          align-items: flex-start;
          flex-direction: column;
      }

      .holdings-actions { align-self: flex-end; }

      .rank-rule-strip {
          grid-template-columns: 1fr;
      }

      .portfolio-view-toggle {
          flex-wrap: wrap;
      }
  }

  .card-subtitle {
      padding-bottom: 0.5rem;
      margin-top: 2rem;
      margin-bottom: 1rem;
      font-size: 1.1rem;
      color: #fff;
      font-weight: bold;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .table-wrapper {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
  }

  /* .data-table {
                                                                                                                                                                                                                                                                            width: 100%;
                                                                                                                                                                                                                                                                            border-collapse: collapse;
                                                                                                                                                                                                                                                                            min-width: 600px;
                                                                                                                                                                                                                                                                            table-layout: fixed;
                                                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                                                        .data-table th,
                                                                                                                                                                                                                                                                        .data-table td {
                                                                                                                                                                                                                                                                            padding: 0.8rem 1rem;
                                                                                                                                                                                                                                                                            text-align: left;
                                                                                                                                                                                                                                                                            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                                                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                                                        .data-table th {
                                                                                                                                                                                                                                                                            color: #ffffff;
                                                                                                                                                                                                                                                                            font-weight: bold;
                                                                                                                                                                                                                                                                            border-bottom: 2px solid rgba(255, 255, 255, 0.1);
                                                                                                                                                                                                                                                                            white-space: nowrap;
                                                                                                                                                                                                                                                                        } */

  .data-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 0;
  }

  .data-table th {
      padding: 0.8rem;
      text-align: center;
      white-space: nowrap;
      color: #fff;
      background: rgb(0 0 0 / 20%);
      border: 1px solid rgb(255 255 255 / 10%);
      font-weight: bold;
  }

  .data-table td {
      padding: 0.8rem;
      font-size: 0.9rem;
      text-align: center;
      white-space: nowrap;
      color: #b0c4de;
      border: 1px solid rgb(255 255 255 / 10%);
  }

  .data-table td {
      color: #b0c4de;
  }

  .code-font {
      /* font-family: 'Roboto Mono', monospace; */
      opacity: 1;
  }

  .text-red {
      color: #ff5722 !important;
  }

  .text-green {
      color: #00c497 !important;
  }

  .premium-lock-card {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 280px;
      text-align: center;
      flex-direction: column;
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
      background: rgb(217 192 108 / 10%);
      border: 1px solid rgb(217 192 108 / 25%);
      border-radius: 50%;
      place-items: center;
  }

  .premium-lock-button {
      padding: 0.7rem 1.2rem;
      margin-top: 1rem;
      color: #171609;
      background: #d9c06c;
      border: 0;
      border-radius: 6px;
      font-weight: 700;
      cursor: pointer;
  }

  .premium-lock-button:hover {
      background: #fff2a8;
  }

  /* 调仓指引 Grid */
  .adjustments-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      margin-bottom: 1rem;
  }

  .adjustment-title {
      margin: 0 0 0.8rem;
      font-size: 1rem;
      font-weight: 600;
  }

  .adjustment-title.buy {
      color: #00c497;
  }

  .adjustment-title.sell {
      color: #ff5722;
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

  .adjustment-item-empty {
      padding: 0.5rem 0;
      font-size: 0.9rem;
      color: #8392a5;
  }

  .action-badge {
      padding: 0.2rem 0.6rem;
      font-size: 0.8rem;
      color: #fff;
      border-radius: 4px;
      font-weight: bold;
  }

  .action-badge.buy {
      background-color: rgb(0 196 151 / 70%);
  }

  .action-badge.sell {
      background-color: rgb(255 87 34 / 70%);
  }

  /* =========================================
                                                                                                                                                                                                                                                                                                                                       新增模块样式：图表与统计 (Charts & Stats)
                                                                                                                                                                                                                                                                                                                                       ========================================= */
  .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      flex-wrap: wrap;
      gap: 0.5rem;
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

  .stat-label {
      margin-bottom: 0.3rem;
      font-size: 0.8rem;
      color: #8392a5;
  }

  .stat-value {
      font-size: 1.1rem;
      font-weight: bold;
      color: #fff;
  }

  .stat-value.highlight {
      color: #d9c06c;
  } /* Yellow for Micro-cap */
  .stat-value.negative {
      color: #00c497;
  }

  /* =========================================
                                                                                                                                                                                                                                                                                                                                       新增模块样式：热力图 (Heatmap)
                                                                                                                                                                                                                                                                                                                                       ========================================= */
  .heatmap-container {
      overflow-x: auto;
  }

  .heatmap-table {
      width: 100%;
      border-collapse: collapse;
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
      font-size: 0.8rem;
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

  .year-col {
      color: #b0c4de;
      background: rgb(255 255 255 / 2%);
      font-weight: bold;
  }

  .year-total {
      font-weight: bold;
      color: #fff;
  }

  /* =========================================
                                                                                                                                                                                                                                                                                                                                       新增模块样式：风险分析
                                                                                                                                                                                                                                                                                                                                       ========================================= */
  .risk-summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;
      margin-bottom: 2rem;
  }

  .risk-box {
      padding: 1.5rem 1rem;
      text-align: center;
      background: rgb(255 255 255 / 3%);
      border: 1px solid rgb(255 255 255 / 5%);
      border-radius: 8px;
  }

  .risk-label {
      margin-bottom: 0.5rem;
      font-size: 0.85rem;
      color: #8392a5;
  }

  .risk-main-val {
      margin-bottom: 0.3rem;
      font-size: 1.4rem;
      color: #d9c06c; /* Theme Yellow */
      font-weight: bold;
  }

  .risk-sub-val {
      font-size: 0.8rem;
      color: #b0c4de;
  }

  /* 分布图表 */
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
      flex: 1;
      border-right: 1px solid rgb(255 255 255 / 5%);
  }

  .dist-col:last-child {
      border-right: none;
  }

  .dist-bar-row {
      align-items: center;
      height: 40px;
      background: rgb(0 0 0 / 20%);
  }

  .dist-block.yellow-theme {
      padding: 0.3rem 0;
      color: #121212;
      background: linear-gradient(145deg, #d9c06c, #bfa34e); /* Yellow Gradient */
      border-radius: 4px;
      font-weight: bold;
  }

  .risk-table {
      min-width: 700px;
  }

  /* =========================================
                                                                                                                                                                                                                                                                                                                                       FAQ 样式
                                                                                                                                                                                                                                                                                                                                       ========================================= */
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
      color: #d9c06c;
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

  /* =========================================
                                                                                                                                                                                                                                                     移动端适配 (最终修正版)
                                                                                                                                                                                                                                                     ========================================= */
  @media (max-width: 768px) {
      /* 1. 核心修复：给所有滚动容器添加渐变遮罩，增加高级感 */
      .table-container,
      .table-wrapper,
      .heatmap-container {
          -webkit-mask-image: linear-gradient(
              to right,
              transparent,
              black 15px,
              black 95%,
              transparent
          );
          mask-image: linear-gradient(to right, transparent, black 15px, black 95%, transparent);
      }

      /* 2. 页面容器调整：确保不超出屏幕 */
      .page-wrapper {
          overflow-x: hidden;
          width: 100%; /* 强制视口宽度 */
          box-sizing: border-box;
      }

      /* 3. 头部标题适配 */
      .page-header {
          margin-bottom: 2rem;
      }

      .main-title {
          font-size: 2rem;
          gap: 0.8rem;
      }

      .subtitle {
          padding: 0 1rem; /* 增加文字内边距防止贴边 */
          font-size: 0.95rem;
      }

      /* 4. 卡片间距与排版 */
      .content-card {
          padding: 1.5rem 1rem;
      }

      /* 5. 修复：图表头部标题和日期竖向排列 */
      .card-header-row {
          flex-direction: column;
          align-items: flex-start;
          gap: 0.8rem;
      }

      /* 6. 调仓指引：单列显示 */
      .adjustments-grid {
          grid-template-columns: 1fr;
          gap: 1.5rem;
      }

      /* 7. 统计条：改为2列网格 */
      .stats-bar {
          grid-template-columns: repeat(2, 1fr);
          padding: 1rem;
          gap: 1rem;
      }

      /* 8. 风险数据：单列显示 */
      .risk-summary-grid {
          grid-template-columns: 1fr;
          gap: 1rem;
      }

      .risk-box {
          display: flex;
          align-items: center;
          padding: 1.2rem;
          flex-direction: column;
      }

      /* 9. 字体与细节微调 */
      .faq-question {
          font-size: 0.95rem;
      }

      .data-table,
      .heatmap-table,
      .risk-table,
      .dist-table-inner {
          font-size: 0.85rem;
      }

      /* 10. 修复回撤分布表的容器边距 */
      .dist-table-container {
          overflow-x: auto;
          margin-bottom: 0;
      }
  }

  /* --- 新增：紧凑型计算器工具条样式 --- */
  .calculator-toolbar {
      display: flex;
      justify-content: space-between; /* 两端对齐 */
      align-items: center;
      padding: 0.8rem 1rem;
      margin-bottom: 1.5rem;
      background: rgb(0 0 0 / 40%);
      border: 1px solid rgb(217 192 108 / 20%);
      border-radius: 8px;
      flex-wrap: wrap;
      gap: 1rem;
  }

  .calc-left {
      display: flex;
      align-items: center;
      gap: 0.8rem;
  }

  /* 输入框容器 */
  .input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
  }

  .currency-symbol {
      position: absolute;
      left: 10px;
      z-index: 2;
      font-size: 1rem;
      color: #d9c06c;
      font-weight: bold;
  }

  /* 输入框样式：变短、变精致 */
  .compact-input {
      padding: 0.5rem 0.5rem 0.5rem 1.8rem; /* 左边留出 ¥ 符号的位置 */
      width: 140px; /* 限制宽度 */
      font-size: 1rem;
      color: #fff;
      background: rgb(255 255 255 / 10%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 6px;
      outline: none;
      transition: all 0.3s;
  }

  .compact-input:focus {
      background: rgb(0 0 0 / 30%);
      border-color: #d9c06c;
  }

  .calc-btn-compact {
      padding: 0.55rem 1rem;
      font-size: 0.9rem;
      color: #121212;
      background: #d9c06c;
      border: none;
      border-radius: 6px;
      font-weight: bold;
      cursor: pointer;
  }

  .calc-btn-compact:hover {
      opacity: 0.9;
  }

  /* 行内摘要样式 */
  .calc-summary-inline {
      display: flex;
      align-items: center;
      gap: 1.5rem;

      /* background: rgba(255, 255, 255, 0.03); */
      padding: 0.4rem 0.8rem;
      border-radius: 6px;
  }

  .summary-tag {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      line-height: 1.2;
  }

  .summary-tag .label {
      margin-bottom: 2px;
      font-size: 0.7rem;
      color: #8392a5;
  }

  .summary-tag .value {
      font-size: 1rem;
      font-weight: bold;
      color: #fff;
  }

  .summary-tag .value.highlight {
      color: #d9c06c;
  }

  .summary-tag .value.warn {
      color: #ff5722;
  }

  /* 表格计算列高亮 */
  .calc-col-head {
      color: #d9c06c !important;
      background: rgb(217 192 108 / 15%) !important;
  }

  .calc-col-cell {
      background: rgb(217 192 108 / 3%);
  }

  /* 移动端适配 */
  @media (max-width: 600px) {
      .calculator-toolbar {
          flex-direction: column;
          align-items: stretch;
      }

      .compact-input {
          width: 100%;
      }

      .calc-summary-inline {
          justify-content: space-between;
      }
  }

  /* --- 新增按钮样式 --- */
  .calc-btn-compact.outline {
      margin-left: 0.5rem;
      color: #d9c06c;
      background: transparent;
      border: 1px solid #d9c06c;
  }

  .calc-btn-compact.outline:hover {
      background: rgb(217 192 108 / 10%);
  }

  .action-text-btn {
      padding: 0;
      font-size: 0.85rem;
      text-decoration: underline;
      color: #00c497; /* Green */
      background: none;
      border: none;
      cursor: pointer;
  }

  /* --- 调仓列表右侧样式 --- */
  .adj-right {
      display: flex;
      align-items: center;
      gap: 0.6rem;
  }

  .shares-badge {
      font-size: 0.8rem;
      color: #fff;
      font-weight: bold;
  }

  /* --- Modal 弹窗样式 --- */
  .modal-overlay {
      position: fixed;
      z-index: 999;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow-y: auto;
      padding: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right))
          max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
      width: 100%;
      height: 100vh;
      height: 100svh;
      height: 100dvh;
      background: rgb(0 0 0 / 80%);
      inset: 0;
      backdrop-filter: blur(5px);
      box-sizing: border-box;
  }

  .modal-content {
      display: flex;
      overflow: hidden;
      width: 100%;
      max-width: 500px;
      max-height: 80vh; /* 防止太高 */
      max-height: min(80vh, calc(100svh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)));
      max-height: min(80vh, calc(100dvh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom)));
      background: #1e1e1e;
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 12px;
      box-shadow: 0 10px 30px rgb(0 0 0 / 50%);
      flex-direction: column;
      animation: fadeInUp 0.3s ease-out;
  }

  .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
      flex-shrink: 0;
  }

  .modal-header h3 {
      margin: 0;
      font-size: 1.2rem;
      color: #d9c06c;
  }

  .close-icon {
      font-size: 1.5rem;
      cursor: pointer;
      color: #8392a5;
  }

  .modal-body {
      overflow-y: auto;
      padding: 1rem;
      min-height: 0;
      flex: 1;
      -webkit-overflow-scrolling: touch;
  }

  .holding-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.8rem;
  }

  /* 输入框组 */
  .input-group {
      position: relative;
  }

  .modal-input {
      padding: 0.6rem;
      font-size: 0.95rem;
      color: #fff;
      background: rgb(255 255 255 / 5%);
      border: 1px solid rgb(255 255 255 / 10%);
      border-radius: 6px;
      outline: none;
  }

  .modal-input:focus {
      border-color: #d9c06c;
  }

  .modal-input.code {
      width: 90px;
      text-align: center;
  }

  .modal-input.shares {
      width: 80px;
      text-align: center;
  }

  .stock-name-display {
      overflow: hidden;
      font-size: 0.9rem;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: #b0c4de;
      flex: 1;
  }

  .delete-btn {
      padding: 0 0.5rem;
      font-size: 1rem;
      background: none;
      border: none;
      cursor: pointer;
  }

  .add-row-btn {
      padding: 0.8rem;
      margin-top: 0.5rem;
      width: 100%;
      color: #8392a5;
      background: rgb(255 255 255 / 5%);
      border: 1px dashed rgb(255 255 255 / 20%);
      border-radius: 6px;
      cursor: pointer;
  }

  .add-row-btn:hover {
      color: #fff;
      background: rgb(255 255 255 / 10%);
  }

  .modal-footer {
      display: flex;
      justify-content: flex-end;
      padding: 1rem;
      border-top: 1px solid rgb(255 255 255 / 10%);
      gap: 1rem;
      flex-shrink: 0;
  }

  .modal-btn {
      padding: 0.6rem 1.2rem;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-weight: bold;
  }

  .modal-btn.cancel {
      color: #8392a5;
      background: transparent;
  }

  .modal-btn.save {
      color: #121212;
      background: #d9c06c;
  }

  /* 移动端适配 */
  @media (max-width: 480px) {
      .modal-content {
          width: 100%;
          max-height: calc(100vh - 2rem);
          max-height: calc(100svh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom));
          max-height: calc(100dvh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom));
      }

      .modal-footer {
          padding-bottom: max(1rem, env(safe-area-inset-bottom));
      }

      .holding-row {
          gap: 0.3rem;
      }

      .modal-input.code {
          padding: 0.5rem 0.2rem;
          width: 70px;
          font-size: 0.85rem;
      }

      .modal-input.shares {
          padding: 0.5rem 0.2rem;
          width: 60px;
          font-size: 0.85rem;
      }

      .stock-name-display {
          font-size: 0.8rem;
      }

      /* 调整工具栏按钮，防止挤压 */
      .calc-left {
          justify-content: space-between;
          width: 100%;
      }

      .compact-input {
          width: 100px; /* 进一步缩小输入框 */
      }
  }

  /* --- 工具栏整体容器 --- */
  .calculator-toolbar {
      /* 核心布局：两端对齐，允许换行 */
      display: flex;
      justify-content: space-between;
      align-items: center; /* 垂直居中 */
      padding: 0.8rem 1rem;
      margin-bottom: 1.5rem;
      background: rgb(0 0 0 / 40%);
      border: 1px solid rgb(217 192 108 / 20%);
      border-radius: 8px;
      flex-wrap: wrap;
      gap: 1rem;
  }

  /* --- 左侧操作区 --- */
  .calc-left {
      display: flex;
      align-items: center;
      gap: 0.8rem;

      /* 移动端如果太窄，左侧也不要压缩太厉害 */
      flex-shrink: 0;
  }

  /* --- 右侧组合区 (统计 + 按钮) --- */
  .calc-right-group {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 1.5rem;

      /* 让右侧在空间不足时自动换行或是占满一行 */
      flex-wrap: wrap;
  }

  /* 统计数据行 */
  .stats-row {
      display: flex;
      gap: 1.5rem;
  }

  .summary-tag {
      display: flex;
      flex-direction: column;
      align-items: flex-start; /* 保持左对齐 */
      line-height: 1.2;
  }

  /* --- [新增] 录入结果按钮样式 --- */
  .apply-result-btn {
      display: flex;
      align-items: center;
      padding: 0.4rem 0.8rem;
      font-size: 0.85rem;
      white-space: nowrap; /* 防止文字换行 */
      color: #00c497;
      background: rgb(0 196 151 / 15%); /* 淡绿色背景 */
      border: 1px solid rgb(0 196 151 / 30%);
      border-radius: 4px;
      transition: all 0.3s;
      cursor: pointer;
      gap: 4px;
  }

  .apply-result-btn:hover {
      background: rgb(0 196 151 / 25%);
      transform: translateY(-1px);
  }

  /* --- 移动端适配 (重点) --- */
  @media (max-width: 700px) {
      .calculator-toolbar {
          /* 移动端改为纵向排列，左侧在上，右侧在下 */
          flex-direction: column;
          align-items: stretch; /* 拉伸填满宽度 */
          gap: 1.2rem;
      }

      .calc-left {
          justify-content: space-between; /* 按钮和输入框分散对齐 */
          width: 100%;
      }

      /* 输入框稍微缩短一点，给按钮留位置 */
      .compact-input {
          width: 90px;
      }

      .calc-right-group {
          justify-content: space-between; /* 统计和按钮分散对齐 */
          padding-top: 1rem;
          width: 100%;
          border-top: 1px solid rgb(255 255 255 / 10%); /* 加个顶部分割线 */
      }

      .stats-row {
          gap: 1rem; /* 缩小间距 */
      }

      .modal-content {
          width: 85%;
      }
  }

  /* 针对超小屏幕 (iPhone SE 等) 的微调 */
  @media (max-width: 380px) {
      .calc-right-group {
          flex-direction: column;
          align-items: flex-start;
          gap: 1rem;
      }

      .apply-result-btn {
          justify-content: center;
          width: 100%;
      }
  }

  /* --- 调仓列表项内部布局 --- */
  .adjustment-item {
      /* 确保 Flex 布局两端对齐 */
      display: flex;
      justify-content: space-between;
      align-items: center;

      /* ...原有的背景色等样式保持... */
  }

  /* 左侧：名字+代码 */
  .item-left {
      display: flex;
      align-items: baseline; /* 基线对齐，让文字底部对齐 */
      gap: 6px; /* 名字和代码的间距 */
      overflow: hidden; /* 防止过长溢出 */
  }

  .stock-name {
      font-weight: 500;
      white-space: nowrap;
  }

  /* [新增] 股票代码的小字样式 */
  .code-tiny {
      font-size: 0.8rem;
      font-family: 'Roboto Mono', monospace; /* 等宽字体更像代码 */
      color: #bec9d8; /* 灰色 */
      opacity: 0.8;
  }

  /* 移动端适配：如果屏幕特别小，允许名字和代码换行，或者缩小间距 */
  @media (max-width: 360px) {
      .item-left {
          flex-direction: column; /* 名字和代码上下排列 */
          align-items: flex-start;
          gap: 0;
      }

      .code-tiny {
          font-size: 0.75rem;
      }
  }

  /* --- 确认弹窗专用样式 --- */
  .confirm-dialog {
      max-width: 360px; /* 小巧一点 */
      border: 1px solid rgb(255 255 255 / 10%);
  }

  .modal-header.no-border {
      justify-content: center;
      padding-top: 1.5rem;
      padding-bottom: 0;
      border-bottom: none;
  }

  .confirm-title {
      margin: 0;
      font-size: 1.2rem;
      color: #fff; /* 普通白色标题 */
  }

  .modal-body.text-center {
      padding: 1rem 1.5rem;
      text-align: center;
  }

  .confirm-text {
      margin-bottom: 0.5rem;
      font-size: 1rem;
      color: #b0c4de;
      line-height: 1.6;
  }

  .confirm-text strong {
      color: #d9c06c; /* 重点文字用主题黄高亮 */
  }

  .confirm-subtext {
      font-size: 0.85rem;
      color: #909399; /* 弱化辅助文字 */
  }

  .modal-footer.center-footer {
      justify-content: center;
      border-top: none;
      padding-top: 0;
      padding-bottom: 1.5rem;
      gap: 1rem;
  }

  /* [修改] 确认按钮样式：用主题色，不用红色 */
  .modal-btn.confirm-primary {
      padding: 0.6rem 1.5rem;
      color: #121212;
      background: #d9c06c;
  }

  .modal-btn.confirm-primary:hover {
      background: #d4c550;
  }

  /* ... 原有的 .action-badge 基础样式保持不变 ... */
  .action-badge {
      padding: 0.2rem 0.6rem;
      min-width: 3em; /* 保证徽标宽度一致 */
      font-size: 0.8rem;
      text-align: center;
      color: #fff;
      border-radius: 4px;
      font-weight: bold;
  }

  /* 基础徽标样式 */
  .action-badge {
      display: inline-block;
      padding: 0.25rem 0.5rem; /* 稍微调整内边距 */
      min-width: 4em; /* 稍微宽一点以容纳4个字 */
      font-size: 0.8rem;
      text-align: center;
      color: #fff;
      border-radius: 4px;
      font-weight: bold;
  }

  /* --- 1. 全新买入 (New Buy) - A股红买 --- */
  .action-badge.new-buy {
      background-color: rgb(248 113 113 / 58%);
      border: 1px solid rgb(248 113 113 / 50%);
      box-shadow: 0 2px 6px rgb(248 113 113 / 32%);
      font-weight: 800;
  }

  /* --- 2. 增持 (Add Buy) - A股红买 --- */
  .action-badge.add-buy {
      color: #f87171;
      background-color: transparent;
      border: 1px solid rgb(248 113 113 / 62%);
  }

  /* --- 3. 全部卖出 (Clear Sell) - A股绿卖 --- */
  .action-badge.clear-sell {
      background-color: rgb(52 211 153 / 52%);
      border: 1px solid rgb(52 211 153 / 48%);
      box-shadow: 0 2px 6px rgb(52 211 153 / 28%);
      font-weight: 800;
  }

  /* --- 4. 减持 (Cut Sell) - A股绿卖 --- */
  .action-badge.cut-sell {
      color: #34d399;
      background-color: transparent;
      border: 1px solid rgb(52 211 153 / 62%);
  }

  /* 移动端微调：防止4个字把布局挤坏 */
  @media (max-width: 360px) {
      .action-badge {
          padding: 0.2rem 0.3rem;
          font-size: 0.75rem; /* 字体稍微改小 */
      }
  }
  .chart-title-row { display: flex; align-items: center; gap: 0.75rem; }
  .chart-scale-toggle { display: inline-flex; align-items: center; box-sizing: border-box; height: 34px; padding: 2px; background: rgb(0 0 0 / 28%); border: 1px solid rgb(176 196 222 / 24%); border-radius: 7px; }
  .chart-scale-button { display: inline-flex; align-items: center; height: 28px; padding: 0 0.65rem; font: inherit; font-size: 0.82rem; line-height: 1; color: #b0c4de; background: transparent; border: 0; border-radius: 5px; cursor: pointer; }
  .chart-scale-button.active { color: #17202a; background: #d9c06c; }
  .chart-scale-button:focus-visible { outline: 2px solid rgb(217 192 108 / 65%); outline-offset: 1px; }
  @media (min-width: 769px) { .nav-chart-header { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; column-gap: 0.75rem; } .nav-chart-header .chart-title-row { display: contents; } }
  @media (max-width: 768px) { .nav-chart-header .chart-title-row { justify-content: space-between; gap: 0.5rem; width: 100%; } .nav-chart-header .chart-title-row .card-title { padding-left: 0.65rem; margin-bottom: 0; font-size: 1.08rem; white-space: nowrap; } .nav-chart-header .chart-scale-toggle { flex: 0 0 auto; } .nav-chart-header .chart-scale-button { padding: 0 0.5rem; font-size: 0.78rem; } .nav-chart-header + .echart-container { height: 300px; } }
  @media (max-width: 480px) {
      .modal-content {
          width: 100%;
      }
  }
</style>

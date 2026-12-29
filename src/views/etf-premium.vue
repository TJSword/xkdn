<template>
  <div class="page-wrapper">
    <div class="main-container">
      <div class="page-header">
        <router-link v-if="userStore.isLoggedIn" to="/home" class="back-button">← 返回主页</router-link>
        <h1 class="main-title"><FeaturePageIcon type="nasdaq-premium" />美股QDII监控</h1>
        <p class="subtitle">观察场内纳指 ETF 实时折溢价轮动与场外美股 QDII 每日申购额度。</p>
      </div>

      <SegmentedTabs
        :model-value="activeView"
        class="view-tabs-bar"
        :items="viewTabItems"
        align="center"
        accent="#60a5fa"
        aria-label="美股QDII监控视图切换"
        @change="selectView"
      />

      <el-dialog v-model="spreadVisible" title="ETF 溢价差走势" width="min(960px, 94vw)" align-center append-to-body destroy-on-close class="etf-spread-dialog">
        <EtfPremiumSpread
          v-if="spreadVisible"
          :initial-first-code="spreadPair.first"
          :initial-second-code="spreadPair.second"
          :threshold="rotation.threshold"
        />
      </el-dialog>
      <div v-if="activeView === 'etf'" class="content-card">
        <div class="toolbar">
          <label class="field-group">搜索 ETF<input v-model.trim="query" type="search" placeholder="代码 / 名称" /></label>
          <div class="table-meta">
            <button class="refresh-button" @click="openSpread()">溢价差走势</button>
            <span>{{ refreshStatus }}</span>
            <span title="交易时段显示最近一次行情读取时间；非交易时段显示最新行情自带时间戳（北京时间）">{{ lastLoadInSession ? '更新时间' : '最新行情时间' }} {{ updatedAt || '—' }}</span>
            <button v-if="canForceRefresh" class="refresh-button" :disabled="loading" @click="loadData()">{{ loading ? '更新中' : '刷新' }}</button>
          </div>
        </div>

        <section v-if="holdingRow || lowestRow" class="decision-strip" aria-label="轮动参考摘要">
          <article class="decision-card">
            <span class="decision-label">当前参考持仓</span>
            <div class="decision-main">
              <strong>{{ holdingRow ? holdingRow.name : (rotation.holding || '—') }}</strong>
              <small v-if="holdingRow">{{ holdingRow.code }}</small>
            </div>
            <div class="decision-sub">
              <span>实时溢价</span>
              <strong :class="tone(holdingRow?.quote?.premium)">{{ percent(holdingRow?.quote?.premium) }}</strong>
            </div>
          </article>
          <article class="decision-card">
            <span class="decision-label">当前最低溢价</span>
            <div class="decision-main">
              <strong>{{ lowestRow ? lowestRow.name : '—' }}</strong>
              <small v-if="lowestRow">{{ lowestRow.code }}</small>
            </div>
            <div class="decision-sub">
              <span>实时溢价</span>
              <strong :class="tone(lowestRow?.quote?.premium)">{{ percent(lowestRow?.quote?.premium) }}</strong>
            </div>
          </article>
          <article :class="['decision-card', 'decision-spread', { 'is-triggered': isSpreadTriggered }]">
            <div class="decision-spread-top">
              <div>
                <span class="decision-label">溢价差 / 切换阈值</span>
                <div class="decision-main">
                  <strong :class="isSpreadTriggered ? 'positive' : ''">
                    {{ holdingSpread != null ? `${holdingSpread > 0 ? '+' : ''}${holdingSpread.toFixed(2)}%` : '—' }}
                  </strong>
                  <small>阈值 {{ rotation.threshold.toFixed(2) }}%</small>
                </div>
                <span v-if="isSpreadTriggered" class="trigger-pill">已达参考切换阈值</span>
                <span v-else class="decision-hint">未达阈值，继续参考当前持仓</span>
              </div>
              <button
                v-if="holdingRow && lowestRow && holdingRow.code !== lowestRow.code"
                type="button"
                class="compare-quick-btn"
                @click="openSpread(holdingRow.code, lowestRow.code)"
              >
                看这两只走势
              </button>
            </div>
          </article>
        </section>

        <p v-if="rotation.enabled && rotation.previousHolding" class="notice-text">最近策略参考更新：{{ rotation.previousHolding }} → {{ rotation.holding }}。这是策略记录，非实际成交。</p>
        <p v-if="loading && !updatedAt" class="loading-banner" role="status"><span class="loading-dot" aria-hidden="true"></span>正在加载最新纳指 ETF 实时行情与折溢价…</p>
        <p v-if="error || rotationError" class="notice-text" role="status">{{ error || rotationError }}</p>
        <div class="card-header-row"><h2>纳斯达克100 ETF</h2><span class="table-meta">腾讯行情 · {{ filteredRows.length }} 只</span></div>
        <div class="table-container">
          <table>
            <thead><tr>
              <th>代码 / 名称</th>
              <th>现价</th>
              <th :aria-sort="sortKey === 'changePercent' ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'">
                <button class="sort-button" @click="toggleSort('changePercent')">当日涨跌幅{{ sortIndicator('changePercent') }}</button>
              </th>
              <th>单位净值</th>
              <th>IOPV</th>
              <th :aria-sort="sortKey === 'premium' ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'">
                <button class="sort-button" @click="toggleSort('premium')">溢价率{{ sortIndicator('premium') }}</button>
              </th>
              <th>距最低</th>
              <th :aria-sort="sortKey === 'turnover' ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'">
                <button class="sort-button" @click="toggleSort('turnover')">成交额{{ sortIndicator('turnover') }}</button>
              </th>
              <th>对比</th>
            </tr></thead>
            <tbody>
              <tr v-for="row in filteredRows" :key="row.code" :class="{ 'holding-row': rotation.holding === row.code }">
                <td class="name-cell">
                  <div class="name-line">
                    <strong>{{ row.name }}</strong>
                    <span v-if="rotation.holding === row.code" class="row-badge holding">参考持仓</span>
                    <span v-if="lowestRow?.code === row.code" class="row-badge lowest">最低溢价</span>
                    <span v-if="row.quote?.turnover != null && row.quote.turnover < 5000" class="row-badge illiquid">低成交</span>
                  </div>
                  <small>{{ row.code }}</small>
                </td>
                <td>{{ number(row.quote?.price, 3) }}</td>
                <td :class="tone(row.quote?.changePercent)">{{ percent(row.quote?.changePercent) }}</td>
                <td>{{ number(row.quote?.nav, 4) }}</td>
                <td>{{ number(row.quote?.iopv, 4) }}</td>
                <td :class="tone(row.quote?.premium)">{{ percent(row.quote?.premium) }}</td>
                <td class="gap-cell">
                  <span v-if="lowestRow?.code === row.code" class="lowest-tag">最低</span>
                  <span v-else>{{ formatGapFromLowest(row.quote?.premium) }}</span>
                </td>
                <td>{{ number(row.quote?.turnover, 2) }}<small>万元</small></td>
                <td class="action-cell">
                  <button type="button" class="row-compare-btn" @click="openSpreadForRow(row.code)">走势</button>
                </td>
              </tr>
              <tr v-if="!filteredRows.length"><td colspan="9" class="empty">没有匹配的 ETF</td></tr>
            </tbody>
          </table>
        </div>
        <p class="footnote">高亮行表示当前参考持仓。只有当前参考持仓与最低溢价 ETF 的溢价率差超过 {{ rotation.threshold }} 个百分点时，系统才将参考持仓切换为最低溢价 ETF。开启页面提示后，可查看最近一次参考切换。</p>
        <p class="footnote">策略提出者提供的回测估算：通过纳指 ETF 溢价轮动，年化收益可能额外增加约 1～3 个百分点。本站尚未取得回测报告核验，回测区间、交易成本及执行假设待确认；该估算不代表实际或未来收益。</p>
      </div>

      <section v-else class="content-card quota-card" aria-label="场外 QDII 申购额度参考">
        <div class="card-header-row quota-header">
          <div class="quota-title-block">
            <h2>场外 QDII 申购额度参考</h2>
            <p class="quota-subtitle">数据源：{{ quotaSnapshot?.source || '同花顺金融数据' }} · 单位：{{ quotaSnapshot?.unit || '元' }} · 每日 15:30 自动同步</p>
          </div>
          <div class="table-meta quota-header-actions">
            <div class="xk-chips quota-chips" role="tablist" aria-label="QDII 指数分类">
              <button
                v-for="tab in quotaTabs"
                :key="tab.key"
                type="button"
                role="tab"
                :aria-selected="activeQuotaTab === tab.key"
                :class="['xk-chip', { 'is-active': activeQuotaTab === tab.key }]"
                @click="activeQuotaTab = tab.key"
              >
                {{ tab.label }}
              </button>
            </div>
            <span v-if="quotaUpdatedAtText">同步 {{ quotaUpdatedAtText }}</span>
            <button
              v-if="canForceRefresh"
              type="button"
              class="refresh-button"
              :disabled="quotaLoading"
              @click="loadQdiiQuota(true)"
            >
              {{ quotaLoading ? '同步中' : '同步额度' }}
            </button>
          </div>
        </div>

        <p v-if="quotaError" class="notice-text">{{ quotaError }}</p>
        <p v-else-if="quotaLoading && !quotaSnapshot" class="loading-banner" role="status">
          <span class="loading-dot" aria-hidden="true"></span>正在读取场外 QDII 申购额度…
        </p>
        <p v-else-if="quotaConfigured === false && !activeQuotaCategory" class="quota-empty-tip">
          <template v-if="canForceRefresh">
            尚未配置同花顺金融数据 API Key，可前往
            <router-link to="/admin?tab=data-source" class="quota-admin-link">管理中心 → 数据源配置</router-link>
            完成配置后启用。
          </template>
          <template v-else>场外 QDII 额度参考暂未启用。</template>
        </p>

        <template v-else-if="activeQuotaCategory">
          <div class="decision-strip quota-summary-strip">
            <article class="decision-card">
              <span class="decision-label">可申购基金</span>
              <div class="decision-main">
                <strong>{{ activeQuotaCategory.summary.buy }} / {{ activeQuotaCategory.summary.total }} 只</strong>
                <small>暂停 {{ activeQuotaCategory.summary.paused }} 只</small>
              </div>
            </article>
            <article class="decision-card">
              <span class="decision-label">单日限额合计</span>
              <div class="decision-main">
                <strong>{{ formatQuotaAmount(activeQuotaCategory.summary.totalLimit) }}</strong>
                <small>元</small>
              </div>
            </article>
            <article class="decision-card">
              <span class="decision-label">无限额基金</span>
              <div class="decision-main">
                <strong>{{ activeQuotaCategory.summary.unlimited }} 只</strong>
                <small>{{ activeQuotaCategory.summary.unlimited > 0 ? '存在不限额通道' : '当前均有限额或暂停' }}</small>
              </div>
            </article>
          </div>

          <div class="quota-toolbar">
            <label class="field-group quota-search">
              <span>筛选场外基金</span>
              <input v-model.trim="quotaQuery" type="search" placeholder="代码 / 基金名称" />
            </label>
            <div class="quota-toolbar-meta">
              <label class="quota-toggle">
                <input v-model="quotaPurchasableOnly" type="checkbox" />
                <span>仅看可申购</span>
              </label>
              <span class="quota-count">匹配 {{ filteredQuotaRows.length }} 只</span>
            </div>
          </div>

          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>代码 / 名称</th>
                  <th>单日限额</th>
                  <th>近1年收益</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in filteredQuotaRows" :key="item.thscode">
                  <td class="name-cell">
                    <div class="name-line">
                      <strong>{{ item.name }}</strong>
                      <span v-if="item.classify.length" class="row-badge quota-share">共享 {{ item.classify.join('/') }}</span>
                    </div>
                    <small>{{ item.code }}</small>
                  </td>
                  <td>
                    <span :class="['quota-pill', item.status]">{{ item.quotaText }}</span>
                  </td>
                  <td :class="tone(item.yearReturn)">{{ percent(item.yearReturn) }}</td>
                </tr>
                <tr v-if="!filteredQuotaRows.length">
                  <td colspan="3" class="empty">没有匹配的场外 QDII 基金</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="footnote">注：本页数据每日交易日盘后（15:30）同步一次，已合并同花顺与天天基金渠道的限购与申购状态（自动补全主流标普 500 与纳指 100 场外基金）。部分基金的 A/C 等份额共享同一单日申购限额（已在名称旁标注“共享”），具体限额及申购费率以基金公司及代销渠道最新公告为准。</p>
        </template>
      </section>

    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FeaturePageIcon from '@/components/FeaturePageIcon.vue'
import EtfPremiumSpread from '@/components/EtfPremiumSpread.vue'
import SegmentedTabs from '@/components/SegmentedTabs.vue'
import type { SegmentedTabItem } from '@/components/SegmentedTabs.vue'
import { useUserStore } from '@/store/user'
import { beijingSession, fetchEtfQuote, isEtfTradingDay, nasdaqEtfs } from '@/services/etfPremium'
import type { EtfPremiumQuote } from '@/services/etfPremium'
import { fetchQdiiQuota } from '@/services/qdiiQuota'
import type { QdiiQuotaCategoryKey, QdiiQuotaSnapshot } from '@/services/qdiiQuota'
import { useEtfRotation } from '@/composables/useEtfRotation'

type SortKey = 'premium' | 'changePercent' | 'turnover'
type ViewTab = 'etf' | 'qdii'

const route = useRoute()
const router = useRouter()

function parseViewTab(raw: unknown): ViewTab {
    const candidate = Array.isArray(raw) ? raw[0] : raw
    return candidate === 'qdii' ? 'qdii' : 'etf'
}

const activeView = ref<ViewTab>(parseViewTab(route.query.tab))

function selectView(rawView: string) {
    const view = parseViewTab(rawView)
    activeView.value = view
    const nextQuery: Record<string, any> = { ...route.query }
    if (view === 'etf') {
        delete nextQuery.tab
    } else {
        nextQuery.tab = 'qdii'
    }
    if (route.query.tab !== nextQuery.tab) {
        void router.replace({ query: nextQuery })
    }
    if (view === 'etf') {
        void loadData(true)
    }
}

watch(
    () => route.query.tab,
    nextTab => {
        const parsed = parseViewTab(nextTab)
        if (activeView.value !== parsed) {
            activeView.value = parsed
        }
    }
)

const query = ref('')
const spreadVisible = ref(false)
const spreadPair = ref({ first: '', second: '' })
const sortKey = ref<SortKey>('premium')
const sortDir = ref<'asc' | 'desc'>('asc')
const loading = ref(false)
const error = ref('')
const lastLoadInSession = ref(beijingSession().inSession)
const refreshStatus = ref(lastLoadInSession.value ? '交易时段每分钟更新 · 北京时间' : '非交易时段，自动更新暂停')
const updatedAt = ref('')
const userStore = useUserStore()
const canForceRefresh = computed(() => userStore.userInfo?.admin === true)
const rows = ref(nasdaqEtfs.map(item => ({ ...item, quote: null as EtfPremiumQuote | null, failed: false })))
const { settings: rotation, storageError: rotationError, reload: reloadRotation } = useEtfRotation()

const quotaTabs: Array<{ key: QdiiQuotaCategoryKey; label: string }> = [
    { key: 'nazhi100', label: '纳指100' },
    { key: 'biaopu', label: '标普500' },
    { key: 'meigukeji', label: '美股科技' }
]
const activeQuotaTab = ref<QdiiQuotaCategoryKey>('nazhi100')
const quotaQuery = ref('')
const quotaPurchasableOnly = ref(false)
const quotaLoading = ref(false)
const quotaError = ref('')
const quotaConfigured = ref<boolean | null>(null)
const quotaSnapshot = ref<QdiiQuotaSnapshot | null>(null)

const activeQuotaCategory = computed(() => quotaSnapshot.value?.categories?.[activeQuotaTab.value] || null)

const qdiiTabBadge = computed(() => {
    const nazhi = quotaSnapshot.value?.categories?.nazhi100
    if (nazhi) return `可购 ${nazhi.summary.buy}/${nazhi.summary.total}`
    if (quotaLoading.value) return '读取中'
    return '盘后同步'
})

const viewTabItems = computed<SegmentedTabItem[]>(() => [
    { key: 'etf', label: '场内纳指 ETF 溢价', badge: `${rows.value.length} 只` },
    { key: 'qdii', label: '场外 QDII 申购额度', badge: qdiiTabBadge.value }
])

const filteredQuotaRows = computed(() => {
    const items = activeQuotaCategory.value?.items || []
    const keyword = quotaQuery.value.toLowerCase()
    return items.filter(item => {
        if (quotaPurchasableOnly.value && !item.purchasable) return false
        if (!keyword) return true
        return item.code.toLowerCase().includes(keyword) || item.name.toLowerCase().includes(keyword)
    })
})

const quotaUpdatedAtText = computed(() => {
    const raw = quotaSnapshot.value?.updatedAt
    if (!raw) return ''
    const ms = Date.parse(raw)
    if (!Number.isFinite(ms)) return ''
    return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).format(new Date(ms))
})

function formatQuotaAmount(value: number | null | undefined) {
    if (value == null || !Number.isFinite(value)) return '—'
    return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

async function loadQdiiQuota(forceRefresh = false) {
    if (quotaLoading.value) return
    quotaLoading.value = true
    quotaError.value = ''
    try {
        const res = await fetchQdiiQuota(forceRefresh)
        if (disposed) return
        quotaConfigured.value = res.configured
        quotaSnapshot.value = res.data
    } catch (err: any) {
        if (!disposed) {
            quotaError.value = err?.message || '场外 QDII 额度暂时无法加载'
        }
    } finally {
        if (!disposed) quotaLoading.value = false
    }
}
let timer: ReturnType<typeof setInterval> | undefined
let controller: AbortController | undefined
let disposed = false
let lastRequestAt = 0

const lowestRow = computed(() => {
    let best: (typeof rows.value)[number] | null = null
    for (const row of rows.value) {
        const premium = row.quote?.premium
        if (typeof premium !== 'number' || !Number.isFinite(premium)) continue
        if (!best || premium < (best.quote?.premium ?? Infinity)) {
            best = row
        }
    }
    return best
})

const holdingRow = computed(() => rows.value.find(row => row.code === rotation.value.holding) || null)

const holdingSpread = computed(() => {
    const heldPremium = holdingRow.value?.quote?.premium
    const lowPremium = lowestRow.value?.quote?.premium
    if (typeof heldPremium !== 'number' || typeof lowPremium !== 'number') return null
    return heldPremium - lowPremium
})

const isSpreadTriggered = computed(() =>
    holdingSpread.value !== null && holdingSpread.value > rotation.value.threshold + 1e-10
)

const filteredRows = computed(() => rows.value
    .filter(row => `${row.code}${row.name}`.includes(query.value))
    .slice()
    .sort((a, b) => {
        const left = a.quote?.[sortKey.value] ?? null
        const right = b.quote?.[sortKey.value] ?? null
        if (left === null) return right === null ? 0 : 1
        if (right === null) return -1
        return (sortDir.value === 'desc' ? -1 : 1) * (left - right)
    }))

function toggleSort(key: SortKey) {
    if (sortKey.value === key) {
        sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
        return
    }
    sortKey.value = key
    sortDir.value = key === 'premium' ? 'asc' : 'desc'
}

function sortIndicator(key: SortKey) {
    if (sortKey.value !== key) return ''
    return sortDir.value === 'desc' ? ' ↓' : ' ↑'
}

function formatGapFromLowest(premium: number | null | undefined) {
    const low = lowestRow.value?.quote?.premium
    if (typeof premium !== 'number' || typeof low !== 'number') return '—'
    return `+${Math.max(0, premium - low).toFixed(2)}%`
}

function openSpread(first = '', second = '') {
    spreadPair.value = { first, second }
    spreadVisible.value = true
}

function openSpreadForRow(code: string) {
    const holding = rotation.value.holding
    if (holding && holding !== code) {
        openSpread(holding, code)
        return
    }
    const target = lowestRow.value?.code && lowestRow.value.code !== code
        ? lowestRow.value.code
        : nasdaqEtfs.find(item => item.code !== code)?.code || ''
    openSpread(code, target)
}

function latestQuoteTime() {
    let latest = ''
    for (const row of rows.value) {
        const quoteTime = row.quote?.quoteTime
        if (quoteTime && quoteTime > latest) latest = quoteTime
    }
    return latest
}

async function loadData(automatic = false) {
    if (loading.value || disposed) return
    if (automatic && activeView.value !== 'etf') return
    const session = beijingSession()
    if (automatic && (!session.inSession || document.hidden || Date.now() - lastRequestAt < 60000)) {
        refreshStatus.value = document.hidden ? '页面隐藏，自动更新暂停' : session.inSession ? '交易时段每分钟更新 · 北京时间' : '非交易时段，自动更新暂停'
        return
    }
    loading.value = true
    controller = new AbortController()
    const signal = controller.signal
    const timeout = setTimeout(() => controller?.abort(), 12000)
    try {
        if (automatic && !await isEtfTradingDay(session.day, signal)) {
            refreshStatus.value = '非交易日，自动更新暂停'
            return
        }
        lastRequestAt = Date.now()
        if (automatic) void reloadRotation()
        const results = await Promise.allSettled(nasdaqEtfs.map(item => fetchEtfQuote(item.symbol, signal)))
        if (disposed) return
        rows.value = rows.value.map((row, index) => {
            const result = results[index]
            return result.status === 'fulfilled' ? { ...row, quote: result.value, failed: false } : { ...row, failed: true }
        })
        const failed = rows.value.filter(row => row.failed)
        error.value = failed.length ? `${failed.map(row => row.code).join('、')} 行情更新失败，保留已有数据；暂无数据的字段显示 —。` : ''
        lastLoadInSession.value = session.inSession
        if (failed.length < rows.value.length) {
            const nowBeijing = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
            updatedAt.value = session.inSession ? nowBeijing : (latestQuoteTime() || nowBeijing)
        }
        refreshStatus.value = session.inSession ? '交易时段每分钟更新 · 北京时间' : '非交易时段，自动更新暂停'
    } catch {
        if (!disposed) error.value = automatic ? '交易日状态无法确认，暂停本次自动更新，稍后自动重试。' : '行情请求失败，请稍后重试。'
    } finally {
        clearTimeout(timeout)
        loading.value = false
    }
}

function handleVisibilityChange() {
    if (!document.hidden) {
        loadData(true)
    }
}

onMounted(() => {
    loadData()
    void loadQdiiQuota()
    document.addEventListener('visibilitychange', handleVisibilityChange)
    timer = setInterval(() => {
        loadData(true)
    }, 60000)
})
onUnmounted(() => {
    disposed = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    controller?.abort()
})

const number = (value: number | null | undefined, digits: number) => value == null ? '—' : value.toFixed(digits)
const signed = (value: number | null | undefined, digits: number) => value == null ? '—' : `${value > 0 ? '+' : ''}${value.toFixed(digits)}`
const percent = (value: number | null | undefined) => value == null ? '—' : `${signed(value, 2)}%`
const tone = (value: number | null | undefined) => value == null || value === 0 ? '' : value > 0 ? 'positive' : 'negative'
</script>

<style>
.etf-spread-dialog { --el-dialog-bg-color: #1b2233; --el-text-color-primary: #eef2f8; --el-text-color-regular: #b0c4de; --el-border-color: rgb(255 255 255 / 10%); --el-fill-color-blank: #1b2233; --el-mask-color: rgb(27 34 51 / 85%); max-height: calc(100dvh - 32px); overflow-y: auto; padding: 0; background: linear-gradient(125deg, #20252c, #20233c); border: 1px solid rgb(176 196 222 / 30%); border-radius: 12px; box-shadow: 0 24px 64px rgb(0 0 0 / 45%); }
.etf-spread-dialog .el-dialog__header { padding: 1.5rem 2rem 0; }
.etf-spread-dialog .el-dialog__title { display: block; padding-left: 1rem; border-left: 4px solid #60a5fa; font-size: 1.2rem; font-weight: 700; }
.etf-spread-dialog .el-dialog__body { padding: 1.5rem 2rem; color: #d6e0ef; }
@media (max-width: 640px) { .etf-spread-dialog .el-dialog__header { padding: 1.25rem 1rem 0; } .etf-spread-dialog .el-dialog__body { padding: 1.25rem 1rem; } }
</style>

<style scoped>
.holding-row { background: rgb(96 165 250 / 12%); }
.page-wrapper { padding: var(--xk-page-pad-top) var(--xk-page-pad-x) var(--xk-page-pad-bottom); min-height: 100vh; font-family: 'Noto Sans SC', sans-serif; color: #fff; background: radial-gradient(circle at 15% 20%, rgb(96 165 250 / 12%), transparent 32%), radial-gradient(circle at 82% 18%, rgb(96 165 250 / 10%), transparent 30%), #121212; box-sizing: border-box; }
.main-container { margin: 0 auto; width: 100%; max-width: var(--xk-page-max-width, 1200px); box-sizing: border-box; }
.page-header { margin-bottom: 1.75rem; text-align: center; }
.view-tabs-bar { margin-bottom: 1.25rem; }
.back-button { display: inline-block; margin-bottom: 1rem; font-size: .9rem; text-decoration: none; color: #b0c4de; }
.back-button:hover { color: #60a5fa; }
.main-title { display: flex; justify-content: center; align-items: center; margin-bottom: .5rem; font-size: 2.5rem; font-weight: 700; gap: 1rem; }
.subtitle { color: #8392a5; line-height: 1.6; }
.content-card { padding: 1.25rem; background: rgb(255 255 255 / 5%); border: 1px solid rgb(255 255 255 / 10%); border-radius: 12px; backdrop-filter: blur(10px); }
.toolbar, .card-header-row, .table-meta { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.toolbar { margin-bottom: 1.25rem; flex-wrap: wrap; }
.field-group { display: flex; flex-direction: column; gap: .45rem; font-size: .85rem; color: #b0c4de; }
input { padding: .72rem .85rem; color: #fff; background: rgb(0 0 0 / 28%); border: 1px solid rgb(255 255 255 / 12%); border-radius: 6px; font: inherit; }
.table-meta { font-size: .85rem; color: #8392a5; flex-wrap: wrap; }
.refresh-button { padding: .38rem .65rem; color: #60a5fa; background: rgb(96 165 250 / 8%); border: 1px solid rgb(96 165 250 / 45%); border-radius: 6px; cursor: pointer; }
.refresh-button:disabled { cursor: wait; opacity: .55; }
.decision-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .85rem; margin-bottom: 1.25rem; }
.decision-card { display: flex; flex-direction: column; gap: .4rem; padding: .9rem 1rem; background: rgb(0 0 0 / 24%); border: 1px solid rgb(255 255 255 / 8%); border-radius: 10px; min-width: 0; }
.decision-card.decision-spread.is-triggered { border-color: rgb(248 113 113 / 45%); background: rgb(248 113 113 / 8%); }
.decision-spread-top { display: flex; align-items: center; justify-content: space-between; gap: .75rem; height: 100%; }
.decision-label { font-size: .76rem; color: #8fa3bb; }
.decision-main { display: flex; align-items: baseline; gap: .45rem; flex-wrap: wrap; }
.decision-main strong { font-size: 1.05rem; color: #f1f5f9; font-variant-numeric: tabular-nums; }
.decision-main small { display: inline; margin: 0; font-size: .78rem; color: #8fa3bb; }
.decision-sub { display: flex; align-items: baseline; gap: .45rem; font-size: .8rem; color: #94a3b8; }
.decision-sub strong { font-size: .95rem; font-variant-numeric: tabular-nums; }
.decision-hint { font-size: .75rem; color: #8fa3bb; }
.trigger-pill { display: inline-block; margin-top: .15rem; padding: .14rem .45rem; border-radius: 999px; font-size: .72rem; font-weight: 600; color: #fecaca; background: rgb(248 113 113 / 18%); border: 1px solid rgb(248 113 113 / 36%); }
.compare-quick-btn { flex-shrink: 0; padding: .42rem .72rem; font: inherit; font-size: .78rem; color: #93c5fd; background: rgb(96 165 250 / 12%); border: 1px solid rgb(96 165 250 / 38%); border-radius: 7px; cursor: pointer; white-space: nowrap; transition: background .2s ease, border-color .2s ease; }
.compare-quick-btn:hover { background: rgb(96 165 250 / 22%); border-color: #60a5fa; }
.card-header-row { margin-bottom: 1rem; }
h2 { margin: 0; font-size: 1.2rem; }
.table-container { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; white-space: nowrap; font-variant-numeric: tabular-nums; font-size: .85rem; }
th, td { padding: .95rem .65rem; text-align: right; border-bottom: 1px solid rgb(255 255 255 / 8%); }
th { font-size: .78rem; color: #b0c4de; background: rgb(96 165 250 / 6%); border-bottom-color: rgb(96 165 250 / 22%); }
th:first-child, .name-cell { text-align: left; }
.name-line { display: flex; align-items: center; gap: .4rem; flex-wrap: wrap; }
.row-badge { padding: .1rem .4rem; border-radius: 4px; font-size: .68rem; font-weight: 600; line-height: 1.3; }
.row-badge.holding { color: #bfdbfe; background: rgb(96 165 250 / 20%); border: 1px solid rgb(96 165 250 / 40%); }
.row-badge.lowest { color: #a7f3d0; background: rgb(52 211 153 / 16%); border: 1px solid rgb(52 211 153 / 35%); }
.row-badge.illiquid { color: #cbd5e1; background: rgb(148 163 184 / 14%); border: 1px solid rgb(148 163 184 / 25%); }
.gap-cell { color: #94a3b8; }
.lowest-tag { color: #4ade80; font-size: .78rem; font-weight: 600; }
.action-cell { text-align: right; }
.row-compare-btn { padding: .24rem .55rem; font: inherit; font-size: .75rem; color: #93c5fd; background: rgb(96 165 250 / 10%); border: 1px solid rgb(96 165 250 / 32%); border-radius: 5px; cursor: pointer; }
.row-compare-btn:hover { background: rgb(96 165 250 / 22%); border-color: #60a5fa; }
.sort-button { padding: 0; font: inherit; color: inherit; background: transparent; border: 0; cursor: pointer; }
small { display: block; margin-top: .35rem; font-size: .72rem; color: #8392a5; }
.positive { color: #f87171; }
.negative { color: #4ade80; }
.notice-text { color: #ffb74d; font-size: .85rem; line-height: 1.6; }
.loading-banner { display: inline-flex; align-items: center; gap: .5rem; margin: 0 0 .9rem; padding: .5rem .8rem; font-size: .84rem; color: #cbd5e1; background: rgb(96 165 250 / 10%); border: 1px solid rgb(96 165 250 / 28%); border-radius: 8px; }
.loading-dot { width: 10px; height: 10px; border: 2px solid rgb(96 165 250 / 32%); border-top-color: #60a5fa; border-radius: 50%; animation: etf-spin .8s linear infinite; }
@keyframes etf-spin { to { transform: rotate(360deg); } }
.footnote { margin: 1rem 0 0; color: #8392a5; font-size: .8rem; line-height: 1.7; }
.empty { padding: 3rem; text-align: center; color: #8392a5; }
.quota-card { margin-top: 0; }
.quota-header { align-items: center; flex-wrap: nowrap; gap: 1rem; }
.quota-title-block { min-width: 0; flex: 1 1 260px; }
.quota-header-actions { flex-shrink: 0; margin-left: auto; justify-content: flex-end; gap: .75rem; }
.quota-subtitle { margin: .35rem 0 0; font-size: .8rem; color: #8392a5; }
.quota-chips { --xk-chip-accent: #60a5fa; }
.quota-summary-strip { margin-bottom: 1rem; }
.quota-toolbar { display: flex; align-items: flex-end; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
.quota-search { min-width: 220px; flex: 1 1 220px; max-width: 320px; }
.quota-toolbar-meta { display: inline-flex; align-items: center; gap: 1rem; min-height: 44px; flex-wrap: wrap; }
.quota-toggle { display: inline-flex; align-items: center; gap: .45rem; padding: 0; font-size: .85rem; line-height: 1.4; color: #cbd5e1; cursor: pointer; }
.quota-toggle input { width: auto; padding: 0; margin: 0; }
.quota-count { font-size: .85rem; line-height: 1.4; color: #8392a5; }
.quota-pill { display: inline-block; padding: .16rem .55rem; border-radius: 999px; font-size: .76rem; font-weight: 600; }
.quota-pill.unlimited { color: #a7f3d0; background: rgb(52 211 153 / 16%); border: 1px solid rgb(52 211 153 / 36%); }
.quota-pill.limited { color: #bfdbfe; background: rgb(96 165 250 / 16%); border: 1px solid rgb(96 165 250 / 36%); }
.quota-pill.paused { color: #cbd5e1; background: rgb(148 163 184 / 14%); border: 1px solid rgb(148 163 184 / 26%); }
.row-badge.quota-share { color: #fcd34d; background: rgb(251 191 36 / 14%); border: 1px solid rgb(251 191 36 / 32%); }
.quota-empty-tip { margin: 0; font-size: .85rem; color: #94a3b8; line-height: 1.6; }
.quota-admin-link { color: #60a5fa; text-decoration: underline; }
button:focus-visible, input:focus-visible { outline: 2px solid #60a5fa; outline-offset: 3px; }
@media (max-width: 900px) { .quota-header { flex-wrap: wrap; align-items: flex-start; } .quota-header-actions { width: 100%; margin-left: 0; justify-content: space-between; } }
@media (max-width: 820px) { .decision-strip { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .main-title { font-size: 1.65rem; gap: .5rem; } .main-title :deep(.feature-page-icon) { --feature-page-icon-size: 36px !important; } .content-card { padding: 1rem .75rem; } .toolbar, .card-header-row { align-items: flex-start; flex-direction: column; } .field-group, .quota-search { width: 100%; max-width: none; } .quota-toolbar-meta { width: 100%; justify-content: space-between; min-height: auto; } }
</style>

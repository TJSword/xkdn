<template>
  <section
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
          <span class="card-title">微盘股策略</span>
          <span class="card-description">每个交易日 7:00 获取上一个实际交易日的全部果仁筛选结果，并按总市值升序展示。</span>
        </span>
      </button>
      <button
        class="button-secondary"
        type="button"
        :disabled="isLoadingGuorenCandidates || isRefreshingGuorenCandidates"
        @click="refreshGuorenCandidates"
      >
        {{ isRefreshingGuorenCandidates ? '更新中...' : '更新微盘股信号' }}
      </button>
    </div>

    <div v-show="isCandidateDrawerOpen" id="guoren-candidate-drawer" class="data-drawer-body">
      <StrategyLoading
        v-if="isLoadingGuorenCandidates"
        mode="inline"
        title="正在加载微盘股策略信号"
        description="同步上一交易日全部候选数据"
        monogram="DATA"
      />
      <template v-else-if="guorenCandidates">
        <div class="drawer-meta-bar">
          <p class="form-help collected-data-time">
            显示 {{ filteredCandidates.length }} / {{ guorenCandidates.data.length }} 条 · 数据日期：{{ guorenCandidates.tradeDate || '--' }} · 更新时间：{{ formatAdminDateTime(guorenCandidates.updatedAt) }}
          </p>
          <div class="drawer-toolbar">
            <input
              v-model="candidatesQuery"
              type="text"
              class="search-input drawer-search-input"
              placeholder="按代码、名称或行业筛选..."
              aria-label="筛选微盘股策略信号"
            />
            <button
              v-if="hasCandidatesFilter"
              class="button-secondary"
              type="button"
              @click="resetCandidatesView"
            >
              重置筛选
            </button>
            <button
              class="button-secondary"
              type="button"
              :disabled="!filteredCandidates.length"
              @click="copyTopCodes(filteredCandidates, '微盘股策略')"
            >
              复制前10代码
            </button>
            <button
              class="button-secondary"
              type="button"
              :disabled="!filteredCandidates.length"
              @click="exportCandidatesCsv"
            >
              导出 CSV
            </button>
          </div>
        </div>

        <div class="table-wrapper candidate-table-wrapper">
          <table class="portfolio-table collected-data-table candidate-data-table">
            <thead>
              <tr>
                <th class="sortable-header" @click="toggleCandidatesSort('rank')">
                  排名 <span>{{ sortIndicator(candidatesSortKey, candidatesSortOrder, 'rank') }}</span>
                </th>
                <th>股票名称</th>
                <th>股票代码</th>
                <th class="industry-cell">行业</th>
                <th class="sortable-header" @click="toggleCandidatesSort('closePrice')">
                  收盘价 <span>{{ sortIndicator(candidatesSortKey, candidatesSortOrder, 'closePrice') }}</span>
                </th>
                <th class="sortable-header" @click="toggleCandidatesSort('volume')">
                  当日成交量（万） <span>{{ sortIndicator(candidatesSortKey, candidatesSortOrder, 'volume') }}</span>
                </th>
                <th class="sortable-header" @click="toggleCandidatesSort('turnover20')">
                  20日换手率 <span>{{ sortIndicator(candidatesSortKey, candidatesSortOrder, 'turnover20') }}</span>
                </th>
                <th class="sortable-header" @click="toggleCandidatesSort('marketCap')">
                  总市值（亿元） <span>{{ sortIndicator(candidatesSortKey, candidatesSortOrder, 'marketCap') }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!filteredCandidates.length">
                <td colspan="8" class="no-data">没有匹配筛选条件的股票</td>
              </tr>
              <tr v-for="row in filteredCandidates" :key="`${row.stockCode}-${row.rank}`">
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
      <div v-else class="no-data">暂无微盘股策略候选数据</div>
    </div>
  </section>

  <section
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
          <span class="card-title">微盘IQR策略</span>
          <span class="card-description">每个交易日 8:00 获取上一个实际交易日的果仁筛选结果，仅保留总市值升序前100名。</span>
        </span>
      </button>
      <button
        class="button-secondary"
        type="button"
        :disabled="isLoadingCollectedData || isRefreshingGuorenMicrocap"
        @click="refreshGuorenMicrocap"
      >
        {{ isRefreshingGuorenMicrocap ? '更新中...' : '更新微盘IQR信号' }}
      </button>
    </div>

    <div v-show="isSignalDrawerOpen" id="guoren-signal-drawer" class="data-drawer-body">
      <StrategyLoading
        v-if="isLoadingCollectedData"
        mode="inline"
        title="正在加载微盘IQR策略信号"
        description="读取微盘IQR策略筛选结果"
        monogram="SIG"
      />
      <template v-else-if="collectedData">
        <div class="drawer-meta-bar">
          <p class="form-help collected-data-time">
            显示 {{ filteredIqrRows.length }} / {{ collectedData.data.length }} 条 · 数据日期：{{ collectedData.tradeDate || '--' }} · 更新时间：{{ formatAdminDateTime(collectedData.updatedAt) }}
          </p>
          <div class="drawer-toolbar">
            <input
              v-model="iqrQuery"
              type="text"
              class="search-input drawer-search-input"
              placeholder="按代码、名称或行业筛选..."
              aria-label="筛选微盘IQR策略信号"
            />
            <button
              v-if="hasIqrFilter"
              class="button-secondary"
              type="button"
              @click="resetIqrView"
            >
              重置筛选
            </button>
            <button
              class="button-secondary"
              type="button"
              :disabled="!filteredIqrRows.length"
              @click="copyTopCodes(filteredIqrRows, '微盘IQR策略')"
            >
              复制前10代码
            </button>
            <button
              class="button-secondary"
              type="button"
              :disabled="!filteredIqrRows.length"
              @click="exportIqrCsv"
            >
              导出 CSV
            </button>
          </div>
        </div>

        <div class="table-wrapper candidate-table-wrapper">
          <table class="portfolio-table collected-data-table candidate-data-table">
            <thead>
              <tr>
                <th class="sortable-header" @click="toggleIqrSort('rank')">
                  排名 <span>{{ sortIndicator(iqrSortKey, iqrSortOrder, 'rank') }}</span>
                </th>
                <th>股票名称</th>
                <th>股票代码</th>
                <th class="industry-cell">行业</th>
                <th class="sortable-header" @click="toggleIqrSort('closePrice')">
                  收盘价 <span>{{ sortIndicator(iqrSortKey, iqrSortOrder, 'closePrice') }}</span>
                </th>
                <th class="sortable-header" @click="toggleIqrSort('volume')">
                  当日成交量（万） <span>{{ sortIndicator(iqrSortKey, iqrSortOrder, 'volume') }}</span>
                </th>
                <th class="sortable-header" @click="toggleIqrSort('iqr')">
                  IQR <span>{{ sortIndicator(iqrSortKey, iqrSortOrder, 'iqr') }}</span>
                </th>
                <th class="sortable-header" @click="toggleIqrSort('marketCap')">
                  总市值（亿元） <span>{{ sortIndicator(iqrSortKey, iqrSortOrder, 'marketCap') }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!filteredIqrRows.length">
                <td colspan="8" class="no-data">没有匹配筛选条件的股票</td>
              </tr>
              <tr v-for="row in filteredIqrRows" :key="`${row.stockCode}-${row.rank}`">
                <td>{{ row.rank }}</td>
                <td>{{ row.stockName }}</td>
                <td>{{ row.stockCode }}</td>
                <td class="industry-cell">{{ row.industry || '--' }}</td>
                <td>{{ formatCandidateClosePrice(row.closePrice) }}</td>
                <td>{{ row.volume == null ? '--' : formatCandidateVolume(row.volume) }}</td>
                <td>{{ formatCandidateIqr(row.iqr) }}</td>
                <td>{{ formatCandidateMarketCap(row.marketCap) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <div v-else class="no-data">暂无微盘IQR策略数据</div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref } from 'vue'
import { callCloudFunction } from '@/services/cloudFunction'
import {
  buildCsvContent,
  formatAdminDateTime,
  formatCandidateClosePrice,
  formatCandidateIqr,
  formatCandidateMarketCap,
  formatCandidateTurnover,
  formatCandidateVolume
} from '@/utils/adminFormatters'

interface GuorenCandidateRow {
  rank: number
  stockName: string
  stockCode: string
  industry: string
  closePrice: number
  volume: number
  turnover20: number
  marketCap: number
  iqr?: number | null
}

interface GuorenCandidateData {
  data: GuorenCandidateRow[]
  tradeDate: string
  updatedAt: string
}

type SortKey = 'rank' | 'closePrice' | 'volume' | 'turnover20' | 'iqr' | 'marketCap'
type SortOrder = 'asc' | 'desc'

const showMessage: any = inject('showMessage')

const guorenCandidates = ref<GuorenCandidateData | null>(null)
const isLoadingGuorenCandidates = ref(false)
const isRefreshingGuorenCandidates = ref(false)
const isCandidateDrawerOpen = ref(false)
const candidatesQuery = ref('')
const candidatesSortKey = ref<SortKey>('rank')
const candidatesSortOrder = ref<SortOrder>('asc')

const collectedData = ref<GuorenCandidateData | null>(null)
const isLoadingCollectedData = ref(false)
const isRefreshingGuorenMicrocap = ref(false)
const isSignalDrawerOpen = ref(false)
const iqrQuery = ref('')
const iqrSortKey = ref<SortKey>('rank')
const iqrSortOrder = ref<SortOrder>('asc')

const hasCandidatesFilter = computed(
  () =>
    Boolean(candidatesQuery.value.trim()) ||
    candidatesSortKey.value !== 'rank' ||
    candidatesSortOrder.value !== 'asc'
)

const hasIqrFilter = computed(
  () =>
    Boolean(iqrQuery.value.trim()) || iqrSortKey.value !== 'rank' || iqrSortOrder.value !== 'asc'
)

function filterAndSortRows(
  rows: GuorenCandidateRow[] | undefined,
  query: string,
  sortKey: SortKey,
  sortOrder: SortOrder
): GuorenCandidateRow[] {
  if (!Array.isArray(rows)) return []
  const keyword = query.trim().toLowerCase()
  const filtered = keyword
    ? rows.filter(
        row =>
          String(row.stockCode || '')
            .toLowerCase()
            .includes(keyword) ||
          String(row.stockName || '')
            .toLowerCase()
            .includes(keyword) ||
          String(row.industry || '')
            .toLowerCase()
            .includes(keyword)
      )
    : [...rows]

  const factor = sortOrder === 'asc' ? 1 : -1
  filtered.sort((left, right) => {
    const leftVal = left[sortKey]
    const rightVal = right[sortKey]
    const leftValid = typeof leftVal === 'number' && Number.isFinite(leftVal)
    const rightValid = typeof rightVal === 'number' && Number.isFinite(rightVal)
    if (!leftValid && !rightValid) return left.rank - right.rank
    if (!leftValid) return 1
    if (!rightValid) return -1
    if (leftVal === rightVal) return left.rank - right.rank
    return (leftVal - rightVal) * factor
  })

  return filtered
}

const filteredCandidates = computed(() =>
  filterAndSortRows(
    guorenCandidates.value?.data,
    candidatesQuery.value,
    candidatesSortKey.value,
    candidatesSortOrder.value
  )
)

const filteredIqrRows = computed(() =>
  filterAndSortRows(
    collectedData.value?.data,
    iqrQuery.value,
    iqrSortKey.value,
    iqrSortOrder.value
  )
)

function sortIndicator(activeKey: SortKey, order: SortOrder, columnKey: SortKey): string {
  if (activeKey !== columnKey) return '↕'
  return order === 'asc' ? '↑' : '↓'
}

function toggleCandidatesSort(key: SortKey) {
  if (candidatesSortKey.value === key) {
    candidatesSortOrder.value = candidatesSortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    candidatesSortKey.value = key
    candidatesSortOrder.value = key === 'rank' ? 'asc' : 'desc'
  }
}

function toggleIqrSort(key: SortKey) {
  if (iqrSortKey.value === key) {
    iqrSortOrder.value = iqrSortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    iqrSortKey.value = key
    iqrSortOrder.value = key === 'rank' ? 'asc' : 'desc'
  }
}

function resetCandidatesView() {
  candidatesQuery.value = ''
  candidatesSortKey.value = 'rank'
  candidatesSortOrder.value = 'asc'
}

function resetIqrView() {
  iqrQuery.value = ''
  iqrSortKey.value = 'rank'
  iqrSortOrder.value = 'asc'
}

async function copyTopCodes(rows: GuorenCandidateRow[], label: string) {
  const codes = rows.slice(0, 10).map(item => item.stockCode)
  if (!codes.length) return
  try {
    await navigator.clipboard.writeText(codes.join('\n'))
    showMessage(`已复制${label}前 ${codes.length} 只股票代码`, 'success')
  } catch {
    showMessage('复制失败，请手动复制', 'error')
  }
}

function triggerCsvDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function exportCandidatesCsv() {
  const rows = filteredCandidates.value
  if (!rows.length) return
  const csv = buildCsvContent(
    ['排名', '股票名称', '股票代码', '行业', '收盘价', '当日成交量(万)', '20日换手率', '总市值(亿元)'],
    rows.map(row => [
      row.rank,
      row.stockName,
      row.stockCode,
      row.industry || '--',
      formatCandidateClosePrice(row.closePrice),
      formatCandidateVolume(row.volume),
      formatCandidateTurnover(row.turnover20),
      formatCandidateMarketCap(row.marketCap)
    ])
  )
  const tradeDate = guorenCandidates.value?.tradeDate || 'latest'
  triggerCsvDownload(`微盘股策略_${tradeDate}.csv`, csv)
}

function exportIqrCsv() {
  const rows = filteredIqrRows.value
  if (!rows.length) return
  const csv = buildCsvContent(
    ['排名', '股票名称', '股票代码', '行业', '收盘价', '当日成交量(万)', 'IQR', '总市值(亿元)'],
    rows.map(row => [
      row.rank,
      row.stockName,
      row.stockCode,
      row.industry || '--',
      formatCandidateClosePrice(row.closePrice),
      row.volume == null ? '--' : formatCandidateVolume(row.volume),
      formatCandidateIqr(row.iqr),
      formatCandidateMarketCap(row.marketCap)
    ])
  )
  const tradeDate = collectedData.value?.tradeDate || 'latest'
  triggerCsvDownload(`微盘IQR策略_${tradeDate}.csv`, csv)
}

async function fetchGuorenCandidates() {
  if (isLoadingGuorenCandidates.value) return
  isLoadingGuorenCandidates.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'strategyTaskGateway',
      data: { action: 'readGuorenMicrocapCandidates' }
    })
    if (!response.result?.success) {
      throw new Error(response.result?.message || '读取微盘股策略信号失败')
    }
    guorenCandidates.value = response.result.data || null
  } catch (error: any) {
    showMessage(error.message || '读取微盘股策略信号失败', 'error')
  } finally {
    isLoadingGuorenCandidates.value = false
  }
}

async function refreshGuorenCandidates() {
  if (isRefreshingGuorenCandidates.value) return
  isRefreshingGuorenCandidates.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'strategyTaskGateway',
      data: { action: 'refreshGuorenMicrocapCandidates' }
    })
    const result = response.result || {}
    if (result.ok !== true) throw new Error(result.message || '更新微盘股策略信号失败')

    await fetchGuorenCandidates()
    showMessage(`已更新 ${result.tradeDate} 的微盘股策略信号，共 ${result.rowCount} 条`, 'success')
  } catch (error: any) {
    showMessage(error.message || '更新微盘股策略信号失败', 'error')
  } finally {
    isRefreshingGuorenCandidates.value = false
  }
}

async function fetchCollectedData() {
  if (isLoadingCollectedData.value) return
  isLoadingCollectedData.value = true
  try {
    const response: any = await callCloudFunction({ name: 'getGuorenMicrocapData' })
    if (!response.result?.success) throw new Error(response.result?.message || '读取微盘IQR策略失败')
    collectedData.value = response.result.data || null
  } catch (error: any) {
    showMessage(error.message || '读取微盘IQR策略失败', 'error')
  } finally {
    isLoadingCollectedData.value = false
  }
}

async function refreshGuorenMicrocap() {
  if (isRefreshingGuorenMicrocap.value) return
  isRefreshingGuorenMicrocap.value = true
  try {
    const response: any = await callCloudFunction({
      name: 'strategyTaskGateway',
      data: { action: 'refreshGuorenMicrocap' }
    })
    const result = response.result || {}
    if (result.ok !== true) throw new Error(result.message || '更新微盘IQR策略失败')

    await fetchCollectedData()
    showMessage(`已更新微盘IQR策略信号，共 ${result.rowCount} 条`, 'success')
  } catch (error: any) {
    showMessage(error.message || '更新微盘IQR策略失败', 'error')
  } finally {
    isRefreshingGuorenMicrocap.value = false
  }
}

onMounted(() => {
  void fetchGuorenCandidates()
  void fetchCollectedData()
})
</script>

<style scoped>
@import './admin-common.css';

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
  margin-left: 0.3rem;
  width: 8px;
  height: 8px;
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

.drawer-meta-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 1rem;
  margin-bottom: 0.85rem;
  gap: 0.75rem;
}

.collected-data-time {
  margin: 0;
}

.drawer-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.drawer-search-input {
  padding: 0.42rem 0.72rem;
  width: 210px;
  min-height: 34px;
}

.candidate-table-wrapper {
  overflow-x: auto;
}

.candidate-data-table {
  width: 100%;
  min-width: 720px;
  table-layout: fixed;
}

.candidate-data-table th,
.candidate-data-table td {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.candidate-data-table th:nth-child(1),
.candidate-data-table td:nth-child(1) {
  width: 7%;
}

.candidate-data-table th:nth-child(2),
.candidate-data-table td:nth-child(2) {
  width: 10%;
}

.candidate-data-table th:nth-child(3),
.candidate-data-table td:nth-child(3) {
  width: 11%;
}

.candidate-data-table th:nth-child(4),
.candidate-data-table td:nth-child(4) {
  width: 22%;
}

.candidate-data-table th:nth-child(5),
.candidate-data-table td:nth-child(5) {
  width: 10%;
}

.candidate-data-table th:nth-child(6),
.candidate-data-table td:nth-child(6) {
  width: 15%;
}

.candidate-data-table th:nth-child(7),
.candidate-data-table td:nth-child(7) {
  width: 12%;
}

.candidate-data-table th:nth-child(8),
.candidate-data-table td:nth-child(8) {
  width: 13%;
}

.industry-cell {
  white-space: nowrap;
}

@media (max-width: 640px) {
  .data-drawer-header {
    align-items: stretch;
  }

  .drawer-search-input {
    width: 100%;
  }

  .drawer-toolbar {
    width: 100%;
  }
}
</style>

<template>
  <section class="spread-card">
    <div class="spread-heading">
      <span class="status" role="status">{{ status }}</span>
    </div>
    <div class="spread-controls">
      <label>ETF A
        <select v-model="firstCode">
          <option v-for="item in nasdaqEtfs" :key="item.code" :value="item.code" :disabled="item.code === secondCode">{{ item.code }} · {{ item.name }}</option>
        </select>
      </label>
      <button type="button" class="swap-button" aria-label="互换 ETF A 与 ETF B" title="互换对比顺序" @click="swapCodes">⇄</button>
      <label>ETF B
        <select v-model="secondCode">
          <option v-for="item in nasdaqEtfs" :key="item.code" :value="item.code" :disabled="item.code === firstCode">{{ item.code }} · {{ item.name }}</option>
        </select>
      </label>
      <div class="spread-value">
        <small>最新分钟参考溢价差（A − B）</small>
        <strong>{{ latest != null ? `${latest > 0 ? '+' : ''}${latest.toFixed(3)}` : '—' }} <small>个百分点</small></strong>
        <div v-if="spreadStats" class="spread-stats">
          <span>高 {{ formatSigned(spreadStats.max) }}</span>
          <span>低 {{ formatSigned(spreadStats.min) }}</span>
          <span>均 {{ formatSigned(spreadStats.avg) }}</span>
        </div>
      </div>
    </div>
    <p v-if="error" class="spread-error" role="status">{{ error }}</p>
    <v-chart v-if="latest != null" class="spread-chart" :option="chartOption" autoresize />
    <StrategyLoading
      v-else-if="loading"
      class="spread-loading"
      mode="panel"
      icon-type="nasdaq-premium"
      title="正在获取今日分钟走势"
      description="同步纳指 ETF 盘中折溢价差数据"
    />
    <div v-else class="spread-empty">暂无今天的有效分钟行情</div>
    <p v-if="basis" class="spread-note">{{ basis }}</p>
    <p class="spread-note">参考溢价差 =（A 分钟价格 ÷ A 最新 IOPV − B 分钟价格 ÷ B 最新 IOPV）× 100，单位为百分点（虚线为 0 轴与 ±{{ threshold.toFixed(2) }} 轮动阈值）。历史部分使用本次查询的 IOPV 估算，并非历史真实溢价。打开即查询今天已有的 1 分钟走势，交易时段每 15 秒刷新；页面隐藏或弹窗关闭后停止刷新。首个有效数据之前按其数值绘制水平虚线，仅作补线；其他缺失和未到时段留空。</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, MarkLineComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { EVIL_CHART_BASE_OPTIONS } from '@/plugins/echarts/evilChartPreset'
import StrategyLoading from '@/components/StrategyLoading.vue'
import { beijingSession, isEtfTradingDay, nasdaqEtfs } from '@/services/etfPremium'
import { tradingMinutes } from '@/services/rightsIntraday'
import { callPublicOrAuthedFunction } from '@/services/publicMarketApi'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, MarkLineComponent])

const props = withDefaults(defineProps<{
    initialFirstCode?: string
    initialSecondCode?: string
    threshold?: number
}>(), {
    initialFirstCode: '',
    initialSecondCode: '',
    threshold: 1
})

const validCodes = new Set(nasdaqEtfs.map(item => item.code))
const initialFirst = validCodes.has(props.initialFirstCode) ? props.initialFirstCode : nasdaqEtfs[0].code
const initialSecond = validCodes.has(props.initialSecondCode) && props.initialSecondCode !== initialFirst
    ? props.initialSecondCode
    : nasdaqEtfs.find(item => item.code !== initialFirst)?.code || nasdaqEtfs[1].code

const firstCode = ref(initialFirst)
const secondCode = ref(initialSecond)
const points = ref<{ time: string; value: number | null }[]>([])
const latestPoint = computed(() => [...points.value].reverse().find(point => point.value !== null))
const latest = computed(() => latestPoint.value?.value)
const basis = ref('')
const tradeDate = ref('')
const status = ref('正在读取行情')
const error = ref('')
const loading = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
let calendarController: AbortController | undefined
let generation = 0
let disposed = false

const spreadStats = computed(() => {
    const valid = points.value.map(point => point.value).filter((v): v is number => v !== null && Number.isFinite(v))
    if (!valid.length) return null
    const max = Math.max(...valid)
    const min = Math.min(...valid)
    const avg = valid.reduce((sum, v) => sum + v, 0) / valid.length
    return { max, min, avg }
})

const leadingLine = computed(() => {
    const firstIndex = points.value.findIndex(point => point.value !== null)
    return tradingMinutes.map((_time, index) => firstIndex > 0 && index <= firstIndex ? points.value[firstIndex].value : null)
})

const formatSigned = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(3)}`

const chartOption = computed(() => {
    const markLines: Array<Record<string, any>> = [
        {
            yAxis: 0,
            lineStyle: { color: 'rgba(148, 163, 184, 0.45)', type: 'dashed', width: 1 },
            label: { show: true, formatter: '0', position: 'insideEndTop', color: '#94a3b8', fontSize: 10 }
        }
    ]
    if (props.threshold > 0) {
        markLines.push(
            {
                yAxis: props.threshold,
                lineStyle: { color: 'rgba(245, 158, 11, 0.6)', type: 'dashed', width: 1 },
                label: { show: true, formatter: `+${props.threshold.toFixed(2)}% 阈值`, position: 'insideEndTop', color: '#fbbf24', fontSize: 10 }
            },
            {
                yAxis: -props.threshold,
                lineStyle: { color: 'rgba(245, 158, 11, 0.4)', type: 'dashed', width: 1 },
                label: { show: true, formatter: `-${props.threshold.toFixed(2)}%`, position: 'insideEndBottom', color: '#f59e0b', fontSize: 10 }
            }
        )
    }

    return {
        animation: false,
        grid: { left: 70, right: 24, top: 35, bottom: 35 },
        tooltip: {
            trigger: 'axis',
            ...EVIL_CHART_BASE_OPTIONS.tooltipSurface,
            axisPointer: EVIL_CHART_BASE_OPTIONS.axisPointer,
            valueFormatter: (value: unknown) => typeof value === 'number' ? `${value.toFixed(3)} 个百分点` : '暂无数据'
        },
        xAxis: { type: 'category', boundaryGap: false, data: tradingMinutes, axisTick: { show: false }, axisLine: { lineStyle: { color: 'rgba(148, 180, 210, 0.16)' } }, axisLabel: { color: '#8fa3b8', fontSize: 11, interval: (_index: number, time: string) => ['09:30', '10:30', '11:30', '13:30', '14:30', '15:00'].includes(time), showMinLabel: true, showMaxLabel: true } },
        yAxis: { type: 'value', name: '百分点', scale: true, axisLine: { show: false }, axisTick: { show: false }, nameTextStyle: { color: '#8fa3b8', fontSize: 11 }, axisLabel: { color: '#8fa3b8', fontSize: 11 }, splitLine: EVIL_CHART_BASE_OPTIONS.splitLine },
        series: [
            {
                name: `${firstCode.value} − ${secondCode.value} 参考差`,
                type: 'line',
                showSymbol: points.value.filter(point => point.value !== null).length === 1,
                symbolSize: 7,
                connectNulls: false,
                lineStyle: { width: 2.2, color: '#60a5fa', shadowColor: 'rgba(96, 165, 250, 0.36)', shadowBlur: 10, cap: 'round' },
                itemStyle: { color: '#60a5fa' },
                data: points.value.map(point => point.value),
                markLine: {
                    silent: true,
                    symbol: ['none', 'none'],
                    data: markLines
                }
            },
            {
                name: '前段补线（非真实数据）',
                type: 'line',
                showSymbol: false,
                connectNulls: false,
                lineStyle: { width: 2, type: 'dashed', color: '#60a5fa', opacity: 0.6 },
                itemStyle: { color: '#60a5fa' },
                data: leadingLine.value
            }
        ]
    }
})

function swapCodes() {
    const prevFirst = firstCode.value
    firstCode.value = secondCode.value
    secondCode.value = prevFirst
}

async function sample(initial = false) {
    if (disposed || loading.value) return
    const session = beijingSession()
    if (document.hidden) {
        if (!points.value.length) status.value = '页面隐藏，刷新暂停'
        return
    }
    if (!initial && !session.inSession) {
        if (!points.value.length) status.value = '非交易时段，自动更新暂停'
        return
    }
    if (!initial) {
        calendarController?.abort()
        calendarController = new AbortController()
        try {
            const trading = await isEtfTradingDay(session.day, calendarController.signal)
            if (disposed) return
            if (!trading) {
                status.value = points.value.length
                    ? `${tradeDate.value} · 行情截至 ${latestPoint.value?.time || '—'} · 非交易日，自动更新暂停`
                    : '非交易日，自动更新暂停'
                return
            }
        } catch {
            if (!disposed && !points.value.length) status.value = '交易日状态暂无法确认，暂停自动更新'
            return
        }
    }
    if (tradeDate.value !== session.day) { points.value = []; basis.value = '' }
    const requestGeneration = generation
    loading.value = true
    try {
        const response = await callPublicOrAuthedFunction({
            publicAction: 'readEtfPremiumIntraday',
            cloudFunctionName: 'getEtfPremiumIntraday',
            cloudFunctionData: { firstCode: firstCode.value, secondCode: secondCode.value },
            publicParams: { firstCode: firstCode.value, secondCode: secondCode.value }
        })
        if (disposed || requestGeneration !== generation) return
        if (!response.result?.success) throw new Error(response.result?.message || '分钟行情加载失败')
        const data = response.result.data
        if (data.date !== session.day || data.basis !== 'latest-iopv') throw new Error('未取得今天的分钟数据')
        points.value = data.points
        tradeDate.value = data.date
        basis.value = data.instruments.map((item: { code: string; iopv: number; quoteTime: string }) => `${item.code} IOPV ${item.iopv.toFixed(4)}（行情 ${item.quoteTime}）`).join(' · ')
        error.value = ''
        status.value = `${data.date} · 行情截至 ${latestPoint.value?.time || '—'} · 查询 ${data.updatedAt}${session.inSession ? ' · 交易时段每 15 秒刷新' : ' · 非交易时段，自动更新暂停'}`
    } catch (cause) {
        if (!disposed && requestGeneration === generation) {
            error.value = (cause instanceof Error ? cause.message : '分钟行情查询失败') + (points.value.length ? '，保留上次结果。' : '')
            status.value = '查询失败，稍后重试'
        }
    } finally {
        if (requestGeneration === generation) loading.value = false
    }
}

watch([firstCode, secondCode], () => {
    if (firstCode.value === secondCode.value) return
    generation++
    loading.value = false
    points.value = []
    error.value = ''
    basis.value = ''
    sample(true)
})
function onVisibilityChange() { sample() }
onMounted(() => {
    sample(true)
    timer = setInterval(() => sample(), 15000)
    document.addEventListener('visibilitychange', onVisibilityChange)
})
onUnmounted(() => {
    disposed = true
    clearInterval(timer)
    calendarController?.abort()
    document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<style scoped>
.spread-card { padding: 16px; color: #d6e0ef; border: 1px solid rgb(176 196 222 / 20%); border-radius: 8px; }
.spread-heading, .spread-controls { display: flex; align-items: center; justify-content: space-between; gap: .75rem 1rem; flex-wrap: wrap; }
.status, small, .spread-note { color: #9aacc4; font-size: .8rem; }
.spread-controls { justify-content: flex-start; margin-top: 1.25rem; }
label { display: flex; flex-direction: column; gap: .5rem; color: #b0c4de; font-size: .85rem; }
select { max-width: 100%; padding: .7rem; color: #d6e0ef; background: #202839; border: 1px solid #536077; border-radius: 6px; font: inherit; }
select { -webkit-appearance: none; -moz-appearance: none; appearance: none; padding-right: 36px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='m3 4.5 3 3 3-3' fill='none' stroke='%23b0c4de' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; }
select::picker-icon { display: none; }
select:focus-visible { outline: 2px solid #60a5fa; outline-offset: 3px; }
.swap-button { margin-top: 1.45rem; padding: .55rem .72rem; color: #93c5fd; background: rgb(96 165 250 / 10%); border: 1px solid rgb(96 165 250 / 35%); border-radius: 6px; font: inherit; font-size: 1rem; line-height: 1; cursor: pointer; transition: background .2s ease, border-color .2s ease; }
.swap-button:hover { background: rgb(96 165 250 / 20%); border-color: #60a5fa; }
.spread-value { margin-left: auto; display: flex; flex-direction: column; gap: .35rem; align-items: flex-end; }
.spread-value strong { color: #60a5fa; font-size: 1.55rem; font-variant-numeric: tabular-nums; }
.spread-stats { display: flex; flex-wrap: wrap; gap: .65rem; font-size: .74rem; color: #94a3b8; font-variant-numeric: tabular-nums; }
.spread-chart { height: 300px; width: 100%; margin-top: .5rem; }
.spread-loading { margin: 1.25rem 0 .75rem; }
.spread-empty { display: grid; place-items: center; min-height: 240px; margin-top: 1rem; color: #8392a5; }
.spread-error { color: #ffb74d; font-size: .85rem; }
.spread-note { margin: .5rem 0 0; line-height: 1.8; }
@media (max-width: 720px) { .spread-value { margin-left: 0; align-items: flex-start; width: 100%; } }
@media (max-width: 600px) { .spread-card { padding: 1rem .75rem; } .spread-controls label { flex: 1 1 calc(50% - 2rem); min-width: 140px; } .swap-button { margin-top: 1.4rem; } .spread-chart { height: 260px; } }
</style>

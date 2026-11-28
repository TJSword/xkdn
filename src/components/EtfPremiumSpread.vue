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
      <span class="minus">−</span>
      <label>ETF B
        <select v-model="secondCode">
          <option v-for="item in nasdaqEtfs" :key="item.code" :value="item.code" :disabled="item.code === firstCode">{{ item.code }} · {{ item.name }}</option>
        </select>
      </label>
      <div class="spread-value"><small>最新分钟参考溢价差（A − B）</small><strong>{{ latest != null ? `${latest > 0 ? '+' : ''}${latest.toFixed(3)}` : '—' }} <small>个百分点</small></strong></div>
    </div>
    <p v-if="error" class="spread-error" role="status">{{ error }}</p>
    <v-chart v-if="latest != null" class="spread-chart" :option="chartOption" autoresize />
    <div v-else class="spread-empty">{{ loading ? '正在获取今天的分钟走势…' : '暂无今天的有效分钟行情' }}</div>
    <p v-if="basis" class="spread-note">{{ basis }}</p>
    <p class="spread-note">参考溢价差 =（A 分钟价格 ÷ A 最新 IOPV − B 分钟价格 ÷ B 最新 IOPV）× 100，单位为百分点。历史部分使用本次查询的 IOPV 估算，并非历史真实溢价。打开即查询今天已有的 1 分钟走势，交易时段每 5 秒刷新；页面隐藏或弹窗关闭后停止刷新。首个有效数据之前按其数值绘制水平虚线，仅作补线；其他缺失和未到时段留空。</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { beijingSession, nasdaqEtfs } from '@/services/etfPremium'
import { tradingMinutes } from '@/services/rightsIntraday'
import { callCloudFunction } from '@/services/cloudFunction'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent])

const firstCode = ref(nasdaqEtfs[0].code)
const secondCode = ref(nasdaqEtfs[1].code)
const points = ref<{ time: string; value: number | null }[]>([])
const latestPoint = computed(() => [...points.value].reverse().find(point => point.value !== null))
const latest = computed(() => latestPoint.value?.value)
const basis = ref('')
const tradeDate = ref('')
const status = ref('正在读取行情')
const error = ref('')
const loading = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
let generation = 0
let disposed = false

const leadingLine = computed(() => {
    const firstIndex = points.value.findIndex(point => point.value !== null)
    return tradingMinutes.map((_time, index) => firstIndex > 0 && index <= firstIndex ? points.value[firstIndex].value : null)
})

const chartOption = computed(() => ({
    animation: false,
    grid: { left: 70, right: 24, top: 35, bottom: 35 },
    tooltip: { trigger: 'axis', valueFormatter: (value: unknown) => typeof value === 'number' ? `${value.toFixed(3)} 个百分点` : '暂无数据' },
    xAxis: { type: 'category', boundaryGap: false, data: tradingMinutes, axisLabel: { color: '#8392a5', interval: (_index: number, time: string) => ['09:30', '10:30', '11:30', '13:30', '14:30', '15:00'].includes(time), showMinLabel: true, showMaxLabel: true } },
    yAxis: { type: 'value', name: '百分点', scale: true, nameTextStyle: { color: '#8392a5' }, axisLabel: { color: '#8392a5' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,0.08)' } } },
    series: [
        { name: `${firstCode.value} − ${secondCode.value} 参考差`, type: 'line', showSymbol: points.value.filter(point => point.value !== null).length === 1, symbolSize: 7, connectNulls: false, lineStyle: { width: 2, color: '#fb923c' }, itemStyle: { color: '#fb923c' }, data: points.value.map(point => point.value) },
        { name: '前段补线（非真实数据）', type: 'line', showSymbol: false, connectNulls: false, lineStyle: { width: 2, type: 'dashed', color: '#fb923c', opacity: 0.6 }, itemStyle: { color: '#fb923c' }, data: leadingLine.value }
    ]
}))

async function sample(initial = false) {
    if (disposed || loading.value) return
    const session = beijingSession()
    if (document.hidden || (!initial && !session.inSession)) {
        status.value = document.hidden ? '页面隐藏，刷新暂停' : '非交易时段，刷新暂停'
        return
    }
    if (tradeDate.value !== session.day) { points.value = []; basis.value = '' }
    const requestGeneration = generation
    loading.value = true
    try {
        const response = await callCloudFunction({ name: 'getEtfPremiumIntraday', data: { firstCode: firstCode.value, secondCode: secondCode.value } })
        if (disposed || requestGeneration !== generation) return
        if (!response.result?.success) throw new Error(response.result?.message || '分钟行情加载失败')
        const data = response.result.data
        if (data.date !== session.day || data.basis !== 'latest-iopv') throw new Error('未取得今天的分钟数据')
        points.value = data.points
        tradeDate.value = data.date
        basis.value = data.instruments.map((item: { code: string; iopv: number; quoteTime: string }) => `${item.code} IOPV ${item.iopv.toFixed(4)}（行情 ${item.quoteTime}）`).join(' · ')
        error.value = ''
        status.value = `${data.date} · 行情截至 ${latestPoint.value?.time || '—'} · 查询 ${data.updatedAt}${session.inSession ? ' · 每 5 秒刷新' : ' · 非交易时段'}`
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
    timer = setInterval(() => sample(), 5000)
    document.addEventListener('visibilitychange', onVisibilityChange)
})
onUnmounted(() => {
    disposed = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<style scoped>
.spread-card { padding: 16px; color: #d6e0ef; border: 1px solid rgb(176 196 222 / 20%); border-radius: 8px; }
.spread-heading, .spread-controls { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.status, small, .spread-note { color: #9aacc4; font-size: .8rem; }
.spread-controls { justify-content: flex-start; margin-top: 1.25rem; }
label { display: flex; flex-direction: column; gap: .5rem; color: #b0c4de; font-size: .85rem; }
select { max-width: 100%; padding: .7rem; color: #d6e0ef; background: #202839; border: 1px solid #536077; border-radius: 6px; font: inherit; }
select { appearance: none; padding-right: 36px; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='m3 4.5 3 3 3-3' fill='none' stroke='%23b0c4de' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; }
select:focus-visible { outline: 2px solid #fb923c; outline-offset: 3px; }
.minus { margin-top: 1.4rem; color: #8392a5; }
.spread-value { margin-left: auto; display: flex; flex-direction: column; gap: .5rem; }
.spread-value strong { color: #fb923c; font-size: 1.6rem; font-variant-numeric: tabular-nums; }
.spread-chart { height: 300px; width: 100%; }
.spread-empty { display: grid; place-items: center; min-height: 240px; color: #8392a5; }
.spread-error { color: #ffb74d; font-size: .85rem; }
.spread-note { margin: .5rem 0 0; line-height: 1.8; }
@media (max-width: 600px) { .spread-card { padding: 1rem .75rem; } .spread-controls label { width: 100%; } .minus { display: none; } .spread-value { margin-left: 0; } .spread-chart { height: 260px; } }
</style>

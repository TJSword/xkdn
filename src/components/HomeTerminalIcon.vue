<template>
  <svg
    class="home-terminal-icon is-metallic"
    viewBox="0 0 24 24"
    fill="none"
    stroke-width="1.45"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="silverId" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="52%" stop-color="#cbd5e1" />
        <stop offset="100%" stop-color="#64748b" />
      </linearGradient>
      <linearGradient :id="silverMutedId" x1="2" y1="4" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#cbd5e1" stop-opacity="0.72" />
        <stop offset="100%" stop-color="#475569" stop-opacity="0.52" />
      </linearGradient>
      <linearGradient :id="goldId" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fef3c7" />
        <stop offset="50%" stop-color="#e5be73" />
        <stop offset="100%" stop-color="#a87e35" />
      </linearGradient>
      <linearGradient :id="glassFillId" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#f8fafc" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#94a3b8" stop-opacity="0.02" />
      </linearGradient>
      <linearGradient :id="goldFillId" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fde68a" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#b48a3e" stop-opacity="0.04" />
      </linearGradient>
    </defs>

    <!-- 策略中心：冰银三层矩阵 + 暗金顶面 -->
    <g v-if="type === 'strategy-observation'">
      <path :fill="`url(#${goldFillId})`" :stroke="`url(#${goldId})`" d="M12 3.2 20.5 7.5 12 11.8 3.5 7.5 12 3.2Z" />
      <path :stroke="`url(#${silverId})`" d="M3.5 12 12 16.3 20.5 12" />
      <path :stroke="`url(#${silverMutedId})`" d="M3.5 16.5 12 20.8 20.5 16.5" />
    </g>

    <!-- 策略观察：冰银观测环 + 暗金脉动折线与焦点 -->
    <g v-else-if="type === 'strategy-watch'">
      <circle :fill="`url(#${glassFillId})`" :stroke="`url(#${silverMutedId})`" cx="12" cy="12" r="8.5" stroke-dasharray="3.2 2.4" />
      <path :stroke="`url(#${silverId})`" d="M12 2.4v2.1M12 19.5v2.1M2.4 12h2.1M19.5 12h2.1" />
      <path :stroke="`url(#${goldId})`" stroke-width="1.65" d="M5.8 13.2h2.7l1.8-3.7 2.8 5.2 2-3.4h3.1" />
      <circle :fill="`url(#${goldId})`" stroke="none" cx="18.2" cy="11.3" r="1.25" />
    </g>

    <!-- 组合实验室：精密冰银烧瓶 + 暗金液面 -->
    <g v-else-if="type === 'portfolio-lab'">
      <path :stroke="`url(#${silverId})`" d="M9.5 3h5" />
      <path
        :fill="`url(#${goldFillId})`"
        stroke="none"
        d="M7.2 14.5h9.6l2.2 3.6a1.9 1.9 0 0 1-1.6 2.9H6.6a1.9 1.9 0 0 1-1.6-2.9l2.2-3.6Z"
      />
      <path :stroke="`url(#${silverId})`" d="M10.2 3v5.4L5 17.8A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.7-3.2L13.8 8.4V3" />
      <path :stroke="`url(#${goldId})`" d="M7.2 14.5h9.6" />
      <circle :fill="`url(#${goldId})`" stroke="none" cx="10.8" cy="17.6" r="0.95" />
      <circle :fill="`url(#${silverId})`" stroke="none" cx="14.2" cy="18.2" r="0.7" />
    </g>

    <!-- 老何实盘：暗金主帆 + 冰银前帆与船体 -->
    <g v-else-if="type === 'live-account'">
      <path :fill="`url(#${goldFillId})`" :stroke="`url(#${goldId})`" d="M12 4.2 5 14.5H12V4.2Z" />
      <path :stroke="`url(#${silverId})`" d="M12 3.4v13.6" />
      <path :fill="`url(#${glassFillId})`" :stroke="`url(#${silverMutedId})`" d="M12 7.6 18.4 14.5H12" />
      <path :fill="`url(#${glassFillId})`" :stroke="`url(#${silverId})`" d="M3.8 17h16.4l-2.1 3.2H5.9L3.8 17Z" />
    </g>

    <!-- 转债全景：冰银终端屏 + 暗金价格曲线 -->
    <g v-else-if="type === 'bond-market'">
      <rect :fill="`url(#${glassFillId})`" :stroke="`url(#${silverId})`" x="3" y="4" width="18" height="13.5" rx="2.6" />
      <path :stroke="`url(#${goldId})`" stroke-width="1.6" d="M6.6 13.4 10 10l2.6 2 4.7-4.8" />
      <circle :fill="`url(#${goldId})`" stroke="none" cx="17.3" cy="7.2" r="1.2" />
      <path :stroke="`url(#${silverMutedId})`" d="M8.5 20.5h7" />
    </g>

    <!-- 投资账本：冰银精装账本 + 暗金摘要线 -->
    <g v-else-if="type === 'ledger'">
      <path
        :fill="`url(#${glassFillId})`"
        :stroke="`url(#${silverId})`"
        d="M5.5 19V4.5a2 2 0 0 1 2-2h10A1.5 1.5 0 0 1 19 4v16.5H7.5a2 2 0 0 1-2-2Z"
      />
      <path :stroke="`url(#${silverMutedId})`" d="M5.5 18.5a2 2 0 0 1 2-2H19" />
      <path :stroke="`url(#${goldId})`" d="M9.4 7.6h5.8" />
      <path :stroke="`url(#${silverMutedId})`" d="M9.4 11.3h3.8" />
    </g>

    <!-- LOF 溢价监控：暗金市价线 + 冰银净值虚线 -->
    <g v-else-if="type === 'lof-monitor'">
      <path :stroke="`url(#${silverMutedId})`" d="M4 19.5h16" />
      <path :stroke="`url(#${goldId})`" stroke-width="1.6" d="M4.5 14.5 9.2 9.5l4 2.6L19 5.8" />
      <path :stroke="`url(#${silverId})`" stroke-dasharray="2.4 2.4" d="M4.5 16.8 9.6 13.8l3.8 1 5.6-3.4" />
      <circle :fill="`url(#${goldId})`" stroke="none" cx="19" cy="5.8" r="1.45" />
    </g>

    <!-- 纳指溢价监控：冰银套利双弧 + 暗金溢价斜率 -->
    <g v-else-if="type === 'nasdaq-premium'">
      <circle :fill="`url(#${glassFillId})`" stroke="none" cx="12" cy="12" r="8" />
      <path :stroke="`url(#${silverId})`" d="M19.8 10.6a8 8 0 0 0-14-4.7L4 7.8M4 4.2v3.6h3.6" />
      <path :stroke="`url(#${silverMutedId})`" d="M4.2 13.4a8 8 0 0 0 14 4.7l1.8-1.9M20 19.8v-3.6h-3.6" />
      <path :stroke="`url(#${goldId})`" stroke-width="1.6" d="M9.5 14.5 14.5 9.5" />
      <circle :fill="`url(#${goldId})`" stroke="none" cx="9.5" cy="9.5" r="1.05" />
      <circle :fill="`url(#${silverId})`" stroke="none" cx="14.5" cy="14.5" r="1.05" />
    </g>

    <!-- 投资小工具：冰银轨道 + 暗金主控旋钮 -->
    <g v-else-if="type === 'tools'">
      <path :stroke="`url(#${silverMutedId})`" d="M4 6.8h16M4 12h16M4 17.2h16" />
      <circle class="hti-knob" :stroke="`url(#${silverId})`" cx="9.2" cy="6.8" r="2.1" />
      <circle class="hti-knob" :stroke="`url(#${goldId})`" cx="15.2" cy="12" r="2.2" />
      <circle class="hti-knob" :stroke="`url(#${silverId})`" cx="10.4" cy="17.2" r="2.1" />
    </g>

    <!-- 关于本站：冰银玻璃环 + 暗金徽记 -->
    <g v-else>
      <circle :fill="`url(#${glassFillId})`" :stroke="`url(#${silverId})`" cx="12" cy="12" r="8.5" />
      <path :stroke="`url(#${goldId})`" stroke-width="1.6" d="M12 11.4v4.4" />
      <circle :fill="`url(#${goldId})`" stroke="none" cx="12" cy="8.2" r="0.95" />
    </g>
  </svg>
</template>

<script lang="ts">
  let nextHomeTerminalIconId = 0
</script>

<script setup lang="ts">
  const props = defineProps<{
      type: string
  }>()

  const uid = `hti-${props.type}-${++nextHomeTerminalIconId}`
  const silverId = `${uid}-silver`
  const silverMutedId = `${uid}-silver-muted`
  const goldId = `${uid}-gold`
  const glassFillId = `${uid}-glass`
  const goldFillId = `${uid}-gold-fill`
</script>

<style scoped>
  .home-terminal-icon {
      display: block;
      width: 30px;
      height: 30px;
      transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), filter 0.24s ease;
  }

  .hti-knob {
      fill: #0d1520;
  }
</style>

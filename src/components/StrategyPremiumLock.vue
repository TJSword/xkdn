<template>
  <div class="content-card strategy-premium-lock" :style="{ '--lock-accent': accent }">
    <div class="strategy-lock-preview" aria-hidden="true">
      <div class="strategy-lock-table-head">
        <span v-for="col in previewColumns" :key="col">{{ col }}</span>
      </div>
      <div v-for="(row, rowIndex) in previewRows" :key="rowIndex" class="strategy-lock-table-row">
        <span
          v-for="(col, colIndex) in previewColumns"
          :key="col"
          :class="['strategy-lock-cell', { 'is-badge': colIndex === previewColumns.length - 1 }]"
        >
          {{ row[colIndex % row.length] }}
        </span>
      </div>
    </div>

    <div class="strategy-lock-scrim" aria-hidden="true"></div>

    <div class="strategy-lock-overlay">
      <div class="strategy-lock-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2.75 5 5.6v5.55c0 4.66 2.98 8.9 7 10.1 4.02-1.2 7-5.44 7-10.1V5.6l-7-2.85Z" />
          <rect x="9.25" y="10.75" width="5.5" height="4.5" rx="1" />
          <path d="M10.5 10.75V9.5a1.5 1.5 0 0 1 3 0v1.25" />
        </svg>
      </div>

      <h2 class="card-title strategy-lock-title">{{ title }}</h2>
      <p class="card-description strategy-lock-desc">{{ description }}</p>

      <div v-if="highlights.length" class="strategy-lock-highlights">
        <span v-for="item in highlights" :key="item" class="strategy-lock-chip">
          <i class="strategy-lock-chip-dot"></i>
          {{ item }}
        </span>
      </div>

      <div class="strategy-lock-pricing">
        <span>半年实战卡 <strong>¥228</strong>（180天）</span>
        <span class="strategy-lock-pricing-sep">·</span>
        <span>实战年卡 <strong>¥365</strong>（¥1/天，省 ¥91）</span>
      </div>

      <button type="button" class="strategy-lock-cta" @click="goToRecharge">
        <span>立即开通会员解锁</span>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 10h11" />
          <path d="m10.5 5 5 5-5 5" />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

interface Props {
  title: string
  description: string
  accent?: string
  highlights?: string[]
  previewColumns?: string[]
}

withDefaults(defineProps<Props>(), {
  accent: '#5ca8d8',
  highlights: () => [],
  previewColumns: () => ['标的', '核心指标', '当前排名', '目标权重', '状态']
})

const router = useRouter()

const previewRows = [
  ['002*** 精选标的一', '114.28', '#1', '20.0%', '持有中'],
  ['600*** 核心标的二', '9.46%', '#2', '20.0%', '调入'],
  ['300*** 轮动标的三', '18.35%', '#3', '20.0%', '持有中'],
  ['113*** 备选标的四', '108.60', '#4', '20.0%', '观察']
]

const goToRecharge = () => {
  router.push({ path: '/home', query: { recharge: '1' } })
}
</script>

<style scoped>
.strategy-premium-lock {
  position: relative;
  overflow: hidden;
  min-height: 296px;
  padding: 2rem 1.5rem;
  border-color: color-mix(in srgb, var(--lock-accent) 30%, rgb(148 163 184 / 18%));
  background:
    radial-gradient(circle at top center, color-mix(in srgb, var(--lock-accent) 14%, transparent), transparent 62%),
    rgb(10 15 26 / 90%);
}

.strategy-lock-preview {
  position: absolute;
  inset: 1.15rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  filter: blur(5px);
  opacity: 0.42;
  pointer-events: none;
  user-select: none;
}

.strategy-lock-table-head,
.strategy-lock-table-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
  gap: 0.75rem;
  align-items: center;
  padding: 0.68rem 0.9rem;
  border-radius: 8px;
}

.strategy-lock-table-head {
  font-size: 0.78rem;
  font-weight: 600;
  color: rgb(226 232 240 / 75%);
  background: rgb(255 255 255 / 6%);
}

.strategy-lock-table-row {
  font-size: 0.84rem;
  color: rgb(203 213 225 / 80%);
  background: rgb(255 255 255 / 3%);
  border: 1px solid rgb(255 255 255 / 5%);
}

.strategy-lock-cell {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.strategy-lock-cell.is-badge {
  color: var(--lock-accent);
  font-weight: 600;
}

.strategy-lock-scrim {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at center, rgb(9 14 24 / 72%) 0%, rgb(9 14 24 / 92%) 72%, rgb(9 14 24 / 97%) 100%);
  pointer-events: none;
}

.strategy-lock-overlay {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  max-width: 620px;
  margin: 0 auto;
  padding: 0.4rem 0;
}

.strategy-lock-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin-bottom: 0.9rem;
  color: var(--lock-accent);
  background: color-mix(in srgb, var(--lock-accent) 14%, rgb(15 23 42 / 90%));
  border: 1px solid color-mix(in srgb, var(--lock-accent) 42%, rgb(255 255 255 / 12%));
  border-radius: 14px;
  box-shadow: 0 10px 26px rgb(2 6 23 / 36%);
}

.strategy-lock-badge svg {
  width: 26px;
  height: 26px;
}

.strategy-lock-title {
  margin: 0 0 0.55rem;
  font-size: 1.24rem;
  color: #f1f5f9;
}

.strategy-lock-desc {
  margin: 0;
  max-width: 500px;
  font-size: 0.92rem;
  line-height: 1.65;
  color: #94a3b8;
}

.strategy-lock-highlights {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.55rem;
  margin-top: 1.05rem;
}

.strategy-lock-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.34rem 0.72rem;
  font-size: 0.79rem;
  color: #dbeafe;
  background: rgb(15 23 42 / 78%);
  border: 1px solid color-mix(in srgb, var(--lock-accent) 26%, rgb(148 163 184 / 20%));
  border-radius: 999px;
}

.strategy-lock-chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--lock-accent);
  flex-shrink: 0;
}

.strategy-lock-pricing {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  margin-top: 1rem;
  padding: 0.48rem 0.9rem;
  font-size: 0.81rem;
  color: #cbd5e1;
  background: rgb(2 6 23 / 56%);
  border: 1px solid rgb(148 163 184 / 16%);
  border-radius: 10px;
}

.strategy-lock-pricing strong {
  color: #f5c451;
  font-weight: 700;
}

.strategy-lock-pricing-sep {
  color: #64748b;
}

.strategy-lock-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  margin-top: 1.15rem;
  padding: 0.72rem 1.45rem;
  font: inherit;
  font-size: 0.93rem;
  font-weight: 600;
  color: #0b1220;
  background: linear-gradient(135deg, color-mix(in srgb, var(--lock-accent) 88%, #ffffff), var(--lock-accent));
  border: 1px solid color-mix(in srgb, var(--lock-accent) 70%, #ffffff);
  border-radius: 10px;
  cursor: pointer;
  box-shadow: 0 10px 24px color-mix(in srgb, var(--lock-accent) 24%, transparent);
  transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
}

.strategy-lock-cta:hover {
  transform: translateY(-1px);
  filter: brightness(1.06);
  box-shadow: 0 14px 28px color-mix(in srgb, var(--lock-accent) 32%, transparent);
}

.strategy-lock-cta:active {
  transform: translateY(0);
}

.strategy-lock-cta svg {
  width: 16px;
  height: 16px;
}

@media (max-width: 768px) {
  .strategy-premium-lock {
    min-height: 268px;
    padding: 1.55rem 1rem;
  }

  .strategy-lock-preview {
    inset: 0.85rem 0.75rem;
  }

  .strategy-lock-title {
    font-size: 1.08rem;
  }

  .strategy-lock-desc {
    font-size: 0.85rem;
  }

  .strategy-lock-highlights {
    gap: 0.4rem;
  }

  .strategy-lock-chip {
    font-size: 0.74rem;
    padding: 0.28rem 0.6rem;
  }

  .strategy-lock-pricing {
    flex-direction: column;
    gap: 0.2rem;
    width: 100%;
    font-size: 0.78rem;
  }

  .strategy-lock-pricing-sep {
    display: none;
  }

  .strategy-lock-cta {
    width: 100%;
    padding: 0.72rem 1rem;
  }
}
</style>

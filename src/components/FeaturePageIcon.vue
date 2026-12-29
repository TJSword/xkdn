<template>
  <span
    :class="['feature-page-icon', `feature-page-icon-${type}`, { 'is-terminal-icon': useTerminalIcon }]"
    :style="{ '--feature-page-icon-size': `${size}px` }"
    aria-hidden="true"
  >
    <AllWeatherMenuIcon v-if="type === 'all-weather'" :size="size" />
    <HomeTerminalIcon v-else-if="useTerminalIcon" :type="type" />
    <StrategyMenuIcon v-else :type="type" />
  </span>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import AllWeatherMenuIcon from '@/components/AllWeatherMenuIcon.vue'
  import HomeTerminalIcon from '@/components/HomeTerminalIcon.vue'
  import StrategyMenuIcon from '@/components/StrategyMenuIcon.vue'

  const TERMINAL_ICON_TYPES = new Set([
      'strategy-observation',
      'strategy-watch',
      'portfolio-lab',
      'live-account',
      'bond-market',
      'ledger',
      'lof-monitor',
      'nasdaq-premium',
      'tools',
      'about'
  ])

  const props = withDefaults(
      defineProps<{
          type: string
          size?: number
      }>(),
      {
          size: 52
      }
  )

  const useTerminalIcon = computed(() => TERMINAL_ICON_TYPES.has(props.type))
</script>

<style scoped>
  .feature-page-icon-nasdaq-premium { --menu-accent: #60a5fa; }

  .feature-page-icon {
      display: inline-grid;
      width: var(--feature-page-icon-size);
      height: var(--feature-page-icon-size);
      color: var(--menu-accent, #60a5fa);
      filter: drop-shadow(0 0 9px color-mix(in srgb, currentcolor 30%, transparent));
      flex: 0 0 auto;
      place-items: center;
  }

  .feature-page-icon :deep(.strategy-menu-icon) {
      width: var(--feature-page-icon-size);
      height: var(--feature-page-icon-size);
  }

  .feature-page-icon.is-terminal-icon {
      filter: drop-shadow(0 2px 6px rgb(0 0 0 / 45%));
  }

  .feature-page-icon :deep(.home-terminal-icon) {
      width: calc(var(--feature-page-icon-size) * 0.84);
      height: calc(var(--feature-page-icon-size) * 0.84);
  }

  .feature-page-icon-convertible-bond {
      --menu-accent: #a6b6c6;
  }

  .feature-page-icon-live-account {
      --menu-accent: #5eb5d8;

      filter: none;
  }

  .feature-page-icon-strategy-observation {
      --menu-accent: #60a5fa;
  }

  .feature-page-icon-strategy-watch {
      --menu-accent: #e5be73;
  }

  .feature-page-icon-bond-market {
      --menu-accent: #f59e0b;
  }

  .feature-page-icon-rights {
      --menu-accent: #8f97d8;
  }

  .feature-page-icon-momentum {
      --menu-accent: #d99262;
  }

  .feature-page-icon-micro-cap {
      --menu-accent: #d9c06c;
  }

  .feature-page-icon-high-dividend {
      --menu-accent: #5bb8ad;
  }

  .feature-page-icon-portfolio-lab {
      --menu-accent: #6366f1;
  }

  .feature-page-icon-lof-monitor {
      --menu-accent: #0af;
  }

  .feature-page-icon-tools {
      --menu-accent: #c084fc;
  }

  .feature-page-icon-wealth-map {
      --menu-accent: #2dd4bf;
  }

  .feature-page-icon-ledger {
      --menu-accent: #4ecdc4;
  }

  .feature-page-icon-admin-center {
      --menu-accent: #60a5fa;
  }

  .feature-page-icon-about {
      --menu-accent: #ffc107;
  }

</style>

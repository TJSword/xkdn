<template>
  <span class="strategy-update-badge" :class="{ stale }" :style="{ '--update-accent': accent }">
    <span class="update-dot" aria-hidden="true"></span>
    <span class="update-text"><slot /></span>
  </span>
</template>

<script setup lang="ts">
  defineProps<{ accent: string; stale?: boolean }>()
</script>

<style scoped>
  .strategy-update-badge {
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      padding: 0.25rem 0.65rem;
      min-width: 0;
      max-width: 100%;
      min-height: 28px;
      gap: 0.4rem;
      font-size: 0.78rem;
      font-variant-numeric: tabular-nums;
      line-height: 1.3;
      color: #d6e0ef;
      background: color-mix(in srgb, var(--update-accent) 8%, transparent);
      border: 1px solid color-mix(in srgb, var(--update-accent) 28%, transparent);
      border-radius: 999px;
  }

  .update-dot {
      flex: none;
      width: 6px;
      height: 6px;
      background: var(--update-accent);
      border-radius: 50%;
  }

  .stale .update-dot { background: #f59e0b; }
  .update-text { overflow-wrap: anywhere; }
</style>

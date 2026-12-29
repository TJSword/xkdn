<template>
  <button
    type="button"
    :class="['xk-modal-close-btn', { 'is-compact': size === 'sm' }]"
    :aria-label="ariaLabel"
    :title="title"
    :disabled="disabled"
    @click="emit('click', $event)"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6 18 18M18 6 6 18" />
    </svg>
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    ariaLabel?: string
    title?: string
    disabled?: boolean
    size?: 'md' | 'sm'
  }>(),
  {
    ariaLabel: '关闭弹窗',
    title: '关闭',
    disabled: false,
    size: 'md'
  }
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()
</script>

<style scoped>
.xk-modal-close-btn {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0;
  margin: 0;
  width: 32px;
  height: 32px;
  font-size: 0;
  color: #94a3b8;
  background: rgb(15 23 42 / 78%);
  border: 1px solid rgb(148 163 184 / 20%);
  border-radius: 8px;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
  box-sizing: border-box;
  flex-shrink: 0;
  line-height: 0;
  cursor: pointer;
}

.xk-modal-close-btn svg {
  display: block;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.xk-modal-close-btn.is-compact {
  width: 28px;
  height: 28px;
  border-radius: 7px;
}

.xk-modal-close-btn.is-compact svg {
  width: 14px;
  height: 14px;
}

.xk-modal-close-btn:hover:not(:disabled) {
  color: #f8fafc;
  background: rgb(255 255 255 / 10%);
  border-color: rgb(148 163 184 / 36%);
}

.xk-modal-close-btn:focus-visible {
  outline: 2px solid rgb(56 189 248 / 55%);
  outline-offset: 2px;
}

.xk-modal-close-btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
</style>

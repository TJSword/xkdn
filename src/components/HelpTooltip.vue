<template>
  <button
    ref="triggerRef"
    type="button"
    :class="['xk-help-trigger', `xk-help-size-${size}`, { 'is-open': isOpen }]"
    :style="triggerAccentStyle"
    :aria-label="ariaLabel"
    :aria-expanded="isOpen"
    :aria-describedby="isOpen ? popoverId : undefined"
    @mouseenter="handleTriggerEnter"
    @mouseleave="handleTriggerLeave"
    @focus="handleTriggerFocus"
    @blur="handleTriggerBlur"
    @click.stop="handleTriggerClick"
  >
    <span v-if="label" class="xk-help-label">{{ label }}</span>
    <span class="xk-help-badge" aria-hidden="true">
      <svg class="xk-help-svg" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.25" stroke="currentcolor" stroke-width="1.5" />
        <template v-if="icon === 'help'">
          <path
            d="M6.2 6.2a1.85 1.85 0 0 1 3.55.72c0 1.05-1.15 1.4-1.55 1.92-.14.18-.2.4-.2.71"
            stroke="currentcolor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <circle cx="8" cy="11.35" r="0.85" fill="currentcolor" />
        </template>
        <template v-else>
          <path d="M8 7.25V11" stroke="currentcolor" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="8" cy="5.1" r="0.85" fill="currentcolor" />
        </template>
      </svg>
    </span>
  </button>

  <Teleport to="body">
    <div
      v-if="isOpen"
      :id="popoverId"
      ref="popoverRef"
      :class="['xk-help-popover', `is-${actualPlacement}`, { 'is-pinned': isPinned }]"
      :style="popoverStyle"
      role="tooltip"
      @mouseenter="cancelCloseTimer"
      @mouseleave="handlePopoverLeave"
      @click.stop
    >
      <span class="xk-help-arrow" aria-hidden="true" />
      <span v-if="title" class="xk-help-popover-title">{{ title }}</span>
      <div class="xk-help-popover-body">
        <slot>{{ text }}</slot>
      </div>
    </div>
  </Teleport>
</template>

<script lang="ts">
let activeCloser: (() => void) | null = null
let helpTooltipSeq = 0
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    icon?: 'info' | 'help'
    text?: string
    title?: string
    label?: string
    ariaLabel?: string
    size?: 'sm' | 'md' | 'lg'
    accent?: string
    maxWidth?: number
    placement?: 'auto' | 'top' | 'bottom'
  }>(),
  {
    icon: 'info',
    text: '',
    title: '',
    label: '',
    ariaLabel: '查看说明',
    size: 'md',
    accent: '',
    maxWidth: 280,
    placement: 'auto'
  }
)

const popoverId = `xk-help-popover-${++helpTooltipSeq}`
const triggerRef = ref<HTMLButtonElement | null>(null)
const popoverRef = ref<HTMLDivElement | null>(null)
const isOpen = ref(false)
const isPinned = ref(false)
const actualPlacement = ref<'top' | 'bottom'>('top')
const resolvedAccent = ref('')
const coords = ref({ left: 12, top: 12, arrowX: 20, maxWidth: 280 })

let closeTimer: number | null = null
let listenersAttached = false

const triggerAccentStyle = computed(() =>
  props.accent ? { '--xk-help-accent': props.accent } : undefined
)

const popoverStyle = computed(() => {
  const style: Record<string, string> = {
    left: `${coords.value.left}px`,
    top: `${coords.value.top}px`,
    maxWidth: `${coords.value.maxWidth}px`,
    '--arrow-x': `${coords.value.arrowX}px`
  }
  if (resolvedAccent.value) {
    style['--xk-help-accent'] = resolvedAccent.value
  }
  return style
})

const cancelCloseTimer = () => {
  if (closeTimer !== null) {
    window.clearTimeout(closeTimer)
    closeTimer = null
  }
}

const detachGlobalListeners = () => {
  if (!listenersAttached) return
  listenersAttached = false
  document.removeEventListener('click', handleDocumentClick, true)
  window.removeEventListener('keydown', handleWindowKeydown)
  window.removeEventListener('scroll', handleWindowScroll, true)
  window.removeEventListener('resize', handleWindowResize)
}

const closeImmediately = () => {
  cancelCloseTimer()
  isOpen.value = false
  isPinned.value = false
  detachGlobalListeners()
  if (activeCloser === closeImmediately) {
    activeCloser = null
  }
}

function handleDocumentClick(event: MouseEvent) {
  const target = event.target as Node | null
  if (!target) return
  if (triggerRef.value?.contains(target) || popoverRef.value?.contains(target)) {
    return
  }
  closeImmediately()
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeImmediately()
  }
}

function handleWindowScroll() {
  closeImmediately()
}

function handleWindowResize() {
  if (isOpen.value) {
    void updatePosition()
  }
}

const attachGlobalListeners = () => {
  if (listenersAttached) return
  listenersAttached = true
  document.addEventListener('click', handleDocumentClick, true)
  window.addEventListener('keydown', handleWindowKeydown)
  window.addEventListener('scroll', handleWindowScroll, true)
  window.addEventListener('resize', handleWindowResize)
}

const updatePosition = async () => {
  if (!triggerRef.value) return
  const vw = window.innerWidth || document.documentElement.clientWidth
  const vh = window.innerHeight || document.documentElement.clientHeight
  const allowedMaxWidth = Math.max(160, Math.min(props.maxWidth, vw - 24))
  coords.value.maxWidth = allowedMaxWidth

  if (props.accent) {
    resolvedAccent.value = props.accent
  } else {
    const computedAccent = window
      .getComputedStyle(triggerRef.value)
      .getPropertyValue('--xk-help-accent')
      .trim()
    resolvedAccent.value = computedAccent
  }

  await nextTick()
  if (!triggerRef.value || !popoverRef.value) return

  const triggerRect = triggerRef.value.getBoundingClientRect()
  const popRect = popoverRef.value.getBoundingClientRect()
  const gap = 9
  const spaceAbove = triggerRect.top - 12
  const spaceBelow = vh - triggerRect.bottom - 12

  let nextPlacement: 'top' | 'bottom' = 'top'
  if (props.placement === 'top') {
    nextPlacement = 'top'
  } else if (props.placement === 'bottom') {
    nextPlacement = 'bottom'
  } else if (spaceAbove >= popRect.height + gap) {
    nextPlacement = 'top'
  } else if (spaceBelow >= popRect.height + gap) {
    nextPlacement = 'bottom'
  } else {
    nextPlacement = spaceAbove >= spaceBelow ? 'top' : 'bottom'
  }

  actualPlacement.value = nextPlacement

  const triggerCenterX = triggerRect.left + triggerRect.width / 2
  const rawLeft = triggerCenterX - popRect.width / 2
  const left = Math.min(Math.max(rawLeft, 12), Math.max(12, vw - popRect.width - 12))
  const rawTop =
    nextPlacement === 'top' ? triggerRect.top - popRect.height - gap : triggerRect.bottom + gap
  const top = Math.min(Math.max(rawTop, 12), Math.max(12, vh - popRect.height - 12))
  const arrowX = Math.min(Math.max(triggerCenterX - left, 14), Math.max(14, popRect.width - 14))

  coords.value = {
    left,
    top,
    arrowX,
    maxWidth: allowedMaxWidth
  }
}

const openPopover = (pinned = false) => {
  cancelCloseTimer()
  if (activeCloser && activeCloser !== closeImmediately) {
    activeCloser()
  }
  activeCloser = closeImmediately
  isOpen.value = true
  if (pinned) {
    isPinned.value = true
  }
  attachGlobalListeners()
  void updatePosition()
}

const scheduleClose = () => {
  if (isPinned.value) return
  cancelCloseTimer()
  closeTimer = window.setTimeout(() => {
    closeTimer = null
    if (!isPinned.value) {
      closeImmediately()
    }
  }, 120)
}

const handleTriggerEnter = () => {
  openPopover(false)
}

const handleTriggerLeave = () => {
  scheduleClose()
}

const handlePopoverLeave = () => {
  scheduleClose()
}

const handleTriggerFocus = () => {
  openPopover(false)
}

const handleTriggerBlur = () => {
  window.setTimeout(() => {
    if (isPinned.value) return
    const activeEl = document.activeElement
    if (
      activeEl &&
      (triggerRef.value?.contains(activeEl) || popoverRef.value?.contains(activeEl))
    ) {
      return
    }
    closeImmediately()
  }, 0)
}

const handleTriggerClick = () => {
  if (isOpen.value && isPinned.value) {
    closeImmediately()
  } else {
    openPopover(true)
  }
}

onBeforeUnmount(() => {
  closeImmediately()
})
</script>

<style scoped>
.xk-help-trigger {
  --help-accent: var(--xk-help-accent, var(--xk-accent, #38bdf8));

  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0;
  margin: 0;
  color: inherit;
  background: transparent;
  border: 0;
  outline: none;
  font: inherit;
  line-height: 1;
  vertical-align: middle;
  cursor: help;
  flex: 0 0 auto;
  gap: 5px;
}

.xk-help-label {
  display: inline-block;
  line-height: 1;
}

.xk-help-badge {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 17px;
  height: 17px;
  color: color-mix(in srgb, var(--help-accent) 88%, #fff);
  background: color-mix(in srgb, var(--help-accent) 12%, transparent);
  border-radius: 50%;
  transition: color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
  transform: translateY(-0.5px);
}

.xk-help-svg {
  display: block;
  width: 15px;
  height: 15px;
}

.xk-help-size-sm .xk-help-badge {
  width: 15px;
  height: 15px;
}

.xk-help-size-sm .xk-help-svg {
  width: 13px;
  height: 13px;
}

.xk-help-size-lg .xk-help-badge {
  width: 24px;
  height: 24px;
  transform: none;
}

.xk-help-size-lg .xk-help-svg {
  width: 18px;
  height: 18px;
}

.xk-help-trigger:hover .xk-help-badge,
.xk-help-trigger:focus-visible .xk-help-badge,
.xk-help-trigger.is-open .xk-help-badge {
  color: color-mix(in srgb, var(--help-accent) 62%, #fff);
  background: color-mix(in srgb, var(--help-accent) 24%, transparent);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--help-accent) 16%, transparent);
}

.xk-help-trigger:focus-visible .xk-help-badge {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--help-accent) 65%, transparent);
}

.xk-help-popover {
  --help-accent: var(--xk-help-accent, var(--xk-accent, #38bdf8));

  position: fixed;
  z-index: 5200;
  padding: 10px 12px;
  max-width: calc(100vw - 24px);
  font-size: 12px;
  font-family: var(--xk-font-sans, 'Noto Sans SC', system-ui, sans-serif);
  text-align: left;
  white-space: pre-line;
  color: #dce7f3;
  background:
    radial-gradient(circle at 0% 0%, color-mix(in srgb, var(--help-accent) 12%, transparent), transparent 44%),
    linear-gradient(165deg, rgb(16 25 38 / 97%), rgb(9 15 24 / 98%));
  border: 1px solid color-mix(in srgb, var(--help-accent) 36%, rgb(148 163 184 / 24%));
  border-radius: 10px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 7%),
    0 16px 40px rgb(0 0 0 / 52%),
    0 0 18px color-mix(in srgb, var(--help-accent) 10%, transparent);
  box-sizing: border-box;
  line-height: 1.62;
  pointer-events: auto;
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
}

.xk-help-popover-title {
  display: inline-block;
  padding: 2px 7px;
  margin-bottom: 6px;
  font-size: 11px;
  color: color-mix(in srgb, var(--help-accent) 72%, #fff);
  background: color-mix(in srgb, var(--help-accent) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--help-accent) 32%, transparent);
  border-radius: 999px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.02em;
}

.xk-help-popover-body {
  position: relative;
  z-index: 1;
}

.xk-help-arrow {
  position: absolute;
  left: var(--arrow-x, 20px);
  width: 8px;
  height: 8px;
  background: #101926;
  border-right: 1px solid color-mix(in srgb, var(--help-accent) 36%, rgb(148 163 184 / 24%));
  border-bottom: 1px solid color-mix(in srgb, var(--help-accent) 36%, rgb(148 163 184 / 24%));
  transform: translateX(-50%) rotate(45deg);
  pointer-events: none;
}

.xk-help-popover.is-top .xk-help-arrow {
  bottom: -5px;
}

.xk-help-popover.is-bottom .xk-help-arrow {
  top: -5px;
  transform: translateX(-50%) rotate(225deg);
}
</style>

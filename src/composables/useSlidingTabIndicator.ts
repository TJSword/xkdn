import { computed, nextTick, onMounted, onUnmounted, reactive, watch, type Ref } from 'vue'

export interface SlidingTabIndicatorOptions {
  activeSelector?: string
  defaultAccent?: string
}

export function useSlidingTabIndicator(
  containerRef: Ref<HTMLElement | null>,
  deps: () => unknown,
  options: SlidingTabIndicatorOptions = {}
) {
  const {
    activeSelector = ".is-active, .active, .router-link-active, [aria-selected='true']",
    defaultAccent = '#38bdf8'
  } = options

  const indicatorState = reactive({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    accent: defaultAccent,
    ready: false,
    animate: false
  })

  let resizeObserver: ResizeObserver | null = null
  let enableAnimFrame: number | null = null

  const indicatorStyle = computed(() => ({
    width: `${indicatorState.width}px`,
    height: `${indicatorState.height}px`,
    transform: `translate3d(${indicatorState.left}px, ${indicatorState.top}px, 0)`,
    '--xk-pill-accent': indicatorState.accent
  }))

  const updateIndicator = (enableAnimationAfter = false) => {
    const container = containerRef.value
    if (!container) return

    const activeEl = container.querySelector<HTMLElement>(activeSelector)
    if (!activeEl || activeEl.offsetWidth === 0) {
      indicatorState.ready = false
      return
    }

    const activeAccent = getComputedStyle(activeEl).getPropertyValue('--xk-tab-accent').trim()
    const containerAccent = getComputedStyle(container).getPropertyValue('--xk-tab-accent').trim()

    indicatorState.left = activeEl.offsetLeft
    indicatorState.top = activeEl.offsetTop
    indicatorState.width = activeEl.offsetWidth
    indicatorState.height = activeEl.offsetHeight
    indicatorState.accent = activeAccent || containerAccent || defaultAccent
    indicatorState.ready = true

    if (enableAnimationAfter && !indicatorState.animate) {
      if (enableAnimFrame !== null) cancelAnimationFrame(enableAnimFrame)
      enableAnimFrame = requestAnimationFrame(() => {
        indicatorState.animate = true
        enableAnimFrame = null
      })
    }
  }

  watch(deps, () => {
    void nextTick(() => updateIndicator(true))
  })

  watch(containerRef, (el, prevEl) => {
    if (resizeObserver && prevEl) {
      resizeObserver.unobserve(prevEl)
    }
    if (el) {
      if (typeof ResizeObserver !== 'undefined') {
        if (!resizeObserver) {
          resizeObserver = new ResizeObserver(() => updateIndicator(false))
        }
        resizeObserver.observe(el)
      }
      void nextTick(() => updateIndicator(true))
    } else {
      indicatorState.ready = false
    }
  })

  onMounted(() => {
    void nextTick(() => {
      updateIndicator(true)
      if (typeof ResizeObserver !== 'undefined' && containerRef.value) {
        if (!resizeObserver) {
          resizeObserver = new ResizeObserver(() => updateIndicator(false))
        }
        resizeObserver.observe(containerRef.value)
      }
    })
  })

  onUnmounted(() => {
    resizeObserver?.disconnect()
    resizeObserver = null
    if (enableAnimFrame !== null) {
      cancelAnimationFrame(enableAnimFrame)
      enableAnimFrame = null
    }
  })

  return {
    indicatorState,
    indicatorStyle,
    updateIndicator
  }
}

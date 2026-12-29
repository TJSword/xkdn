<template>
  <component
    :is="asNav ? 'nav' : 'div'"
    ref="containerRef"
    :class="['xk-tabs', alignClass, { 'has-sliding-pill': indicatorState.ready }]"
    :role="hasLinks ? undefined : 'tablist'"
    :aria-label="ariaLabel"
    :style="containerStyle"
  >
    <span
      v-if="indicatorState.ready"
      :class="['xk-tabs-indicator', { 'is-animated': indicatorState.animate }]"
      aria-hidden="true"
      :style="indicatorStyle"
    />
    <template v-for="item in items" :key="item.key">
      <router-link
        v-if="item.to"
        :to="item.to"
        :title="item.title"
        :class="['xk-tab', { 'xk-tab-push-end': item.pushEnd }]"
        :style="item.accent ? { '--xk-tab-accent': item.accent } : undefined"
      >
        <slot name="item" :item="item" :active="false">
          <span>{{ item.label }}</span>
          <span
            v-if="item.badge !== undefined && item.badge !== ''"
            class="xk-tab-badge"
          >
            {{ item.badge }}
          </span>
        </slot>
      </router-link>

      <button
        v-else
        type="button"
        role="tab"
        :title="item.title"
        :aria-selected="modelValue === item.key"
        :class="[
          'xk-tab',
          {
            'is-active': modelValue === item.key,
            'xk-tab-push-end': item.pushEnd
          }
        ]"
        :style="item.accent ? { '--xk-tab-accent': item.accent } : undefined"
        @click="selectItem(item.key)"
      >
        <slot name="item" :item="item" :active="modelValue === item.key">
          <span>{{ item.label }}</span>
          <span
            v-if="item.badge !== undefined && item.badge !== ''"
            class="xk-tab-badge"
          >
            {{ item.badge }}
          </span>
        </slot>
      </button>
    </template>
  </component>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useSlidingTabIndicator } from '@/composables/useSlidingTabIndicator'

export interface SegmentedTabItem {
  key: string
  label: string
  badge?: string | number
  title?: string
  accent?: string
  to?: string
  pushEnd?: boolean
}

const props = withDefaults(
  defineProps<{
    items: ReadonlyArray<SegmentedTabItem>
    modelValue?: string
    align?: 'start' | 'center' | 'stretch'
    accent?: string
    ariaLabel?: string
    asNav?: boolean
  }>(),
  {
    modelValue: '',
    align: 'start',
    accent: '',
    ariaLabel: '',
    asNav: true
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'change', value: string): void
}>()

const route = useRoute()
const containerRef = ref<HTMLElement | null>(null)

const { indicatorState, indicatorStyle } = useSlidingTabIndicator(
  containerRef,
  () => [props.modelValue, props.items.length, route.fullPath],
  { defaultAccent: props.accent || '#38bdf8' }
)

const hasLinks = computed(() => props.items.some(item => Boolean(item.to)))

const alignClass = computed(() => {
  if (props.align === 'center') return 'xk-tabs-center'
  if (props.align === 'stretch') return 'xk-tabs-stretch'
  return ''
})

const containerStyle = computed(() =>
  props.accent ? { '--xk-tab-accent': props.accent } : undefined
)

function selectItem(key: string) {
  if (props.modelValue !== key) {
    emit('update:modelValue', key)
  }
  emit('change', key)
}
</script>

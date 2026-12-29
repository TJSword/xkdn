
<template>
  <el-config-provider :locale="locale">
    <GuestAccessBanner />
    <router-view v-slot="{ Component }">
      <div v-if="Component" :key="topRouteKey" class="xk-route-stage xk-route-stage-root">
        <component :is="Component" />
      </div>
    </router-view>
  </el-config-provider>
  <MessageComponent :messages="messages" />
</template>

<script lang="ts" setup>
  import { computed, provide } from 'vue'
  import { useRoute } from 'vue-router'
  import zhCn from 'element-plus/es/locale/lang/zh-cn'
  import { THEME_KEY } from 'vue-echarts'
  import { ensureXkdnCoreEChartsTheme, XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/darkTheme'
  import { useMessage } from './composables/useMessage'
  import GuestAccessBanner from '@/components/GuestAccessBanner.vue'
  import MessageComponent from '@/components/Message.vue'

  ensureXkdnCoreEChartsTheme()
  provide(THEME_KEY, XKDN_ECHARTS_THEME_NAME)

  const route = useRoute()
  const topRouteKey = computed(() => route.matched[0]?.path || route.path)

  // 创建消息系统的实例
  const messageSystem = useMessage()

  // 将 showMessage 函数提供给所有子组件
  provide('showMessage', messageSystem.showMessage)

  // 将消息列表传递给 MessageComponent
  const { messages } = messageSystem
  let locale = zhCn
</script>


<template>
  <el-config-provider :locale="locale">
    <GuestAccessBanner />
    <router-view v-slot="{ Component }">
      <component :is="Component" v-if="Component" />
    </router-view>
  </el-config-provider>
  <MessageComponent :messages="messages" />
</template>

<script lang="ts" setup>
  import { onErrorCaptured, provide } from 'vue'
  import zhCn from 'element-plus/es/locale/lang/zh-cn'
  import { THEME_KEY } from 'vue-echarts'
  import { ensureXkdnCoreEChartsTheme, XKDN_ECHARTS_THEME_NAME } from '@/plugins/echarts/darkTheme'
  import { useMessage } from './composables/useMessage'
  import GuestAccessBanner from '@/components/GuestAccessBanner.vue'
  import MessageComponent from '@/components/Message.vue'

  ensureXkdnCoreEChartsTheme()
  provide(THEME_KEY, XKDN_ECHARTS_THEME_NAME)

  // 创建消息系统的实例
  const messageSystem = useMessage()

  // 将 showMessage 函数提供给所有子组件
  provide('showMessage', messageSystem.showMessage)

  let lastErrorToastAt = 0
  onErrorCaptured((err, _instance, info) => {
    console.error('[App ErrorCaptured]', info, err)
    const now = Date.now()
    if (now - lastErrorToastAt > 3000) {
      lastErrorToastAt = now
      messageSystem.showMessage('页面渲染出现异常，请刷新重试', 'error')
    }
    return false
  })

  // 将消息列表传递给 MessageComponent
  const { messages } = messageSystem
  let locale = zhCn
</script>

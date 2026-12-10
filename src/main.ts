/*
 * @LastEditors: BoLin
 * @Date: 2023-03-16 11:25:46
 * @LastEditTime: 2023-05-16 14:18:43
 * @FilePath: \digital-twin-system-framework\src\main.ts
 * @Description:
 */

import { createApp } from 'vue'
import type { App } from 'vue'
import APP from './App.vue'

import './style/common.scss'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './style/terminal-theme.scss'
import router from './router'
import { install } from '@/components/loading'
import 'element-plus/theme-chalk/el-message.css'
import { createPinia } from 'pinia'
import { useUserStore } from '@/store/user'
import {
  subscribeAuthSession
} from '@/services/authSession'

document.documentElement.classList.add('dark')
const bootstrap = async (app: App) => {
  if (app.config) {
    app.config.errorHandler = (err, _instance, info) => {
      console.error('[Vue Global Error]', info, err)
    }
  }
  install(app)
  const pinia = createPinia()
  app.use(pinia)
  const userStore = useUserStore(pinia)

  subscribeAuthSession(async event => {
    if (event.type === 'sign_in') {
      userStore.markAuthSessionAvailable()
      return
    }

    if (event.type === 'initial') {
      if (!event.loginState) userStore.clearLocalUser()
      return
    }

    if (event.type === 'sign_out') {
      userStore.clearLocalUser()
      if (router.currentRoute.value.path !== '/login' && router.currentRoute.value.meta?.requiresAuth === true) {
        await router.replace({
          path: '/login',
          query: { redirect: router.currentRoute.value.fullPath }
        })
      }
      return
    }

  })

  app.use(router)
  app.mount('#app')
}

void bootstrap(createApp(APP))

<template>
  <div class="login-page-wrapper">
    <div class="login-tech-backdrop" aria-hidden="true">
      <div class="login-tech-grid"></div>
      <div class="login-tech-aurora login-tech-aurora-primary"></div>
      <div class="login-tech-aurora login-tech-aurora-secondary"></div>
      <div class="login-tech-vignette"></div>
    </div>
    <div class="login-container">
      <div class="brand-lockup" aria-label="何以有数">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-text">何以<span class="brand-signature">有数</span></span>
      </div>
      <h1 class="login-title">{{ pageTitle }}</h1>
      <p class="login-subtitle">{{ pageSubtitle }}</p>

      <div v-if="isSharedPortfolioRedirect && mode !== 'forgot'" class="share-redirect-tip" role="status">
        正在打开好友分享的策略组合方案，登录或注册后将自动为你加载并回测。
      </div>

      <form @submit.prevent="handleSubmit">
        <!-- 手机号 (所有模式通用) -->
        <div class="form-group">
          <input type="tel" id="phone" class="input-field" v-model="formData.phoneNumber" placeholder=" "
            autocomplete="username" required>
          <label for="phone" class="input-label">手机号</label>
        </div>

        <!-- 验证码 (仅在注册和找回密码时显示) -->
        <div v-if="mode !== 'login'" class="form-group-inline">
          <div class="form-group">
            <input type="text" id="code" class="input-field" v-model="formData.verificationCode" placeholder=" "
              autocomplete="one-time-code" required>
            <label for="code" class="input-label">验证码</label>
          </div>
          <button type="button" @click="handleGetCode" :disabled="isCoolingDown" class="get-code-btn">
            {{ getCodeButtonText }}
          </button>
        </div>

        <!-- 密码 (所有模式通用) -->
        <div class="form-group">
          <input type="password" id="password" class="input-field" v-model="formData.password" placeholder=" " required
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'">
          <label for="password" class="input-label">{{ passwordLabel }}</label>
        </div>

        <!-- 确认密码 (仅在注册和找回密码时显示) -->
        <div v-if="mode !== 'login'" class="form-group">
          <input type="password" id="confirmPassword" class="input-field" v-model="formData.confirmPassword" placeholder=" "
            autocomplete="new-password" required>
          <label for="confirmPassword" class="input-label">再次输入密码</label>
        </div>

        <button type="submit" class="submit-btn" :disabled="isSubmitting" :aria-busy="isSubmitting">{{ submitButtonText }}</button>
      </form>

      <!-- 模式切换链接 -->
      <div class="form-switcher">
        <template v-if="mode === 'login'">
          <a @click.prevent="switchMode('forgot')">忘记密码?</a>
          <span> | </span>
          <a @click.prevent="handleRegisterClick">注册新账号</a>
        </template>
        <template v-else>
          <a @click.prevent="switchMode('login')">已有账号？返回登录</a>
        </template>
      </div>

      <div v-if="mode !== 'forgot'" class="guest-entry-section">
        <router-link
          :to="GUEST_PREVIEW_ENTRY_PATH"
          class="guest-entry-btn"
          aria-label="先不登录，进入游客预览查看老何实盘与公开工具"
        >
          <span class="guest-entry-main">
            <span class="guest-entry-dot" aria-hidden="true"></span>
            <span class="guest-entry-text">
              <strong>先不登录，进入游客预览</strong>
              <small>可看老何实盘 · 转债全景 · 套利监控与小工具</small>
            </span>
          </span>
          <span class="guest-entry-arrow" aria-hidden="true">→</span>
        </router-link>
      </div>

      <div class="admin-contact-bar">
        <span>遇到登录或账号问题？</span>
        <button type="button" class="admin-contact-trigger" @click="openAdminContactModal">
          联系管理员
        </button>
      </div>
    </div>

    <footer class="icp-footer">
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
        鲁ICP备2025176786号
      </a>
    </footer>

    <!-- 联系管理员弹窗 -->
    <Transition name="modal-fade">
      <div v-if="isAdminContactModalVisible" class="modal-backdrop" @click="closeAdminContactModal">
        <div class="modal-content admin-contact-modal" role="dialog" aria-modal="true" aria-labelledby="admin-contact-title" @click.stop>
          <div class="modal-header">
            <h3 id="admin-contact-title">联系管理员</h3>
            <ModalCloseButton aria-label="关闭联系管理员弹窗" @click="closeAdminContactModal" />
          </div>
          <div class="modal-body admin-contact-body">
            <p class="admin-contact-desc">登录异常、注册咨询或账号续费，均可添加管理员微信联系处理。</p>
            <div class="admin-qr-frame">
              <img :src="wechatQrCode" alt="管理员微信二维码" class="admin-qr-image" />
            </div>
            <p class="admin-qr-tip">微信扫码添加 · 手机端可长按识别</p>
            <button type="button" class="copy-section admin-wechat-copy" @click="copyToClipboard(ADMIN_WECHAT_ID)" title="点击复制微信号">
              <span>管理员微信号：<strong>{{ ADMIN_WECHAT_ID }}</strong></span>
              <span class="copy-badge">点击复制</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 会员过期提示弹窗 (保持不变) -->
    <Transition name="modal-fade">
      <div v-if="isExpiryModalVisible" class="modal-backdrop" @click="closeExpiryModal">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h3>会员时光已尽，期待与您再续前缘</h3>
            <ModalCloseButton aria-label="关闭会员过期提示弹窗" @click="closeExpiryModal" />
          </div>
          <div class="modal-body">
            <p>感谢曾经的陪伴！您的会员体验已到期。</p>
            <p>如果本站的策略与工具曾为您带来价值，并希望能继续与我们一同在投资之路上探索，欢迎<strong>添加开发者微信续费</strong>。期待您的回归！</p>
            <div class="copy-section" @click="copyToClipboard('lib-young')" title="点击复制">
              <span>微信号: <strong>lib-young</strong></span>
              <span class="copy-icon">📋</span>
            </div>
            <button class="modal-confirm-button" @click="closeExpiryModal">好的，我了解了</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
  import { reactive, ref, computed, onMounted, onUnmounted, inject } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { auth } from '@/lib/cloudbase' // 保持对 auth 的引用，用于发送验证码
  import { useUserStore } from '@/store/user'
  import wechatQrCode from '@/assets/images/wechat-qrcode.jpg'

  const router = useRouter()
  const route = useRoute()
  const userStore = useUserStore()
  const showMessage: any = inject('showMessage')
  let verification: any = null
  // ======== 1. 状态管理 ========
  const mode = ref<'login' | 'register' | 'forgot'>('login')
  const isExpiryModalVisible = ref(false)
  const isAdminContactModalVisible = ref(false)
  const ADMIN_WECHAT_ID = 'lib-young'
  const GUEST_PREVIEW_ENTRY_PATH = '/live-account'
  const isSubmitting = ref(false)

  const formData = reactive({
      phoneNumber: '',
      password: '',
      verificationCode: '',
      confirmPassword: ''
  })

  // ======== 2. 计算属性 (动态UI) ========
  const pageTitle = computed(() => {
      if (mode.value === 'register') return '创建新账户'
      if (mode.value === 'forgot') return '重置密码'
      return '欢迎回来'
  })

  const pageSubtitle = computed(() => {
      if (mode.value === 'register') return '使用手机号和密码注册'
      if (mode.value === 'forgot') return '通过手机验证重置您的密码'
      return '使用手机号和密码登录' // <-- 修改：登录提示
  })

  const passwordLabel = computed(() => {
      if (mode.value === 'forgot') return '输入新密码'
      return '密码'
  })

  const submitButtonText = computed(() => {
      if (isSubmitting.value) return mode.value === 'login' ? '正在登录...' : '正在验证...'
      if (mode.value === 'register') return '注 册'
      if (mode.value === 'forgot') return '确认重置'
      return '登 录'
  })

  const isSharedPortfolioRedirect = computed(() => {
      const rawRedirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      return rawRedirect.startsWith('/p/') ||
          (rawRedirect.startsWith('/portfolio-analysis') &&
              (rawRedirect.includes('share=') || /(?:[?&])s=/.test(rawRedirect)))
  })

  // ======== 3. 核心功能逻辑 ========
  const switchMode = (newMode: 'login' | 'register' | 'forgot') => {
      mode.value = newMode
      // 切换模式时清空所有输入字段，避免混淆
      formData.password = ''
      formData.verificationCode = ''
      formData.confirmPassword = ''
  }

  const handleRegisterClick = () => {
      switchMode('register')
  }

  const getErrorMessage = (error: any, fallback: string) => {
      const message = error?.message || error?.error_description || error?.msg || fallback
      const details = `${error?.code || ''} ${message}`
      if (/验证码.*(过期|失效)|verification[ _]code.*expired/i.test(details)) {
          return '验证码已过期，请重新获取验证码。'
      }
      if (/验证码.*(错误|不正确|无效|不匹配)|invalid_verification_code|verification[ _]code.*(does not match|mismatch|invalid|incorrect)/i.test(details)) {
          return '验证码不正确，请核对后重新输入；如仍不通过，请重新获取验证码。'
      }
      return message
  }

  const getSafeRedirect = () => {
      const rawRedirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      return rawRedirect.startsWith('/') &&
          !rawRedirect.startsWith('//') &&
          rawRedirect !== '/login' &&
          rawRedirect !== '/permission-unavailable'
          ? rawRedirect
          : ''
  }

  const handleSubmit = async () => {
      if (isSubmitting.value) return
      isSubmitting.value = true
      try {
          switch (mode.value) {
          case 'login':
              await handleLogin()
              break
          case 'register':
              await handleRegister()
              break
          case 'forgot':
              await handleForgotPassword()
              break
          }
      } finally {
          isSubmitting.value = false
      }
  }

  const phoneRegex = /^1[3-9]\d{9}$/
  /**
   * 处理登录（手机号+密码）
   */
  const handleLogin = async () => {
      if (!phoneRegex.test(formData.phoneNumber)) {
          showMessage('请输入有效的手机号！', 'error')
          return
      }
      if (!formData.password) {
          // 登录只需要密码
          showMessage('请输入密码！', 'error')
          return
      }
      try {
          showMessage('正在登录...', 'info')
          // TODO: 调用你的 store 或 API 进行密码登录
          // 你需要在 userStore 中创建一个新的 action，例如 loginWithPassword
          // 这里是示例调用
          await userStore.loginWithPassword({
              phoneNumber: formData.phoneNumber,
              password: formData.password
          })

          // 登录成功后的逻辑保持不变
          // if (userInfo.isVip) {
          showMessage('登录成功', 'success', 3000)
          router.push(getSafeRedirect() || '/home')
          // } else {
          //     openExpiryModal()
          // }
      } catch (error: any) {
          console.error('登录失败:', error)
          showMessage(error.message || '登录失败，请检查手机号或密码', 'error')
      }
  }

  /**
   * 处理注册
   */
  const handleRegister = async () => {
      const { phoneNumber, verificationCode, password, confirmPassword } = formData
      if (!phoneRegex.test(formData.phoneNumber)) {
          showMessage('请输入有效的手机号！', 'error')
          return
      }
      if (!phoneNumber || !verificationCode || !password || !confirmPassword) {
          showMessage('请填写所有必填项！', 'error')
          return
      }
      if (password !== confirmPassword) {
          showMessage('两次输入的密码不一致！', 'error')
          return
      }
      if (password.length < 6) {
          showMessage('密码长度不能少于6位！', 'error')
          return
      }

      if (!verification || !verification.verification_id) {
          showMessage('请先获取验证码', 'error')
          return
      }

      try {
          if (verification.is_user) {
              showMessage('该手机号已被注册，请直接登录或找回密码。', 'warning', 5000)
              switchMode('login')
              formData.password = ''
              formData.confirmPassword = ''
              formData.verificationCode = ''
              return false
          }
          await userStore.register({
              phoneNumber: formData.phoneNumber,
              password: formData.password,
              verification: verification,
              verificationCode: formData.verificationCode
          })

          showMessage('首次注册，已自动开启 7 天全功能 VIP 体验~', 'success', 5000)
          const redirect = getSafeRedirect()
          if (redirect) {
              router.push(redirect)
          } else {
              router.push({ name: 'home', state: { newUser: true } })
          }
      } catch (error: any) {
          console.error('注册失败:', error)
          showMessage(getErrorMessage(error, '注册失败，请稍后重试'), 'error')
      }
  }

  /**
   * 处理找回/重置密码
   */
  const handleForgotPassword = async () => {
      const { phoneNumber, verificationCode, password, confirmPassword } = formData
      if (!phoneRegex.test(formData.phoneNumber)) {
          showMessage('请输入有效的手机号！', 'error')
          return
      }
      if (!phoneNumber || !verificationCode || !password || !confirmPassword) {
          showMessage('请填写所有必填项！', 'error')
          return
      }
      if (password !== confirmPassword) {
          showMessage('两次输入的密码不一致！', 'error')
          return
      }
      if (password.length < 6) {
          showMessage('新密码长度不能少于6位！', 'error')
          return
      }
      if (!verification || !verification.verification_id) {
          showMessage('请先获取验证码', 'error')
          return
      }
      try {
          await userStore.resetPassword({
              phoneNumber: formData.phoneNumber,
              newPassword: formData.password,
              verification: verification,
              verificationCode: formData.verificationCode
          })
          showMessage('密码重置成功！请使用新密码登录。', 'success')
          switchMode('login')
      } catch (error: any) {
          console.error('重置密码失败:', error)
          showMessage(getErrorMessage(error, '重置密码失败，请稍后重试'), 'error')
      }
  }

  // ======== 4. 辅助功能 (验证码, 弹窗等) ========

  // 获取验证码的逻辑 (仅用于注册和找回密码)
  const cooldownSeconds = ref(0)
  let timer: any = null
  const isCoolingDown = computed(() => cooldownSeconds.value > 0)
  const getCodeButtonText = computed(() => {
      return isCoolingDown.value ? `${cooldownSeconds.value}s` : '获取验证码'
  })

  const startCooldownTimer = () => {
      if (timer) {
          clearInterval(timer)
      }
      timer = setInterval(() => {
          cooldownSeconds.value--
          if (cooldownSeconds.value <= 0) {
              clearInterval(timer)
              localStorage.removeItem('verificationCodeCooldownEnd')
          }
      }, 1000)
  }

  const handleGetCode = async () => {
      if (isCoolingDown.value) return
      if (!phoneRegex.test(formData.phoneNumber)) {
          // <-- 使用常量
          showMessage('请输入有效的手机号！', 'error')
          return
      }
      showMessage('正在发送验证码...', 'info')
      try {
          // 发送验证码的逻辑本身不变
          verification = await auth.getVerification({
              phone_number: '+86 ' + formData.phoneNumber
          })
          showMessage('验证码已发送，请注意查收', 'success')
          const cooldownEndTime = Date.now() + 60 * 1000
          localStorage.setItem('verificationCodeCooldownEnd', String(cooldownEndTime))
          cooldownSeconds.value = 60
          startCooldownTimer()
      } catch (error) {
          showMessage('验证码发送失败，请稍后重试', 'error')
          console.error(error)
      }
  }

  // 弹窗相关
  const openExpiryModal = () => {
      isExpiryModalVisible.value = true
  }
  const closeExpiryModal = () => {
      isExpiryModalVisible.value = false
  }
  const openAdminContactModal = () => {
      isAdminContactModalVisible.value = true
  }
  const closeAdminContactModal = () => {
      isAdminContactModalVisible.value = false
  }
  const copyToClipboard = async (text: string) => {
      try {
          await navigator.clipboard.writeText(text)
          showMessage('微信号已复制！', 'success')
      } catch (err) {
          showMessage('复制失败，请手动复制', 'error')
      }
  }

  // ======== 5. 生命周期钩子 ========
  onMounted(() => {
      const authReason = String(route.query.reason || '')
      if (authReason === 'session-replaced') {
          showMessage('账号已在其他设备重新登录，请重新验证', 'warning', 5000)
      } else if (authReason === 'expired') {
          showMessage('登录已过期，请重新登录', 'warning', 5000)
      }
      if (authReason) {
          const { reason, ...query } = route.query
          void router.replace({ path: '/login', query })
      }

      const cooldownEndTime = localStorage.getItem('verificationCodeCooldownEnd')
      if (cooldownEndTime) {
          const remainingTime = Number(cooldownEndTime) - Date.now()
          if (remainingTime > 0) {
              cooldownSeconds.value = Math.ceil(remainingTime / 1000)
              startCooldownTimer()
          } else {
              localStorage.removeItem('verificationCodeCooldownEnd')
          }
      }
  })

  onUnmounted(() => {
      if (timer) {
          clearInterval(timer)
      }
  })
</script>

<style scoped>
  .login-page-wrapper {
      position: relative;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow-x: hidden;
      overflow-y: auto;
      padding: 1.25rem 1rem 0.75rem;
      width: 100vw;
      min-height: 100vh;
      font-family: 'Noto Sans SC', sans-serif;
      color: #fff;
      background: radial-gradient(circle at 15% 50%, #1a2a4a, transparent 40%),
          radial-gradient(circle at 85% 50%, #321722, transparent 42%), #121212;
      background-color: #121212;
      animation: breatheBackground 10s ease-in-out infinite alternate;
      box-sizing: border-box;
      flex-direction: column;
  }

  @keyframes breatheBackground {
      from {
          background-size: 100% 100%;
      }

      to {
          background-size: 110% 110%;
      }
  }

  .login-container {
      position: relative;
      overflow: hidden;
      padding: 2.5rem 3rem 2.75rem;
      margin: auto;
      width: 100%;
      max-width: 420px;
      text-align: center;
      box-sizing: border-box;
      background:
          linear-gradient(135deg, rgb(56 189 248 / 8%), transparent 58%),
          rgb(15 23 42 / 58%);
      border: 1px solid rgb(148 163 184 / 18%);
      border-radius: 10px;
      box-shadow: 0 18px 48px rgb(0 0 0 / 32%);
      -webkit-backdrop-filter: blur(14px);
      backdrop-filter: blur(14px);

      /* animation: fadeIn 0.8s ease-in-out; */
  }

  .login-container::before {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
      height: 2px;
      background: linear-gradient(90deg, #38bdf8, #2dd4bf 58%, transparent);
      content: '';
      opacity: 0.9;
  }

  .brand-lockup {
      display: inline-flex;
      align-items: center;
      margin-bottom: 1.65rem;
      font-size: 0.82rem;
      color: #bfdbfe;
      gap: 0.5rem;
      font-weight: 700;
      letter-spacing: 0.16em;
      animation-delay: 0.05s;
  }

  .brand-mark {
      width: 7px;
      height: 7px;
      background: #38bdf8;
      border-radius: 50%;
      box-shadow: 0 0 12px rgb(56 189 248 / 85%);
  }

  /* --- 新增：为卡片内部元素添加交错动画 --- */
  .login-title,
  .login-subtitle,
  .brand-lockup,
  form,
  .form-switcher {
      /* 关键：应用动画，并设置初始状态为透明 */
      animation: fadeIn 0.6s ease-out forwards;
      opacity: 0;
  }

  /* 设置不同的延迟时间 */
  .login-title {
      animation-delay: 0.1s;
  }

  .login-subtitle {
      animation-delay: 0.2s;
  }

  form {
      animation-delay: 0.3s;
  }

  .form-switcher {
      animation-delay: 0.4s;
  }
  @keyframes fadeIn {
      from {
          opacity: 0;
          transform: translateY(20px);
      }

      to {
          opacity: 1;
          transform: translateY(0);
      }
  }

  .login-title {
      margin: 0 0 0.7rem;
      font-size: 1.9rem;
      color: #fff;
      font-weight: 700;
  }

  .login-subtitle {
      margin: 0 0 2.5rem;
      font-size: 0.92rem;
      color: #94a3b8;
  }

  .form-group {
      position: relative;
      margin-bottom: 1.8rem;
      flex-grow: 1;
  }

  .form-group-inline {
      display: flex;
      align-items: flex-end;
      gap: 1rem;
      margin-bottom: 1.8rem;
  }

  .form-group-inline .form-group {
      margin-bottom: 0;
  }

  .input-field {
      padding: 10px 0;
      width: 100%;
      font-size: 0.875rem;
      line-height: 1.4;
      color: #fff;
      background: transparent;
      border: none;
      outline: none;
      transition: border-color 0.3s ease, transform 0.3s ease;
      border-bottom: 2px solid rgb(255 255 255 / 20%);
      caret-color: #fff;
  }

  .input-field:focus {
      border-bottom-color: #38bdf8;
  }

  .input-label {
      position: absolute;
      top: 10px;
      left: 0;
      font-size: 1.1rem;
      color: #b0c4de;
      pointer-events: none;
      transition: all 0.3s ease;
  }

  .input-field:focus + .input-label,
  .input-field:not(:placeholder-shown) + .input-label,
  .input-field:-webkit-autofill + .input-label {
      top: -16px;
      font-size: 0.85rem;
      color: #38bdf8;
  }

  .get-code-btn {
      padding: 0.7rem 1rem;
      font-size: 0.9rem;
      white-space: nowrap;
      color: #fff;
      background: rgb(255 255 255 / 15%);
      border: 1px solid rgb(255 255 255 / 20%);
      border-radius: 8px;
      transition: all 0.3s ease;
      cursor: pointer;
      flex-shrink: 0;
  }

  .get-code-btn:hover:not(:disabled) {
      background: rgb(255 255 255 / 25%);
      border-color: #0af;
  }

  .get-code-btn:disabled {
      color: #b0c4de;
      background: rgb(255 255 255 / 10%);
      cursor: not-allowed;
  }

  .submit-btn {
      padding: 0.72rem 1rem;
      margin-top: 0.85rem;
      width: 100%;
      min-height: 46px;
      font-size: 1.05rem;
      color: #e8fffd;
      background: linear-gradient(90deg, rgb(56 189 248 / 9%), transparent);
      border: 1px solid rgb(56 189 248 / 72%);
      border-radius: 7px;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 12%), 0 0 16px rgb(56 189 248 / 10%);
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
      font-weight: 700;
      cursor: pointer;
  }

  .submit-btn:hover {
      background: linear-gradient(90deg, rgb(56 189 248 / 14%), transparent);
      border-color: #38bdf8;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 20%), 0 0 22px rgb(56 189 248 / 18%);
      transform: translateY(-1px);
  }

  /* --- 新增：模式切换链接样式 --- */
  .form-switcher {
      margin-top: 1.5rem;
      text-align: center;
  }

  .form-switcher a {
      font-size: 0.9rem;
      text-decoration: none;
      color: #b0c4de;
      transition: color 0.3s ease;
      cursor: pointer;
  }

  .form-switcher a:hover {
      text-decoration: underline;
      color: #0af;
  }

  .form-switcher span {
      margin: 0 0.5rem;
      color: rgb(255 255 255 / 30%);
  }

  .icp-footer {
      margin-top: 1.25rem;
      text-align: center;
      flex: 0 0 auto;
  }

  .icp-footer a {
      font-size: 0.85rem;
      text-decoration: none;
      color: #b0c4de;
      transition: color 0.3s ease;
  }

  .icp-footer a:hover {
      text-decoration: underline;
      color: #0af;
  }

  /* --- 浏览器自动填充样式 (保持不变) --- */
  .input-field:-webkit-autofill,
  .input-field:-webkit-autofill:hover,
  .input-field:-webkit-autofill:focus,
  .input-field:-webkit-autofill:active {
      -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
      -webkit-text-fill-color: #fff !important;
      caret-color: #fff;
      transition: background-color 5000s ease-in-out 0s;
  }

  /* --- 弹窗样式 (保持不变) --- */
  .modal-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 1000;
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
      height: 100%;
      background-color: var(--xk-modal-backdrop);
      backdrop-filter: var(--xk-modal-blur);
  }

  .modal-content {
      padding: 1.5rem 2rem;
      width: 90%;
      max-width: 450px;
      color: #e0e0e0;
      background: var(--xk-modal-surface);
      border: 1px solid var(--xk-modal-border);
      border-radius: var(--xk-modal-radius);
      box-shadow: var(--xk-modal-shadow);
      transform: scale(1);
  }

  .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
      border-bottom: 1px solid rgb(255 255 255 / 10%);
  }

  .modal-header h3 {
      margin: 0;
      font-size: 1.2rem;
      color: #fff;
  }

  .modal-body {
      text-align: left;
      line-height: 1.8;
  }

  .modal-body strong {
      padding-bottom: 2px;
      font-size: 1.05em;
      color: #00c497;
      transition: all 0.3s ease;
      border-bottom: 2px dashed rgb(0 196 151 / 40%);
  }

  .modal-body strong:hover {
      color: #33ffd8;
      border-bottom-color: rgb(0 196 151 / 70%);
  }

  .modal-body p {
      margin-bottom: 1rem;
  }

  .copy-section {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.8rem 1rem;
      margin: 1.5rem 0;
      background-color: rgb(255 255 255 / 10%);
      border: 1px solid transparent;
      border-radius: 8px;
      transition: all 0.3s ease;
      cursor: pointer;
  }

  .copy-section:hover {
      background-color: rgb(0 170 255 / 10%);
      border-color: #0af;
  }

  .copy-section strong {
      color: #fff;
      font-weight: 700;
  }

  .copy-icon {
      font-size: 1.2rem;
  }

  .modal-confirm-button {
      padding: 0 16px;
      margin-top: 1rem;
      width: 100%;
      min-height: 44px;
      font-size: 0.95rem;
      color: #e8fffd;
      background: linear-gradient(90deg, rgb(56 189 248 / 9%), transparent);
      border: 1px solid rgb(56 189 248 / 72%);
      border-radius: 7px;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 12%), 0 0 16px rgb(56 189 248 / 10%);
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
      font-weight: 700;
      cursor: pointer;
  }

  .modal-confirm-button:hover {
      background: linear-gradient(90deg, rgb(56 189 248 / 14%), transparent);
      border-color: #38bdf8;
      box-shadow: 0 0 0 1px rgb(56 189 248 / 20%), 0 0 22px rgb(56 189 248 / 18%);
      transform: translateY(-1px);
  }

  .modal-fade-enter-active,
  .modal-fade-leave-active {
      transition: opacity 0.3s ease;
  }

  .modal-fade-enter-active .modal-content,
  .modal-fade-leave-active .modal-content {
      transition: transform 0.3s ease;
  }

  .modal-fade-enter-from,
  .modal-fade-leave-to {
      opacity: 0;
  }

  .modal-fade-enter-from .modal-content,
  .modal-fade-leave-to .modal-content {
      transform: scale(0.95);
  }

  /* --- 移动端响应式样式 (保持不变) --- */
  @media (max-width: 768px) {
      .login-page-wrapper {
          background: radial-gradient(circle at 50% 20%, #1a2a4a, transparent 70%),
              radial-gradient(circle at 50% 80%, #4a1a2a, transparent 70%), #121212;
          animation: none;
      }

      .login-container {
          padding: 2rem 1.5rem 2.25rem;
          width: calc(100% - 3rem);
          max-width: 420px;
      }

      .brand-lockup {
          margin-bottom: 1.35rem;
      }

      .login-title {
          font-size: 1.8rem;
      }

      .login-subtitle {
          margin-bottom: 2rem;
          font-size: 0.9rem;
      }

      .input-label {
          font-size: 1rem;
      }

      .input-field {
          font-size: 0.875rem;
      }

      .get-code-btn {
          padding: 0.65rem 0.8rem;
          font-size: 0.85rem;
      }

      .submit-btn {
          padding: 0.72rem 1rem;
          font-size: 1.05rem;
      }

      .modal-content {
          padding: 1.5rem;
          width: 80%;
      }

      .modal-header h3 {
          font-size: 1.1rem;
      }

      .modal-body {
          line-height: 1.7;
      }

      .modal-body p {
          font-size: 0.95rem;
      }

      .copy-section {
          padding: 0.7rem 0.9rem;
          font-size: 0.9rem;
      }

      .modal-confirm-button {
          padding: 0.9rem;
          font-size: 1rem;
      }

      .submit-btn:hover,
      .modal-confirm-button:hover {
          transform: none;
      }
  }

  /* 终端视觉统一覆盖（与首页同源深空微网格 + 极光 + 磨砂登录卡片） */
  .login-page-wrapper {
      isolation: isolate;
      width: 100%;
      min-height: 100dvh;
      font-family: var(--xk-font-sans);
      background: #060a10;
      background-color: #060a10;
      animation: none;
  }

  .login-tech-backdrop {
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
  }

  .login-tech-grid {
      position: absolute;
      inset: 0;
      background-image:
          linear-gradient(to right, rgb(125 211 252 / 5.5%) 1px, transparent 1px),
          linear-gradient(to bottom, rgb(125 211 252 / 5.5%) 1px, transparent 1px),
          radial-gradient(circle at 1px 1px, rgb(125 211 252 / 14%) 1px, transparent 0);
      background-size: 36px 36px, 36px 36px, 36px 36px;
      mask-image: radial-gradient(ellipse 82% 74% at 50% 42%, #000 18%, rgb(0 0 0 / 50%) 58%, transparent 94%);
      -webkit-mask-image: radial-gradient(ellipse 82% 74% at 50% 42%, #000 18%, rgb(0 0 0 / 50%) 58%, transparent 94%);
  }

  .login-tech-aurora {
      position: absolute;
      border-radius: 999px;
      filter: blur(78px);
      will-change: transform, opacity;
  }

  .login-tech-aurora-primary {
      top: -12vh;
      left: 14%;
      width: min(70vw, 720px);
      height: min(46vh, 400px);
      background: radial-gradient(circle, rgb(14 165 233 / 24%) 0%, rgb(45 212 191 / 10%) 48%, transparent 74%);
      animation: login-aurora-drift 15s ease-in-out infinite alternate;
  }

  .login-tech-aurora-secondary {
      right: 8%;
      bottom: -10vh;
      width: min(56vw, 560px);
      height: min(42vh, 360px);
      background: radial-gradient(circle, rgb(99 102 241 / 18%) 0%, rgb(56 189 248 / 8%) 48%, transparent 74%);
      animation: login-aurora-drift 19s ease-in-out infinite alternate-reverse;
  }

  .login-tech-vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse 90% 82% at 50% 45%, transparent 48%, rgb(2 6 12 / 76%) 100%);
  }

  @keyframes login-aurora-drift {
      0% {
          opacity: 0.78;
          transform: translate3d(-14px, 0, 0) scale(1);
      }

      100% {
          opacity: 1;
          transform: translate3d(18px, 12px, 0) scale(1.05);
      }
  }

  .login-container {
      z-index: 1;
      border-radius: 16px;
      background:
          linear-gradient(145deg, rgb(56 189 248 / 9%), transparent 54%),
          linear-gradient(180deg, rgb(17 27 40 / 88%), rgb(10 17 27 / 94%));
      border-color: rgb(148 180 210 / 20%);
      box-shadow:
          inset 0 1px 0 rgb(255 255 255 / 10%),
          0 22px 58px rgb(0 0 0 / 52%),
          0 0 36px rgb(56 189 248 / 8%);
  }

  .login-container::before {
      height: 1.5px;
      background: linear-gradient(90deg, transparent, #38bdf8 38%, #2dd4bf 62%, transparent);
  }

  .brand-lockup {
      padding: 0.32rem 0.76rem 0.32rem 0.82rem;
      font-size: 14px;
      letter-spacing: 0.12em;
      color: #e8f0f7;
      background: rgb(15 24 38 / 74%);
      border: 1px solid rgb(148 180 210 / 18%);
      border-radius: 999px;
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 8%);
  }

  .brand-text {
      display: inline-block;
      line-height: 1.25;
      font-weight: 600;
  }

  .brand-signature {
      color: #38bdf8;
      font-weight: inherit;
      line-height: inherit;
      text-shadow: 0 0 12px rgb(56 189 248 / 38%);
  }

  .share-redirect-tip {
      padding: 0.62rem 0.85rem;
      margin-bottom: 1rem;
      font-size: 0.8rem;
      color: #bae6fd;
      background: rgb(56 189 248 / 10%);
      border: 1px solid rgb(56 189 248 / 34%);
      border-radius: 8px;
      line-height: 1.5;
  }

  .guest-entry-section {
      padding-top: 0.95rem;
      margin-top: 1.15rem;
      border-top: 1px solid rgb(148 180 210 / 12%);
      animation: fadeIn 0.6s ease-out 0.42s forwards;
      opacity: 0;
  }

  .guest-entry-btn {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.68rem 0.9rem;
      text-align: left;
      text-decoration: none;
      color: #e2e8f0;
      background: rgb(15 24 38 / 68%);
      border: 1px solid rgb(148 180 210 / 18%);
      border-radius: 10px;
      transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
  }

  .guest-entry-btn:hover,
  .guest-entry-btn:focus-visible {
      background: rgb(15 28 46 / 88%);
      border-color: rgb(56 189 248 / 45%);
      outline: none;
      box-shadow: 0 0 16px rgb(56 189 248 / 14%);
      transform: translateY(-1px);
  }

  .guest-entry-main {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      min-width: 0;
  }

  .guest-entry-dot {
      width: 7px;
      height: 7px;
      background: #38bdf8;
      border-radius: 50%;
      box-shadow: 0 0 8px rgb(56 189 248 / 65%);
      flex-shrink: 0;
  }

  .guest-entry-text {
      display: flex;
      flex-direction: column;
      gap: 0.16rem;
      min-width: 0;
  }

  .guest-entry-text strong {
      font-size: 0.84rem;
      color: #f1f5f9;
      font-weight: 600;
      line-height: 1.3;
  }

  .guest-entry-text small {
      font-size: 0.73rem;
      color: #8ea3ba;
      line-height: 1.4;
  }

  .guest-entry-arrow {
      font-size: 0.88rem;
      color: #7dd3fc;
      transition: transform 0.2s ease, color 0.2s ease;
      flex-shrink: 0;
  }

  .guest-entry-btn:hover .guest-entry-arrow,
  .guest-entry-btn:focus-visible .guest-entry-arrow {
      color: #e0f2fe;
      transform: translateX(2px);
  }

  .admin-contact-bar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.9rem;
      padding-top: 0.85rem;
      border-top: 1px solid rgb(148 180 210 / 12%);
      font-size: 0.82rem;
      color: #889bb0;
      animation: fadeIn 0.6s ease-out 0.45s forwards;
      opacity: 0;
  }

  .admin-contact-trigger {
      padding: 0.2rem 0.55rem;
      border: 1px solid rgb(56 189 248 / 28%);
      border-radius: 999px;
      background: rgb(56 189 248 / 8%);
      color: #7dd3fc;
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .admin-contact-trigger:hover {
      color: #e0f2fe;
      background: rgb(56 189 248 / 16%);
      border-color: rgb(56 189 248 / 55%);
      box-shadow: 0 0 12px rgb(56 189 248 / 20%);
  }

  .admin-contact-modal {
      max-width: 390px;
  }

  .admin-contact-body {
      text-align: center;
  }

  .admin-contact-desc {
      margin: 0 0 1rem;
      font-size: 0.86rem;
      color: #9fb2c7;
      line-height: 1.6;
  }

  .admin-qr-frame {
      margin: 0 auto 0.65rem;
      padding: 0.5rem;
      width: min(100%, 196px);
      background: #fff;
      border-radius: 14px;
      box-shadow: 0 12px 28px rgb(0 0 0 / 34%);
      box-sizing: border-box;
  }

  .admin-qr-image {
      display: block;
      width: 100%;
      aspect-ratio: 1;
      border-radius: 8px;
      object-fit: cover;
  }

  .admin-qr-tip {
      margin: 0 0 1rem;
      font-size: 0.78rem;
      color: #7f93a8;
  }

  .admin-wechat-copy {
      width: 100%;
      margin: 0;
      padding: 0.72rem 0.95rem;
      font: inherit;
      font-size: 0.88rem;
      color: #dce8f5;
      background: rgb(15 24 38 / 78%);
      border: 1px solid rgb(148 180 210 / 24%);
      border-radius: 10px;
      box-sizing: border-box;
  }

  .admin-wechat-copy strong {
      border-bottom: 0;
      color: #7dd3fc;
      font-family: var(--xk-font-mono);
      letter-spacing: 0.02em;
  }

  .copy-badge {
      padding: 0.18rem 0.55rem;
      font-size: 0.74rem;
      color: #e0f2fe;
      background: rgb(56 189 248 / 16%);
      border: 1px solid rgb(56 189 248 / 38%);
      border-radius: 999px;
      font-weight: 600;
      flex: 0 0 auto;
  }

  .icp-footer {
      position: relative;
      z-index: 1;
  }

  .modal-content {
      color: #dce8f5;
      background:
          radial-gradient(circle at 12% 8%, rgb(45 212 191 / 14%), transparent 38%),
          radial-gradient(circle at 88% 18%, rgb(56 189 248 / 14%), transparent 38%),
          #101824;
      border-color: var(--xk-modal-border);
      border-radius: var(--xk-modal-radius);
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 9%), var(--xk-modal-shadow);
  }

  @media (max-width: 768px) {
      .login-page-wrapper {
          background: #060a10;
      }

      .login-tech-grid {
          background-size: 28px 28px, 28px 28px, 28px 28px;
          opacity: 0.58;
      }

      .login-tech-aurora {
          filter: blur(56px);
          animation: none;
      }

      .login-container {
          padding: 2rem 1.45rem 2.2rem;
          width: 100%;
          max-width: 400px;
      }

      .input-field {
          font-size: 16px;
      }

      .guest-entry-btn:hover {
          transform: none;
      }
  }

  @media (prefers-reduced-motion: reduce) {
      .login-tech-aurora {
          animation: none;
      }
  }
</style>

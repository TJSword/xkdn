const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const source = fs.readFileSync(path.join(__dirname, 'login.vue'), 'utf8')
const start = source.indexOf('  const getErrorMessage =')
const end = source.indexOf('  // ======== 4.', start)
const js = ts.transpileModule(source.slice(start, end), {
  compilerOptions: { target: ts.ScriptTarget.ES2020 }
}).outputText

function setup(verification) {
  const messages = []
  const registrations = []
  const routes = []
  const modes = []
  const context = {
    verification,
    isSubmitting: { value: false },
    mode: { value: 'register' },
    route: { query: {} },
    formData: {
      phoneNumber: '13800000000', verificationCode: '123456',
      password: 'test-password', confirmPassword: 'test-password'
    },
    showMessage: message => messages.push(message),
    userStore: { register: async data => registrations.push(data) },
    router: { push: route => routes.push(route) },
    switchMode: mode => modes.push(mode),
    console: { log() {}, error() {} }
  }
  vm.createContext(context)
  vm.runInContext(js + '\nObject.assign(this, { handleRegister, handleSubmit, handleForgotPassword, getErrorMessage })', context)
  return { context, messages, registrations, routes, modes }
}

test('未获取验证码或缺少验证凭据时，提示获取验证码且不提交注册', async () => {
  for (const verification of [null, {}]) {
    const state = setup(verification)
    await state.context.handleRegister()
    assert.deepEqual(state.messages, ['请先获取验证码'])
    assert.equal(state.registrations.length, 0)
    assert.equal(state.routes.length, 0)
  }
})

test('未获取验证码时重置密码只提示获取验证码', async () => {
  const state = setup(null)
  state.context.mode.value = 'forgot'
  state.context.userStore.resetPassword = async () => assert.fail('不能请求重置')
  await state.context.handleSubmit()
  assert.deepEqual(state.messages, ['请先获取验证码'])
  assert.equal(state.context.isSubmitting.value, false)
})

test('登录、注册、重置密码处理中重复提交只请求一次，结束后允许重试', async () => {
  for (const [mode, method] of [['login', 'loginWithPassword'], ['register', 'register'], ['forgot', 'resetPassword']]) {
    const state = setup({ verification_id: 'test-id', is_user: false })
    state.context.mode.value = mode
    let calls = 0
    let reject
    state.context.userStore[method] = () => {
      calls++
      return new Promise((_, fail) => { reject = fail })
    }
    const first = state.context.handleSubmit()
    await state.context.handleSubmit()
    assert.equal(calls, 1)
    assert.equal(state.context.isSubmitting.value, true)
    reject(new Error('请求失败'))
    await first
    assert.equal(state.context.isSubmitting.value, false)
    const retry = state.context.handleSubmit()
    assert.equal(calls, 2)
    reject(new Error('请求失败'))
    await retry
  }
})

test('验证码错误和过期显示可操作的中文提示，其他错误保持原样', () => {
  const { context } = setup(null)
  for (const error of [
    { message: 'verification code does not match' },
    { code: 'invalid_verification_code' },
    { message: '验证码错误' }
  ]) {
    assert.match(context.getErrorMessage(error, '操作失败'), /^验证码不正确/)
  }
  assert.equal(context.getErrorMessage({ message: 'verification code expired' }, ''), '验证码已过期，请重新获取验证码。')
  assert.equal(context.getErrorMessage({ message: '网络异常' }, ''), '网络异常')
})

test('已获取验证码的已注册手机号仍提示返回登录', async () => {
  const state = setup({ verification_id: 'test-id', is_user: true })
  await state.context.handleRegister()
  assert.ok(state.messages.includes('该手机号已被注册，请直接登录或找回密码。'))
  assert.deepEqual(state.modes, ['login'])
  assert.equal(state.registrations.length, 0)
})

test('已获取验证码的新手机号继续提交验证码并在成功后跳转首页', async () => {
  const verification = { verification_id: 'test-id', is_user: false }
  const state = setup(verification)
  await state.context.handleRegister()
  assert.equal(state.registrations.length, 1)
  assert.equal(state.registrations[0].verification, verification)
  assert.equal(state.registrations[0].verificationCode, '123456')
  assert.equal(state.routes[0].name, 'home')
})

test('携带合法 redirect（如组合方案分享链接）注册成功后直接跳回目标页面', async () => {
  for (const target of ['/portfolio-analysis?share=test_token', '/portfolio-analysis?s=k8m3x9p']) {
    const verification = { verification_id: 'test-id', is_user: false }
    const state = setup(verification)
    state.context.route.query.redirect = target
    await state.context.handleRegister()
    assert.equal(state.registrations.length, 1)
    assert.equal(state.routes[0], target)
  }
})

test('登录页游客预览入口直达老何实盘，且策略全景不在游客入口中并需登录访问', () => {
  const expectedPublicPaths = [
    '/live-account',
    '/bond-market',
    '/etf-premium',
    '/lof',
    '/tools',
    '/about'
  ]
  const bannerSource = fs.readFileSync(path.join(__dirname, '../components/GuestAccessBanner.vue'), 'utf8')
  const routerSource = fs.readFileSync(path.join(__dirname, '../router/index.ts'), 'utf8')

  assert.ok(source.includes("'/live-account'"), 'login.vue 缺少游客预览直达入口: /live-account')
  assert.ok(!source.includes("'/strategy-watch'"), 'login.vue 不应包含 /strategy-watch 游客入口')
  assert.ok(!bannerSource.includes("'/strategy-watch'"), 'GuestAccessBanner.vue 不应包含 /strategy-watch')

  for (const routePath of expectedPublicPaths) {
    assert.ok(
      bannerSource.includes(`'${routePath}'`),
      `GuestAccessBanner.vue 缺少公开导航入口: ${routePath}`
    )
    const escapedPath = routePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const routeBlockRegex = new RegExp(`path:\\s*'${escapedPath}'[\\s\\S]*?requiresAuth:\\s*(true|false)`)
    const match = routerSource.match(routeBlockRegex)
    assert.ok(match, `router/index.ts 中未找到路由配置: ${routePath}`)
    assert.equal(match[1], 'false', `游客预览路由 ${routePath} 必须设置 requiresAuth: false`)
  }

  const strategyWatchMatch = routerSource.match(/path:\s*'\/strategy-watch'[\s\S]*?requiresAuth:\s*(true|false)/)
  assert.ok(strategyWatchMatch, 'router/index.ts 中未找到路由配置: /strategy-watch')
  assert.equal(strategyWatchMatch[1], 'true', '/strategy-watch 必须设置 requiresAuth: true')
})

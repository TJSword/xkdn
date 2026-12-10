const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const usersTabSource = fs.readFileSync(
  path.join(__dirname, '..', 'components', 'admin', 'AdminUsersTab.vue'),
  'utf8'
)
const formattersSource = fs.readFileSync(
  path.join(__dirname, '..', 'utils', 'adminFormatters.ts'),
  'utf8'
)

function loadAdminFormatters() {
  const js = ts.transpileModule(formattersSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText
  const mod = { exports: {} }
  vm.runInNewContext(js, { exports: mod.exports, module: mod })
  return mod.exports
}

test('较早的用户请求不能覆盖新筛选结果或结束新请求的加载状态', async () => {
  const pending = []
  const ref = value => ({ value })
  const context = {
    usersRequestId: 0,
    isLoading: ref(false),
    users: ref([]),
    totalUsers: ref(0),
    userSummary: ref({ total: 0, active: 0, expiringSoon: 0 }),
    searchPhone: ref(''),
    currentPage: ref(1),
    itemsPerPage: ref(10),
    onlyActive: ref(false),
    expiringSoon: ref(false),
    channelFilter: ref(''),
    subscriptionFilter: ref(''),
    sortOrder: ref('asc'),
    showMessage: () => {},
    callCloudFunction: () => new Promise((resolve, reject) => pending.push({ resolve, reject }))
  }
  vm.createContext(context)
  const start = usersTabSource.indexOf('const fetchUsers = () => {')
  const end = usersTabSource.indexOf('const resetUserFilters = () => {', start)
  assert.ok(start >= 0 && end > start)
  const fetchSource = usersTabSource.slice(start, end)
  assert.ok(fetchSource.includes('usersRequestId'))
  const js = ts.transpileModule(fetchSource, {
    compilerOptions: { target: ts.ScriptTarget.ES2020 }
  }).outputText
  vm.runInContext(js + '\nthis.fetchUsers = fetchUsers', context)
  context.fetchUsers()
  context.onlyActive.value = true
  context.fetchUsers()
  pending[0].resolve({ result: { success: true, data: { users: ['old'], total: 210 } } })
  await new Promise(setImmediate)
  assert.equal(context.isLoading.value, true)
  assert.equal(context.users.value.length, 0)
  pending[1].resolve({
    result: {
      success: true,
      data: { users: ['active'], total: 23, summary: { total: 210, active: 23, expiringSoon: 2 } }
    }
  })
  await new Promise(setImmediate)
  assert.equal(context.users.value[0], 'active')
  assert.equal(context.totalUsers.value, 23)
  assert.equal(context.userSummary.value.expiringSoon, 2)
  assert.equal(context.isLoading.value, false)
  context.fetchUsers()
  context.fetchUsers()
  pending[3].resolve({ result: { success: true, data: { users: ['latest'], total: 1 } } })
  await new Promise(setImmediate)
  pending[2].reject(new Error('旧请求失败'))
  await new Promise(setImmediate)
  assert.equal(context.users.value[0], 'latest')
})

test('切换筛选和每页条数时重置页码，只发起一次查询', () => {
  let callback
  let calls = 0
  const context = {
    onlyActive: {},
    expiringSoon: {},
    channelFilter: {},
    subscriptionFilter: {},
    itemsPerPage: {},
    currentPage: { value: 5 },
    watch: (_, handler) => {
      callback = handler
    },
    fetchUsers: () => {
      calls++
    }
  }
  const start = usersTabSource.indexOf(
    'watch([onlyActive, expiringSoon, channelFilter, subscriptionFilter, itemsPerPage]'
  )
  const end = usersTabSource.indexOf('watch(searchPhone', start)
  assert.ok(start >= 0 && end > start)
  vm.runInNewContext(usersTabSource.slice(start, end), context)
  callback()
  assert.equal(context.currentPage.value, 1)
  assert.equal(calls, 0) // 页码监听负责查询
  callback()
  assert.equal(calls, 1)
})

test('parseMembershipExpiry 与 computeAdjustedExpiryDate 兼容日期字符串和毫秒时间戳', () => {
  const { parseMembershipExpiry, computeAdjustedExpiryDate } = loadAdminFormatters()
  const now = new Date(2026, 11, 10, 10, 0, 0)

  const parsed = parseMembershipExpiry('2026-12-20 14:30')
  assert.equal(parsed.getFullYear(), 2026)
  assert.equal(parsed.getMonth(), 11)
  assert.equal(parsed.getDate(), 20)
  assert.equal(parsed.getHours(), 14)
  assert.equal(parsed.getMinutes(), 30)

  assert.equal(parseMembershipExpiry('未设置'), null)

  // 未到期用户从原到期日顺延
  assert.equal(computeAdjustedExpiryDate('2026-12-20 14:30', 30, null, now), '2027-01-19 14:30')
  // 已过期用户从当前时间起算
  assert.equal(computeAdjustedExpiryDate('2026-11-01 09:00', 30, null, now), '2027-01-09 10:00')
  // 未设置用户从当前时间起算
  assert.equal(computeAdjustedExpiryDate('未设置', 7, null, now), '2026-12-17 10:00')
  // 优先使用精确毫秒时间戳
  const futureMs = new Date(2026, 11, 15, 8, 15, 0).getTime()
  assert.equal(computeAdjustedExpiryDate('2026-12-01 00:00', 5, futureMs, now), '2026-12-20 08:15')
})

test('buildCsvContent 与 formatSubscriptionTagClass 输出合规格式', () => {
  const { buildCsvContent, formatSubscriptionTagClass } = loadAdminFormatters()
  const csv = buildCsvContent(
    ['排名', '名称', '备注'],
    [[1, '示例,股份', '包含"引号"']]
  )
  assert.ok(csv.startsWith('\uFEFF'))
  assert.equal(csv, '\uFEFF排名,名称,备注\r\n1,"示例,股份","包含""引号"""')
  assert.equal(formatSubscriptionTagClass('micro_cap'), 'subscription-tag-micro-cap')
  assert.equal(formatSubscriptionTagClass('nasdaq_rotation'), 'subscription-tag-nasdaq-rotation')
})

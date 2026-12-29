const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function transpileTs(filePath) {
  const source = fs.readFileSync(filePath, 'utf8')
  return ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText
}

function loadNotificationKey() {
  const optionsPath = path.resolve(__dirname, '../constants/notificationOptions.ts')
  const optionsModule = { exports: {} }
  vm.runInThisContext(
    `(function(module, exports) {\n${transpileTs(optionsPath)}\n})`,
    { filename: 'notificationOptions.ts' }
  )(optionsModule, optionsModule.exports)

  const keyPath = path.join(__dirname, 'notificationKey.ts')
  const keyModule = { exports: {} }
  const customRequire = id => {
    if (id === '@/constants/notificationOptions') return optionsModule.exports
    throw new Error(`Unexpected import: ${id}`)
  }
  vm.runInThisContext(
    `(function(module, exports, require) {\n${transpileTs(keyPath)}\n})`,
    { filename: 'notificationKey.ts' }
  )(keyModule, keyModule.exports, customRequire)

  return {
    ...keyModule.exports,
    options: optionsModule.exports
  }
}

const {
  extractBarkKey,
  extractWechatWebhookKey,
  validateNotificationKey,
  getNotificationSummary,
  options
} = loadNotificationKey()

test('extractBarkKey extracts key from full Bark URL and handles bare keys', () => {
  assert.deepEqual(extractBarkKey('https://api.day.app/AbCdEfGh1234/标题/内容?icon=1'), {
    key: 'AbCdEfGh1234',
    extractedFromUrl: true
  })
  assert.deepEqual(extractBarkKey('api.day.app/AbCdEfGh1234/测试'), {
    key: 'AbCdEfGh1234',
    extractedFromUrl: true
  })
  assert.deepEqual(extractBarkKey('AbCdEfGh1234'), {
    key: 'AbCdEfGh1234',
    extractedFromUrl: false
  })
  assert.deepEqual(extractBarkKey('/'), {
    key: '',
    extractedFromUrl: false
  })
})

test('extractWechatWebhookKey extracts key from full URL and query fragments', () => {
  const key = '693a91f6-7abc-4bc4-97a0-0ec2sifa5aaa'
  assert.deepEqual(
    extractWechatWebhookKey(`https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=${key}`),
    { key, extractedFromUrl: true }
  )
  assert.deepEqual(extractWechatWebhookKey(`key=${key}`), {
    key,
    extractedFromUrl: true
  })
  assert.deepEqual(extractWechatWebhookKey(key), {
    key,
    extractedFromUrl: false
  })
})

test('validateNotificationKey validates channel formats and allows empty input', () => {
  assert.equal(validateNotificationKey('bark', ''), '')
  assert.equal(validateNotificationKey('bark', 'AbCd1234'), '')
  assert.match(validateNotificationKey('bark', 'short'), /Bark ID 格式不正确/)

  assert.equal(validateNotificationKey('wechat', ''), '')
  assert.equal(validateNotificationKey('wechat', '693a91f6-7abc-4bc4-97a0-0ec2sifa5aaa'), '')
  assert.match(validateNotificationKey('wechat', 'bad-key'), /企业微信 ID 格式不正确/)
})

test('getNotificationSummary detects active, partial, and unconfigured states', () => {
  assert.deepEqual(getNotificationSummary(null), {
    channel: null,
    hasChannel: false,
    subscriptionCount: 0,
    isActive: false,
    isPartial: false
  })

  assert.deepEqual(
    getNotificationSummary({
      barkKey: 'AbCdEfGh1234',
      subscriptions: { momentum: true, lof_premium: true }
    }),
    {
      channel: 'bark',
      hasChannel: true,
      subscriptionCount: 2,
      isActive: true,
      isPartial: false
    }
  )

  assert.deepEqual(
    getNotificationSummary({
      wechatWebhookKey: '693a91f6-7abc-4bc4-97a0-0ec2sifa5aaa',
      subscriptions: {}
    }),
    {
      channel: 'wechat',
      hasChannel: true,
      subscriptionCount: 0,
      isActive: false,
      isPartial: true
    }
  )
})

test('notificationOptions exposes shortTrigger and consistent nasdaq example', () => {
  for (const item of options.NOTIFICATION_SUBSCRIPTION_OPTIONS) {
    assert.ok(item.shortTrigger && item.shortTrigger.length > 0)
  }
  const nasdaq = options.NOTIFICATION_SUBSCRIPTION_OPTIONS.find(
    item => item.key === 'nasdaq_rotation'
  )
  assert.match(nasdaq.example, /1\.25 个百分点/)
  const rights = options.NOTIFICATION_SUBSCRIPTION_OPTIONS.find(
    item => item.key === 'rights_strategy'
  )
  assert.match(rights.shortTrigger, /14:30 预提醒/)
  assert.match(rights.trigger, /14:30/)
})

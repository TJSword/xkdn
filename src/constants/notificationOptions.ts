export type NotificationSubscriptionKey =
  | 'convertible'
  | 'high_dividend'
  | 'rights_strategy'
  | 'momentum'
  | 'micro_cap'
  | 'lof_premium'
  | 'nasdaq_rotation'

export type NotificationSubscriptions = Record<NotificationSubscriptionKey, boolean>

export interface NotificationSubscriptionOption {
  key: NotificationSubscriptionKey
  label: string
  tagLabel: string
  trigger: string
  content: string
  example: string
}

export const NOTIFICATION_SUBSCRIPTION_OPTIONS: readonly NotificationSubscriptionOption[] = [
  {
    key: 'convertible',
    label: '可转债策略',
    tagLabel: '可转债',
    trigger: '交易日 14:40 自动计算排名后通知；不调仓也会通知。',
    content: '有调仓时包含卖出、买入以及当前持仓；无调仓时提示继续持有并展示当前持仓。',
    example: '今日无调仓操作，继续持有。当前持仓：XX转债(123456)、YY转债(113000)。'
  },
  {
    key: 'high_dividend',
    label: '高股息策略',
    tagLabel: '高股息',
    trigger: '每周第一个交易日 9:00 检查；仅在发生调仓时推送。',
    content: '计划执行时间、调出、调入及调仓后持仓；仓位止盈也属于调仓。',
    example: '计划于 2026-08-03 9:30 执行；调出 A 公司(600001)，调入 B 公司(600002)。'
  },
  {
    key: 'rights_strategy',
    label: '含权策略',
    tagLabel: '含权',
    trigger:
      '交易日 9:30，若当前持仓有股票当天到达股权登记日，发送下午 14:40 调仓预提醒；14:40 刷新后，仅有调入或调出时发送调仓通知。',
    content:
      '预提醒包含当天到达股权登记日的持仓及下午调仓时间；调仓通知包含交易日、卖出清单、买入清单及对应含权值。',
    example:
      '今日持仓中的 A公司(600000) 到达股权登记日，请于今天下午 14:40 查看调仓建议并及时调仓，具体调出、补位名单以届时更新为准。'
  },
  {
    key: 'momentum',
    label: '动量策略',
    tagLabel: '动量',
    trigger: '交易日 14:50 触发调仓；当动量标的切换时通知。',
    content: '卖出标的、买入标的、买入代码、近 20 日涨幅和调仓日期。',
    example: '卖出：中证1000价值ETF华夏；买入：纳指100ETF招商(159659)；近20日涨幅：6.23%。'
  },
  {
    key: 'micro_cap',
    label: '微盘股策略',
    tagLabel: '微盘股',
    trigger: '交易日 14:20 检查排名，数据更新完成后通知。',
    content: '提醒数据已更新，并附带更新时间。',
    example: '微盘股数据已更新，请及时查看最新持仓。更新时间：2026-06-15 14:20:08。'
  },
  {
    key: 'lof_premium',
    label: 'LOF 溢价',
    tagLabel: 'LOF溢价',
    trigger: '交易日 14:30，从实时 LOF 刷新结果里筛选符合条件的基金。',
    content: '名称、代码、限购金额、T-2/T-1/实时溢价率；条件为可申购、限购金额小于 1 万元、实时溢价率大于 0。',
    example: '华宝油气LOF(162411) 限购金额：5,000元；T-2:1.20% T-1:0.85% 实时:1.56%。'
  },
  {
    key: 'nasdaq_rotation',
    label: '纳指溢价轮动',
    tagLabel: '纳指轮动',
    trigger: '交易时段检查，当前参考持仓与最低溢价 ETF 的溢价率差超过 1 个百分点并发生参考切换时推送。初始化不推送。',
    content: '调出、调入 ETF 代码、溢价率差及参考更新时间；属于策略参考，非实际成交。',
    example: '参考持仓：513870 → 159941；溢价率差：0.60 个百分点。'
  }
] as const

export function createEmptySubscriptions(): NotificationSubscriptions {
  return {
    momentum: false,
    convertible: false,
    micro_cap: false,
    rights_strategy: false,
    lof_premium: false,
    high_dividend: false,
    nasdaq_rotation: false
  }
}

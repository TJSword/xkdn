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
  shortTrigger: string
  trigger: string
  content: string
  example: string
}

export const NOTIFICATION_SUBSCRIPTION_OPTIONS: readonly NotificationSubscriptionOption[] = [
  {
    key: 'convertible',
    label: '可转债策略',
    tagLabel: '可转债',
    shortTrigger: '交易日 14:40 · 每日推送',
    trigger: '交易日 14:40 自动计算排名后通知；不调仓也会通知。',
    content: '有调仓时包含卖出、买入以及当前持仓；无调仓时提示继续持有并展示当前持仓。',
    example: '今日无调仓操作，继续持有。当前持仓：XX转债(123456)、YY转债(113000)。'
  },
  {
    key: 'high_dividend',
    label: '高股息策略',
    tagLabel: '高股息',
    shortTrigger: '每周首交易日 9:00 · 调仓推送',
    trigger: '每周第一个交易日 9:00 检查；仅在发生调仓时推送。',
    content: '计划执行时间、调出、调入及调仓后持仓；仓位止盈也属于调仓。',
    example: '计划于 2026-08-03 9:30 执行；调出 A 公司(600001)，调入 B 公司(600002)。'
  },
  {
    key: 'rights_strategy',
    label: '含权策略',
    tagLabel: '含权',
    shortTrigger: '14:30 预提醒 / 14:50 调仓推送',
    trigger:
      '交易日 14:30 若持仓到达股权登记日、触发持有期风控或存在暂缓买入重排，先发尾盘调仓预提醒；交易日 14:50 按最新综合排名刷新后，有调入、调出或涨停暂缓买入时发送正式通知。',
    content:
      '预提醒说明触发事项与下午查看时间；正式通知包含交易日、卖出/买入清单、含权参考值及涨停暂缓买入顺延说明。',
    example:
      '交易日：2026-12-11，今日持仓中的 XX股份(600001) 到达股权登记日，请于今天下午 14:50 查看含权策略调仓建议；正式通知含卖出、买入及含权参考明细。'
  },
  {
    key: 'momentum',
    label: '动量策略',
    tagLabel: '动量',
    shortTrigger: '14:30 预警 / 14:50 确认',
    trigger:
      '交易日 14:30 若接近或触发模型调仓条件先发预警；14:50 正式确认，触发调仓时推送通知，未满足则推送预警解除。',
    content:
      '预警包含当前市场状态、原持仓与拟调整目标；正式调仓包含调出标的、目标持仓及建议权重、调仓日期（候选变化时会注明）。',
    example: '市场状态：高波防御（持2只）；调出：无；目标持仓：XX风格ETF(159XXX) · 60.0%、YY风格ETF(562XXX) · 40.0%。'
  },
  {
    key: 'micro_cap',
    label: '微盘股策略',
    tagLabel: '微盘股',
    shortTrigger: '交易日 14:20 · 每日推送',
    trigger: '交易日 14:20 检查排名，计算完成后推送；无调仓也会通知。',
    content: '有调仓时列出轮入与轮出明细；无调仓时提示今日无调仓并附带交易日。',
    example: '今日出现调仓。交易日：2026-07-30；轮入：新股票(000001)；轮出：旧股票(600003)。'
  },
  {
    key: 'lof_premium',
    label: 'LOF 溢价',
    tagLabel: 'LOF溢价',
    shortTrigger: '交易日 14:30 · 条件筛选',
    trigger: '交易日 14:30，从实时 LOF 刷新结果里筛选符合条件的基金。',
    content: '名称、代码、限购金额、T-2/T-1/实时溢价率；条件为可申购、限购金额小于 1 万元、实时溢价率大于 0。',
    example: '华宝油气LOF(162411) 限购金额：5,000元；T-2:1.20% T-1:0.85% 实时:1.56%。'
  },
  {
    key: 'nasdaq_rotation',
    label: '纳指溢价轮动',
    tagLabel: '纳指轮动',
    shortTrigger: '交易时段 · 溢价差 > 1% 切换',
    trigger: '交易时段检查，当前参考持仓与最低溢价 ETF 的溢价率差超过 1 个百分点并发生参考切换时推送。初始化不推送。',
    content: '调出、调入 ETF 代码、溢价率差及参考更新时间；属于策略参考，非实际成交。',
    example: '参考调出：纳指ETF (513870)，参考调入：纳指ETF (159941)；溢价率差：1.25 个百分点（严格超过 1 个百分点触发）。'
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

export type StrategyKind = 'core' | 'watch'

export type CorrelationPreset =
  | '近1个月'
  | '近6个月'
  | '近1年'
  | '近3年'
  | '近5年'
  | '近10年'
  | '全部'

export type DetailChartPeriod = 'day' | 'month' | 'ytd' | '1y' | '3y' | '5y' | 'all'

export interface DetailChartPeriodOption {
  key: DetailChartPeriod
  label: string
}

export interface DetailPeriodSeries {
  period: DetailChartPeriod
  label: string
  rangeText: string
  labels: string[]
  values: Array<number | null>
  hasData: boolean
  periodReturn: number | null
  low: number | null
  high: number | null
  maxDrawdown: number | null
}

export type HoldingExtraMetric = 'marketCap' | 'turnoverAmount' | 'dividendYield'

export interface WatchRebalanceTradeItem {
  code: string
  name: string
}

export interface WatchRebalanceInfo {
  tradeDate: string
  rebalanceTime: string
  phase: 'before-rebalance' | 'after-rebalance'
  updatedMinute?: string
  sold: WatchRebalanceTradeItem[]
  bought: WatchRebalanceTradeItem[]
  totalTurnoverPct: number | null
  slippageCostPct: number | null
  isWeeklyStrategy: boolean
}

export interface WatchHoldingItem {
  code: string
  fullCode?: string
  name: string
  weight: number
  currentPrice: number | null
  todayReturn: number | null
  totalMarketCap: number | null
  turnoverAmount: number | null
  dividendYield: number | null
  takeProfitTriggered?: boolean
  takeProfitTime?: string
}

export interface WatchStrategyIntro {
  positioning: string
  rulePills: string[]
  profileSummary: string
  coreIdeas: Array<{ title: string; detail: string }>
  benchmark?: string
  factorGroups?: Array<{ group: string; summary: string }>
  universe: string
  exclusions: string[]
  tradingRules: Array<{ label: string; value: string; note: string }>
  riskNotes: string[]
}

export interface WatchStrategyMeta {
  id: string
  name: string
  shortName: string
  color: string
  tag: string
  description: string
  staticSeedUrl: string
  ruleSummary: string
  rebalanceTime: string
  slippageRate: number
  takeProfitRate: number
  holdCount: number
  holdThreshold: number
  holdingExtraMetric?: HoldingExtraMetric
  rebalanceSchedule?: 'daily' | 'weekly'
  intro?: WatchStrategyIntro
}

export interface WatchStrategyView {
  id: string
  kind: StrategyKind
  name: string
  shortName: string
  color: string
  tag: string
  description: string
  ruleSummary?: string
  holdingExtraMetric?: HoldingExtraMetric
  rebalanceSchedule?: 'daily' | 'weekly'
  rebalanceInfo?: WatchRebalanceInfo | null
  intro?: WatchStrategyIntro
  intradayTimes: string[]
  intradayReturns: number[]
  todayReturn: number | null
  intradayLow: number | null
  intradayHigh: number | null
  monthReturn: number | null
  yearReturn: number | null
  oneYearReturn: number | null
  currentDrawdown: number | null
  isNewHigh: boolean | null
  navDates: string[]
  navValues: number[]
  dailyReturnMap: Record<string, number>
  updatedAt?: string
  updatedDate?: string
  latestDate?: string
  isRealData: boolean
  isHistoryLoaded: boolean
  isRealtimeLoaded: boolean
  isDisciplineCash?: boolean
  holdings: WatchHoldingItem[]
  hasLiveHoldingQuotes: boolean
}

export const REALTIME_KEY_TO_STRATEGY_ID: Record<string, string> = {
  allWeather: 'all-weather',
  bond: 'convertible',
  highDividend: 'high-dividend',
  rights: 'rights',
  momentum: 'momentum',
  microCap: 'microcap'
}

export const PORTFOLIO_ID_TO_STRATEGY_ID: Record<string, string> = {
  all_weather: 'all-weather',
  bonds: 'convertible',
  high_dividend: 'high-dividend',
  rights_strategy: 'rights',
  momentum: 'momentum',
  micro_cap: 'microcap'
}

export const CORE_PORTFOLIO_STRATEGY_IDS = [
  'all_weather',
  'bonds',
  'high_dividend',
  'rights_strategy',
  'momentum',
  'micro_cap'
]

// 可扩展观察池注册表（后续新增第 2、3 个策略只需追加配置项）
export const WATCH_STRATEGY_REGISTRY: WatchStrategyMeta[] = [
  {
    id: 'xinghe',
    name: '小盘价值',
    shortName: '小盘价值',
    color: '#c084fc',
    tag: '多因子选股',
    description: '面向沪深主板及创业板的中小盘多因子策略，结合价值安全垫、财务质量与低波特征筛选 10 只等权组合，按排名缓冲阈值控制换手。',
    staticSeedUrl: '/static/xingheStrategyData.json',
    ruleSummary: '10只等权 · 14:50换仓 · 阈值3 · 9%止盈 · 单边千一',
    rebalanceTime: '14:50',
    slippageRate: 0.001,
    takeProfitRate: 0.09,
    holdCount: 10,
    holdThreshold: 3,
    holdingExtraMetric: 'marketCap',
    rebalanceSchedule: 'daily',
    intro: {
      positioning: '面向 A 股中小盘的“深度价值 + 现金流安全垫 + 景气/筹码共振 + 9% 盘中脉冲止盈”多因子量化策略。',
      rulePills: ['沪深主板 + 创业板', '10 只等权', '每个交易日 14:50 调仓', '缓冲阈值 3', '单日 +9% 盘中止盈', '不设硬止损'],
      profileSummary: '典型持股并非微盘壳股：总市值中位数约 22~29 亿元，扣商誉 PB 约 1.1~1.2 倍，股息率约 3%~5%，分散于公用基础设施、制造业、化工医药、检测服务与消费等实体行业。',
      coreIdeas: [
        {
          title: '买得便宜且有安全垫',
          detail: '重点关注资产估值偏低、现金流充沛且具备持续回报能力的标的，从估值源头锁定下行保护。'
        },
        {
          title: '严防财务暴雷',
          detail: '偏爱财务杠杆克制、资产结构扎实、盈利含金量高的企业，回避高负债扩张与潜在减值隐患。'
        },
        {
          title: '基本面改善与筹码共识',
          detail: '结合订单与回款等经营改善迹象，以及核心股东持股意愿和筹码变化，筛选基本面与资金形成共振的公司。'
        },
        {
          title: '低波蓄势，拒绝追高',
          detail: '综合交投热度、波动收敛度与短期走势特征，在关注度不高、股价平稳蓄势阶段低吸介入。'
        },
        {
          title: '9% 盘中脉冲止盈',
          detail: '低波深度价值股盘中突发拉升后容易冲高回落，单日涨幅触及 +9.0% 自动止盈锁定盈利且当日不再回买，配合每个交易日 14:50 缓冲调仓节奏兼顾弹性与换手。'
        }
      ],
      universe: '沪深主板 + 创业板',
      benchmark: '沪深 300（1B0300.SH）',
      factorGroups: [
        {
          group: '估值与安全垫',
          summary: '结合中小市值弹性、资产安全边际、现金流与分红回报，从估值源头锁定下行保护。'
        },
        {
          group: '景气边际改善',
          summary: '跟踪订单预收、回款质量与盈利能力的边际变化，捕捉基本面向上拐点。'
        },
        {
          group: '筹码与股东共识',
          summary: '综合大股东持股意愿与筹码集中趋势，优先选择机构与产业资本认可度较高的标的。'
        },
        {
          group: '低波微结构',
          summary: '关注交投沉淀、振幅收敛与温和走势特征，避开情绪过热和短线追高标的。'
        },
        {
          group: '财务质量与排雷',
          summary: '重点约束杠杆水平、资产减值隐患与盈利含金量，防范潜在基本面风险。'
        }
      ],
      exclusions: [
        'ST 及 *ST 警示股',
        '退市整理期标的',
        '扣非净利润（TTM）或市盈率（TTM）为负的亏损股',
        '收盘价低于 2 元的低价股',
        '上市不足 120 个自然日的次新股',
        '当日涨停或跌停的不可交易标的'
      ],
      tradingRules: [
        { label: '持股数量', value: '10 只', note: '等权配置，单票目标权重约 10%' },
        { label: '调仓周期', value: '每个交易日 14:50', note: '按综合排名触发调仓，单边千一费用口径' },
        { label: '换仓缓冲阈值', value: '3', note: '现有持仓保持在前 13 名内继续持有，跌出前 13 名才轮出' },
        { label: '盘中止盈', value: '单日 +9.0%', note: '当日涨幅触及 +9.0% 自动止盈锁入现金，当日不再回买' },
        { label: '止损设置', value: '不设硬止损', note: '依靠估值安全垫、基本面排雷与调仓轮出动态控险' }
      ],
      riskNotes: [
        '风格回撤风险：整体偏中小盘价值风格，在市场极端大小盘流动性挤兑期仍可能出现阶段性较大回撤，需坚持规则执行。',
        '执行差异：实盘遇到一字涨停、快速封板或盘口滑点时，实际成交价与理论 +9.0% 止盈价可能存在差异，建议配合券商日涨幅条件单或程序化工具执行。',
        '资金容量参考：结合典型持仓日成交额分布，单账户 300 万元以内交易冲击较小；偏大资金建议分批拆单执行。'
      ]
    }
  },
  {
    id: 'beixing',
    name: '北证小盘',
    shortName: '北证小盘',
    color: '#34d399',
    tag: '北交所多因子',
    description: '面向北交所标的的多因子量化策略，综合小市值估值、盈利质量、景气改善、筹码集中与低位换手结构，持有 10 只等权组合。',
    staticSeedUrl: '/static/beixingStrategyData.json',
    ruleSummary: '北交所 · 10只等权 · 每日14:50换仓 · 阈值3 · 28%止盈 · 单边千一',
    rebalanceTime: '14:50',
    slippageRate: 0.001,
    takeProfitRate: 0.28,
    holdCount: 10,
    holdThreshold: 3,
    holdingExtraMetric: 'turnoverAmount',
    rebalanceSchedule: 'daily',
    intro: {
      positioning: '面向北交所标的的“小市值估值 + 盈利质量 + 景气改善 + 28% 盘中脉冲止盈”多因子量化策略。',
      rulePills: ['北交所标的池', '10 只等权', '每个交易日 14:50 调仓', '缓冲阈值 3', '单日 +28% 盘中止盈', '单边千一费用'],
      profileSummary: '覆盖北交所全市场并过滤亏损、低价、次新与涨跌停标的，从多维度基本面与交易结构综合打分，等权分散持有 10 只标的。',
      coreIdeas: [
        {
          title: '小市值与估值安全垫',
          detail: '兼顾市值弹性与估值性价比，优先选择相对便宜且具备修复空间的北交所标的。'
        },
        {
          title: '盈利质量与财务排雷',
          detail: '强调主业盈利纯度与现金流印证，回避账面利润虚高或资产质量存疑的企业。'
        },
        {
          title: '基本面改善与筹码共识',
          detail: '跟踪盈利能力与经营利润率的边际改善，结合核心股东持股稳定性与筹码收敛确认共识。'
        },
        {
          title: '低位温和换手结构',
          detail: '偏好低关注度、换手平稳且处于相对低位区间的标的，控制短线追高风险。'
        },
        {
          title: '28% 盘中脉冲止盈',
          detail: '北交所涨跌幅上限为 30%，持仓股单日涨幅触及 +28.0% 自动止盈锁入现金且当日不再回买，在逼近涨停前留出 2% 成交缓冲带，避免冲高回落。'
        }
      ],
      universe: '北交所',
      benchmark: '北证 50（899050.BJ）',
      factorGroups: [
        {
          group: '小市值与估值安全垫',
          summary: '兼顾市值弹性与资产估值性价比，筛选相对便宜且具备修复空间的北交所标的。'
        },
        {
          group: '低位温和换手',
          summary: '偏好关注度偏低、换手平稳且处于相对低位区间的标的，控制短线追高风险。'
        },
        {
          group: '盈利质量与财务排雷',
          summary: '强调主业盈利纯度与现金流印证，回避账面利润虚高或资产质量存疑的公司。'
        },
        {
          group: '景气边际改善',
          summary: '捕捉盈利能力与经营利润率出现同比改善的标的，增强组合基本面支撑。'
        },
        {
          group: '筹码集中度',
          summary: '结合核心股东持股稳定性与筹码收敛趋势，辅助确认资金共识。'
        }
      ],
      exclusions: [
        'ST 及 *ST 警示股',
        '退市整理期标的',
        '归母扣非净利润（TTM）或市盈率（TTM）为负',
        '收盘价低于 2 元',
        '上市自然日不足 120 天',
        '当日涨停或跌停标的'
      ],
      tradingRules: [
        { label: '持股数量', value: '10 只', note: '等权配置，单票目标权重约 10%' },
        { label: '调仓周期', value: '每个交易日 14:50', note: '按综合排名触发调仓，单边千一费用口径' },
        { label: '换仓缓冲阈值', value: '3', note: '现有持仓保持在前 13 名内继续持有，跌出前 13 名才轮出' },
        { label: '盘中止盈', value: '单日 +28.0%', note: '当日涨幅触及 +28.0% 自动止盈锁入现金，当日不再回买（距 30% 涨停留 2% 缓冲）' },
        { label: '止损设置', value: '不设硬止损', note: '依靠基本面排雷与组合等权分散动态控险' }
      ],
      riskNotes: [
        '北交所波动与流动性风险：北交所个股日内涨跌幅上限为 30%，部分标的成交相对清淡，实盘可能出现更大波动与盘口冲击成本。',
        '止盈执行差异：实盘遇到快速封板、一字涨停或盘口滑点时，实际成交价与理论 +28.0% 止盈价可能存在差异，建议配合券商日涨幅条件单或程序化工具执行。',
        '交易权限要求：参与北交所证券交易需满足相应适当性条件并开通北交所交易权限。',
        '仅作策略思路与规则观察记录，不构成任何具体证券买卖或投资建议。'
      ]
    }
  },
  {
    id: 'hongxing',
    name: '红利轮动',
    shortName: '红利轮动',
    color: '#f87171',
    tag: '主板红利质量',
    description: '面向沪深主板高股息标的的红利多因子策略，围绕股息稳定性、现金流分红覆盖与低负债筛选 10 只等权组合，每周首个交易日调仓并配置 9% 盘中止盈。',
    staticSeedUrl: '/static/hongxingStrategyData.json',
    ruleSummary: '沪深主板 · 10只等权 · 每周首日14:50换仓 · 阈值3 · 9%止盈 · 单边千一',
    rebalanceTime: '14:50',
    slippageRate: 0.001,
    takeProfitRate: 0.09,
    holdCount: 10,
    holdThreshold: 3,
    holdingExtraMetric: 'dividendYield',
    rebalanceSchedule: 'weekly',
    intro: {
      positioning: '面向沪深主板高股息标的的“稳健红利 + 现金流分红覆盖 + 低负债安全垫 + 9% 盘中脉冲止盈”多因子量化策略。',
      rulePills: ['沪深主板', '10 只等权', '每周首个交易日 14:50 调仓', '缓冲阈值 3', '单日 +9% 盘中止盈', '不设硬止损'],
      profileSummary: '剔除无分红、亏损、低价、次新及涨跌停标的，聚焦具备持续现金分红能力、低杠杆且筹码稳定的沪深主板红利质量股，等权持有 10 只。',
      coreIdeas: [
        {
          title: '高股息与分红稳定性',
          detail: '聚焦股息回报突出且分红持续稳定的主板标的，注重收益来源的可预期性。'
        },
        {
          title: '现金流造血与分红覆盖',
          detail: '结合经营现金流对分红的覆盖能力与回款表现，确保高分红有真实经营现金流支撑。'
        },
        {
          title: '低估值与财务排雷',
          detail: '偏好低杠杆、资产结构扎实、估值具备安全垫的企业，过滤高负债与潜在风险隐患。'
        },
        {
          title: '先行景气、筹码与低波',
          detail: '辅助结合经营景气变化、筹码收敛与温和波动特征，提升轮动稳定性。'
        },
        {
          title: '9% 盘中脉冲止盈',
          detail: '主板高股息标的突发大涨后易回落，单日涨幅触及 +9.0% 自动止盈锁入现金且当日不再回买（距 10% 涨停留 1% 成交缓冲带），配合周度调仓控制换手。'
        }
      ],
      universe: '沪深主板',
      benchmark: '中证红利（000922.SH）',
      factorGroups: [
        {
          group: '高股息与稳定分红',
          summary: '筛选股息回报突出且分红表现持续稳定的主板标的，注重收益可预期性。'
        },
        {
          group: '现金流造血与分红覆盖',
          summary: '验证经营现金流对分红的真实覆盖与回款能力，剔除缺乏现金支撑的高息陷阱。'
        },
        {
          group: '低负债与财务排雷',
          summary: '偏好低杠杆、资产结构扎实、估值具安全垫的企业，增强防御属性。'
        },
        {
          group: '景气、筹码与低波',
          summary: '辅助结合经营景气变化、筹码收敛与温和波动特征，提升轮动稳定性。'
        }
      ],
      exclusions: [
        'ST 及 *ST 警示股',
        '退市整理期标的',
        '收盘价低于 2 元',
        '上市自然日不足 120 天',
        '当日涨停或跌停标的',
        '归母扣非净利润（TTM）或市盈率（TTM）为负',
        '股息率小于等于 0',
        '股息率为空值'
      ],
      tradingRules: [
        { label: '持股数量', value: '10 只', note: '等权配置，单票目标权重约 10%' },
        { label: '调仓周期', value: '每周首个交易日 14:50', note: '正常为周一，节后顺延至当周首个交易日，单边千一费用口径' },
        { label: '换仓缓冲阈值', value: '3', note: '现有持仓保持在前 13 名内继续持有，跌出前 13 名才轮出' },
        { label: '盘中止盈', value: '单日 +9.0%', note: '当日涨幅触及 +9.0% 自动止盈锁入现金，当日不再回买' },
        { label: '止损设置', value: '不设硬止损', note: '依靠股息与现金流安全垫、财务排雷与调仓轮出动态控险' }
      ],
      riskNotes: [
        '红利风格与分红变动风险：若成分股削减分红、业绩下滑或市场风格剧烈切换，组合可能出现阶段性回撤。',
        '止盈执行差异：实盘遇到快速封板、一字涨停或盘口滑点时，实际成交价与理论 +9.0% 止盈价可能存在差异，建议配合券商日涨幅条件单或程序化工具执行。',
        '仅作策略思路与规则观察记录，不构成任何具体证券买卖或投资建议。'
      ]
    }
  }
]

export const DETAIL_CHART_PERIODS: DetailChartPeriodOption[] = [
  { key: 'day', label: '当日' },
  { key: 'month', label: '本月' },
  { key: 'ytd', label: '当年' },
  { key: '1y', label: '近1年' },
  { key: '3y', label: '近3年' },
  { key: '5y', label: '近5年' },
  { key: 'all', label: '全部' }
]

export const CORRELATION_PRESETS: CorrelationPreset[] = [
  '近1个月',
  '近6个月',
  '近1年',
  '近3年',
  '近5年',
  '近10年',
  '全部'
]

export type CorrelationFrequency = 'daily' | 'weekly' | 'monthly'

export const CORRELATION_FREQUENCIES: Array<{
  key: CorrelationFrequency
  label: string
  unit: string
}> = [
  { key: 'daily', label: '日度', unit: '个交易日' },
  { key: 'weekly', label: '周度', unit: '周' },
  { key: 'monthly', label: '月度', unit: '个月' }
]

function round(value: number, digits = 2): number {
  const factor = 10 ** digits
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function buildTimeline(stepMinutes: number): string[] {
  const points: string[] = []
  const appendSession = (startMin: number, endMin: number) => {
    for (let m = startMin; m <= endMin; m += stepMinutes) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0')
      const mm = String(m % 60).padStart(2, '0')
      points.push(`${hh}:${mm}`)
    }
  }
  appendSession(9 * 60 + 30, 11 * 60 + 30)
  appendSession(13 * 60, 15 * 60)
  return points
}

export const FULL_MINUTE_TIMELINE = buildTimeline(1)

const MORNING_START_MINUTE = 9 * 60 + 30
const MORNING_END_MINUTE = 11 * 60 + 30
const AFTERNOON_START_MINUTE = 13 * 60
const TRADING_MINUTES_PER_DAY = 240

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function parseTradingMinute(time?: string): number | null {
  if (!time) return null
  const match = time.match(/^(\d{1,2}):(\d{2})/)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  return hours * 60 + minutes
}

export function getTradingProgress(time?: string, fallbackIndex = 0, fallbackTotal = 1): number {
  const minute = parseTradingMinute(time)
  if (minute === null) {
    return fallbackTotal <= 1 ? 0 : fallbackIndex / (fallbackTotal - 1)
  }
  if (minute <= MORNING_END_MINUTE) {
    return clampNumber((minute - MORNING_START_MINUTE) / TRADING_MINUTES_PER_DAY, 0, 0.5)
  }
  if (minute < AFTERNOON_START_MINUTE) return 0.5
  return clampNumber(
    (MORNING_END_MINUTE - MORNING_START_MINUTE + minute - AFTERNOON_START_MINUTE) / TRADING_MINUTES_PER_DAY,
    0.5,
    1
  )
}

function getDateSliceStartIndexInList(dates: string[], startDate: string): number {
  for (let i = 0; i < dates.length; i += 1) {
    if (dates[i] >= startDate) return i
  }
  return 0
}

function buildDailyReturnMapFromNav(dates: string[], navs: number[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (let i = 1; i < Math.min(dates.length, navs.length); i += 1) {
    const prev = navs[i - 1]
    const curr = navs[i]
    if (prev > 0 && Number.isFinite(prev) && Number.isFinite(curr)) {
      map[dates[i]] = round((curr / prev - 1) * 100, 4)
    }
  }
  return map
}

function subtractDate(dateStr: string, years: number, months = 0): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const targetMonthIdx = m - 1 - months
  const targetYear = y - years + Math.floor(targetMonthIdx / 12)
  const normalizedMonthIdx = ((targetMonthIdx % 12) + 12) % 12
  const maxDay = new Date(Date.UTC(targetYear, normalizedMonthIdx + 1, 0)).getUTCDate()
  return `${String(targetYear).padStart(4, '0')}-${String(normalizedMonthIdx + 1).padStart(2, '0')}-${String(Math.min(d, maxDay)).padStart(2, '0')}`
}

function clampDate(value: string, minDate: string, maxDate: string): string {
  if (!value || value < minDate) return minDate
  if (value > maxDate) return maxDate
  return value
}

function computeNavSummaryMetrics(navDates: string[], navValues: number[]): {
  monthReturn: number | null
  yearReturn: number | null
  oneYearReturn: number | null
  currentDrawdown: number | null
  isNewHigh: boolean | null
} {
  if (navDates.length < 2 || navValues.length < 2) {
    return {
      monthReturn: null,
      yearReturn: null,
      oneYearReturn: null,
      currentDrawdown: null,
      isNewHigh: null
    }
  }
  const latestDate = navDates[navDates.length - 1]
  const latestVal = navValues[navValues.length - 1]
  const calcSince = (startDate: string): number | null => {
    const firstIdx = getDateSliceStartIndexInList(navDates, startDate)
    const baseIdx = firstIdx > 0 ? firstIdx - 1 : firstIdx
    const baseVal = navValues[baseIdx]
    if (!baseVal || baseVal <= 0 || !Number.isFinite(latestVal)) return null
    return round((latestVal / baseVal - 1) * 100, 2)
  }

  let peak = navValues[0]
  for (let i = 1; i < navValues.length; i += 1) {
    if (navValues[i] > peak) peak = navValues[i]
  }
  const isNewHigh = peak > 0 && latestVal >= peak * (1 - 1e-10)
  const currentDrawdown = peak > 0 ? (isNewHigh ? 0 : round((latestVal / peak - 1) * 100, 2)) : null

  return {
    monthReturn: calcSince(`${latestDate.slice(0, 7)}-01`),
    yearReturn: calcSince(`${latestDate.slice(0, 4)}-01-01`),
    oneYearReturn: calcSince(clampDate(subtractDate(latestDate, 1), navDates[0], latestDate)),
    currentDrawdown,
    isNewHigh
  }
}

function createEmptyStrategy(partial: {
  id: string
  kind: StrategyKind
  name: string
  shortName: string
  color: string
  tag: string
  description: string
  ruleSummary?: string
  holdingExtraMetric?: HoldingExtraMetric
  rebalanceSchedule?: 'daily' | 'weekly'
  intro?: WatchStrategyIntro
}): WatchStrategyView {
  return {
    ...partial,
    rebalanceInfo: null,
    intradayTimes: [],
    intradayReturns: [],
    todayReturn: null,
    intradayLow: null,
    intradayHigh: null,
    monthReturn: null,
    yearReturn: null,
    oneYearReturn: null,
    currentDrawdown: null,
    isNewHigh: null,
    navDates: [],
    navValues: [],
    dailyReturnMap: {},
    isRealData: false,
    isHistoryLoaded: false,
    isRealtimeLoaded: false,
    isDisciplineCash: false,
    holdings: [],
    hasLiveHoldingQuotes: false
  }
}

export function createInitialStrategies(): WatchStrategyView[] {
  const coreSkeletons: WatchStrategyView[] = [
    createEmptyStrategy({
      id: 'all-weather',
      kind: 'core',
      name: '全天候策略',
      shortName: '全天候',
      color: '#5ca8d8',
      tag: '多资产配置',
      description: '股票、国债与黄金 ETF 多资产均衡配置，平滑单一市场周期波动。'
    }),
    createEmptyStrategy({
      id: 'convertible',
      kind: 'core',
      name: '可转债策略',
      shortName: '可转债',
      color: '#a6b6c6',
      tag: '转债轮动',
      description: '10 只低溢价/双低多因子转债等张持有，兼顾债底防御与弹性修复。'
    }),
    createEmptyStrategy({
      id: 'high-dividend',
      kind: 'core',
      name: '高股息策略',
      shortName: '高股息',
      color: '#5bb8ad',
      tag: '红利质量',
      description: '质量筛选后按股息率排名选出 5 只高息个股，注重现金流与回撤控制。'
    }),
    createEmptyStrategy({
      id: 'rights',
      kind: 'core',
      name: '含权策略',
      shortName: '含权',
      color: '#8f97d8',
      tag: '事件驱动',
      description: '围绕拟发行可转债正股进行进度筛选与含权综合排序，把握事件弹性。'
    }),
    createEmptyStrategy({
      id: 'momentum',
      kind: 'core',
      name: '动量策略',
      shortName: '动量',
      color: '#d99262',
      tag: '跨资产动量',
      description: '在 A 股风格、境外指数与黄金 ETF 之间按波动与动量信号自适应切换。'
    }),
    createEmptyStrategy({
      id: 'microcap',
      kind: 'core',
      name: '微盘股策略',
      shortName: '微盘股',
      color: '#d9c06c',
      tag: '小市值轮动',
      description: '每日排名加缓冲持有 10 只小市值股票，高弹性但需直面流动性波动。'
    })
  ]

  const watchSkeletons: WatchStrategyView[] = WATCH_STRATEGY_REGISTRY.map(meta =>
    createEmptyStrategy({
      id: meta.id,
      kind: 'watch',
      name: meta.name,
      shortName: meta.shortName,
      color: meta.color,
      tag: meta.tag,
      description: meta.description,
      ruleSummary: meta.ruleSummary,
      holdingExtraMetric: meta.holdingExtraMetric,
      rebalanceSchedule: meta.rebalanceSchedule,
      intro: meta.intro
    })
  )

  return [...coreSkeletons, ...watchSkeletons]
}

function getMinuteValueFromTime(value?: string): number | null {
  const match = String(value || '').match(/(\d{1,2}):(\d{2})/)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  return Number.isFinite(hour) && Number.isFinite(minute) ? hour * 60 + minute : null
}

function normalizeDisplayMinute(value?: string): string {
  const match = String(value || '').match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\b/)
  if (!match) return ''
  const text = `${match[1].padStart(2, '0')}:${match[2]}`
  return text.startsWith('15:') ? '15:00' : text
}

function extractPayloadDate(payload: any): string {
  const dateValue = payload?.tradeDate || payload?.updatedAt || payload?.updatedMinute || payload?.baseDate
  const match = String(dateValue || '').match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  return match ? `${match[1]}-${match[2]}-${match[3]}` : ''
}

function toPercentFromDecimal(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? round(num * 100, 2) : null
}

function mergeTodayPointIntoHistory(
  navDates: string[],
  navValues: number[],
  updatedDate: string | undefined,
  todayReturn: number | null
): { navDates: string[]; navValues: number[] } {
  if (
    navDates.length < 2 ||
    !updatedDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(updatedDate) ||
    updatedDate <= navDates[navDates.length - 1] ||
    todayReturn === null ||
    !Number.isFinite(todayReturn)
  ) {
    return { navDates, navValues }
  }
  const lastNav = navValues[navValues.length - 1]
  return {
    navDates: [...navDates, updatedDate],
    navValues: [...navValues, round(lastNav * (1 + todayReturn / 100), 6)]
  }
}

export function applyCoreRealtimePayload(
  strategy: WatchStrategyView,
  payload: any
): WatchStrategyView {
  if (!payload || typeof payload !== 'object') return strategy

  const updatedDate = extractPayloadDate(payload) || strategy.updatedDate
  const monthReturn = toPercentFromDecimal(payload.monthReturn)
  const yearReturn = toPercentFromDecimal(payload.yearReturn)
  const showDisciplineCash = strategy.id === 'microcap' && payload.disciplineCash === true

  if (showDisciplineCash) {
    return {
      ...strategy,
      todayReturn: 0,
      intradayTimes: ['09:30', '15:00'],
      intradayReturns: [0, 0],
      intradayLow: 0,
      intradayHigh: 0,
      monthReturn: monthReturn ?? strategy.monthReturn,
      yearReturn: yearReturn ?? strategy.yearReturn,
      updatedAt: '纪律空仓',
      updatedDate,
      isRealData: true,
      isRealtimeLoaded: true,
      isDisciplineCash: true
    }
  }

  const updatedMinute = normalizeDisplayMinute(payload.updatedAt || payload.updatedMinute)
  const payloadMinuteVal = getMinuteValueFromTime(updatedMinute)
  const dailyReturnDecimal = Number(payload.dailyReturn)
  const todayReturn = Number.isFinite(dailyReturnDecimal) ? round(dailyReturnDecimal * 100, 2) : null

  const rawIntraday = Array.isArray(payload.intraday) ? payload.intraday : []
  const filteredIntraday =
    strategy.id === 'all-weather' && payloadMinuteVal !== null
      ? rawIntraday.filter((point: any) => {
          const m = getMinuteValueFromTime(point?.time)
          return m !== null && m <= payloadMinuteVal
        })
      : rawIntraday

  const parsedPoints: Array<{ time: string; amount: number }> = []
  for (const point of filteredIntraday) {
    const time = normalizeDisplayMinute(point?.time)
    const amount = Number(point?.strategyAmount ?? point?.strategyValue ?? point?.strategyIndexValue)
    if (time && Number.isFinite(amount)) {
      parsedPoints.push({ time, amount })
    }
  }

  let baseAmount = Number(payload.baseAmount ?? payload.baseIndexValue)
  if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
    if (parsedPoints.length > 0 && Number.isFinite(dailyReturnDecimal) && 1 + dailyReturnDecimal > 0) {
      baseAmount = parsedPoints[parsedPoints.length - 1].amount / (1 + dailyReturnDecimal)
    } else if (parsedPoints.length > 0 && parsedPoints[0].amount > 0) {
      baseAmount = parsedPoints[0].amount
    }
  }

  let intradayTimes: string[] = []
  let intradayReturns: number[] = []
  if (parsedPoints.length >= 2 && Number.isFinite(baseAmount) && baseAmount > 0) {
    intradayTimes = parsedPoints.map(p => p.time)
    intradayReturns = parsedPoints.map(p => round((p.amount / baseAmount - 1) * 100, 4))
  } else if (todayReturn !== null) {
    intradayTimes = ['09:30', updatedMinute || '15:00']
    intradayReturns = [0, todayReturn]
  }

  const merged = mergeTodayPointIntoHistory(strategy.navDates, strategy.navValues, updatedDate, todayReturn)
  const historyChanged = merged.navDates.length !== strategy.navDates.length
  const navMetrics = historyChanged ? computeNavSummaryMetrics(merged.navDates, merged.navValues) : null

  return {
    ...strategy,
    intradayTimes,
    intradayReturns,
    todayReturn,
    intradayLow: intradayReturns.length ? Math.min(...intradayReturns) : null,
    intradayHigh: intradayReturns.length ? Math.max(...intradayReturns) : null,
    monthReturn: monthReturn ?? navMetrics?.monthReturn ?? strategy.monthReturn,
    yearReturn: yearReturn ?? navMetrics?.yearReturn ?? strategy.yearReturn,
    oneYearReturn: navMetrics ? navMetrics.oneYearReturn : strategy.oneYearReturn,
    currentDrawdown: navMetrics ? navMetrics.currentDrawdown : strategy.currentDrawdown,
    isNewHigh: navMetrics ? navMetrics.isNewHigh : strategy.isNewHigh,
    navDates: merged.navDates,
    navValues: merged.navValues,
    dailyReturnMap: historyChanged ? buildDailyReturnMapFromNav(merged.navDates, merged.navValues) : strategy.dailyReturnMap,
    updatedAt: updatedMinute || strategy.updatedAt,
    updatedDate,
    isRealData: true,
    isRealtimeLoaded: true,
    isDisciplineCash: false
  }
}

export function applyCoreHistoryPayload(
  strategy: WatchStrategyView,
  source: { dateList?: string[]; strategyData?: number[] }
): WatchStrategyView {
  if (!source || !Array.isArray(source.dateList) || !Array.isArray(source.strategyData)) {
    return strategy
  }

  let navDates: string[] = []
  let navValues: number[] = []
  const len = Math.min(source.dateList.length, source.strategyData.length)
  for (let i = 0; i < len; i += 1) {
    const date = String(source.dateList[i] || '')
    const val = Number(source.strategyData[i])
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(val) && val > 0) {
      navDates.push(date)
      navValues.push(val)
    }
  }

  if (navDates.length < 2) return strategy

  const merged = mergeTodayPointIntoHistory(navDates, navValues, strategy.updatedDate, strategy.todayReturn)
  navDates = merged.navDates
  navValues = merged.navValues

  const dailyReturnMap = buildDailyReturnMapFromNav(navDates, navValues)
  const navMetrics = computeNavSummaryMetrics(navDates, navValues)

  return {
    ...strategy,
    navDates,
    navValues,
    dailyReturnMap,
    latestDate: navDates[navDates.length - 1],
    monthReturn: strategy.isRealtimeLoaded && strategy.monthReturn !== null ? strategy.monthReturn : navMetrics.monthReturn,
    yearReturn: strategy.isRealtimeLoaded && strategy.yearReturn !== null ? strategy.yearReturn : navMetrics.yearReturn,
    oneYearReturn: navMetrics.oneYearReturn,
    currentDrawdown: navMetrics.currentDrawdown,
    isNewHigh: navMetrics.isNewHigh,
    isRealData: true,
    isHistoryLoaded: true
  }
}

function toFiniteNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

function buildWatchHoldingsFromRealtime(realtime: any): {
  holdings: WatchHoldingItem[]
  hasLiveHoldingQuotes: boolean
} {
  const rawHoldings = Array.isArray(realtime?.closingHoldings) && realtime.closingHoldings.length
    ? realtime.closingHoldings
    : Array.isArray(realtime?.activeHoldings) && realtime.activeHoldings.length
      ? realtime.activeHoldings
      : Array.isArray(realtime?.currentHoldings) && realtime.currentHoldings.length
        ? realtime.currentHoldings
        : Array.isArray(realtime?.previousHoldings)
          ? realtime.previousHoldings
          : []

  const assets = Array.isArray(realtime?.assets) ? realtime.assets : []
  const assetMap = new Map<string, any>()
  for (const asset of assets) {
    if (asset?.code) assetMap.set(String(asset.code), asset)
  }

  const takeProfitEvents = Array.isArray(realtime?.takeProfitEvents) ? realtime.takeProfitEvents : []
  const stoppedCodes = new Set(takeProfitEvents.map((ev: any) => String(ev.code || '')).filter(Boolean))
  const totalCount = rawHoldings.length + takeProfitEvents.length || 1
  const items: WatchHoldingItem[] = []
  let hasLiveQuotes = false

  for (const ev of takeProfitEvents) {
    const code = String(ev.code || '')
    const asset = assetMap.get(code)
    const weight = Number.isFinite(Number(ev.weight)) ? round(Number(ev.weight) * 100, 2) : round(100 / totalCount, 2)
    const ret = Number.isFinite(Number(ev.return)) ? round(Number(ev.return) * 100, 2) : null
    if (ret !== null) hasLiveQuotes = true
    items.push({
      code,
      fullCode: asset?.fullCode ? String(asset.fullCode) : undefined,
      name: String(ev.name || asset?.name || code),
      weight,
      currentPrice: Number.isFinite(Number(ev.triggerPrice)) ? Number(ev.triggerPrice) : null,
      todayReturn: ret,
      totalMarketCap: toFiniteNumberOrNull(asset?.totalMarketCap),
      turnoverAmount: toFiniteNumberOrNull(asset?.turnoverAmount),
      dividendYield: toFiniteNumberOrNull(asset?.dividendYield),
      takeProfitTriggered: true,
      takeProfitTime: ev.triggerTime ? String(ev.triggerTime) : undefined
    })
  }

  for (const h of rawHoldings) {
    const code = String(h.code || '')
    if (stoppedCodes.has(code)) continue
    const asset = assetMap.get(code)
    const weight = Number.isFinite(Number(h.weight)) ? round(Number(h.weight) * 100, 2) : round(100 / totalCount, 2)
    const currentPriceRaw = Number(h.closePrice ?? asset?.latestMinutePrice ?? asset?.price ?? h.price)
    const prevCloseRaw = Number(asset?.prevClose)
    const currentPrice = Number.isFinite(currentPriceRaw) && currentPriceRaw > 0 ? round(currentPriceRaw, 2) : null
    const todayReturn =
      currentPrice !== null && Number.isFinite(prevCloseRaw) && prevCloseRaw > 0
        ? round((currentPrice / prevCloseRaw - 1) * 100, 2)
        : null
    if (todayReturn !== null) hasLiveQuotes = true
    items.push({
      code,
      fullCode: h.fullCode || asset?.fullCode,
      name: String(h.name || asset?.name || code),
      weight,
      currentPrice,
      todayReturn,
      totalMarketCap: toFiniteNumberOrNull(asset?.totalMarketCap),
      turnoverAmount: toFiniteNumberOrNull(asset?.turnoverAmount),
      dividendYield: toFiniteNumberOrNull(asset?.dividendYield)
    })
  }

  return { holdings: items, hasLiveHoldingQuotes: hasLiveQuotes }
}

function buildWatchHoldingsFromStatic(rawHoldings: any[]): WatchHoldingItem[] {
  if (!Array.isArray(rawHoldings) || !rawHoldings.length) return []
  const total = rawHoldings.length
  return rawHoldings.map(item => ({
    code: String(item.code || ''),
    fullCode: item.fullCode ? String(item.fullCode) : undefined,
    name: String(item.name || item.code || ''),
    weight: Number.isFinite(Number(item.weight)) ? round(Number(item.weight) * 100, 2) : round(100 / total, 2),
    currentPrice: null,
    todayReturn: null,
    totalMarketCap: null,
    turnoverAmount: null,
    dividendYield: null
  }))
}

function dedupeTradeItems(rawList: any[]): WatchRebalanceTradeItem[] {
  const seen = new Set<string>()
  const result: WatchRebalanceTradeItem[] = []
  for (const item of rawList) {
    const code = String(item?.code || '').trim()
    if (!code || seen.has(code)) continue
    seen.add(code)
    result.push({ code, name: String(item?.name || code).trim() })
  }
  return result
}

function buildWatchRebalanceInfo(
  realtime: any,
  strategy: WatchStrategyView
): WatchRebalanceInfo | null {
  if (!realtime || (!realtime.tradeDate && !realtime.phase)) return null
  const phase: 'before-rebalance' | 'after-rebalance' =
    realtime.phase === 'after-rebalance' ? 'after-rebalance' : 'before-rebalance'
  const tradeDate = String(realtime.tradeDate || extractPayloadDate(realtime) || '')
  const rebalanceTime = String(realtime.rebalanceTime || '14:50')
  const updatedMinute = normalizeDisplayMinute(realtime.updatedMinute || realtime.updatedAt) || undefined

  let sold: WatchRebalanceTradeItem[] = []
  let bought: WatchRebalanceTradeItem[] = []
  if (phase === 'after-rebalance') {
    const prevList = Array.isArray(realtime.previousHoldings) ? realtime.previousHoldings : []
    const currList = Array.isArray(realtime.currentHoldings) ? realtime.currentHoldings : []
    const prevItems = dedupeTradeItems(prevList)
    const currItems = dedupeTradeItems(currList)
    const prevCodes = new Set(prevItems.map(item => item.code))
    const currCodes = new Set(currItems.map(item => item.code))
    sold = prevItems.filter(item => !currCodes.has(item.code))
    bought = currItems.filter(item => !prevCodes.has(item.code))
  }

  const totalTurnoverRaw = toFiniteNumberOrNull(realtime?.turnover?.totalTurnover)
  const slippageCostRaw = toFiniteNumberOrNull(realtime?.turnover?.slippageCost)

  return {
    tradeDate,
    rebalanceTime,
    phase,
    updatedMinute,
    sold,
    bought,
    totalTurnoverPct: totalTurnoverRaw !== null ? round(totalTurnoverRaw * 100, 2) : null,
    slippageCostPct: slippageCostRaw !== null ? round(slippageCostRaw * 100, 3) : null,
    isWeeklyStrategy: strategy.rebalanceSchedule === 'weekly'
  }
}

export function applyWatchCloudPayload(
  strategy: WatchStrategyView,
  payload: { base?: any; realtime?: any }
): WatchStrategyView {
  let next = { ...strategy }
  if (payload?.base) {
    next = applyCoreHistoryPayload(next, {
      dateList: payload.base.dateList,
      strategyData: payload.base.strategyData
    })
    if (Array.isArray(payload.base.latestHoldings) && payload.base.latestHoldings.length) {
      next.holdings = buildWatchHoldingsFromStatic(payload.base.latestHoldings)
    }
    if (payload.base.latestDate) {
      next.latestDate = String(payload.base.latestDate)
      next.updatedAt = next.updatedAt || String(payload.base.latestDate).slice(5)
    }
    if (Number.isFinite(Number(payload.base.latestDailyReturn)) && next.todayReturn === null) {
      next.todayReturn = round(Number(payload.base.latestDailyReturn) * 100, 2)
    }
  }
  if (payload?.realtime) {
    next = applyCoreRealtimePayload(next, payload.realtime)
    const { holdings, hasLiveHoldingQuotes } = buildWatchHoldingsFromRealtime(payload.realtime)
    if (holdings.length) {
      next.holdings = holdings
      next.hasLiveHoldingQuotes = hasLiveHoldingQuotes
    }
    next.rebalanceInfo = buildWatchRebalanceInfo(payload.realtime, next)
  }
  return next
}

export function applyWatchStaticSeed(
  strategy: WatchStrategyView,
  seed: any
): WatchStrategyView {
  if (!seed || !Array.isArray(seed.dateList) || !Array.isArray(seed.strategyData)) {
    return strategy
  }
  let next = applyCoreHistoryPayload(strategy, {
    dateList: seed.dateList,
    strategyData: seed.strategyData
  })
  const lastDate = next.navDates[next.navDates.length - 1]
  const lastDaily = Number(seed.latestDailyReturn)
  next = {
    ...next,
    latestDate: lastDate,
    updatedAt: lastDate ? lastDate.slice(5) : undefined,
    todayReturn: Number.isFinite(lastDaily) ? round(lastDaily * 100, 2) : next.todayReturn,
    holdings: buildWatchHoldingsFromStatic(seed.latestHoldings),
    hasLiveHoldingQuotes: false
  }
  return next
}

export function resolveStrategiesDateBounds(strategies: WatchStrategyView[]): {
  minDate: string
  maxDate: string
} {
  const loaded = strategies.filter(item => item.navDates.length >= 2)
  if (!loaded.length) {
    return { minDate: '2019-01-01', maxDate: new Date().toISOString().slice(0, 10) }
  }
  let minDate = loaded[0].navDates[0]
  let maxDate = loaded[0].navDates[loaded[0].navDates.length - 1]
  for (const item of loaded) {
    const first = item.navDates[0]
    const last = item.navDates[item.navDates.length - 1]
    if (first < minDate) minDate = first
    if (last > maxDate) maxDate = last
  }
  return { minDate, maxDate }
}

export function resolveCorrelationPresetRange(
  preset: CorrelationPreset,
  minDate: string,
  maxDate: string
): { startDate: string; endDate: string } {
  if (preset === '全部') return { startDate: minDate, endDate: maxDate }
  if (preset === '近1个月') return { startDate: clampDate(subtractDate(maxDate, 0, 1), minDate, maxDate), endDate: maxDate }
  if (preset === '近6个月') return { startDate: clampDate(subtractDate(maxDate, 0, 6), minDate, maxDate), endDate: maxDate }
  if (preset === '近1年') return { startDate: clampDate(subtractDate(maxDate, 1), minDate, maxDate), endDate: maxDate }
  if (preset === '近3年') return { startDate: clampDate(subtractDate(maxDate, 3), minDate, maxDate), endDate: maxDate }
  if (preset === '近5年') return { startDate: clampDate(subtractDate(maxDate, 5), minDate, maxDate), endDate: maxDate }
  return { startDate: clampDate(subtractDate(maxDate, 10), minDate, maxDate), endDate: maxDate }
}

function computePearsonCorrelation(xs: number[], ys: number[]): number | null {
  const len = Math.min(xs.length, ys.length)
  if (len < 3) return null
  let sumX = 0
  let sumY = 0
  for (let i = 0; i < len; i += 1) {
    sumX += xs[i]
    sumY += ys[i]
  }
  const meanX = sumX / len
  const meanY = sumY / len
  let num = 0
  let denX = 0
  let denY = 0
  for (let i = 0; i < len; i += 1) {
    const dx = xs[i] - meanX
    const dy = ys[i] - meanY
    num += dx * dy
    denX += dx * dx
    denY += dy * dy
  }
  const denom = Math.sqrt(denX * denY)
  if (!Number.isFinite(denom) || denom === 0) return null
  return round(num / denom, 2)
}

function getIsoWeekKey(dateStr: string): string {
  const match = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return ''
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

function buildPeriodReturnMapFromNav(
  navDates: string[],
  navValues: number[],
  startDate: string,
  endDate: string,
  frequency: 'weekly' | 'monthly'
): Record<string, number> {
  const periods: Array<{ key: string; date: string; nav: number }> = []
  const len = Math.min(navDates.length, navValues.length)
  for (let i = 0; i < len; i += 1) {
    const date = navDates[i]
    const nav = navValues[i]
    if (!date || date > endDate || !Number.isFinite(nav) || nav <= 0) continue
    const key = frequency === 'weekly' ? getIsoWeekKey(date) : date.slice(0, 7)
    if (!key) continue
    if (periods.length && periods[periods.length - 1].key === key) {
      periods[periods.length - 1] = { key, date, nav }
    } else {
      periods.push({ key, date, nav })
    }
  }

  const map: Record<string, number> = {}
  for (let i = 1; i < periods.length; i += 1) {
    const prev = periods[i - 1]
    const curr = periods[i]
    if (prev.nav > 0 && curr.date >= startDate) {
      map[curr.key] = round((curr.nav / prev.nav - 1) * 100, 4)
    }
  }
  return map
}

export function computeCorrelationMatrixForRange(
  strategies: WatchStrategyView[],
  startDate: string,
  endDate: string,
  frequency: CorrelationFrequency = 'daily'
): { sampleCount: number; matrix: Record<string, Record<string, number | null>> } {
  const safeStart = startDate <= endDate ? startDate : endDate
  const safeEnd = startDate <= endDate ? endDate : startDate

  const returnMapByStrategy = new Map<string, Record<string, number>>()
  const filteredKeysByStrategy = new Map<string, string[]>()
  const allKeysSet = new Set<string>()
  for (const s of strategies) {
    const returnMap =
      frequency === 'daily'
        ? s.dailyReturnMap
        : buildPeriodReturnMapFromNav(s.navDates, s.navValues, safeStart, safeEnd, frequency)
    returnMapByStrategy.set(s.id, returnMap)
    const keys =
      frequency === 'daily'
        ? Object.keys(returnMap)
            .filter(d => d >= safeStart && d <= safeEnd)
            .sort()
        : Object.keys(returnMap).sort()
    filteredKeysByStrategy.set(s.id, keys)
    for (const k of keys) allKeysSet.add(k)
  }

  const matrix: Record<string, Record<string, number | null>> = {}
  let sampleCount = 0

  for (const row of strategies) {
    matrix[row.id] = {}
    const rowReturnMap = returnMapByStrategy.get(row.id) || {}
    const rowKeys = filteredKeysByStrategy.get(row.id) || []
    for (const col of strategies) {
      if (row.id === col.id) {
        matrix[row.id][col.id] = row.navDates.length >= 2 ? 1 : null
        continue
      }
      const colReturnMap = returnMapByStrategy.get(col.id) || {}
      const xs: number[] = []
      const ys: number[] = []
      for (const k of rowKeys) {
        const y = colReturnMap[k]
        if (y !== undefined) {
          xs.push(rowReturnMap[k])
          ys.push(y)
        }
      }
      if (xs.length > sampleCount) sampleCount = xs.length
      matrix[row.id][col.id] = computePearsonCorrelation(xs, ys)
    }
  }

  if (sampleCount === 0 && allKeysSet.size > 0) {
    sampleCount = allKeysSet.size
  }

  return { sampleCount, matrix }
}

export interface SparklineGeometry {
  zeroY: number
  linePath: string
  areaPath: string
  endXPercent: number
  endYPercent: number
}

interface SparkPoint {
  x: number
  y: number
}

function dedupeByX(points: SparkPoint[]): SparkPoint[] {
  const result: SparkPoint[] = []
  for (const pt of points) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue
    if (result.length > 0 && Math.abs(pt.x - result[result.length - 1].x) < 1e-4) {
      result[result.length - 1] = pt
    } else {
      result.push(pt)
    }
  }
  return result
}

function downsampleLTTB(points: SparkPoint[], targetCount = 48): SparkPoint[] {
  const len = points.length
  if (targetCount >= len || targetCount < 3 || len <= 2) return points

  const sampled: SparkPoint[] = [points[0]]
  const bucketSize = (len - 2) / (targetCount - 2)
  let a = 0

  for (let i = 0; i < targetCount - 2; i += 1) {
    const avgStart = Math.floor((i + 1) * bucketSize) + 1
    const avgEnd = Math.min(Math.floor((i + 2) * bucketSize) + 1, len)
    let avgX = 0
    let avgY = 0
    const avgCount = Math.max(1, avgEnd - avgStart)
    for (let j = avgStart; j < avgEnd; j += 1) {
      avgX += points[j].x
      avgY += points[j].y
    }
    avgX /= avgCount
    avgY /= avgCount

    const rangeStart = Math.floor(i * bucketSize) + 1
    const rangeEnd = Math.min(Math.floor((i + 1) * bucketSize) + 1, len - 1)
    const pointA = points[a]

    let maxArea = -1
    let nextA = rangeStart
    for (let j = rangeStart; j < rangeEnd; j += 1) {
      const area = Math.abs(
        (pointA.x - avgX) * (points[j].y - pointA.y) -
          (pointA.x - points[j].x) * (avgY - pointA.y)
      )
      if (area > maxArea) {
        maxArea = area
        nextA = j
      }
    }

    sampled.push(points[nextA])
    a = nextA
  }

  sampled.push(points[len - 1])
  return sampled
}

function buildMonotoneCubicLinePath(points: SparkPoint[]): string {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`
  if (n === 2) {
    return `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)} L ${points[1].x.toFixed(2)},${points[1].y.toFixed(2)}`
  }

  const dx: number[] = new Array(n - 1)
  const dy: number[] = new Array(n - 1)
  const m: number[] = new Array(n - 1)
  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = points[i + 1].x - points[i].x
    dy[i] = points[i + 1].y - points[i].y
    m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0
  }

  // Fritsch-Carlson 单调三次样条切线计算，避免平滑曲线出现过冲
  const tangents: number[] = new Array(n)
  tangents[0] = m[0]
  tangents[n - 1] = m[n - 2]
  for (let i = 1; i < n - 1; i += 1) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0
    } else {
      tangents[i] = (m[i - 1] + m[i]) / 2
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (m[i] === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
    } else {
      const a = tangents[i] / m[i]
      const b = tangents[i + 1] / m[i]
      const s = a * a + b * b
      if (s > 9) {
        const tau = 3 / Math.sqrt(s)
        tangents[i] = tau * a * m[i]
        tangents[i + 1] = tau * b * m[i]
      }
    }
  }

  let path = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i]
    const p0 = points[i]
    const p1 = points[i + 1]
    const cp1x = p0.x + h / 3
    const cp1y = p0.y + (tangents[i] * h) / 3
    const cp2x = p1.x - h / 3
    const cp2y = p1.y - (tangents[i + 1] * h) / 3
    path += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`
  }
  return path
}

export function buildIntradaySparklineGeometry(
  values: number[],
  times?: string[],
  width = 360,
  height = 60
): SparklineGeometry | null {
  if (!Array.isArray(values) || values.length < 2) return null

  const padY = 6
  const minVal = Math.min(0, ...values)
  const maxVal = Math.max(0, ...values)
  const span = Math.max(0.4, maxVal - minVal)
  const mapY = (v: number) => height - padY - ((v - minVal) / span) * (height - padY * 2)
  const zeroY = Number(mapY(0).toFixed(2))

  const rawPoints = values.map((val, idx) => ({
    x: getTradingProgress(times?.[idx], idx, values.length) * width,
    y: mapY(val)
  }))
  const deduped = dedupeByX(rawPoints)
  if (deduped.length < 2) return null

  const sampled = downsampleLTTB(deduped, 48)
  const linePath = buildMonotoneCubicLinePath(sampled)
  const first = sampled[0]
  const last = sampled[sampled.length - 1]
  const areaPath = `${linePath} L ${last.x.toFixed(2)},${zeroY.toFixed(2)} L ${first.x.toFixed(2)},${zeroY.toFixed(2)} Z`

  return {
    zeroY,
    linePath,
    areaPath,
    endXPercent: Number(((last.x / width) * 100).toFixed(2)),
    endYPercent: Number(((last.y / height) * 100).toFixed(2))
  }
}

export function buildHistorySparklineGeometry(
  values: number[],
  width = 360,
  height = 60
): { linePath: string; areaPath: string } | null {
  if (!Array.isArray(values) || values.length < 2) return null

  const padY = 6
  const minVal = Math.min(...values)
  const maxVal = Math.max(...values)
  const span = Math.max(1e-6, maxVal - minVal)
  const lastIdx = values.length - 1
  const rawPoints = values.map((val, idx) => ({
    x: (idx / lastIdx) * width,
    y: height - padY - ((val - minVal) / span) * (height - padY * 2)
  }))
  const deduped = dedupeByX(rawPoints)
  if (deduped.length < 2) return null

  const sampled = downsampleLTTB(deduped, 48)
  const linePath = buildMonotoneCubicLinePath(sampled)
  const first = sampled[0]
  const last = sampled[sampled.length - 1]
  const baseY = (height - 2).toFixed(2)
  const areaPath = `${linePath} L ${last.x.toFixed(2)},${baseY} L ${first.x.toFixed(2)},${baseY} Z`

  return { linePath, areaPath }
}

export function buildDetailPeriodSeries(
  strategy: WatchStrategyView,
  period: DetailChartPeriod
): DetailPeriodSeries {
  const option = DETAIL_CHART_PERIODS.find(item => item.key === period) || DETAIL_CHART_PERIODS[0]
  if (period === 'day') {
    const rawValues = strategy.intradayReturns
    const hasData = rawValues.length >= 2
    if (!hasData) {
      return {
        period: 'day',
        label: option.label,
        rangeText: strategy.isDisciplineCash ? '纪律空仓' : '暂无当日分时数据',
        labels: [],
        values: [],
        hasData: false,
        periodReturn: strategy.todayReturn,
        low: null,
        high: null,
        maxDrawdown: null
      }
    }
    const pointMap = new Map<string, number>()
    for (let i = 0; i < Math.min(strategy.intradayTimes.length, rawValues.length); i += 1) {
      pointMap.set(strategy.intradayTimes[i], rawValues[i])
    }
    const values = FULL_MINUTE_TIMELINE.map(t => (pointMap.has(t) ? pointMap.get(t) ?? null : null))
    return {
      period: 'day',
      label: option.label,
      rangeText: strategy.isDisciplineCash ? '纪律空仓' : '09:30 – 15:00',
      labels: FULL_MINUTE_TIMELINE,
      values,
      hasData: true,
      periodReturn: strategy.todayReturn,
      low: Math.min(...rawValues),
      high: Math.max(...rawValues),
      maxDrawdown: null
    }
  }

  const navDates = strategy.navDates
  const navValues = strategy.navValues
  if (!navDates.length || !navValues.length) {
    return {
      period,
      label: option.label,
      rangeText: '暂无历史净值数据',
      labels: [],
      values: [],
      hasData: false,
      periodReturn: null,
      low: null,
      high: null,
      maxDrawdown: null
    }
  }

  const minD = navDates[0]
  const maxD = navDates[navDates.length - 1]
  let startDate = minD
  if (period === 'month') startDate = clampDate(`${maxD.slice(0, 7)}-01`, minD, maxD)
  else if (period === 'ytd') startDate = clampDate(`${maxD.slice(0, 4)}-01-01`, minD, maxD)
  else if (period === '1y') startDate = clampDate(subtractDate(maxD, 1), minD, maxD)
  else if (period === '3y') startDate = clampDate(subtractDate(maxD, 3), minD, maxD)
  else if (period === '5y') startDate = clampDate(subtractDate(maxD, 5), minD, maxD)

  const firstIdx = getDateSliceStartIndexInList(navDates, startDate)
  const baseIdx = firstIdx > 0 ? firstIdx - 1 : firstIdx
  const baseNav = navValues[baseIdx] > 0 ? navValues[baseIdx] : 1

  const sliceDates = navDates.slice(firstIdx)
  const sliceNavs = navValues.slice(firstIdx)

  const values: number[] = []
  let peakNav = baseNav
  let maxDrawdown = 0

  for (let i = 0; i < sliceNavs.length; i += 1) {
    const nav = sliceNavs[i]
    if (nav > peakNav) peakNav = nav
    const dd = (nav / peakNav - 1) * 100
    if (dd < maxDrawdown) maxDrawdown = dd
    values.push(round((nav / baseNav - 1) * 100, 2))
  }

  const firstDate = sliceDates[0] || minD
  const lastDate = sliceDates[sliceDates.length - 1] || maxD
  const periodReturn = values.length ? values[values.length - 1] : null

  return {
    period,
    label: option.label,
    rangeText: `${firstDate} ~ ${lastDate}`,
    labels: sliceDates,
    values,
    hasData: values.length >= 2,
    periodReturn,
    low: values.length ? Math.min(...values) : null,
    high: values.length ? Math.max(...values) : null,
    maxDrawdown: round(maxDrawdown, 2)
  }
}

// 交易时段每整分钟 +15 秒同步（14:40-14:59 增加 :45 错峰点），15:00:15 与 15:02:15 收盘校准
export const FOREGROUND_SYNC_OFFSET_SECONDS = 15

export function getShanghaiClockParts(nowMs = Date.now()): {
  weekday: string
  dateKey: string
  minuteOfDay: number
  secOfDay: number
} {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(nowMs))
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  const hour = Number(values.hour === '24' ? '0' : values.hour)
  const minute = Number(values.minute)
  const second = Number(values.second)
  const millisecond = nowMs % 1000
  return {
    weekday: values.weekday,
    dateKey: `${values.year}-${values.month}-${values.day}`,
    minuteOfDay: hour * 60 + minute,
    secOfDay: hour * 3600 + minute * 60 + second + millisecond / 1000
  }
}

export function isRealtimeRefreshWindow(nowMs = Date.now()): boolean {
  const { weekday, minuteOfDay } = getShanghaiClockParts(nowMs)
  if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)) return false
  return (
    (minuteOfDay >= 9 * 60 + 30 && minuteOfDay <= 11 * 60 + 30) ||
    (minuteOfDay >= 13 * 60 && minuteOfDay < 15 * 60)
  )
}

export function getNextForegroundRealtimeSyncTarget(
  nowMs = Date.now()
): { dateKey: string; delayMs: number; slotKey: string } | null {
  const { weekday, dateKey, secOfDay } = getShanghaiClockParts(nowMs)
  if (!['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday)) return null

  const offset = FOREGROUND_SYNC_OFFSET_SECONDS
  const morningStart = 9 * 3600 + 30 * 60 + offset
  const morningEnd = 11 * 3600 + 30 * 60 + offset
  const afternoonStart = 13 * 3600 + offset
  const staggerStart = 14 * 3600 + 40 * 60 + offset
  const afternoonLastStagger = 14 * 3600 + 59 * 60 + 30 + offset
  const closeMain = 15 * 3600 + offset
  const closeCorrection = 15 * 3600 + 2 * 60 + offset

  const minNextSec = secOfDay + 1.2
  let nextSec: number | null = null

  if (minNextSec <= morningStart) {
    nextSec = morningStart
  } else if (minNextSec <= morningEnd) {
    const minutesFromStart = Math.ceil((minNextSec - morningStart) / 60)
    nextSec = morningStart + minutesFromStart * 60
  } else if (minNextSec <= afternoonStart) {
    nextSec = afternoonStart
  } else if (minNextSec <= staggerStart) {
    const minutesFromAfternoon = Math.ceil((minNextSec - afternoonStart) / 60)
    nextSec = afternoonStart + minutesFromAfternoon * 60
  } else if (minNextSec <= afternoonLastStagger) {
    const halfMinutesFromStagger = Math.ceil((minNextSec - staggerStart) / 30)
    nextSec = staggerStart + halfMinutesFromStagger * 30
  } else if (minNextSec <= closeMain) {
    nextSec = closeMain
  } else if (minNextSec <= closeCorrection) {
    nextSec = closeCorrection
  }

  if (nextSec === null) return null
  const delayMs = Math.max(1000, Math.round((nextSec - secOfDay) * 1000))
  const slotKey = `${dateKey}-${Math.round(nextSec)}`
  return { dateKey, delayMs, slotKey }
}

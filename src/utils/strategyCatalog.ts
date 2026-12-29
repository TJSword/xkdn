export const comparisonStrategies = [
    { id: 'all_weather', slug: 'all-weather', name: '全天候', color: '#5ca8d8', asset: '股票、国债、黄金 ETF / 基金', method: '多资产配置', allocation: '持有4只ETF', schedule: '可采用年度再平衡或相对阈值再平衡', operation: '关注配置偏离，按再平衡规则调整', risk: '多资产可能同时下跌；海外资产存在汇率风险' },
    { id: 'bonds', slug: 'bonds', name: '可转债', color: '#a6b6c6', asset: '可转债', method: '多因子筛选与轮动', allocation: '10只转债，相同张数持有', schedule: '每日14:40评估；开盘前设置止盈限价单', operation: '需要可转债交易权限及日常执行', risk: '信用风险、强赎与流动性风险' },
    { id: 'high_dividend', slug: 'high-dividend', name: '高股息', color: '#5bb8ad', asset: '高股息股票', method: '质量筛选后按股息率排名', allocation: '5只股票，目标单只20%', schedule: '周末生成名单，下周首个交易日9:30调整', operation: '关注周度名单、排名及权重变化', risk: '分红变化、行业集中及股价下跌' },
    { id: 'rights_strategy', slug: 'rights-strategy', name: '含权', color: '#8f97d8', asset: '拟发行可转债的正股', method: '发行进度筛选与动态含权综合排序', allocation: '4只股票，目标单只25%', schedule: '交易日尾盘检查，信号触发调仓', operation: '关注发行事件与登记日；可能涉及创业板、科创板权限', risk: '发行进度变化、事件落空及正股波动' },
    { id: 'momentum', slug: 'momentum', name: '动量', color: '#d99262', asset: 'A股风格、境外指数与黄金 ETF', method: '跨资产动量与波动环境自适应轮动', allocation: '低波聚焦1只 · 高波分散持有2只（动态配权）', schedule: '每日14:30预警、14:50确认调仓信号', operation: '关注攻防形态切换与目标持仓权重', risk: '趋势反转、震荡换手与跨市场溢价风险' },
    { id: 'micro_cap', slug: 'micro-cap', name: '微盘', color: '#d9c06c', asset: '小市值股票', method: '每日排名与持仓缓冲', allocation: '10只股票，目标单只10%', schedule: '每日检查并按排名调仓', operation: '关注排名与权重调整', risk: '流动性不足、集中下跌及交易受限' }
]

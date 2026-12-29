import { registerTheme as registerCoreTheme } from 'echarts/core'

export const XKDN_ECHARTS_THEME_NAME = 'xkdn-dark'

export const XKDN_DARK_ECHARTS_THEME = {
  backgroundColor: 'transparent',
  animationDuration: 600,
  animationEasing: 'cubicOut',
  animationDurationUpdate: 360,
  animationEasingUpdate: 'cubicOut',
  textStyle: {
    color: '#cbd5e1',
    fontFamily: "'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, -apple-system, sans-serif"
  },
  title: {
    textStyle: {
      color: '#e8f0f7'
    },
    subtextStyle: {
      color: '#94a3b8'
    }
  },
  legend: {
    icon: 'roundRect',
    itemWidth: 12,
    itemHeight: 4,
    itemGap: 16,
    textStyle: {
      color: '#cbd5e1',
      fontSize: 12
    },
    pageTextStyle: {
      color: '#94a3b8'
    }
  },
  line: {
    symbol: 'circle',
    symbolSize: 7,
    lineStyle: {
      cap: 'round',
      join: 'round'
    }
  },
  tooltip: {
    confine: true,
    backgroundColor: 'rgba(10, 17, 28, 0.92)',
    borderColor: 'rgba(56, 189, 248, 0.28)',
    borderWidth: 1,
    padding: [10, 14],
    textStyle: {
      color: '#eef6ff',
      fontSize: 12
    },
    extraCssText:
      'border-radius: 12px; backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); box-shadow: 0 16px 40px rgba(0, 0, 0, 0.52); font-variant-numeric: tabular-nums;',
    axisPointer: {
      lineStyle: {
        color: 'rgba(125, 211, 252, 0.5)',
        type: 'dashed',
        width: 1
      },
      crossStyle: {
        color: 'rgba(125, 211, 252, 0.5)',
        type: 'dashed',
        width: 1
      },
      shadowStyle: {
        color: 'rgba(56, 189, 248, 0.05)'
      }
    }
  },
  categoryAxis: {
    axisLine: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.16)'
      }
    },
    axisTick: {
      show: false
    },
    axisLabel: {
      color: '#8fa3b8',
      fontSize: 11
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.11)'],
        type: 'dashed'
      }
    }
  },
  valueAxis: {
    axisLine: {
      show: false
    },
    axisTick: {
      show: false
    },
    axisLabel: {
      color: '#8fa3b8',
      fontSize: 11
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.11)'],
        type: 'dashed'
      }
    }
  },
  logAxis: {
    axisLine: {
      show: false
    },
    axisTick: {
      show: false
    },
    axisLabel: {
      color: '#8fa3b8',
      fontSize: 11
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.11)'],
        type: 'dashed'
      }
    }
  },
  timeAxis: {
    axisLine: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.16)'
      }
    },
    axisTick: {
      show: false
    },
    axisLabel: {
      color: '#8fa3b8',
      fontSize: 11
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.11)'],
        type: 'dashed'
      }
    }
  }
}

let isCoreThemeRegistered = false
const registeredModules = new WeakSet<object>()

export function ensureXkdnCoreEChartsTheme(): void {
  if (isCoreThemeRegistered) return
  registerCoreTheme(XKDN_ECHARTS_THEME_NAME, XKDN_DARK_ECHARTS_THEME)
  isCoreThemeRegistered = true
}

export function ensureXkdnEChartsTheme(echartsModule: {
  registerTheme?: (name: string, theme: object) => void
}): void {
  ensureXkdnCoreEChartsTheme()
  if (
    echartsModule &&
    typeof echartsModule.registerTheme === 'function' &&
    !registeredModules.has(echartsModule)
  ) {
    echartsModule.registerTheme(XKDN_ECHARTS_THEME_NAME, XKDN_DARK_ECHARTS_THEME)
    registeredModules.add(echartsModule)
  }
}

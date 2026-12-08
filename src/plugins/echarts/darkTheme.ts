import { registerTheme as registerCoreTheme } from 'echarts/core'

export const XKDN_ECHARTS_THEME_NAME = 'xkdn-dark'

export const XKDN_DARK_ECHARTS_THEME = {
  backgroundColor: 'transparent',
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
    textStyle: {
      color: '#cbd5e1'
    },
    pageTextStyle: {
      color: '#94a3b8'
    }
  },
  tooltip: {
    confine: true,
    backgroundColor: 'rgba(11, 19, 31, 0.94)',
    borderColor: 'rgba(56, 189, 248, 0.34)',
    borderWidth: 1,
    padding: [10, 12],
    textStyle: {
      color: '#eef6ff',
      fontSize: 12
    },
    extraCssText:
      'border-radius: 10px; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 12px 30px rgba(0, 0, 0, 0.48); font-variant-numeric: tabular-nums;',
    axisPointer: {
      lineStyle: {
        color: 'rgba(125, 211, 252, 0.42)',
        width: 1
      },
      crossStyle: {
        color: 'rgba(125, 211, 252, 0.42)',
        width: 1
      }
    }
  },
  categoryAxis: {
    axisLine: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.22)'
      }
    },
    axisTick: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.22)'
      }
    },
    axisLabel: {
      color: '#94a3b8'
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.1)']
      }
    }
  },
  valueAxis: {
    axisLine: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.22)'
      }
    },
    axisTick: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.22)'
      }
    },
    axisLabel: {
      color: '#94a3b8'
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.1)']
      }
    }
  },
  logAxis: {
    axisLine: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.22)'
      }
    },
    axisLabel: {
      color: '#94a3b8'
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.1)']
      }
    }
  },
  timeAxis: {
    axisLine: {
      lineStyle: {
        color: 'rgba(148, 180, 210, 0.22)'
      }
    },
    axisLabel: {
      color: '#94a3b8'
    },
    splitLine: {
      lineStyle: {
        color: ['rgba(148, 180, 210, 0.1)']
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

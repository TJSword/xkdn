import * as echartsCore from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart, ScatterChart } from 'echarts/charts'
import {
  DataZoomComponent,
  GraphicComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  TitleComponent,
  TooltipComponent
} from 'echarts/components'
import { ensureXkdnCoreEChartsTheme, XKDN_ECHARTS_THEME_NAME } from './darkTheme'

echartsCore.use([
  CanvasRenderer,
  LineChart,
  BarChart,
  PieChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent,
  DataZoomComponent,
  MarkPointComponent,
  MarkLineComponent,
  MarkAreaComponent,
  GraphicComponent
])

ensureXkdnCoreEChartsTheme()

export * from 'echarts/core'
export type EChartsOption = echartsCore.EChartsCoreOption
export { XKDN_ECHARTS_THEME_NAME }

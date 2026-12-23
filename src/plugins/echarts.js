import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

export const QUADRANT_COLORS = ['#EF4444', '#3B82F6', '#F59E0B', '#9CA3AF']

export default echarts

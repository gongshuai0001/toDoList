<template>
  <div>
    <div class="mine-layout">
      <div class="mine-col">
        <v-card class="pa-4 mb-3">
          <div class="d-flex align-center justify-space-between">
            <div>
              <div class="text-subtitle-1 font-weight-bold">{{ auth.user?.username || '当前账号' }}</div>
              <div class="text-caption-muted">数据已同步至云端服务器</div>
            </div>
            <v-btn variant="outlined" size="small" prepend-icon="mdi-logout" @click="onLogout">退出登录</v-btn>
          </div>
        </v-card>

        <v-card class="pa-4 mb-3">
          <div class="d-flex align-center justify-space-between">
            <div>
              <div class="text-subtitle-1 font-weight-bold">Lv.{{ store.levelInfo.level }} 自律新手</div>
              <div class="text-caption-muted">累计完成 {{ store.levelInfo.total }} 个任务 · 再完成 {{ 10 - store.levelInfo.progress }} 个升级</div>
            </div>
            <div class="text-h5 font-weight-bold">{{ store.levelInfo.progress }}/10</div>
          </div>
          <v-progress-linear :model-value="store.levelInfo.progress * 10" color="primary" height="8" rounded class="mt-3" />
        </v-card>

        <div class="stat-grid mb-3">
          <v-card class="stat"><div class="stat-num">{{ store.weekStat.done }}</div><div class="stat-label">本周完成</div></v-card>
          <v-card class="stat"><div class="stat-num">{{ store.weekStat.rate }}%</div><div class="stat-label">本周完成率</div></v-card>
          <v-card class="stat"><div class="stat-num">{{ store.weekStat.remaining }}</div><div class="stat-label">待办剩余</div></v-card>
        </div>

        <v-card class="pa-4 mb-3">
          <div class="section-title mb-2">累计完成 · 四象限分布</div>
          <EChart :option="chartOption" height="190px" />
        </v-card>
      </div>

      <div class="mine-col">
        <v-card class="mb-3">
          <div class="setting-row">
            <div>
              <div class="setting-name">任务分类标签</div>
              <div class="setting-desc">{{ store.categories.join('、') }}（自定义最多 4 个）</div>
            </div>
            <v-btn variant="outlined" size="small" @click="categoryDialog = true">管理</v-btn>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-name">导出数据</div>
              <div class="setting-desc">导出 JSON 备份文件</div>
            </div>
            <v-btn variant="outlined" size="small" @click="onExport">导出</v-btn>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-name">导入数据</div>
              <div class="setting-desc">从 JSON 备份恢复，会覆盖当前数据</div>
            </div>
            <v-btn variant="outlined" size="small" @click="fileInput?.click()">导入</v-btn>
          </div>
          <div class="setting-row">
            <div>
              <div class="setting-name">清空所有数据</div>
              <div class="setting-desc">删除全部任务和笔记，不可恢复</div>
            </div>
            <v-btn color="error" variant="tonal" size="small" @click="clearAll">清空</v-btn>
          </div>
        </v-card>
        <div class="text-caption-muted text-center pb-4">数据保存在云端并与其他账号隔离 · 建议定期导出备份</div>
      </div>
    </div>

    <input ref="fileInput" type="file" accept=".json,application/json" class="d-none" @change="onFileChange">
    <CategoryManager v-model="categoryDialog" />
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTodoStore } from '@/stores/todo.js'
import { useAuthStore } from '@/stores/auth.js'
import { QUADRANTS } from '@/stores/todo-utils.js'
import { QUADRANT_COLORS } from '@/plugins/echarts.js'
import EChart from '@/components/common/EChart.vue'
import CategoryManager from './components/CategoryManager.vue'

const store = useTodoStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = inject('toast', () => {})
const categoryDialog = ref(false)
const fileInput = ref(null)

const chartOption = computed(() => {
  const values = store.quadrantStat
  return {
    color: QUADRANT_COLORS,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
    xAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: '#6b7280', fontSize: 11 },
      splitLine: { lineStyle: { color: '#eef2f7' } },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: QUADRANTS.map((q) => q.name),
      axisLabel: { color: '#6b7280', fontSize: 11 },
      axisTick: { show: false },
    },
    series: [
      {
        type: 'bar',
        data: values,
        barWidth: 14,
        itemStyle: { borderRadius: [0, 6, 6, 0] },
        label: { show: true, position: 'right', color: '#6b7280', fontSize: 11 },
      },
    ],
  }
})

function onExport() {
  store.exportData()
  toast('已导出备份文件')
}
function onFileChange(e) {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async () => {
    try {
      const data = JSON.parse(String(reader.result))
      if (!confirm('导入将覆盖当前所有任务和笔记，确定继续吗？')) return
      const res = await store.importData(data)
      if (!res.ok) { toast('导入失败：' + res.message); return }
      toast('导入成功，共 ' + res.count + ' 条任务')
    } catch (err) {
      toast('导入失败：' + (err.message || '文件格式无效'))
    }
    e.target.value = ''
  }
  reader.readAsText(file, 'utf-8')
}
async function clearAll() {
  if (!confirm('将清空全部任务和笔记，且不可恢复。确定继续吗？')) return
  try {
    await store.clearAll()
    toast('已清空全部数据')
  } catch (e) {
    toast(e.message)
  }
}
function onLogout() {
  auth.logout()
  store.reset()
  router.replace({ name: 'login' })
}

onMounted(() => {
  if (route.query.manage === 'categories') {
    categoryDialog.value = true
    router.replace({ name: 'mine' })
  }
})
</script>

<style scoped>
.stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
.stat { padding: 12px 10px; text-align: center; }
.stat-num { font-size: 22px; font-weight: 600; color: #2563eb; }
.stat-label { font-size: 11px; color: #6b7280; margin-top: 2px; }
.section-title { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid #e5e7eb;
}
.setting-row:last-child { border-bottom: none; }
.setting-name { font-size: 13px; font-weight: 500; }
.setting-desc { font-size: 11px; color: #6b7280; margin-top: 2px; }
@media (min-width: 960px) {
  .mine-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }
  .stat { padding: 18px 12px; }
  .stat-num { font-size: 26px; }
  .stat-label { font-size: 12px; }
  .setting-row { padding: 16px 20px; }
  .setting-name { font-size: 14px; }
  .setting-desc { font-size: 12px; }
}
</style>

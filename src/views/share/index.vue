<template>
  <div>
    <div class="share-layout">
      <v-card class="pa-4">
        <div class="text-subtitle-1 font-weight-bold mb-2">云端账号版本</div>
        <div class="text-body-2 text-medium-emphasis">
          所有任务与笔记保存在云端服务器，按账号独立隔离，登录同一账号即可跨设备同步。<br><br>
          仍可通过 JSON 文件手动备份或恢复数据；好友共享清单与协作排行榜将在后续版本开放。
        </div>
      </v-card>

      <v-card>
        <div class="setting-row">
          <div>
            <div class="setting-name">导出全部数据</div>
            <div class="setting-desc">生成 JSON 备份文件，可发送给他人或留作备份</div>
          </div>
          <v-btn color="primary" size="small" @click="onExport">导出</v-btn>
        </div>
        <div class="setting-row">
          <div>
            <div class="setting-name">导入备份文件</div>
            <div class="setting-desc">从 JSON 文件恢复任务与笔记</div>
          </div>
          <v-btn variant="outlined" size="small" @click="triggerImport">导入</v-btn>
        </div>
      </v-card>
    </div>
    <input ref="fileInput" type="file" accept=".json,application/json" class="d-none" @change="onFileChange">
  </div>
</template>

<script setup>
import { inject, ref } from 'vue'
import { useTodoStore } from '@/stores/todo.js'

const store = useTodoStore()
const toast = inject('toast', () => {})
const fileInput = ref(null)

function onExport() {
  store.exportData()
  toast('已导出备份文件')
}
function triggerImport() {
  fileInput.value?.click()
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
</script>

<style scoped>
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
.share-layout > .v-card:first-child { margin-bottom: 16px; }
@media (min-width: 960px) {
  .share-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }
  .share-layout > .v-card:first-child { margin-bottom: 0; padding: 24px !important; }
  .setting-row { padding: 18px 20px; }
  .setting-name { font-size: 14px; }
  .setting-desc { font-size: 12px; }
}
</style>

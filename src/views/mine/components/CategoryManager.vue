<template>
  <v-dialog :model-value="modelValue" max-width="400" @update:model-value="$emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="text-subtitle-1 font-weight-bold d-flex align-center justify-space-between pa-4 pb-2">
        <span>管理分类标签</span>
        <v-btn icon="mdi-close" variant="text" size="small" @click="$emit('update:modelValue', false)" />
      </v-card-title>
      <v-card-text class="px-4 pb-2">
        <div class="hint mb-3">除默认标签外，自定义标签最多 4 个。任务也必须归属一个分类。</div>
        <div v-for="(c, i) in store.categories" :key="c" class="setting-row">
          <div class="text-body-2 font-weight-medium">
            {{ c }}
            <span v-if="i < 2" class="badge">默认</span>
          </div>
          <v-btn v-if="i >= 2" color="error" variant="tonal" size="x-small" @click="remove(c)">删除</v-btn>
        </div>
        <div class="mt-4">
          <div class="field-label">新增自定义标签</div>
          <div class="d-flex gap-2">
            <v-text-field v-model="newName" variant="outlined" density="compact" placeholder="输入标签名" hide-details @keyup.enter="add" />
            <v-btn color="primary" size="small" @click="add">添加</v-btn>
          </div>
        </div>
      </v-card-text>
      <v-card-actions class="pa-4 pt-2">
        <v-spacer />
        <v-btn variant="text" size="small" @click="$emit('update:modelValue', false)">完成</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { inject, ref } from 'vue'
import { useTodoStore } from '@/stores/todo.js'

defineProps({ modelValue: Boolean })
const emit = defineEmits(['update:modelValue'])
const store = useTodoStore()
const toast = inject('toast', () => {})
const newName = ref('')

async function add() {
  const name = newName.value.trim()
  if (!name) { toast('请输入标签名'); return }
  try {
    if (!(await store.addCategory(name))) { toast('标签已存在或已达上限'); return }
    newName.value = ''
    toast('已添加标签')
  } catch (e) {
    toast(e.message)
  }
}
async function remove(name) {
  if (!confirm('删除标签「' + name + '」？该标签下的任务将保留。')) return
  try {
    await store.deleteCategory(name)
    toast('已删除标签')
  } catch (e) {
    toast(e.message)
  }
}
</script>

<style scoped>
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #e5e7eb;
}
.hint, .field-label { font-size: 12px; color: #6b7280; margin-bottom: 6px; }
.badge { padding: 1px 6px; border-radius: 5px; font-size: 10px; background: #f8fafc; color: #6b7280; border: 1px solid #e5e7eb; }
</style>

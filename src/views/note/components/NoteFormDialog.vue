<template>
  <v-dialog :model-value="modelValue" max-width="520" @update:model-value="$emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="text-subtitle-1 font-weight-bold d-flex align-center justify-space-between pa-4 pb-2">
        <span>{{ note ? '编辑笔记' : '新建笔记' }}</span>
        <v-btn icon="mdi-close" variant="text" size="small" @click="$emit('update:modelValue', false)" />
      </v-card-title>
      <v-card-text class="px-4 pb-2">
        <v-text-field v-model="form.title" label="标题" variant="outlined" density="compact" class="mb-3" hide-details />
        <div class="field-label mb-2">内容</div>
        <EditorJs ref="contentEditor" v-model="form.content" placeholder="写下你的想法、待办或资料…" min-height="200px" />
      </v-card-text>
      <v-card-actions class="pa-4 pt-2">
        <v-btn v-if="note" color="error" variant="tonal" size="small" @click="remove">删除</v-btn>
        <v-spacer />
        <v-btn variant="text" size="small" @click="$emit('update:modelValue', false)">取消</v-btn>
        <v-btn color="primary" size="small" @click="submit">保存</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { inject, reactive, ref, watch } from 'vue'
import { useTodoStore } from '@/stores/todo.js'
import EditorJs from '@/components/common/EditorJs.vue'

const props = defineProps({ modelValue: Boolean, note: { type: Object, default: null } })
const emit = defineEmits(['update:modelValue'])
const store = useTodoStore()
const toast = inject('toast', () => {})
const contentEditor = ref(null)
const form = reactive({ title: '', content: '' })

watch(() => props.modelValue, (open) => {
  if (!open) return
  form.title = props.note ? props.note.title || '' : ''
  form.content = props.note ? props.note.content || '' : ''
})

async function submit() {
  const title = form.title.trim()
  const content = (await contentEditor.value?.save()) || ''
  if (!title && !content) { toast('请输入笔记内容'); return }
  try {
    if (props.note) await store.updateNote(props.note.id, { title, content })
    else await store.addNote({ title, content })
    emit('update:modelValue', false)
    toast('笔记已保存')
  } catch (e) {
    toast(e.message)
  }
}
async function remove() {
  if (!confirm('确定删除这条笔记？')) return
  try {
    await store.deleteNote(props.note.id)
    emit('update:modelValue', false)
    toast('已删除笔记')
  } catch (e) {
    toast(e.message)
  }
}
</script>

<style scoped>
.field-label { font-size: 12px; color: #6b7280; margin-bottom: 6px; font-weight: 500; }
</style>

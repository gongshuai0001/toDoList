<template>
  <div>
    <div class="section-head">
      <div class="section-title">我的笔记 <v-chip size="x-small" variant="outlined">{{ notes.length }}</v-chip></div>
      <button class="link-btn" @click="open()">+ 新建笔记</button>
    </div>
    <v-card class="note-list">
      <div v-for="n in notes" :key="n.id" class="note-item" @click="open(n)">
        <div class="note-title">{{ n.title || '无标题' }}</div>
        <div class="note-text">{{ editorPlainText(n.content) }}</div>
        <div class="note-time">{{ fmtDateTime(n.updatedAt) }}</div>
      </div>
      <EmptyState v-if="!notes.length" title="还没有笔记" description="记录一些临时的想法吧" />
    </v-card>

    <NoteFormDialog v-model="dialog" :note="editing" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useTodoStore } from '@/stores/todo.js'
import { fmtDateTime, editorPlainText } from '@/stores/todo-utils.js'
import EmptyState from '@/components/common/EmptyState.vue'
import NoteFormDialog from './components/NoteFormDialog.vue'

const store = useTodoStore()
const dialog = ref(false)
const editing = ref(null)
const notes = computed(() => store.notes.slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')))

function open(note = null) {
  editing.value = note
  dialog.value = true
}
</script>

<style scoped>
.section-head { display: flex; align-items: center; justify-content: space-between; margin: 0 2px 8px; }
.section-title { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
.link-btn { color: #2563eb; font-size: 12px; font-weight: 500; }
.note-item { padding: 13px 14px; border-bottom: 1px solid #e5e7eb; cursor: pointer; }
.note-item:last-child { border-bottom: none; }
.note-title { font-weight: 600; font-size: 14px; }
.note-text {
  font-size: 12px;
  color: #6b7280;
  margin-top: 4px;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.note-time { font-size: 11px; color: #9ca3af; margin-top: 7px; }
@media (min-width: 960px) {
  .section-head { margin-bottom: 12px; }
  .link-btn { cursor: pointer; }
  .note-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
    background: transparent;
    border: none;
    padding: 0;
  }
  .note-item {
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 12px;
    padding: 16px;
    transition: box-shadow 0.15s, transform 0.15s;
  }
  .note-item:hover { box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06); transform: translateY(-1px); }
  .note-item:last-child { border-bottom: 1px solid rgba(0, 0, 0, 0.06); }
  .note-title { font-size: 15px; }
  .note-text { font-size: 13px; }
  .note-list :deep(.empty) { grid-column: 1 / -1; background: #fff; border: 1px solid rgba(0, 0, 0, 0.06); border-radius: 12px; }
}
</style>

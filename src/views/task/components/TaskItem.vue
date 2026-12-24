<template>
  <div class="task-item" :class="{ 'is-done': task.done }" :style="{ '--q-color': quadrant.color }">
    <button
      class="check"
      :class="{ done: task.done }"
      :aria-label="task.done ? '取消完成' : '完成任务'"
      @click="$emit('toggle', task.id)"
    >
      <v-icon v-if="task.done" icon="mdi-check" size="12" color="white" />
    </button>

    <div class="task-body" @click="$emit('edit', task)">
      <div class="task-title">{{ task.title }}</div>
      <div class="task-meta">
        <span class="chip q" :style="{ color: quadrant.color }">{{ quadrant.name }}</span>
        <span v-if="task.category" class="chip">{{ task.category }}</span>
        <span v-if="task.planDate" class="chip" :class="{ warn: status === 'delayed' }">{{ fmtShort(task.planDate) }}</span>
        <span v-if="task.remindTime" class="chip">提醒 {{ task.remindTime }}</span>
        <span v-if="task.repeatDays && task.repeatDays.length" class="chip">
          每{{ task.repeatDays.map(d => WEEK[d - 1]).join('') }}
        </span>
        <span v-if="status === 'delayed'" class="chip warn">已延期</span>
        <span v-if="editorPlainText(task.description || task.desc)" class="badge">有描述</span>
      </div>
    </div>

    <v-btn icon="mdi-pencil-outline" variant="text" size="x-small" color="grey" @click="$emit('edit', task)" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { WEEK, quadrantOf, statusOf, fmtShort, editorPlainText } from '@/stores/todo-utils.js'

const props = defineProps({ task: { type: Object, required: true } })
defineEmits(['toggle', 'edit'])

const quadrant = computed(() => quadrantOf(props.task.quadrant))
const status = computed(() => statusOf(props.task))
</script>

<style scoped>
.task-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 11px 12px;
  border-bottom: 1px solid #e5e7eb;
  position: relative;
  background: #fff;
}
.task-item:last-child { border-bottom: none; }
.task-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: var(--q-color);
}
.check {
  width: 19px;
  height: 19px;
  border: 1.8px solid #cbd5e1;
  border-radius: 50%;
  flex: none;
  margin-top: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
}
.check.done {
  background: #10b981;
  border-color: #10b981;
}
.task-body { flex: 1; min-width: 0; cursor: pointer; }
.task-title { font-size: 14px; word-break: break-word; line-height: 1.4; }
.is-done .task-title { text-decoration: line-through; color: #6b7280; }
.task-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 5px; }
.chip {
  padding: 1px 7px;
  border-radius: 6px;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  font-size: 11px;
  color: #6b7280;
}
.chip.warn { color: #ef4444; background: #fef2f2; border-color: #fee2e2; }
.chip.q { background: transparent; border-color: currentColor; }
.badge {
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 10px;
  color: #6b7280;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
}
</style>

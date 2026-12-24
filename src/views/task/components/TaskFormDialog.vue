<template>
  <v-dialog :model-value="modelValue" max-width="480" @update:model-value="$emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="text-subtitle-1 font-weight-bold d-flex align-center justify-space-between pa-4 pb-2">
        <span>{{ task ? '编辑任务' : '新建任务' }}</span>
        <v-btn icon="mdi-close" variant="text" size="small" @click="$emit('update:modelValue', false)" />
      </v-card-title>

      <v-card-text class="px-4 pb-2">
        <v-text-field v-model="form.title" label="任务标题 *" variant="outlined" density="compact" class="mb-3" hide-details />

        <div class="field-label">优先级（四象限）</div>
        <div class="quad-grid mb-4">
          <button
            v-for="q in QUADRANTS"
            :key="q.id"
            type="button"
            class="quad-opt"
            :class="{ active: form.quadrant === q.id }"
            :style="{ '--q-color': q.color }"
            @click="form.quadrant = q.id"
          >
            <span class="dot" :style="{ background: q.color }" />
            <span>{{ q.name }}</span>
          </button>
        </div>

        <div class="field-label">任务分类 *</div>
        <div class="chips mb-4">
          <button
            v-for="c in categories"
            :key="c"
            type="button"
            class="choice"
            :class="{ active: form.category === c }"
            @click="form.category = c"
          >
            {{ c }}
          </button>
        </div>

        <div class="row mb-3">
          <v-text-field v-model="form.planDate" label="计划时间" type="date" variant="outlined" density="compact" hide-details />
          <v-text-field v-model="form.remindTime" label="提醒时间" type="time" variant="outlined" density="compact" clearable hide-details />
        </div>
        <div class="hint mb-4">H5 版本仅在页面打开时提醒，暂不支持后台推送</div>

        <div class="field-label">重复周期（可选）</div>
        <div class="week-row mb-2">
          <button
            v-for="(w, i) in WEEK"
            :key="w"
            type="button"
            class="week-btn"
            :class="{ active: form.repeatDays.includes(i + 1) }"
            @click="toggleWeek(i + 1)"
          >{{ w }}</button>
        </div>
        <div class="hint mb-4">完成任务后自动按所选星期生成下个周期任务</div>

        <div class="field-label mb-2">描述</div>
        <EditorJs ref="descEditor" v-model="form.description" placeholder="补充任务细节、步骤或参考资料…" min-height="110px" />
      </v-card-text>

      <v-card-actions class="pa-4 pt-2">
        <v-btn v-if="task" color="error" variant="tonal" size="small" @click="remove">删除</v-btn>
        <v-spacer />
        <v-btn variant="text" size="small" @click="$emit('update:modelValue', false)">取消</v-btn>
        <v-btn color="primary" size="small" @click="submit">保存</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { inject, reactive, ref, watch } from 'vue'
import { QUADRANTS, WEEK, todayStr } from '@/stores/todo-utils.js'
import { useTodoStore } from '@/stores/todo.js'
import EditorJs from '@/components/common/EditorJs.vue'

const props = defineProps({
  modelValue: Boolean,
  task: { type: Object, default: null },
  defaultDate: { type: String, default: '' },
  defaultCategory: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'saved'])
const store = useTodoStore()
const toast = inject('toast', () => {})

const descEditor = ref(null)
const form = reactive({
  title: '', quadrant: 1, category: '', planDate: todayStr(),
  remindTime: '', repeatDays: [], description: '',
})

watch(() => props.modelValue, (open) => {
  if (!open) return
  const source = props.task || {}
  form.title = source.title || ''
  form.quadrant = Number(source.quadrant) || 1
  form.category = source.category || props.defaultCategory || store.categories[0] || '日常'
  form.planDate = source.planDate || props.defaultDate || todayStr()
  form.remindTime = source.remindTime || ''
  form.repeatDays = Array.isArray(source.repeatDays) ? source.repeatDays.slice() : []
  form.description = source.description ?? source.desc ?? ''
})

function toggleWeek(day) {
  const i = form.repeatDays.indexOf(day)
  if (i >= 0) form.repeatDays.splice(i, 1)
  else form.repeatDays.push(day)
}

async function submit() {
  const title = form.title.trim()
  if (!title) { toast('请填写任务标题'); return }
  const description = (await descEditor.value?.save()) || ''
  const payload = {
    title,
    quadrant: Number(form.quadrant) || 1,
    category: form.category || store.categories[0] || '日常',
    planDate: form.planDate || todayStr(),
    remindTime: form.remindTime || '',
    repeatDays: form.repeatDays.slice().sort(),
    description,
  }
  try {
    if (props.task) {
      await store.updateTask(props.task.id, payload)
      toast('已保存修改')
    } else {
      await store.addTask(payload)
      toast('任务已创建')
    }
    emit('update:modelValue', false)
    emit('saved')
  } catch (e) {
    toast(e.message)
  }
}

async function remove() {
  if (!confirm('确定删除这条任务？')) return
  try {
    await store.deleteTask(props.task.id)
    emit('update:modelValue', false)
    emit('saved')
    toast('已删除任务')
  } catch (e) {
    toast(e.message)
  }
}
</script>

<style scoped>
.field-label { font-size: 12px; color: #6b7280; margin-bottom: 6px; font-weight: 500; }
.quad-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.quad-opt {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #f8fafc;
  font-size: 12px;
  text-align: left;
}
.quad-opt.active { border-color: var(--q-color); background: #fff; box-shadow: 0 0 0 1px var(--q-color) inset; }
.chips { display: flex; flex-wrap: wrap; gap: 7px; }
.choice {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  background: #f8fafc;
  font-size: 12px;
  color: #6b7280;
}
.choice.active { background: #eff6ff; border-color: #2563eb; color: #2563eb; font-weight: 500; }
.row { display: flex; gap: 8px; }
.row > * { flex: 1; min-width: 0; }
@media (max-width: 400px) {
  .row { flex-direction: column; }
}
.week-row { display: flex; gap: 6px; }
.week-btn {
  flex: 1;
  height: 34px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  background: #f8fafc;
  font-size: 12px;
  color: #6b7280;
}
.week-btn.active { background: #2563eb; border-color: #2563eb; color: #fff; }
.hint { font-size: 11px; color: #6b7280; line-height: 1.5; }
</style>

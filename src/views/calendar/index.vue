<template>
  <div>
    <div class="calendar-layout">
      <v-card>
        <div class="calendar-head">
          <v-btn icon="mdi-chevron-left" variant="text" size="small" @click="shiftMonth(-1)" />
          <div class="cal-title">{{ month.getFullYear() }}年{{ month.getMonth() + 1 }}月</div>
          <v-btn icon="mdi-chevron-right" variant="text" size="small" @click="shiftMonth(1)" />
        </div>
        <div class="cal-grid">
          <div v-for="w in WEEK" :key="w" class="cal-wd">{{ w }}</div>
          <button
            v-for="cell in cells"
            :key="cell.date"
            class="cal-day"
            :class="{ other: cell.other, today: cell.date === todayStr(), selected: cell.date === selected }"
            @click="selected = cell.date"
          >
            <span>{{ cell.day }}</span>
            <span class="cal-dots">
              <i v-for="(c, i) in cell.dots" :key="i" :style="{ background: c }" />
            </span>
          </button>
        </div>
      </v-card>

      <div class="day-panel">
        <div class="section-head">
          <div class="section-title">{{ fmtShort(selected) }} · {{ selected }}</div>
          <button class="link-btn" @click="addOnDay">+ 添加任务</button>
        </div>
        <v-card>
          <TaskItem
            v-for="t in dayTasks"
            :key="t.id"
            :task="t"
            @toggle="onToggle"
            @edit="editTask"
          />
          <EmptyState v-if="!dayTasks.length" description="这一天没有安排任务" />
        </v-card>
      </div>
    </div>

    <TaskFormDialog v-model="dialog" :task="editing" :default-date="selected" />
  </div>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import { useRouter } from 'vue-router'
import { WEEK, toDateStr, todayStr, fmtShort, statusOf, quadrantOf, sortTasks } from '@/stores/todo-utils.js'
import { useTodoStore } from '@/stores/todo.js'
import EmptyState from '@/components/common/EmptyState.vue'
import TaskItem from '@/views/task/components/TaskItem.vue'
import TaskFormDialog from '@/views/task/components/TaskFormDialog.vue'

const store = useTodoStore()
const router = useRouter()
const toast = inject('toast', () => {})
const month = ref(new Date())
const selected = ref(todayStr())
const dialog = ref(false)
const editing = ref(null)

const cells = computed(() => {
  const y = month.value.getFullYear()
  const m = month.value.getMonth()
  const start = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const prevDays = new Date(y, m, 0).getDate()
  const list = []
  for (let i = 0; i < 42; i++) {
    let day = i - start + 1
    let other = false
    let d
    if (day < 1) {
      other = true
      day = prevDays + day
      d = new Date(y, m - 1, day)
    } else if (day > days) {
      other = true
      day = day - days
      d = new Date(y, m + 1, day)
    } else {
      d = new Date(y, m, day)
    }
    const date = toDateStr(d)
    const tasks = store.tasks.filter((x) => x.planDate === date)
    const dots = tasks.slice(0, 3).map((x) => {
      const st = statusOf(x)
      return st === 'done' ? '#10B981' : st === 'delayed' ? '#EF4444' : quadrantOf(x.quadrant).color
    })
    list.push({ day, date, other, dots })
  }
  return list
})

const dayTasks = computed(() => sortTasks(store.tasks.filter((t) => t.planDate === selected.value)))

function shiftMonth(step) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + step, 1)
}
function addOnDay() {
  router.push({ name: 'task', query: { date: selected.value } })
}
function editTask(task) {
  editing.value = task
  dialog.value = true
}
async function onToggle(id) {
  try {
    const res = await store.toggleTask(id)
    toast(res.repeated ? '已完成，并生成下个周期任务' : res.done ? '已完成任务' : '已恢复为进行中')
  } catch (e) {
    toast(e.message)
  }
}
</script>

<style scoped>
.calendar-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; }
.cal-title { font-size: 15px; font-weight: 600; }
.cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; padding: 0 10px 12px; }
.cal-wd { text-align: center; font-size: 11px; color: #6b7280; padding: 4px 0; }
.cal-day {
  aspect-ratio: 1;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  font-size: 13px;
}
.cal-day.other { color: #cbd5e1; }
.cal-day.today { background: #eff6ff; color: #2563eb; font-weight: 600; }
.cal-day.selected { background: #2563eb; color: #fff; }
.cal-dots { display: flex; gap: 2px; }
.cal-dots i { width: 4px; height: 4px; border-radius: 50%; display: block; }
.section-head { display: flex; align-items: center; justify-content: space-between; margin: 0 2px 8px; }
.section-title { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
.link-btn { color: #2563eb; font-size: 12px; font-weight: 500; cursor: pointer; }
.day-panel { margin-top: 16px; }
@media (min-width: 960px) {
  .calendar-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }
  .day-panel { margin-top: 0; }
  .calendar-head { padding: 16px 20px; }
  .cal-title { font-size: 17px; }
  .cal-grid { padding: 0 16px 18px; gap: 5px; }
  .cal-wd { font-size: 12px; padding: 6px 0; }
  .cal-day { font-size: 14px; border-radius: 12px; aspect-ratio: auto; height: 60px; }
  .cal-dots i { width: 5px; height: 5px; }
}
</style>

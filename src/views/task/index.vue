<template>
  <div>
    <div class="task-toolbar mb-3">
      <div class="tabs">
        <button
          v-for="c in ['全部', ...store.categories]"
          :key="c"
          class="tab"
          :class="{ active: activeCat === c }"
          @click="activeCat = c"
        >{{ c }}</button>
        <button v-if="store.categories.length < 4" class="tab tab-add" @click="goCategories">+ 标签</button>
      </div>
      <v-btn class="pc-create" color="primary" prepend-icon="mdi-plus" rounded="lg" size="small" @click="openCreate()">
        新建任务
      </v-btn>
    </div>

    <div class="task-layout">
      <section class="task-col">
        <PageHeader title="进行中" color="#3B82F6" :count="active.length" />
        <v-card>
          <TaskItem
            v-for="t in active"
            :key="t.id"
            :task="t"
            @toggle="onToggle"
            @edit="openEdit"
          />
          <EmptyState v-if="!active.length" description="暂无进行中的任务" />
        </v-card>
      </section>

      <section class="task-col">
        <PageHeader title="已延期" color="#EF4444" :count="delayed.length" />
        <v-card>
          <TaskItem
            v-for="t in delayed"
            :key="t.id"
            :task="t"
            @toggle="onToggle"
            @edit="openEdit"
          />
          <EmptyState v-if="!delayed.length" description="暂无已延期的任务" />
        </v-card>
      </section>

      <section class="task-col">
        <PageHeader :title="showAllDone ? '已完成（全部）' : '今日完成'" color="#10B981" :count="shownDone.length">
          <template #action>
            <button v-if="done.length" class="link-btn" @click="showAllDone = !showAllDone">
              {{ showAllDone ? '只看今日完成' : '查看全部已完成' }}
            </button>
          </template>
        </PageHeader>
        <v-card>
          <TaskItem
            v-for="t in shownDone"
            :key="t.id"
            :task="t"
            @toggle="onToggle"
            @edit="openEdit"
          />
          <EmptyState v-if="!shownDone.length" description="暂无已完成任务" />
        </v-card>
      </section>
    </div>

    <EmptyState v-if="!all.length" title="清单还是空的" description="点右下角 + 或上方「新建任务」创建第一条任务" />

    <v-btn class="fab" color="primary" icon="mdi-plus" size="large" @click="openCreate()" />

    <TaskFormDialog
      v-model="dialog"
      :task="editing"
      :default-date="defaultDate"
      :default-category="activeCat === '全部' ? '' : activeCat"
    />
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTodoStore } from '@/stores/todo.js'
import { sortTasks, todayStr } from '@/stores/todo-utils.js'
import PageHeader from '@/components/common/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import TaskItem from './components/TaskItem.vue'
import TaskFormDialog from './components/TaskFormDialog.vue'

const store = useTodoStore()
const route = useRoute()
const router = useRouter()
const toast = inject('toast', () => {})

const activeCat = ref('全部')
const showAllDone = ref(false)
const dialog = ref(false)
const editing = ref(null)
const defaultDate = ref('')

const all = computed(() => store.tasks.filter((t) => activeCat.value === '全部' || t.category === activeCat.value))
const active = computed(() => {
  const t = todayStr()
  return sortTasks(all.value.filter((x) => !x.done && !(x.planDate && x.planDate < t)))
})
const delayed = computed(() => {
  const t = todayStr()
  return sortTasks(all.value.filter((x) => !x.done && x.planDate && x.planDate < t))
})
const done = computed(() => store.doneTasks.filter((t) => activeCat.value === '全部' || t.category === activeCat.value))
const shownDone = computed(() => showAllDone.value ? done.value : store.todayDoneTasks.filter((t) => activeCat.value === '全部' || t.category === activeCat.value))

function openCreate(date = '') {
  editing.value = null
  defaultDate.value = date
  dialog.value = true
}
function openEdit(task) {
  editing.value = task
  defaultDate.value = ''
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
function goCategories() {
  router.push({ name: 'mine', query: { manage: 'categories' } })
}

onMounted(() => {
  if (route.query.date) {
    openCreate(String(route.query.date))
    router.replace({ name: 'task' })
  }
})
watch(() => route.query.date, (d) => {
  if (d) {
    openCreate(String(d))
    router.replace({ name: 'task' })
  }
})
</script>

<style scoped>
.task-toolbar { display: flex; align-items: center; gap: 10px; }
.tabs { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; }
.tabs::-webkit-scrollbar { display: none; }
.tab {
  padding: 6px 13px;
  border-radius: 999px;
  font-size: 13px;
  color: #6b7280;
  background: #f1f5f9;
  white-space: nowrap;
  flex: none;
  cursor: pointer;
}
.tab.active { background: #2563eb; color: #fff; font-weight: 500; }
.tab-add { border: 1px dashed #cbd5e1; color: #6b7280; background: transparent; }
.link-btn { color: #2563eb; font-size: 12px; font-weight: 500; }
.task-col { margin-bottom: 16px; }
.pc-create { display: none !important; }
.fab {
  position: absolute;
  right: 18px;
  bottom: calc(82px + env(safe-area-inset-bottom));
  width: 52px !important;
  height: 52px !important;
  z-index: 5;
}
@media (min-width: 960px) {
  .tabs { gap: 8px; }
  .tab { padding: 7px 16px; font-size: 13px; }
  .pc-create { display: inline-flex !important; }
  .fab { display: none !important; }
  .task-layout {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    align-items: start;
  }
  .task-col { margin-bottom: 0; }
}
@media (min-width: 960px) and (max-width: 1180px) {
  .task-layout { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>

<template>
  <div class="app-frame">
    <AppSidebar />
    <div class="app-main">
      <AppHeader :title="route.meta.title" :subtitle="route.meta.subtitle" @export="store.exportData()">
        <template #actions>
          <span class="header-date">{{ todayLabel }}</span>
        </template>
      </AppHeader>
      <main class="app-scroll">
        <div class="page-container">
          <router-view />
        </div>
      </main>
      <AppNav />
    </div>
    <v-snackbar v-model="snackbar" :timeout="2200" location="top" :offset="64" color="grey-darken-4" rounded="lg">
      {{ message }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './AppHeader.vue'
import AppNav from './AppNav.vue'
import AppSidebar from './AppSidebar.vue'
import { useTodoStore } from '@/stores/todo.js'
import { todayStr } from '@/stores/todo-utils.js'

const route = useRoute()
const store = useTodoStore()
const snackbar = ref(false)
const message = ref('')
let reminderTimer = null

const todayLabel = computed(() => {
  const d = new Date()
  const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()]
  return `${todayStr()} ${week}`
})

function toast(text) {
  message.value = text
  snackbar.value = true
}
provide('toast', toast)

onMounted(() => {
  if ('Notification' in window && Notification.permission === 'default') {
    try { Notification.requestPermission() } catch (e) {}
  }
  reminderTimer = setInterval(() => {
    const fired = store.checkReminders()
    if (fired.length) toast('提醒：' + fired.join('、'))
  }, 30000)
})
onBeforeUnmount(() => {
  if (reminderTimer) clearInterval(reminderTimer)
})
</script>

<style scoped>
.header-date {
  display: none;
  font-size: 12px;
  color: #94a3b8;
  margin-right: 4px;
}
@media (min-width: 960px) {
  .header-date { display: inline; }
}
</style>

<template>
  <div class="app-frame">
    <AppHeader :title="route.meta.title" :subtitle="route.meta.subtitle" @export="store.exportData()" />
    <main class="app-scroll">
      <router-view />
    </main>
    <AppNav />
    <v-snackbar v-model="snackbar" :timeout="2200" location="top" color="grey-darken-4" rounded="lg">
      {{ message }}
    </v-snackbar>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, provide, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './AppHeader.vue'
import AppNav from './AppNav.vue'
import { useTodoStore } from '@/stores/todo.js'

const route = useRoute()
const store = useTodoStore()
const snackbar = ref(false)
const message = ref('')
let reminderTimer = null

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

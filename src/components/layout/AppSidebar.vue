<template>
  <aside class="sidebar app-sidebar">
    <div class="brand">
      <div class="brand-icon"><v-icon icon="mdi-format-list-checks" size="22" /></div>
      <div>
        <div class="brand-title">toDoList</div>
        <div class="brand-sub">四象限任务清单</div>
      </div>
    </div>

    <nav class="side-nav">
      <button
        v-for="item in items"
        :key="item.name"
        class="side-item"
        :class="{ active: route.name === item.name }"
        @click="router.push({ name: item.name })"
      >
        <v-icon :icon="item.icon" size="20" />
        <span>{{ item.title }}</span>
        <v-chip v-if="item.name === 'task' && pendingCount" size="x-small" class="ml-auto" color="primary" variant="tonal">
          {{ pendingCount }}
        </v-chip>
      </button>
    </nav>

    <div class="side-foot">
      <div class="user-box">
        <div class="avatar">{{ (auth.user?.username || 'U').slice(0, 1).toUpperCase() }}</div>
        <div class="user-meta">
          <div class="user-name">{{ auth.user?.username || '当前账号' }}</div>
          <div class="user-sub">云端已同步</div>
        </div>
      </div>
      <v-btn
        variant="text"
        size="small"
        prepend-icon="mdi-logout"
        class="logout-btn"
        @click="onLogout"
      >退出登录</v-btn>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { useTodoStore } from '@/stores/todo.js'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const store = useTodoStore()

const items = [
  { name: 'task', title: '任务', icon: 'mdi-format-list-checks' },
  { name: 'calendar', title: '日历', icon: 'mdi-calendar-month-outline' },
  { name: 'note', title: '笔记', icon: 'mdi-note-outline' },
  { name: 'share', title: '共享', icon: 'mdi-share-variant-outline' },
  { name: 'mine', title: '我的', icon: 'mdi-account-circle-outline' },
]

const pendingCount = computed(() => store.tasks.filter((t) => !t.done).length)

function onLogout() {
  auth.logout()
  store.reset()
  router.replace({ name: 'login' })
}
</script>

<style scoped>
.sidebar {
  width: 232px;
  flex: none;
  height: 100%;
  background: #fff;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  padding: 22px 14px 16px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 8px 26px;
}
.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #2563eb;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.brand-title { font-size: 17px; font-weight: 700; color: #1e293b; line-height: 1.2; }
.brand-sub { font-size: 11px; color: #94a3b8; margin-top: 3px; }
.side-nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.side-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 11px 12px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #64748b;
  font-size: 14px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s, color 0.15s;
}
.side-item:hover { background: #f1f5f9; color: #1e293b; }
.side-item.active { background: #eff6ff; color: #2563eb; font-weight: 600; }
.side-foot { border-top: 1px solid #eef2f7; padding-top: 14px; }
.user-box { display: flex; align-items: center; gap: 10px; padding: 0 6px; }
.avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #eff6ff;
  color: #2563eb;
  font-weight: 700;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}
.user-meta { min-width: 0; }
.user-name { font-size: 13px; font-weight: 600; color: #1e293b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.user-sub { font-size: 11px; color: #94a3b8; }
.logout-btn { width: 100%; margin-top: 10px; justify-content: flex-start; color: #64748b; }
</style>

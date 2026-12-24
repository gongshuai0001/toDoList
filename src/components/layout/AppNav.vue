<template>
  <nav class="bottom-nav">
    <v-btn
      v-for="item in items"
      :key="item.name"
      variant="text"
      class="nav-item"
      :class="{ active: route.name === item.name }"
      @click="router.push({ name: item.name })"
    >
      <v-icon :icon="item.icon" size="20" />
      <span>{{ item.title }}</span>
    </v-btn>
  </nav>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const items = [
  { name: 'task', title: '任务', icon: 'mdi-format-list-checks' },
  { name: 'calendar', title: '日历', icon: 'mdi-calendar-month-outline' },
  { name: 'note', title: '笔记', icon: 'mdi-note-outline' },
  { name: 'share', title: '共享', icon: 'mdi-share-variant-outline' },
  { name: 'mine', title: '我的', icon: 'mdi-account-circle-outline' },
]
</script>

<style scoped>
.bottom-nav {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: calc(64px + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1px solid #e5e7eb;
  display: flex;
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 8;
}
@media (min-width: 960px) {
  .bottom-nav { display: none; }
}
.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: #6b7280;
  font-size: 11px;
  height: 100% !important;
  border-radius: 0 !important;
  text-transform: none;
  letter-spacing: 0;
}
.nav-item.active {
  color: #2563eb;
  font-weight: 500;
}
</style>

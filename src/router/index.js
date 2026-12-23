import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/task' },
  {
    path: '/task',
    name: 'task',
    component: () => import('@/views/task/index.vue'),
    meta: { title: '任务', subtitle: '按四象限管理待办', icon: 'mdi-format-list-checks' },
  },
  {
    path: '/calendar',
    name: 'calendar',
    component: () => import('@/views/calendar/index.vue'),
    meta: { title: '日历', subtitle: '按月复盘日程', icon: 'mdi-calendar-month-outline' },
  },
  {
    path: '/note',
    name: 'note',
    component: () => import('@/views/note/index.vue'),
    meta: { title: '笔记', subtitle: '随手记录想法', icon: 'mdi-note-outline' },
  },
  {
    path: '/share',
    name: 'share',
    component: () => import('@/views/share/index.vue'),
    meta: { title: '共享', subtitle: '数据备份与同步预告', icon: 'mdi-share-variant-outline' },
  },
  {
    path: '/mine',
    name: 'mine',
    component: () => import('@/views/mine/index.vue'),
    meta: { title: '我的', subtitle: '设置与统计', icon: 'mdi-account-circle-outline' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.afterEach((to) => {
  document.title = (to.meta.title ? to.meta.title + ' · ' : '') + 'toDoList 任务清单'
})

export default router

import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { useTodoStore } from '@/stores/todo.js'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录' },
  },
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
    meta: { title: '共享', subtitle: '数据备份与同步', icon: 'mdi-share-variant-outline' },
  },
  {
    path: '/mine',
    name: 'mine',
    component: () => import('@/views/mine/index.vue'),
    meta: { title: '我的', subtitle: '账号与统计', icon: 'mdi-account-circle-outline' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.ready) await auth.restore()
  if (to.name === 'login') {
    return auth.isLoggedIn ? { name: 'task' } : true
  }
  if (!auth.isLoggedIn) return { name: 'login' }
  const todo = useTodoStore()
  if (!todo.loaded) {
    try { await todo.load() } catch (e) { /* 由页面提示网络异常 */ }
  }
  return true
})

router.afterEach((to) => {
  document.title = (to.meta.title ? to.meta.title + ' · ' : '') + 'toDoList 任务清单'
})

export default router

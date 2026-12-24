import { defineStore } from 'pinia'
import { request } from '@/api/request.js'
import { todayStr, toDateStr, pad } from './todo-utils.js'

function defaultState() {
  return { categories: ['日常', '工作'], tasks: [], notes: [], notified: {}, loading: false, loaded: false }
}

/**
 * 业务数据全部来自云端 API，页面访问的是本地镜像；每次写操作成功后同步镜像。
 */
export const useTodoStore = defineStore('todo', {
  state: defaultState,

  getters: {
    activeTasks: (s) => s.tasks.filter((t) => !t.done && !(t.planDate && t.planDate < todayStr())),
    delayedTasks: (s) => s.tasks.filter((t) => !t.done && t.planDate && t.planDate < todayStr()),
    doneTasks: (s) => s.tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')),
    todayDoneTasks: (s) => s.tasks.filter((t) => t.done && t.doneAt && toDateStr(new Date(t.doneAt)) === todayStr()),
    weekStat: (s) => {
      const weekStart = new Date()
      weekStart.setHours(0, 0, 0, 0)
      weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
      const weekEnd = new Date(weekStart.getTime() + 7 * 86400000)
      const planned = s.tasks.filter((t) => {
        if (!t.planDate) return false
        const d = new Date(t.planDate + 'T00:00:00')
        return d >= weekStart && d < weekEnd
      })
      const done = planned.filter((t) => t.done)
      return {
        done: done.length,
        rate: planned.length ? Math.round((done.length / planned.length) * 100) : 0,
        remaining: s.tasks.filter((t) => !t.done).length,
      }
    },
    levelInfo: (s) => {
      const total = s.tasks.filter((t) => t.done).length
      return { level: Math.floor(total / 10) + 1, progress: total % 10, total }
    },
    quadrantStat: (s) => {
      const done = s.tasks.filter((t) => t.done)
      return [1, 2, 3, 4].map((id) => done.filter((t) => Number(t.quadrant) === id).length)
    },
  },

  actions: {
    /** 登录后拉取全量数据。 */
    async load() {
      this.loading = true
      try {
        const data = await request('/state')
        this.categories = data.categories && data.categories.length ? data.categories : ['日常', '工作']
        this.tasks = data.tasks || []
        this.notes = data.notes || []
        this.loaded = true
      } finally {
        this.loading = false
      }
    },

    reset() {
      this.$patch(defaultState())
    },

    async addTask(payload) {
      const task = await request('/tasks', { method: 'POST', body: JSON.stringify(payload) })
      this.tasks.push(task)
      return task
    },

    async updateTask(id, patch) {
      const task = await request('/tasks/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(patch) })
      const i = this.tasks.findIndex((x) => x.id === id)
      if (i >= 0) this.tasks[i] = task
      return task
    },

    async toggleTask(id) {
      const data = await request('/tasks/' + encodeURIComponent(id) + '/toggle', { method: 'POST' })
      const i = this.tasks.findIndex((x) => x.id === id)
      if (i >= 0) this.tasks[i] = data.task
      else this.tasks.push(data.task)
      if (data.repeatedTask && !this.tasks.some((x) => x.id === data.repeatedTask.id)) {
        this.tasks.push(data.repeatedTask)
      }
      return { repeated: Boolean(data.repeatedTask), done: Boolean(data.task.done) }
    },

    async deleteTask(id) {
      await request('/tasks/' + encodeURIComponent(id), { method: 'DELETE' })
      this.tasks = this.tasks.filter((t) => t.id !== id)
    },

    async addNote(payload) {
      const note = await request('/notes', { method: 'POST', body: JSON.stringify(payload) })
      this.notes.push(note)
      return note
    },

    async updateNote(id, patch) {
      const note = await request('/notes/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(patch) })
      const i = this.notes.findIndex((x) => x.id === id)
      if (i >= 0) this.notes[i] = note
      return note
    },

    async deleteNote(id) {
      await request('/notes/' + encodeURIComponent(id), { method: 'DELETE' })
      this.notes = this.notes.filter((n) => n.id !== id)
    },

    async addCategory(name) {
      const clean = String(name || '').trim()
      if (!clean || this.categories.includes(clean) || clean === '全部' || this.categories.length >= 4) return false
      const data = await request('/categories', {
        method: 'PUT',
        body: JSON.stringify({ categories: [...this.categories, clean] }),
      })
      this.categories = data.categories
      await this.load()
      return true
    },

    async deleteCategory(name) {
      const data = await request('/categories', {
        method: 'PUT',
        body: JSON.stringify({ categories: this.categories.filter((c) => c !== name) }),
      })
      this.categories = data.categories
      await this.load()
    },

    buildExportPayload() {
      return {
        app: 'toDoList',
        version: 1,
        exportedAt: new Date().toISOString(),
        categories: this.categories.slice(),
        tasks: this.tasks.slice(),
        notes: this.notes.slice(),
      }
    },

    exportData() {
      const blob = new Blob([JSON.stringify(this.buildExportPayload(), null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'todolist-backup-' + todayStr() + '.json'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },

    async importData(data) {
      if (!data || !Array.isArray(data.tasks)) return { ok: false, message: '文件格式无效' }
      const res = await request('/import', { method: 'POST', body: JSON.stringify(data) })
      this.categories = res.categories || ['日常', '工作']
      this.tasks = res.tasks || []
      this.notes = res.notes || []
      this.notified = {}
      return { ok: true, count: this.tasks.length }
    },

    async clearAll() {
      await request('/clear', { method: 'POST' })
      this.tasks = []
      this.notes = []
      this.notified = {}
    },

    checkReminders() {
      const now = new Date()
      const hm = pad(now.getHours()) + ':' + pad(now.getMinutes())
      const t = todayStr()
      const fired = []
      this.tasks.forEach((x) => {
        const key = x.id + '@' + t + '@' + hm
        if (!x.done && x.remindTime === hm && x.planDate <= t && !this.notified[key]) {
          this.notified[key] = true
          fired.push(x.title)
          if ('Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification('toDoList 任务提醒', { body: x.title })
            } catch (e) {}
          }
        }
      })
      if (fired.length) {
        const keys = Object.keys(this.notified)
        if (keys.length > 200) {
          this.notified = Object.fromEntries(keys.slice(-100).map((k) => [k, true]))
        }
      }
      return fired
    },
  },
})

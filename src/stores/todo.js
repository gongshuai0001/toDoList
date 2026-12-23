import { defineStore } from 'pinia'
import {
  STORAGE_KEY,
  todayStr,
  uid,
  toDateStr,
  nextRepeatDate,
  pad,
} from './todo-utils.js'

function defaultState() {
  return { version: 1, categories: ['日常', '工作'], tasks: [], notes: [], notified: {} }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return defaultState()
    return Object.assign(defaultState(), data, {
      categories: Array.isArray(data.categories) ? data.categories : ['日常', '工作'],
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
      notes: Array.isArray(data.notes) ? data.notes : [],
      notified: data.notified && typeof data.notified === 'object' ? data.notified : {},
    })
  } catch (e) {
    return defaultState()
  }
}

export const useTodoStore = defineStore('todo', {
  state: () => loadState(),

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
    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          version: 1,
          categories: this.categories,
          tasks: this.tasks,
          notes: this.notes,
          notified: this.notified,
        }))
        return true
      } catch (e) {
        return false
      }
    },

    addTask(payload) {
      const task = Object.assign({
        id: uid(),
        done: false,
        doneAt: null,
        createdAt: new Date().toISOString(),
      }, payload)
      this.tasks.push(task)
      this.save()
      return task
    },

    updateTask(id, patch) {
      const t = this.tasks.find((x) => x.id === id)
      if (!t) return
      Object.assign(t, patch)
      this.save()
    },

    toggleTask(id) {
      const t = this.tasks.find((x) => x.id === id)
      if (!t) return { repeated: false, done: false }
      t.done = !t.done
      t.doneAt = t.done ? new Date().toISOString() : null
      let repeated = false
      if (t.done && t.repeatDays && t.repeatDays.length) {
        const next = nextRepeatDate(t.planDate, t.repeatDays)
        if (next) {
          this.tasks.push(Object.assign({}, t, {
            id: uid(),
            done: false,
            doneAt: null,
            planDate: next,
            createdAt: new Date().toISOString(),
          }))
          repeated = true
        }
      }
      this.save()
      return { repeated, done: t.done }
    },

    deleteTask(id) {
      this.tasks = this.tasks.filter((t) => t.id !== id)
      this.save()
    },

    addNote(payload) {
      const note = Object.assign({ id: uid(), title: '', content: '', updatedAt: new Date().toISOString() }, payload)
      this.notes.push(note)
      this.save()
      return note
    },

    updateNote(id, patch) {
      const n = this.notes.find((x) => x.id === id)
      if (!n) return
      Object.assign(n, patch, { updatedAt: new Date().toISOString() })
      this.save()
    },

    deleteNote(id) {
      this.notes = this.notes.filter((n) => n.id !== id)
      this.save()
    },

    addCategory(name) {
      const clean = String(name || '').trim()
      if (!clean || this.categories.includes(clean) || clean === '全部' || this.categories.length >= 4) return false
      this.categories.push(clean)
      this.save()
      return true
    },

    deleteCategory(name) {
      this.categories = this.categories.filter((c) => c !== name)
      const fallback = this.categories[0] || '未分类'
      this.tasks.forEach((t) => {
        if (t.category === name) t.category = fallback
      })
      this.save()
    },

    buildExportPayload() {
      return {
        app: 'toDoList',
        version: 1,
        exportedAt: new Date().toISOString(),
        categories: this.categories,
        tasks: this.tasks,
        notes: this.notes,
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

    importData(data) {
      if (!data || !Array.isArray(data.tasks)) return { ok: false, message: '文件格式无效' }
      this.categories = Array.isArray(data.categories) && data.categories.length
        ? data.categories.slice(0, 6)
        : ['日常', '工作']
      this.tasks = data.tasks
      this.notes = Array.isArray(data.notes) ? data.notes : []
      this.notified = {}
      this.save()
      return { ok: true, count: this.tasks.length }
    },

    clearAll() {
      this.tasks = []
      this.notes = []
      this.notified = {}
      this.save()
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
        this.save()
      }
      return fired
    },
  },
})

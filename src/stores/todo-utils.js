export const STORAGE_KEY = 'todolist_h5_v1'

export const QUADRANTS = [
  { id: 1, name: '紧急重要', color: '#EF4444' },
  { id: 2, name: '重要不紧急', color: '#3B82F6' },
  { id: 3, name: '紧急不重要', color: '#F59E0B' },
  { id: 4, name: '不紧急不重要', color: '#9CA3AF' },
]

export const WEEK = ['一', '二', '三', '四', '五', '六', '日']

export function pad(n) {
  return String(n).padStart(2, '0')
}

export function toDateStr(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

export function todayStr() {
  return toDateStr(new Date())
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function quadrantOf(id) {
  return QUADRANTS.find((q) => q.id === Number(id)) || QUADRANTS[3]
}

export function statusOf(t) {
  if (t.done) return 'done'
  if (t.planDate && t.planDate < todayStr()) return 'delayed'
  return 'active'
}

export function sortTasks(arr) {
  return arr.slice().sort((a, b) => {
    const da = a.planDate || '9999'
    const db = b.planDate || '9999'
    if (da !== db) return da.localeCompare(db)
    return Number(a.quadrant) - Number(b.quadrant)
  })
}

export function fmtShort(ds) {
  if (!ds) return ''
  const t = todayStr()
  const tom = toDateStr(new Date(Date.now() + 86400000))
  const yd = toDateStr(new Date(Date.now() - 86400000))
  if (ds === t) return '今天'
  if (ds === tom) return '明天'
  if (ds === yd) return '昨天'
  const p = ds.split('-')
  return p[1] + '月' + p[2] + '日'
}

export function fmtDateTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

export function nextRepeatDate(planDate, repeatDays) {
  if (!repeatDays || !repeatDays.length) return null
  const d = new Date((planDate || todayStr()) + 'T00:00:00')
  for (let i = 1; i <= 14; i++) {
    const n = new Date(d.getTime() + i * 86400000)
    const wd = ((n.getDay() + 6) % 7) + 1
    if (repeatDays.includes(wd)) return toDateStr(n)
  }
  return null
}

/** 从 Editor.js JSON 或旧版纯文本中提取可读纯文本，用于列表摘要与空值判断。 */
export function editorPlainText(raw) {
  const s = String(raw || '').trim()
  if (!s) return ''
  if (s.startsWith('{')) {
    try {
      const parsed = JSON.parse(s)
      if (parsed && Array.isArray(parsed.blocks)) {
        const collect = (node) => {
          if (typeof node === 'string') return node.replace(/<[^>]*>/g, ' ')
          if (!node || typeof node !== 'object') return ''
          return [node.text, node.content, ...(Array.isArray(node.items) ? node.items.map(collect) : [])]
            .filter(Boolean).join(' ')
        }
        return parsed.blocks.map((b) => collect(b.data).trim()).filter(Boolean)
          .join('\n').replace(/\s+/g, ' ').trim()
      }
    } catch { /* 非 JSON 按纯文本处理 */ }
  }
  return s
}

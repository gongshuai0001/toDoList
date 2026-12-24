export const DEFAULT_CATEGORIES = ['日常', '工作']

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
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/** 计算重复任务的下个计划日期（向后最多找 14 天）。 */
export function nextRepeatDate(planDate, repeatDays) {
  if (!Array.isArray(repeatDays) || !repeatDays.length) return null
  const d = new Date((planDate || todayStr()) + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return null
  for (let i = 1; i <= 14; i++) {
    const n = new Date(d.getTime() + i * 86400000)
    const wd = ((n.getDay() + 6) % 7) + 1
    if (repeatDays.includes(wd)) return toDateStr(n)
  }
  return null
}

export function rowToTask(row) {
  if (!row) return null
  let repeatDays = []
  try { repeatDays = JSON.parse(row.repeat_days || '[]') } catch { repeatDays = [] }
  return {
    id: row.id,
    title: row.title,
    quadrant: row.quadrant,
    category: row.category,
    planDate: row.plan_date || '',
    remindTime: row.remind_time || '',
    repeatDays,
    description: row.description || '',
    done: Boolean(row.done),
    doneAt: row.done_at || null,
    createdAt: row.created_at,
  }
}

export function rowToNote(row) {
  if (!row) return null
  return {
    id: row.id,
    title: row.title || '',
    content: row.content || '',
    updatedAt: row.updated_at,
  }
}

/** 把前端传入的任务字段规整为数据库字段。 */
export function normalizeTaskFields(input = {}) {
  return {
    title: String(input.title || '').trim().slice(0, 200),
    quadrant: Math.min(4, Math.max(1, Number(input.quadrant) || 4)),
    category: String(input.category || DEFAULT_CATEGORIES[0]).trim().slice(0, 40) || DEFAULT_CATEGORIES[0],
    plan_date: String(input.planDate || '').slice(0, 10),
    remind_time: String(input.remindTime || '').slice(0, 5),
    repeat_days: JSON.stringify(
      Array.isArray(input.repeatDays)
        ? [...new Set(input.repeatDays.map(Number).filter((n) => n >= 1 && n <= 7))]
        : []
    ),
    description: String(input.description ?? input.desc ?? '').slice(0, 10000),
  }
}

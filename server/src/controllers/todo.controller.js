import { getDb } from '../db/connection.js'
import {
  DEFAULT_CATEGORIES,
  uid,
  nextRepeatDate,
  rowToTask,
  rowToNote,
  normalizeTaskFields,
} from '../utils/todo-helpers.js'

const ok = (res, data) => res.json({ success: true, data })
const fail = (res, status, message) => res.status(status).json({ success: false, message })

function getCategories(db, userId) {
  return db.prepare('SELECT name FROM categories WHERE user_id = ? ORDER BY sort_order, id')
    .all(userId).map((r) => r.name)
}

/** 一次拉取当前用户全部业务数据。 */
export function getState(req, res) {
  const db = getDb()
  const uidVal = req.userId
  const categories = getCategories(db, uidVal)
  const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at')
    .all(uidVal).map(rowToTask)
  const notes = db.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC')
    .all(uidVal).map(rowToNote)
  return ok(res, { categories, tasks, notes })
}

export function createTask(req, res) {
  const fields = normalizeTaskFields(req.body)
  if (!fields.title) return fail(res, 400, '任务标题不能为空')
  const db = getDb()
  const id = uid()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO tasks (id, user_id, title, quadrant, category, plan_date, remind_time,
      repeat_days, description, done, done_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
  `).run(
    id, req.userId, fields.title, fields.quadrant, fields.category, fields.plan_date,
    fields.remind_time, fields.repeat_days, fields.description, now
  )
  return ok(res, rowToTask(db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, req.userId)))
}

export function updateTask(req, res) {
  const db = getDb()
  const current = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId)
  if (!current) return fail(res, 404, '任务不存在')
  const fields = normalizeTaskFields({ ...rowToTask(current), ...req.body })
  if (!fields.title) return fail(res, 400, '任务标题不能为空')
  const done = req.body?.done === undefined ? current.done : (req.body.done ? 1 : 0)
  const doneAt = done ? (current.done_at || new Date().toISOString()) : null
  db.prepare(`
    UPDATE tasks SET title = ?, quadrant = ?, category = ?, plan_date = ?, remind_time = ?,
      repeat_days = ?, description = ?, done = ?, done_at = ?
    WHERE id = ? AND user_id = ?
  `).run(
    fields.title, fields.quadrant, fields.category, fields.plan_date, fields.remind_time,
    fields.repeat_days, fields.description, done, doneAt, req.params.id, req.userId
  )
  return ok(res, rowToTask(db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId)))
}

/** 切换完成状态；带重复周期时自动生成下个周期任务。 */
export function toggleTask(req, res) {
  const db = getDb()
  const current = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId)
  if (!current) return fail(res, 404, '任务不存在')
  const done = current.done ? 0 : 1
  const doneAt = done ? new Date().toISOString() : null
  db.prepare('UPDATE tasks SET done = ?, done_at = ? WHERE id = ? AND user_id = ?')
    .run(done, doneAt, req.params.id, req.userId)

  let repeatedTask = null
  if (done) {
    let repeatDays = []
    try { repeatDays = JSON.parse(current.repeat_days || '[]') } catch { repeatDays = [] }
    const next = nextRepeatDate(current.plan_date, repeatDays)
    if (next) {
      const newId = uid()
      const now = new Date().toISOString()
      db.prepare(`
        INSERT INTO tasks (id, user_id, title, quadrant, category, plan_date, remind_time,
          repeat_days, description, done, done_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?)
      `).run(
        newId, req.userId, current.title, current.quadrant, current.category, next,
        current.remind_time, current.repeat_days, current.description, now
      )
      repeatedTask = rowToTask(db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(newId, req.userId))
    }
  }
  const task = rowToTask(db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId))
  return ok(res, { task, repeatedTask })
}

export function deleteTask(req, res) {
  const db = getDb()
  const info = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(req.params.id, req.userId)
  if (!info.changes) return fail(res, 404, '任务不存在')
  return ok(res, { id: req.params.id })
}

export function createNote(req, res) {
  const db = getDb()
  const id = uid()
  const now = new Date().toISOString()
  db.prepare('INSERT INTO notes (id, user_id, title, content, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, req.userId, String(req.body?.title || '').slice(0, 200), String(req.body?.content || '').slice(0, 30000), now)
  return ok(res, rowToNote(db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(id, req.userId)))
}

export function updateNote(req, res) {
  const db = getDb()
  const current = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId)
  if (!current) return fail(res, 404, '笔记不存在')
  const now = new Date().toISOString()
  db.prepare('UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .run(
      req.body?.title === undefined ? current.title : String(req.body.title).slice(0, 200),
      req.body?.content === undefined ? current.content : String(req.body.content).slice(0, 30000),
      now, req.params.id, req.userId
    )
  return ok(res, rowToNote(db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.userId)))
}

export function deleteNote(req, res) {
  const db = getDb()
  const info = db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(req.params.id, req.userId)
  if (!info.changes) return fail(res, 404, '笔记不存在')
  return ok(res, { id: req.params.id })
}

/** 全量设置分类标签（最多 4 个），并迁移已删除分类下的任务。 */
export function updateCategories(req, res) {
  const input = Array.isArray(req.body?.categories) ? req.body.categories : []
  const cleaned = [...new Set(input.map((c) => String(c || '').trim()).filter((c) => c && c !== '全部'))].slice(0, 4)
  if (!cleaned.length) return fail(res, 400, '至少保留一个分类标签')
  const db = getDb()
  const userId = req.userId
  db.transaction(() => {
    db.prepare('DELETE FROM categories WHERE user_id = ?').run(userId)
    const insert = db.prepare('INSERT INTO categories (user_id, name, sort_order) VALUES (?, ?, ?)')
    cleaned.forEach((name, i) => insert.run(userId, name, i))
    const fallback = cleaned[0]
    const tasks = db.prepare('SELECT id, category FROM tasks WHERE user_id = ?').all(userId)
    const update = db.prepare('UPDATE tasks SET category = ? WHERE id = ? AND user_id = ?')
    tasks.forEach((t) => { if (!cleaned.includes(t.category)) update.run(fallback, t.id, userId) })
  })()
  return ok(res, { categories: getCategories(db, userId) })
}

/** 导入备份：覆盖当前用户的分类、任务与笔记。 */
export function importData(req, res) {
  const body = req.body || {}
  if (!Array.isArray(body.tasks)) return fail(res, 400, '文件格式无效：缺少 tasks 数组')
  const db = getDb()
  const userId = req.userId
  const categoriesInput = Array.isArray(body.categories) && body.categories.length ? body.categories : DEFAULT_CATEGORIES
  const categories = [...new Set(categoriesInput.map((c) => String(c || '').trim()).filter((c) => c && c !== '全部'))].slice(0, 4)
  if (!categories.length) categories.push(...DEFAULT_CATEGORIES)
  const notesInput = Array.isArray(body.notes) ? body.notes : []

  db.transaction(() => {
    db.prepare('DELETE FROM tasks WHERE user_id = ?').run(userId)
    db.prepare('DELETE FROM notes WHERE user_id = ?').run(userId)
    db.prepare('DELETE FROM categories WHERE user_id = ?').run(userId)
    const insertCat = db.prepare('INSERT INTO categories (user_id, name, sort_order) VALUES (?, ?, ?)')
    categories.forEach((name, i) => insertCat.run(userId, name, i))

    const now = new Date().toISOString()
    const insertTask = db.prepare(`
      INSERT INTO tasks (id, user_id, title, quadrant, category, plan_date, remind_time,
        repeat_days, description, done, done_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    body.tasks.forEach((t) => {
      const f = normalizeTaskFields(t)
      if (!f.title) return
      insertTask.run(
        uid(), userId, f.title, f.quadrant, categories.includes(f.category) ? f.category : categories[0],
        f.plan_date, f.remind_time, f.repeat_days, f.description,
        t.done ? 1 : 0, t.doneAt || (t.done ? now : null), t.createdAt || now
      )
    })
    const insertNote = db.prepare('INSERT INTO notes (id, user_id, title, content, updated_at) VALUES (?, ?, ?, ?, ?)')
    notesInput.forEach((n) => {
      insertNote.run(uid(), userId, String(n?.title || '').slice(0, 200), String(n?.content || '').slice(0, 30000), n?.updatedAt || now)
    })
  })()
  return getState(req, res)
}

/** 清空当前用户的任务与笔记（保留分类设置）。 */
export function clearAll(req, res) {
  const db = getDb()
  db.transaction(() => {
    db.prepare('DELETE FROM tasks WHERE user_id = ?').run(req.userId)
    db.prepare('DELETE FROM notes WHERE user_id = ?').run(req.userId)
  })()
  return ok(res, { cleared: true })
}

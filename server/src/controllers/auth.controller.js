import { getDb } from '../db/connection.js'
import { DEFAULT_CATEGORIES } from '../utils/todo-helpers.js'
import { hashPassword, verifyPassword, signToken } from '../utils/auth.js'

const ok = (res, data) => res.json({ success: true, data })

export function register(req, res) {
  const username = String(req.body?.username || '').trim()
  const password = String(req.body?.password || '')
  if (username.length < 2 || username.length > 30) {
    return res.status(400).json({ success: false, message: '用户名需为 2-30 个字符' })
  }
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ success: false, message: '密码需至少 6 位' })
  }
  const db = getDb()
  if (db.prepare('SELECT id FROM users WHERE username = ?').get(username)) {
    return res.status(409).json({ success: false, message: '用户名已被占用' })
  }
  const now = new Date().toISOString()
  const result = db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)')
    .run(username, hashPassword(password), now)
  const userId = Number(result.lastInsertRowid)
  const insertCat = db.prepare('INSERT INTO categories (user_id, name, sort_order) VALUES (?, ?, ?)')
  DEFAULT_CATEGORIES.forEach((name, i) => insertCat.run(userId, name, i))
  return ok(res, { token: signToken(userId), user: { id: userId, username } })
}

export function login(req, res) {
  const username = String(req.body?.username || '').trim()
  const password = String(req.body?.password || '')
  if (!username || !password) {
    return res.status(400).json({ success: false, message: '请输入用户名和密码' })
  }
  const db = getDb()
  const user = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username)
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' })
  }
  return ok(res, { token: signToken(user.id), user: { id: user.id, username: user.username } })
}

export function me(req, res) {
  const db = getDb()
  const user = db.prepare('SELECT id, username, created_at FROM users WHERE id = ?').get(req.userId)
  if (!user) return res.status(401).json({ success: false, message: '用户不存在' })
  return ok(res, { id: user.id, username: user.username, createdAt: user.created_at })
}

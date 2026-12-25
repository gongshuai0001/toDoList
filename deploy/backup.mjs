import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

const appRoot = '/opt/todolist'
const dbPath = process.env.DB_PATH || path.join(appRoot, 'server/data/todolist.db')
const backupDir = process.env.BACKUP_DIR || path.join(appRoot, 'backups')

if (!fs.existsSync(dbPath)) {
  console.log('[backup] database not found:', dbPath)
  process.exit(0)
}

fs.mkdirSync(backupDir, { recursive: true })
const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
const target = path.join(backupDir, `todolist-${stamp}.db`)

const db = new Database(dbPath, { readonly: true })
await db.backup(target)
db.close()

const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000
for (const name of fs.readdirSync(backupDir)) {
  if (!name.startsWith('todolist-') || !name.endsWith('.db')) continue
  const file = path.join(backupDir, name)
  if (fs.statSync(file).mtimeMs < cutoff) fs.unlinkSync(file)
}

console.log('[backup] ok:', target)

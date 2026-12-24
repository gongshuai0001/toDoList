import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { config } from '../config/index.js'
import { initSchema } from './schema.js'

let db = null

/** 惰性获取 SQLite 连接，首次访问时自动建表。 */
export function getDb() {
  if (db) return db
  fs.mkdirSync(path.dirname(config.dbPath), { recursive: true })
  db = new Database(config.dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  initSchema(db)
  return db
}

export function closeDb() {
  if (db) {
    db.close()
    db = null
  }
}

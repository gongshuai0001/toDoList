import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { config } from '../config/index.js'

let db = null

/** 惰性获取 SQLite 连接。当前版本无业务表，仅保留技术栈能力。 */
export function getDb() {
  if (db) return db
  fs.mkdirSync(path.dirname(config.dbPath), { recursive: true })
  db = new Database(config.dbPath)
  db.pragma('journal_mode = WAL')
  return db
}

export function closeDb() {
  if (db) {
    db.close()
    db = null
  }
}

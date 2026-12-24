import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const secretPath = path.resolve(__dirname, '../../data/.secret')
const TOKEN_TTL = 30 * 24 * 60 * 60 * 1000 // 30 天

/** 获取签名密钥：优先环境变量，否则持久化到 server/data/.secret，避免重启后登录态失效。 */
function getSecret() {
  if (process.env.TODOLIST_SECRET) return process.env.TODOLIST_SECRET
  fs.mkdirSync(path.dirname(secretPath), { recursive: true })
  if (!fs.existsSync(secretPath)) {
    fs.writeFileSync(secretPath, crypto.randomBytes(32).toString('hex'), { mode: 0o600 })
  }
  return fs.readFileSync(secretPath, 'utf8').trim()
}

/** 密码加盐哈希（scrypt）。 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return salt + ':' + hash
}

/** 校验密码，使用常量时间比较。 */
export function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':')
  if (parts.length !== 2) return false
  const hash = crypto.scryptSync(String(password), parts[0], 64)
  const expected = Buffer.from(parts[1], 'hex')
  return hash.length === expected.length && crypto.timingSafeEqual(hash, expected)
}

function b64url(input) {
  return Buffer.from(input).toString('base64url')
}

/** 签发无状态访问令牌。 */
export function signToken(userId) {
  const payload = b64url(JSON.stringify({ uid: userId, exp: Date.now() + TOKEN_TTL }))
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url')
  return payload + '.' + sig
}

/** 校验令牌，返回 userId；无效或过期返回 null。 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const expected = crypto.createHmac('sha256', getSecret()).update(parts[0]).digest('base64url')
  const a = Buffer.from(parts[1])
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'))
    if (!data.uid || !data.exp || data.exp < Date.now()) return null
    return data.uid
  } catch {
    return null
  }
}

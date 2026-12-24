import { verifyToken } from '../utils/auth.js'

/** Bearer Token 鉴权，通过后在 req.userId 挂载用户 ID。 */
export function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  const userId = verifyToken(token)
  if (!userId) {
    return res.status(401).json({ success: false, message: '登录已过期，请重新登录' })
  }
  req.userId = userId
  next()
}

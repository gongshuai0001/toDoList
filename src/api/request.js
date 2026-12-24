const BASE_URL = '/api'
const TOKEN_KEY = 'todolist_token_v1'
let onUnauthorized = null

/** 由应用入口注入登录页跳转逻辑，避免请求模块与路由模块循环依赖。 */
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

/**
 * 统一 API 请求封装：自动附带 Bearer Token，401 时清除登录态并跳转登录页。
 */
export async function request(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: 'Bearer ' + token } : {}),
    ...(options.headers || {}),
  }
  let res
  try {
    res = await fetch(BASE_URL + path, { ...options, headers })
  } catch {
    throw new Error('无法连接服务器，请检查网络或服务状态')
  }
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && !path.startsWith('/auth/')) {
    setToken('')
    onUnauthorized?.()
  }
  if (!res.ok || data.success === false) {
    throw new Error(data.message || '请求失败（' + res.status + '）')
  }
  return data.data
}

const BASE_URL = '/api'

/**
 * 统一请求封装。当前版本数据存于浏览器 localStorage，尚未调用业务接口。
 */
export async function request(path, options = {}) {
  const res = await fetch(BASE_URL + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.success === false) {
    throw new Error(data.message || '请求失败（' + res.status + '）')
  }
  return data
}

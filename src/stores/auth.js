import { defineStore } from 'pinia'
import { request, setToken, getToken } from '@/api/request.js'

/** 账号会话：Token 存于 localStorage，业务数据全部来自服务端。 */
export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: getToken(),
    user: null,
    ready: false,
  }),
  getters: {
    isLoggedIn: (s) => Boolean(s.token),
  },
  actions: {
    async restore() {
      if (!this.token) {
        this.ready = true
        return false
      }
      try {
        this.user = await request('/auth/me')
        this.ready = true
        return true
      } catch {
        this.logout()
        this.ready = true
        return false
      }
    },
    async login(username, password) {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      this.token = data.token
      this.user = data.user
      setToken(data.token)
      return data.user
    },
    async register(username, password) {
      const data = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
      this.token = data.token
      this.user = data.user
      setToken(data.token)
      return data.user
    },
    logout() {
      this.token = ''
      this.user = null
      setToken('')
    },
  },
})

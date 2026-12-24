<template>
  <div class="login-page">
    <v-card class="login-card" rounded="xl" flat>
      <div class="brand">
        <div class="brand-icon"><v-icon icon="mdi-format-list-checks" size="26" /></div>
        <div class="brand-title">toDoList 任务清单</div>
        <div class="brand-sub">云端同步 · 四象限待办</div>
      </div>

      <div class="mode-tabs">
        <button :class="{ active: mode === 'login' }" @click="switchMode('login')">登录</button>
        <button :class="{ active: mode === 'register' }" @click="switchMode('register')">注册账号</button>
      </div>

      <v-text-field
        v-model="username"
        label="用户名"
        prepend-inner-icon="mdi-account-outline"
        variant="outlined"
        density="compact"
        class="mb-3"
        hide-details
        @keyup.enter="submit"
      />
      <v-text-field
        v-model="password"
        label="密码"
        type="password"
        prepend-inner-icon="mdi-lock-outline"
        variant="outlined"
        density="compact"
        hide-details
        @keyup.enter="submit"
      />
      <div v-if="error" class="error-text">{{ error }}</div>

      <v-btn color="primary" block rounded="lg" class="mt-4" :loading="submitting" @click="submit">
        {{ mode === 'login' ? '登录' : '注册并进入' }}
      </v-btn>
      <div class="login-foot">数据保存在云端服务器，按账号独立隔离</div>
    </v-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.js'
import { useTodoStore } from '@/stores/todo.js'

const router = useRouter()
const auth = useAuthStore()
const todo = useTodoStore()
const mode = ref('login')
const username = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)

function switchMode(m) {
  mode.value = m
  error.value = ''
}

async function submit() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = '请输入用户名和密码'
    return
  }
  submitting.value = true
  try {
    if (mode.value === 'login') await auth.login(username.value.trim(), password.value)
    else await auth.register(username.value.trim(), password.value)
    await todo.load()
    router.replace({ name: 'task' })
  } catch (e) {
    error.value = e.message || '操作失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: #e8edf5;
}
.login-card {
  width: 100%;
  max-width: 380px;
  padding: 32px 26px 26px;
  border: 1px solid #e2e8f0;
}
.brand { text-align: center; margin-bottom: 24px; }
.brand-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: #2563eb;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 10px;
}
.brand-title { font-size: 18px; font-weight: 600; color: #1e293b; }
.brand-sub { font-size: 12px; color: #64748b; margin-top: 4px; }
.mode-tabs {
  display: flex;
  background: #f1f5f9;
  border-radius: 10px;
  padding: 3px;
  margin-bottom: 18px;
}
.mode-tabs button {
  flex: 1;
  padding: 8px;
  border: none;
  background: transparent;
  border-radius: 8px;
  font-size: 13px;
  color: #64748b;
  cursor: pointer;
}
.mode-tabs button.active { background: #fff; color: #2563eb; font-weight: 500; }
.error-text { color: #dc2626; font-size: 12px; margin-top: 10px; }
.login-foot { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 16px; }
</style>

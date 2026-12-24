<template>
  <div class="login-page">
    <div class="login-shell">
      <section class="login-aside">
        <div class="aside-brand">
          <div class="aside-icon"><v-icon icon="mdi-format-list-checks" size="26" /></div>
          <span>toDoList 任务清单</span>
        </div>
        <h2 class="aside-title">把每一天，<br>安排得明明白白</h2>
        <p class="aside-desc">四象限优先级、日历视图、重复任务与笔记，一处记录，多端同步。</p>
        <div class="feature-list">
          <div class="feature"><v-icon icon="mdi-view-grid-outline" size="18" />四象限分类，轻重缓急一目了然</div>
          <div class="feature"><v-icon icon="mdi-calendar-check-outline" size="18" />日历与重复周期，日程不遗漏</div>
          <div class="feature"><v-icon icon="mdi-cloud-check-outline" size="18" />云端账号隔离，手机电脑随时接续</div>
        </div>
      </section>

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
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: #e8edf5;
}
.login-shell { width: 100%; max-width: 380px; }
.login-aside { display: none; }
.login-card {
  width: 100%;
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

@media (min-width: 960px) {
  .login-page { padding: 40px; }
  .login-shell {
    max-width: 940px;
    display: grid;
    grid-template-columns: 1fr 400px;
    gap: 36px;
    align-items: center;
  }
  .login-aside {
    display: block;
    padding: 16px 12px;
    color: #fff;
  }
  .aside-brand { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 600; margin-bottom: 40px; }
  .aside-icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .aside-title { font-size: 34px; line-height: 1.35; font-weight: 700; margin: 0 0 16px; }
  .aside-desc { font-size: 14px; line-height: 1.7; color: rgba(255, 255, 255, 0.82); margin: 0 0 36px; }
  .feature-list { display: flex; flex-direction: column; gap: 14px; }
  .feature { display: flex; align-items: center; gap: 10px; font-size: 13px; color: rgba(255, 255, 255, 0.9); }
  .login-card { padding: 36px 32px 30px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.1); }
  .login-page {
    background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 45%, #60a5fa 100%);
  }
}
</style>

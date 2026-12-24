import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router/index.js'
import vuetify from './plugins/vuetify.js'
import { setUnauthorizedHandler } from './api/request.js'
import './styles/main.scss'

setUnauthorizedHandler(() => {
  if (router.currentRoute.value.name !== 'login') router.push({ name: 'login' })
})

createApp(App).use(createPinia()).use(router).use(vuetify).mount('#app')

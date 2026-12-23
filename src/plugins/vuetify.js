import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import { zhHans } from 'vuetify/locale'

export default createVuetify({
  locale: {
    locale: 'zh-Hans',
    messages: { 'zh-Hans': zhHans },
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#2563EB',
          secondary: '#424242',
          accent: '#3B82F6',
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
          info: '#0288D1',
          surface: '#FFFFFF',
          background: '#F3F5F9',
        },
      },
      dark: {
        dark: true,
        colors: {
          primary: '#90CAF9',
          secondary: '#BDBDBD',
          accent: '#64B5F6',
          success: '#81C784',
          warning: '#FFB74D',
          error: '#E57373',
          info: '#4FC3F7',
          background: '#121212',
          surface: '#1E1E1E',
        },
      },
    },
  },
  defaults: {
    VCard: { elevation: 0, rounded: 'lg' },
    VBtn: { rounded: 'lg' },
  },
})

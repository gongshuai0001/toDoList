import { startServer } from './app.js'

/** 独立后端进程入口（PM2 / 生产部署使用），Electron 内嵌仍走 createApp/startServer。 */
startServer().catch((err) => {
  console.error('[toDoList API] 启动失败:', err)
  process.exitCode = 1
})

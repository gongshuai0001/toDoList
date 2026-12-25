import express from 'express'
import cors from 'cors'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { config } from './config/index.js'
import routes from './routes/index.js'
import { notFound, errorHandler } from './middlewares/error.middleware.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** 创建 Express 应用，供 Electron 主进程内嵌调用，也可独立启动。 */
export function createApp() {
  const app = express()

  app.use(cors())
  app.use(express.json({ limit: '1mb' }))
  app.use('/api', routes)

  if (config.isProd && fs.existsSync(config.distPath)) {
    app.use(express.static(config.distPath))
    app.get('*', (req, res) => res.sendFile(path.join(config.distPath, 'index.html')))
  }

  app.use(notFound)
  app.use(errorHandler)
  return app
}

/** 启动 HTTP 服务。 */
export function startServer(port = config.port) {
  const app = createApp()
  return new Promise((resolve) => {
    const server = app.listen(port, config.host, () => {
      console.log(`[toDoList API] http://${config.host}:${port}`)
      resolve(server)
    })
  })
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  startServer().catch((err) => {
    console.error('[toDoList API] 启动失败:', err)
    process.exitCode = 1
  })
}

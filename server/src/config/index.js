import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(__dirname, '../..')

export const config = {
  port: Number(process.env.PORT) || 3001,
  host: process.env.HOST || (process.env.NODE_ENV === 'production' ? '127.0.0.1' : '0.0.0.0'),
  dbPath: process.env.DB_PATH || path.join(serverRoot, 'data', 'todolist.db'),
  distPath: process.env.TODOLIST_DIST || path.resolve(serverRoot, '..', 'dist'),
  isProd: process.env.NODE_ENV === 'production',
}

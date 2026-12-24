import express from 'express'
import * as auth from '../controllers/auth.controller.js'
import * as todo from '../controllers/todo.controller.js'
import { authRequired } from '../middlewares/auth.middleware.js'

const router = express.Router()

router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', time: new Date().toISOString() })
})

router.post('/auth/register', auth.register)
router.post('/auth/login', auth.login)

router.use(authRequired)

router.get('/auth/me', auth.me)
router.get('/state', todo.getState)
router.post('/import', todo.importData)
router.post('/clear', todo.clearAll)
router.put('/categories', todo.updateCategories)

router.post('/tasks', todo.createTask)
router.put('/tasks/:id', todo.updateTask)
router.post('/tasks/:id/toggle', todo.toggleTask)
router.delete('/tasks/:id', todo.deleteTask)

router.post('/notes', todo.createNote)
router.put('/notes/:id', todo.updateNote)
router.delete('/notes/:id', todo.deleteNote)

export default router

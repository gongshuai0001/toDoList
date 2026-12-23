export function notFound(req, res) {
  res.status(404).json({ success: false, message: '接口不存在' })
}

export function errorHandler(err, req, res, next) {
  console.error('[toDoList API]', err)
  res.status(500).json({ success: false, message: err.message || '服务器内部错误' })
}

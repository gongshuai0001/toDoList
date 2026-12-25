module.exports = {
  apps: [
    {
      name: 'todolist-api',
      cwd: '/opt/todolist',
      script: 'server/src/start.js',
      interpreter: 'node',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        HOST: '127.0.0.1',
        DB_PATH: '/opt/todolist/server/data/todolist.db',
      },
      max_memory_restart: '300M',
      error_file: '/var/log/todolist/error.log',
      out_file: '/var/log/todolist/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
  ],
}

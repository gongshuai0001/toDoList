# toDoList

前后端分离的任务清单应用。前端为 Vue 3 + Vuetify 3 + Pinia + Vue Router + ECharts，后端为 Express 4 + SQLite（better-sqlite3，WAL），支持 Web 版与 Electron 桌面版。

## 功能

| 页面 | 路径 | 说明 |
|---|---|---|
| 登录 / 注册 | `/login` | 账号登录，Token 鉴权，用户数据隔离 |
| 任务 | `/task` | 四象限优先级、分类标签、进行中/已延期/已完成分区、计划时间、提醒时间、重复周期、描述 |
| 日历 | `/calendar` | 月视图、日期标记、按日查看与添加任务 |
| 笔记 | `/note` | 随手记录想法，支持增删改 |
| 共享 | `/share` | 云端同步说明与数据导入导出 |
| 我的 | `/mine` | 账号与退出、等级、本周统计、四象限分布、分类管理、导入导出与清空 |

## 前后端分离架构

- 前端：`src/stores/todo.js` 通过 `src/api/request.js` 调用 `/api/*`，本地仅保留数据镜像与登录 Token（`todolist_token_v1`）。
- 后端：`server/src/` 分层 `routes → controllers → utils/db`，数据库表 `users / categories / tasks / notes`，所有业务查询均带 `user_id` 隔离。
- 开发态：Vite 5173 提供前端并通过 `/api` 代理到 Express 3001。
- 生产态：`NODE_ENV=production` 时 Express 直接托管 `dist/`，单端口同源运行，适合部署到云服务器并通过公网 IP 访问。

### 主要接口

| 方法与路径 | 说明 |
|---|---|
| `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/auth/me` | 注册、登录、会话校验 |
| `GET /api/state` | 一次拉取当前用户的分类、任务、笔记 |
| `POST/PUT/DELETE /api/tasks`、`POST /api/tasks/:id/toggle` | 任务 CRUD 与完成切换（自动按重复周期生成下个任务） |
| `POST/PUT/DELETE /api/notes` | 笔记 CRUD |
| `PUT /api/categories` | 设置分类标签（最多 4 个）并迁移任务归属 |
| `POST /api/import`、`POST /api/clear` | 导入恢复与清空 |

## 开发与部署

```bash
npm install
npm run dev            # 开发：Web 5173 + API 3001
npm run build          # 构建前端到 dist/
NODE_ENV=production PORT=3001 npm start  # 生产：单端口托管前端与 API

npm run electron:rebuild  # 桌面版首次：为 Electron 编译 better-sqlite3
npm run electron:dev      # 桌面版开发
npm run electron:build    # 打包当前平台安装包
```

### 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3001` | 后端监听端口 |
| `DB_PATH` | `server/data/todolist.db` | SQLite 数据库文件路径 |
| `TODOLIST_DIST` | `../dist` | 生产态前端静态目录 |
| `TODOLIST_SECRET` | `server/data/.secret` | Token 签名密钥（建议生产环境显式设置） |

云端部署时，用 Nginx 托管静态资源或直接用 Express 单端口服务，并只对外开放 80/443；Express 监听 `127.0.0.1`，数据库文件定期备份。

## 目录结构

```
toDoList/
├── electron/             # Electron 主进程与预加载
├── server/src/           # routes / controllers / middlewares / db / utils
├── src/
│   ├── api/              # 统一请求封装与 Token 管理
│   ├── stores/           # auth.js 会话、todo.js 业务镜像
│   ├── views/            # 按页面功能分类，含 login/
│   └── ...
└── vite.config.js
```

## ABI 注意

`better-sqlite3` 为原生模块：Web 版用 Node ABI（`npm rebuild better-sqlite3`），Electron 版用 Electron ABI（`npm run electron:rebuild`）。切换运行方式时需重新编译。

# toDoList

基于 Vue 3 + Vuetify 3 + Pinia + Vue Router + ECharts 的任务清单应用，支持 Vite Web 版与 Electron 桌面版打包。项目仅保留技术栈骨架，不含其他业务代码。

## 功能

| 页面 | 路径 | 说明 |
|---|---|---|
| 任务 | `/task` | 四象限优先级、分类标签、进行中/已延期/已完成分区、计划时间、提醒时间、重复周期、描述 |
| 日历 | `/calendar` | 月视图、日期标记、按日查看与添加任务 |
| 笔记 | `/note` | 随手记录想法，支持增删改 |
| 共享 | `/share` | 本地版数据备份与导入导出入口 |
| 我的 | `/mine` | 等级、本周统计、四象限分布、分类管理、数据导入导出与清空 |

## 数据存储

数据保存在当前浏览器的 `localStorage`（键 `todolist_h5_v1`），不上传服务器。可通过「导出」生成 JSON 备份，通过「导入」覆盖恢复。

## 开发命令

```bash
npm install
npm run dev            # Web 版：API 3001 / Web 5173
npm run build          # 构建前端
npm start              # 生产模式（NODE_ENV=production，单端口托管）

npm run electron:rebuild  # 首次：为 Electron 编译 better-sqlite3
npm run electron:dev      # 桌面版开发
npm run electron:build    # 打包当前平台安装包
```

## 目录结构

```
toDoList/
├── electron/             # Electron 主进程与预加载
├── server/src/           # Express 最小骨架（routes → controllers → services → db）
├── src/
│   ├── api/ components/ plugins/ router/ stores/ styles/
│   └── views/            # 按页面功能分类，复杂页面含 components/ 子目录
└── vite.config.js
```

## ABI 注意

`better-sqlite3` 为原生模块：Web 版用 Node ABI（`npm rebuild better-sqlite3`），Electron 版用 Electron ABI（`npm run electron:rebuild`）。切换运行方式时需重新编译。

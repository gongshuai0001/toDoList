#!/usr/bin/env bash
# 阿里云 Ubuntu 24.04 轻量应用服务器一键部署脚本，需以 root 执行
set -euo pipefail

APP_DIR=/opt/todolist
REPO=https://github.com/gongshuai0001/toDoList.git

echo "==> 1/7 安装基础依赖"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg git build-essential python3 nginx

echo "==> 2/7 安装 Node.js 22（better-sqlite3@13 要求 Node >= 22）"
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v
npm -v
npm config set registry https://registry.npmmirror.com
npm install -g pm2

echo "==> 3/7 拉取代码"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone "$REPO" "$APP_DIR"
fi
cd "$APP_DIR"

echo "==> 4/7 安装依赖并构建前端（跳过 Electron 二进制下载）"
ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci
npm run build

echo "==> 5/7 配置 Nginx"
mkdir -p /var/log/todolist
cp "$APP_DIR/deploy/nginx.conf" /etc/nginx/sites-available/todolist
ln -sfn /etc/nginx/sites-available/todolist /etc/nginx/sites-enabled/todolist
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx
systemctl reload nginx

echo "==> 6/7 启动后端（PM2 守护，仅监听 127.0.0.1:3001）"
pm2 delete todolist-api >/dev/null 2>&1 || true
pm2 start "$APP_DIR/ecosystem.config.cjs"
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true
pm2 save

echo "==> 7/7 配置每日 3 点自动备份 SQLite（保留 14 天）"
CRON_LINE="0 3 * * * node $APP_DIR/deploy/backup.mjs >> /var/log/todolist/backup.log 2>&1"
(crontab -l 2>/dev/null | grep -v 'deploy/backup.mjs' || true; echo "$CRON_LINE") | crontab -
node "$APP_DIR/deploy/backup.mjs"

echo ""
echo "==> 部署完成！请确认阿里云轻量控制台【防火墙】已放行 TCP 80（以及 SSH 22）"
echo "    访问地址：http://$(curl -s -4 ifconfig.me 2>/dev/null || echo '<服务器公网IP>')"
echo "    常用命令：pm2 status / pm2 logs todolist-api / pm2 restart todolist-api"

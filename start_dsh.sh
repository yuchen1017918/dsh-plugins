#!/bin/bash

# ═══════════════════════════════════════════════════════════════════════════
# DeepSeek Harness 一体化启动脚本（参考 ~/start_hermes.sh 风格）
# 用法: ~/start_dsh.sh [start|stop|status|logs]
# Web UI: http://127.0.0.1:3080 （Windows 浏览器直接访问）
# ═══════════════════════════════════════════════════════════════════════════

echo -e "\033[38;5;39m"
cat <<'EOF'
╭──────────────────────────────────────────────────────────────────────────────╮
│             .                                                                 │
│            ":"                                                                │
│          ___:____     |"\/"|                                                  │
│        ,'        `.    \  /                                                   │
│        |  O        \___/  |                                                   │
│      ~^~^~^~^~^~^~^~^~^~^~^~^~                                               │
│                                                                               │
│          DeepSeek Harness 启动脚本          ~/start_dsh.sh                     │
│          Web UI: http://127.0.0.1:3080                                        │
╰──────────────────────────────────────────────────────────────────────────────╯
EOF
echo -e "\033[0m"

# 颜色定义
GREEN=$'\033[1;32m'
YELLOW=$'\033[1;33m'
RED=$'\033[1;31m'
CYAN=$'\033[1;36m'
NC=$'\033[0m'

# 路径常量
REPO_DIR=~/workspace/deepseek-harness
PNPM=~/.npm-global/bin/pnpm
PORT=3080
LOG_FILE=~/.dsh/web.log
LOCK_FILE=/tmp/start_dsh.lock

########################### 子命令: stop / status / logs ###########################
is_running() {
    curl -s -o /dev/null --max-time 2 "http://127.0.0.1:${PORT}/"
}

kill_dsh() {
    # 杀掉 tmux 托管会话 + 监听端口的进程 + 残留进程树（pnpm → sh → node）
    tmux kill-session -t dsh-web 2>/dev/null
    local PORT_PID
    PORT_PID=$(ss -tlnp 2>/dev/null | grep ":${PORT} " | grep -oP 'pid=\K[0-9]+' | sort -u | head -1)
    [ -n "$PORT_PID" ] && kill -9 "$PORT_PID" 2>/dev/null
    pgrep -f 'apps/cli/src/bin.ts web' | xargs -r kill -9 2>/dev/null
    pgrep -f "pnpm dsh web" | xargs -r kill -9 2>/dev/null
    rm -f "$LOCK_FILE"
}

case "${1:-start}" in
    stop)
        if is_running; then
            kill_dsh
            sleep 1
            echo "${GREEN}✅ DeepSeek Harness 已停止${NC}"
        else
            echo "${YELLOW}⚠️ DeepSeek Harness 未在运行${NC}"
        fi
        exit 0
        ;;
    status)
        if is_running; then
            PID=$(ss -tlnp 2>/dev/null | grep ":${PORT} " | grep -oP 'pid=\K[0-9]+' | sort -u | head -1)
            echo "${GREEN}✅ DeepSeek Harness 运行中${NC}"
            echo "${CYAN}访问地址: http://127.0.0.1:${PORT}  (pid ${PID:-?})${NC}"
        else
            echo "${RED}❌ DeepSeek Harness 未运行${NC}"
            echo "${CYAN}启动命令: ~/start_dsh.sh${NC}"
        fi
        exit 0
        ;;
    logs)
        if [ -f "$LOG_FILE" ]; then
            tail -n 50 "$LOG_FILE"
        else
            echo "${YELLOW}⚠️ 无日志文件: $LOG_FILE${NC}"
        fi
        exit 0
        ;;
    start|"")
        ;;
    *)
        echo "用法: ~/start_dsh.sh [start|stop|status|logs]"
        exit 1
        ;;
esac

########################### 单实例检测（只检测一遍） ###########################
# 检测是否已有启动脚本在运行，避免重复启动冲突
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
    # 检查持锁者是否为启动脚本实例（排除自身）；若不是（残留锁），自动清除后继续
    STALE=1
    for p in $(fuser "$LOCK_FILE" 2>/dev/null); do
        [ "$p" = "$$" ] && continue   # 排除当前脚本进程自身
        if ps -p "$p" -o cmd= 2>/dev/null | grep -q "start_dsh"; then
            STALE=0
        fi
    done
    if [ "$STALE" = "1" ]; then
        echo "${YELLOW}⚠️ 检测到残留锁（无启动脚本实例），自动清除后继续${NC}"
        rm -f "$LOCK_FILE"
        exec 9>"$LOCK_FILE"
        if ! flock -n 9; then
            echo "${RED}❌ 仍无法获取锁，请检查后重试${NC}"
            exit 1
        fi
    else
        echo "${YELLOW}⚠️ 已有启动脚本正在运行，请勿重复启动${NC}"
        exit 1
    fi
fi

########################### 0. 已在运行则直接提示 ###########################
if is_running; then
    PID=$(ss -tlnp 2>/dev/null | grep ":${PORT} " | grep -oP 'pid=\K[0-9]+' | sort -u | head -1)
    echo "${GREEN}✅ DeepSeek Harness 已在运行，无需重复启动${NC}"
    echo "${CYAN}访问地址: http://127.0.0.1:${PORT}  (pid ${PID:-?})${NC}"
    exit 0
fi

########################### 1. 清理残留端口进程 ###########################
PIDS=$(ss -tlnp 2>/dev/null | grep ":${PORT} " | grep -oP 'pid=\K[0-9]+' | sort -u)
if [ -n "$PIDS" ]; then
    echo "${YELLOW}🔄 端口 $PORT 被残留进程占用，正在清理: $PIDS${NC}"
    kill -9 $PIDS 2>/dev/null
    sleep 1
fi

########################### 2. 加固加载完整环境变量 ###########################
# 加载交互式shell环境，补齐 node/pnpm 路径
if [ -f "$HOME/.bash_profile" ]; then
    source "$HOME/.bash_profile" 2>/dev/null
fi
if [ -f "$HOME/.bashrc" ]; then
    source "$HOME/.bashrc" 2>/dev/null
fi
# 强制补充本地工具路径（WSL本机 pnpm 优先于 Windows 侧透传的 pnpm）
export PATH="$HOME/.npm-global/bin:$PATH"

########################### 3. 目录与依赖检查 ###########################
echo "${CYAN}----------------------------------------${NC}"
echo "${CYAN}检查 DeepSeek Harness 运行环境...${NC}"
echo "${CYAN}----------------------------------------${NC}"

if [ ! -d "$REPO_DIR" ]; then
    echo "${RED}❌ 仓库目录不存在 $REPO_DIR，终止启动${NC}"
    exit 1
fi
if [ ! -x "$PNPM" ]; then
    echo "${RED}❌ WSL 本机 pnpm 不存在 $PNPM，终止启动${NC}"
    echo "${CYAN}安装命令: npm i -g pnpm@11.7.0${NC}"
    exit 1
fi
if [ ! -d "$REPO_DIR/packages" ]; then
    echo "${RED}❌ 依赖未安装或目录结构异常，终止启动${NC}"
    echo "${CYAN}排查命令: cd $REPO_DIR && $PNPM install && $PNPM run build${NC}"
    exit 1
fi
echo "${GREEN}✅ 环境检查通过（仓库 + pnpm + 依赖）${NC}"

########################### 4. 启动 dsh web（tmux 独立会话托管） ###########################
cd "$REPO_DIR" || exit 1

# 动态获取局域网 IP（mirrored 网络模式下 WSL 与 Windows 共享 IP，
# 手机访问 http://<此IP>:3080 需要 trusted-host 声明通过浏览器信任栅栏）
LAN_IP=$(hostname -I | grep -oE '192\.168\.[0-9]+\.[0-9]+' | head -1)
[ -z "$LAN_IP" ] && LAN_IP=$(hostname -I | awk '{print $1}')

# 启动前清空历史日志，防止日志文件持续膨胀
> "$LOG_FILE"
echo "${CYAN}正在启动 DeepSeek Harness Web UI（tmux 会话托管）...${NC}"
echo "${CYAN}监听 0.0.0.0:${PORT}（mirrored 网络下局域网移动端直连，防火墙限本网段）${NC}"

# 判断会话是否存在，不存在则新建后台会话（tmux server 与终端窗口解耦，
# 关闭终端后服务仍由 systemd user 会话托管，避免 WSL 清理孤儿进程）
# 注: dsh 开发预览版 CLI 拒绝 --host 0.0.0.0（防网络级 RCE），局域网访问走
# 官方组合接缝: dsh-lan 插件的 cordis.yml overlay 覆盖 webserver 绑定 +
# 注入 crypto.randomUUID polyfill（非安全上下文的浏览器无此 API 会启动即崩）。
# 防火墙已限制 3080 只放行家庭网段 192.168.3.0/24。
if tmux has-session -t dsh-web 2>/dev/null; then
    # 会话存在 ≠ 服务活着：崩溃/重启后可能残留死会话（内部进程已退出）。
    # 以端口为准：服务没在跑就清掉死会话重建，否则下次手动启动会白等 30 秒后报失败。
    if is_running; then
        echo "${CYAN}Tmux 会话 dsh-web 已存在且服务在跑，复用${NC}"
    else
        echo "${YELLOW}⚠️ Tmux 会话 dsh-web 存在但服务已死，清理死会话后重建${NC}"
        tmux kill-session -t dsh-web 2>/dev/null
        sleep 1
        tmux new-session -d -s dsh-web "cd $REPO_DIR && $PNPM dsh web --patch $HOME/workspace/dsh-lan/cordis.yml --trusted-host ${LAN_IP}:${PORT} >> $LOG_FILE 2>&1"
        sleep 2
    fi
else
    tmux new-session -d -s dsh-web "cd $REPO_DIR && $PNPM dsh web --patch $HOME/workspace/dsh-lan/cordis.yml --trusted-host ${LAN_IP}:${PORT} >> $LOG_FILE 2>&1"
    sleep 2
fi

# 循环检测服务是否就绪（首次启动需加载插件树，最多等 30 秒）
CHECK_COUNT=0
MAX_CHECK=15
while [ $CHECK_COUNT -lt $MAX_CHECK ]; do
    sleep 2
    CHECK_COUNT=$((CHECK_COUNT + 1))
    if is_running; then
        break
    fi
done

# 启动状态校验
if is_running; then
    # 二次复核：webserver 在早 boot 窗口就绑定端口，curl 通过不代表插件树加载完成——
    # 插件树随后崩溃时进程退出、端口消失。多等几秒再验一次 + 查日志崩溃痕迹，防"假成功"。
    sleep 5
    if ! is_running; then
        echo "${RED}❌ 服务在就绪检测后崩溃（插件树加载失败），启动失败${NC}"
        echo "${CYAN}最近日志:${NC}"
        tail -n 25 "$LOG_FILE"
        exit 2
    fi
    if grep -qE "ERR_MODULE_NOT_FOUND|ELIFECYCLE|Command failed with exit code|plugin tree failed to load" "$LOG_FILE" 2>/dev/null; then
        echo "${RED}❌ 日志检测到崩溃痕迹，启动失败${NC}"
        echo "${CYAN}最近日志:${NC}"
        tail -n 25 "$LOG_FILE"
        exit 2
    fi
    PID=$(ss -tlnp 2>/dev/null | grep ":${PORT} " | grep -oP 'pid=\K[0-9]+' | sort -u | head -1)
    echo "${GREEN}✅ DeepSeek Harness 启动成功，tmux 会话 dsh-web 常驻${NC}"
    echo "${CYAN}本机访问: http://127.0.0.1:${PORT}  (pid ${PID:-?})${NC}"
    echo "${CYAN}移动端访问: http://${LAN_IP}:${PORT}  (同一局域网, 防火墙需放行 ${PORT})${NC}"
    echo "${CYAN}日志路径: $LOG_FILE${NC}"
    echo "${CYAN}查看运行会话: tmux attach -t dsh-web${NC}"
else
    echo "${RED}❌ DeepSeek Harness 启动失败，请查看日志排查${NC}"
    echo "${CYAN}查看日志: tail -n 100 $LOG_FILE${NC}"
    exit 2
fi

echo -e "${CYAN}\n========================================${NC}"
echo "${GREEN}✅ DeepSeek Harness 启动完成${NC}"
echo "${CYAN}========================================${NC}"
echo "${CYAN}首次使用提示: Web UI → 设置 → 模型 粘贴 DeepSeek API 密钥${NC}"
echo "${CYAN}停止服务: ~/start_dsh.sh stop | 状态: ~/start_dsh.sh status${NC}"
echo -n "${CYAN}按回车键退出...${NC}"
# 仅在交互式终端下等待回车（无 TTY 环境如后台调用时直接退出）
if [ -t 0 ]; then
    read </dev/tty
fi
exit 0

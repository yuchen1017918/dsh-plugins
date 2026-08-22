# dsh-aqua-sync

跨 origin 同步 [dsh-client-ui-aqua](https://www.npmjs.com/package/dsh-client-ui-aqua) 的壁纸与设置。

Aqua 的设置存浏览器 localStorage、视频壁纸存 IndexedDB，二者都按 origin（协议+主机+端口）隔离——用 `127.0.0.1:3080`、`localhost:3080`、`192.168.3.9:3080` 访问时各是独立存储，背景图互不相通。本插件在宿主侧加一对 HTTP 路由做快照存储，客户端在页面加载时拉取/推送，使壁纸与设置跨 origin 生效。

## 机制

| 路由 | 内容 |
|---|---|
| `GET/PUT /aqua-sync/state` | JSON 快照 `{settings, blobMarker, updatedAt}`（≤6MB） |
| `GET/PUT /aqua-sync/blob` | 视频壁纸原始字节（≤30MB） |

- 数据落 `$DSH_HOME/aqua-sync/{state.json, wallpaper.bin}`（0600）。
- 客户端 boot：本地键全空 → 拉快照 + blob 写本地 → 刷新一次；本地有 → 与服务端比对去重后推送。
- 每 5s 轮询本地指纹，变化即推（写时传播，跨 origin 延迟 ≤5s）。
- 全部请求静默容错（未登录 302/路由缺失则跳过）；登录门禁（dsh-webui-auth）自动覆盖这两条路由。
- 图片壁纸（data URL）随设置快照同步；视频壁纸（`idb:` marker）走 blob 通道；`fsa:`（文件系统授权句柄）受浏览器安全模型限制**无法跨 origin**，新 origin 需重新选择视频文件。

## 安装

```sh
dsh plugin --profile web add file:/path/to/dsh-aqua-sync
```

重启 DSH 生效。卸载：`dsh plugin --profile web remove dsh-aqua-sync`（服务端快照数据保留在 `$DSH_HOME/aqua-sync/`，删目录即清）。

## 边界

- Aqua 升级改 localStorage 键名会导致同步失效（键名硬编码，当前对应 aqua 1.3.1）。
- 多 origin 并发修改按最后写入生效（单用户场景无影响）。

# dsh-context-menu

右键弹出菜单 for DeepSeek Harness Web: right-click a chat message, a sidebar
session row, or the blank conversation pane to open a context menu styled with
the DSH design tokens.

## What it does

- **Chat message rows** (`user` / `assistant` / `steering` / tool cards / commands):
  - 复制文本 — rendered text (user messages copy the exact sent text)
  - 复制 Markdown — assistant raw markdown source (from the runtime node data,
    not the rendered DOM)
  - 引用到输入框 — inserts the message as a `> `-quoted block into the composer
  - 从此处分支 — forks the session at that message (`session.fork` +
    open child; mirrors the built-in branch action; hidden while the turn runs)
  - 复制消息 ID — node key + anchor seq, handy for debugging/issue reports
- **Sidebar session rows** (resolved by display title; workspace rows keep the
  native menu): 打开会话 / 从此会话分支 / 复制会话 ID
- **Blank conversation pane**: 复制当前会话 ID

Selected text keeps the native browser menu, and the composer/textarea keeps
its native paste menu.

## Install

```sh
dsh plugin --profile web add file:<this-directory>
# restart dsh web
```

## Build

```sh
node scripts/build.mjs
```

## How it works

A pure client wrapper: the Host bundle only publishes the Web client. The
client registers a capture-phase `contextmenu` delegate and resolves the
right-clicked message through the runtime session face
(`snapshot.chat.nodes.get(key)` → node data with raw text and `anchorSeq`),
so copy/quote/branch operate on authoritative data rather than scraping the
DOM. Composer insertion goes through the native textarea value setter plus an
`input` event so the React-controlled draft observes the change.

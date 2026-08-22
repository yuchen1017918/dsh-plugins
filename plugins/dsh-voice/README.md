# dsh-voice

语音输入插件：在对话框工具栏（Workspace / 权限模式 / 模型 那一行）最左侧注入一个麦克风按钮，**点击即录音**。

- **转写优先**：浏览器支持 Web Speech（Chromium/Edge 的 SpeechRecognition）时实时听写（zh-CN），停止后自动把文本**追加**到输入框草稿（走 `conversation.input.shell(id).setDraft` 权威路径；无会话时回退原生填充）。
- **录音兜底**：不支持或识别出错时自动切换为 MediaRecorder 录音，停止后保存 `dsh-voice-<时间>.webm` 音频文件。
- 纯 client 插件，按钮随 React 重渲染自愈；录音中按钮红色脉冲提示，再次点击停止。

安装：

```bash
cd <deepseek-harness 源码目录>
pnpm dsh plugin --profile web add ~/workspace/dsh-voice
# 重启 dsh 后生效
```

已知边界：Web Speech 的识别服务由浏览器厂商提供（国内网络可能不可用，插件会自动落到录音文件模式）；如需要离线中文识别，可后续接入 sherpa-onnx/funasr 端点。

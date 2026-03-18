# vue-webav-demo

基于 `Vite + Vue3 + WebAV` 的演示站，完整覆盖 WebAV 官方 `/demo` 页面（排除 `/guide`、`/api`、`/article`、`/showcase`），并将时间轴编辑页从 React 方案替换为 `vue-timeline-editor`。

## 在线演示

- GitHub Pages: `https://cuimuxuan.github.io/vue-webav-demo/`

## 功能特性

- `/demo` 下 19 个页面全部独立路由
- 默认内置本地示例素材（`public/assets`）
- 主要演示页面支持本地文件上传
- 视频编辑页支持添加素材、拖拽缩放、分割、删除、预览、导出
- 演示页底部支持“展开代码”查看当前页面源码

## 技术栈

- Vue 3 (JavaScript)
- Vite
- vue-router 4
- @webav/av-cliper
- @webav/av-canvas
- @webav/av-recorder
- vue-timeline-editor

## 本地开发

```bash
pnpm install
pnpm dev
```

生产构建：

```bash
pnpm build
```

## 页面列表

- /demo/index
- /demo/1_1-decode-video
- /demo/1_2-decode-audio
- /demo/1_3-decode-image
- /demo/1_4-play-video
- /demo/2_1-concat-video
- /demo/2_2-video-add-audio
- /demo/2_3-audio-mixin
- /demo/2_4-video-embed-subtitle
- /demo/2_5-video-compsite-and-concat
- /demo/2_6-custom-clip
- /demo/3_1-chromakey-image
- /demo/3_2-chromakey-video
- /demo/4_1-recorder-usermedia
- /demo/4_2-recorder-avcanvas
- /demo/5_1-link
- /demo/6_1-video-thumbnails
- /demo/6_3-split-track
- /demo/6_4-video-editor

## GitHub Pages 部署

本项目使用 GitHub Actions 自动部署：

- 工作流文件：`.github/workflows/deploy-pages.yml`
- 触发条件：推送到 `main`
- 构建目录：`dist`

仓库中已设置 Vite `base`：

- 开发环境：`/`
- 生产环境：`/vue-webav-demo/`

首次启用请在 GitHub 仓库执行：

1. `Settings -> Pages`
2. `Build and deployment` 选择 `GitHub Actions`
3. 推送到 `main` 分支后等待 Actions 完成

## 开源说明

- 主要参考项目：<https://github.com/WebAV-Tech/WebAV>
- 时间轴组件：<https://github.com/CuiMuxuan/vue-timeline-editor>
- 示例素材来源见 [NOTICE.md](./NOTICE.md)

## License

MIT

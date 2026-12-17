# 唐君亮 · AI 应用落地工程师

个人作品集，使用 GitHub Pages 从 `main` 分支根目录发布。

- `index.html` 包含个人介绍、交付方法、六类专业能力、精选项目、互动演示、三段工作经历及资质。
- `cases/lead-capture/` 是微信线索吸附助手的完整案例。
- `assets/site.js` 在浏览器中用预置示例模拟识别、人工核对和写入。演示不上传数据，也不连接真实 CRM。
- `src/workflow-3d.js` 按程序生成电路层、触点、核心芯片和传输光点。`assets/workflow-3d.js` 是 GitHub Pages 直接提供的浏览器 ES 模块，滚动接近演示时才加载。拆解、合拢和转动由访客操作触发，减少动态效果模式下即时切换。
- 首屏使用自编写的 WebGL 粒子着色器。采集、推理和交付共用几何数据缓冲，并在阶段间插值。无 WebGL 时使用同一粒子场的静态 WebP 截图。案例里的实机截图来自微信线索吸附助手公开项目页。

## 本地预览

```sh
python -m http.server 8080
```

访问 `http://localhost:8080`。浏览器通过 HTTP 加载 ES 模块。

## 更新 3D 模型

安装固定版本的构建工具，然后从仓库根目录重新打包。

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.12
npx esbuild src/workflow-3d.js --bundle --minify --format=esm --target=es2022 --legal-comments=none --outfile=assets/workflow-3d.js
```

Three.js 的 MIT 许可随静态文件一起保存在 `assets/three-LICENSE.txt`。

首页使用自托管的 Noto Serif SC、Noto Sans SC 和 Space Grotesk 字体子集，许可位于 `assets/fonts/`。修改较多中文文案时可更新字体子集，其他字形由系统字体回退。

# LUMORA · Arc 01

[打开交互样品间](https://mroj.github.io/lumora-arc-01/)　·　[阅读委托](brief.md)　·　[查看验收表](rubric.md)　·　[复验记录](docs/verification.md)

一件中等难度的 Visual Coding 3D 产品展示题。试着将材质切到拉丝金属，旋转到灯头细节，再切到夜间，调节灯头倾角，观察桌面光斑的去向。点「恢复默认设置」可回到陶土橙阅读灯。

![默认产品视图](evidence/desktop/front.png)

### 题目与参考实现

| 内容 | 入口 |
| --- | --- |
| 两轮委托与 R1–R7 需求 | [brief.md](brief.md) |
| 产品剪影、三视图、界面线框及四组数据 | [inputs](inputs/) |
| 参考源码、测试与离线成品 | [reference](reference/) · [单页文件](reference/dist/index.html) |
| 可逐项判定的验收条件 | [rubric.md](rubric.md) |
| 设计取舍、建模计算 | [设计演进](docs/design-evolution.md) · [实现说明](docs/architecture.md) |
| 使用权限与依赖 | [来源及授权](provenance.md) · [第三方声明](THIRD_PARTY_NOTICES.md) |

用于独立作答时，可只发给答题者 brief.md 与 inputs。验收方保留参考实现、评分表和证据。

### 运行与重建

**免安装体验**　解压后用启用 WebGL 2 的现代浏览器直接打开 `reference/dist/index.html`。无需联网、账户或密钥。触屏用单指旋转、双指缩放，在下方滚动设置面板。大图模式可用原按钮或 Esc 退出。

**源码复验**　保留 inputs 和 reference 的相对位置。从仓库根目录执行以下命令。实测环境为 Node.js 26.13.1、npm 11.20.0、Chrome 159。首次安装需能访问 npm。

```sh
cd reference
npm ci --no-audit --no-fund
npm run build
npm test
npm run test:e2e
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

最后一条会启动 [本地预览](http://127.0.0.1:4173/)，按 Ctrl+C 停止。开发时可使用 `npm run dev`。构建会将脚本、样式和 Three.js 许可内嵌到同一份 HTML。

浏览器测试调用本机 Chrome，默认使用 macOS 标准安装位置。在其他位置安装时，先设置环境变量 `CHROME_PATH` 为浏览器可执行文件路径。测试会更新 evidence 下的截图和 performance.json。若只想查看交付时的测量，请直接阅读 [原始输出](evidence/verification.txt)。

[夜间暖光](evidence/lighting/warm.png) · [灯头细节](evidence/desktop/detail.png) · [平板](evidence/mobile/front-1024.png) · [手机](evidence/mobile/front-390.png)

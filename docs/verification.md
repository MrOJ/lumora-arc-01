# 复验记录

在新临时目录复制题面、输入和源码，排除 .git、node_modules、dist、evidence 后，按 [README](../README.md) 重装、构建、运行单元及浏览器测试。实测 macOS 27.3.1 arm64，Node.js 26.13.1，npm 11.20.0，Chrome 159.0.8154.113，WebGL 2。安装时 npm 提示两项安装脚本策略警告，退出码 0，未更改全局配置。

构建文件 533555 字节，与原工作目录构建结果逐字节相同。预览服务 GET / 返回 HTTP 200，响应与构建文件相同。5 项单测通过。浏览器测试直接打开离线文件，页面与控制台错误 0，外部 HTTP(S) 请求 0。

[命令与输出](../evidence/verification.txt) 中临时目录以占位符显示，末尾记录预览探测结果。[退出码和 SHA-256](../evidence/test-results.json) · [逐视口数据](../evidence/performance.json)

| 视口 | 操作 | 三角形 | 自转帧数 / 平均 FPS | 三组材质差异的最小像素数 | 桌面开关灯差异像素数 |
| --- | --- | ---: | ---: | ---: | ---: |
| [1440 × 900](../evidence/desktop/front.png) | 鼠标拖动、滚轮 | 19870 | 165 / 60 | 18916 | 55867 |
| [1024 × 768](../evidence/mobile/front-1024.png) | 单指、双指 | 19870 | 165 / 60 | 13983 | 31447 |
| [390 × 844](../evidence/mobile/front-390.png) | 单指、双指 | 19870 | 165 / 60 | 4221 | 10589 |

平板和手机为 Chrome 触控模拟。自动化在单独的无头浏览器中运行，允许 SwiftShader 后备渲染。FPS 为该机器上的绘制回调统计，不能外推到所有硬件。人工视觉复核与自动化断言分别列在验收表和测试源码中。

### 需求与证据

| 需求 | 检查入口与步骤 |
| --- | --- |
| R1 结构 | 比对 inputs/orthographic.svg、[侧面](../evidence/desktop/side.png)、[俯视](../evidence/desktop/top.png) 及 [灯头内部](../evidence/desktop/detail.png)。绕至背面检查三处轴芯。 |
| R2 镜头 | 正面拖动和缩放，再选各视角。启动自转后手动接管。手势及镜头断言见 [browser.mjs](../reference/tests/browser.mjs)。 |
| R3 表面 | 比较正面默认、[拉丝](../evidence/materials/brushed.png)、[陶瓷](../evidence/materials/ceramic.png)。保持陶瓷并选 [鼠尾草绿](../evidence/materials/sage.png)。 |
| R4 光照 | 夜间依次对照 [暖光](../evidence/lighting/warm.png)、[关灯](../evidence/lighting/off.png)、[冷白](../evidence/lighting/cool.png)。 |
| R5 复位与设备 | 三种视口均检查横向溢出、复位后状态和镜头是否回到初始值。 |
| R6 姿态与预设 | 查看 [极限姿态](../evidence/desktop/folded.png) 和 [27 组组合的断言](../reference/tests/config.test.ts)。每个照明预设核对两项读数及开关。 |
| R7 大图与独立运行 | 切换右上角大图按钮，确认面板隐藏后可恢复。直接打开 dist/index.html，检查网络记录。 |

### 订单五项验收

1. 仓库根目录 README 将题面、设计与参数、完整实现和验收表分别列出。
2. 上述清洁构建、交互检查、截图和 R1–R7 映射供逐项复跑。
3. rubric.md 分列视觉、功能、定量判据，并定义采样条件与测量方法。
4. provenance.md 记录原创范围及训练、评测、改写授权。第三方声明保留运行依赖许可。
5. 本题以三维单品选配为目的，难度来自铰链层级、光照和多视口交互。可核对初始输入与实现的 Git 历史，复算姿态和落点。

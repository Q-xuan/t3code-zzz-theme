# 六分街电台 · 滚动性能

本次对比修复侧栏边框前后的版本。修复版每步主线程耗时中位数为 7.09 毫秒，原版为 6.34 毫秒。两版的 P95 均为 33.3 毫秒。修复版中超过 25 毫秒的间隔更多，本次测试没有证明性能改善。

| 主题 | P95 | P99 | 最长间隔 | 超过 25 ms | 主线程每步 | 空闲主线程 |
|---|---:|---:|---:|---:|---:|---:|
| 内置 T3 Chat | 16.8 ms | 50.0 ms | 116.6 ms | 64 / 1,440（4.44%） | 6.54 ms | 4.48 ms/s |
| 修复前 | 33.3 ms | 49.9 ms | 133.2 ms | 90 / 1,440（6.25%） | 6.34 ms | 4.51 ms/s |
| 修复后 | 33.3 ms | 50.0 ms | 133.4 ms | 137 / 1,440（9.51%） | 7.09 ms | 13.66 ms/s |

每套主题各跑 6 次，所有结果均保留。修复版各轮超过 25 毫秒的间隔依次为 7、26、83、5、8、8 次。第三轮占总数的 61%。修复前后每轮主线程每步均值范围分别为 5.41–9.88 毫秒和 5.08–8.42 毫秒。空闲采样中三组的布局与样式重算耗时均为 0。仅凭这组波动较大的样本，无法确定多出的耗时有多少来自本次改动。

[原始记录](scroll.json) · [采样脚本](../scripts/bench.mjs) · [统计脚本](../scripts/report.mjs) · [上一版主题](https://github.com/Q-xuan/t3code-zzz-theme/blob/82956b475060ed1c6c8592756b8ba77c7d161ebb/themes/sixth-street-fm.json)

## 怎么读这些数

- P95 和 P99 按每套主题的 1,440 个 `requestAnimationFrame` 回调间隔合并排序，取最近秩。25 毫秒是本次观察长间隔的阈值，约为 60 Hz 单次刷新周期的 1.5 倍。
- 滚动主线程开销来自 Chromium 的 `TaskDuration`。每轮总量除以 240 步，再取六轮中位数，包含 T3 Code 本身和测试脚本的工作。空闲开销按每秒归一化再取中位数。
- 这些数据反映 Linux 无头 Chromium 中的调度和主线程负担。它们无法给出桌面客户端的实际显示帧率、GPU 占用、功耗或内存开销。启动、导入、流式回复、终端刷屏和浅色模式没有计时。

## 测试条件

1. Linux x64，Chromium 158.0.8127.0（`@sparticuz/chromium` 158.0.1），Playwright 1.62.1，深色模式，1440 × 900，设备像素比 1。使用 [T3 Themes](https://t3themes.com/) 的 Web 演示构建，入口为 `assets/demo-DGol8U4o.js`。原始记录中包含入口和两份主题 JSON 的 SHA-256。
2. 在内存中把演示会话的四条消息重复 12 次，更新消息总数，交给 T3 Code 渲染 48 条消息，含 Markdown 和代码块。内置组使用 `t3-chat`，旧版和新版各自从独立浏览器上下文加载。
3. 三组各跑一次完整预热并舍弃。然后轮换三组的六种排列，每轮每组各测一次。各次测试等待字体加载，预滚动 120 步，静置 300 毫秒，再记录约 1.2 秒空闲和 240 步滚动。
4. 每个回调移动 30 像素，在 600 和 2,400 像素之间往返两次。每次校验滚动距离、页面异常和资源加载。计时段不截图，采样结束后才写出结果。

## 窗口检查

本次使用构建后的 Live Preview 测试深浅两种模式和 1、1.25、2 三种设备像素比。在常态、悬停、键盘聚焦时分别对四条边采样，检查选中框是否被截断。参见[回归脚本](../scripts/check-sidebar.mjs)和[截图对比](../previews/sidebar-edges.png)。

下表保留上一版的插画布局检查结果。两种配色复查结果相同。间距按插画左缘到消息气泡、代码块和输入区最右缘计算。插画不接收鼠标事件，模拟强制颜色时会消失。

| 窗口尺寸 | 插画宽度 | 与内容的水平间距 |
|---|---:|---:|
| 960 × 640 | 隐藏 | — |
| 1100 × 720 | 隐藏 | — |
| 1280 × 768 | 238 px | 86 px |
| 1440 × 900 | 274 px | 50 px |
| 1920 × 1080 | 274 px | 190 px |

## 复测

在主题仓库根目录使用 Node.js 24 运行 `node scripts/report.mjs` 即可重新汇总随仓库保存的 18 组数据。脚本核对成品散列、采样数和出场顺序。

要重新采样，可在 Bash 下使用以下命令。需要 Git、Node.js、npm 和 Chromium 的运行环境，首次构建会下载 T3 Code 以及相关依赖。

```bash
set -eu
repo="$PWD"
work=$(mktemp -d)
git show 82956b475060ed1c6c8592756b8ba77c7d161ebb:themes/sixth-street-fm.json > "$work/previous.json"
git clone https://github.com/SunkenInTime/t3-themes.git "$work/t3-themes"
cd "$work/t3-themes"
git checkout 9d0b491625a176afd0f603f528162f6023e1cc7b
npm ci
npx playwright install chromium
bash scripts/sync-demo.sh
node --import tsx "$repo/scripts/bench.mjs" "$work/previous.json" \
  "$repo/themes/sixth-street-fm.json" "$work/run.json"
node "$repo/scripts/report.mjs" "$work/run.json"
```

可通过环境变量 `CHROMIUM` 指定浏览器可执行文件。[演示构建脚本](https://github.com/SunkenInTime/t3-themes/blob/9d0b491625a176afd0f603f528162f6023e1cc7b/scripts/sync-demo.sh) 默认使用 T3 Code `8c8a8fc`。本次实测使用 T3 Themes 发布的演示资源。重新构建时先比对入口散列，依赖或浏览器版本差异都可能影响结果。采样脚本依赖这组演示消息的结构，匹配失败会直接退出。

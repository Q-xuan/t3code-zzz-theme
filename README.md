<img src="src/station.svg" alt="Sixth Street FM" width="228">

# 六分街电台 · Sixth Street FM

受《绝区零》菜单和私信界面启发的 T3 Code 非官方主题。黑边荧光黄卡片标出当前会话，浅蓝气泡标出你发的消息。耳机小 DJ 和 06 号黑胶待在右侧空白处，代码区保留纯色底。

**[获取主题 JSON](themes/sixth-street-fm.json)** · [深色预览](previews/sixth-street-fm-dark.png) · [浅色预览](previews/sixth-street-fm-light.png) · [滚动性能实测](bench/README.md)

## 安装

1. 打开上面的 JSON，在 GitHub 文件页点 **Download raw file**。也可以直接复制完整的 JSON。
2. 在 T3 Code 桌面版或网页版打开 **Settings → Appearance → Add theme**。部分版本将入口放在 **Settings → Themes → Import theme**。
3. 拖入下载的文件，或在 **Theme JSON** 中粘贴内容，确认添加 **Sixth Street FM**。切换 **Dark**、**Light** 或跟随系统即可。

**从旧版升级**时请重新导入 JSON。选中会话的黄色外沿应该四边连续，按 Tab 聚焦时会变为橙色。

深浅配色、语法高亮和两张静态矢量图都在同一个文件里，无需额外下载。若只想保留配色和语法高亮，可在主题编辑器中清空 **Custom CSS** 后保存。

## 夜班

炭黑底配荧光黄选中条。黑色顶栏将项目和当前会话分开，橙黄斜纹标出输入区和回答标题。

![深色模式中的选中会话、对话、代码块、输入区和 06 号黑胶唱片](previews/sixth-street-fm-dark.png)

## 日班

暖白底，墨色描边。浅色模式下把代码中的亮黄绿换成深橄榄色，选中会话仍保留荧光标签。

![浅色模式中的对话、代码和电台贴纸](previews/sixth-street-fm-light.png)

截图来自 [T3 Themes](https://t3themes.com/) 的 T3 Code Web 演示构建，使用示例会话。仅当窗口达到 1100 × 650 像素，且右侧可用宽度超过 112 像素时才显示 DJ。预览面板盖住对话时会自动收起。侧栏贴纸需要至少 900 × 720 像素的窗口。启用系统强制颜色后，装饰会隐藏。

## 侧栏边缘

会话列表会裁掉超出行边界的阴影。选中卡片现在用两道内阴影画出黄边与黑线，键盘焦点框也在卡片内部。下图来自 T3 Code 演示界面。

![同一张卡片在鼠标悬停和键盘聚焦时的修复前后对照](previews/sidebar-edges.png)

## 修改主题

构建与静态检查只需要 Node.js。性能测试另需 T3 Themes 的演示构建，见[复测步骤](bench/README.md)。

- [配色](src/palette.json) 中每一对颜色依次对应深色和浅色，含 61 个界面颜色项和 29 个代码高亮项。
- [界面样式](src/theme.css) 中的[电台贴纸](src/station.svg)和[耳机 DJ 与唱片](src/record.svg)会在构建时嵌入 JSON。
- 修改后运行以下命令，提交源码和重新生成的主题文件。

```sh
node scripts/build.mjs
node scripts/build.mjs --check
node scripts/check.mjs
```

静态检查将成品限制在 24 KiB 以内，检查内嵌资源、动画与滤镜，并验证每种模式的 81 组配色，包括选中会话标题在渐变两端的对比度。需要复核导入兼容性时，可将 JSON 粘贴到 [T3 Themes 预览页](https://t3themes.com/submit/) 查看解析结果。

需要复测侧栏时，从主题仓库根目录保存路径 `repo="$PWD"`，进入按[复测步骤](bench/README.md)准备好的 T3 Themes 工作目录。把当前 JSON 复制到 `themes/` 并构建包含演示资源的站点。测试会在本机启动预览，检查深浅模式下三种像素密度的常态、悬停与键盘焦点。

```bash
cp "$repo/themes/sixth-street-fm.json" themes/
npm run build
node "$repo/scripts/check-sidebar.mjs"
```

[官方外观说明](https://t3.codes/docs/appearance) · [社区主题格式](https://github.com/SunkenInTime/t3-themes/blob/main/docs/contributing-a-theme.md)

本主题独立制作，与 HoYoverse、T3 Tools 无隶属关系。电台标记、耳机 DJ 和黑胶唱片均为原创矢量图形。

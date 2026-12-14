<img src="src/station.svg" alt="Sixth Street FM" width="228">

# 六分街电台 · Sixth Street FM

一款受《绝区零》街头菜单与唱片店启发的 T3 Code 非官方主题。选中的会话贴上荧光黄绿标签，橙色封条标出你发的消息。代码区保留纯色底，注释、函数和常量用不同颜色区分。

**[获取主题 JSON](themes/sixth-street-fm.json)** · [深色预览](previews/sixth-street-fm-dark.png) · [浅色预览](previews/sixth-street-fm-light.png)

## 安装

1. 打开上面的 JSON，在 GitHub 文件页点 **Download raw file**。也可以直接复制完整的 JSON。
2. 在 T3 Code 桌面版或网页版打开 **Settings → Appearance → Add theme**。部分版本将入口放在 **Settings → Themes → Import theme**。
3. 拖入下载的文件，或在 **Theme JSON** 中粘贴内容，确认添加 **Sixth Street FM**。切换 **Dark**、**Light** 或跟随系统即可。

两套配色、代码高亮和装饰都在同一个文件里。无需安装字体或另存背景图。若只想保留配色，可在主题编辑器中清空 **Custom CSS** 后保存。

## 夜班

炭黑底，荧光黄绿的操作提示，冰蓝色函数名和暖橙色关键字。

![深色模式中的选中会话、对话、代码块、输入区和 06 号黑胶唱片](previews/sixth-street-fm-dark.png)

## 日班

暖白底，墨色描边。浅色模式下把代码中的亮黄绿换成深橄榄色，选中会话仍保留荧光标签。

![浅色模式中的对话、代码和电台贴纸](previews/sixth-street-fm-light.png)

截图来自 [T3 Themes](https://t3themes.com/) 的 T3 Code Web 演示构建，使用示例会话。右侧留白足够时才显示唱片，窗口宽度不足 900 像素或高度不足 720 像素时会收起侧栏贴纸。装饰遵循系统强制颜色设置。

## 修改主题

只需 Node.js，仓库内的构建和检查脚本均使用标准库。

- [配色](src/palette.json) 中每一对颜色依次对应深色和浅色，含 61 个界面颜色项和 29 个代码高亮项。
- [界面样式](src/theme.css) 中的[电台贴纸](src/station.svg)和[唱片](src/record.svg)会在构建时嵌入 JSON。
- 修改后运行以下命令，提交源码和重新生成的主题文件。

```sh
node scripts/build.mjs
node scripts/build.mjs --check
node scripts/check.mjs
```

脚本会核对文件格式和内嵌资源，并检查每种模式的 81 组配色，包括选中会话标题在渐变两端的对比度。需要复核导入兼容性时，可将 JSON 粘贴到 [T3 Themes 预览页](https://t3themes.com/submit/) 查看解析结果。

[官方外观说明](https://t3.codes/docs/appearance) · [社区主题格式](https://github.com/SunkenInTime/t3-themes/blob/main/docs/contributing-a-theme.md)

本主题独立制作，与 HoYoverse、T3 Tools 无隶属关系。电台标记和黑胶唱片使用原创矢量图形。

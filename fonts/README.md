# 字体（本站自带）

| 字体 | 用在哪里 | 文件 |
| --- | --- | --- |
| 芝麻行 Zhi Mang Xing | 灯笼上的 8 个字（福春安喜吉和乐宁）和烟花倒数「三二一」，都画在 canvas 上 | `zhimangxing-glyphs.woff2`（4 KB） |
| 霞鹜文楷 LXGW WenKai 400 | 正文：信笺、底部提示、设置面板、输入框 | `wenkai-core.woff2`（60 KB）+ `wenkai-common.woff2`（811 KB） |
| 思源宋体 Noto Serif SC 600 | 标题、印章、右上角按钮、倒计时（备用 DOM 版）、烟花拼字、配乐曲名 | `notoserif600-core.woff2`（73 KB）+ `notoserif600-common.woff2`（698 KB） |
| 思源宋体 Noto Serif SC 400 | 只有竖排诗句和右下角小标题（固定文字） | `notoserif400-fixed.woff2`（4 KB） |

- **core**：页面自己会写出的每个字（index.html 和 src/*.js 里的文字），加 ASCII。首屏只下载这几个，合计约 140 KB。
- **common**：GB2312 一级字（3755 个常用字）里其余的字和常用中文标点。`@font-face` 的 `unicode-range` 和 core 互不重叠，只有主人改过的标题、信笺里出现 core 以外的字时浏览器才去下载它。
- 一级字以外的生僻字退回系统字体（苹果上是楷体 / 宋体），和这两种字体风格接近。
- 全部 `font-display: swap`，字体没到时先用系统字体显示，不挡首屏。

改了页面文字以后重新生成：`tools/fonts/chars.py`、`tools/fonts/build.py`（用 fonttools 的 pyftsubset 子集化，源字体：LXGW WenKai v1.520、Noto Serif SC SubsetOTF、Google Fonts 的 Zhi Mang Xing）。

许可证：三种字体都是 SIL Open Font License 1.1，见本目录的 `OFL-*.txt`。霞鹜文楷的许可证附加条款允许为网页使用而子集化、转成 WOFF2 后保留原字体名。

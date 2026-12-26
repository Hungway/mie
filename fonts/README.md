# 字体（本站自带）

| 字体 | 用在哪里 | 文件 |
| --- | --- | --- |
| 芝麻行 Zhi Mang Xing | 灯笼上的 8 个字（福春安喜吉和乐宁）、灯笼画的题字（雷峰夕照、断桥残雪等 8 个，tree.js SCENES）和烟花倒数「三二一」，都画在 canvas 上 | `zhimangxing-glyphs.woff2`（12 KB） |
| 马善政 Ma Shan Zheng | 只有彩蛋灯笼上的字（tree.js NOTE，心形是矢量画的），画在 canvas 上；楷书笔画比芝麻行清楚，小尺寸也认得出 | `mashanzheng-note.woff2`（2 KB） |
| 霞鹜文楷 LXGW WenKai 400 | 正文：信笺、底部提示、设置面板、输入框 | `wenkai-first.woff2`（18 KB）+ `wenkai-core.woff2`（51 KB）+ `wenkai-common-00…19.woff2`（20 片，每片 31–54 KB） |
| 思源宋体 Noto Serif SC 600 | 标题、印章、倒计时（备用 DOM 版）、烟花拼字、配乐曲名 | `notoserif600-first.woff2`（2 KB）+ `notoserif600-core.woff2`（78 KB）+ `notoserif600-common-00…19.woff2`（20 片，每片 26–46 KB） |
| 思源宋体 Noto Serif SC 400 | 只有竖排诗句和右下角小标题（固定文字） | `notoserif400-fixed.woff2`（4 KB） |

- **first**：开场用默认文字时屏幕上出现的字：标题、印章、「设置」、信笺、底部提示和「点击屏幕开启声音」。`index.html` 预加载这几个文件（连同思源宋体 400 合计约 24 KB），`@font-face` 在 `fonts.css`。
- **core**：页面平常会显示的其余的字（index.html、main.js、music-ui.js、themes.js、audio.js），加 ASCII。诊断和报错里的字归 common。core 到达之前，面板和曲目单统一用一种系统字体（`body.fonts-late`），一个词里不会混两种字体。
- **stars**：只有星名（starnames.js）用到的字，只做文楷一份，排在最后下载；到之前星名用系统字体（`body.stars-late`）。
- **common**：GB2312 一级字（3755 个常用字）里其余的字和常用中文标点，按码位切成 20 片。主人改过的标题、信笺里出现 core 以外的字时，浏览器只下载这些字所在的那几片。
- core 和 common 的 `@font-face` 在 `fonts-more.css`，由 `src/load.js` 在页面脚本下载完以后才加进页面，不和首屏脚本抢带宽。各层的 `unicode-range` 互不重叠（重叠的话 `document.fonts.load` 会把两份都下载）。
- 一级字以外的生僻字退回系统字体（苹果上是楷体 / 宋体），和这两种字体风格接近。
- first 和 core 用 `font-display: block`：字体没到时文字先隐藏一下，不会先显示系统字体再跳成书法字体。common 只在改过文字时才用到，用 `swap`。
- 标题等字体就绪后才开始书写动画（`main.js` 的 reveal，最多等 5 秒）。

改了页面文字以后重新生成（灯笼上的字和灯笼画题字在 build.py 的 `glyphs` 里，彩蛋灯笼的字在 `note_glyphs` 里，改了 GLYPHS、SCENES 或 NOTE 要同步改对应那一行）：`python3 tools/fonts/chars.py app`、`python3 tools/fonts/build.py app/fonts`（first 的字由 build.py 从 index.html 和 main.js 的默认文字里读出）（用 fonttools 的 pyftsubset 子集化，源字体：LXGW WenKai v1.520、Noto Serif SC SubsetOTF、Google Fonts 的 Zhi Mang Xing 和 Ma Shan Zheng（github.com/google/fonts 的 ofl/zhimangxing、ofl/mashanzheng），放在 build.py 读的源字体目录里，不进仓库）。

许可证：四种字体都是 SIL Open Font License 1.1，见本目录的 `OFL-*.txt`。霞鹜文楷的许可证附加条款允许为网页使用而子集化、转成 WOFF2 后保留原字体名。

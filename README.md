# 字圆圆冒险记（HanziMochi）

基于 [HanziMochi GDD.md](./HanziMochi%20GDD.md) 实现的 2D 俯视角汉字探索与策略收集网页游戏（原生 HTML + CSS + JavaScript + Canvas 2D，无外部框架依赖，静态部署友好）。

## 快速运行

在项目根目录启动任意静态服务器即可体验完整 `hanzilist.csv`（1184 字）：

```bash
python3 -m http.server 8765
```

然后在浏览器访问 `http://localhost:8765/`。

> 直接双击打开 `index.html` 也可运行：若浏览器因 `file://` 限制无法自动读取 `hanzilist.csv`，游戏会自动启用内置测试字库，并支持在选课界面点击「导入本地 CSV」加载完整字库。

## 文件结构

- `index.html` — 游戏界面布局（选课界面、顶部 HUD、Canvas 地图、靠近预览卡片、底部队伍成员板、通关/规则弹窗）
- `css/style.css` — 绘本风样式与 PC / 移动端响应式适配
- `js/pinyin.js` — 拼音解析工具（去声调、拆声母/韵母、零声母与 `ü`/`y`/`w` 规范化、多音字匹配）
- `js/data.js` — CSV 解析、内置测试字库 fallback、累计年级/课次筛选、组字表（220+ 合体规则）与组词表
- `js/gameState.js` — 成长值（保留 1 位小数）、等级、蘑菇收益、结伴名额、合体/组词/声韵母联动结算与通关判定
- `js/mapGen.js` — 连通性保障的 2D 森林地图生成、保底蘑菇与野生字圆圆分布、碰撞移动
- `js/renderer.js` — Canvas 2D 渲染（汉字球/数字球切换、小地图、出口指引、粒子与飘字特效）
- `js/input.js` — 键盘（WASD / 方向键 / 空格）与鼠标/触屏（点击或按住前方移动）控制
- `js/audio.js` — Web Audio API 合成轻量音效（可静音）
- `js/main.js` — 选课交互、主循环、HUD 与底部成员板更新

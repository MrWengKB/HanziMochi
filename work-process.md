# 《字圆圆冒险记》（HanziMochi）工作过程与技术细节

本文档记录《字圆圆冒险记》从 GDD 落地到网页版、PWA、Android `.aab` 与 Google Play 上架套件完整交付的迭代过程、系统架构、关键算法及踩坑修复记录。面向玩家的产品介绍与规则请参见 [README.md](./README.md)。

---

## 一、工作过程与演进时间线

项目采用「单一网页源码 + 渐进式迭代 + 自动化多端发布」的节奏推进，核心演进分为 7 个阶段：

### 阶段 1：GDD 落地与可玩初版（Web + PWA）
- 解读 [HanziMochi GDD.md](./HanziMochi%20GDD.md) 与原始字库 `hanzilist.csv`（1,184 字、一至四年级 63 课），采用**零第三方前端框架**的原生 HTML + CSS + JavaScript + Canvas 2D 完成核心闭环。
- 建立完整玩法循环：选课 → 地图探索吃蘑菇 → 靠近防误触预览 → 结伴触发组字/组词/拼音联动 → 达标进出口通关。
- 落地 PWA 能力：`manifest.webmanifest`、Service Worker 离线缓存（`sw.js`）、`apple-touch-icon.png` 及多尺寸 maskable 图标；按要求将所有字圆圆定稿为**无叶圆润造型**。

### 阶段 2：本地自动存档与策略难度闭环
- 新增 `js/storage.js`，将关卡、选课范围、地图地形、蘑菇/野生字状态、队伍成员、成长值与位置自动持久化到 `localStorage`（含移动节流保存与 `visibilitychange` / `pagehide` 兜底），首页支持「继续游戏」与「重开一局」。
- 解决“蘑菇过多可蛮力通关”的体验问题：引入**严格策略蘑菇预算**（确保纯吃蘑菇永远少 1 个名额），同时在地图生成时接入贪心求解器 `isBoardSolvable()` 校验并补充软锁死（Soft-lock）重开提示卡片。

### 阶段 3：6 套绘本生态地图与全端微笑 Mochi 图标
- 扩展 `js/mapGen.js` 与 `js/renderer.js`，实现 6 套差异化生态主题（晨露草原、暖阳沙滩、秘境森林、云端山地、极光雪原、樱花丘陵）与更丰富的有机障碍簇（树林、灌木/水塘、岩石/雪人、花瓣/贝壳装饰）。
- 使用纯 Python 解析 SDF 抗锯齿渲染管线，将网站 `favicon.svg`、iOS `apple-touch-icon.png`（180×180 不透明 RGB）、PWA 常规/Maskable 图标、Android 5 套 `mipmap` 图标与 Google Play `icon-512.png` 全部统一为与宣传图一致的**无叶微笑 Mochi 图标**。

### 阶段 4：词库、造字表与拼音规则深度补全
- **词库扩容**：结合 `hanzilist.csv` 原有配词、高频少儿词典过滤与人工核查，将二字词库扩充至 **10,359 个**儿童友好常用词（其中 9,288 个以扁平定长字符串压缩存于 `js/words.js`，仅 54 KB）。
- **合体组字扩容**：基于 CJKVI IDS（表意文字描述序列）解析 1,184 字拆解关系，再结合小学常见偏旁等价（`亻=人`、`氵=水`、`扌=手`、`忄=心`、`讠=言`、`钅=金`、`⺮=竹`、`衤=衣`）人工审核，扩充至 **397 条**合体规则，并支持**一对多产出**（如 `十 + 口 → 古/叶`、`人 + 门 → 们/闪`、`人 + 言 → 信/认`）。
- **倍数叠加与超纲解锁**：升级 `recruitWild()` 支持同时与多名成员匹配时的倍数奖励（N 词 = `N×基础分`、同声/同韵分别按匹配人数 × `0.5`）；允许合体组字的目标字超出当次所选课次范围（只要存在于完整 `hanzilist.csv` 中即可解锁并高亮年级标签）。
- **同韵母规则完善**：补充 8 组等价同韵（`iu≈ou`、`ui≈ei`、`un≈en` 以及 `ai/ao/an/ang/ong` 介音组），明确保留 `uo`、`ie`、`üe(yue)` 为独立韵母并在帮助弹窗与代码注释中注明理由。

### 阶段 5：实战游玩后的核心再平衡
基于真实游玩反馈（独体字太强、连环造字雪球效应过大），完成一轮系统性再平衡：
1. 选课由单点累计改为**起止范围选择**（`从某年级某课 → 到某年级某课`，默认「一年级第一课 ~ 一年级第一课」）。
2. 关卡上限设为 **20 关**，若所选字库总字数不足第 `N` 关目标（`N + 3`），则自动截断为 `N - 1` 关；全部通关显示专属祝贺界面。
3. 取消“必以独体字开局”限制，改为从所选字库任意抽选初始字圆圆。
4. 限制地图野生独体字上限为 `⌈关卡 / 5⌉`（非独体字不足时先穷尽非独体字再以独体字补足）。
5. 组词成长值由 `+2` 调整为 `+1`。
6. **取消当场连环造字**：合体诞生的新字不再在同一次招募中继续参与造字（避免 `一 + 人 → 大 → 天/夫` 滚雪球），仍可触发组词/拼音奖励，并在后续招募新成员时正常参与合体造字。

### 阶段 6：自定义 CSV 导入指引、移动端适配与背景音乐
- 参考 `CLMiner` 新增主页 **「📋 字库格式」** 弹窗、带 UTF-8 BOM 的空白模板下载（`hanzilist-template.csv`）、`decodeCSVBuffer()` 自动识别 UTF-8 / GBK 编码、中文逗号兜底解析及一键恢复默认字库。
- 修复移动端竖屏顶部裁切与无法上滑问题、补充 7 寸横屏紧凑自适应规则。
- 接入 OpenGameArt CC0 音频 [Happy Lullaby (song17)](https://opengameart.org/content/happy-lullaby-song17)，实现低音量（`0.16`）、播完间隔 **5 秒**循环、iOS Safari Web Audio `GainNode` 音量控制、静音联动与后台自动暂停。

### 阶段 7：Android `.aab` 工程、Google Play 上架素材与自动化部署
- 建立基于 `WebViewAssetLoader` 的纯离线 Android 工程（包名 `io.github.mrwengkb.hanzimochi`，`compileSdk 36` / `targetSdk 36` / `minSdk 24`），在 `play` 渠道彻底移除 `INTERNET` 与 `REQUEST_INSTALL_PACKAGES` 权限，做到**零联网权限**。
- 在 `MainActivity.java` 补齐 `WebChromeClient.onShowFileChooser`（SAF 选文件）与 `AndroidApp.saveTextFile`（SAF 保存空白 CSV 模板），使 App 内也能离线导入/导出模板。
- 配置 GitHub Actions（`.github/workflows/android.yml`）仅构建正式签名 `.aab`（不构建 `.apk`）并自动发布到 GitHub Releases；使用 OpenSSL 4 生成兼容 JDK 17 的 PKCS12 发布密钥库并完成云端签名验证（`HanziMochi-v1.0.1.aab`，1.72 MB）。
- 通过无头 Chrome CDP 脚本批量截取并核验全套 **15 张** Google Play 高清截图（5 张手机 `1080×1920`、5 张 7 寸平板 `1920×1200`、5 张 10 寸平板 `2560×1600`），配合 `icon-512.png`、`feature-graphic.png` 与 [play-store/listing.md](./play-store/listing.md) 形成完整上架包。
- 建立 AWS Lightsail（`rsync` → Caddy HTTPS）+ GitHub `main` 自动同步部署规范。

---

## 二、项目架构与文件清单

前端全部模块挂在全局命名空间 `window.HM` 下，采用标准 `<script>` 顺序加载，不依赖打包器，兼容静态站点、PWA、Android `WebViewAssetLoader` 与 `file://` 本地打开。

```text
HanziMochi/
├── index.html                  # 单页结构：选课主页、HUD、Canvas、预览卡片、成员板、通关/帮助/CSV格式弹窗
├── privacy.html                # Google Play 合规隐私政策（零数据收集声明）
├── manifest.webmanifest        # PWA 应用清单（standalone 竖屏、常规与 maskable 图标）
├── sw.js                       # Service Worker（导航网络优先、静态资产 stale-while-revalidate，离线缓存）
├── hanzilist.csv               # 主字库（1,184 字、4 年级 63 课、拼音/声韵母/结构/配词）
├── favicon.svg                 # 矢量微笑 Mochi 网站图标
├── css/
│   └── style.css               # 暖色绘本风样式、安全区 env(safe-area-inset-*) 与手机/7寸/10寸响应式布局
├── audio/
│   └── bgm-happy-lullaby.mp3   # CC0 背景音乐（432 KB，39.6s，低音量 5 秒间隔循环）
├── icons/                      # apple-touch-icon (180) + PWA icon/maskable (192/512)
├── js/
│   ├── pinyin.js               # 拼音去声调、声母/韵母拆解、y/w/ü 规范化、8 组同韵母等价匹配
│   ├── words.js                # 压缩打包的 9,288 个常用二字词（定长 2 字符扁平串）
│   ├── data.js                 # CSV 解析（UTF-8/GBK 自动解码）、397 条合体组字表、范围筛选与统计
│   ├── gameState.js            # 核心状态机：成长值(round1)、等级、名额、非连环造字与倍数联动、软锁死检测
│   ├── storage.js              # localStorage 进度快照序列化/反序列化、版本校验与选课偏好存储
│   ├── mapGen.js               # 6 套生态地图生成、BFS 连通性修补、独体字上限采样、求解器可解性校验
│   ├── audio.js                # Web Audio 合成 8 种游戏音效 + CC0 BGM（GainNode 低音量 + 5s 间隔循环）
│   ├── input.js                # 键盘(WASD/方向键/空格) + 鼠标/触屏连续方向移动与点击结伴
│   ├── renderer.js             # Canvas 2D 高清渲染：6 生态地形与障碍、字圆圆/数字球、小地图、飘字与粒子
│   └── main.js                 # UI 绑定、游戏主循环(rAF)、存档恢复、CSV 导入与模板导出
├── android/                    # 零联网权限离线 WebView Android 工程（Gradle `copyWebAssets` 复用网页源码）
├── play-store/                 # Google Play 上架指南、512 图标、1024×500 置顶图与 15 张手机/平板截图
└── .github/workflows/
    └── android.yml             # GitHub Actions 云端自动构建与签名发布 Play 专用 `.aab`
```

---

## 三、关键技术实现细节

### 1. 拼音解析与同韵等价模型（`js/pinyin.js`）
- **去声调与规范化**：将带调元音映射为无调拉丁字母（保留 `ü`）；识别 23 个声母（优先匹配双字母 `zh/ch/sh`）；处理零声母规则：
  - `y + u/ue/uan/un` → 还原为 `ü / üe / üan / ün`；
  - `y + i/in/ing` → `i / in / ing`；`y + a/e/ao/ou/an/ang/ong` → `ia / ie / iao / iou(iu) / ian / iang / iong`；
  - `w + u` → `u`；`w + a/o/ai/ei/an/en/ang/eng` → `ua / uo / uai / uei(ui) / uan / uen(un) / uang / ueng`；
  - `j / q / x + u*` → 自动还原为 `ü*`。
- **同韵等价分组**：对原始 CSV 全部 1,267 个读音做 100% 校验后，将 8 组同韵映射到规范组键：
  - 缩写还原组：`iu ≈ ou`、`ui ≈ ei`、`un ≈ en`；
  - 介音同韵组：`ai ≈ uai`、`ao ≈ iao`、`an ≈ ian ≈ uan ≈ üan`、`ang ≈ iang ≈ uang`、`ong ≈ iong`；
  - `uo`、`ie`、`üe` 不进入等价组，保持独立。
- **多音字支持**：每条字记录保存 `initials[]` 与 `finals[]` 数组，匹配时做集合交集检测。

### 2. 词库压缩与多产出合体组字索引（`js/words.js`、`js/data.js`）
- **定长扁平词库**：9,288 个二字词拼接为单字符串 `HM.EXTRA_WORDS_PACKED`，启动时按步长 2 切片灌入 `Set<string>`，合并 CSV 的 `可配词` 与内置补充词表后共计 **10,359** 个唯一二字词，查词时间复杂度 `O(1)`。
- **双向一对多组字索引**：397 条 `[A, B, C]` 规则以字典序无序键 `min(A,B)|max(A,B)` 映射到数组 `[C1, C2, ...]`。查询 `findCompositions(a, b)` 可一次性返回所有目标字（如 `十 + 口 → ['古', '叶']`）。

### 3. 数值精度与非连环造字结算引擎（`js/gameState.js`）
- **小数防漂移**：所有成长值累加与比较统一通过 `round1(v) = Math.round((v + Number.EPSILON) * 10) / 10` 锁定 1 位小数，避免 `0.1 + 0.2 = 0.30000000000000004` 导致卡在 `2.999999` 无法解锁招募名额。
- **单层造字队列**：`recruitWild()` 维护 `joinQueue = [firstMember]`：
  - 仅当 `incoming.origin === 'recruit'`（主动招募的野生字）时执行合体组字检测，并将诞生的 `bornMember`（`origin: 'compose'`）压入队列；
  - 当 `bornMember` 出队加入 `state.team` 时，**跳过步骤 1（合体组字）**，仅执行步骤 2（组词 `+1 × N`）与步骤 3（同声母/同韵母 `+0.5 × N`）；
  - 后续回合招募新野生字时，已入队的 `bornMember` 作为 `existingMembers` 的一员，可正常参与新的合体组字。

### 4. 地图生成、独体字配额与可解性校验（`js/mapGen.js`）
- **连通性保障**：地图四周以树/岩封边，内部随机生成约 13.5% 的 1–3 格有机障碍簇，清除出生点与出口 5×5 安全区，并雕出 3 条曲折小路形成环形探索动线；最后从出生点执行 **BFS 洪泛填充**，将所有不可达孤立空地自动填为灌木，确保 100% 连通且无死角。
- **战略蘑菇数**：通过 `simulatePureMushroomGrowth(count)` 计算纯吃蘑菇达不到 `L + 2` 次招募的最大值再减 1（`Math.max(4, maxBruteFail - 1)`），制造约 1.5–2.5 点成长值策略缺口。
- **独体字上限采样**：野生字按 `singleCap = Math.ceil(stageLevel / 5)` 分配独体字配额；若所选范围的非独体字不足，则先穷尽全部非独体字再以独体字补足，并优先挑选与初始字及彼此存在组字/组词/拼音关联的字符。
- **可解性求解器**：`isBoardSolvable()` 直接调用真实 `HM.GameState.recruitWild()` 模拟贪心最优策略；若当前抽样在严格蘑菇数下不可解，最多重采样 14 次；若遇到极小字库（如仅选 4–10 字）物理上确实无法凑够联动，再按 `+1` 逐步补蘑菇兜底。

### 5. Canvas 2D 渲染、碰撞与音频控制（`js/renderer.js`、`js/audio.js`）
- **平滑滑墙碰撞**：`moveWithCollision()` 采用 X/Y 轴分离检测 + 5px 宽容内缩的圆-矩形相交测试，玩家贴着树丛/礁石斜向移动时可丝滑沿边滑动。
- **跨平台低音量 BGM**：在 `http/https` 下通过 `AudioContext.createMediaElementSource()` + `GainNode(0.16)` 控制音量，绕开 iOS Safari 上 `HTMLAudioElement.volume` 只读始终为 `1.0` 的限制；`file://` 协议下自动回退至 `el.volume = 0.16`。利用 `ended` 事件 + `setTimeout(..., 5000)` 实现 5 秒静默间隔循环，并监听 `visibilitychange` 在切后台时立刻暂停并清理定时器。

### 6. 零联网权限 Android `.aab` 与 SAF 文件桥接（`android/`）
- **单一源码复用**：`android/app/build.gradle` 的 `copyWebAssets` 任务在 `preBuild` 时自动把根目录网页、脚本、样式、音频、图标与 `hanzilist.csv` 复制进 `assets/www/`，网页改动零成本同步至 App。
- **纯本地离线加载**：`MainActivity.java` 使用 `androidx.webkit.WebViewAssetLoader` 拦截 `https://appassets.androidplatform.net/assets/www/` 本地资产；`android/app/src/play/AndroidManifest.xml` 使用 `tools:node="remove"` 移除 `INTERNET` 与 `REQUEST_INSTALL_PACKAGES` 权限。
- **原生文件导入/导出**：重写 `WebChromeClient.onShowFileChooser` 调起 `ACTION_OPEN_DOCUMENT` 支持 `<input type="file">` 选本地 CSV；暴露 `@JavascriptInterface saveTextFile()` 调起 `ACTION_CREATE_DOCUMENT` 保存带 UTF-8 BOM 的空白 CSV 模板，全程无需任何存储权限。
- - **本地运行方式**：
  ```bash
  python3 -m http.server 8765
  ```
  浏览器打开 `http://localhost:8765/` 即可体验完整字库（直接双击 `index.html` 也可运行内置测试字库并支持手动导入 CSV）。

---

## 四、开发踩坑与修复记录

| 问题现象 | 根因定位 | 解决方案 |
| :--- | :--- | :--- |
| Chromium 152 下拉框出现双箭头 | 同时存在浏览器原生箭头与 CSS 自定义 SVG 背景箭头 | 移除自定义下拉箭头背景，保留系统原生样式 |
| 沙滩木板钉子与蘑菇白点出现沙漏/三角错误填充 | 同一 `ctx.beginPath()` 内连续调用多个 `ctx.arc()` 未断开子路径，填充时首尾连线 | 每个圆点独立调用 `beginPath()` + `arc()` + `fill()` |
| 手机竖屏打开主页顶部被裁切且无法上滑 | `.start-screen` 使用 `align-items: center`，内容高于视口时 flex 居中向顶部溢出无法滚动 | 改为 `flex-direction: column; justify-content: flex-start`，子卡片设 `margin: auto 0` 并保留 `env(safe-area-inset-*)` |
| 7 寸横屏平板（`960×600`）主页底部操作栏被轻微截断 | 范围选择改为两行后卡片高度增高 ~30px | 新增 `@media (max-height: 650px) and (min-width: 641px)` 紧凑间距规则，整卡完整无滚动条展示 |
| Excel/WPS 另存为 CSV 导入后中文乱码 | 中文版 Excel 默认导出 GBK 编码而非 UTF-8 | 实现 `decodeCSVBuffer()` 先用 `TextDecoder('utf-8', { fatal: true })` 探测，失败自动回退 GBK；下载模板写入 `\uFEFF` UTF-8 BOM |
| `pushgh` 不报错但远端文件没更新 | 工作区修改未 `git commit`，`rsync` 推了本地文件但 `git push` 无新提交 | 固化“先 `git commit` → 再 `rsync` 到 Lightsail → 成功后再 `git push`”自动部署规则 |
| macOS 无本地 JDK 时生成 Google Play 签名密钥库 | `/usr/bin/keytool` 为系统空桩 | 使用本地 OpenSSL 4 生成 2048 位 RSA 证书并显式以 `AES-256-CBC` + `PBKDF2` + `HMAC-SHA256` 打包为 JDK 17 原生兼容的 PKCS12 `.jks`，经 GitHub Actions `bundlePlayRelease` 一次签名通过 |

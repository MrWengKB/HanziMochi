# 《字圆圆冒险记》（HanziMochi）Google Play 上线完整指南

> 包名（Application ID）：`io.github.mrwengkb.hanzimochi`
> 线上官网：`https://hanzimochi.mrwengkb.com/`
> 隐私政策网址：`https://hanzimochi.mrwengkb.com/privacy.html`

---

## 0. 获取签名 `.aab`（GitHub Actions 自动构建）

仓库已内置完整的 Android 工程（`android/`，`compileSdk 36` / `targetSdk 36` / `minSdk 24`）和自动化构建工作流（`.github/workflows/android.yml`）。

### 首次配置签名密钥（一次性）

打开 GitHub 仓库 `MrWengKB/HanziMochi` → **Settings › Secrets and variables › Actions › New repository secret**，添加与你其他安卓项目（如 `HanziMatch`）相同的 4 个 Secret：

| Secret 名称 | 说明 |
| :--- | :--- |
| `ANDROID_KEYSTORE_BASE64` | 签名 `.jks` 文件的 Base64 编码（Mac 上运行 `base64 -i release.jks \| pbcopy` 获取） |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore 密码 |
| `ANDROID_KEY_ALIAS` | Key 别名 |
| `ANDROID_KEY_PASSWORD` | Key 密码 |

配置完成后，进入仓库 **Actions › Android build (AAB) › Run workflow**（或每次推送 `main` 时自动触发）：
* 自动生成已签名的 **`HanziMochi-v1.0.1.aab`**（仅构建 Google Play 专用 `play` 渠道 `.aab`，不构建 `.apk`；**零联网权限**、无自更新代码、无 `REQUEST_INSTALL_PACKAGES` 权限、无统计 SDK，且原生支持系统文件选择器导入自定义 CSV 与保存空白模板）。
* 自动发布到仓库 **Releases** 页面，同时也会保留在 Actions 的 **Artifacts** 中可直接下载。

> 未配置 Secret 时，GitHub Actions 仍会验证构建并输出 debug 版 `.aab` 供检查，但上传 Google Play 必须使用配置 Secret 后生成的 **release 签名版 `HanziMochi-v1.0.1.aab`**。

---

## 1. 商店素材清单（全部已生成在 `play-store/`）

| Play Console 上传项 | 本地文件路径 | 规格要求 | 状态 |
| :--- | :--- | :--- | :--- |
| **App Bundle (`.aab`)** | GitHub Releases `v1.0.1` 中的 `HanziMochi-v1.0.1.aab` | 已签名 release `play` 版本（不构建 `.apk`） | CI 自动构建 |
| **应用图标（App icon）** | `play-store/icon-512.png` | `512 × 512` PNG（字圆圆 Mochi 不透明满铺背景，无白边） | 已就绪 |
| **置顶大图（Feature graphic）** | `play-store/feature-graphic.png` | `1024 × 500` PNG（无文字绘本插画） | 已就绪 |
| **手机截图 1（选课开始页）** | `play-store/screenshots/1-start.png` | `1080 × 1920` PNG（9:16 竖屏） | 已就绪 |
| **手机截图 2（草原探索）** | `play-store/screenshots/2-meadow.png` | `1080 × 1920` PNG（9:16 竖屏） | 已就绪 |
| **手机截图 3（沙滩防误触预览）** | `play-store/screenshots/3-beach-preview.png` | `1080 × 1920` PNG（9:16 竖屏） | 已就绪 |
| **手机截图 4（樱花丘陵合体组字）** | `play-store/screenshots/4-sakura-synergy.png` | `1080 × 1920` PNG（9:16 竖屏） | 已就绪 |
| **手机截图 5（雪原通关结算）** | `play-store/screenshots/5-snow-clear.png` | `1080 × 1920` PNG（9:16 竖屏） | 已就绪 |
| **7 英寸平板截图（5 张）** | `play-store/screenshots/tablet-7/1-start.png` 至 `5-snow-clear.png` | `1920 × 1200` PNG（16:10 横屏，短边 ≥ 1080） | 已就绪 |
| **10 英寸平板截图（5 张）** | `play-store/screenshots/tablet-10/1-start.png` 至 `5-snow-clear.png` | `2560 × 1600` PNG（16:10 横屏，短边 ≥ 1080） | 已就绪 |

> 7 英寸与 10 英寸平板截图均采用横屏 16:10 高清 Retina 规格，包含选课开始页、秘境森林探索、暖阳沙滩防误触预览、樱花丘陵合体组字与极光雪原通关结算 5 个完整场景，完全符合 Google Play 平板精选展示要求。

---

## 2. 商店商品详情文案（Play Console「壮大用户群 › 商店展示 › 主要商品详情」）

建议将默认语言设为 **简体中文（zh-CN）**，并添加 **English (United States) — en-US** 译文。

### 简体中文（zh-CN，建议默认）

* **应用名称（最多 30 字）**：
  ```
  字圆圆冒险记
  ```

* **简短说明（最多 80 字，当前 35 字）**：
  ```
  化身可爱字圆圆，吃蘑菇成长，用合体组字、组词与拼音巧选同伴闯关！
  ```

* **完整说明（最多 4000 字）**：
  ```
  《字圆圆冒险记》（HanziMochi）是一款专为小学生与汉字学习者打造的 2D 俯视角汉字探索与策略收集游戏。

  在有限的蘑菇资源下，不能无脑拉人入队——你需要仔细观察底部“队伍成员板”中已有的汉字，在草原、沙滩、森林、山地、雪原与樱花丘陵间穿梭，主动思考字形、词义与读音，挑选收益最高的汉字同伴壮大队伍，最终开启出口闯关！

  【核心玩法特色】
  • 贴合小学课次字库：内置一至四年级共 1184 个常用汉字，可自由选择起始与结束年级课次范围，循序渐进巩固识字。
  • 合体组字惊喜连连：新同伴与队伍已有成员凑成新字（如「日 + 月 = 明」「女 + 子 = 好」），立即免费诞生新同伴加入队伍，不占用招募名额，还支持超纲解锁全字库汉字！
  • 组词与拼音双重联动：成功组成二字词语奖励成长值 +1；不论声调，同声母或同韵母各奖励成长值 +0.5，多重匹配叠加倍数奖励，在“观察—联想—决策”中加深汉字记忆。
  • 策略资源张力：每关蘑菇数量精准控制，无法仅靠吃蘑菇蛮力通关，同时保证每关都有多条可解路径，鼓励动脑筋。
  • 防误触不剧透设计：靠近野生字圆圆先弹出预览卡片，确认后才消耗名额，不直接剧透答案，把完整的思考空间留给孩子。
  • 6 套手绘绘本生态：晨露草原、暖阳沙滩、秘境森林、云端山地、极光雪原、樱花丘陵轮番登场，每关都是新鲜风景。
  • 自动本地存档 & 完全离线：随时退出、下次继续冒险；无需联网、无需注册、零广告、零内购、零数据收集，孩子和家长都能放心使用。
  ```

### English (en-US)

* **App name (max 30 chars)**:
  ```
  HanziMochi: Chinese Adventure
  ```

* **Short description (max 80 chars, 75 chars)**:
  ```
  Explore cozy biomes, collect mushrooms, and combine Chinese characters!
  ```

* **Full description (max 4000 chars)**:
  ```
  HanziMochi is a cozy 2D top-down Chinese character (Hanzi) exploration and strategy collection game designed for primary-school learners, families, and anyone practicing Mandarin literacy.

  Play as a cute Hanzi mochi! Because mushrooms on each map are carefully budgeted, you cannot simply recruit every character you meet. Instead, check your Team Board at the bottom of the screen and think strategically about character structure, vocabulary, and Pinyin to grow your team and unlock the exit gate.

  KEY FEATURES
  • Curriculum-Aligned Character Bank: Includes 1,184 primary-school Chinese characters across Grades 1–4. Pick any start and end grade/lesson range to focus on the exact characters you want to practice.
  • Character Composition (组字): Pair two characters that combine into a new character (e.g., 日 + 月 = 明) to spawn a bonus companion for free without using a recruitment slot!
  • Word Formation & Pinyin Matching: Form valid 2-character Chinese words (+1 growth) or match the same Pinyin initial or final regardless of tone (+0.5 each), with combo multipliers when matching multiple teammates!
  • Spoiler-Free Preview: Walk near a wild Hanzi mochi to preview the character and Pinyin before confirming recruitment—avoiding accidental clicks while leaving the thinking to the player.
  • 6 Handcrafted Storybook Biomes: Explore sunlit meadows, sandy beaches, pine forests, highland mountains, snowy tundras, and cherry blossom hills.
  • Offline, Auto-Saved & Family-Safe: Automatic local progress saving, 100% offline play, no accounts, no ads, no in-app purchases, and zero data collection.
  ```

---

## 3. 政策 › 应用内容（App Content）逐项选择清单

进入 Play Console 左侧菜单 **政策与计划 › 应用内容（App content）**，按以下选项逐一填写：

### 3.1 隐私权政策（Privacy policy）
* **网址**：`https://hanzimochi.mrwengkb.com/privacy.html`

### 3.2 应用访问权限（App access）
* 选择：**「所有功能都无需特殊权限即可使用」**（All functionality is available without special access）。

### 3.3 广告（Ads）
* 选择：**「否，我的应用不含广告」**（No, my app does not contain ads）。

### 3.4 内容分级（Content rating — IARC 问卷）
* 联系电子邮件：填你的开发者邮箱。
* 类别选择：**「游戏（Game）」**。
* 问卷所有敏感项全部选 **「否（No）」**：
  * 暴力（Violence）：**否**
  * 性（Sexuality）：**否**
  * 粗俗语言（Language）：**否**
  * 管制物质（Controlled substance）：**否**
  * 赌博（Gambling）：**否**
  * 用户互动 / 聊天（Users interact）：**否**
  * 分享位置信息：**否**
  * 数字商品购买：**否**
  * 无限制网页访问：**否**
* 提交后预期分级：**ESRB Everyone / PEGI 3 / IARC 3+**。

### 3.5 目标受众群体和内容（Target audience and content）
本游戏面向小学生识字，有两种合规填法，请二选一：

* **推荐方案 A（勾选儿童受众，适合小学教育游戏）**：
  * 目标年龄段勾选：**`6–8 岁`、`9–12 岁`、`13–15 岁`、`16–17 岁`、`18 岁及以上`**（或 `9–12` 及以上）。
  * 勾选儿童年龄段后会触发 **Google Play 家庭政策（Families Policy）自证**：
    * 本应用的 `play` 版 AAB **100% 满足家庭政策要求**：无广告、无第三方追踪/统计 SDK、无社交/聊天、无内购、无账号、所有数据仅本地存储。
    * 隐私政策页面中明确声明不收集儿童个人数据（`privacy.html` 已写明）。
    * 可顺便勾选「申请教师认可（Teacher Approved）」计划以提升家长搜索曝光。
  * **注意**：若包含外部链接（如 `privacy.html` 内的 GitHub Issues 链接），Google Play 审核允许隐私政策页中的联系链接；游戏本体游玩画面中无任何外链。
* **备选方案 B（快速审核路线，参考你的 `HanziQuery`）**：
  * 如希望减少家庭政策额外人工复审周期，可在目标受众仅勾选 **`13–15 岁`、`16–17 岁`、`18 岁及以上`**，并回答「商店商品详情是否会无意中吸引儿童」选 **「是」**（如勾选「是」，Play 会提示或要求符合家庭政策；若选「否」则请勿在商店文案中强调“专为低龄儿童打造”）。对于《字圆圆冒险记》的绘本画风，**直接选方案 A 最自然且完全合规**。

### 3.6 数据安全（Data safety）
* 您的应用是否会收集或分享任何必需的用户数据类型？→ **「否（No）」**。
  * （理由：`play` 版 AAB 打包全套本地资源，不含 Google Analytics / Firebase / 广告 SDK，本地进度仅存于设备 `localStorage` 且永不上传。）
* 后续加密/删除问题在选「否」后会自动跳过，直接提交保存即可。

### 3.7 广告 ID（Advertising ID）
* 您的应用是否使用广告 ID？→ **「否（No）」**。

### 3.8 其他声明项（全部选「否」）
* **新闻应用（News apps）**：否
* **政府应用（Government apps）**：否
* **金融功能（Financial features）**：我的应用不提供任何金融功能
* **健康（Health）**：我的应用没有任何健康功能
* **COVID-19 追踪/状态**：不适用 / 否

---

## 4. 商店设置（Store settings）

进入 **壮大用户群 › 商店展示 › 商店设置**：
* **应用或游戏**：`游戏（Game）`
* **类别（Category）**：`教育（Educational）`（或 `益智 / Puzzle`）
* **标签（Tags，最多选 5 个）**：`Educational`（教育）、`Word`（文字）、`Puzzle`（益智）、`Casual`（休闲）、`Offline`（离线）
* **商店详情联系信息**：
  * 电子邮件：填你的开发者联系邮箱（必填，公开展示）
  * 网站：`https://hanzimochi.mrwengkb.com/`
  * 电话：留空

---

## 5. 首次上架与后续更新流程

1. **创建应用**：Play Console 首页点击「创建应用」→ 名称填 `字圆圆冒险记` → 默认语言选 `简体中文（中国大陆）` → 类型选「游戏」→ 免费 → 勾选开发者政策声明。
2. **完成“设置您的应用”清单**：按第 2、3、4 节填完应用内容、商店设置与主要商品详情，上传 `play-store/icon-512.png`、`play-store/feature-graphic.png` 与 `play-store/screenshots/1-start.png` 至 `5-snow-clear.png`。
3. **上传 `.aab`（测试 › 内部测试）**：
   * 选择由 Google 管理签名密钥（**Play 应用签名 / Play App Signing**）。
   * 上传 GitHub Releases 下载的 **`HanziMochi-v1.0.1.aab`**。
   * 版本说明（Release notes）：
     * `zh-CN`：`《字圆圆冒险记》v1.0.1：全新微笑字圆圆应用图标、自由起止课次范围选择、非连环合体组字与组词平衡优化、自定义 CSV 字库格式指引与空白模板下载。`
     * `en-US`：`HanziMochi v1.0.1: new smiling Mochi icon, flexible lesson range selector, refined composition & word balance, and CSV format guide with blank template download.`
4. **封闭测试（个人开发者账号必做）**：
   * 在「测试 › 封闭测试」创建发布轨道（可从内部测试直接升级），邀请至少 **12 名测试者** 连续参与测试 **14 天** 后即可申请开通正式版（Production）发布权限。
5. **后续发版更新**：
   * 只需修改 `android/version.properties` 递增 `VERSION_NAME`（如 `1.0.2`）和 `VERSION_CODE`（如 `3`），推送到 `main` 后 GitHub Actions 会自动生成新的 `HanziMochi-v1.0.2.aab` 并发布到 GitHub Releases，下载后上传 Play Console 即可。

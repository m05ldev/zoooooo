# ZOOOOOO · Cyber Zoo — 开发文档

> 源需求：`构思设想.md`（产品边界以它为准）
> 域名：`zoooooo.cv`（z + 6 个 o）｜托管：Cloudflare Pages｜技术栈：纯静态 HTML/CSS/JS，零依赖零构建

## 一、交付目标（第一版验收）

- [x] 本地直接打开可运行，PC/手机布局正常
- [x] 五个区域（森林/海洋/草原/萌宠/神秘）完整展示
- [x] ≥35 种动物（实际 43 种）
- [x] 点击动物打开档案（性格/习性/食物/趣味介绍）
- [x] 动物随机状态切换（睡觉/吃饭/散步/玩耍/观察/发呆/兴奋/生气）
- [x] 喂食（6 种食物，对口食物有专属反应）+ 摸摸（随机反馈）
- [x] 随机事件 Toast 公告（猴子偷东西/企鹅滑倒等）
- [x] 搜索动物 + 随机动物按钮
- [x] ≥3 个隐藏彩蛋（不公布触发条件）
- [x] localStorage 保存偏好（动画开关/喂食记录/解锁彩蛋/访问次数）
- [x] 无控制台报错，无外部 API/CDN 依赖

## 二、文件结构

```
zoooooo/
├── index.html          页面骨架（header/nav/公告/toast/区域/档案弹层/footer）
├── css/
│   ├── style.css       基础、header、导航、footer、弹层、toast
│   ├── animals.css     动物卡片、状态徽章、区域主题色、动画
│   └── responsive.css  移动端（两列卡片、横向滑动导航、底部弹层）
├── js/
│   ├── animals.js      区域与动物数据（唯一数据源，扩展只改这里）
│   ├── app.js          渲染、导航过滤、搜索、随机、时钟、localStorage
│   ├── interactions.js 喂食/摸摸/状态机（定时随机切换状态）
│   └── events.js       随机事件调度 + 彩蛋 + 广播文案库
├── assets/
│   └── favicon.svg     动物园图标
└── README.md           本文档
```

## 三、实现要点

1. **数据驱动**：动物数据集中在 `animals.js`，UI 不硬编码动物；加动物 = 加一条数据。
2. **状态机**：每只动物独立计时（10–20s 随机），从状态池随机切换；卡片右上角状态徽章实时反映。
3. **动画纪律**：只用 CSS transform/opacity（合成器友好），无 setInterval 刷屏；`prefers-reduced-motion` 与手动开关双通道禁用。
4. **弹层**：PC 居中弹窗，手机底部抽屉（`responsive.css` 切换），触屏按钮 ≥44px。
5. **彩蛋**：猫咪连点 5 次→嫌弃爆发；Logo 连点 3 次→随机广播；动物连点 10 次→解锁隐藏档案。触发后写入 localStorage 不再重复。
6. **趣味数据**：今日访客为本地伪随机（日期做种子），广播每 30s 轮换，纯娱乐无统计含义。

## 四、部署（Cloudflare Pages）

1. 控制台 → Workers & Pages → Create → Pages → **Upload assets**（上传整个 `zoooooo/` 目录打包的 zip，根目录即站点根）
2. 自定义域名添加 `zoooooo.cv`
3. DNS 把 `zoooooo.cv` 的 A 记录从搬瓦工 IP 改为 Pages 分配的 IP（否则不指向 Pages）
4. 生效几分钟；GitHub 集成可选（本仓库已 git init，推到 GitHub 后可改用 Git 集成自动部署）

## 五、V1.0 稳定性修复（2026-12-24）

- 灵动岛 toast 手机端移到底部（原 top:74px 遮挡两行顶栏的 logo/导航）
- 隐藏档案持久化：解锁写 localStorage（`zoo.egg.secret.<id>`），刷新后重开档案直接显示隐藏内容
- 初始状态同步：`States.start()` 分配随机状态后立即 `syncCards()` 回写卡片（data-state + 徽章），消除「加载后先显示发呆、10 秒后才随机」的不一致
- 随机事件与动物对应：事件文案 emoji 全部改为园内实际存在的动物（🐒 猴子/🐧 企鹅不在园内，已替换为浣熊/海豚/海豹）
- 统一过滤：`applyFilters()` 单通道，导航区域与搜索查询叠加生效，互不覆盖（原两套逻辑互相覆盖 display）
- 弹窗焦点管理：打开时焦点进入弹窗（tabindex=-1），关闭后焦点归还原触发卡片/按钮；`.modal:focus` 去描边
- 验证：四 JS 语法通过；事件 emoji 覆盖检查 ALL OK（43 只动物、5 区域不变）

## 六、后续扩展位（第一版不做）

- 动物图鉴收集进度条（数据已有，加个渲染即可）
- 更多区域（夜行区/极地区）
- 游客留言板（需要后端，超出纯静态边界）

/* ============================================================
   ZOOOOOO · Living Zoo — behavior.js 行为决策与状态机
   狐狸完整行为闭环：选目的地 → 行走 → 停留 → 躲藏 → 出来
   模拟层只改状态/坐标，渲染由 render.js 负责
   ============================================================ */

const Behavior = {
  SPEED: 55,           // 行走速度（坐标/秒）
  TICK_MS: 100,        // 决策循环
  timer: null,

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), this.TICK_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { clearInterval(this.timer); this.timer = null; }
      else if (!this.timer) this.start();
    });
  },

  /* ---------- 主循环 ---------- */
  tick() {
    const now = performance.now();
    const a = FOX;
    const dt = this.TICK_MS / 1000;

    switch (a.state) {
      case 'idle':
        if (now >= a.stateUntil) this.chooseTarget(a);
        break;

      case 'walking':
        this.stepToward(a, dt);
        if (this.arrived(a)) {
          a.state = 'staying';
          a.stateUntil = now + this.stayDuration(a);
        }
        break;

      case 'staying':
        if (now >= a.stateUntil) {
          a.state = 'idle';
          a.stateUntil = now + 1200 + Math.random() * 2800;
        }
        break;

      case 'hiding':
        this.stepToward(a, dt);
        if (this.arrived(a)) {
          a.state = 'hidden';
          a.hiddenUntil = now + this.hideDuration(a);
          Events.push('hide', `${FOX.name}躲进了树洞。`);
          Announce.maybePush('hide', FOX);
        }
        break;

      case 'hidden':
        if (now >= a.hiddenUntil) {
          a.state = 'idle';
          a.x = SPOTS.den.x; a.y = SPOTS.den.y;
          a.stateUntil = now + 800;
          Events.push('emerge', `${FOX.name}从树洞里钻了出来，抖了抖毛。`);
          Announce.maybePush('emerge', FOX);
        }
        break;
    }
    Render.sync(FOX);
  },

  /* ---------- 目的地选择：性格加权 ---------- */
  chooseTarget(a) {
    const p = a.personality;
    const pool = [];

    // 树洞：胆量低 + 天气差 → 更想躲
    const denChance = (100 - p.brave) * 0.4 + (World.weather !== 'sunny' ? 22 : 0);
    if (Math.random() * 100 < denChance) pool.push({ ...SPOTS.den, w: 3, isDen: true });

    // 果树 / 溪边：活跃度驱动觅食饮水
    if (Math.random() < p.active / 130) pool.push({ ...SPOTS.fruit, w: 2 });
    if (Math.random() < p.active / 150) pool.push({ ...SPOTS.stream, w: 2 });

    // 石头：懒惰高 → 晒太阳打盹
    if (Math.random() < p.lazy / 120) pool.push({ ...SPOTS.rock, w: 2 });

    // 草地：好奇心高 → 远处草地；好奇低 → 附近
    const grass = SPOTS.grass[Math.floor(Math.random() * SPOTS.grass.length)];
    pool.push({ ...grass, w: p.curious / 60 });
    if (p.curious < 50) pool.push({ ...SPOTS.grass[3], w: 2 });   // 近处兜底

    if (!pool.length) { a.stateUntil = performance.now() + 1500; return; }

    const total = pool.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    for (const c of pool) { r -= c.w; if (r <= 0) { a.target = c; break; } }
    if (!a.target) a.target = pool[0];

    a.state = a.target.isDen ? 'hiding' : 'walking';
    Events.push('move', `${FOX.name}朝${a.target.label}走去了。`);
  },

  /* ---------- 行走 ---------- */
  stepToward(a, dt) {
    const t = a.target;
    const dx = t.x - a.x, dy = t.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) return;
    const step = Math.min(this.SPEED * dt, dist);
    a.x += (dx / dist) * step;
    a.y += (dy / dist) * step;
    // 朝向随方向翻转
    if (Math.abs(dx) > 4) a.facing = dx > 0 ? 1 : -1;
    // 边界 clamp（双保险：目的地本身在界内）
    a.x = Math.max(World.MARGIN, Math.min(World.W - World.MARGIN, a.x));
    a.y = Math.max(World.MARGIN, Math.min(World.H - World.MARGIN - 30, a.y));
  },

  arrived(a) {
    const t = a.target;
    return t && Math.hypot(t.x - a.x, t.y - a.y) < 8;
  },

  /* 停留时长：懒惰度高 → 久；夜间 → 久 */
  stayDuration(a) {
    const p = a.personality;
    let base = 3000 + p.lazy * 45 + Math.random() * 2500;
    if (World.time === '夜晚') base *= 1.4;
    return base;
  },

  /* 躲藏时长：胆量低/雨天 → 更久 */
  hideDuration(a) {
    const p = a.personality;
    let base = 20000 + (100 - p.brave) * 220 + Math.random() * 22000;
    if (World.weather === 'rainy') base *= 1.5;
    if (World.time === '夜晚') base *= 1.25;
    return base;
  },
};

/* ---------- 事件与公告（Phase 1 骨架） ---------- */
const Events = {
  log: [],                       // 内部日志（最近 200 条）
  push(type, text) {
    this.log.unshift({ t: Date.now(), type, text });
    if (this.log.length > 200) this.log.length = 200;   // 日志上限
  },
};

const Announce = {
  shown: new Set(),
  maybePush(type, animal) {
    const key = type + '.' + animal.id + '.' + Math.floor(Date.now() / 3600e3);
    if (this.shown.has(key)) return;                    // 同类每小时只发一次
    this.shown.add(key);
    const lines = {
      hide: `🌳 ${animal.name}钻进树洞里躲了一会儿。森林里安静了几分。`,
      emerge: `🦊 ${animal.name}从树洞里钻了出来，抖了抖毛，继续散步。`,
    };
    const text = lines[type];
    if (text) showAnnounce(text);
    // 旧 key 清理，避免 Set 无限增长
    if (this.shown.size > 60) this.shown = new Set([...this.shown].slice(-30));
  },
};

let announceTimer = null;
function showAnnounce(text) {
  const el = document.getElementById('announce');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => el.classList.remove('show'), 5000);
}

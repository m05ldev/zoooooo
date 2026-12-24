/* ============================================================
   ZOOOOOO · Living Zoo — persistence.js 存档与离线推演
   命名空间 zoo2.*（与 V1.0 的 zoo.* 隔离）
   ============================================================ */

const NS = 'zoo2.';

const Store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(NS + key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem(NS + key, JSON.stringify(val)); } catch (e) { /* 隐私模式静默 */ }
  },
};

const Save = {
  KEY: 'forest',

  save() {
    Store.set(this.KEY, {
      v: 1,
      savedAt: Date.now(),
      fox: { x: FOX.x, y: FOX.y, state: FOX.state, stateUntil: FOX.stateUntil, hiddenUntil: FOX.hiddenUntil },
      weather: World.weather,
    });
  },

  /* 离线推演：上次离开 → 现在，按时间差推进（上限防异常） */
  load() {
    const s = Store.get(this.KEY, null);
    if (!s || !s.fox) return false;
    FOX.x = s.fox.x; FOX.y = s.fox.y;
    FOX.state = s.fox.state || 'idle';
    FOX.stateUntil = s.fox.stateUntil || 0;
    FOX.hiddenUntil = s.fox.hiddenUntil || 0;

    // 离线推演：最多补算 6 小时
    const gap = Math.min((Date.now() - (s.savedAt || 0)) / 1000, 6 * 3600);
    if (gap > 60) {
      const steps = Math.min(Math.floor(gap / 20), 60);   // 每 20s 一个采样点
      for (let i = 0; i < steps; i++) this.advance(s, i / steps);
    }
    return true;
  },

  /* 简化演化：离线期间狐狸随机散步/躲藏若干次 */
  advance(s, fraction) {
    const now = performance.now();
    if (FOX.state === 'idle' && now >= FOX.stateUntil) {
      // 直接落一个结果态
      const r = Math.random();
      if (r < .25) {                                     // 走到了某处
        const spots = [SPOTS.stream, SPOTS.fruit, SPOTS.rock, ...SPOTS.grass];
        const t = spots[Math.floor(Math.random() * spots.length)];
        FOX.x = t.x; FOX.y = t.y;
        FOX.state = 'staying';
        FOX.stateUntil = now + Behavior.stayDuration(FOX);
        Events.push('offline', `离线期间，${FOX.name}去过${t.label}。`);
      } else if (r < .4) {                                // 躲了一会儿
        FOX.x = SPOTS.den.x; FOX.y = SPOTS.den.y;
        FOX.state = 'hidden';
        FOX.hiddenUntil = now + Behavior.hideDuration(FOX);
        Events.push('offline', `离线期间，${FOX.name}在树洞里躲过一阵。`);
      } else {
        FOX.stateUntil = now + 3000;
      }
    } else if (FOX.state === 'hidden' && now >= FOX.hiddenUntil) {
      FOX.state = 'idle';
      FOX.stateUntil = now + 2000;
    }
  },
};

/* 多标签页：BroadcastChannel 广播（last-write-wins 简化版） */
const Sync = {
  ch: null,
  init() {
    if (typeof BroadcastChannel === 'undefined') return;
    this.ch = new BroadcastChannel('zoo2-forest');
    this.ch.onmessage = e => {
      if (e.data?.type === 'save') {
        // 其他标签页刚保存过：接受对方的世界状态（不重复推演）
        const s = Store.get(Save.KEY, null);
        if (s && s.savedAt > Save.lastSaveAt) {
          FOX.x = s.fox.x; FOX.y = s.fox.y;
          FOX.state = s.fox.state; FOX.stateUntil = s.fox.stateUntil;
        }
      }
    };
  },
  broadcast() {
    this.ch?.postMessage({ type: 'save', at: Date.now() });
  },
};

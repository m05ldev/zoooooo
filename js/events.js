/* ============================================================
   ZOOOOOO · events.js — 公告 toast / 随机事件 / 彩蛋 / 本地存储
   ============================================================ */

/* ---------- localStorage 封装（偏好持久化） ---------- */
const Store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('zoo.' + key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem('zoo.' + key, JSON.stringify(val)); } catch (e) { /* 隐私模式静默失败 */ }
  },
};

/* ---------- toast 公告 ---------- */
let toastTimer = null;
function showToast(text, ms = 4200) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ---------- 随机事件调度 ----------
   频率：25–55s 随机一次，页面不在前台就暂停（省 CPU） */
const Events = {
  timer: null,
  start() {
    if (this.timer) return;
    const loop = () => {
      this.fire();
      this.timer = setTimeout(loop, 25000 + Math.random() * 30000);
    };
    this.timer = setTimeout(loop, 12000 + Math.random() * 10000); // 首次稍晚
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { clearTimeout(this.timer); this.timer = null; }
      else if (!this.timer) this.start();
    });
  },
  fire() {
    const text = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
    showToast(text);
    // 事件里提到的动物抖一下（如果在场）
    const m = text.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    if (m) {
      const icon = m[0];
      const card = document.querySelector(`.card[data-icon="${icon}"]`);
      if (card) {
        card.classList.remove('bounce');
        void card.offsetWidth;
        card.classList.add('bounce');
      }
    }
  },
};

/* ---------- 彩蛋 ---------- */
const Eggs = {
  /* 记录彩蛋触发状态，防重复 */
  seen(key) { return !!Store.get('egg.' + key, false); },
  mark(key) { Store.set('egg.' + key, true); },

  /* 彩蛋 1：Logo 连点 3 次 → 随机广播 */
  logoClicks: 0,
  onLogoClick() {
    this.logoClicks++;
    const logo = document.getElementById('logo');
    logo.querySelector('.logo-mark').style.transform = 'rotate(' + (this.logoClicks * 40) + 'deg)';
    if (this.logoClicks >= 3) {
      this.logoClicks = 0;
      const text = LOGO_BROADCASTS[Math.floor(Math.random() * LOGO_BROADCASTS.length)];
      showToast(text, 5200);
      document.getElementById('broadcast').textContent = text;
      this.mark('logo');
    }
  },

  /* 彩蛋 2：猫咪连点 5 次 → 嫌弃爆发 */
  catClicks: 0,
  onCatClick() {
    this.catClicks++;
    if (this.catClicks >= 5) {
      this.catClicks = 0;
      showToast('🐈 猫咪：「说了多少遍了，别戳我。」它转身走了。', 5200);
      this.mark('cat');
    }
  },

  /* 彩蛋 3：任意动物连点 10 次 → 解锁隐藏档案 */
  clickStreak: {},
  onAnimalClick(id) {
    this.clickStreak[id] = (this.clickStreak[id] || 0) + 1;
    if (this.clickStreak[id] >= 10) {
      this.clickStreak[id] = 0;
      this.mark('secret.' + id);
      const a = findAnimal(id);
      showToast(`🐾 ${a.n}：「好吧，看在你这么执着的份上……」解锁了隐藏档案。`, 5600);
      const card = document.querySelector(`.card[data-id="${id}"]`);
      if (card) {
        card.classList.remove('unlocked');
        void card.offsetWidth;
        card.classList.add('unlocked');
      }
      return true; // 调用方据此显示隐藏介绍
    }
    return false;
  },
};

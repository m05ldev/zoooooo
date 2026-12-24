/* ============================================================
   ZOOOOOO · Living Zoo — app.js 初始化与效果层
   ============================================================ */

(function () {
  'use strict';

  const $ = id => document.getElementById(id);

  /* ---------- HUD：时间 / 天气 ---------- */
  function tickHud() {
    World.updateTime();
    World.updateWeather();
    const now = World.now();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    $('hudTime').textContent = `${hh}:${mm} · ${World.time}`;
    $('hudWeather').textContent = World.weatherIcon();
  }

  /* ---------- CSS 效果层 ---------- */
  function buildFx() {
    const fx = $('fxLayer');
    // 光斑
    for (const c of ['g1', 'g2', 'g3']) {
      const g = document.createElement('div');
      g.className = 'glow ' + c;
      fx.appendChild(g);
    }
    // 落叶（8 片，随机横向摆动）
    for (let i = 0; i < 8; i++) {
      const l = document.createElement('div');
      l.className = 'leaf';
      l.textContent = ['🍂', '🍃'][i % 2];
      l.style.left = (5 + Math.random() * 90) + '%';
      l.style.animationDuration = (9 + Math.random() * 10) + 's';
      l.style.animationDelay = (-Math.random() * 12) + 's';
      l.style.setProperty('--sway', (Math.random() * 90 - 45) + 'px');
      fx.appendChild(l);
    }
    // 溪流波光
    const r = document.createElement('div');
    r.className = 'ripple';
    r.style.left = '72%'; r.style.top = '88%';
    r.style.width = '60px'; r.style.height = '24px';
    fx.appendChild(r);
    applyWeatherFx();
  }

  function applyWeatherFx() {
    const fx = $('fxLayer');
    fx.querySelectorAll('.rain-drop').forEach(e => e.remove());
    if (World.weather === 'rainy') {
      for (let i = 0; i < 26; i++) {
        const d = document.createElement('div');
        d.className = 'rain-drop';
        d.style.left = (Math.random() * 100) + '%';
        d.style.animationDuration = (0.5 + Math.random() * 0.5) + 's';
        d.style.animationDelay = (-Math.random() * 1.2) + 's';
        d.style.opacity = .4 + Math.random() * .5;
        fx.appendChild(d);
      }
      showAnnounce('🌧️ 森林里下起了小雨。');
    }
  }

  /* ---------- 启动 ---------- */
  function init() {
    Render.init();
    World.updateTime();
    World.updateWeather();
    Restore: {
      const restored = Save.load();
      if (restored) {
        const gapMin = '刚刚';
        showAnnounce(`🌲 ${FOX.name}还在森林里。${World.mood()}`);
      } else {
        showAnnounce('🌲 森林区开放了。狐狸正在草地上散步。');
      }
    }
    tickHud();
    buildFx();
    Render.sync(FOX);

    Behavior.start();
    Save.lastSaveAt = Date.now();

    // 定期存档 + 广播（多标签页同步）
    setInterval(() => { Save.save(); Sync.broadcast(); }, 5000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { Save.save(); Sync.broadcast(); }
    });
    window.addEventListener('beforeunload', () => { Save.save(); Sync.broadcast(); });

    Sync.init();
    setInterval(tickHud, 30000);
    setInterval(applyWeatherFx, 10 * 60e3);   // 天气每 10 分钟重算
  }

  document.addEventListener('DOMContentLoaded', init);
})();

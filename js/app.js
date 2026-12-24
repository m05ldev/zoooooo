/* ============================================================
   ZOOOOOO · app.js — 渲染 / 导航 / 搜索 / 弹层 / 初始化
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 工具 ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 渲染 ---------- */
  function render() {
    const zoo = $('#zoo');
    zoo.innerHTML = '';
    ZONES.forEach(zone => {
      const sec = document.createElement('section');
      sec.className = 'zone';
      sec.dataset.zone = zone.id;
      sec.dataset.theme = zone.id;
      sec.innerHTML = `
        <div class="zone-head">
          <span class="zone-icon">${zone.icon}</span>
          <span class="zone-title">${zone.name}<span class="en">${zone.en}</span></span>
          <span class="zone-desc">${zone.desc}</span>
          <span class="zone-count">${zone.animals.length} 只</span>
        </div>
        <div class="zone-body">
          <div class="cards">
            ${zone.animals.map(a => `
              <div class="card" data-id="${a.id}" data-icon="${a.e}" data-zone="${zone.id}" data-state="stare">
                <span class="card-state">😐</span>
                <span class="card-icon">${a.e}</span>
                <div class="card-name">${esc(a.n)}</div>
                <div class="card-en">${esc(a.en)}</div>
              </div>`).join('')}
          </div>
        </div>`;
      zoo.appendChild(sec);
    });
    bindCards();
    States.start();        // 初始状态由状态机分配
  }

  /* ---------- 卡片交互 ---------- */
  function bindCards() {
    $$('.card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const animal = findAnimal(id);
        if (!animal) return;               // 数据缺失时静默跳过，不炸整条处理链
        // 弹跳反馈
        card.classList.remove('bounce');
        void card.offsetWidth;
        card.classList.add('bounce');
        // 彩蛋：猫咪
        if (animal.en === 'Cat') Eggs.onCatClick();
        // 彩蛋：连点 10 次解锁（刷新后已解锁的从 localStorage 恢复）
        const unlocked = Eggs.onAnimalClick(id) || Eggs.seen('secret.' + id);
        openModal(id, unlocked, card);
      });
    });
  }

  /* ---------- 统一过滤：导航区域 + 搜索查询叠加生效，互不覆盖 ---------- */
  let activeZone = 'all';

  function applyFilters() {
    const q = $('#search').value.trim().toLowerCase();
    $$('.zone').forEach(sec => {
      const zoneOk = activeZone === 'all' || sec.dataset.zone === activeZone;
      sec.style.display = zoneOk ? '' : 'none';
    });
    $$('.card').forEach(card => {
      const a = findAnimal(card.dataset.id);
      if (!a) return;
      const hit = !q || a.n.toLowerCase().includes(q) || a.en.toLowerCase().includes(q);
      card.classList.toggle('hit', !!q && hit);
      card.classList.toggle('dimmed', !!q && !hit);
    });
  }

  function bindNav() {
    $$('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeZone = btn.dataset.zone;
        applyFilters();
        if (activeZone !== 'all') {
          const target = $(`.zone[data-zone="${activeZone}"]`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  function bindSearch() {
    const input = $('#search');
    input.addEventListener('input', () => applyFilters());
    // 回车滚到第一只命中
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const first = $('.card.hit');
        if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  /* ---------- 随机动物 ---------- */
  function bindRandom() {
    $('#btnRandom').addEventListener('click', () => {
      const a = ALL_ANIMALS[Math.floor(Math.random() * ALL_ANIMALS.length)];
      openModal(a.id, Eggs.seen('secret.' + a.id), $('#btnRandom'));
      const card = $(`.card[data-id="${a.id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.remove('bounce');
        void card.offsetWidth;
        card.classList.add('bounce');
      }
    });
  }

  /* ---------- 档案弹层 ---------- */
  let currentAnimal = null;
  let triggerEl = null;      // 打开前的焦点元素，关闭后归还

  function openModal(id, unlocked, trigger) {
    const a = findAnimal(id);
    if (!a) return;
    currentAnimal = a;
    triggerEl = trigger || null;

    $('#mEmoji').textContent = a.e;
    $('#mName').textContent = a.n;
    $('#mEn').textContent = a.en;
    $('#mState').textContent = States.label(id);
    const zoneEl = $('#mZone');
    zoneEl.textContent = `${ZONES.find(z => z.id === a.zone).icon} ${a.zoneName}`;
    zoneEl.style.background = a.zoneColor;
    $('#mPersonality').innerHTML = '<strong>性 格</strong>' + esc(a.p);
    $('#mHabit').innerHTML = '<strong>习 性</strong>' + esc(a.h);

    // 趣味介绍：已解锁（本次或 localStorage 持久化）则显示隐藏段
    let fact = a.fact;
    if (unlocked) fact += '<br><em style="color:#b8860b">✨ 隐藏档案：它其实偷偷记着每一个来看它的人，只是从来不说。</em>';
    $('#mFact').innerHTML = '<strong>园 方 备 注</strong>' + fact;

    // 食物按钮
    const row = $('#foodRow');
    row.innerHTML = '';
    FOODS.forEach(f => {
      const b = document.createElement('button');
      b.className = 'food-btn';
      b.innerHTML = `<span>${f.e}</span>${esc(f.n)}`;
      b.addEventListener('click', () => Feed.give(id, f.e));
      row.appendChild(b);
    });
    $('#feedResult').textContent = '';
    $('#btnPet').onclick = () => Pet.pet(id);

    $('#modalMask').hidden = false;
    document.body.style.overflow = 'hidden';
    // 焦点管理：打开后焦点进入弹窗
    const modal = $('#modal');
    modal.setAttribute('tabindex', '-1');
    modal.focus({ preventScroll: true });
  }

  function closeModal() {
    $('#modalMask').hidden = true;
    document.body.style.overflow = '';
    // 焦点归还原触发元素
    if (triggerEl && document.contains(triggerEl)) triggerEl.focus({ preventScroll: true });
    else $('#btnRandom').focus({ preventScroll: true });
  }

  function bindModal() {
    $('#modalClose').addEventListener('click', closeModal);
    $('#modalMask').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  }

  /* ---------- 头部趣味数据 ---------- */
  function tickClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    $('#clock').textContent = hh + ':' + mm;
  }

  /* 今日访客：日期做种子的伪随机，纯娱乐 */
  function fakeVisitors() {
    const d = new Date();
    const seed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
    const n = 80 + (seed * 7919) % 420;
    return n + ' 位';
  }

  /* 园区广播轮换 */
  let bIdx = 0;
  function rotateBroadcast() {
    const lines = [
      '📢 广播：欢迎光临 ZOOOOOO，今天动物们情绪稳定。',
      '📢 广播：请勿投喂自带的人类零食，园区食物更香。',
      '📢 广播：神秘区今日开放，但请勿大声喧哗。',
      '📢 广播：浣熊又被拍到翻管理员包了，园方表示已习惯。',
      '📢 广播：乌龟刚才又移动了一小步，耗时三分钟。',
    ];
    $('#broadcast').textContent = lines[bIdx++ % lines.length];
  }

  /* ---------- 底部统计 ---------- */
  function renderBottomStats() {
    const fedCount = Object.keys(Feed.fed).length;
    const eggCount = Object.keys(localStorage).filter(k => k.startsWith('zoo.egg.')).length;
    $('#bottomStats').textContent =
      `已投喂 ${fedCount} 种动物 · 解锁彩蛋 ${eggCount} 个 · 本地存档已启用`;
  }

  /* ---------- 动画开关 ---------- */
  function bindMotionToggle() {
    const btn = $('#btnMotion');
    const apply = on => {
      document.body.classList.toggle('no-motion', !on);
      btn.classList.toggle('off', !on);
      Store.set('motion', on);
    };
    btn.addEventListener('click', () => {
      apply(!document.body.classList.contains('no-motion'));
    });
    apply(Store.get('motion', true));
  }

  /* ---------- Logo 彩蛋 ---------- */
  function bindLogo() {
    $('#logo').addEventListener('click', e => {
      e.preventDefault();
      Eggs.onLogoClick();
    });
  }

  /* ---------- 启动 ---------- */
  function init() {
    render();
    bindNav();
    bindSearch();
    bindRandom();
    bindModal();
    bindLogo();
    bindMotionToggle();

    $('#statAnimals').textContent = ALL_ANIMALS.length;
    $('#statVisitors').textContent = fakeVisitors();
    tickClock();
    setInterval(tickClock, 30000);
    rotateBroadcast();
    setInterval(rotateBroadcast, 30000);

    Events.start();
    renderBottomStats();
    // 访问计数（本地趣味数据）
    const visits = Store.get('visits', 0) + 1;
    Store.set('visits', visits);
  }

  document.addEventListener('DOMContentLoaded', init);
})();

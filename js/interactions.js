/* ============================================================
   ZOOOOOO · interactions.js — 状态机 / 喂食 / 摸摸
   ============================================================ */

/* ---------- 动物状态机 ----------
   每只动物独立计时（10–20s 随机），状态随机切换。
   用单个 setInterval 统一巡检，避免每只动物一个定时器。 */
const States = {
  map: {},        // id -> stateId
  timer: null,
  start() {
    if (this.timer) return;
    ALL_ANIMALS.forEach(a => { this.map[a.id] = this.random(a.id); });
    this.syncCards();          // 初始状态立即回写卡片，与徽章/动画一致
    this.timer = setInterval(() => this.tick(), 10000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { clearInterval(this.timer); this.timer = null; }
      else if (!this.timer) this.start();
    });
  },
  /* 把 map 里的状态回写到卡片（data-state + 徽章图标），供初始化和 tick 共用 */
  syncCards() {
    ALL_ANIMALS.forEach(a => {
      const s = this.map[a.id];
      if (!s) return;
      const card = document.querySelector(`.card[data-id="${a.id}"]`);
      if (card) {
        card.dataset.state = s.id;
        const badge = card.querySelector('.card-state');
        if (badge) badge.textContent = s.icon;
      }
    });
  },
  random(id) {
    const cur = this.map[id];
    let s;
    do { s = STATES[Math.floor(Math.random() * STATES.length)]; }
    while (s.id === cur);                    // 不连续重复
    return s;
  },
  tick() {
    // 每轮随机挑 40% 的动物换状态，避免全园同时刷新
    const pool = ALL_ANIMALS.filter(a => Math.random() < 0.4);
    pool.forEach(a => {
      const s = this.random(a.id);
      this.map[a.id] = s;
      const card = document.querySelector(`.card[data-id="${a.id}"]`);
      if (card) {
        card.dataset.state = s.id;
        card.querySelector('.card-state').textContent = s.icon;
        card.classList.remove('changing');
        void card.offsetWidth;
        card.classList.add('changing');
      }
    });
  },
  label(id) {
    const s = this.map[id];
    return s ? `${s.icon} ${s.label}` : '';
  },
};

/* ---------- 喂食 ----------
   对口食物 → 专属反应；不对口 → 随机敷衍；浣熊全都要 */
const Feed = {
  fed: Store.get('fed', {}),     // id -> { food, times }
  reactions: {
    perfect: ['它两眼放光，一口吞了！', '投喂成功，它冲你点了点头。', '它吃得心满意足，还想再来一份。'],
    ok: ['它闻了闻，勉强吃了一口。', '它表示：这个，能吃，但也就那样。', '它看了看食物，又看了看你，叹了口气。'],
    bad: ['它嫌弃地挪开了。', '它看了一眼就走了，留你一个人尴尬。', '它：「这是什么？」然后走了。'],
  },
  give(animalId, foodEmoji) {
    const a = findAnimal(animalId);
    if (!a) return;
    const perfect = a.f === foodEmoji;
    const isRaccoon = a.en === 'Raccoon';
    const good = perfect || isRaccoon;
    const pool = good ? this.reactions.perfect : (Math.random() < .3 ? this.reactions.ok : this.reactions.bad);
    const text = pool[Math.floor(Math.random() * pool.length)];

    this.fed[animalId] = this.fed[animalId] || {};
    this.fed[animalId].times = (this.fed[animalId].times || 0) + 1;
    if (perfect || isRaccoon) this.fed[animalId].food = foodEmoji;
    Store.set('fed', this.fed);

    // 卡片上浮气泡
    const card = document.querySelector(`.card[data-id="${animalId}"]`);
    if (card) this.floatNote(card, perfect ? '😋 好味道！' : (good ? '🙂 吃掉了' : '🙄 嫌弃'));

    // 弹层结果区
    const result = document.getElementById('feedResult');
    if (result) result.textContent = text + (perfect ? '（对口食物！）' : '');
  },
  floatNote(card, text) {
    let note = card.querySelector('.float-note');
    if (!note) {
      note = document.createElement('div');
      note.className = 'float-note';
      card.appendChild(note);
    }
    note.textContent = text;
    note.classList.remove('show');
    void note.offsetWidth;
    note.classList.add('show');
    setTimeout(() => note.classList.remove('show'), 1800);
  },
};

/* ---------- 摸摸 ---------- */
const Pet = {
  pet(animalId) {
    const a = findAnimal(animalId);
    const text = PET_REACTIONS[Math.floor(Math.random() * PET_REACTIONS.length)];
    const result = document.getElementById('feedResult');
    if (result) result.textContent = '🤚 ' + text;
    const card = document.querySelector(`.card[data-id="${animalId}"]`);
    if (card) Feed.floatNote(card, '🫳 摸摸');
  },
};

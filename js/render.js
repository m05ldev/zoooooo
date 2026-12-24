/* ============================================================
   ZOOOOOO · Living Zoo — render.js 渲染层
   场景逻辑坐标(1200x700) → 屏幕百分比定位 emoji
   模拟层改状态，渲染层只画
   ============================================================ */

const Render = {
  el: null,

  init() {
    this.el = document.getElementById('animalLayer');
    const d = document.createElement('div');
    d.className = 'critter';
    d.id = 'foxEl';
    d.title = '狐狸';
    d.innerHTML = '<span class="crit-emoji">🦊</span>';
    d.addEventListener('click', () => showAnnounce('🦊 狐狸看了你一眼，继续干自己的事。'));
    this.el.appendChild(d);
    this.el.fox = d;
  },

  /* 逻辑坐标 → 百分比 left/top */
  sync(a) {
    const d = this.el.fox;
    if (!d) return;
    const px = (a.x / World.W) * 100;
    const py = (a.y / World.H) * 100;
    const hidden = a.state === 'hidden';
    d.style.left = px + '%';
    d.style.top = py + '%';
    d.style.transform = `translate(-50%, -50%) scaleX(${a.facing})`;
    d.classList.toggle('face-left', a.facing < 0);
    d.classList.toggle('walking', a.state === 'walking' || a.state === 'hiding');
    d.classList.toggle('sniffing', a.state === 'staying');
    d.classList.toggle('hidden-crit', hidden);
  },
};

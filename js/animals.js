/* ============================================================
   ZOOOOOO · Living Zoo — animals.js 动物数据与场景点池
   狐狸（Phase 1 唯一动物）使用 emoji 形象 + 性格参数
   ============================================================ */

/* 场景兴趣点：行为引擎从这里选目的地（都避开了树干等障碍） */
const SPOTS = {
  stream:  { x: 850, y: 520, label: '溪边', kind: 'water' },
  fruit:   { x: 300, y: 430, label: '果树', kind: 'food' },
  rock:    { x: 950, y: 470, label: '石头', kind: 'rest' },
  den:     { x: 560, y: 470, label: '树洞', kind: 'den' },   // 紧贴树洞
  grass: [
    { x: 200, y: 560, label: '草地' },
    { x: 450, y: 600, label: '草地' },
    { x: 700, y: 560, label: '草地' },
    { x: 1050, y: 590, label: '草地' },
    { x: 150, y: 450, label: '草地' },
    { x: 900, y: 350, label: '草地' },
  ],
};

/* 狐狸：Phase 1 行为闭环主角 */
const FOX = {
  id: 'fox',
  emoji: '🦊',
  name: '狐狸',
  personality: {
    active: 78,     // 活跃度：活动频率
    curious: 85,    // 好奇心：探索远处
    social: 45,     // 社交性
    brave: 52,      // 胆量：躲藏概率
    lazy: 25,       // 懒惰度：停留时长
  },
  // 运行时状态（由 behavior.js 维护）
  x: 150, y: 560,
  facing: 1,         // 1 右 / -1 左
  state: 'idle',     // idle | walking | staying | hiding | hidden
  target: null,
  stateUntil: 0,
  hiddenUntil: 0,
};

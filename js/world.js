/* ============================================================
   ZOOOOOO · Living Zoo — world.js 世界时间与环境
   ============================================================ */

const World = {
  /* 场景逻辑坐标：1200 x 700 */
  W: 1200, H: 700,
  MARGIN: 70,                 // 边界留白（动物不越界）

  time: null,                 // '清晨'|'白天'|'午后'|'黄昏'|'夜晚'
  weather: 'sunny',           // sunny | cloudy | rainy
  env: { food: 60, safe: 60, cozy: 60 },

  now() { return new Date(); },

  updateTime() {
    const h = this.now().getHours();
    if (h >= 5 && h < 9) this.time = '清晨';
    else if (h < 12) this.time = '白天';
    else if (h < 15) this.time = '午后';
    else if (h < 19) this.time = '黄昏';
    else this.time = '夜晚';
  },

  /* 天气：每天由日期种子决定（同一天稳定） */
  updateWeather() {
    const d = this.now();
    const seed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
    const r = (seed * 7919) % 100;
    this.weather = r < 62 ? 'sunny' : (r < 88 ? 'cloudy' : 'rainy');
  },

  weatherIcon() {
    return { sunny: '☀️', cloudy: '⛅', rainy: '🌧️' }[this.weather];
  },

  /* 温度体感文案（公告用） */
  mood() {
    const t = this.time;
    if (this.weather === 'rainy') return '森林里下着细雨，草地格外湿润。';
    if (t === '清晨') return '清晨的森林刚被露水洗过。';
    if (t === '黄昏') return '夕阳斜进树林，光斑在草地上晃。';
    if (t === '夜晚') return '天黑了，森林安静下来。';
    return '森林在安静地过自己的日子。';
  },
};

// 星芽工坊。0～4 保留给旧装备，后续编号写入存档，不能随展示顺序改变。
(() => {
  'use strict';
  const lines = [
    ['利剑', 5, [
      ['晨光剑', '挥出越飞越宽的剑气，穿过一排小怪', '#42dcff'],
      ['山岳巨剑', '剑气更宽，一剑扫过大群小怪', '#ffb92e'],
      ['月牙双刃', '挥一下，飞出两道月牙剑气', '#a2adff'],
      ['蝶翼星剑', '三道剑气像蝴蝶翅膀一样展开', '#ff83b5'],
    ]],
    ['锤子', 9, [
      ['栗子重锤', '扔出一把重锤，一下就能打疼小怪', '#ffb248'],
      ['跳跳锤', '砸中一只，再弹向附近的另一只', '#ff85bb'],
      ['大地战锤', '锤子落下，震到周围的小怪', '#ffa250'],
      ['雷面神锤', '重锤震地，闪电还能跳向两只小怪', '#b395ff'],
    ]],
    ['探险枪', 13, [
      ['星豆枪', '按住攻击键，快速发射星豆', '#56ddff'],
      ['流光双枪', '左右开弓，一次射出两颗星豆', '#ffd659'],
      ['银河光枪', '飞快的激光能穿过整排小怪', '#75f5ff'],
    ]],
    ['烈火', 16, [
      ['小火苗', '命中后炸开一小圈火花', '#ff8650'],
      ['熔岩火山', '喷出熔岩弹，炸开更大的火圈', '#ff6a3a'],
      ['飞龙吐息', '一次喷出三股龙焰，点亮大片火海', '#ffb13b'],
    ]],
    ['冰冻', 19, [
      ['冰星', '冻住一只小怪 1 秒，趁机通过', '#82efff'],
      ['霜花', '霜花绽开，冻住挤在一起的小怪', '#8cdeff'],
      ['极光暴雪', '刮起暴风雪，冻住一群小怪 2 秒', '#87faff'],
    ]],
    ['弯刀', 22, [
      ['回风弯刀', '飞出去再飞回来，来回都能打中', '#76e69c'],
      ['双环弯刀', '两把圆环刀同时飞出，再一起飞回', '#ffa451'],
      ['合金飞轮', '更大的双飞轮，飞得快，回得也快', '#96e6ff'],
    ]],
    ['炸弹', 25, [
      ['星星炸弹', '碰到小怪就炸开，波及身边的小怪', '#ffab63'],
      ['连环爆弹', '一颗接一颗，在小怪之间连着炸', '#ff695f'],
      ['追星爆弹', '自动追着小怪飞，命中还能连环炸', '#ff9b69'],
    ]],
    ['龙卷风', 28, [
      ['小旋风', '旋风上下摆动，一路穿过小怪', '#61efc8'],
      ['飞羽双风', '两股旋风一上一下，一起向前飞', '#bef5ff'],
      ['雷云风暴', '越转越大的风暴，扫过更宽的路', '#a690ff'],
    ]],
    ['钻击', 31, [
      ['小钻头', '钻头飞得很快，能钻过一排小怪', '#ffc650'],
      ['彩笔钻', '钻过小怪时，彩墨还会溅到旁边', '#ff8cb8'],
      ['双星钻', '两颗钻头一起出发，连续穿过小怪', '#5cdeff'],
    ]],
    ['飞针', 34, [
      ['松针', '同时发射两根细长的飞针', '#89e67f'],
      ['磁力针', '穿过一只小怪，再转向旁边的小怪', '#ffb579'],
      ['水晶针簇', '三根水晶针一起追踪，穿过小怪', '#e2a3ff'],
    ]],
    ['爆裂', 37, [
      ['星光爆裂', '每段路首次命中，爆发一圈星光', '#ffcf56'],
      ['时光爆裂', '每段路爆裂一次，小怪和飞弹变慢 3 秒', '#bba2ff'],
    ]],
    ['睡觉', 39, [
      ['云朵小憩', '受伤后击中小怪，回一颗心。每段一次', '#ffa3c5'],
      ['月亮深眠', '每段首次命中，补一颗心并加一层护盾', '#c8a4ff'],
    ]],
  ];
  const prices = [0, 20, 80, 220, 400];
  const items = [];
  const routes = lines.map(([title, start, forms], route) => {
    const ids = forms.map(([name, tip, color], stage) => {
      const id = start + stage;
      items.push({ name, tip, color, id, icon: 'gear' + id, route, stage });
      prices[id] = [10, 20, 40, 60][stage];
      return id;
    });
    return { title, ids };
  });
  const get = id => items[id - 5];
  const valid = id => Number.isInteger(id) && id >= 0 && id < prices.length;
  function price(owned, id) {
    if (!valid(id) || owned.includes(id)) return null;
    const item = get(id);
    if (item?.stage && !owned.includes(id - 1)) return null;
    if (item && !item.stage && !owned.some(i => i >= 5)) return 0;
    return prices[id];
  }
  function buy(data, id) {
    const cost = price(data.owned, id);
    if (cost === null || !Number.isSafeInteger(data.gold) || cost > data.gold) return false;
    data.gold -= cost;
    data.owned.push(id);
    return true;
  }
  function inventory(ids) {
    const list = new Set(Array.isArray(ids) ? ids : []);
    list.add(0);
    // 先看整份存档，避免把按获得顺序记录的合法形态误判为越级。
    for (const { id, stage } of items) if (stage && !list.has(id - 1)) list.delete(id);
    return [...list].filter(valid);
  }
  // 第一个路段沿用新手教学。此后按关卡轮换，前 12 关可遇到全部 36 个形态。
  const wheel = [0, 1, 2, 3].flatMap(stage => routes.map(r => r.ids[stage]).filter(valid));
  function trials(n, chapter) {
    const pos = (chapter ? 27 + chapter - 10 : n - 1) * 3;
    return [null, wheel[pos % 36], wheel[(pos + 1) % 36], null, wheel[(pos + 2) % 36]];
  }
  function rearm(battle) {
    for (const key of ['shieldSpent', 'sleepSpent', 'burstSpent', 'dreamShield']) delete battle[key];
  }
  window.SproutForge = { items, routes, get, valid, price, buy, inventory, trials, rearm };
})();

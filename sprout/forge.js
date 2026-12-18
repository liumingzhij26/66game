// 星芽工坊。0～4 保留给旧装备，后续编号写入存档，不能随展示顺序改变。
(() => {
  'use strict';
  const lines = [
    ['利剑', 5, [
      ['晨光剑', '近身快速挥剑', '#42dcff'],
      ['山岳巨剑', '横扫前方一片', '#ffb92e'],
      ['月牙双刃', '近身连斩两次', '#a2adff'],
      ['蝶翼星剑', '近身连斩三次', '#ff83b5'],
    ]],
    ['锤子', 9, [
      ['栗子重锤', '举锤近身重砸', '#ffb248'],
      ['跳跳锤', '锤子弹起再砸', '#ff85bb'],
      ['大地战锤', '震击周围小怪', '#ffa250'],
      ['雷面神锤', '雷击周围小怪', '#b395ff'],
    ]],
    ['探险枪', 13, [
      ['星豆枪', '按住连射，三颗星豆一组', '#56ddff'],
      ['流光双枪', '两颗光弹交叉飞，一起打中小怪', '#ffd659'],
      ['银河光枪', '激光一闪，穿过一排小怪', '#75f5ff'],
    ]],
    ['烈火', 16, [
      ['小火苗', '小火苗上下跳，碰到就炸开', '#ff8650'],
      ['熔岩火山', '熔岩高高抛起，落下炸出大火圈', '#ff6a3a'],
      ['飞龙吐息', '三股龙焰散开，一次打一大片', '#ffb13b'],
    ]],
    ['冰冻', 19, [
      ['冰星', '冰星穿过一排小怪，冻住 1 秒', '#82efff'],
      ['霜花', '霜花转着飞，开花冻住身边的小怪', '#8cdeff'],
      ['极光暴雪', '雪浪越飞越大，冻住一群小怪 2 秒', '#87faff'],
    ]],
    ['弯刀', 22, [
      ['回风弯刀', '弯刀贴身回旋，来回各打一下', '#76e69c'],
      ['双环弯刀', '双环绕身转，连打三下', '#ffa451'],
      ['合金飞轮', '飞轮绕身连打三下，圈子更大', '#96e6ff'],
    ]],
    ['炸弹', 25, [
      ['星星炸弹', '炸弹弹一下，撞上小怪就爆炸', '#ffab63'],
      ['连环爆弹', '炸完一只，接着飞向下一只', '#ff695f'],
      ['追星爆弹', '先飞高，再拐弯追着小怪连环炸', '#ff9b69'],
    ]],
    ['龙卷风', 28, [
      ['小旋风', '身边刮起旋风，前后各打两下', '#61efc8'],
      ['飞羽双风', '旋风绕身连打三下，圈子更大', '#bef5ff'],
      ['雷云风暴', '大风暴绕身连打四下', '#a690ff'],
    ]],
    ['钻击', 31, [
      ['小钻头', '朝面前的小怪连钻两下', '#ffc650'],
      ['彩笔钻', '向前连钻三下，彩墨溅到身边的小怪', '#ff8cb8'],
      ['双星钻', '两个钻头一起转，向前连钻四下', '#5cdeff'],
    ]],
    ['针刺', 34, [
      ['松针', '身边冒出一圈尖刺，向外刺一下', '#89e67f'],
      ['磁力针', '一圈长针向外连刺两下', '#ffb579'],
      ['水晶针簇', '水晶针向四周连刺三下，范围更大', '#e2a3ff'],
    ]],
    ['爆裂', 37, [
      ['星光爆裂', '每段路首次击中，爆开一大圈星光', '#ffcf56'],
      ['时光爆裂', '光环加速飞，每段能让小怪慢 3 秒', '#bba2ff'],
    ]],
    ['睡觉', 39, [
      ['云朵小憩', '泡泡飘着飞，受伤后击中回一颗心。每段一次', '#ffa3c5'],
      ['月亮深眠', '月牙绕弯飞，每段首次击中补心加盾', '#c8a4ff'],
    ]],
  ];
  const prices = [0, 20, 80, 220, 400];
  const items = [];
  const routes = lines.map(([title, start, forms], route) => {
    const ids = forms.map(([name, tip, color], stage) => {
      const id = start + stage;
      if (start === 5) tip += '，按攻击弹回首领飞弹';
      if (start === 9) tip += '，按攻击打碎首领震波';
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

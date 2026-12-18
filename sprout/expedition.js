// 2.0 共用规则。存档只保存数字、枚举和已发现的生物，解锁条件由通关进度推导。
(() => {
  'use strict';
  const forms = [
    ['fire', '火焰六六', 0, '溅起的火花能打中旁边的小怪。', '#ff6c34'],
    ['ice', '冰雪六六', 1, '冻住小怪，趁它没动时跳过去。', '#27bced'],
    ['thunder', '雷电六六', 3, '一道闪电能跳到附近的小怪身上。', '#b66bef'],
    ['angel', '天使六六', 6, '按住跳跃，翅膀让你飘得更慢、飞得更远。', '#57c8c0'],
    ['knight', '骑士六六', 9, '每次出发获得一面盾，挡住一次伤害。', '#567bd0'],
    ['rainbow', '彩虹六六', 15, '火花、冰雪、闪电、护盾、飞行和吸星一起开启。每个宝箱补满 8 秒。', '#ec599c'],
    ['super', '超级六六', 27, '所有变身能力常驻，每段都有一面新盾。', '#e89818'],
  ].map(([id, name, level, tip, color]) => ({ id, name, level, tip, color }));
  const creatures = [
    ['hedgehog', '翻滚刺猬', '先缩成球，接着向前滚。等它卷起来再跳。', 2, 3],
    ['squirrel', '松果松鼠', '举起松果后就要抛出，跳开落点。', 3, 4],
    ['owl', '俯冲猫头鹰', '向上飞一下，再俯冲。别急着起跳。', 2, 5],
    ['turtle', '铠甲小龟', '缩进壳时先等等，探出头再行动。', 4, 4],
    ['frog', '弹跳青蛙', '连跳有节拍，数着它的落地声前进。', 3, 3],
    ['bee', '蜂蜜小蜂', '小伙伴总是成群飞过，留意飞行路线。', 3, 5],
    ['ghost', '害羞幽灵', '会从背后接近，转身看看它！', 4, 6],
    ['mushroom', '分裂蘑菇', '分成两只小蘑菇，别忘了另一只。', 6, 6],
    ['crab', '横行螃蟹', '爱在岸边来回跑，跳到它身后。', 4, 8],
    ['snowman', '冰雪精灵', '地上的冰会让脚步变慢，跳过冰面。', 7, 7],
    ['dragon', '喷火幼龙', '喷火前会蓄力，看到火光就跳。', 8, 9],
    ['robot', '数字机器人', '按数字的规律移动，猜猜下一步。', 9, 9],
  ].map(([id, name, tip, a, b]) => ({ id, name, tip, a, b })).concat(window.SproutScouts?.list || []);
  const secrets = [
    ['风车云屋', '云朵', 'bee'],
    ['花瓣树洞', '树洞', 'angel'],
    ['鲸鱼海湾', '浪花', 'knight'],
    ['水晶长廊', '瀑布', 'ghost'],
    ['晚霞船舱', '飞艇', 'rainbow'],
    ['月光菇屋', '蘑菇', 'cap'],
    ['极光冰窟', '冰洞', 'dragon'],
    ['星轨车站', '陨石', 'ring'],
    ['王冠花园', '城门', 'crown'],
  ].map(([name, door, prize], i) => ({ name, door, prize, id: i + 1, gold: 10 + i * 5 }));
  const difficulty = ['跟着我调', '轻松', '标准', '挑战'];
  const hats = { cap: '月光菇帽', ring: '小行星环', crown: '星辉王冠' };
  const blank = () => ({ form: '', pet: '', hat: '', seen: {}, gates: {}, mode: 0, pace: 0, losses: 0, wins: 0 });
  const unlocked = (e, count, f) =>
    f.level <= count || secrets.some((s) => s.prize === f.id && e.gates[s.id] === 3);
  const allowedPet = (e, id) =>
    creatures.some((c) => c.id === id) && secrets.some((s) => s.prize === id && e.gates[s.id] === 3);
  const aid = (e) => [e.pace, 1, 0, -1][e.mode];
  const paceName = (n) => ['挑战', '标准', '轻松', '小芽帮忙'][n + 1];
  // 只依据手动通关和失败调节动作，数学题保持固定范围。失败后先回标准速度。
  function tune(e, win, perfect) {
    if (e.mode) return;
    if (!win) {
      e.wins = 0;
      e.losses = Math.min(4, e.losses + 1);
      e.pace = Math.max(0, e.pace, Math.floor(e.losses / 2));
    } else {
      e.losses = 0;
      e.wins = perfect ? e.wins + 1 : 0;
      if (e.pace > 0) {
        e.pace--;
        e.wins = 0;
      } else if (e.wins >= 2) {
        e.pace = -1;
        e.wins = 0;
      }
    }
  }
  const inRange = (n, hi, lo = 0) => (Number.isInteger(n) && n >= lo && n <= hi ? n : 0);
  function clean(raw, count) {
    const e = blank();
    if (!raw) return e;
    for (const { id } of creatures) {
      const v = raw.seen?.[id];
      if (inRange(v?.count, 1e8) && inRange(v?.island, 9)) e.seen[id] = { count: v.count, island: v.island };
    }
    for (const { id } of secrets) {
      const mark = raw.gates?.[id];
      if ((mark === 0 || inRange(mark, 3)) && id <= Math.ceil((count + 1) / 3)) e.gates[id] = mark;
    }
    e.form = forms.find((f) => f.id === raw.form && unlocked(e, count, f))?.id || '';
    if (allowedPet(e, raw.pet)) e.pet = raw.pet;
    if (secrets.some((s) => s.prize === raw.hat && hats[s.prize] && e.gates[s.id] === 3)) e.hat = raw.hat;
    e.mode = inRange(raw.mode, 3);
    e.pace = inRange(raw.pace, 2, -1);
    e.losses = inRange(raw.losses, 4);
    e.wins = inRange(raw.wins, 1);
    return e;
  }
  function normalize(cp) {
    if (!cp) return;
    cp.discoveries = Array.from(
      new Set(
        (Array.isArray(cp.discoveries) ? cp.discoveries : []).filter(
          (n) => Number.isInteger(n) && n >= 0 && n < 40,
        ),
      ),
    );
    cp.fuel = Number.isFinite(cp.fuel) ? Math.min(8, Math.max(cp.fuel, 0)) : 8;
    cp.ward = Number.isFinite(cp.ward) ? Math.min(5, Math.max(cp.ward, 0)) : 0;
    cp.spells = inRange(cp.spells, 15);
    cp.scarred = !!cp.scarred;
    cp.autoUsed = !!cp.autoUsed;
  }
  function record(e, cp, island, kind, id) {
    const slot = cp.idx * 8 + id;
    if (cp.discoveries.includes(slot) || !creatures.some((c) => c.id === kind)) return false;
    cp.discoveries.push(slot);
    const r = (e.seen[kind] ||= { count: 0, island });
    r.count++;
    r.island = island;
    return true;
  }
  // 三座小浮岛分别练总数、补因数、找规律。每座都可直接用九九表推导。
  function question(island, step) {
    const a = island,
      b = 2 + ((island * 3) % 6) + step;
    const q = Lessons.make(a, b, ['array', 'missing', 'pattern'][step]);
    q.intro = ['点亮星门', '补上宝石', '找到星星密码'][step];
    if (step === 0) q.prompt = '每排 ' + a + ' 颗星，' + b + ' 排一共多少颗？';
    return q;
  }
  const spellsBit = (cp) => (cp.boss ? 2 << cp.wave : 1);
  const active = (e, cp) => (e.form === 'rainbow' && cp?.fuel <= 0 ? '' : e.form);
  window.Expedition = {
    forms,
    creatures,
    secrets,
    hats,
    difficulty,
    aid,
    paceName,
    tune,
    blank,
    clean,
    normalize,
    record,
    unlocked,
    allowedPet,
    question,
    spellsBit,
    active,
  };
})();

// 九岛试炼首领。波次、血量、金币仍用主线存档，首领和招式可由关卡与剩余血量推导。
window.SproutChiefs = (() => {
  'use strict';
  const roster = [
    ['ape'], ['grove'], ['lynx'],
    [null, 'yak'], [null, 'shell'], [null, 'boar'],
    ['ape', 'lynx', 'yak'], ['grove', 'shell', 'boar'],
    ['sphinx', 'jelly', 'comet'],
  ];
  function at(n, wave, chapter) {
    return !chapter && n % 3 === 0 ? roster[n / 3 - 1]?.[wave] || '' : '';
  }
  const names = {
    ape: '苔岩山猿', grove: '潮汐椰树', lynx: '彩绸云豹',
    yak: '雪峰牦牛', shell: '沙丘犰狳', boar: '熔炉獠牙',
    sphinx: '金砂狮卫', jelly: '幻雾星母', comet: '天穹星龙',
  };
  // 招式分别对应四种学习动作。陪练用原本记录的动作就能还原招式，包括第二拍。
  const skills = {
    stone:   ['throw', '投石', '#ffac45'], stomp: ['quake', '跺地', '#ffa22c', 91],
    root:    ['quake', '树根', '#6ec447', 82], coconut: ['throw', '椰子弹', '#ff7123'],
    pounce:  ['dive', '飞扑', '#ff6891'], knife: ['throw', '飞刀', '#fe5c9b'],
    hammer:  ['charge', '挥锤', '#4bacff'], pillar: ['quake', '冰柱', '#46cdff', 122],
    roll:    ['charge', '滚撞', '#ffaf44'], cage: ['quake', '落笼', '#f59523', 74],
    twin:    ['quake', '双锤', '#ff5421', 112], rush: ['charge', '猛冲', '#ff7122'],
    shield:  ['charge', '盾冲', '#ffbd32'], roar: ['quake', '狮吼', '#ffb222', 109],
    shards:  ['throw', '晶刺', '#ed80ff'], plunge: ['dive', '幻潜', '#c37dff'], pulse: ['quake', '脉冲', '#ec7fff', 96],
    meteor:  ['throw', '星落', '#56daff'], eclipse: ['dive', '星降', '#78eaff'], nova: ['quake', '星爆', '#52cfff', 116],
  };
  const sets = {
    ape:['stone','stomp'], grove:['root','coconut'], lynx:['pounce','knife'],
    yak:['hammer','pillar'], shell:['roll','cage'], boar:['twin','rush'],
    sphinx:['shield','roar'], jelly:['plunge','shards','pulse'], comet:['meteor','eclipse','nova'],
  };
  const move = skill => skills[skill]?.[0];
  const label = skill => skills[skill]?.[1];
  const color = skill => skills[skill]?.[2];
  const identify = (chief, action) => sets[chief]?.find(id => move(id) === action);
  const low = m => m.hp * 2 <= m.maxHp;
  function windUp(m, follow, rehearsal) {
    const kit = sets[m.chief];
    if (rehearsal) {
      const first = !follow && rehearsal.combo === 2 && rehearsal.previous;
      m.combo = first ? 1 : rehearsal.combo;
      m.move = first || rehearsal.move;
      m.skill = identify(m.chief, m.move);
      m.nextMove = first ? rehearsal.move : null;
      m.nextSkill = identify(m.chief, m.nextMove);
    } else {
      let primary, second;
      if (follow) primary = m.nextSkill;
      else {
        const turn = m.turn++;
        if (m.chief === 'yak' || m.chief === 'boar') {
          // 半血换武器。最后一轮仍先亮出第二阶段的招式，再补一记追击。
          primary = kit[low(m) ? 1 : 0];
          second = m.chief === 'boar' ? 'rush' : 'pillar';
        } else if (m.chief === 'jelly') {
          primary = m.hp === 1 ? 'shards' : kit[turn % 2];
          second = 'pulse';
        } else if (m.chief === 'comet') {
          primary = kit[turn % 3];
          second = primary === 'nova' ? 'eclipse' : primary === 'eclipse' ? 'meteor' : 'nova';
        } else {
          primary = kit[turn % 2];
          second = kit[1 - turn % 2];
        }
      }
      m.skill = primary;
      m.move = move(primary);
      m.nextSkill = m.combo === 1 ? second : null;
      m.nextMove = move(m.nextSkill) || null;
    }
    m.span = skills[m.skill]?.[3] || 96;
  }
  // 飞刀呈扇形，椰子落地爆开，落星从高处垂直降下。每一个危险区都先标在地上。
  function aim(m, difficulty) {
    const count = m.skill === 'knife' ? 3 : m.skill === 'coconut' ? 1 : difficulty + 1;
    const step = m.skill === 'knife' ? 107 : 130;
    m.landingXs[0] = m.aimX;
    if (count >= 2) m.landingXs[1] = m.aimX + step * m.dir;
    if (count >= 3) m.landingXs[2] = m.aimX - step * m.dir;
  }
  function launch(m, ball, flight) {
    const sky = m.skill === 'meteor', knife = m.skill === 'knife';
    const x = sky ? ball.landingX : m.x + m.dir * 48;
    const y = sky ? m.tile.y - 353 : m.y - (knife ? 7 : 53);
    const gravity = sky ? 1280 : knife ? 30 : m.skill === 'shards' ? 540 : 1960;
    Object.assign(ball, { x, y, gravity, vx:(ball.landingX - x) / flight,
      vy:(m.aimY - y) / flight - gravity * flight / 2, life:flight + .087 });
  }
  function draw(c,m,t,reduced) {
    const artist = ['sphinx','jelly','comet'].includes(m.chief) ? window.StarArt : window.WildArt;
    c.save();
    artist.draw(c,m,t,reduced);
    c.restore();
  }
  const portraits = new Map();
  function icon(chief, mystery = false) {
    if (!portraits.has(chief)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 230;
      const c = canvas.getContext('2d');
      c.translate(115,120);
      draw(c, { chief, skill:sets[chief][0], phase:'patrol', progress:0, hp:5, maxHp:5 }, 0, true);
      portraits.set(chief,canvas.toDataURL());
    }
    return '<img class="icon chief-icon' + (mystery ? ' chief-hidden' : '') + '" src="' + portraits.get(chief) +
      '" alt="' + (mystery ? '神秘首领' : names[chief]) + '" draggable="false">';
  }
  return { at, names, sets, windUp, move, label, color, identify, aim, launch, draw, icon };
})();

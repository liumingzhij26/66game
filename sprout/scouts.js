// 新小怪。跟场景共用关号和路段号，图鉴、存档校验和战斗都查同一张表。
window.SproutScouts = (() => {
  'use strict';
  const { sin, PI, min, max } = Math;
  const list = [
    ['swordFox', 5, '月牙剑狐', '剑光一闪就向前突刺，跳过剑尖。', 'slash'],
    ['hammerApe', 9, '栗锤红猿', '举锤跳起来，落地前跳出橙圈。', 'slam'],
    ['starHound', 13, '星枪猎犬', '星弹飞得快，瞄准线变黄就跳。', 'shot', 0],
    ['flareLizard', 16, '火苗蜥', '会吐出一团火，按住攻击打掉它。', 'shot', 235],
    ['icePuff', 19, '冰晶雪团', '冰星会让脚步变慢，跳过去就好。', 'shot', 90],
    ['bladeCat', 22, '回旋刃猫', '冲出去还会折回来，别急着追。', 'return'],
    ['bombTanuki', 25, '弹丸狸', '炸弹抛得高，快离开落点。', 'shot', 810],
    ['pinwheelBird', 28, '风车雀', '带着旋风俯冲，等它低头再跳。', 'dive'],
    ['drillMole', 31, '钻地鼹', '先钻地，再从发光的地方冒出来。', 'dig'],
    ['pineHog', 34, '松针猬', '团成球就要伸刺，退后或跳高。', 'spike'],
    ['novaOrb', 37, '闪星爆球', '星光蓄满就会爆开，快离开光圈。', 'burst'],
    ['cloudTapir', 39, '枕云貘', '泡泡飘得慢，用攻击把它戳破。', 'shot', 360],
  ].map(([id,gear,name,tip,move,gravity]) => ({ id,gear,name,tip,move,gravity, flying:move==='dive' || gear===39 }));
  const roster = new Map(list.map(entry => [entry.gear,entry]));
  // 每岛有自己的巡逻队。同岛换关时轮换站位，末三岛、进阶篇有两次双人巡逻。
  const patrols = [
    [13,39,22,28,34, 5, 9],
    [13,16,25,39, 5,19,34],
    [31,22,19,37, 9,25,16],
    [39,28,34,31,16, 5,37],
    [16, 9,13,25,37,22,31],
    [25,34,39,28, 5, 9,13],
    [19,31,13,28,22,39, 5],
    [37,39, 5,34,25,16,19],
    [22,16, 9,37,31,34,28],
  ];
  function plan(n,index,advanced=false) {
    if (!Number.isInteger(n) || n < 1 || n > 27 || !Number.isInteger(index) || index < 0 || index > 4) return [];
    if (!advanced && n === 1 && index < 2) return [];
    const team = patrols[Math.floor((n-1)/3)];
    const shift = (n-1)%3 * 2 + (advanced ? 3 : 0);
    const at = i => team[(i + shift)%team.length];
    const pair = (advanced || n >= 19) && (index === 2 || index === 4);
    return pair ? [at(index), at(index === 2 ? 5 : 6)] : [at(index)];
  }
  function through(n,last,advanced) {
    return Array.from({length:last+1}, (_,i) => plan(n,i,advanced)).flat();
  }
  for (let n=1; n<=27; n++) for (let i=0; i<5; i++) {
    for (const gear of plan(n,i)) {
      const entry = roster.get(gear);
      if (!entry.level) Object.assign(entry, {level:n,part:i+1});
    }
  }

  // 近身招式共用预告的位置和半径。离开平台或跳出危险区就不会受伤。
  function ready(m, hero) {
    const move = m.scout.move;
    const range = {slash:145, slam:163, return:180, dive:202, dig:198, spike:0, burst:0}[move];
    const limit = (x,lo,hi) => max(lo,min(hi,x));
    m.aimX = limit(m.x + limit(hero.x-m.x, -range, range),m.left,m.right);
    m.area = {slash:44, slam:82, return:48, dive:52, dig:53, spike:78, burst:96}[move];
  }
  function strike(m,p) {
    const move = m.scout.move;
    const glide = (x) => m.x0+(m.aimX-m.x0)*x;
    const arc = sin(PI*p);
    const floor = m.tile.y - m.r;
    m.pulse = 0;
    if (move === 'slam') {
      const f = min(1,p/.57);
      m.x = glide(f);
      m.y = floor - 98*sin(f*PI);
      m.pulse = sin(PI*max(0,(p-.57)/.43));
    } else if (move === 'spike' || move === 'burst') {
      m.pulse = move === 'spike' ? arc : min(1,arc*1.55);
    } else if (move === 'dig') {
      m.x = glide(min(1,p/.58));
      m.y = floor + (p<.58 ? sin(PI*p/.58)*44 : -sin(PI*(p-.58)/.42)*68);
      if (p < .55) return false;
      m.pulse = sin(PI*(p-.55)/.45);
    } else if (move === 'dive') {
      m.x = glide(arc);
      m.y = m.y0 + (floor-m.y0)*arc;
      m.pulse = arc;
    } else if (move === 'return') {
      m.x = glide(arc);
      m.dir = (m.aimX >= m.x0 ? 1 : -1) * (p < .5 ? 1 : -1);
      m.pulse = arc;
    } else {
      m.x = glide(1-(1-p)**3);
      m.y = floor - 16*arc;
      m.pulse = arc;
    }
    return true;
  }
  return {list, plan, through, get:gear=>roster.get(gear), ready, strike};
})();

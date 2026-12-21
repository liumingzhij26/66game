// 元素共鸣羁绊 + 首领弱点情报：把 36 把武器、7 套变身与 6 只灵宠串联出策略构筑感。
(() => {
  'use strict';
  const list = Object.freeze([
    {
      id: 'flame', name: '龙炎共鸣', badge: '🔥', color: '#ff6a33',
      tip: '火焰变身 + 烈火/炸弹武器或龙系/酷霸之子：火花迸裂！',
      recipe: '火焰变身 + 烈火/炸弹武器 或 酷霸之子/熔岩龙王/小龙王子',
      match: ({ gear, form, pet }) =>
        ['fire', 'rainbow', 'super'].includes(form) &&
        ([3, 16, 17, 18, 25, 26, 27].includes(gear) || ['rex', 'prince', 'jr'].includes(pet)),
    },
    {
      id: 'frost', name: '极寒领域', badge: '❄️', color: '#29bdf0',
      tip: '冰雪变身 + 冰冻武器或寒冰天凤：冰霜守护，过首领额外 +5 金币！',
      recipe: '冰雪变身 + 冰冻/冰晶球 或 寒冰天凤',
      match: ({ gear, form, pet }) =>
        ['ice', 'rainbow', 'super'].includes(form) &&
        ([4, 19, 20, 21].includes(gear) || pet === 'drake'),
    },
    {
      id: 'storm', name: '雷霆风暴', badge: '⚡', color: '#a568f7',
      tip: '雷电变身 + 龙卷风/探险枪/飞针或金羽狮鹫：疾电连锁，过首领额外 +5 金币！',
      recipe: '雷电变身 + 龙卷风/探险枪/飞针 或 金羽狮鹫',
      match: ({ gear, form, pet }) =>
        ['thunder', 'rainbow', 'super'].includes(form) &&
        ([12, 13, 14, 15, 28, 29, 30, 34, 35, 36].includes(gear) || pet === 'griffin'),
    },
    {
      id: 'aegis', name: '圣光剑盾', badge: '🛡️', color: '#4c86e8',
      tip: '骑士/天使变身 + 利剑/锤子/弯刀/钻击：攻防一体，过首领额外 +5 金币！',
      recipe: '骑士/天使变身 + 利剑/锤子/弯刀/钻击',
      match: ({ gear, form }) =>
        ['knight', 'angel', 'rainbow', 'super'].includes(form) &&
        ((gear >= 5 && gear <= 12) || (gear >= 22 && gear <= 24) || (gear >= 31 && gear <= 33)),
    },
    {
      id: 'royal', name: '星辰奥义', badge: '✨', color: '#e6971a',
      tip: '彩虹/超级变身 + 爆裂/睡觉武器或星狮伙伴：星辉加护，过首领额外 +5 金币！',
      recipe: '彩虹/超级变身 + 爆裂/睡觉武器 或 日耀狮王/小星王子',
      match: ({ gear, form, pet }) =>
        (['rainbow', 'super'].includes(form) && ([37, 38, 39, 40].includes(gear) || ['king', 'cub'].includes(pet))) ||
        (['king', 'cub'].includes(pet) && [37, 38, 39, 40].includes(gear)),
    },
  ]);

  function active(build = {}) {
    return list.find(s => s.match(build)) || null;
  }

  function forGear(gear, form, pet) {
    return list.find(s => s.match({ gear, form, pet })) || null;
  }

  const intels = Object.freeze({
    rex: { name: '熔岩龙王', weak: '冰冻 / 利剑', counterGears: [4, 5, 6, 7, 8, 19, 20, 21], tip: '冲撞前会亮叹号，等黄色「跳！」再起跳！' },
    drake: { name: '寒冰天凤', weak: '烈火 / 锤子', counterGears: [3, 9, 10, 11, 12, 16, 17, 18], tip: '先看地上橙圈落点，锤子第二拍可震碎地刺！' },
    griffin: { name: '金羽狮鹫', weak: '利剑 / 雷电', counterGears: [5, 6, 7, 8, 13, 14, 15, 28, 29, 30], tip: '残血会连续双俯冲，利剑按攻击还能弹回飞弹！' },
    cub: { name: '小星王子', weak: '利剑 / 弯刀', counterGears: [5, 6, 7, 8, 22, 23, 24], tip: '王子出招快，看准「反击！」节奏稳稳出手！' },
    king: { name: '日耀狮王', weak: '锤子 / 爆裂', counterGears: [9, 10, 11, 12, 37, 38], tip: '狮王会连招震地，跳开红圈再反击最稳！' },
    ape: { name: '苔岩山猿', weak: '利剑 / 锤子', counterGears: [5, 6, 7, 8, 9, 10, 11, 12], tip: '投石可用利剑弹反，跺地可跳出红圈！' },
    grove: { name: '潮汐椰树', weak: '烈火 / 利剑', counterGears: [3, 5, 6, 7, 8, 16, 17, 18], tip: '椰子弹可用利剑弹回，小心树根震地！' },
    lynx: { name: '彩绸云豹', weak: '冰冻 / 利剑', counterGears: [4, 5, 6, 7, 8, 19, 20, 21], tip: '扇形飞刀看清缝隙起跳，飞扑落地瞬间反击！' },
    yak: { name: '雪峰牦牛', weak: '烈火 / 锤子', counterGears: [3, 9, 10, 11, 12, 16, 17, 18], tip: '半血会换冰柱震地，锤子正面对拼超顺手！' },
    shell: { name: '沙丘犰狳', weak: '钻击 / 锤子', counterGears: [9, 10, 11, 12, 31, 32, 33], tip: '跳过滚撞，落笼前先拉开身位！' },
    boar: { name: '熔炉獠牙', weak: '冰冻 / 锤子', counterGears: [4, 9, 10, 11, 12, 19, 20, 21], tip: '半血猛冲接双锤，盯紧第二拍提示！' },
    sphinx: { name: '金砂狮卫', weak: '钻击 / 爆裂', counterGears: [31, 32, 33, 37, 38], tip: '盾冲和狮吼交替，别贪刀，等护盾熄灭再打！' },
    jelly: { name: '幻雾星母', weak: '利剑 / 探险枪', counterGears: [5, 6, 7, 8, 13, 14, 15], tip: '晶刺可弹反，幻潜与脉冲节奏稳住就能赢！' },
    comet: { name: '天穹星龙', weak: '全系共鸣', counterGears: [5, 6, 7, 8, 9, 10, 11, 12, 37, 38, 39, 40], tip: '三招轮换！星落先看地面光圈，星爆起跳躲红圈！' },
  });

  function bossIntel(id, gear) {
    const info = intels[id] || intels.rex;
    return {
      ...info,
      countered: info.counterGears.includes(gear),
    };
  }

  function showGuide({ build, modal, back }) {
    const current = active(build);
    const cards = list.map(s => {
      const lit = current?.id === s.id;
      return `<div class="syn-card${lit ? ' lit' : ''}" style="--syn:${s.color}">
        <div class="syn-head"><span>${s.badge}</span><strong>${s.name}</strong>${lit ? '<em>已激活</em>' : ''}</div>
        <p>${s.recipe}</p>
        <small>${s.tip}</small>
      </div>`;
    }).join('');
    modal('元素共鸣图鉴', `<div class="syn-view">
      <p class="syn-intro">${current ? `当前已激活 <b>${current.badge} ${current.name}</b>！打败首领可额外获得 +5 金币！` : '把武器、变身和灵宠按属性搭配，就能激活强力共鸣！'}</p>
      <div class="syn-grid">${cards}</div>
    </div>`, back, 'synergy-sheet', 'synergy');
  }

  window.SproutSynergy = Object.freeze({ list, active, forGear, bossIntel, showGuide });
})();

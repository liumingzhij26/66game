// 同日连对、隔日再认和错题队列是不同的信号。只保留每句口诀最近的状态。
(() => {
  'use strict';
  const kinds = ['array', 'story', 'pattern', 'missing', 'calc', 'memory'];
  const events = ['assisted', 'missed', 'turned'];
  const validKey = id => typeof id === 'string' && /^[1-9]x[1-9]$/.test(id) && id[0] <= id[2];
  function clean(rows, facts) {
    const ok = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && StudyTime.day(s + 'T12:00:00') === s;
    const verified = {};
    for (const [id, r] of Object.entries(rows || {})) {
      if (!validKey(id) || !facts[id]?.total || !ok(r?.day) || !kinds.includes(r.kind)) continue;
      verified[id] = {
        day: r.day, kind: r.kind, solo: !!r.solo, trouble: !!r.trouble,
        retained: ok(r.retained) && r.retained <= r.day ? r.retained : '',
      };
      for (const event of events) if (r[event] === true) verified[id][event] = true;
    }
    return verified;
  }
  function record(rows, q, independent, day, notes = {}) {
    const before = rows[q.key];
    // 做错后当天立即重做可以恢复信心，不能据此声称隔天仍会。
    const nextDay = before && before.day < day;
    rows[q.key] = {
      day, kind: q.kind,
      solo: independent || (before?.day === day && before.solo),
      trouble: !independent || (!nextDay && !!before?.trouble),
      retained: independent ? (nextDay && !notes.revealed ? day : before?.retained || '') : '',
    };
    // 同一天先用过提示又独立完成，两种努力都保留。翻错位置不算乘法错误。
    for (const event of events) {
      if (notes[event] || (before?.day === day && before[event])) rows[q.key][event] = true;
    }
  }
  function due(rows, day) {
    return Object.keys(rows).filter(k => rows[k].day < day && !rows[k].retained)
      .sort((a,b) => Number(rows[b].trouble) - Number(rows[a].trouble) || rows[a].day.localeCompare(rows[b].day));
  }
  function different(q, previous, alternative) {
    // 原有题型已经不同就保留，避免一轮中连续做相同的填空或应用题。
    if (q.kind !== previous) return q;
    return window.Lessons.make(q.a, q.b, alternative, undefined, q.difficulty);
  }
  function campaign(island, stage, rows, day, weak) {
    const waiting = due(rows, day);
    const queue = [...new Set([...waiting.filter(k => rows[k].trouble), ...weak, ...waiting])];
    const questions = window.Lessons.plan(island, stage, queue);
    // 初探最多只改一道题的问法。保留第一题看图、第三岛星桥和紧接着的一题。
    // 寻宝、试炼只换原有复习位，保留固定的翻牌、星阵和数列。
    const slots = stage === 1 ? (island === 3 ? [1,2] : [1,2,3,4]) : stage === 2 ? [3] : [1,3];
    const n = (island - 1) * 3 + stage;
    for (const i of slots) {
      const q = questions[i];
      if (!waiting.includes(q.key)) continue;
      // 机关的操作和选项对应固定的未知量。例如花篮求总数，矿车求组数。
      // 跳过后继续找下一个复习位，避免改变机关题型或占用本关的换题机会。
      if (window.Machines?.match({ n, idx: i, qs: questions })) continue;
      const alt = {calc:'story', story:'calc', missing:'array', pattern:'story', array:'missing'};
      questions[i] = different(q, rows[q.key].kind, alt[q.kind]);
      if (stage === 1) break;
    }
    return questions;
  }
  function practice(requested, facts, rows, day) {
    const focus = [...new Set(requested)].filter(validKey);
    if (!focus.length) return [];
    // 只有一两道需要复习时，空出来的位置先给其他已学过的题，再用简单分组题热身。
    const familiar = Object.keys(facts).filter(k => validKey(k) && facts[k].first > 0)
      .sort((a,b) => facts[a].total - facts[b].total);
    const filler = [...new Set([...familiar, '1x2','2x2','1x3','2x3','1x1','1x4'])].filter(k => !focus.includes(k));
    const order = focus.length <= 2
      ? [focus[0], filler[0], focus[1] || filler[1], focus[0], filler[2]]
      : Array.from({ length: 5 }, (_, i) => focus[i] || filler[i - focus.length]);
    const kind = ['calc','array','story','missing','pattern'];
    const waiting = due(rows, day);
    const questions = order.map((key, i) => {
      const [a, b] = key.split('x').map(Number);
      const q = window.Lessons.make(a, b, kind[i]);
      if (waiting.includes(key) && order.indexOf(key) === i) {
        return different(q, rows[key].kind, ['story','calc','pattern','calc','array'][i]);
      }
      return q;
    });
    return questions;
  }
  function warmup(rows, day, extra = false, facts = {}) {
    const queue = due(rows, day);
    // 隔日回忆只考到期的口诀。全部完成后自选加练，换种问法练已学内容。
    if (extra && !queue.length) {
      queue.push(...Object.keys(rows).filter(validKey).sort((a, b) =>
        Number(rows[b].trouble) - Number(rows[a].trouble) ||
        (facts[a]?.total || 0) - (facts[b]?.total || 0) ||
        rows[b].day.localeCompare(rows[a].day)));
    }
    return queue.slice(0, extra ? 1 : 5).map((key, i) => {
      const [a, b] = key.split('x').map(Number);
      const kind = ['calc', 'array', 'story', 'missing', 'pattern'][i];
      const alternate = ['story', 'calc', 'pattern', 'calc', 'array'][i];
      return different(window.Lessons.make(a, b, kind), rows[key].kind, alternate);
    });
  }
  window.SproutReview = { record, clean, due, practice, warmup, campaign };
})();

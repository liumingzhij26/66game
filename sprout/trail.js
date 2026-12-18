// 星桥小队的足迹。九九口诀交换因数后共用一条，进阶题另记。看过的题不算一次提交。
(() => {
  'use strict';
  const blank = () => ({ log: {}, bridges: {}, helpOnly: {} });
  const today = () => StudyTime.day();
  const advanced = id => /^[1-9]x1[0-9]$/.test(id);
  const valid = id => advanced(id) || (/^[1-9]x[1-9]$/.test(id) && id[0] <= id[2]);
  const date = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    StudyTime.day(value + 'T12:00:00') === value;
  const key = q => q.b > 9 ? q.a + 'x' + q.b : Lessons.key(q.a, q.b);
  const events = ['view', 'attempt', 'help', 'correct', 'solo', 'skip', 'retained'];
  // 乘云路过也会显示完整算式。它不计答题次数，但当天已见过答案。
  const freshToday = (t,id,day = today()) => !events.some(name => t.log[id]?.[name] === day);
  function clean(input, facts) {
    const out = blank();
    for (const [k, row] of Object.entries(input?.log || {})) {
      if (!valid(k) || !row) continue;
      const r = {};
      for (const name of events) if (date(row[name])) r[name] = row[name];
      if (Object.keys(r).length) out.log[k] = r;
    }
    for (const [k, row] of Object.entries(input?.bridges || {})) {
      if (!valid(k) || !date(row?.day) || !Number.isInteger(row.island) || row.island < 1 ||
        row.island > 9 || ![row.size,row.count].every(Number.isInteger) ||
        row.size < 1 || row.size > 9 || row.count < 1 || row.count > 19 ||
        key({a:row.size,b:row.count}) !== k) continue;
      out.bridges[k] = { day:row.day, island:row.island, size:row.size, count:row.count,
        flag: date(row.flag) && row.flag > row.day ? row.flag : '' };
    }
    for (const [k, f] of Object.entries(facts)) {
      const num = input?.helpOnly?.[k];
      if (Number.isInteger(num) && num > 0 && num <= f.miss) out.helpOnly[k] = num;
    }
    return out;
  }

  function note(trail, q, event, day = today()) {
    const id = key(q), row = trail.log[id] ??= {};
    const fresh = freshToday(trail,id,day);
    const past = ['solo', 'attempt', 'help', 'view', 'correct'].some(name => row[name] && row[name] < day);
    if (event === 'solo' && row.attempt === day) row.correct = day;
    row[event] = day;
    if (advanced(id) && event === 'solo' && fresh && past) row.retained = day;
    return fresh;
  }
  function publish(data, q, independent, notes) {
    const t = data.trail, day = today(), id = key(q);
    // 过门旁观、跟着讲解做完，不可当作当天第一次无提示回忆。
    const revealed = !freshToday(t,id,day);
    if (notes.missed) note(t,q,'attempt',day);
    if (independent) note(t,q,'solo',day);
    else if (notes.assisted) note(t,q,'help',day);
    else if (notes.corrected) note(t,q,'correct',day);
    if (notes.assisted && !notes.missed) t.helpOnly[id] = (t.helpOnly[id] || 0) + 1;
    const previous = data.recalls[id];
    const remember = independent && !revealed && previous?.day < day;
    window.SproutReview.record(data.recalls, q, independent, day, {...notes, revealed});
    if (remember) flag(t,id,day);
    return remember;
  }
  function flag(t,id,day = today()) {
    const b = t.bridges[id];
    if (!b || b.day >= day || b.flag) return false;
    b.flag = day;
    return true;
  }
  function assist(t, spec, island, manual, day = today()) {
    const q = {a:spec.size,b:spec.count}, id = key(q);
    note(t,q,manual ? 'help' : 'view',day);
    if (manual && !t.bridges[id]) {
      t.bridges[id] = {size:spec.size,count:spec.count,island,day,flag:''};
      return true;
    }
    return false;
  }
  function stamp(t, island, plus = false) {
    const bridges = Object.entries(t.bridges).filter(([k,b]) => plus ? b.count === island : !advanced(k) && b.island === island);
    if (!bridges.length) return '';
    const flags = bridges.filter(([,b])=>b.flag).length;
    return '<b class="trail-mark" role="img" aria-label="已修好 ' + bridges.length + ' 座星桥，获得 ' + flags + ' 面旗">' +
      '<svg viewBox="0 0 104 68" aria-hidden="true"><path d="M5 51 Q50 16 98 51 L98 62 Q50 28 5 62Z" fill="#f7a330" stroke="#733a19" stroke-width="4"/>' +
      '<path d="M7 49 Q50 18 98 49" fill="none" stroke="#fff094" stroke-dasharray="8 2" stroke-width="7"/>' +
      (flags ? '<path stroke="#65351e" stroke-width="4" d="M75 39V3"/><path d="M75 3L102 12L75 24Z" stroke="#fff" stroke-width="2" fill="#ed3734"/>' : '') +
      '</svg><img alt="" src="' + (window.sproutArt?.dragon || 'assets/dragon.webp') + '"></b>';
  }
  // 固定题位的原题。只在主动选择的全新关卡生效，不重置旧断点。
  function route(id) {
    if (!valid(id) || advanced(id)) return null;
    const [a,b] = id.split('x').map(Number);
    return { n:(a-1)*3 + (b <= 5 ? 1 : 2), idx:b <= 5 ? b-1 : b===9 ? 4 : b-6 };
  }
  function warmup(questions,t) {
    return questions.map(q => {
      const b = t.bridges[q.key];
      return b && !b.flag && b.day < today() ? Lessons.make(b.size,b.count,'story',0) : q;
    });
  }
  window.StarTrail = { blank, clean, note, publish, assist, flag, stamp, route, warmup, advanced, key, freshToday };
})();

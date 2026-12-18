// 彩虹门复用这关的因数、题位和统计。门的位置和两个答案在开局时确定，读档、复活都不洗牌。
(() => {
  'use strict';
  const L = window.Lessons;
  // pass 仅用于读取旧版本已经路过的门。
  const states = ['hit', 'miss', 'pass', 'help'];
  const chapterOf = run => Math.ceil(run.n / 3);
  const shape = island => ['rainbow','rainbow','cloud','rainbow','rail','cloud','cloud','rail','dragon'][island - 1];
  function places(run) {
    if (run.chapter) return [3];
    if (run.n === 1) return [];
    // 保留第三箱分路、第五箱和所有机关。中后期的寻宝关保留第二题数列，改用第一箱。
    const alt = run.n % 3 === 2 && run.n >= 10 && run.n !== 17;
    return [alt ? 0 : 1, 3].filter(idx =>
      run.qs[idx].kind !== 'memory' && !(run.n === 7 && idx === 3) &&
      !window.Machines.match({ n: run.n, qs: run.qs, idx }));
  }
  const question = (run, i) => run.chapter
    ? { kind: 'advanced', a: run.factor, b: run.chapter, answer: run.factor * run.chapter }
    : run.qs[i];
  function option(q, tier, bridge) {
    const {a, b, answer} = q;
    if (q.kind === 'missing') return b === 9 ? 8 : b + 1;
    // 先把两个答案拉开，再逐渐过渡到相邻口诀和相邻因数。
    const gap = tier === 0 && !bridge ? 3 : 1;
    const high = q.kind === 'advanced' ? 19 : 9;
    const sign = b + gap > high || (b > gap && Math.random() < .5) ? -1 : 1;
    if (!bridge && tier === 2 && a !== b && Math.random() < .5) return (a === 9 ? 8 : a + 1) * b;
    return answer + sign * gap * a;
  }
  // 门旁只画这一次真正选过的分组。方框题的选项代表组数，普通题的选项代表总数。
  function repair({ a, b, kind }, choice) {
    if (kind === 'advanced' || choice === (kind === 'missing' ? b : a * b)) return null;
    const cols = kind === 'missing' ? choice : choice / a;
    if (Number.isInteger(cols) && cols >= 1 && cols <= 9) return { rows:a, cols:b, fromRows:a, fromCols:cols };
    const rows = choice / b;
    if (kind === 'calc' && Number.isInteger(rows) && rows >= 1 && rows <= 9)
      return { rows:a, cols:b, fromRows:rows, fromCols:b };
    return null;
  }
  function gate(run, i, correct, other, slow) {
    const q = question(run, i);
    const island = chapterOf(run);
    const style = run.chapter ? 'dragon' : shape(island);
    const special = i === 3 && (run.chapter || run.n % 3 === 0) ? 'boss'
      : run.n === 2 && i === 1 ? '' : i === 3 ? 'cannon' : 'shield';
    return {
      correct, options: correct === 0 ? [q.answer, other] : [other, q.answer],
      style, special, slow, seconds: run.chapter ? 7 : 6 - Math.floor((island - 1) / 3),
      equation: q.kind === 'missing' ? q.equation : q.a + ' × ' + q.b,
      bossId: ['rex','drake','griffin'][(run.n - 1) % 3],
    };
  }
  function blank() {
    return { slots: Array(5).fill(null), results: Array(5).fill(null), hints: [], guides: [], strike: false };
  }
  function prepare(run, data) {
    if (run.boss || !run.n) return;
    if (run.rain) {
      // atGate 只属于宝箱，旧断点若同时记录了彩虹桥，必须先回到桥前。
      if (run.rain.slots[run.idx]) run.atGate = false;
      return;
    }
    const rain = run.rain = blank();
    if (!data.rainbow) return;
    const tier = Math.floor((chapterOf(run) - 1) / 3);
    let last = data.gateSides || '';
    // 旧存档已经站在宝箱前时，保持这道题、提示状态和开箱操作不变。
    const open = places(run).filter(i => i >= run.idx && !(i === run.idx && run.atGate) && !run.paid[i]);
    // 每关最后一道求积门保留一次补桥机会，找因数的门仍比较组数。
    const bridgeAt = [...open].reverse().find(i => run.chapter || tier !== 2 || i !== 3);
    for (const i of open) {
      if (!run.chapter) {
        const q = run.qs[i];
        const kind = tier === 2 && i === 3 ? 'missing' : 'calc';
        if (q.kind !== kind) run.qs[i] = L.make(q.a, q.b, kind, undefined, tier);
      }
      const q = question(run, i);
      const correct = last === '11' ? 0 : last === '00' ? 1 : Number(Math.random() < .5);
      const slow = !run.chapter && !data.facts[q.key]?.first;
      rain.slots[i] = gate(run, i, correct, option(q, tier, i === bridgeAt), slow);
      last = (last + correct).slice(-2);
    }
    data.gateSides = last;
  }
  // 导入时从课程重新推导算式、主题及场景。存档只决定上下次序、干扰项和已经体验过的帮助。
  function restore(run, raw, data) {
    if (!raw) return;
    const rain = blank();
    if (raw.slots?.length !== 5 || raw.results?.length !== 5) throw Error('彩虹门数量不对');
    const valid = places(run);
    for (let i = 0; i < 5; i++) {
      const slot = raw.slots[i];
      if (!slot) continue;
      const q = question(run, i);
      const other = slot.options?.[1 - slot.correct];
      if (!valid.includes(i) || !['calc','advanced','missing'].includes(q.kind) ||
          ![0,1].includes(slot.correct) || slot.options?.[slot.correct] !== q.answer ||
          !Number.isInteger(other) || other === q.answer || other < 1 ||
          other > (run.chapter ? 171 : q.kind === 'missing' ? 9 : 81)) throw Error('门牌不对');
      rain.slots[i] = gate(run, i, slot.correct, other, slot.slow === true);
      const result = raw.results[i];
      if (result && !states.includes(result)) throw Error('过门记录不对');
      rain.results[i] = result || null;
      if (raw.hints?.includes(i)) rain.hints.push(i);
      if (raw.guides?.includes(i) && window.SproutPetHelp.knows(data, q)) rain.guides.push(i);
    }
    rain.strike = raw.strike === true && rain.slots.some((slot,i) => slot?.special === 'boss' && rain.results[i] === 'hit');
    run.rain = rain;
  }
  // 完整重跑沿用同一次闯关的判定。既不把同一题的星星/连对累加，也不让刷新抹掉求助标记。
  function settle(run, data, lane) {
    const {rain, idx} = run;
    const slot = rain.slots[idx];
    if (!slot || (lane !== 0 && lane !== 1)) return null;
    const seen = rain.results[idx];
    const hinted = rain.hints.includes(idx), guided = rain.guides.includes(idx);
    // 看提示只说明用过帮助。选错依旧是一次尝试，不能写成「借助完成」。
    const choice = slot.options[lane];
    const result = lane !== slot.correct ? 'miss' : hinted || guided ? 'help' : 'hit';
    if (!guided) data.gateLearned = true;
    // 从旧档重跑时，原本路过的门仍可作答并获得一次奖励。
    const fresh = !seen || seen === 'pass';
    const win = result === 'hit';
    const prize = fresh && win ? 5 : 0;
    if (fresh) rain.results[idx] = result;
    if (!run.chapter) {
      if (win && (fresh || seen === 'hit')) run.first++;
      if (result === 'help' && !run.assists.includes(idx)) run.assists.push(idx);
      if (result === 'miss' && !run.wrong.includes(idx)) run.wrong.push(idx);
      run.streak = win ? run.streak + 1 : 0;
      data.best = Math.max(data.best, run.streak);
    }
    const combo = fresh && win ? data.gateChain + 1 : 0;
    if (fresh) {
      data.gateChain = combo % 5;
      if (win && slot.special === 'boss') rain.strike = true;
      data.stars += prize;
      run.earned += prize;
    }
    return { fresh, result, prize, combo, win, slot, choice, hinted, guided };
  }
  window.SproutRainbow = { places, prepare, question, restore, settle, repair };
})();

// 高手跳级试炼：5 道阶梯口算摸底，为已经会大半张九九表的 8 岁孩子直飞 2～6 岛并补齐前置灵宠与基础金币。
(() => {
  'use strict';
  const questions = Object.freeze([
    { a: 3, b: 4, answer: 12, options: [9, 12, 15, 16], island: 2, label: '第 2 岛 · 樱桃花谷' },
    { a: 4, b: 6, answer: 24, options: [20, 22, 24, 28], island: 3, label: '第 3 岛 · 晴空海岸' },
    { a: 6, b: 7, answer: 42, options: [36, 42, 48, 49], island: 4, label: '第 4 岛 · 溪流花园' },
    { a: 7, b: 8, answer: 56, options: [48, 54, 56, 63], island: 5, label: '第 5 岛 · 枫糖小镇' },
    { a: 8, b: 9, answer: 72, options: [64, 70, 72, 81], island: 6, label: '第 6 岛 · 蘑菇森林' },
  ]);

  const vanguardUnlocked = levels => Object.keys(levels || {}).filter(k => levels[k] > 0).length >= 9;
  const vanguardChapters = Object.freeze([10, 12, 14]);

  function rewardFor(score, existingLevels = {}, alreadyClaimed = false) {
    const valid = Math.max(0, Math.min(questions.length, Math.floor(score || 0)));
    const unlockCount = valid * 3;
    const newlyCleared = [];
    for (let n = 1; n <= unlockCount; n++) {
      if (!existingLevels[n]) newlyCleared.push(n);
    }
    const targetIsland = valid > 0 ? valid + 1 : 1;
    const gold = alreadyClaimed ? 0 : newlyCleared.length ? valid * 20 : 0;
    return { valid, unlockCount, newlyCleared, targetIsland, gold };
  }

  function apply(data, score) {
    const plan = rewardFor(score, data.levels, !!data.placementDone);
    for (const n of plan.newlyCleared) data.levels[n] = 1;
    if (plan.gold > 0) {
      data.gold = (data.gold || 0) + plan.gold;
      data.placementDone = true;
    }
    return plan;
  }

  function open({ data, modal, art, svg, sound, speak, save, back, onJump }) {
    let idx = 0;
    let score = 0;
    let done = false;
    let feedback = '';
    let resultPlan = null;

    function render() {
      const dots = questions.map((q, i) =>
        `<span class="pl-dot${i < score ? ' pass' : i === idx && !done ? ' now' : ''}">${q.island}岛</span>`
      ).join('');

      if (done) {
        const { valid, targetIsland, gold, newlyCleared } = resultPlan;
        const petsNow = valid >= 1 ? '已解锁熔岩龙王、寒冰天凤、金羽狮鹫！' : '先从风车草原出发热身吧！';
        const vanguardTip = vanguardUnlocked(data.levels) ? '已提前开启「9 × 19 星狮先遣光剑体验」！' : '';
        modal('高手跳级试炼', `<div class="pl-view pl-done">
          <div class="pl-track">${dots}</div>
          <div class="pl-hero">${art('kidjump')}<strong>答对 ${valid} / 5 题！</strong></div>
          <p class="pl-summary">${valid > 0
            ? `直飞 <b>第 ${targetIsland} 岛</b>！${newlyCleared.length ? `跳过了 ${newlyCleared.length} 个基础关，` : ''}${gold ? `补发 <b>${gold} 金币</b>，` : ''}${petsNow}`
            : '没关系，从第 1 岛稳稳出发，边玩边变强！'}</p>
          ${vanguardTip ? `<div class="pl-vanguard">${art('crown')} ${vanguardTip}</div>` : ''}
          <div class="row">
            <button type="button" class="btn small" data-pl="back">回地图</button>
            ${valid > 0 ? `<button type="button" class="btn gold" data-pl="jump">直飞第 ${targetIsland} 岛 ${svg('right')}</button>` : ''}
          </div>
        </div>`, back, 'placement', 'placement');
        const sheet = document.querySelector('.sheet.placement');
        sheet.addEventListener('click', e => {
          const b = e.target.closest('[data-pl]');
          if (!b) return;
          if (b.dataset.pl === 'back') back();
          else if (b.dataset.pl === 'jump') onJump(targetIsland);
        });
        return;
      }

      const q = questions[idx];
      modal('高手跳级试炼', `<div class="pl-view">
        <div class="pl-track">${dots}</div>
        <div class="pl-sub">第 ${idx + 1} / 5 关摸底 · 答对直通 <b>${q.label}</b></div>
        <div class="pl-eq">${q.a} × ${q.b} = <strong>?</strong></div>
        <div class="pl-opts">${q.options.map((v, i) =>
          `<button type="button" class="btn gold pl-opt" data-pl-ans="${v}"><small>${i + 1}</small>${v}</button>`
        ).join('')}</div>
        <div class="pl-tip" role="status">${feedback || '凭直觉快答，答错直接结算当前最高岛屿！'}</div>
      </div>`, back, 'placement', 'placement');

      const sheet = document.querySelector('.sheet.placement');
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-pl-ans]');
        if (!b) return;
        const val = Number(b.dataset.plAns);
        if (val === q.answer) {
          score++;
          sound('starlight');
          if (idx + 1 < questions.length) {
            idx++;
            feedback = `秒杀 ${q.a} × ${q.b} = ${q.answer}！继续冲下一岛！`;
            render();
          } else {
            done = true;
            resultPlan = apply(data, score);
            save();
            sound('unlock');
            speak?.(`太厉害了！全部答对，直飞第 ${resultPlan.targetIsland} 岛！`);
            render();
          }
        } else {
          done = true;
          resultPlan = apply(data, score);
          save();
          sound(score ? 'correct' : 'retry');
          speak?.(score ? `答对 ${score} 题，直飞第 ${resultPlan.targetIsland} 岛！` : '从第 1 岛热身出发吧！');
          render();
        }
      });
    }

    render();
  }

  window.SproutPlacement = Object.freeze({ questions, vanguardUnlocked, vanguardChapters, rewardFor, apply, open });
})();

// 题牌与可点的门随世界出现。按钮只提供命中区域及无障碍名称，图案和数字由场景画一次。
(() => {
  'use strict';
  const R = window.SproutRainbow, help = window.SproutPetHelp;
  const streak = n => '<span class="rg-chain" aria-label="连续选对 ' + n + ' 次">' +
    Array.from({length:5}, (_, i) => '<i class="' + (n > i ? 'lit' : '') + '"></i>').join('') + '</span>';
  const button = (key, text, extra = '') => '<button type="button" data-gate="' + key + '" ' + extra + '>' + text + '</button>';
  function groups(q) {
    if (q.kind === 'advanced') {
      return '<span>' + q.a + ' × 10 = ' + q.a * 10 + '</span>' +
        (q.b > 10 ? '<span>' + q.a + ' × ' + (q.b-10) + ' = ' + q.a * (q.b-10) + '</span>' : '');
    }
    return '<div class="rg-groups" aria-label="每组 ' + q.a + ' 颗，共 ' + q.b + ' 组">' +
      Array.from({length:q.b}, (_, i) => '<div style="--i:' + i + '">' +
        '<i></i>'.repeat(q.a) + '</div>').join('') + '</div><span>' +
        (q.kind === 'missing' ? '每组 ' + q.a + ' 颗，数一数有几组' : q.b + ' 组，每组 ' + q.a + ' 颗') + '</span>';
  }
  function create({root, run, data, assets, field, ready, pet, petIcon, art, save, sound, speak, quiet, touch}) {
    const slots = run.rain?.slots.map((slot,i) => slot && {
      ...slot, bossId: window.SproutKingdom.royal(run) || slot.bossId, pet: assets[pet()] || assets.prince, guide: run.rain.guides.includes(i)
    });
    let box, hud, lanes, idx, slot, q, confirming = false, selected = -1;
    const guided = () => run.rain.guides.includes(idx);
    const hinted = () => run.rain.hints.includes(idx);

    function refresh() {
      if (!box) return;
      slot.pet = assets[pet()] || assets.prince;
      const free = help.knows(data,q);
      const can = free || data.stars >= help.price;
      const prompt = guided() ? '跟着灵宠走！' : selected !== -1 ? '选了 ' + slot.options[selected] + '，出发！' :
        slot.special === 'boss' ? '选对门，首领战双倍一击' : slot.special === 'shield' ? '选对门，打破数字盾' :
        slot.special === 'cannon' ? '选对门，坐上弹射炮' : '点数字，或跳上去';
      hud.innerHTML = '<div class="rg-sign"><div class="rg-caption">' +
        '<span>彩虹门</span>' + streak(data.gateChain) + '</div>' +
        '<strong class="rainbow-math">' + slot.equation + (q.kind === 'missing' ? '' : ' = ?') + '</strong>' +
        '<small>' + prompt + '</small></div>' +
        (guided() ? '' : confirming ?
          '<div class="rg-check"><strong>' + petIcon() + (free ? '这题免费带路' :
            can ? '带路花 3 颗星' : '还差 ' + (help.price - data.stars) + ' 颗星') + '</strong>' +
            '<div>' + button('no','自己选') + button('yes','带我走',can ? '' : 'disabled') + '</div></div>' :
          '<div class="rg-tools">' + button('pet',petIcon() + '<span>灵宠带路<small>' +
            (free ? '免费' : art('star') + ' × 3') + '</small></span>') +
            (run.chapter ? '' : button('hint', '<b>?</b>' + (box.dataset.hint ? '收起' : '提示'),
              'aria-expanded="' + !!box.dataset.hint + '"')) + '</div>') +
        (confirming || guided() ? '' : box.dataset.hint || run.chapter ? '<div class="rg-hint">' + groups(q) + '</div>' : '');
    }
    function cancel() {
      if (!confirming) return;
      confirming = false;
      field()?.forkHold(false);
      refresh();
    }
    function pick(lane) {
      if (!box || !ready() || confirming || guided()) return;
      touch();
      field().pickLane(lane);
    }
    function click(e) {
      const b = e.target.closest('button');
      if (!b || !ready() || b.disabled || guided()) return;
      touch();
      if (b.dataset.lane != null) return pick(Number(b.dataset.lane));
      switch (b.dataset.gate) {
        case 'hint':
          if (box.dataset.hint) delete box.dataset.hint;
          else {
            box.dataset.hint = '1';
            if (!hinted()) { run.rain.hints.push(idx); save(); }
            speak(q.hint);
            sound('hint');
          }
          break;
        case 'pet':
          confirming = true;
          field().forkHold(true);
          sound('discover');
          break;
        case 'no': return cancel();
        case 'yes':
          if (!confirming || !help.unlock(data,q)) return;
          run.rain.guides.push(idx);
          // 先将付款及引路权写进同一份断点，刷新后按同一条路线飞。
          save();
          cancel();
          sound('starlight');
          field().guideLane();
          speak(q.kind === 'advanced' ? q.a + '乘' + q.b + '等于' + q.answer : window.Lessons.rhyme(q.a,q.b));
          return;
      }
      refresh();
    }
    function onFork(i) {
      if (box || !slots[i]) return;
      touch();
      idx = i;
      slot = slots[i];
      q = R.question(run, i);
      selected = -1;
      root.querySelector('.rg-result')?.remove();
      root.classList.add('in-rainbow');
      root.querySelector('.encounter')?.remove();
      document.querySelector('#notice').classList.remove('show');
      box = document.createElement('div');
      box.className = 'rainbow-run';
      box.setAttribute('role','group');
      box.setAttribute('aria-label', slot.equation + '，点门或按 1、2 选上门或下门');
      box.innerHTML = '<div class="rg-hud"></div>' + slot.options.map((n,j) =>
        '<button class="rg-target" type="button" data-lane="' + j + '" aria-pressed="false" aria-label="' +
        (j ? '下门' : '上门') + ' ' + n + '">' + n + '</button>').join('');
      root.append(box);
      hud = box.firstElementChild;
      lanes = box.querySelectorAll('[data-lane]');
      box.addEventListener('click',click);
      if (hinted()) box.dataset.hint = '1';
      refresh();
      sound('discover');
      speak(q.kind === 'missing' ? q.prompt : q.a + ' 乘 ' + q.b + ' 等于几？');
    }
    function forkTargets(rects) {
      if (!box) return;
      rects.forEach(({x,y,w,h},i) => {
        const style = lanes[i].style;
        style.left = (x*100) + '%';
        style.top = (y*100) + '%';
        style.width = (w*100) + '%';
        style.height = (h*100) + '%';
      });
    }
    function laneChange(lane) {
      if (!box || selected === lane) return;
      selected = lane;
      lanes.forEach((b,i) => b.setAttribute('aria-pressed', String(i === lane)));
      refresh();
    }
    function finish({win,combo,prize,result}) {
      if (!box) return;
      box.remove();
      box = null;
      confirming = false;
      root.classList.remove('in-rainbow');
      quiet();
      const msg = document.createElement('div');
      msg.className = 'rg-result' + (win ? ' rg-win' : '');
      msg.setAttribute('role','status');
      const power = combo === 5 ? '星星雨！' : combo === 3 ? '彩虹护盾！' :
        slot.special === 'boss' ? '双倍一击！' : slot.special === 'cannon' ? '弹射起飞！' :
        slot.special === 'shield' ? '护盾击破！' : '彩虹冲刺！';
      msg.innerHTML = (win ? art('star') : petIcon()) + '<div><strong>' +
        q.a + ' × ' + q.b + ' = ' + q.a * q.b + '</strong><small>' +
        (win ? power + (prize ? '  +' + prize + ' 星' : '') : result === 'help' ? '一起记住啦！' :
          run.chapter ? '这就是星阵的总数' : window.Lessons.rhyme(q.a,q.b)) + '</small></div>' +
        (win && combo ? streak(combo) : '');
      if (prize) {
        const n = combo === 5 ? 30 : 5;
        msg.innerHTML += '<div class="rg-rain" aria-hidden="true">' + Array.from({length:n}, (_,j) =>
          '<i style="--x:' + (n === 5 ? j*8-16 : (j*37)%94-47) + 'vw;--d:' + (j%10)*.067 + 's"></i>').join('') + '</div>';
      }
      root.append(msg);
      setTimeout(() => msg.remove(), 2450);
      sound(win ? combo === 5 ? 'rainSong' : 'rainPrize' : 'hint');
      speak(run.chapter ? q.a + '乘' + q.b + '等于' + q.a * q.b : window.Lessons.rhyme(q.a,q.b));
    }
    return { cfg:{rainbows:slots,onFork,forkTargets,laneChange}, cancel, refresh, pick, finish,
      active:()=>!!box, asking:()=>confirming };
  }
  window.SproutGateHUD = { create };
})();

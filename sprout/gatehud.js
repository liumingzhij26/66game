// 题牌与可点的门随世界出现。按钮只提供命中区域及无障碍名称，图案和数字由场景画一次。
(() => {
  'use strict';
  const R = window.SproutRainbow, help = window.SproutPetHelp;
  const streak = n => '<span class="rg-chain" aria-label="连续选对 ' + n + ' 次">' +
    Array.from({length:5}, (_, i) => '<i class="' + (n > i ? 'lit' : '') + '"></i>').join('') + '</span>';
  const button = (key, text, extra = '') => '<button type="button" data-gate="' + key + '" ' + extra + '>' + text + '</button>';
  function groups(q) {
    if (q.kind === 'advanced') {
      const left = q.b === 10 ? 5 : 10;
      const right = q.b - left;
      return '<span>' + q.a + ' × ' + left + ' = ' + q.a * left + '</span>' +
        '<span>' + q.a + ' × ' + right + ' = ' + q.a * right + '</span>';
    }
    return '<div class="rg-groups" aria-label="每组 ' + q.a + ' 颗，共 ' + q.b + ' 组">' +
      Array.from({length:q.b}, (_, i) => '<div style="--i:' + i + '">' +
        '<i></i>'.repeat(q.a) + '</div>').join('') + '</div><span>' +
        (q.kind === 'missing' ? '每组 ' + q.a + ' 颗，数一数有几组' : q.b + ' 组，每组 ' + q.a + ' 颗') + '</span>';
  }
  function missed(q, choice, hinted) {
    const {a, b, kind} = q;
    const delta = choice - a * b;
    const way = delta > 0 ? '多' : '少';
    const why = kind === 'missing' ? '每组 ' + a + ' 颗，要 ' + b + ' 组' :
      delta % a === 0 ? way + '了 ' + Math.abs(delta / a) + ' 组，每组 ' + a + ' 颗' :
      delta % b === 0 ? '每组' + way + '了 ' + Math.abs(delta / b) + ' 颗，要 ' + a + ' 颗' :
      b + ' 组，每组 ' + a + ' 颗';
    // 方框题用列数解释，乘积题按错因解释，始终画出目标分组。
    const dots = '<div class="rg-array" aria-label="' + b + ' 组，每组 ' + a + ' 颗">' +
      ('<div>' + '<i></i>'.repeat(a) + '</div>').repeat(b) + '</div>';
    return { dots, why, label: (hinted ? '看提示后选了 ' : '你选了 ') + choice };
  }
  function create({root, run, data, assets, field, ready, pet, petIcon, art, save, sound, speak, quiet, touch}) {
    const slots = run.rain?.slots.map((slot,i) => slot && {
      ...slot, bossId: window.SproutKingdom.royal(run) || slot.bossId, pet: assets[pet()] || assets.prince,
      // 只有确认后尚未过桥的断点才接着带路。重玩时仍免费，但需要重新点选。
      guide: run.rain.guides.includes(i) && !run.rain.results[i],
    });
    let box, hud, lanes, idx, slot, q, pressed, confirming = false, selected = -1;
    const guided = () => slot.guide;
    const hinted = () => run.rain.hints.includes(idx);

    function refresh() {
      if (!box) return;
      slot.pet = assets[pet()] || assets.prince;
      const free = help.knows(data,q);
      const can = free || data.stars >= help.price;
      const caption = slot.special === 'boss' ? '彩虹桥 · 双倍一击' :
        slot.special === 'shield' ? '彩虹桥 · 破盾' : slot.special === 'cannon' ? '彩虹桥 · 弹射' : '彩虹桥';
      const prompt = guided() ? '跟着灵宠走！' : confirming ? '要请灵宠带路吗？' :
        selected !== -1 ? '选了' + (selected ? '下门 ' : '上门 ') + slot.options[selected] :
        slot.desktop ? '点数字过桥，或按 1、2' : '点数字，选门过桥';
      const math = (q.kind === 'missing' ? slot.equation : slot.equation + ' = □').replace('□', '<mark>?</mark>');
      box.dataset.state = selected < 0 ? 'waiting' : 'chosen';
      box.classList.toggle('rg-mouse', slot.desktop && !guided() && !confirming);
      hud.innerHTML = '<div class="rg-sign"><div class="rg-caption">' +
        '<span>' + caption + '</span>' + streak(data.gateChain) + '</div>' +
        '<strong class="rainbow-math">' + math + '</strong>' +
        '<small role="status">' + prompt + '</small></div><div class="rg-assist">' +
        (guided() ? '' : confirming ?
          '<div class="rg-check"><strong>' + petIcon() + (free ? '这题免费带路' :
            can ? '带路花 3 颗星' : '还差 ' + (help.price - data.stars) + ' 颗星') + '</strong>' +
            '<div>' + button('no','自己选') + button('yes','带我走',can ? '' : 'disabled') + '</div></div>' :
          '<div class="rg-tools">' + button('pet',petIcon() + '<span>灵宠带路<small>' +
            (free ? '免费' : art('star') + ' × 3') + '</small></span>') +
            button('hint', '<b>?</b>' + (box.dataset.hint ? '收起' : '提示'),
              'aria-expanded="' + !!box.dataset.hint + '"') + '</div>') +
        (confirming || guided() || !box.dataset.hint ? '' : '<div class="rg-hint">' + groups(q) + '</div>') + '</div>';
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
      if (b.dataset.lane != null) {
        if (e.detail && b === pressed) return;
        return pick(Number(b.dataset.lane));
      }
      touch();
      switch (b.dataset.gate) {
        case 'hint':
          if (box.dataset.hint) delete box.dataset.hint;
          else {
            box.dataset.hint = '1';
            if (!hinted()) { run.rain.hints.push(idx); save(); }
            speak(q.hint || (q.b === 10 ? '分成两份，每份五列。' :
              '先看十列，再加上剩下的' + (q.b - 10) + '列。'));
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
          slot.guide = true;
          if (!run.rain.guides.includes(idx)) run.rain.guides.push(idx);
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
      // 首次遇到彩虹桥时放慢进场速度，桥头一直等到选门。
      slot.desktop = matchMedia('(hover:hover) and (pointer:fine)').matches;
      slot.intro = !data.gateLearned && !run.chapter && !guided();
      slot.teaching = !slot.desktop;
      // 鼠标从移动键移到门上需要时间。主动选好后立即加速。
      if (slot.desktop) slot.seconds = Math.max(7, slot.seconds);
      if (slot.intro) {
        slot.seconds = Math.max(6, slot.seconds);
        slot.slow = true;
      }
      root.querySelector('.rg-result')?.remove();
      root.classList.add('in-rainbow');
      root.querySelector('.encounter')?.remove();
      document.querySelector('#notice').classList.remove('show');
      box = document.createElement('div');
      box.className = 'rainbow-run';
      box.setAttribute('role','group');
      box.setAttribute('aria-label', slot.equation + '，点数字过桥，按 1 选上门，按 2 选下门');
      box.innerHTML = '<div class="rg-hud"></div>' + slot.options.map((n,j) =>
        '<button class="rg-target" type="button" data-lane="' + j + '" aria-keyshortcuts="' + (j+1) + '" aria-pressed="false" aria-label="' +
        (j ? '下门' : '上门') + ' ' + n + '">' + n + '</button>').join('');
      root.append(box);
      hud = box.firstElementChild;
      lanes = box.querySelectorAll('[data-lane]');
      // 按下时立即选中，松开前角色到门口、手抖滑出边界也不漏选。
      // 只跳过同一按钮的后续 click。触屏合成的点击也可能标记为鼠标事件。
      box.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-lane]');
        if (!b || e.button !== 0) return;
        pressed = b;
        e.preventDefault();
        pick(Number(b.dataset.lane));
      });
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
        style.left = ((x-w/2)*100) + '%';
        style.top = ((y-h/2)*100) + '%';
        style.width = (w*100) + '%';
        style.height = (h*100) + '%';
      });
    }
    function laneChange(lane) {
      if (!box || selected === lane) return;
      selected = lane;
      if (!guided()) sound('click');
      lanes.forEach((b,i) => b.setAttribute('aria-pressed', String(i === lane)));
      refresh();
    }
    function finish({win,combo,prize,result,hinted,guided,choice}, rescue = false) {
      if (!box) return;
      box.remove();
      box = null;
      confirming = false;
      root.classList.remove('in-rainbow');
      quiet();
      if (rescue) return;
      const msg = document.createElement('div');
      msg.className = 'rg-result' + (win ? ' rg-win' : '');
      msg.dataset.result = result;
      msg.setAttribute('role','status');
      const power = combo === 5 ? '星星雨！' : combo === 3 ? '彩虹护盾！' :
        slot.special === 'boss' ? '双倍一击！' : slot.special === 'cannon' ? '弹射起飞！' :
        slot.special === 'shield' ? '护盾击破！' : '彩虹冲刺！';
      const miss = result === 'miss' ? missed(q, choice, hinted) : null;
      const feedback = win ? power + (prize ? '  +' + prize + ' 星' : '') :
        miss ? miss.why :
        guided ? '灵宠带你过门啦' : '借助提示选对啦！';
      msg.innerHTML = (win ? art('star') : miss ? miss.dots : petIcon()) +
        '<div>' + (miss ? '<small>' + miss.label + '</small>' : '') + '<strong>' +
        q.a + ' × ' + q.b + ' = ' + q.a * q.b + '</strong><small>' +
        feedback + '</small></div>' +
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

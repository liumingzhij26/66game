// 武器试炼只在家里的工坊开启，答题、扣勋章和永久进化由工坊会话核对。
(() => {
  'use strict';
  const F = window.SproutForge;
  function open({ session, id, reduced, modal, art, svg, sound, trialAnswer, trialWin, back }) {
    const target = F.get(id), weapon = F.get(id - 1);
    const style = window.createBattle.melee(weapon.id) || 'shot';
    const title = F.trialTitle(id);
    const content = `
      <div class="trial-room" style="--source:${weapon.color};--tint:${target.color}" data-strike="${style}">
        <div class="trial-stage">
          ${art('night','trial-sky')}
          <div class="trial-arc" aria-hidden="true"></div>
          <div class="trial-spark" aria-hidden="true">${Array.from({length:12}, (_,i) => '<i style="--i:' + i + '"></i>').join('')}</div>
          <div class="trial-old">${art(weapon.icon)}<strong>${weapon.name}</strong></div>
          <div class="trial-core">${art('gem')}</div>
          <div class="trial-new">${art(target.icon)}<strong>${target.name}</strong></div>
          <div class="trial-meter">${art('star').repeat(3)}</div>
        </div>
        <div class="trial-task" aria-live="polite" aria-atomic="true"></div>
      </div>`;
    let hitTimer, nextTimer;
    function leave(preview = false) {
      clearTimeout(hitTimer);
      clearTimeout(nextTimer);
      back(preview === true && session.won);
    }
    modal(title, content, leave, 'trial', 'trial');
    const sheet = document.querySelector('.sheet.trial');
    const task = sheet.querySelector('.trial-task');
    const meter = sheet.querySelector('.trial-meter');
    let question, offer, practice, footprint = 0;
    function action(key, label, main = false, disabled = false) {
      return '<button type="button" ' + (disabled ? 'disabled ' : '') + 'data-trial="' + key + '" class="btn small' +
        (main ? ' gold' : '') + '">' + label + '</button>';
    }
    function phase(name) {
      sheet.dataset.phase = name;
      const n = session.won ? 3 : session.streak;
      const review = ['miss','practice','review'].includes(name);
      meter.setAttribute('aria-label', review ? '本轮答对 '+footprint+' 题' : '锻造进度 ' + n + ' / 3');
      [...meter.children].forEach((star,i)=>{
        star.classList.toggle('lit',i<n);
        star.classList.toggle('footprint',review && i<footprint);
      });
      sheet.focus({ preventScroll: true });
    }
    function ask() {
      phase('ask');
      question = session.question;
      offer = session.offer;
      const label = offer?.cost ? '半价勋章 · ' + offer.cost + ' 金币进化' : '用今日勋章直接进化';
      const bonus = offer
        ? '<button type="button" data-trial="medal" class="trial-medal">' + art('crown') + label + svg('right') + '</button>'
        : '<span>第 ' + session.island + ' 岛 · ' + session.island + ' 的乘法</span>';
      task.innerHTML = `
        <div class="trial-tip">连对 3 题，免费进化！<b>${session.streak} / 3</b></div>
        <strong class="trial-equation">${question.equation.replace('□', '<mark>?</mark>')}</strong>
        <div class="trial-options">${question.options.map((n, i) =>
          '<button type="button" aria-label="选择 ' + n + '" data-trial="' + i + '"><small>' + (i+1) + '</small>' + n + '</button>').join('')}</div>
        <div class="trial-base">${bonus}</div>`;
    }
    function win(medal) {
      phase('won');
      sound.play('evolve');
      const note = !medal ? '三次全中 · 金币不变' : offer.cost
        ? '使用半价勋章 · 已付 ' + offer.cost + ' 金币' : '今日勋章已使用 · 金币不变';
      task.innerHTML = `
        <div class="trial-tip">${note}</div>
        <strong class="trial-message">${target.name}进化成功！</strong>
        <p>${target.tip}</p>
        <div class="trial-actions">${action('back','回工坊')}${action('demo','试试新招',true)}</div>`;
    }
    function miss() {
      phase('miss');
      const { a, b } = question;
      sound.play('retry');
      const explain = b === 1 ? '只有一组，就是 ' + a + ' 个' :
        a === 1 ? '一组一个，' + b + ' 组就是 ' + b + ' 个' :
        a + ' × ' + (b - 1) + ' = ' + a * (b - 1) + '，再加 ' + a + ' 就是 ' + a * b;
      task.innerHTML = `
        <div class="trial-tip">本轮答对 ${footprint} 题 · ${window.Lessons.rhyme(a,b)}</div>
        <strong class="trial-equation">${a} × ${b} = <mark>${a*b}</mark></strong>
        <p>${explain}</p>
        <div class="trial-actions">${action('practice','练这句')}${action('retry','重试 3 题', true)}</div>`;
    }
    // 练习换一种问法，不推进锻造，不再写入答题统计。试炼本身仍抽取三道新题。
    function rehearse() {
      phase('practice');
      const {a,b} = question;
      practice = window.Lessons.make(a,b,question.kind==='missing'?'calc':'missing');
      task.innerHTML = `
        <div class="trial-tip">练这句 · 不算连对</div>
        <strong class="trial-equation">${practice.equation.replace('□','<mark>?</mark>')}</strong>
        <div class="trial-options">${practice.options.map((v,i)=>
          '<button type="button" aria-label="选择 '+v+'" data-trial="'+i+'"><small>'+(i+1)+'</small>'+v+'</button>').join('')}</div>
        <div class="trial-base" role="status">先想一想，再选数字</div>`;
    }
    function strike(answer) {
      phase('hit');
      const close = style !== 'shot';
      sound.play('cast' + weapon.id);
      for (const choice of task.querySelectorAll('button')) choice.disabled = true;
      answer.classList.add('lit');
      task.querySelector('mark').textContent = question.answer;
      task.querySelector('.trial-tip').innerHTML =
        window.Lessons.rhyme(question.a,question.b) + '！<b>' + session.streak + ' / 3</b>';
      hitTimer = setTimeout(() => {
        if (sheet.isConnected) sound.play((close ? 'contact' : 'rangedHit') + weapon.id);
      }, reduced ? 0 : 215);
      nextTimer = setTimeout(() => {
        if (!sheet.isConnected) return;
        if (session.won) win(false);
        else ask();
      }, reduced ? 470 : 820);
    }
    function choose(key, button) {
      if (!sheet.isConnected || button.disabled || !task.contains(button)) return;
      const state = sheet.dataset.phase;
      if (key === 'back') return leave();
      if (state === 'won' && key === 'demo') return leave(true);
      if (state === 'miss' && key === 'practice') return rehearse();
      if (state === 'practice' && /^[012]$/.test(key)) {
        const {a,b,options,answer} = practice;
        if (options[Number(key)] !== answer) {
          button.disabled = true;
          sound.play('retry');
          task.querySelector('.trial-base').textContent = window.Lessons.rhyme(a,b)+'，再试一次！';
          return;
        }
        phase('review');
        sound.play('correct');
        task.innerHTML = `
          <div class="trial-tip">练会啦！${window.Lessons.rhyme(a,b)}</div>
          <strong class="trial-equation">${a} × ${b} = <mark>${a*b}</mark></strong>
          <p>重新连对 3 题，就能免费进化！</p>
          <div class="trial-actions">${action('back','回工坊')}${action('retry','重试 3 题',true)}</div>`;
        return;
      }
      if (state === 'ask' && /^[012]$/.test(key)) {
        footprint = session.streak;
        const correct = session.answer(question, Number(key));
        if (correct === null) return;
        if (correct) strike(button);
        else miss();
        // 解锁在最后一击就生效，切后台或关掉弹窗不丢奖励。
        trialAnswer(question, correct);
        if (session.won) trialWin(id);
      } else if ((['miss','review'].includes(state) && key === 'retry') || (state === 'confirm' && key === 'cancel')) {
        sound.play('click');
        ask();
      } else if (state === 'ask' && key === 'medal' && offer) {
        phase('confirm');
        sound.play('click');
        const {original, cost, gold, enough} = offer;
        const note = enough ? '今天只能用一次。继续答题也能免费进化。'
          : '还差 ' + (cost - gold) + ' 金币。勋章还在，连对 3 题也能免费进化！';
        task.innerHTML = `
          <div class="trial-tip">${art('crown')} 隔天挑战 · ${cost ? '半价' : '完美'}勋章</div>
          <strong class="trial-message">进化成${target.name}？</strong>
          <div class="trial-price">${art('gold')} 原价 ${original} <b>实付 ${cost}</b> 余额 ${gold}</div>
          <p>${note}</p>
          <div class="trial-actions">${action('cancel','继续答题', !enough)}${action('redeem', enough ? '用掉勋章' : '金币不足', enough, !enough)}</div>`;
      } else if (state === 'confirm' && key === 'redeem') {
        if (session.redeem(offer)) {
          win(true);
          trialWin(id);
        } else {
          ask();
          task.querySelector('.trial-tip').textContent = '勋章暂时不能用，继续答题吧！';
        }
      }
    }
    sheet.addEventListener('click', e => {
      const button = e.target.closest('[data-trial]');
      if (button) choose(button.dataset.trial, button);
    });
    sheet.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[123]$/.test(e.key)) {
        e.preventDefault();
        if (!e.repeat) sheet.querySelector('[data-trial="' + (Number(e.key) - 1) + '"]')?.click();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (e.repeat || e.target === sheet) e.preventDefault();
        if (!e.repeat && e.target === sheet)
          sheet.querySelector('[data-trial=retry],[data-trial=demo]')?.click();
      }
    });
    ask();
  }
  window.SproutTrials = { open };
})();

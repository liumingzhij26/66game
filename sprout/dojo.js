// 只练这次失误的招式。演练独立创建场景，不持有正式战斗、奖励或存档的写入入口。
(() => {
  'use strict';
  const moves = {
    charge: ['冲撞', '看它低头蓄力，等「跳！」亮起再跳。'],
    throw: ['连投', '看脚下的橙圈，等「跳！」亮起再跳。'],
    dive: ['俯冲', '它飞起来时别着急，看到「跳！」再跳。'],
    quake: ['震地', '看脚下的红圈，看到「跳！」再跳。'],
  };
  function valid(attack) {
    return typeof attack?.move === 'string' && Object.hasOwn(moves, attack.move) && [0, 1, 2].includes(attack.combo);
  }
  function open({ modal, study, art, picture, svg, sound, scene, reduced, island, stage, wave, royal, attack, back, retry }) {
    const [name, advice] = moves[attack.move];
    const label = (attack.combo ? '连招第 ' + attack.combo + ' 招 · ' : '') + name;
    let world, bunny, missedCue, running = false, watch = true;
    const controller = new AbortController();
    function leave(next) {
      if (controller.signal.aborted) return;
      controller.abort();
      study.pause();
      world?.destroy();
      next();
    }
    modal(
      '跟小芽练一招',
      art('night','dojo-sky') +
        '<canvas class="dojo-field" aria-label="练习躲开' + label + '"></canvas>' +
        '<div class="dojo-move">' + (royal ? window.SproutKingdom.icon(royal) : art(['rex','drake','griffin'][((island - 1) * 3 + stage - 1 + wave) % 3])) +
        '<span>' + label + '</span></div>' +
        '<div class="dojo-tutor">' + art('jump') + '<b>小芽准备中</b></div>' +
        '<div class="dojo-foot"><div role="status" class="dojo-call"></div><div class="dojo-controls"></div></div>',
      () => leave(back), 'dojo', 'dojo',
    );
    const root = document.querySelector('.sheet.dojo');
    const canvas = root.querySelector('canvas');
    const tutor = root.querySelector('.dojo-tutor b');
    const call = root.querySelector('.dojo-call');
    const actions = root.querySelector('.dojo-controls');
    const button = (id, text, gold = false) =>
      '<button class="btn' + (gold ? ' gold' : '') + '" data-coach="' + id + '">' + text + '</button>';
    const retryBtn = button('retry','再战首领',true);
    const jumpBtn = '<button class="round dojo-jump" data-coach="jump" aria-label="跳跃">' + svg('jump') + '</button>';
    root.dataset.move = attack.move;
    function status(text, cue = '') {
      root.dataset.cue = cue;
      call.textContent = text;
    }
    function active(value) {
      if (!value) study.pause();
      root.dataset.running = String(value);
      running = value;
      if (value) study.touch();
    }
    function finish(safe) {
      active(false);
      root.dataset.mode = watch ? 'ready' : safe ? 'clear' : 'miss';
      if (watch) {
        tutor.textContent = '记住起跳的时机';
        status('轮到六六啦！这次是正常速度，不扣心。');
        actions.innerHTML = button('watch', '再看一遍') + button('try', '我来试试', true);
      } else {
        tutor.textContent = safe ? '六六，躲得漂亮！' : '没关系，这里不扣心';
        status(safe ? '记住这个节奏，去挑战刚才的首领吧！' : missedCue || '看到「跳！」，轻点一次就好。');
        if (safe) sound.play('correct');
        actions.innerHTML = button('watch', '看示范') + button('try', '再练一次') + retryBtn;
      }
      root.focus({ preventScroll: true });
    }
    function cue({cue, phase}) {
      if (cue === 'jump') status(watch ? '跳！看小芽起跳' : '跳！', 'jump');
      else if (phase === 'warn') status(advice, 'warn');
      else if (phase === 'attack' || phase === 'rest') status('等它过去…');
      else status(watch ? '先看一次，不用按按钮。' : '准备好，等「跳！」', 'ready');
    }
    function renderControls() {
      actions.innerHTML = watch
        ? '<span class="dojo-safe">' + art('heart') + '练习不扣心</span>'
        : '<span class="dojo-safe">点跳跃键或按空格</span>' + jumpBtn;
    }
    function round(demo) {
      world?.destroy();
      watch = demo;
      missedCue = '';
      root.dataset.mode = demo ? 'demo' : 'play';
      root.dataset.paused = 'false';
      tutor.textContent = demo ? '小芽示范 · 半速' : '六六来试 · 原速';
      renderControls();
      root.focus({ preventScroll: true });
      world = window.createField(canvas, {
        ...(demo ? {assets: bunny} : scene),
        island, stage, wave, royal, boss: true, reduced,
        combat: { hp: 3, gear: 0 },
        rehearsal: { ...attack, watch, finish },
        bossCue: cue,
        sound: name => sound.play(name),
        scroll() {},
      });
      active(true);
      if (document.hidden) pause();
    }
    function jump() {
      if (!running || watch) return;
      if (!missedCue) {
        if (root.dataset.cue === 'ready' || root.dataset.cue === 'warn') missedCue = '早了一点。等「跳！」亮起再按。';
        else if (!root.dataset.cue) missedCue = '晚了一点。「跳！」一亮就按。';
      }
      world.key('jump', true);
      world.key('jump', false);
    }
    function pause() {
      if (!running) return;
      active(false);
      world.pause(true);
      root.dataset.paused = 'true';
      actions.innerHTML = button('resume', '继续练习', true);
    }
    function resume() {
      root.dataset.paused = 'false';
      renderControls();
      root.focus({ preventScroll: true });
      world.pause(false);
      active(true);
    }
    root.addEventListener('click', e => {
      const id = e.target.closest('[data-coach]')?.dataset.coach;
      if (id === 'retry') leave(retry);
      if (id === 'try' || id === 'watch') round(id === 'watch');
      if (id === 'resume') resume();
      if (id === 'jump' && e.detail === 0) jump();
    });
    root.addEventListener('pointerdown', e => {
      if (e.target.closest('[data-coach="jump"]')) {
        e.preventDefault();
        jump();
      }
    });
    const options = { signal: controller.signal };
    window.addEventListener('blur', pause, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
    document.addEventListener('keydown', e => {
      if (!running || watch || !['Space','ArrowUp','KeyW'].includes(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (!e.repeat) jump();
    }, options);
    bunny = { ...scene.assets };
    Promise.all(['idle','jump','fly','run'].map(async pose => { bunny[pose] = await picture(pose); }))
      .then(() => { if (root.isConnected) round(true); })
      .catch(() => {
        if (!root.isConnected) return;
        active(false);
        tutor.textContent = '小芽还没准备好';
        status('可以返回重试，也可以直接挑战首领。');
        actions.innerHTML = retryBtn;
      });
  }
  window.BossDojo = { valid, open };
})();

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
  function capture({ move, combo, previous }) {
    const attack = { move, combo };
    if (combo === 2 && valid({ move: previous, combo: 1 })) attack.previous = previous;
    return attack;
  }
  const defense = (gear, move) => window.createBattle.defense(gear, move);
  const action = { reflect: '弹回', smash: '击碎' };
  const success = { reflect: '弹回去啦！', smash: '震波击碎啦！' };
  function tip(attack, gear, chief) {
    const { move, combo } = capture(attack);
    const skill = window.SproutChiefs?.identify(chief,move);
    const name = moves[move][0] + (skill ? '（' + window.SproutChiefs.label(skill) + '）' : '');
    const ability = defense(gear, move);
    const cue = combo === 2 ? '落地后等「再跳！」' : '等「跳！」亮起再跳';
    const beat = combo ? '连招第 ' + combo + ' 下' : '这一招';
    const alternative = ability ? '也能按攻击' + action[ability] + (move === 'throw' ? '飞弹' : '震波') : '';
    return '<strong class="dojo-tip">' + beat + ' · ' + name + '</strong><br>' +
      (alternative ? cue + '，' + alternative + '。' : combo === 2 ? cue + '亮起再跳。' : moves[move][1]);
  }
  function guide(call, { cue, phase, combo, move, nextMove, gear, countered, nextSkill }) {
    delete call.dataset.defense;
    if (cue === 'open') return;
    if (phase === 'rest' && combo === 1 && nextMove === 'quake' && !nextSkill) {
      call.textContent = '落地还有震波！';
      return;
    }
    if (phase === 'attack' && countered) {
      call.dataset.defense = 'done';
      call.textContent = success[countered];
      return;
    }
    const ability = defense(gear, move);
    if (!ability) return;
    const beat = combo ? ' ' + combo + '/2' : '';
    if (cue === 'jump') {
      call.dataset.defense = 'now';
      call.innerHTML = (combo === 2 ? '再跳！' : '跳！') + '或按攻击' + beat + '<kbd>J</kbd>';
    } else if (phase === 'warn') {
      call.textContent = (ability === 'smash' ? '准备锤碎震波' : '准备弹回飞弹') + beat;
    }
  }
  function open({ modal, study, art, picture, svg, sound, scene, reduced, island, stage, wave, royal, attack, gear = 0, back, retry }) {
    const chiefs = window.SproutChiefs;
    const chief = chiefs.at((island-1)*3 + stage, wave, royal);
    const skillName = move => chiefs.label(chiefs.identify(chief,move)) || moves[move][0];
    const name = skillName(attack.move);
    const { previous } = capture(attack);
    const canDefend = defense(gear, attack.move) || defense(gear, previous);
    const label = (attack.combo ? '连招第 ' + attack.combo + ' 招 · ' : '') + name;
    let world, bunny, missedCue, attempt, running = false, watch = true;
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
        '<div class="dojo-move">' + (royal ? window.SproutKingdom.icon(royal) : chief ? chiefs.icon(chief) : art(['rex','drake','griffin'][((island - 1) * 3 + stage - 1 + wave) % 3])) +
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
    const defenseBtn = canDefend ? '<button class="round dojo-jump dojo-attack" data-coach="attack" aria-label="攻击">' +
      art('gear' + gear) + '</button>' : '';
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
        tutor.textContent = previous ? '连躲两招，记住两拍' : '记住起跳的时机';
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
    function cue({cue, phase, move, combo, countered}) {
      const ability = defense(gear, move);
      root.dataset.beat = String(combo || 0);
      root.dataset.defense = ability;
      if (phase === 'warn') {
        if (cue === 'guard') attempt = '';
        const beat = previous && combo === 1 ? '第一下' : combo === 2 ? '第二下' : '';
        tutor.textContent = (watch ? '小芽示范 · ' : '六六来试 · ') + beat + skillName(move);
      }
      if (cue === 'jump') {
        const prompt = combo === 2 ? '再跳！' : '跳！';
        status(prompt + (watch ? '看小芽起跳' : ability ? '也能按攻击' + action[ability] : ''), 'jump');
      } else if (phase === 'warn') status(moves[move][1], 'warn');
      else if (phase === 'attack' && countered) status(success[countered], 'done');
      else if (phase === 'rest' && previous && combo === 1) status('还有一下，等「再跳！」');
      else if (phase === 'attack' || phase === 'rest') status('等它过去…');
      else status(watch ? '先看一次，不用按按钮。' : '准备好，等「跳！」', 'ready');
    }
    function missed(move, combo) {
      if (missedCue) return;
      const at = (combo ? '第 ' + combo + ' 下' : '') + skillName(move);
      const advice = combo === 2 ? '落地再跳一次。' : '看到「跳！」再跳。';
      missedCue = at + '没躲开。' + (attempt || advice);
    }
    function renderControls() {
      actions.innerHTML = watch
        ? '<span class="dojo-safe">' + art('heart') + '练习不扣心</span>'
        : '<span class="dojo-safe">' + (canDefend ? '跳跃 · 空格　攻击 · J' : '点跳跃键或按空格') + '</span>' + defenseBtn + jumpBtn;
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
        combat: { hp: 3, gear },
        owned: [gear],
        rehearsal: { ...capture(attack), watch, finish, missed },
        bossCue: cue,
        sound: (name, event) => sound.play(name, event),
        scroll() {},
      });
      active(true);
      if (document.hidden) pause();
    }
    function play(key) {
      if (!running || watch) return;
      if (key === 'attack' && !canDefend) return;
      if (!attempt) {
        if (root.dataset.cue === 'ready' || root.dataset.cue === 'warn') attempt = '早了一点。等「跳！」亮起再按。';
        else if (!root.dataset.cue) attempt = '晚了一点。「跳！」一亮就按。';
        else if (key === 'attack' && !root.dataset.defense) attempt = '这一下要跳起来躲。';
      }
      world.key(key, true);
      world.key(key, false);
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
      if ((id === 'jump' || id === 'attack') && e.detail === 0) play(id);
    });
    root.addEventListener('pointerdown', e => {
      const action = e.target.closest('.dojo-jump');
      if (action) {
        e.preventDefault();
        play(action.dataset.coach);
      }
    });
    const options = { signal: controller.signal };
    window.addEventListener('blur', pause, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
    document.addEventListener('keydown', e => {
      if (!running || watch || !['Space','ArrowUp','KeyW','KeyJ'].includes(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (!e.repeat) play(e.code === 'KeyJ' ? 'attack' : 'jump');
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
  window.BossDojo = { valid, capture, tip, guide, open };
})();

// 操作训练用第一段风车草原。只持有本轮的按键与勋章，不接入正式冒险或学习记录。
(() => {
  'use strict';
  const tasks = { move: '移动', jump: '跳跃', attack: '攻击', combo: '跳攻' };
  const keys = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyJ: 'attack',
  };
  function open({ modal, art, picture, sound, reduced, controls, back, mount, svg, controlBar }) {
    const session = new AbortController();
    const options = { signal: session.signal };
    const learned = new Set();
    let world, assets, lesson, stars, praiseTimer;
    let keyboard = !matchMedia('(any-pointer: coarse)').matches;
    const button = (name, label, gold = false) =>
      '<button class="btn small' + (gold ? ' gold' : '') + '" data-yard="' + name + '">' + label + '</button>';
    modal(
      '操作训练场',
      art('field', 'yard-sky') +
        '<canvas class="practice-world" aria-label="练习向右走、跳过缺口、击退小怪，找到宝箱"></canvas>' +
        '<div class="yard-tasks">' + Object.entries(tasks).map(([key, label]) =>
          '<span class="yard-task" data-task="' + key + '"><i>' + svg('check') + '</i>' + label + '</span>'
        ).join('') + '</div>' +
        '<div class="yard-tools">' + button('restart', '重来') + button('exit', '退出') + '</div>' +
        '<div class="yard-tip" role="status">' + art('jump') + '<span>小芽准备中…</span></div>' +
        controlBar() + '<div class="yard-cover" hidden></div>',
      leave, 'practice-yard', 'practice-yard',
    );
    const root = document.querySelector('.sheet.practice-yard');
    const find = selector => root.querySelector(selector);
    // 保留通用弹窗的 Esc 返回逻辑，手指用带文字的退出键。
    find('[data-do="close"]').remove();
    find('h2').innerHTML = '<span>操作训练场</span>' + art('heart') + '不扣心';
    const canvas = find('.practice-world');
    const sky = find('.yard-sky');
    const tip = find('.yard-tip span');
    const cover = find('.yard-cover');
    root.dataset.phase = 'loading';
    find('[data-yard="restart"]').disabled = true;
    const pad = mount(root, press, fraction => {
      if (playing()) world.walkTo(fraction);
    });

    function playing() {
      return root.dataset.phase === 'play';
    }
    function leave() {
      if (session.signal.aborted) return;
      session.abort();
      clearTimeout(praiseTimer);
      pad.destroy();
      world?.destroy();
      back();
    }
    function coach() {
      if (!playing()) return;
      const combo = keyboard ? '按住 J，再按空格跳！'
        : controls.large ? '按住红键，滑到黄键跳！' : '按住红键，再点黄键跳！';
      const jump = keyboard ? '按空格跳' : '点黄键跳';
      if (lesson === 'rescue') tip.textContent = '小云朵接住你啦，' + jump + '！';
      else if (!learned.has('move')) tip.textContent = '按住 → 向右走！';
      else if (lesson === 'right' && !learned.has('jump')) tip.textContent = '往右走，靠近草地边！';
      else if (lesson === 'jump') tip.textContent = learned.has('jump') && !learned.has('combo')
        ? combo : '快到边啦，' + jump + '！';
      else if (lesson === 'attack' && !learned.has('attack')) {
        tip.textContent = keyboard ? '按住 J 连续攻击！' : '按住红键连续攻击！';
      } else if (!learned.has('combo')) tip.textContent = combo;
      else tip.textContent = '跳攻成功！往右找宝箱吧！';
    }
    function complete(key) {
      if (learned.has(key)) return;
      learned.add(key);
      const icon = find('[data-task="' + key + '"]');
      icon.classList.add('done');
      icon.setAttribute('aria-label', tasks[key] + '已完成');
      coach();
    }
    function press(code, down, fromKeyboard) {
      if (!playing()) return;
      if (down && keyboard !== fromKeyboard) {
        keyboard = fromKeyboard;
        coach();
      }
      world.key(code, down);
      if (down && code === 'attack') complete('attack');
      if (down && (code === 'left' || code === 'right')) complete('move');
    }
    function showCard(title, text) {
      cover.innerHTML = '<div class="paper yard-card"><h3>' + title + '</h3><p>' + text +
        '</p><div class="row"></div></div>';
      const row = find('.yard-card .row');
      row.append(find('[data-yard="exit"]'));
      if (root.dataset.phase === 'paused') row.insertAdjacentHTML('beforeend', button('resume', '继续练习', true));
      else {
        const restart = find('[data-yard="restart"]');
        restart.textContent = '再练一次';
        restart.classList.add('gold');
        row.append(restart);
      }
      cover.hidden = false;
      find('.control-bar').inert = true;
      root.focus({ preventScroll: true });
    }
    function hideCard() {
      const restart = find('[data-yard="restart"]');
      restart.textContent = '重来';
      restart.classList.remove('gold');
      find('.yard-tools').append(restart, find('[data-yard="exit"]'));
      cover.hidden = true;
      cover.innerHTML = '';
      find('.control-bar').inert = false;
      root.focus({ preventScroll: true });
    }
    function pause() {
      if (!playing()) return;
      root.dataset.phase = 'paused';
      pad.reset();
      world.pause(true);
      showCard('休息一下', '六六，准备好了再继续吧。');
    }
    function finish() {
      root.dataset.phase = 'finish';
      pad.reset();
      showCard(art('chest') + '六六，找到宝箱啦！',
        '练习星星 ' + stars + ' / 5　·　完成动作 ' + learned.size + ' / 4');
      find('.yard-card').classList.add('yard-finish');
    }
    function start() {
      if (!assets) return;
      pad.reset();
      clearTimeout(praiseTimer);
      world?.destroy();
      hideCard();
      stars = 0;
      lesson = 'right';
      learned.clear();
      root.querySelectorAll('.yard-task').forEach(el => {
        el.classList.remove('done');
        el.removeAttribute('aria-label');
      });
      const wand = find('[data-do="attack"] img');
      if (wand) wand.src = assets.gear0.src;
      root.dataset.phase = 'play';
      find('[data-yard="restart"]').disabled = false;
      coach();
      world = window.createField(canvas, {
        island: 1, stage: 1, kid: true, tutorial: true, training: true, reduced, assets,
        controls: { ...controls, autoAttack: false },
        bunnyIdle: assets.bunnyIdle, bunnyJump: assets.bunnyJump,
        combat: { gear: 0, hp: 3, defeated: [], picked: Array(5).fill(-1) }, owned: [0], tier: 0,
        scroll: fraction => { sky.style.objectPosition = fraction * 100 + '% center'; },
        sound: name => sound.play(name),
        coach(step) { lesson = step; coach(); },
        pickup() { stars++; },
        combatChange(type, state) {
          if (wand && type === 'pickup') wand.src = assets['gear' + state.gear].src;
        },
        onJump(attacking) {
          complete('jump');
          if (attacking) complete('combo');
          // 离开平台后引导仍会短暂保留上一块地面的提示，别在空中催孩子再跳。
          tip.textContent = attacking ? '跳攻成功，真棒！' : '空中再按' + (keyboard ? '空格' : '黄键') + '，还能跳！';
          clearTimeout(praiseTimer);
          praiseTimer = setTimeout(coach, 880);
        },
        gate: finish,
      });
      if (document.hidden) pause();
    }
    root.addEventListener('click', event => {
      const command = event.target.closest('[data-yard]')?.dataset.yard;
      if (command === 'exit') leave();
      if (command === 'restart') start();
      if (command === 'resume' && root.dataset.phase === 'paused') {
        hideCard();
        root.dataset.phase = 'play';
        coach();
        world.pause(false);
      }
    }, options);
    function key(event) {
      const code = keys[event.code];
      if (!playing() || !code) return;
      if (event.type === 'keydown' && (event.altKey || event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      if (event.repeat) return;
      pad.keyboard(event.code, code, event.type === 'keydown');
    }
    document.addEventListener('keydown', key, options);
    document.addEventListener('keyup', key, options);
    window.addEventListener('blur', pause, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
    const list = ['idle', 'run', 'jump', 'fly', 'ground', 'meadow', 'cloud', 'star', 'chest', 'gem',
      'heart', 'isle', 'bunnyIdle', 'bunnyJump', ...window.Charms.assets, ...window.SproutMotion.assets];
    const aliases = { idle: 'kididle', run: 'kidrun', jump: 'kidjump', fly: 'kidfly',
      isle: 'isle1', bunnyIdle: 'idle', bunnyJump: 'jump' };
    Promise.all(list.map(async key => [key, await picture(aliases[key] || key)]))
      .then(entries => {
        if (!root.isConnected || session.signal.aborted) return;
        assets = Object.fromEntries(entries);
        start();
      })
      .catch(() => {
        if (!root.isConnected) return;
        root.dataset.phase = 'error';
        tip.textContent = '小芽还没准备好，请退出后再试。';
      });
  }
  window.SproutPractice = { open };
})();

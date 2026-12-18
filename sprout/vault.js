// 暂停原来的平台世界，以独立的小场景承载隐藏路线和星光魔法。
(() => {
  'use strict';
  const X = window.Expedition;
  function open({
    modal,
    art,
    svg,
    sound,
    study,
    speak,
    celebrate,
    id,
    level,
    boss,
    wave,
    nova,
    actor,
    back,
    goAtlas,
    stage,
    complete,
    guide,
    fromAtlas,
  }) {
    const site = X.secrets[id - 1];
    const replay = stage === 3;
    const earned = window.SproutAtlas.reward(site.prize);
    let i = nova || replay ? 0 : stage,
      answered = false;
    const title = nova ? '星光魔法' : site.name;
    const mode = nova ? 'nova' : 'secret';
    const enemy = ['squirrel', 'bee', 'crab', 'frog', 'turtle', 'mushroom', 'snowman', 'ghost', 'robot'][id - 1];
    const leader = ['rex', 'drake', 'griffin'][(level - 1 + wave) % 3];
    const sky = nova ? 'night' : window.SproutWorlds.sky(id, 3, false);
    const goals = nova
      ? boss
        ? '驱散小怪，回 1 颗心，获得 5 秒保护'
        : '驱散这段路上的小怪'
      : '点亮三座小岛，打开宝箱';
    function round() {
      answered = false;
      const a = Math.min(9, Math.max(2, id + 1)),
        b = Math.min(9, 3 + ((level - 1) % 3) + wave + Math.floor(id / 3));
      const q = nova ? Lessons.make(a, b, 'array') : X.question(id, i);
      if (nova) q.prompt = '每排 ' + a + ' 只小怪，' + b + ' 排共有几只？';
      const array = q.kind === 'array';
      const scene = array
        ? '<div class="vault-grid" style="--cols:' +
          q.a +
          ';--rows:' +
          q.b +
          ';--big:' +
          Math.max(q.a, q.b) +
          '">' +
          Array.from(
            { length: q.a * q.b },
            (_, idx) =>
              '<i style="--r:' +
              Math.floor(idx / q.a) +
              ';--stripe:' +
              (Math.floor(idx / q.a) % 2) +
              '">' +
              art(nova ? enemy : 'star') +
              '</i>',
          ).join('') +
          '</div>'
        : '<div class="vault-formula">' + q.equation.replace('□', '<b>?</b>') + '</div>';
      const route = nova
        ? art(boss ? leader : enemy, 'conjurer')
        : '<div class="vault-route">' +
          [0, 1, 2]
            .map(
              (k) =>
                '<div class="v-stop ' +
                (k < i ? 'v-done' : k === i ? 'here' : '') +
                '">' +
                art('isle' + (((id - 1 + k * 3) % 9) + 1), 'vault-isle') +
                art(k === i ? actor : k === 2 ? 'chest' : 'gem', 'traveler') +
                '</div>',
            )
            .join('') +
          '</div>';
      modal(
        title,
        art(sky, 'vault-sky') +
          '<div class="vault-frame"><section class="vault-path"><h3>' +
          title +
          '</h3>' +
          '<span>' +
          (nova ? '时间暂停中' : i + 1 + ' / 3　' + q.intro) +
          '</span>' +
          route +
          '<p>' +
          goals +
          '</p></section>' +
          '<section class="vault-puzzle"><div class="vault-talk">' +
          q.prompt +
          '<button data-hear aria-label="听题">' +
          svg('sound') +
          '</button></div>' +
          scene +
          '<div class="vault-hint" role="status">' +
          (array ? q.equation.replace('□', '?') : '选出问号里的数字') +
          '</div>' +
          '<div class="vault-buttons">' +
          q.options
            .map(
              (v, n) =>
                '<button class="choice" data-solve="' + n + '"><small>' + (n + 1) + '</small>' + v + '</button>',
            )
            .join('') +
          '</div></section></div>',
        back,
        'vault ' + mode,
        mode,
      );
      const el = document.querySelector('.sheet.vault');
      el.dataset.active = 'true';
      guide?.(el, nova ? { ...q, special: 'nova' } : q, () => {
        if (!answered) el.querySelector('[data-solve="' + q.options.indexOf(q.answer) + '"]')?.click();
      });
      study.touch();
      const voice = () => q.prompt + (array ? '' : q.equation.replace('□', '几'));
      speak(voice());
      el.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-hear]')) return speak(voice(), true);
        const pick = ev.target.closest('[data-solve]');
        if (answered || !pick || pick.disabled) return;
        const text = el.querySelector('.vault-hint');
        if (q.options[+pick.dataset.solve] !== q.answer) {
          pick.disabled = true;
          sound.play('retry');
          text.textContent = array
            ? '先数一排，每一排都有 ' +
              q.a +
              ' ' +
              (nova ? '只' : '颗') +
              '。' +
              q.b +
              ' 排，试试 ' +
              q.a +
              ' × ' +
              q.b +
              '。'
            : q.hint;
          el.classList.add('v-help');
          speak(text.textContent);
          return;
        }
        answered = true;
        study.tick();
        el.dataset.active = 'false';
        el.querySelector('.pet-call')?.remove();
        const last = nova || i === 2;
        const line = Lessons.rhyme(q.a, q.b);
        text.textContent = q.a + ' × ' + q.b + ' = ' + q.a * q.b + '　' + line;
        el.classList.add('v-solved');
        el.classList.remove('v-help');
        const call = el.querySelector('.vault-buttons');
        call.innerHTML =
          '<button class="btn gold" data-next>' +
          (last ? (nova ? '继续战斗' : fromAtlas ? '回到图鉴' : '回到冒险') : '下一座小岛 ›') +
          '</button>';
        call.querySelector('[data-next]').onclick = last
          ? back
          : () => {
              i++;
              round();
            };
        if (last && !nova) {
          el.querySelector('.vault-path p').textContent =
            (replay ? '已收藏 · ' : '金币 +' + site.gold + ' · ') + earned;
          el.querySelector('.here .traveler').outerHTML = art('chest', 'traveler');
          call.insertAdjacentHTML('afterbegin', '<button class="btn" data-prize>看奖励</button>');
          call.querySelector('[data-prize]').onclick = goAtlas;
        }
        if (nova) {
          el.querySelector('.vault-path span').textContent = '星光闪耀！';
          el.querySelector('.vault-grid').innerHTML = art('star', 'mega-star');
        }
        if (!replay || nova) complete(i + 1);
        sound.play(last ? 'unlock' : 'correct');
        speak(line);
        celebrate(last ? 54 : 16);
      });
    }
    round();
  }
  window.SproutVault = { open };
})();

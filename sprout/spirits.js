// 灵宠随关卡进度解锁，旧存档直接读取已有星章，不另存一份名单。
(() => {
  'use strict';
  function list(data, src) {
    const levels = data.levels || {};
    const cleared = data.kingdom?.cleared || 0;
    // 卡片可以在条件与关卡号之间换行。食堂与无障碍标签仍用完整句子。
    const requirement = (rule, goal) => ({ rule, goal, how: rule + (rule === '通关' ? '' : ' ') + goal });
    const guardian = (id, name, n) => ({
      id, name, src: src(id), open: levels[n] > 0, ...requirement('通关','第 ' + n + ' 关'),
    });
    const royal = (id, name, n) => ({
      id, name, get src() { return window.SproutRoyals.icon(id); }, open: cleared >= n - 9, ...requirement('通关进阶','×' + n),
    });
    return [
      { id: 'prince', name: '小龙王子', src: window.SpiritArt.prince(), open: true, how: '初始免费' },
      { id: 'jr', name: '酷霸之子', src: src('jr'), open: true, how: '初始免费' },
      guardian('rex', '熔岩龙王', 1),
      // 保留旧角色标识，让天凤沿用玩家的随行选择、默契和故事记录。
      guardian('drake', '寒冰天凤', 2),
      guardian('griffin', '金羽狮鹫', 3),
      royal('king', '日耀狮王', 13),
      royal('cub', '小星王子', 19),
    ];
  }

  const paw = '<svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor"><ellipse cx="10" cy="20" rx="5" ry="7" transform="rotate(-25 10 20)"/><ellipse cx="19" cy="11" rx="5" ry="7"/><ellipse cx="31" cy="11" rx="5" ry="7" transform="rotate(12 31 11)"/><ellipse cx="39" cy="21" rx="5" ry="7" transform="rotate(20 39 21)"/><path d="M12 31Q24 10 36 31C44 44 30 44 25 41C20 43 4 46 12 31Z"/></svg>';
  const chat = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M24 4C-1 4-2 29 10 34L7 44L20 38C50 41 53 4 24 4Z"/><path stroke="white" stroke-width="5.2" stroke-linecap="round" d="M14 21h.1m9 0h.1m9 0h.1"/></svg>';
  const friends = window.SproutCompanions, bank = window.SproutPetLines, voice = window.SproutPetSound;
  function open(data, src, currentId, options) {
    const { modal, art, svg, back, choose, save, audio, sound, joining } = options;
    const pets = list(data, src);
    const active = pets.find(p => p.id === currentId && p.open);
    const featured = active || pets[0], id = featured.id;
    const cafe = window.SproutCafe, last = data.cafe.last?.[id];
    // 只让亲自收过桃子的伙伴提起那一篮，第一次进乐园的旧档应当正常打招呼。
    const orchard = !last && data.post?.orchard?.pet===id;
    const invitation = orchard ? '我收了 12 个桃子！试试分 12 颗糖？' : last ? (last.kind==='candy'
      ? '上次每盘 '+last.each+' 颗糖。来算算 '+last.groups+' 盘莓果！'
      : '上次拿了 '+last.each*last.groups+' 颗莓果。来平分这么多糖！') : '';
    const portrait = (p, cls) => '<img src="' + p.src + '" alt="" class="' + cls + '" draggable="false">';
    const tiles = pets.map(p => {
      const here = p === active;
      const label = here ? '陪伴中' : p.open ? '带上我' : '<b>'+p.rule+'</b><b>'+p.goal+'</b>';
      const badge = here ? svg('check') : p.open ? '' : svg('lock');
      return '<button type="button" class="spirit-tile" data-spirit="' + p.id + '" ' +
        (p.open ? 'aria-pressed="' + here + '"' : 'disabled aria-label="'+p.name+'，'+p.how+'解锁"') + '>' +
        portrait(p, 'spirit-face') + (p.open ? cafe.badge(data,p.id) : '') + '<strong>' + p.name + '</strong>' +
        '<span>' + badge + label + '</span></button>';
    }).join('');
    const phoenix = id === 'drake';
    const palm = phoenix
      ? '<svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor"><path d="M13 24V9a3 3 0 0 1 6 0v12h1V5a3 3 0 0 1 6 0v16h1V7a3 3 0 0 1 6 0v15h1V12a3 3 0 0 1 6 0v17a15 15 0 0 1-28 8L4 24c-2-4 3-7 6-3l3 4Z"/></svg>'
      : paw;
    const call = active ? '<button type="button" data-spirit="">让' + (phoenix ? '她' : '它') + '休息</button>'
      : '<button type="button" data-join>带上它</button>';
    const coach = window.SproutPetCoach;
    const html = `
      <button type="button" class="pet-volume" data-play="voice"></button>
      <div class="spirit-body">
        <section class="spirit-stage">
          ${art('night','spirit-sky')}
          <div class="spirit-scene">
            <div class="spirit-glow"></div>
            <i></i><i></i><i></i><i></i>
            ${art('cloud', 'spirit-cloud')}
            <button type="button" class="spirit-star" data-play="pet" aria-label="摸摸${featured.name}的头">
              <canvas width="480" height="420"></canvas>
              ${cafe.badge(data,id)}
              <span class="paw-target${phoenix ? ' phoenix-palm' : ''}" hidden>${palm}</span>
            </button>
            <div class="pet-sparks" aria-hidden="true"></div>
          </div>
          <div class="spirit-caption">
            <h3>${featured.name}${coach ? coach.badge(data,id) : ''}</h3>
            <button type="button" class="pet-bond" data-play="record"></button>
            <button type="button" class="pet-bubble" data-play="repeat" aria-label="再听一遍">
              <span role="status"></span>${svg('sound')}
            </button>
          </div>
          <div class="pet-actions">
            <button type="button" data-play="pat">${art('heart')}摸摸头</button>
            <button type="button" data-play="high">${palm}击个掌</button>
            <button type="button" data-play="chat">${chat}聊一聊</button>
          </div>
          <div class="pet-replies" hidden></div>
          <div class="pet-record" hidden></div>
        </section>
        <section class="spirit-pack">
          <div class="spirit-heading">冒险伙伴 <span>已解锁 ${pets.filter(p => p.open).length} / ${pets.length}</span>${call}</div>
          <div class="spirit-tiles">${tiles}</div>
        </section>
      </div>
      <div class="spirit-footer">
        ${invitation ? '<button type="button" data-play="invite">'+portrait(featured,'spirit-host')+'<span>'+invitation+'</span>'+svg('right')+'</button>'
          : '<p class="spirit-note">聊天、讲解免费。<span>代答或开饭花 <b>'+art('star')+' 3 颗星</b>。</span></p>'}
        ${coach && options.coach ? '<button type="button" data-play="coach">'+art('bulb')+'当小老师'+svg('right')+'</button>' : ''}
        <button type="button" data-play="cafe">${cafe.snack('berry')} 星芽小食堂 ${svg('right')}</button>
      </div>`;
    modal('灵宠乐园',html,back,'spirits','spirits');
    const root = document.querySelector('.sheet.spirits');
    const find = sel => root.querySelector(sel);
    const stage = find('.spirit-stage'), replies = find('.pet-replies'), actions = find('.pet-actions');
    const sprite = find('.spirit-star'), record = find('.pet-record'), bond = find('.pet-bond');
    const m = () => data.petBonds[id] || {};
    let key, mood, since = 0, waiting = false, patCount = 0, lastPat = -1e4;
    const enabled = () => data.petVoice && !data.muted;
    function volume() {
      const v = find('.pet-volume');
      v.innerHTML = svg(enabled() ? 'sound' : 'mute') + (data.muted ? '已静音' : '伙伴声音');
      v.setAttribute('aria-pressed',String(enabled()));
      v.setAttribute('aria-label',data.muted ? '游戏已静音，回首页打开声音' : '伙伴声音');
      find('.pet-bubble').classList.toggle('silent',!enabled());
    }
    function updateBond() {
      const n = friends.count(m());
      stage.classList.toggle('best-friends',n === 4);
      bond.innerHTML = [1,2,3,4].map(i=>art('heart',i<=n?'lit':'dim')).join('') + '<b>' + (n===4?'好搭档':'默契') + '</b>';
      bond.setAttribute('aria-label','查看默契记录，已点亮 '+n+' 颗心，共 4 颗');
    }
    function mark(task,reply) {
      const n = friends.count(m());
      friends.remember(data,id,task,reply);
      updateBond();
      if (n < friends.count(m())) {
        if (n === 3) sound('unlock');
        else if (task !== 'high') sound('starlight');
        if (!data.reduced) bond.querySelectorAll('img')[n].animate?.(
          [{transform:'scale(.45)'},{transform:'scale(1.55)'},{transform:'none'}],{duration:470});
      }
      save();
    }
    function speak(action,pose) {
      key = action;
      mood = pose;
      since = performance.now();
      find('.pet-bubble span').textContent = friends.text(id,key);
      friends.play(data,id,key);
    }
    function repeat() {
      since = performance.now();
      friends.play(data,id,key);
    }
    function sparks(kind) {
      if (data.reduced) return;
      const holder = find('.pet-sparks');
      holder.replaceChildren();
      for (let i=0;i<9;i++) {
        const img = document.createElement('img');
        img.src = src(i%3 ? kind : 'star');
        img.style.cssText = '--angle:'+ (i*40+5)+'deg;--delay:'+i%3*.055+'s';
        holder.append(img);
      }
    }
    function controls(high = false) {
      waiting = high;
      find('.paw-target').hidden = !high;
      sprite.setAttribute('aria-label',high?'和'+featured.name+'击掌':'摸摸'+featured.name+'的头');
      stage.classList.toggle('high-five',high);
      actions.hidden = false;
      replies.hidden = true;
      record.hidden = true;
      for (const el of [actions,sprite,bond,find('.pet-bubble')]) el.inert = false;
      find('[data-play=high]').lastChild.textContent = high?'拍一下':'击个掌';
    }
    function pat() {
      if (performance.now()-lastPat<320) return;
      lastPat = performance.now();
      controls();
      mark('pat');
      speak(++patCount%2 ? 'pat' : 'pat2','pat');
      sparks('heart');
    }
    function high() {
      controls();
      mark('high');
      speak('high','cheer');
      sparks('star');
      sound('petHigh',{id});
    }
    function ask(second) {
      controls();
      actions.hidden = true;
      replies.hidden = false;
      const suffix = second?'2':'';
      const options = bank[id]['choices'+suffix];
      const old = m()['story'+suffix];
      replies.innerHTML = options.map((v,i) => '<button type="button" data-reply="'+(i?'b':'a')+'" ' +
        (old === (i?'b':'a') ? 'aria-label="'+v+'，上次选了这个"' : '')+'>'+v+'</button>').join('')+
        '<button type="button" data-play="done" aria-label="先不聊了">'+svg('close')+'</button>';
      replies.dataset.story = suffix;
      speak('ask'+suffix,'talk');
      replies.firstElementChild.focus({preventScroll:true});
    }
    function diary() {
      controls();
      voice.stop();
      for (const el of [actions,sprite,bond,find('.pet-bubble')]) el.inert = true;
      const task = (flag,title,button) => '<button type="button" data-play="'+button+'"><span>' +
        art('heart',flag?'lit':'dim') + title + '</span>' + svg('right') + '</button>';
      const story = (key,group) => m()[key] ? bank[id][group][m()[key]==='a'?0:1] : '还没选';
      record.innerHTML = '<b>和'+featured.name+'的默契</b><button type="button" data-play="done" aria-label="收起记录">'+svg('close')+'</button>'+
        '<div>'+task(m().pat,'摸摸头','pat')+task(m().high,'击个掌','high')+
        task(m().story,'故事一 · '+story('story','choices'),'story')+task(m().story2,'故事二 · '+story('story2','choices2'),'story2')+
        '</div><small>'+(friends.count(m())===4?'星光已点亮！冒险时会围着我转。':'集齐四颗心，冒险时会有星光围着我转！')+'</small>';
      record.hidden = false;
      record.querySelector('button').focus({preventScroll:true});
    }
    function click(e) {
      const el=e.target.closest('button');
      if (!el || el.disabled || !root.isConnected) return;
      if (el.hasAttribute('data-spirit') || el.hasAttribute('data-join')) {
        if (el.dataset.spirit === active?.id && active) return pat();
        return choose(el.dataset.spirit ?? featured.id);
      }
      if (el.dataset.reply && !replies.hidden) {
        const suffix = replies.dataset.story;
        mark('story'+suffix,el.dataset.reply);
        controls();
        speak(el.dataset.reply+suffix,'cheer');
        sparks('star');
        find('[data-play=chat]').focus({preventScroll:true});
        return;
      }
      const action = el.dataset.play;
      const fromDiary = record.contains(el);
      if (fromDiary) controls();
      switch(action) {
        case 'coach':
          voice.stop();
          return options.coach?.(featured, () => {
            open(data, src, currentId, { ...options, joining:false });
            document.querySelector('[data-play=coach]')?.focus({preventScroll:true});
          });
        case 'invite': case 'cafe':
          voice.stop();
          return cafe.open(data, pets, featured.id, options, () => {
            open(data, src, currentId, { ...options, joining:false });
            document.querySelector('[data-play='+action+']')?.focus({preventScroll:true});
          }, action==='invite' && (orchard?'orchard':'meal'));
        case 'pet': if (waiting) high(); else if (!replies.hidden) repeat(); else pat(); break;
        case 'pat': pat(); break;
        case 'high':
          if (waiting) return high();
          controls(true);
          speak('ready','high');
          sprite.focus({preventScroll:true});
          break;
        case 'chat': ask(m().next === 2); break;
        case 'story': case 'story2': ask(action==='story2'); break;
        case 'record': diary(); break;
        case 'done':
          controls(); speak('greet','greet');
          (fromDiary ? bond : find('[data-play=chat]')).focus({preventScroll:true});
          break;
        case 'repeat': repeat(); break;
        case 'voice':
          audio(); volume();
          if (enabled() && record.hidden) repeat();
          break;
      }
      if (fromDiary && action==='pat') find('[data-play=pat]').focus({preventScroll:true});
    }
    root.addEventListener('click',click);
    root.addEventListener('keydown',event=>{
      if(event.key !== 'Escape' || (!waiting && replies.hidden && record.hidden)) return;
      event.preventDefault();
      event.stopPropagation();
      const focus = !record.hidden ? bond : find(waiting?'[data-play=high]':'[data-play=chat]');
      voice.stop();
      controls();
      speak('greet','greet');
      focus.focus({preventScroll:true});
    });
    // 一次拖动只认作一次摸头。不会把移动手势变成一串声音。
    let finger, lean = 0;
    sprite.addEventListener('pointerdown',e=>{
      if (e.button || waiting || !replies.hidden || finger) return;
      finger = {id:e.pointerId,x:e.clientX};
      sprite.setPointerCapture(e.pointerId);
    });
    sprite.addEventListener('pointermove',e=>{
      if (finger?.id!==e.pointerId) return;
      const diff = e.clientX-finger.x;
      lean = Math.max(-1,Math.min(1,diff/36));
      if (!finger.played && Math.abs(diff)>10) {finger.played = true; pat();}
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) sprite.addEventListener(event,e=>{
      if (finger?.id!==e.pointerId) return;
      if (finger.played) lastPat=performance.now();
      finger=null;
      lean=0;
    });
    volume();
    updateBond();
    if (active) speak(joining?'join':'greet','greet');
    else {
      key = 'greet';
      find('.pet-bubble span').textContent = friends.text(id,key);
    }
    const canvas = sprite.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    // 根据各自的脚底、翅尖和王冠留出表演空间，缩放后仍踩在云上。
    const [width,center] = {
      prince:[326,225], jr:[344,225], rex:[348,219], drake:[348,215],
      griffin:[366,215], king:[362,222], cub:[362,222],
    }[id];
    img.onload = () => {
      let last = -1e4;
      const start = performance.now();
      function frame(now) {
        if (!canvas.isConnected) return;
        requestAnimationFrame(frame);
        if (now-last < (data.reduced ? 140 : 1000/40) || document.hidden) return;
        last = now;
        const age = Math.max(0,(now-since)/1000);
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,480,420);
        const pivot = id === 'jr' ? 220 : 240;
        ctx.translate(pivot,382);
        if (!data.reduced) ctx.rotate(lean*.105);
        ctx.translate(240-pivot,center-382);
        window.SproutPetFace.draw(ctx,img,id,width,{
          time:(now-start)/1000, age, action:key, reduced:data.reduced,
          mood:waiting ? 'high' : age<1.5 ? mood : voice.playing(id) ? 'talk' : 'idle',
          mouth:voice.mouth(id), accent:voice.accent(id),
        });
      }
      frame(performance.now());
    };
    img.src = featured.src;
  }
  window.SproutSpirits = { list, open };
})();

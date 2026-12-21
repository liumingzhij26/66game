// 伙伴的记忆和学习进度分开。每只记住两次故事里的选择、摸头及击掌，重玩只会改选项。
window.SproutCompanions = (() => {
  'use strict';
  const lines = window.SproutPetLines;
  const voice = window.SproutPetSound;
  const valid = id => !!lines[id]?.choices;
  function memories(raw) {
    const result = {};
    for (const id of Object.keys(lines).filter(valid)) {
      const m = raw?.[id];
      if (m) result[id] = {
        pat:m.pat === true, high:m.high === true,
        story:['a','b'].includes(m.story) ? m.story : '',
        story2:['a','b'].includes(m.story2) ? m.story2 : '',
        next:m.next === 2 ? 2 : 1,
      };
    }
    return result;
  }
  function count(m) {
    return +!!m?.pat + +!!m?.high + +!!m?.story + +!!m?.story2;
  }
  function remember(data,id,key,value) {
    if (!valid(id)) return;
    const m = data.petBonds[id] ||= {};
    if (key === 'pat' || key === 'high') m[key] = true;
    else if ((key === 'story' || key === 'story2') && ['a','b'].includes(value)) {
      m[key] = value;
      m.next = key === 'story' ? 2 : 1;
    }
  }
  const text = (id,key) => lines[id]?.[key] || lines.common[key];
  function play(data,id,key) {
    if (!valid(id) || !data.petVoice || data.muted || document.hidden || window.SproutNarrator.busy()) return;
    if (window.SproutPetVoices?.clips?.[id + '.' + key] || window.SproutJrVoices?.clips?.[id + '.' + key] ||
        window.SproutPetVoices?.clips?.['common.' + key]) {
      voice.play(id,key);
    } else {
      const phrase = text(id, key);
      if (phrase) window.SproutNarrator.say(phrase, 'bright', () => {});
    }
  }
  // 只有在人与伙伴互动或自然的停顿处开口。单句不排队，不能等到下一道题才说上一句。
  function follow(root,{ active, data, ready, touch }) {
    const target = document.createElement('button');
    target.className = 'pet-target';
    target.type = 'button';
    target.hidden = true;
    target.setAttribute('aria-keyshortcuts','H');
    target.setAttribute('aria-label','和随行灵宠打招呼，快捷键 H');
    const bubble = document.createElement('div');
    const arena = root.classList.contains('arena');
    bubble.className = 'pet-caption';
    bubble.setAttribute('role','status');
    bubble.hidden = true;
    root.querySelector('#world').after(target,bubble);
    let next = 0, until = 0, begin = 0, lastTap = 0, taps = 0, call = '', id = '';
    let lastPos = '', width = 0, height = 0, captionWidth = 0, badgePet, badgeSpent;
    function resize() {
      width = root.clientWidth;
      height = root.clientHeight;
      lastPos = '';
      captionWidth = 0;
    }
    resize();
    const observer = window.ResizeObserver && new ResizeObserver(resize);
    observer?.observe(root);
    if (!observer) window.addEventListener('resize',resize);
    function hush() {
      until = 0;
      bubble.hidden = true;
      voice.stop();
    }
    function say(key, manual = false) {
      const who = active();
      const now = performance.now();
      if (!valid(who) || !ready() || document.hidden || window.SproutNarrator.busy()) return;
      if (!manual && (now < next || voice.playing())) return;
      if (manual && lastTap && now - lastTap < 360) return;
      if (manual) {
        touch();
        lastTap = now;
        key = ++taps % 2 ? 'tap' : 'tap2';
      }
      const phrase = text(who,key);
      if (!phrase) return;
      call = key;
      id = who;
      next = now + 9500;
      begin = now;
      until = now + Math.max(2300, phrase.length * 220);
      bubble.textContent = phrase;
      captionWidth = 0;
      bubble.style.visibility = 'hidden';
      bubble.hidden = false;
      bubble.classList.toggle('called', manual);
      play(data,who,key);
    }
    target.addEventListener('click',() => say('',true));
    function pose(who,x,y,size) {
      const show = valid(who) && who === active() && ready();
      if (!show) {
        if (!target.hidden) target.hidden = true;
        if (!bubble.hidden) hush();
        return;
      }
      if (target.hidden) target.hidden = false;
      // 暂停时可以更换伙伴或喂食，恢复跑道时更新贴纸，平时不逐帧改动 DOM。
      if (badgePet !== who || badgeSpent !== data.cafe?.spent) {
        badgePet = who;
        badgeSpent = data.cafe?.spent;
        target.innerHTML = window.SproutCafe.badge(data,who);
      }
      const px = Math.round(width*x), py = Math.round(height*y);
      const hit = Math.max(44,Math.round(width*size*1.12));
      const css = 'translate3d('+(px-hit/2)+'px,'+(py-hit/2)+'px,0)';
      if (css !== lastPos) {
        lastPos = css;
        target.style.transform = css;
        target.style.width = target.style.height = hit+'px';
      }
      const now = performance.now();
      const bonded = count(data.petBonds[who]) === 4;
      if (!bubble.hidden && (id !== who || (now > until && !voice.playing()))) bubble.hidden = true;
      if (!bubble.hidden) {
        // 跟在灵宠正上方，靠屏幕边缘时仅移动尖角，不让文字盖住六六的脸。
        if (!captionWidth) captionWidth = bubble.offsetWidth;
        // 首领战的小横屏左侧有独立的武器栏。把气泡让到两侧按钮之间。
        const inset = arena && height < 300 && width > 460 ? Math.round(width*.245) : 7;
        const left = Math.max(inset,Math.min(width-captionWidth-inset,px-captionWidth/2));
        const tip = Math.max(14,Math.min(captionWidth-14,px-left));
        const distance = arena ? Math.min(height*.11, Math.max(width*size*.76,23)) :
          Math.min(height*.16,Math.max(width*size*1.43,40));
        const top = Math.max(height*.31,py-distance-5);
        bubble.style.transform = 'translate3d('+Math.round(left)+'px,calc('+Math.round(top)+'px - 100%),0)';
        bubble.style.setProperty('--tip',Math.round(tip)+'px');
        if (bubble.style.visibility) bubble.style.visibility = '';
      }
      return {bonded, mood:bubble.hidden ? 'idle' : call === 'star' || call === 'cheer' ? 'cheer' : 'talk',
        mouth:bubble.hidden ? 0 : voice.mouth(who),
        action:bubble.hidden ? '' : call,
        accent:bubble.hidden ? 0 : voice.accent(who),
        age:bubble.hidden ? 9 : (now-begin)/1000};
    }
    return {
      pose, say, hush,
      hide() { target.hidden = true; if (!bubble.hidden) hush(); },
      destroy() {
        observer?.disconnect();
        if (!observer) window.removeEventListener('resize',resize);
        target.remove();
        bubble.remove();
        voice.stop();
      },
    };
  }
  return { memories, remember, count, text, play, follow };
})();

// 朗读仅使用本地语音和游戏内的普通话片段。合成童声不需要儿童的声音样本。
window.SproutNarrator = (() => {
  'use strict';
  const profiles = [
    { id:'standard', name:'标准普通话', art:'book', pitch:1, rate:.88, speed:1 },
    { id:'bright', name:'小芽童声', art:'jump', pitch:1.37, rate:.94, speed:1.21 },
    { id:'soft', name:'轻柔童声', art:'idle', pitch:1.22, rate:.79, speed:1.105 },
  ];
  const profile = id => profiles.find(p => p.id === id) || profiles[0];
  const preview = '六六你好，跟小芽一起读，三四十二！';
  const { clips, src } = window.SproutMandarin;
  const isChild = v => /童声|儿童|孩子|小孩|child|kid|junior|boy|girl/i.test(v.name);
  let serial = 0, reading, buffer, player, timer, pending = false;
  function localVoice(style) {
    try {
      const voices = window.speechSynthesis?.getVoices().filter(v =>
        v.localService && /^(zh|cmn)(?:[-_](?:CN|Hans)(?:[-_].*)?)?$/i.test(v.lang));
      if (!voices?.length) return;
      return (style.id !== 'standard' && voices.find(isChild)) ||
        voices.find(v => !isChild(v) && /ting.?ting|婷婷/i.test(v.name)) ||
        voices.find(v => !isChild(v)) || voices[0];
    } catch { return; }
  }
  function stop() {
    ++serial;
    pending = false;
    clearTimeout(timer);
    window.SproutSound.duck(false);
    if (reading) {
      reading.onstart = reading.onerror = reading.onend = null;
      reading = null;
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (player) {
      player.onended = null;
      try { player.stop(); } catch {}
      player = null;
    }
  }
  function clipFor(words) {
    if (Object.prototype.hasOwnProperty.call(clips,words)) return clips[words];
    // 只读题面已有的内容，缺因数和找规律题不能被改成会泄露答案的口算。
    const eq = words.match(/([1-9])\s*×\s*([1-9])\s*=\s*□$/);
    if (eq) return clips[eq[1] + ' × ' + eq[2] + ' = □'];
    const chant = words.replace(/^六六，答对啦！/, '').split('。')[0];
    if (Object.prototype.hasOwnProperty.call(clips,chant)) return clips[chant];
    for (const start of ['欢迎你，六六！','六六，闯关成功！','再想一想。'])
      if (words.startsWith(start)) return clips[start];
  }
  async function load(ctx) {
    let bytes;
    if (src.startsWith('data:')) {
      const raw = atob(src.slice(src.indexOf(',')+1));
      const data = new Uint8Array(raw.length);
      for (let i=0; i<raw.length; i++) data[i] = raw.charCodeAt(i);
      bytes = data.buffer;
    } else {
      bytes = await (await fetch(src)).arrayBuffer();
    }
    // 手机只在第一次需要内置声音时解码。保留原采样率可避免多占约 22 MB 内存。
    let decoder = ctx;
    try { decoder = new OfflineAudioContext(1,1,22050); } catch {}
    return new Promise((resolve, reject) => decoder.decodeAudioData(bytes,resolve,reject));
  }
  async function playClip(clip, style, token, failed) {
    try {
      const ctx = window.SproutSound.context();
      if (!ctx || !clip) return failed();
      pending = true;
      if (!buffer) buffer = load(ctx).catch(err => {buffer = null; throw err;});
      const sound = await buffer;
      if (token !== serial || document.hidden) return;
      const node = ctx.createBufferSource();
      node.buffer = sound;
      node.playbackRate.value = style.speed;
      node.connect(ctx.destination);
      node.onended = () => {
        if (player === node) { player = null; window.SproutSound.duck(false); }
      };
      node.start(0,clip[0],clip[1]);
      player = node;
      window.SproutSound.duck(true);
    } catch {
      if (token === serial) failed();
    } finally {
      if (token === serial) pending = false;
    }
  }
  function say(words, id, failed) {
    window.SproutPetSound?.stop();
    stop();
    const token = serial;
    const style = profile(id), voice = localVoice(style), clip = clipFor(words);
    const backup = () => {
      if (token !== serial) return;
      clearTimeout(timer);
      window.SproutSound.duck(false);
      if (reading) {
        reading.onerror = reading.onend = reading.onstart = null;
        reading = null;
        try { window.speechSynthesis.cancel(); } catch {}
      }
      playClip(clip,style,token,failed);
    };
    if (!voice || !window.SpeechSynthesisUtterance) return backup();
    try {
      const text = words.replace(/×/g,'乘以').replace(/[=＝]/g,'等于').replace(/□/g,'几')
        .replace(/[+＋]/g,'加').replace(/[−－]/g,'减');
      const u = new SpeechSynthesisUtterance(text);
      reading = u;
      u.lang = 'zh-CN';
      u.voice = voice;
      u.rate = style.rate;
      u.pitch = isChild(voice) ? (style.id === 'bright' ? 1.06 : 1) : style.pitch;
      u.onstart = () => {
        if (reading !== u) return;
        clearTimeout(timer);
        window.SproutSound.duck(true);
      };
      u.onend = () => {
        if (reading === u) { reading = null; clearTimeout(timer); window.SproutSound.duck(false); }
      };
      u.onerror = backup;
      // 有的内置浏览器能列出语音，却一直没有开始播放。
      timer = setTimeout(backup, 2000);
      speechSynthesis.speak(u);
    } catch { backup(); }
  }
  return { profiles, profile, say, stop, preview, busy: () => !!(reading || player || pending) };
})();

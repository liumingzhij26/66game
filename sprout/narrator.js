// 朗读仅使用本地语音和游戏内的普通话片段。合成童声不需要儿童的声音样本。
window.SproutNarrator = (() => {
  'use strict';
  const profiles = [
    { id:'jr', name:'酷霸之子', art:'jr', pitch:1, rate:.88, speed:1 },
    { id:'standard', name:'标准普通话', art:'book', pitch:1, rate:.88, speed:1 },
    { id:'bright', name:'小芽童声', art:'jump', pitch:1.37, rate:.94, speed:1.21 },
    { id:'soft', name:'轻柔童声', art:'idle', pitch:1.22, rate:.79, speed:1.105 },
  ];
  const profile = id => profiles.find(p => p.id === id) || profiles[0];
  const preview = '六六你好，跟小芽一起读，三四十二！';
  const standard = window.SproutMandarin, { clips } = standard;
  const recorded = new Map(), buffers = new Map();
  for (const bank of window.SproutJrReading || []) {
    for (const [text,span] of Object.entries(bank.clips)) recorded.set(text, { bank, span });
  }
  const isChild = v => /童声|儿童|孩子|小孩|child|kid|junior|boy|girl/i.test(v.name);
  let serial = 0, reading, player, timer, pending = false;
  function localVoice(style) {
    try {
      const voices = window.speechSynthesis?.getVoices().filter(v =>
        v.localService && /^(zh|cmn)(?:[-_](?:CN|Hans)(?:[-_].*)?)?$/i.test(v.lang));
      if (!voices?.length) return;
      return (['bright','soft'].includes(style.id) && voices.find(isChild)) ||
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
  function fallbackText(words) {
    if (Object.prototype.hasOwnProperty.call(clips,words)) return words;
    // 只读题面已有的内容，缺因数和找规律题不能被改成会泄露答案的口算。
    const eq = words.match(/(?:^|\D)([1-9])\s*×\s*([1-9])\s*=\s*□$/);
    if (eq) return eq[1] + ' × ' + eq[2] + ' = □';
    const chant = words.replace(/^六六，答对啦！/, '').split('。')[0];
    if (Object.prototype.hasOwnProperty.call(clips,chant)) return chant;
    for (const start of ['欢迎你，六六！','六六，闯关成功！','再想一想。'])
      if (words.startsWith(start)) return start;
  }
  // 整句优先。只用题面已有的文字组合录音，任何一段没录过就让本机完整朗读。
  function readingParts(text) {
    const exact = recorded.get(text);
    if (exact) return [exact];
    const equation = text.match(/^([1-9])\s*(?:×|乘以?)\s*([1-9])\s*(?:=|等于)\s*[□几]？?$/);
    if (equation) {
      const question = recorded.get(equation[1] + ' × ' + equation[2] + ' = □');
      if (question) return [question];
    }
    const chant = text.match(/^([一二三四五六七八九十得]+)[！。]$/);
    if (chant && recorded.has(chant[1])) return [recorded.get(chant[1])];
    // 结果页的小喇叭会在口诀后读完整讲解。只匹配已写出结果的算式，不推算空格。
    const story = text.match(/^(\d+ [+−×] \d+ = \d+)(（.）)，(\d+ × \d+ = \d+)(（.）)。$/) ||
      text.match(/^(\d+) (.一共有) (\d+) (\S+。)$/);
    if (story) {
      const explanation = story.slice(1).map(part => recorded.get(part));
      if (explanation.every(Boolean)) {
        // 数字和量词之间去掉打包时添加的尾静音和头静音，保留原声的停顿。
        return explanation.map(({bank,span:[at,len]},i) => i % 2
          ? {bank,span:[at + .09,len - .09]} : {bank,span:[at,len - .13]});
      }
    }
    // 机关结果标题用全角等号和空格连接算式与口诀。
    const machine = text.match(/^([1-9] × [1-9]) ＝ (\d+)　(.+)$/);
    if (machine) {
      const result = recorded.get(machine[1] + ' = ' + machine[2]);
      const rest = readingParts(machine[3]);
      if (result && rest) return [result,...rest];
    }
    // 规律题只能逐项念屏幕上的四个数与方框。
    if (/^(?:\d+|□)(?:，(?:\d+|□)){3}$/.test(text)) {
      const sequence = text.split('，').map(item => recorded.get(item));
      if (sequence.every(Boolean)) return sequence;
    }
    for (const stop of text.matchAll(/[，。！？]+/g)) {
      const end = stop.index + stop[0].length;
      if (end === text.length) break;
      // 机关标题和提示之间会多一个句号，应用题的每份数量后可能接逗号或句号。
      const first = recorded.get(text.slice(0,stop.index + 1)) || recorded.get(text.slice(0,stop.index));
      if (!first) continue;
      const rest = readingParts(text.slice(end));
      if (rest) return [first,...rest];
    }
  }
  async function load(ctx, src) {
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
  function decoded(ctx, bank) {
    // 只保留最近用过的两包。解码失败时允许下次重新尝试。
    let promise = buffers.get(bank);
    if (promise) buffers.delete(bank);
    else {
      promise = load(ctx,bank.src).catch(err => {
        if (buffers.get(bank) === promise) buffers.delete(bank);
        throw err;
      });
    }
    if (buffers.size >= 2) buffers.delete(buffers.keys().next().value);
    buffers.set(bank,promise);
    return promise;
  }
  async function playClip(parts, style, token, failed) {
    try {
      const ctx = window.SproutSound.context();
      if (!ctx || !parts) return failed();
      pending = true;
      // 口诀、算式和单位可能跨三包。同一段播报内只解码每包一次。
      const loading = new Map();
      for (const {bank} of parts) if (!loading.has(bank)) loading.set(bank,decoded(ctx,bank));
      const banks = await Promise.all(parts.map(({bank}) => loading.get(bank)));
      if (token !== serial || document.hidden) return;
      const node = ctx.createBufferSource();
      let [offset,duration] = parts[0].span;
      if (parts[0].bank === standard) {
        node.buffer = banks[0];
      } else {
        // 一次仅播放当前题目，切换、暂停和静音可以同时取消所有分句。
        const hz = banks[0].sampleRate;
        const slices = parts.map(({span:[at,len]},i) =>
          banks[i].getChannelData(0).subarray(Math.round(at*hz),Math.round((at+len)*hz)));
        const sentence = ctx.createBuffer(1,slices.reduce((sum,s) => sum+s.length,0),hz);
        const channel = sentence.getChannelData(0);
        let cursor = 0;
        for (const slice of slices) { channel.set(slice,cursor); cursor += slice.length; }
        node.buffer = sentence;
        offset = 0;
        duration = sentence.duration;
      }
      node.playbackRate.value = style.speed;
      node.connect(ctx.destination);
      node.onended = () => {
        if (player === node) { player = null; window.SproutSound.duck(false); }
      };
      node.start(0,offset,duration);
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
    const style = profile(id);
    const parts = style.id === 'jr' && readingParts(words);
    if (parts) return playClip(parts,style,token,failed);
    const voice = localVoice(style);
    const backup = () => {
      if (token !== serial) return;
      clearTimeout(timer);
      window.SproutSound.duck(false);
      if (reading) {
        reading.onerror = reading.onend = reading.onstart = null;
        reading = null;
        try { window.speechSynthesis.cancel(); } catch {}
      }
      const text = fallbackText(words);
      if (!text) return failed();
      const clip = style.id === 'jr' && recorded.get(text);
      return playClip([clip || {bank:standard,span:clips[text]}],style,token,failed);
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

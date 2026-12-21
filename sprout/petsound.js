// 首领和灵宠各自按需解码，共用一个发声通道，只有正在说话的角色跟随音频时钟张口。
window.SproutPetSound = (() => {
  'use strict';
  const sound = window.SproutSound;
  const banks = new Map();
  const fade = .018;
  let current;

  // 保留每位伙伴自己的录音。乐园里把音高和语速一起微调，赶路提示保持原速。
  const delivery = {
    prince:  { normal:.965, pat:.99,  high:1.02,  beat:.042 },
    rex:     { normal:.94,  pat:.975, high:.915,  beat:.072 },
    drake:   { normal:.985, pat:.96,  high:1.015, beat:.058 },
    griffin: { normal:1.035,pat:1.01, high:1.055, beat:.046 },
    king:    { normal:.965, pat:.985, high:.95,   beat:.069 },
    cub:     { normal:1.04, pat:1.02, high:1.065, beat:.038 },
  };
  function deliveryRate(id, key) {
    const style = delivery[id];
    if (!style) return 1;
    if (key === 'pat' || key === 'pat2') return style.pat;
    if (key === 'high') return style.high;
    return /^(greet|join|ready|ask2?|[ab]2?)$/.test(key) ? style.normal : 1;
  }

  async function decode(ctx, src) {
    let bytes;
    if (src.startsWith('data:')) {
      const raw = atob(src.slice(src.indexOf(',') + 1));
      const data = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
      bytes = data.buffer;
    } else {
      const response = await fetch(src);
      if (!response.ok) throw Error('缺少角色语音包');
      bytes = await response.arrayBuffer();
    }
    // 保留原采样率，避免手机将整包语音升采样至 48 kHz。
    let decoder = ctx;
    try { decoder = new OfflineAudioContext(1, 1, 22050); } catch {}
    return new Promise((resolve, reject) => decoder.decodeAudioData(bytes, resolve, reject));
  }

  // 只取这一句话。这样每次播放时浏览器都不需要取得整份长录音的副本。
  function extract(ctx, audio, [offset, length]) {
    const hz = audio.sampleRate;
    const start = Math.round(offset * hz), end = Math.round((offset + length) * hz);
    if (!(start >= 0 && end > start && end <= audio.length + 1)) throw Error('灵宠语音位置无效');
    const voice = ctx.createBuffer(1, end - start, hz);
    voice.getChannelData(0).set(audio.getChannelData(0).subarray(start, end));
    return voice;
  }

  // 旧语音包没有随附口型时，按每 50 毫秒的实际响度补算一次。
  function envelope(voice) {
    const samples = voice.getChannelData(0), step = Math.round(voice.sampleRate / 20);
    let levels = '';
    for (let i = 0; i < samples.length; i += step) {
      let energy = 0;
      const end = Math.min(i + step, samples.length);
      for (let j = i; j < end; j++) energy += samples[j] * samples[j];
      levels += Math.min(9, Math.round(Math.sqrt(energy / (end - i)) * 55));
    }
    return levels;
  }

  function mouth(id, delay = 0) {
    if (!current?.source || (id && current.id !== id)) return 0;
    const { ctx, when, levels, rate } = current;
    const elapsed = ctx.currentTime - when;
    if (elapsed < delay || elapsed * rate >= current.source.buffer.duration) return 0;
    const frame = (elapsed - delay) * rate * 20, i = Math.floor(frame);
    const a = Number(levels[i]) || 0, b = Number(levels[i + 1]) || 0;
    return (a + (b - a) * (frame - i)) / 9;
  }

  // 下巴逐音节开合。大个子点头慢半拍，小个子抖耳、挥爪跟得快一些。
  function accent(id) {
    if (!current?.source || current.id !== id) return 0;
    const step = delivery[id]?.beat ?? .05;
    const level = (mouth(id) + 2*mouth(id,step) + 2*mouth(id,2*step) + mouth(id,3*step)) / 6;
    return Math.min(1, Math.max(0, (level-.31)*2));
  }

  function finish(turn, notify) {
    // 换句后迟到的解码、结束回调都不能碰新一句和读题的音量。
    if (current !== turn) return;
    current = null;
    clearTimeout(turn.timer);
    if (turn.ducked && !window.SproutNarrator?.busy?.()) sound.duck(false);
    if (notify) turn.onEnd?.();
  }

  function stop() {
    if (!current) return;
    const { ctx, source, gain } = current;
    finish(current, false);
    if (!source) return;
    // 先淡掉正在播放的音节，再停音源。后台挂起时立即断开，避免返回时漏播尾音。
    if (ctx.state === 'running' && !document.hidden) {
      gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 6);
      source.stop(ctx.currentTime + fade);
    } else {
      source.disconnect();
      gain.disconnect();
      source.stop();
    }
  }

  async function play(id, key, onEnd) {
    stop();
    const turn = current = { id, onEnd };
    try {
      const pack = window.SproutChiefVoices;
      const jrPack = window.SproutJrVoices;
      const chief = !!pack?.clips[id + '.' + key];
      const hasJr = !chief && !!jrPack?.clips[id + '.' + key];
      const {src, clips} = chief ? pack : hasJr ? jrPack : window.SproutPetVoices;
      const own = clips[id + '.' + key];
      const clip = own || clips['common.' + key];
      const ctx = sound.context();
      if (!ctx || !clip || document.hidden || window.SproutNarrator?.busy?.()) return finish(turn, true);
      // 手机首次解码时允许继续点击。等太久就只保留字幕，不在几秒后补说旧台词。
      turn.timer = setTimeout(() => finish(turn, true), chief ? 450 : 3000);
      if (!banks.has(src)) banks.set(src, decode(ctx,src).catch(err => { banks.delete(src); throw err; }));
      const audio = await banks.get(src);
      if (turn !== current) return;
      if (document.hidden || ctx.state !== 'running' || window.SproutNarrator?.busy?.())
        return finish(turn, true);

      const voice = extract(ctx, audio, clip);
      const levels = clip[2] || envelope(voice);
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = voice;
      source.playbackRate.value = own && !chief ? deliveryRate(id,key) : 1;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        finish(turn, true);
      };
      const when = ctx.currentTime + fade;
      source.start(when);
      clearTimeout(turn.timer);
      Object.assign(turn, { ctx, source, gain, levels, when, rate:source.playbackRate.value, ducked: true });
      sound.duck(true);
    } catch {
      finish(turn, true);
    }
  }

  return { play, stop, playing: id => !!current && (!id || current.id === id), mouth, accent };
})();

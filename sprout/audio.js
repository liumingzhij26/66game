/* The adventure theme is rendered ahead of time. Other cues and effects use Web Audio. */
(() => {
  'use strict';

  // G major, eight eighth notes per bar. Each voicing starts with the bass.
  const G = [43, 55, 59, 62, 69],
    D_over_Fsharp = [42, 54, 57, 62, 69];
  const Em = [40, 55, 59, 62, 67],
    Bm = [47, 54, 57, 62, 66];
  const C = [48, 55, 59, 64, 67],
    G_over_B = [47, 55, 59, 62, 67];
  const Am = [45, 55, 60, 64, 69],
    D = [50, 54, 60, 62, 69];
  const changes = [G, D_over_Fsharp, Em, Bm, C, G_over_B, Am, D, C, Bm, Am, D, G_over_B, C, D, G];
  const home = [
    [71, 0, 69, 67, 0, 0, 62, 0],
    [66, 0, 69, 0, 0, 0, 0, 62],
    [67, 0, 71, 74, 0, 0, 71, 0],
    [69, 0, 66, 0, 0, 0, 0, 0],
    [64, 0, 67, 0, 72, 0, 71, 0],
    [0, 0, 69, 67, 0, 0, 62, 0],
    [64, 0, 0, 67, 0, 0, 69, 0],
    [69, 0, 66, 0, 0, 0, 0, 0],
    [72, 0, 71, 67, 0, 0, 64, 0],
    [0, 0, 66, 69, 0, 0, 71, 0],
    [72, 0, 0, 69, 0, 0, 67, 0],
    [66, 0, 0, 0, 62, 0, 0, 0],
    [0, 0, 67, 71, 0, 0, 74, 0],
    [76, 0, 74, 72, 0, 0, 67, 0],
    [69, 0, 0, 66, 0, 0, 62, 0],
    [67, 0, 0, 0, 0, 0, 0, 0],
  ];
  const field = [
    [0, 0, 62, 67, 71, 0, 0, 69],
    [0, 0, 66, 0, 62, 0, 0, 0],
    [0, 0, 64, 67, 71, 0, 0, 74],
    [0, 0, 71, 0, 69, 0, 0, 0],
    [72, 0, 0, 71, 0, 0, 67, 0],
    [0, 0, 62, 0, 67, 0, 0, 71],
    [0, 0, 69, 67, 64, 0, 0, 0],
    [66, 0, 0, 0, 0, 0, 62, 0],
    [64, 0, 67, 0, 0, 0, 72, 0],
    [71, 0, 0, 69, 0, 0, 66, 0],
    [0, 0, 64, 67, 69, 0, 0, 72],
    [0, 0, 69, 0, 0, 0, 0, 0],
    [74, 0, 0, 71, 0, 0, 67, 0],
    [0, 0, 72, 0, 0, 0, 71, 0],
    [69, 0, 66, 0, 0, 0, 62, 0],
    [67, 0, 0, 0, 0, 0, 0, 0],
  ];
  // 《追着太阳跑》十六小节。木琴先问，笛子在下一小节回答，给起跳的提示音留出空拍。
  const royal = [
    [67, 71, 74, 0, 71, 0, 67, 0], [69, 0, 66, 0, 62, 0, 0, 0],
    [64, 67, 71, 0, 74, 0, 76, 0], [74, 0, 71, 0, 66, 0, 0, 0],
    [67, 72, 76, 0, 79, 0, 76, 0], [74, 0, 71, 0, 67, 0, 0, 0],
    [69, 72, 76, 0, 72, 0, 69, 0], [66, 0, 69, 0, 74, 0, 0, 0],
    [76, 0, 72, 76, 79, 0, 0, 76], [74, 0, 71, 0, 66, 0, 0, 0],
    [72, 0, 69, 72, 76, 0, 0, 72], [69, 0, 66, 0, 62, 0, 0, 0],
    [67, 71, 74, 0, 79, 0, 74, 0], [76, 0, 72, 0, 67, 0, 0, 0],
    [69, 72, 74, 0, 69, 0, 66, 0], [67, 0, 0, 0, 0, 0, 62, 0],
  ];
  // Leave room for the reward jingle in the opening measure.
  const end = [
    [0, 0, 0, 0, 74, 0, 71, 0],
    [69, 0, 66, 69, 0, 0, 62, 0],
    [67, 0, 0, 71, 74, 0, 76, 0],
    [74, 0, 0, 0, 71, 0, 0, 0],
    [72, 0, 71, 67, 0, 0, 64, 0],
    [0, 0, 67, 0, 71, 0, 74, 0],
    [69, 0, 72, 0, 0, 0, 69, 0],
    [66, 0, 0, 0, 0, 0, 62, 0],
  ];
  // [tempo, swing, level] — puzzle leaves more space for thinking.
  const scenes = {
    home: [87, 0.085, 0.33],
    field: [110, 0.125, 0.32],
    royal: [124, 0.06, 0.29],
    puzzle: [72, 0, 0.23],
    end: [98, 0.07, 0.31],
  };
  const cursor = { home: 0, field: 0, royal: 0, puzzle: 0, end: 0 };
  let ctx, main, waves, brush, track, effects, timer, nextTime;
  let scene = 'home',
    musicOn = true,
    effectsOn = true,
    cheerful = true,
    blurred = false,
    away = document.hidden;
  const last = Object.create(null);
  let star = 0;

  function setup() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    ctx = new Audio();
    main = ctx.createGain();
    main.gain.value = 0.62;
    main.connect(ctx.destination);
    const wave = (...amps) =>
      ctx.createPeriodicWave(new Float32Array(amps.length + 1), Float32Array.from([0, ...amps]));
    waves = {
      felt: wave(1, 0.28, 0.1, 0.03, 0.016),
      bass: wave(1, 0.38, 0.12),
      flute: wave(1, 0.057, 0.13, 0.024),
      mallet: wave(1, 0.065, 0.024, 0.13),
      round: wave(1, 0.031),
    };
    // Soft brushed drum, filtered once here instead of on every beat.
    brush = ctx.createBuffer(1, Math.ceil(0.1 * ctx.sampleRate), ctx.sampleRate);
    const data = brush.getChannelData(0);
    let v = 0;
    for (let i = 0; i < data.length; i++) {
      v = 0.82 * v + 0.18 * (Math.random() * 2 - 1);
      data[i] = v * Math.exp((-5 * i) / data.length);
    }
    return true;
  }

  function bus(volume) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(main);
    return node;
  }

  function fade(node, seconds) {
    if (!node) return;
    if (away) {
      node.disconnect();
      return;
    }
    node.gain.setTargetAtTime(0, ctx.currentTime, seconds / 6);
    setTimeout(() => node.disconnect(), seconds * 1000 + 40);
  }

  const hz = (pitch) => 440 * 2 ** ((pitch - 69) / 12);
  function note(dest, voice, pitch, t, length, volume, to, attack = 0.012) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.setValueAtTime(hz(pitch), t);
    if (to != null) osc.frequency.exponentialRampToValueAtTime(hz(to), t + length * 0.7);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    if (voice === 'flute') gain.gain.linearRampToValueAtTime(volume * 0.8, t + length * 0.53);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + length + 0.01);
  }

  function beat(name, step, t, unit) {
    const bar = Math.floor(step / 8),
      i = step % 8,
      chord = changes[bar];
    const tone = (voice, key, span, volume, offset = 0, attack = 0.012) =>
      note(track, voice, key, t + offset, unit * span, volume, null, attack);

    if (name === 'puzzle') {
      if (i === 0) tone('bass', chord[0], 8, 0.14, 0, 0.09);
      const part = [1, 0, 3, 0, 2, 0, bar % 2 ? 0 : 4, 0][i];
      if (part) tone('felt', chord[part], 6, 0.14, 0.02, 0.05);
      if (i === 5 && bar % 4 === 3) tone('round', chord[2] + 12, 5, 0.07, 0, 0.06);
      return;
    }

    const duel = name === 'royal';
    const walking = name === 'field' || duel;
    if (!i || i === 4) tone('bass', i ? chord[1] - 12 : chord[0], 3.9, i ? 0.13 : 0.21);
    if (walking) {
      if (i === 2 || i === 6) {
        for (let k = 1; k <= 3; k++) tone('felt', chord[k], 1.8, 0.078, k * 0.011);
        const tap = ctx.createBufferSource(),
          gain = ctx.createGain();
        tap.buffer = brush;
        gain.gain.value = 0.095;
        tap.connect(gain);
        gain.connect(track);
        tap.start(t);
      }
      if (i === 0 || i === 4) note(track, 'round', 48, t, 0.18, 0.12, 34, 0.004);
      if (i === 7 && bar % 2) tone('mallet', chord[3], 1.8, 0.09);
    } else {
      const part = [1, 0, 2, 3, 0, 4, 2, 0][i];
      if (part) tone('felt', chord[part], 4.6, 0.115);
    }
    const row = (duel ? royal : walking ? field : name === 'end' ? end : home)[bar],
      key = row[i];
    if (key) {
      const short = duel ? !(bar % 2) : row[i + 1] || walking;
      tone(short ? 'mallet' : 'flute', key, short ? 2.8 : 2.6, short ? 0.18 : 0.112, 0, short ? 0.008 : 0.058);
      if (name === 'end' && !i) tone('round', key + 12, 3, 0.053, 0.038);
    }
  }

  // Schedule against the hardware clock, including across the last bar.
  function schedule() {
    const [bpm, swing] = scenes[scene],
      unit = 30 / bpm,
      now = ctx.currentTime;
    if (nextTime < now) nextTime = now + 0.015;
    while (nextTime < now + 0.22) {
      const step = cursor[scene];
      beat(scene, step, nextTime, unit);
      nextTime += unit * (step % 2 ? 1 - swing : 1 + swing);
      cursor[scene] = (step + 1) % (scene === 'end' ? 64 : 128);
    }
  }

  // 《六六，出发啦！》前后各留一秒保护区。只在用户开启音乐并进入首页或关卡时解码。
  const themeURL = 'assets/sunrun.mp3';
  const loopStart = 1, loopEnd = 91, themeLevel = 0.27;
  let themeBuffer, theme, releaseTimer;
  let loading = false, unavailable = false, ducked = false, position = 0;

  async function loadTheme() {
    loading = true;
    try {
      let bytes;
      if (themeURL.startsWith('data:')) {
        const raw = atob(themeURL.slice(themeURL.indexOf(',') + 1));
        const view = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) view[i] = raw.charCodeAt(i);
        bytes = view.buffer;
      } else {
        // 本地开发入口可能不允许读取同目录的音频，单文件正式版始终走上面的分支。
        if (location.protocol === 'file:') throw new Error('Local file');
        const response = await fetch(themeURL);
        if (!response.ok) throw new Error('Missing theme');
        bytes = await response.arrayBuffer();
      }
      let decoder = ctx;
      // 保持原采样率，避免将整首曲子升采样到手机的 48 kHz。
      try { decoder = new OfflineAudioContext(2, 1, 32000); } catch {}
      const sound = await new Promise((resolve, reject) => decoder.decodeAudioData(bytes, resolve, reject));
      if (sound.duration < loopEnd) throw new Error('Incomplete theme');
      themeBuffer = sound;
    } catch {
      unavailable = true;
    }
    loading = false;
    sync(); // 解码完成时，玩家可能已经静音、暂停或打开了宝箱。
  }

  function themeVolume() {
    theme.gain.gain.setTargetAtTime(ducked ? themeLevel * 0.32 : themeLevel,
      ctx.currentTime, ducked ? 0.018 : 0.055);
  }

  function duck(speaking) {
    ducked = !!speaking;
    if (theme && !releaseTimer) themeVolume();
  }

  function stopTheme() {
    clearTimeout(releaseTimer);
    releaseTimer = null;
    position = (position + ctx.currentTime - theme.start) % (loopEnd - loopStart);
    theme.source.stop();
    theme.source.disconnect();
    theme.gain.disconnect();
    theme = null;
  }

  function syncTheme(wanted) {
    if (!wanted) {
      if (!theme) return;
      if (away) stopTheme();
      else if (!releaseTimer) {
        theme.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
        releaseTimer = setTimeout(stopTheme, 160);
      }
      return;
    }
    if (!themeBuffer) {
      if (!loading) loadTheme();
      return;
    }
    if (theme) {
      // 快速切回时取消淡出，复用正在播放的节点，避免重复播放。
      if (releaseTimer) {
        clearTimeout(releaseTimer);
        releaseTimer = null;
        themeVolume();
      }
      return;
    }
    const source = ctx.createBufferSource();
    const gain = bus(0);
    source.buffer = themeBuffer;
    source.loop = true;
    source.loopStart = loopStart;
    source.loopEnd = loopEnd;
    source.connect(gain);
    theme = { source, gain, start: ctx.currentTime };
    source.start(theme.start, loopStart + position);
    themeVolume();
  }

  function sync() {
    if (!ctx) return;
    if (effectsOn && !away) effects ||= bus(0.57);
    else {
      fade(effects, 0.045);
      effects = null;
    }
    const audible = musicOn && !away && !blurred && scene !== 'off';
    const useTheme = audible && cheerful && !unavailable && (scene === 'home' || scene === 'field');
    const synth = audible && !useTheme;
    if (track && (!synth || track.scene !== scene)) {
      clearInterval(timer);
      fade(track, 0.26);
      track = null;
    }
    if (!track && synth) {
      track = bus(0);
      track.scene = scene;
      track.gain.setTargetAtTime(scenes[scene][2], ctx.currentTime, 0.074);
      nextTime = ctx.currentTime + 0.035;
      schedule();
      timer = setInterval(schedule, 90);
    }
    syncTheme(useTheme);
  }

  function unlock() {
    if (away) return;
    try {
      if (!ctx && !setup()) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      sync();
    } catch {
      // Audio may be disabled by the host. The game can still be played.
      clearInterval(timer);
      ctx = track = effects = null;
    }
  }

  function music(name) {
    if (name !== 'off' && !Object.prototype.hasOwnProperty.call(scenes, name)) return;
    if (name !== scene && name !== 'off') {
      // Enter on the downbeat, retaining progress when switching back from a puzzle.
      cursor[name] = name === 'end' ? 0 : (Math.ceil(cursor[name] / 8) * 8) % 128;
    }
    scene = name;
    sync();
  }

  function enable(musicEnabled = musicOn, sfxEnabled = effectsOn, useTheme = cheerful) {
    musicOn = !!musicEnabled;
    effectsOn = !!sfxEnabled;
    cheerful = !!useTheme;
    sync();
  }

  // Swept, short breath of air, using the same softened noise as the drum.
  function breeze(t, rate, to, volume) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = brush;
    source.playbackRate.setValueAtTime(rate, t);
    source.playbackRate.exponentialRampToValueAtTime(to, t + 0.09);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    source.connect(gain);
    gain.connect(effects);
    source.start(t);
  }

  // Rapid input and multiple enemies can produce several events on one frame.
  // Share the casting interval across all weapons, even during a swap.
  const cooldown = {
    star: 0.045,
    cast: 0.17,
    contact: 0.065,
    hit: 0.1,
    poof: 0.14,
    danger: 0.56,
    hurt: 0.35,
    swap: 0.14,
    equip: 0.23,
    fall: 0.65,
    lost: 0.75,
    revive: 0.5,
    levelup: 0.85,
    heal: 0.38,
  };
  function play(name) {
    if (!effects || away) return;
    const group = /^(cast|contact)\d+$/.exec(name)?.[1] || name;
    const now = ctx.currentTime,
      gap = now - (last[group] ?? -100);
    if (gap < (cooldown[group] ?? 0.075)) return;
    last[group] = now;
    const pop = (key, to, length, volume, offset = 0) =>
      note(effects, 'round', key, now + offset, length, volume, to, 0.006);
    const chime = (keys, spacing = 0.09, length = 0.52, volume = 0.21, voice = 'mallet', offset = 0) =>
      keys.forEach((key, i) => note(effects, voice, key, now + offset + i * spacing, length, volume));
    // 起手只留风声。碰到目标才有材质声和短促低音，同一拍扫到多只只响一次。
    if (group === 'contact') {
      const style = window.createBattle?.melee?.(Number(name.slice(7)));
      if (style === 'hammer') {
        breeze(now, .87, .24, .7);
        note(effects, 'bass', 58, now, .24, .32, 31, .003);
        pop(55, 37, .10, .23);
        chime([58, 65], .027, .15, .083);
      } else if (style === 'sword' || style === 'crescent') {
        breeze(now, 2.6, .82, .48);
        pop(65, 43, .095, .19);
        chime(style === 'sword' ? [87, 94] : [82, 89], .014, .13, .09);
      } else {
        breeze(now, 1.75, .46, .33);
        pop(style === 'drill' ? 54 : 65, 38, .095, .18);
        if (style === 'spike') chime([89, 93], .025, .12, .08);
        if (style === 'vortex') pop(60, 72, .13, .10);
      }
      return;
    }
    if (group === 'cast' && window.createBattle?.melee?.(Number(name.slice(4)))) {
      const hammer = window.createBattle.melee(Number(name.slice(4))) === 'hammer';
      breeze(now, hammer ? .43 : .83, hammer ? 1.2 : 2.1, hammer ? .52 : .39);
      return;
    }
    // 进化后保留家族的音色，每阶把尾音向上抬一点。
    const weapon = group === 'cast' && window.SproutForge?.get(Number(name.slice(4)));
    if (weapon) {
      const up = 2 * weapon.stage;
      switch (weapon.route) {
        case 0:
          breeze(now, 0.76, 2.1, 0.45);
          chime([76 + up], 0, 0.21, 0.095);
          break;
        case 1:
          note(effects, 'bass', 57, now, 0.23, 0.2, 34, 0.005);
          pop(55, 63 + up, 0.14, 0.105, 0.055);
          break;
        case 2:
          pop(82 + up, 56, 0.13, 0.106);
          break;
        case 3:
          breeze(now, 1.2, 0.38, 0.5);
          pop(50, 65 + up, 0.22, 0.13);
          break;
        case 4:
          chime([78, 85 + up], 0.048, 0.32, 0.076);
          break;
        case 5:
          pop(75, 56, 0.13, 0.098);
          pop(56, 75 + up, 0.13, 0.085, 0.086);
          break;
        case 6:
          pop(52, 40, 0.22, 0.166);
          breeze(now + 0.09, 1.3, 0.36, 0.58);
          break;
        case 7:
          breeze(now, 0.42, 1.62, 0.56);
          note(effects, 'flute', 60, now, 0.31, 0.067, 76 + up, 0.03);
          break;
        case 8:
          for (let i = 0; i < 3; i++) pop(51 + 3 * i, 63 + up, 0.12, 0.078, i * 0.039);
          break;
        case 9:
          chime([81 + up, 74, 78], 0.023, 0.14, 0.077);
          break;
        case 10:
          pop(59, 78 + up, 0.19, 0.123);
          break;
        case 11:
          chime([69, 74 + up], 0.079, 0.33, 0.087, 'felt');
          break;
      }
      return;
    }
    switch (name) {
      case 'click':
        pop(72, 78, 0.092, 0.14);
        break;
      case 'start':
        chime([62, 67, 71, 74], 0.073, 0.55, 0.22, 'felt');
        break;
      case 'jump':
        pop(55, 76, 0.21, 0.21);
        break;
      case 'spring':
        pop(51, 74, 0.2, 0.2);
        pop(65, 81, 0.25, 0.15, 0.09);
        break;
      case 'cast0': // Two bright drops, lower in pitch than collectible stars.
        pop(62, 79, 0.16, 0.135);
        pop(71, 83, 0.18, 0.078, 0.032);
        break;
      case 'cast1':
        breeze(now, 0.55, 1.52, 0.7);
        note(effects, 'flute', 64, now, 0.17, 0.045, 76, 0.028);
        break;
      case 'cast2': // Out and back.
        pop(74, 54, 0.16, 0.13);
        pop(62, 74, 0.16, 0.105, 0.094);
        break;
      case 'cast3':
        note(effects, 'bass', 55, now, 0.32, 0.18, 34, 0.009);
        breeze(now, 0.84, 0.28, 0.68);
        pop(48, 57, 0.18, 0.092, 0.045);
        break;
      case 'cast4':
        chime([79, 86], 0.045, 0.34, 0.083);
        pop(74, 67, 0.21, 0.083);
        break;
      case 'hit':
        pop(53, 32, 0.135, 0.17);
        breeze(now, 0.9, 0.62, 0.3);
        break;
      case 'poof':
        pop(58, 75, 0.19, 0.135);
        breeze(now, 0.48, 0.24, 0.55);
        chime([74, 79], 0.056, 0.23, 0.094, 'felt', 0.05);
        break;
      case 'rainPrize':
        chime([72, 76, 79, 84, 88], .075, .44, .14);
        pop(64, 81, .28, .09);
        break;
      case 'rainSong':
        chime([72,76,79,84,81,84,88,91,88,84,86,91,96], .116, .38, .122);
        chime([55,60,65,67,60], .348, .52, .104, 'felt');
        break;
      case 'discover':
        chime([78, 81, 90], 0.055, 0.34, 0.095, 'felt');
        break;
      case 'guarded':
        pop(55, 74, 0.13, 0.15);
        chime([74, 86], 0.035, 0.4, 0.11);
        break;
      case 'spark':
        breeze(now, 0.3, 1.1, 0.45);
        pop(80, 48, 0.17, 0.12);
        break;
      case 'starlight':
        chime([64, 71, 76, 78, 83, 90], 0.04, 0.5, 0.13);
        breeze(now, 0.5, 1.25, 0.4);
        break;
      case 'danger':
        chime([66, 66], 0.105, 0.24, 0.137, 'felt');
        break;
      case 'dodge':
        pop(72, 87, 0.13, 0.19);
        break;
      case 'counter':
        chime([74, 81], 0.06, 0.26, 0.13);
        break;
      case 'hurt':
        pop(65, 47, 0.28, 0.2);
        pop(58, 42, 0.24, 0.15, 0.081);
        break;
      case 'equip':
        chime([62, 69, 74, 78], 0.052, 0.48, 0.155);
        pop(55, 71, 0.14, 0.11);
        break;
      case 'swap':
        chime([67, 74], 0.043, 0.19, 0.12, 'felt');
        break;
      case 'fall':
        note(effects, 'flute', 76, now, 0.53, 0.115, 43, 0.018);
        break;
      case 'lost':
        chime([67, 64, 62], 0.155, 0.64, 0.15, 'felt');
        break;
      case 'revive':
        chime([62, 64, 67, 74], 0.075, 0.49, 0.15, 'round');
        break;
      case 'levelup':
        // Leave the first phrase of the victory jingle clear.
        chime([74, 79, 83, 86], 0.074, 0.64, 0.119, 'mallet', now - last.win < 0.35 ? 0.72 : 0);
        break;
      case 'heal':
        chime([71, 74, 79], 0.073, 0.48, 0.129, 'round');
        break;
      case 'star':
        star = gap > 0.85 ? 0 : (star + 1) % 5;
        chime([[71, 74, 76, 79, 81][star]], 0, 0.4, 0.18, 'felt');
        break;
      case 'portal':
        chime([55, 62, 67, 71, 74, 79], 0.064, 0.69, 0.155, 'round');
        break;
      case 'correct':
        chime([67, 71, 76], 0.084, 0.53, 0.21);
        break;
      case 'retry':
        chime([62, 59], 0.14, 0.43, 0.15, 'felt');
        break;
      case 'hint':
        chime([69, 74], 0.12, 0.63, 0.17, 'round');
        break;
      case 'flip':
        pop(54, 64, 0.12, 0.2);
        break;
      case 'win':
        chime([55, 59, 62, 67], 0.052, 1.05, 0.135, 'felt');
        chime([67, 71, 74, 79, 76, 79], 0.128, 0.78, 0.19);
        break;
      case 'burst':
        breeze(now, 1.8, 0.23, 0.68);
        chime([67, 74, 79, 83], 0.05, 0.54, 0.112, 'felt');
        break;
      case 'evolve':
        chime([62, 67, 71, 74, 79], 0.082, 0.58, 0.17);
        chime([74, 83, 86], 0.055, 0.73, 0.125, 'felt', 0.41);
        break;
      case 'unlock':
        chime([59, 62, 67, 74, 71], 0.102, 0.72, 0.2);
        break;
      case 'transform':
        pop(50, 79, 0.56, 0.13);
        chime([67, 74, 79, 74, 83], 0.076, 0.51, 0.16);
        break;
      case 'pause':
        chime([67, 62], 0.077, 0.32, 0.13, 'round');
        break;
      case 'back':
        pop(69, 59, 0.14, 0.145);
        break;
    }
  }

  function visibility(hidden) {
    away = hidden;
    if (!ctx) return;
    if (away) {
      sync();
      // WebKit 快速返回页面时，pageshow 可能比异步暂停更早到达。
      ctx.suspend().then(() => {
        if (!away) unlock();
      }).catch(() => {});
    } else unlock();
  }
  document.addEventListener('visibilitychange', () => visibility(document.hidden));
  window.addEventListener('blur', () => { blurred = true; sync(); });
  window.addEventListener('focus', () => { blurred = false; sync(); });
  window.addEventListener('pagehide', () => visibility(true));
  window.addEventListener('pageshow', () => visibility(document.hidden));
  // 朗读和音乐共用在触摸时解锁的上下文，避免手机重复创建音频设备。
  window.SproutSound = { unlock, music, enable, play, duck, context: () => ctx };
})();

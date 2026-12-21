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
    if (track) track.gain.setTargetAtTime(scenes[track.scene][2] * (ducked ? .36 : 1),
      ctx.currentTime, ducked ? .018 : .055);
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
      track.gain.setTargetAtTime(scenes[scene][2] * (ducked ? .36 : 1), ctx.currentTime, 0.074);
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

  // 远程发射和着弹分开演奏。只有实际碰撞才有低音和碎裂声，音高跟随当次出手的节拍。
  function rangedCue(gear, hit, event, now, pop, chime) {
    const air = (from, to, level, offset = 0) => breeze(now + offset, from, to, level);
    const thump = (key, to, span, level, offset = 0) =>
      note(effects, 'bass', key, now + offset, span, level, to, .003);
    switch (gear) {
      case 0: // 星杖第三发多一层和音
        if (hit) {
          pop(62, 43, .11, .16);
          chime(event?.charged ? [79, 83, 86] : [79], .031, .21, .088);
        } else {
          pop(62, 79, .16, .135);
          pop(71, 83, .18, .078, .032);
          if (event?.charged) chime([74, 81], .025, .21, .07);
        }
        break;
      case 2: // 飞星回程时反向滑音
        if (hit) {
          air(2.1, .75, .4);
          pop(event?.returning ? 52 : 74, event?.returning ? 74 : 52, .12, .17);
          chime([86], 0, .13, .085);
        } else {
          pop(74, 54, .16, .13);
          pop(62, 74, .16, .105, .094);
        }
        break;
      case 3: // 陨石砸落
        if (hit) {
          thump(65, 30, .28, .31);
          air(1.4, .21, .72);
          pop(52, 34, .18, .13, .056);
        } else {
          thump(55, 34, .32, .18);
          air(.84, .28, .68);
          pop(48, 57, .18, .092, .045);
        }
        break;
      case 4: // 雪球越滚越大，撞碎迸出冰晶
        if (hit) {
          thump(55, 39, .17, .19);
          chime([91, 86, 83], .021, .21, .083);
        } else {
          air(.56, 1.3, .39);
          chime([79, 76, 71], .05, .24, .085, 'round');
        }
        break;
      case 13: // 三颗星豆快速升调，短促的木粒声
        if (hit) {
          pop(64, 42, .065, .16);
          chime([72], 0, .066, .078, 'felt');
        } else pop([74, 76, 79][((event?.volley || 1) - 1) % 3], 52, .083, .118);
        break;
      case 14: // 双枪音高交叉，一次命中响两下
        if (hit) {
          pop(57, 40, .093, .16);
          pop(71, 54, .082, .113, .037);
        } else {
          pop(81, 56, .126, .108);
          pop(59, 78, .106, .1, .029);
        }
        break;
      case 15: // 光束拉长滑音，穿透时留下电弧
        if (hit) {
          air(2.4, .95, .34);
          pop(77, 39, .096, .17);
          pop(66, 84, .089, .075, .024);
        } else {
          note(effects, 'flute', 83, now, .168, .076, 44, .005);
          pop(71, 32, .154, .094);
        }
        break;
      case 16: // 小火苗噼啪跳动
        if (hit) {
          air(1.68, .57, .51);
          pop(65, 43, .092, .16);
          pop(74, 53, .062, .087, .046);
        } else {
          air(.77, 1.68, .38);
          pop(57, 69, .122, .123);
          pop(69, 60, .091, .077, .055);
        }
        break;
      case 17: // 火山高抛，落地再次喷发
        if (hit) {
          thump(57, 31, .26, .29);
          air(.55, 1.85, .72, .039);
          pop(48, 67, .24, .155, .058);
        } else {
          thump(51, 39, .15, .163);
          note(effects, 'flute', 48, now + .018, .25, .075, 74, .025);
          air(.34, 1.37, .56);
        }
        break;
      case 18: // 龙焰三股气流
        if (hit) {
          air(1.55, .34, .71);
          thump(60, 39, .16, .22);
          thump(53, 32, .14, .135, .046);
        } else {
          air(.39, 1.06, .71);
          for (let i = 0; i < 3; i++) pop(60 + i * 4, 43, .16, .1, i * .039);
        }
        break;
      case 19: // 锐冰星短而脆
        if (hit) {
          pop(73, 53, .084, .124);
          chime([93, 86], .015, .137, .082);
        } else {
          air(1.4, 2.36, .35);
          pop(76, 88, .124, .103);
        }
        break;
      case 20: // 霜花逐瓣绽开
        if (hit) {
          pop(59, 45, .12, .14);
          chime([74, 79, 83, 86], .036, .26, .085);
        } else chime([86, 79, 83], .039, .23, .083);
        break;
      case 21: // 暴雪的风压和冰晶
        if (hit) {
          air(2.33, .52, .68);
          thump(57, 38, .15, .167);
          chime([88, 83, 86], .029, .157, .071);
        } else {
          air(.37, 2, .68);
          note(effects, 'flute', 63, now, .231, .064, 81, .022);
        }
        break;
      case 25: // 星弹先弹一下再爆开
        if (hit) {
          thump(64, 31, .225, .28);
          air(1.07, .28, .64);
          chime([79, 86], .033, .205, .092, 'mallet', .041);
        } else {
          pop(46, 69, .147, .162);
          pop(53, 64, .101, .108, .116);
        }
        break;
      case 26: // 引线滋响，爆声一重一轻
        if (hit) {
          thump(56, 35, .157, .247);
          air(1.32, .41, .58);
          thump(67, 39, .122, .148, .071);
        } else {
          thump(60, 43, .118, .148);
          air(.77, 1.76, .43, .02);
          air(1.24, 1.83, .34, .087);
        }
        break;
      case 27: // 追踪弹两声定位，锁定后俯冲
        if (hit) {
          pop(85, 39, .114, .127);
          thump(61, 32, .23, .25, .018);
          air(1.56, .28, .65, .018);
        } else {
          pop(53, 76, .175, .124);
          chime([79, 86], .072, .154, .087, 'round', .062);
        }
        break;
      case 37: // 星光脉冲，给首发的爆裂和弦留空间
        if (hit) {
          pop(64, 38, .139, .165);
          pop(69, 83, .175, .086, .035);
        } else {
          pop(57, 78, .172, .115);
          pop(64, 85, .16, .068, .015);
        }
        break;
      case 38: // 齿轮越转越快，着弹响钟
        if (hit) {
          thump(51, 38, .122, .148);
          chime([71, 83], .011, .34, .095);
        } else {
          chime([69, 76], .074, .11, .106, 'felt');
          chime([81], 0, .12, .087, 'felt', .116);
        }
        break;
      case 39: // 云泡轻弹
        if (hit) {
          pop(67, 44, .095, .139);
          pop(62, 81, .088, .098, .048);
        } else {
          pop(60, 75, .141, .118);
          pop(67, 79, .155, .078, .072);
        }
        break;
      case 40: // 月牙长尾音
        if (hit) {
          pop(57, 43, .15, .134);
          chime([76, 71], .061, .29, .096, 'felt');
        } else {
          note(effects, 'flute', 74, now, .148, .071, 67, .013);
          pop(67, 76, .19, .09, .078);
        }
        break;
    }
  }

  // Rapid input and multiple enemies can produce several events on one frame.
  // Share the casting interval across all weapons, even during a swap.
  const cooldown = {
    star: 0.045,
    cast: 0.17,
    contact: 0.065,
    rangedHit: 0.075,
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
  function play(name, event) {
    if (!effects || away) return;
    const weapon = /^(cast|contact|rangedHit)(\d+)$/.exec(name);
    const group = weapon?.[1] || name, gear = Number(weapon?.[2]);
    const now = ctx.currentTime,
      gap = now - (last[group] ?? -100);
    // 星豆、光枪的连拍要听清。多路齐射及范围伤害在同一次碰撞只响一声。
    const fast = (group === 'cast' || group === 'rangedHit') && (gear === 13 || gear === 15);
    const interval = fast ? .055 : cooldown[group] ?? .075;
    if (gap < interval) return;
    last[group] = now;
    const pop = (key, to, length, volume, offset = 0) =>
      note(effects, 'round', key, now + offset, length, volume, to, 0.006);
    const chime = (keys, spacing = 0.09, length = 0.52, volume = 0.21, voice = 'mallet', offset = 0) =>
      keys.forEach((key, i) => note(effects, voice, key, now + offset + i * spacing, length, volume));
    // 起手只留风声。碰到目标才有材质声和短促低音，同一拍扫到多只只响一次。
    if (group === 'contact') {
      const style = window.createBattle?.melee?.(gear);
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
    if (group === 'cast' && window.createBattle?.melee?.(gear)) {
      const hammer = window.createBattle.melee(gear) === 'hammer';
      breeze(now, hammer ? .43 : .83, hammer ? 1.2 : 2.1, hammer ? .52 : .39);
      return;
    }
    if (group === 'cast' || group === 'rangedHit') {
      return rangedCue(gear, group === 'rangedHit', event, now, pop, chime);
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
      case 'hit':
        pop(53, 32, 0.135, 0.17);
        breeze(now, 0.9, 0.62, 0.3);
        break;
      case 'poof':
        pop(58, 75, 0.19, 0.135);
        breeze(now, 0.48, 0.24, 0.55);
        chime([74, 79], 0.056, 0.23, 0.094, 'felt', 0.05);
        break;
      case 'bossDouble':
        // 两道金环相隔约一拍，第二声高八度。
        pop(59, 43, .12, .16);
        chime([72, 84], .075, .24, .14);
        break;
      case 'finishHit':
        note(effects, 'bass', 58, now, .21, .25, 33, .004);
        pop(64, 39, .116, .17);
        breeze(now + .045, 1.65, .39, .48);
        break;
      case 'bossCoins':
        chime([76, 79, 84, 88], .052, .24, .125);
        pop(67, 79, .19, .086);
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
      case 'petHigh':
        // 触掌声短而轻，给第一句对白让位。龙王的第二拍对准大脚落地。
        switch (event?.id) {
          case 'prince':
            pop(69, 81, .105, .14);
            pop(76, 88, .13, .12, .096);
            break;
          case 'jr':
            breeze(now, 1.3, .32, .36);
            pop(66, 51, .12, .13);
            pop(62, 76, .16, .1, .13);
            break;
          case 'rex':
            pop(58, 40, .21, .16);
            note(effects, 'bass', 52, now + .47, .23, .21, 34, .005);
            breeze(now + .47, .79, .21, .32);
            break;
          case 'drake':
            chime([86, 93, 98], .074, .54, .097);
            break;
          case 'griffin':
            breeze(now, .41, 2.2, .49);
            breeze(now + .19, 1.54, .47, .36);
            note(effects, 'flute', 77, now + .04, .18, .067, 86, .04);
            break;
          case 'king':
            chime([50, 57, 62], .046, .43, .135, 'felt');
            break;
          case 'cub':
            pop(72, 63, .088, .12);
            chime([88, 95], .14, .29, .089, 'mallet', .068);
            break;
        }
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
      case 'chiefImpact': {
        // 低鼓点提示落地，保留高音区给下一次跳跃提示。
        const skill = event?.skill;
        if (skill === 'cage' || skill === 'knife') chime([85,80], .035, .11, .085);
        else if (['shards','pillar','pulse','eclipse','nova','meteor'].includes(skill)) {
          chime([83,78,73], .034, .24, .077);
          pop(56, 34, .14, .12);
        } else if (event?.move === 'quake' || skill === 'coconut' || skill === 'stone') {
          note(effects, 'bass', 56, now, .21, .23, 32, .004);
          pop(52, 37, .14, .13, skill === 'twin' ? .075 : 0);
        } else breeze(now, 1.35, .5, .39);
        break;
      }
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

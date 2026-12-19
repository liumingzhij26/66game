(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    view = $('#view'),
    layer = $('#layer'),
    S = window.SproutSound,
    Pad = window.SproutPad,
    narrator = window.SproutNarrator,
    display = window.SproutScreen,
    X = window.Expedition,
    K = window.SproutKingdom,
    F = window.SproutForge,
    Scouts = window.SproutScouts,
    Chiefs = window.SproutChiefs,
    meleeStyle = window.createBattle.melee,
    Post = window.SproutPost,
    Saga = window.SproutSaga,
    PetCoach = window.SproutPetCoach,
    MagicNums = window.SproutMagicNums,
    Placement = window.SproutPlacement,
    Synergy = window.SproutSynergy,
    Rush = window.SproutRush,
    Heatmap = window.SproutHeatmap,
    Pets = window.SproutSpirits,
    Friends = window.SproutCompanions,
    voice = window.SproutPetSound,
    Help = window.SproutPetHelp,
    Rain = window.SproutRainbow,
    Trail = window.StarTrail,
    Rescue = window.StarRescue,
    L = window.Lessons;
  const src = (n) => /^gear\d+$/.test(n) && F.get(+n.slice(4))
    ? window.WeaponArt.icon(+n.slice(4))
    : window.sproutArt?.[n] || window.ScoutArt.icon(n) || `assets/${n}.webp`;
  const art = (name, cls = 'icon', alt = '') =>
    `<img class="${cls}" src="${src(name)}" alt="${alt}" draggable="false">`;
  const sym = {
    sound:
      '<path fill="currentColor" stroke="none" d="M2 10a2 2 0 0 1 2-2h3l5-4q2-1 2 1v14q0 2-2 1l-5-4H4a2 2 0 0 1-2-2z"/><path d="M17 9q2 3 0 6m3-9q4 6 0 12"/>',
    mute: '<path fill="currentColor" stroke="none" d="M2 10a2 2 0 0 1 2-2h3l5-4q2-1 2 1v14q0 2-2 1l-5-4H4a2 2 0 0 1-2-2z"/><path d="M17 10l5 5m0-5-5 5"/>',
    gear: '<path d="M10 2h4l.65 2.5 2 .9 2.4-1 2.1 3.6-1.9 1.9.2 2.3 2.5 1.4-1.35 4-2.7-.2-1.7 1.5-.15 2.5-4.1.8L10.5 20l-2.3-.65-2.25 1.25-2.9-3.1 1.25-2.25-.55-2.3-2.1-1.4 1.15-4 2.5-.05L7 5.85l-.05-2.5z" fill="currentColor" stroke-width="1"/><circle cx="12" cy="12" r="4.2" stroke="none" fill="white"/>',
    full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" stroke-width="3.2"/>',
    shrink: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4" stroke-width="3.2"/>',
    play: '<path d="M4 4Q4 1 7 2l14 8q3 2 0 4L7 22q-3 1-3-2Z" stroke="#b55c11" stroke-width="1.5" fill="currentColor"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="5"/>',
    back: '<path stroke-width="3.4" d="M20 12H4m7-7-7 7 7 7"/>',
    close: '<path stroke-width="3.5" d="m5 5 14 14m0-14L5 19"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/><path d="M7 9V7a5 5 0 0 1 10 0v2"/><path d="M12 15v1" stroke="white"/>',
    check: '<path stroke-width="3.6" d="m4 12 5 5L20 6"/>',
    swap: '<path d="M4 8h16l-4-4m4 12H4l4 4"/>',
    right: '<path d="m8 5 8 7-8 7" stroke-width="4"/>',
    left: '<path d="m16 5-8 7 8 7" stroke-width="4"/>',
    jump: '<path d="M12 20V5M5 12l7-7 7 7" stroke-width="3.6"/>',
    help: '<path d="M7 8a5 5 0 1 1 7 4q-2 1-2 3m0 4v.15" stroke-width="3.2"/>',
    upload: '<path d="M12 15V4m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  };
  const svg = (n) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3">${sym[n]}</svg>`;
  const btn = (action, html, cls = 'btn', label = '', extra = '') =>
    `<button type="button" data-do="${action}" class="${cls}" ${label ? 'aria-label="' + label + '" title="' + label + '"' : ''} ${extra}>${html}</button>`;
  const round = (action, name, label) => btn(action, svg(name), 'round', label);
  const times = (number, fn) => Array.from({ length: number }, (_, i) => fn(i)).join('');
  const islands = [
    '风车草原',
    '樱桃花谷',
    '晴空海岸',
    '溪流花园',
    '枫糖小镇',
    '蘑菇森林',
    '冰雪乐园',
    '月光矿洞',
    '星辉城堡',
  ];
  const stages = ['初探', '寻宝', '试炼'];
  const islandOf = (n) => Math.ceil(n / 3),
    stageOf = (n) => ((n - 1) % 3) + 1;
  const label = (n) => `${islandOf(n)}-${stageOf(n)}　${islands[islandOf(n) - 1]}`;
  const powerNames = { magnet: '吸星磁力', wing: '飞翔之翼', rainbow: '彩虹冲刺' };
  const powers = ['magnet', 'wing', 'rainbow'];
  const fxNames = ['清风', '樱花', '泡泡', '秋叶', '星尘', '彩虹'];
  const cost = [0, 15, 45, 90, 160, 250];
  const allFacts = Array.from({ length: 9 }, (_, i) =>
    Array.from({ length: i + 1 }, (_, j) => [j + 1, i + 1]),
  ).flat();
  const saveKey = 'starseed.v1',
    photoKey = saveKey + '.avatar';
  const defaults = () => ({
    v: 1,
    stars: 0,
    levels: {},
    machines: [],
    windPaths: {},
    paidWaves: {},
    facts: {},
    expedition: X.blank(),
    recalls: {},
    buddyFacts: [],
    builds: {},
    checkpoint: null,
    kingdom: K.blank(),
    voyage: null,
    kingdomLast: false,
    days: {},
    solveDays: {},
    drill: null,
    warmup: null,
    kid: true,
    bookState: null,
    fx: 0,
    gear: 0,
    gold: 0,
    owned: [0],
    spirit: null,
    cafe: window.SproutCafe.clean(),
    post: null,
    petLessons: [],
    petVoice: null,
    chiefVoice: null,
    petBonds: {},
    trialDay: '',
    trialHalf: '',
    trialUsed: '',
    practice: 0,
    best: 0,
    music: true,
    cheerful: true,
    sfx: true,
    muted: false,
    read: false,
    voiceStyle: narrator.profile().id,
    voicePicked: false,
    auto: false,
    rainbow: true,
    gateLearned: false,
    trail: Trail.blank(),
    gateChain: 0,
    gateSides: '',
    controls: Pad.clean(),
    autoFull: true,
    buddy: true,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  let data = defaults(),
    avatar = '',
    canSave = true;
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved?.v === 1 && saved.levels && saved.facts) data = { ...data, ...saved };
    const photo = localStorage.getItem(photoKey);
    if (validPhoto(photo)) avatar = photo;
  } catch {
    canSave = false;
  }
  function validPhoto(url) {
    return typeof url === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(url);
  }
  let study,
    dirty = false,
    lastWrite = 0;
  function updatePosition() {
    if (page !== 'field' || !field || run !== (run?.chapter ? data.voyage : data.checkpoint) || run.atGate || run.lost || run.boss) return;
    const pos = field.position();
    if (pos.index !== run.idx) return;
    if (run.position?.x !== pos.x || run.position?.tile !== pos.tile || run.position?.index !== pos.index) {
      run.position = pos;
      dirty = true;
    }
  }
  function save() {
    updatePosition();
    dirty = false;
    lastWrite = Date.now();
    try {
      localStorage.setItem(saveKey, JSON.stringify(data));
      canSave = true;
    } catch {
      if (canSave) toast('这个浏览器不能存档，请在设置中备份进度');
      canSave = false;
    }
  }
  // 非最终战的首通奖独立于关卡断点保存。老存档可从进行中的波次恢复。
  function waveLedger({paidWaves,checkpoint,levels}) {
    const ledger = {};
    for (let n=10;n<=27;n++) {
      if (levels[n]) continue;
      const paid = Math.max(Number.isInteger(paidWaves?.[n]) ? paidWaves[n] : 0,
        checkpoint?.boss && checkpoint.n === n && Number.isInteger(checkpoint.wave) ? checkpoint.wave : 0);
      if (paid > 0 && paid < Math.ceil(n / 9)) ledger[n] = paid;
    }
    return ledger;
  }
  data.paidWaves = waveLedger(data);
  const cleared = () => Object.keys(data.levels).length;
  data.expedition = X.clean(data.expedition, cleared());
  data.controls = Pad.clean(data.controls);
  data.owned = F.inventory(data.owned);
  if (!data.owned.includes(data.gear)) data.gear = 0;
  const machineBadges = (list) => [...new Set(Array.isArray(list) ? list : [])].filter(i => Number.isInteger(i) && i > 0 && i <= 9);
  const windChoices = (raw, ids) => Object.fromEntries(ids.filter(id => typeof raw?.[id] === 'boolean').map(id => [id,raw[id]]));
  data.machines = machineBadges(data.machines);
  data.windPaths = windChoices(data.windPaths, data.machines);
  X.normalize(data.checkpoint);
  data.kingdom = K.clean(data.kingdom, data.levels);
  function cleanSpirit(d, raw) {
    d.cafe = window.SproutCafe.clean(raw.cafe);
    d.petLessons = Help.clean(raw.petLessons);
    d.petExplained = Help.explained(raw.petExplained, StudyTime.day());
    d.petBonds = Friends.memories(raw.petBonds);
    d.petTeach = PetCoach.clean(raw.petTeach);
    d.rush = Rush.clean(raw.rush);
    d.placementDone = raw.placementDone === true;
    // 保留旧存档里「各项声音都关掉」的选择，包括从备份导入的进度。
    d.petVoice = typeof raw.petVoice === 'boolean' ? raw.petVoice :
      !(raw.music === false && raw.sfx === false && raw.read === false);
    d.chiefVoice = typeof raw.chiefVoice === 'boolean' ? raw.chiefVoice : raw.sfx !== false;
    const today = StudyTime.day();
    d.trialDay = raw.trialDay === today ? today : '';
    d.trialHalf = !d.trialDay && raw.trialHalf === today ? today : '';
    d.trialUsed = raw.trialUsed === today ? today : '';
    const choice = raw.spirit ?? (d.kingdom.companion || d.expedition.pet ? '' : 'prince');
    d.spirit = !d.kingdom.companion && choice && choice !== 'cub' &&
      Pets.list(d, src).some(p => p.open && p.id === choice) ? choice : '';
  }
  cleanSpirit(data, data);
  data.post = Post.clean(data.post, data.facts);
  const totalStars = () => data.stars + Help.price * data.petLessons.length + data.cafe.spent;
  const kingdomOpen = () => K.unlocked(data.levels);
  const preferKingdom = () => kingdomOpen() && (!data.checkpoint || data.kingdomLast);
  const nextLevel = () => Math.min(cleared() + 1, 27);
  const levelStars = () => Object.values(data.levels).reduce((s, v) => s + v, 0);
  const progress = (key) => data.facts[key] || { total: 0, first: 0, streak: 0, miss: 0 };
  const weak = () =>
    Object.keys(data.facts)
      .filter((k) => progress(k).miss > (data.trail.helpOnly[k] || 0) && progress(k).streak < 2)
      .sort((a, b) => progress(b).miss - progress(a).miss || progress(a).streak - progress(b).streak);
  const review = window.SproutReview;
  // 2.0 只用一个练习槽。已经开始的隔天练习原样迁移，保留原题和选项。
  function splitPractice(d) {
    if (d.drill?.mode === 'recall' && !d.warmup) {
      d.warmup = d.drill;
      d.drill = null;
    }
  }
  splitPractice(data);
  data.trail = Trail.clean(data.trail, data.facts);
  const due = () => review.due(data.recalls, StudyTime.day());
  const retained = () => Object.keys(data.recalls).filter((k) => data.recalls[k].retained);
  const todayFacts = (event = 'solo') =>
    Object.keys(data.recalls).filter((k) => data.recalls[k][event] && data.recalls[k].day === StudyTime.day());
  const hasBuddy = () => !!(progress('6x6').total || data.builds[36]?.includes('6x6'));
  const buddyRank = () =>
    !hasBuddy() ? 0 : data.buddyFacts.length >= 9 ? 3 : data.buddyFacts.length >= 3 ? 2 : 1;
  const buddyNames = ['沉睡中', '小星星', '光环星', '皇冠星'];
  const stories = [
    '六六，捡起发光的武器，按住攻击吧！',
    '六六，去樱桃树下找一找宝箱吧！',
    '六六，海风来啦！试试按住跳跃滑翔。',
    '六六，跟着星星穿过溪流花园吧！',
    '六六，快看！晚霞把枫叶染红啦。',
    '六六，这座岛藏着你的专属口诀！',
    '六六，踩着雪花去找宝箱吧！',
    '六六，月亮邀请你来矿洞寻宝啦！',
    '六六，星辉城堡就在前面啦！',
  ];
  let page = '',
    panel = '',
    field = null,
    gamePad = null,
    gates = null,
    companion = null,
    rescue = null,
    run = null,
    plate = null,
    puzzle = null,
    lesson = null,
    modalBack = null,
    returnFocus = null,
    toastTimer,
    autoOn = false;
  const today = () => data.days[StudyTime.day()] || 0;
  function duration(ms) {
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600),
      m = Math.floor(sec / 60) % 60;
    return h ? `${h}时${m}分${sec % 60}秒` : m ? `${m}分${sec % 60}秒` : `${sec}秒`;
  }
  function shortTime() {
    const s = Math.floor(today() / 1000);
    return s >= 3600
      ? `${Math.floor(s / 3600)}时${Math.floor(s / 60) % 60}分`
      : s >= 60
        ? `${Math.floor(s / 60)}分${s % 60}秒`
        : s + '秒';
  }
  function studying() {
    if (panel === 'cafe') return !!$('.sheet.cafe[data-phase="serve"]');
    if (panel === 'picnic') return Post.waiting(data.post,StudyTime.day());
    if (panel === 'saga') return !!Saga.waiting(data.post.sagas, StudyTime.day());
    if (panel === 'petcoach' || panel === 'magicnums' || panel === 'placement' || panel === 'rush') return true;
    if (panel === 'plates') return !plate?.done;
    if (panel === 'secret' || panel === 'nova') return !!$('.vault[data-active="true"]');
    if (panel === 'trial') return !!$('.trial:not([data-phase=won])');
    if (panel === 'transfer') return true;
    if (panel === 'starlab' || panel === 'spiritlab') return true;
    if (panel === 'dojo') return !!$('.dojo[data-running="true"]');
    if (panel === 'breeze') return true;
    if (panel === 'machine') return !!$('.machine-host[data-active="true"]');
    if (panel === 'puzzle') return !!run && !run.result;
    if (panel) return false;
    return (
      ['book', 'bridge', 'maker'].includes(page) || (page === 'field' && !!field && !run?.atGate && !run?.lost)
    );
  }
  function solving() {
    if (panel === 'cafe' || panel === 'plates' || panel === 'picnic' || panel === 'saga' || panel === 'petcoach' || panel === 'placement' || panel === 'rush') return studying();
    if (panel === 'trial') return !!$('.trial:is([data-phase=ask],[data-phase=miss],[data-phase=practice])');
    if (panel === 'starlab') return !!rescue || !!$('.starlab[data-phase=try],.starlab[data-phase=slice]');
    if (panel) return ['puzzle', 'secret', 'nova', 'machine', 'transfer', 'breeze'].includes(panel);
    if (rescue) return true;
    if (page === 'field') return !!gates?.active() && !gates.asking() && !run?.chapter;
    if (page === 'book') return bookTab === 3;
    if (page === 'bridge') return !!$('.bridge:not(.br-crossed)');
    if (page === 'maker') return !!$('.maker[data-phase="build"], .maker[data-phase="answer"]');
    return false;
  }
  function startClock() {
    data.days = StudyTime.clean(data.days);
    data.solveDays = StudyTime.cleanSolving(data.solveDays, data.days);
    study = StudyTime.create({
      days: data.days,
      active: studying,
      solveDays: data.solveDays,
      solving,
      changed() {
        dirty = true;
      },
    });
  }
  function flush() {
    study.tick();
    updatePosition();
    if (dirty) save();
  }
  function showTime() {
    for (const el of document.querySelectorAll('[data-today]')) {
      const value = shortTime();
      if (el.textContent !== value) el.textContent = value;
    }
    for (const el of document.querySelectorAll('[data-solved-today]')) {
      const value = solveTime(StudyTime.day());
      if (el.textContent !== value) el.textContent = value;
    }
  }
  const solveTime = (key) => data.days[key] && data.solveDays[key] == null ? '—' : duration(data.solveDays[key] || 0);
  function history(week = 0) {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(now);
      date.setDate(now.getDate() - week * 7 - 6 + i);
      const key = StudyTime.day(date);
      return {
        key,
        ms: data.days[key] || 0,
        solved: data.solveDays[key] || 0,
        name: i === 6 && !week ? '今天' : date.getMonth() + 1 + '月' + date.getDate() + '日',
      };
    });
    const total = days.reduce((v, d) => v + d.ms, 0),
      peak = Math.max(...days.map((d) => d.ms), 60000);
    const older = Object.keys(data.days).some((k) => k < days[0].key);
    const solved = days.reduce((v, d) => v + d.solved, 0);
    modal(
      '六六的每日记录',
      `<div class="week-tools">${btn('history:' + (week + 1), svg('left'), 'adjust', '前七天', older ? '' : 'disabled')}<span>${days[0].key.replaceAll('-', '.')} － ${days[6].key.slice(5).replace('-', '.')}</span>${btn('history:' + (week - 1), svg('right'), 'adjust', '后七天', week ? '' : 'disabled')}</div>
     <div class="clock-head"><span>日期</span><i></i><span>活动总时长</span><span>解题与搭建</span></div>
     <div class="study-week">${days.map((d) => `<div data-date="${d.key}"><span>${d.name}</span><i><em style="width:${(d.ms / peak) * 100}%"></em></i><b>${duration(d.ms)}</b><strong>${solveTime(d.key)}</strong></div>`).join('')}</div>
     <div class="week-total">七天共 ${duration(total)}　·　其中解题与搭建 ${duration(solved)}</div>
     <p class="note">总时长包含赶路、战斗和看图鉴。解题与搭建从 3.0 起单独计时，旧记录用「—」表示。暂停、切到后台或 60 秒没操作后停止计时。</p>
     ${btn('close', '返回成长记录', 'btn gold')}`,
      report,
      'history',
      'history',
    );
  }
  function toast(msg) {
    const el = $('#notice');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  function celebrate(n = 50) {
    if (data.reduced) return;
    const box = $('#confetti');
    const colors = ['#ffe134', '#ff7182', '#53e5ec', '#a5e755', '#ff9035', '#bd94ff'];
    box.innerHTML = times(
      n,
      (i) =>
        `<i style="--x:${Math.random() * 100}%;--drift:${(Math.random() - 0.5) * 30}vw;--a:${Math.random() * 0.42}s;--d:${1 + Math.random() * 1.35}s;--c:${colors[i % 6]}"></i>`,
    );
  }
  function dust(n = 26) {
    return `<div aria-hidden="true" class="dust">${times(n, (i) => `<i class="spark" style="--w:${0.55 + (i % 6) * 0.235}vw;--l:${(i * 27.39 + 2) % 99}%;--t:${(i * 16.39 + 6) % 98}%;--a:-${i * 0.48}s;--d:${1.5 + (i % 4) * 0.57}s"></i>`)}</div>`;
  }
  const hero = (name = 'idle', cls = 'friend') =>
    avatar
      ? `<img class="${cls}" src="${avatar}" alt="我的角色">`
      : data.kid
        ? art('kid' + name, cls, '六六')
        : art(name, cls, '小芽');
  // 旧存档会自动写入 standard。换用新默认声线后，手动选回标准普通话也要记住。
  function savedVoice({ voiceStyle, voicePicked }) {
    if (voiceStyle === 'standard' && voicePicked !== true) return narrator.profile().id;
    return narrator.profile(voiceStyle).id;
  }
  data.voiceStyle = savedVoice(data);
  function hushPet() {
    if (companion) companion.hush();
    else voice.stop();
  }
  function quiet() {
    hushPet();
    narrator.stop();
  }
  const soundsOff = () => !data.music && !data.sfx && !data.read && !data.petVoice && !data.chiefVoice;
  const silent = () => data.muted || soundsOff();
  function speak(words, force = false) {
    if (!force && (!data.read || data.muted)) return;
    hushPet();
    narrator.say(words, data.voiceStyle, () => {
      if (force) toast('这段话暂时不能朗读，可以看文字或听内置口诀');
    });
  }
  function sync() {
    document.documentElement.classList.toggle('reduced', data.reduced);
    S.enable(data.music && !data.muted, data.sfx && !data.muted, data.cheerful);
    if (data.muted || !data.read) quiet();
    else if (!data.petVoice) hushPet();
  }
  function counter() {
    return btn(
      'report',
      art('star') + `<b>${data.stars}</b>`,
      'starcounter cream',
      '已收集 ' + data.stars + ' 颗星星，查看成长记录',
    );
  }
  function playerCard() {
    return btn(
      'report',
      `<span class="portrait liuliu">${art('liuliu', 'friend', '六六')}</span><strong>六六<small>Lv.${1 + cleared()}</small></strong><i></i>${art('star')}<b>${data.stars}</b>`,
      'player-card cream',
      '六六的成长记录，第 ' + (cleared() + 1) + ' 级，已收集 ' + data.stars + ' 颗星星',
    );
  }
  function soundBtn() {
    return round('sound', silent() ? 'mute' : 'sound', '声音开关');
  }
  function fullButton() {
    if (display.installed) return '';
    return display.active() ? round('full', 'shrink', '退出全屏') : round('full', 'full', '进入全屏');
  }
  function tools() {
    return `<div class="tools">${soundBtn()}${fullButton()}${round('settings', 'gear', '设置')}</div>`;
  }
  function fullscreenGuide() {
    const back = panel === 'pause' ? showPause : clearModal;
    modal('怎样全屏玩？',
      `<p>当前浏览器没有开启全屏，试试下面的方法。</p>
       <ol>${display.instructions().map(step => '<li>' + step + '</li>').join('')}</ol>
       <p class="note">换浏览器或从主屏幕进入前，请先在「设置 → 存档」下载存档，换好后再读取。</p>
       ${btn('close', '知道了', 'btn gold small')}`, back, 'full-help', 'fullHelp');
  }
  function clearModal() {
    view.classList.remove('show-quick');
    study?.tick();
    quiet();
    lesson?.destroy();
    lesson = null;
    layer.innerHTML = '';
    view.inert = false;
    panel = '';
    modalBack = null;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
    if (studying()) study.touch();
  }
  function modal(title, html, back = clearModal, cls = '', name = 'info') {
    gamePad?.reset();
    study.tick();
    $('#notice').classList.remove('show');
    hushPet();
    const keep = panel === name;
    // 同一个面板里试武器、换装时，保留当前滚动位置和键盘落点。
    const retain = keep && ['pack', 'armory', 'spirits', 'settings'].includes(name);
    const origin = retain && layer.contains(document.activeElement) && document.activeElement.dataset;
    const scroll = retain ? $('.sheet')?.scrollTop : 0;
    if (!panel) returnFocus = document.activeElement;
    panel = name;
    modalBack = back;
    view.classList.toggle('show-quick', cls === 'quick-prize');
    view.inert = cls !== 'quick-prize';
    layer.innerHTML = `<div class="shade${cls === 'quick-prize' ? ' quick-overlay' : ''}"><section class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1">${back ? round('close', 'close', '关闭') : ''}<h2>${title}</h2>${html}</section></div>`;
    const sheet = $('.sheet');
    if (['mail','stamps'].includes(name) || cls === 'number-pad') layer.firstElementChild.classList.add('post-shade');
    if (keep) sheet.style.animation = 'none';
    else layer.firstElementChild.classList.add('new-panel');
    if (scroll) sheet.scrollTop = scroll;
    const previous = origin && [...sheet.querySelectorAll('button:enabled')].find(b =>
      (origin.do && b.dataset.do === origin.do) || (origin.spirit && b.dataset.spirit === origin.spirit));
    const petAction = origin && name === 'spirits' && sheet.querySelector('[data-spirit=""],[data-join]');
    (previous || petAction || sheet).focus({ preventScroll: true });
    if (studying()) study.touch();
    else if (dirty) save();
  }
  function closeField() {
    companion?.destroy();
    companion = null;
    rescue?.destroy();
    rescue = null;
    gamePad?.destroy();
    gamePad = null;
    gates = null;
    field?.destroy();
    field = null;
  }
  function goto(name, html, music = 'home') {
    flush();
    closeField();
    clearModal();
    $('#notice').classList.remove('show');
    run = null;
    plate = null;
    puzzle = null;
    page = name;
    view.innerHTML = `<div class="screen ${name}">${html}</div>`;
    S.music(music);
    if (studying()) study.touch();
  }
  // 仅在当前这段竖屏操作中收起。转过屏或刷新后重新提示，不受旧版会话存储影响。
  const portrait = matchMedia('(orientation: portrait)');
  function resetRotation() {
    if (!portrait.matches) $('#app').classList.remove('rotate-muted');
  }
  window.addEventListener('resize', resetRotation);
  if (portrait.addEventListener) portrait.addEventListener('change', resetRotation);
  else portrait.addListener?.(resetRotation);
  function rotateTip(place = 'home') {
    const icon = `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
        <path d="M8 12a14 14 0 0 1 22-3m-1-6 1 6-6 1" stroke="#ffdf60" stroke-width="2.8"/>
        <g class="tip-phone">
          <rect x="5" y="15" width="30" height="18" rx="4" fill="#55d8f6" stroke="white" stroke-width="2.5"/>
          <path d="M30.5 22v4" stroke="#075385" stroke-width="2.5"/>
          <path d="m18 17 2 4.5 5 .6-3.6 3.6.9 4.7-4.3-2.3-4.3 2.3.9-4.7-3.6-3.6 5-.6z" fill="#ffe25b"/>
        </g>
      </svg>`;
    if (place === 'field') return btn('dismissRotate', icon + '<b>横屏玩</b>', 'rotate-tip play-rotate', '建议横屏玩，点此收起提示');
    const close = place === 'home' ? btn('dismissRotate', svg('close'), 'dismiss-rotate', '关闭横屏提示') : '';
    return `<aside class="rotate-tip" aria-label="横屏提示">${icon}
      <span>把手机横过来，<b>横屏玩！</b></span>${close}</aside>`;
  }
  function warmLabel() {
    if (data.warmup) return data.warmup.mode === 'bonus' ? '继续加练' : '继续隔天挑战 · 第 ' + (data.warmup.idx + 1) + ' 题';
    return '隔天挑战 · ' + Math.min(5, due().length) + ' 题';
  }
  // 首页前四个入口顺序固定。菜单只占横屏插画左侧，不能按设备宽度直接排七列。
  const mainEntries = ['map', 'book', 'petHome', 'shop'];
  const extraEntries = ['machines', 'atlas', 'pack'];
  const homeEntries = {
    map: ['map', '地图', '冒险地图'],
    book: ['book', '口诀', '口诀图鉴'],
    petHome: [null, '灵宠', '灵宠乐园'],
    shop: ['gear8', '武器', '武器商店'],
    machines: ['isle3', '机关', '九岛机关'],
    atlas: ['dragon', '变身', '变身图鉴'],
    pack: ['bag', '背包', '我的背包'],
    more: ['chest', '更多', '更多玩法'],
  };
  function homeEntry(id, full) {
    const [image, short, name] = homeEntries[id];
    const icon = image ? art(image) : '<img class="icon" alt="" src="' + window.SpiritArt.prince('happy') + '">';
    const wallet = id === 'shop' ? '<b class="wallet"></b>' : '';
    return btn(id, icon + '<span>' + (full ? name : short) + '</span>' + wallet, '', name,
      id === 'more' ? 'aria-haspopup="dialog" aria-expanded="false"' : '');
  }
  function updateWallet() {
    const wallet = $('.home-nav .wallet');
    if (!wallet) return;
    wallet.textContent = data.gold > 9999 ? '9999+' : data.gold;
    const free = !data.owned.some(i => i >= 5);
    wallet.parentElement.classList.toggle('has-free-weapon', free);
    wallet.parentElement.setAttribute('aria-label', '武器商店，' + data.gold + ' 金币');
  }
  function fitHomeNav() {
    if (page !== 'home') return;
    const nav = $('.home-nav');
    if (!nav) return;
    const width = nav.clientWidth;
    const mode = width < 448 || innerHeight < 540 ? 'compact' : width < 540 ? 'short' : 'full';
    if (nav.dataset.layout === mode) return;
    // 转屏时只更新菜单。商店、练习等已打开的内容留在原处。
    if (panel === 'navMore') modalBack();
    const active = nav.contains(document.activeElement) && document.activeElement.dataset.do;
    const restore = returnFocus && nav.contains(returnFocus) && returnFocus.dataset.do;
    const ids = mainEntries.concat(mode === 'compact' ? ['more'] : extraEntries);
    nav.dataset.layout = mode;
    nav.innerHTML = ids.map(id => homeEntry(id, mode === 'full')).join('');
    updateWallet();
    const target = id => nav.querySelector('[data-do="' + id + '"]') || nav.children[mainEntries.length];
    if (active) target(active).focus({ preventScroll: true });
    if (restore) returnFocus = target(restore);
  }
  window.addEventListener('resize', fitHomeNav);
  if (window.ResizeObserver) new ResizeObserver(fitHomeNav).observe($('#app'));

  function showMore() {
    const toggle = $('.home-nav [data-do="more"]');
    if (!toggle || panel) return;
    toggle.setAttribute('aria-expanded', 'true');
    function closeMore() {
      toggle.setAttribute('aria-expanded', 'false');
      clearModal();
    }
    modal('更多玩法', '<div class="more-grid">' + extraEntries.map(id => homeEntry(id, true)).join('') + '</div>',
      closeMore, 'more-panel', 'navMore');
    returnFocus = toggle;
    const shade = layer.firstElementChild;
    shade.classList.add('more-shade');
    shade.addEventListener('click', e => { if (e.target === shade) closeMore(); });
  }
  let homeDate, delivered, monthOffset = 0;
  function deliverMail() {
    if (opening || data.post.opened || delivered === homeDate) return;
    delivered = homeDate;
    $('.mail-new')?.classList.add('mail-arriving');
  }
  function planToday() {
    const forms = X.forms.filter(f => X.unlocked(data.expedition,cleared(),f));
    return Post.today(data.post,StudyTime.day(),forms,data.expedition.form);
  }
  function markWish(task) {
    const day = StudyTime.day();
    if (day !== data.post.day) planToday();
    if (!Post.mark(data.post,day,task)) return;
    save();
    const stamped = data.post.stamps.includes(day);
    if (stamped) { S.play('unlock'); celebrate(36); }
    toast(stamped ? '两个心愿完成！六六今日印章已盖好' : (task === 'math' ? '数学' : '冒险')+'小愿实现啦！');
    const label = $('.mail-count');
    if (label) label.textContent = stamped ? '已盖章' : '1/2';
  }
  function showMail() {
    quiet();
    const plan = planToday(), p = data.post;
    if (!p.opened) { p.opened = true; save(); }
    $('.mail-new')?.classList.remove('mail-new');
    const queue = due().slice(0,5);
    const basket = Post.waiting(p,p.day) ? window.SproutPlates.basket() : '';
    const waitingSaga = !basket ? Saga.waiting(p.sagas, p.day) : null;
    const sagaEp = waitingSaga ? Saga.get(waitingSaga.island) : null;
    const math = p.math ? (p.orchard?.done===p.day || p.sagas?.some(s=>s.done===p.day) ? '数学小愿已完成' : '今天的口诀已找回') :
      data.warmup ? '接着练第 '+(data.warmup.idx+1)+' 题' :
      queue.length ? '帮我找回 '+ queue.length +' 句口诀' : basket ? '分一分果园的桃子' :
      sagaEp ? sagaEp.title :
      weak().length ? '再试一句易错口诀' : '教我算一道题';
    const hand = !data.warmup && p.ready.length > 0;
    modal('小芽的每日来信',Post.letter(p,plan,{art,svg,btn,math,hand,basket,saga:sagaEp,coach:true,order:Post.preview(p,queue),quest:F.get(plan.weapon).name}),
      clearModal, 'post-letter','mail');
  }
  function showStamps() {
    planToday();
    modal('星芽手账',Post.calendar(data.post,StudyTime.day(),monthOffset,{btn,svg,art}),
      showMail,'post-book','stamps');
  }
  function wishMath(hand) {
    planToday();
    const p = data.post;
    if (data.warmup) return resumeDrill('warmup');
    const queue = due().slice(0,5);
    const typed = hand && p.ready.length;
    if (!typed && !queue.length && Post.waiting(p,p.day)) return showPicnic();
    if (!typed && !queue.length && Saga.waiting(p.sagas,p.day)) return showSaga();
    if (queue.length && (!typed || queue.some(k => p.ready.includes(k)))) return practice('recall',!!typed);
    // 自选单句也复用隔天练习槽，不覆盖普通练习，更不会额外发工坊勋章。
    const choices = typed ? shuffled(p.ready).sort((a,b) => Number(p.shiny.includes(a))-Number(p.shiny.includes(b))) : [];
    const key = choices[0] || weak()[0] || shuffled(Object.keys(data.facts))[0] || '2x3';
    const [a,b] = key.split('x').map(Number);
    practice('bonus',!!typed,L.make(a,b,typed ? 'calc' : 'array'));
  }
  function showSaga(island, completed = false) {
    const p = data.post, day = StudyTime.day();
    const entry = island
      ? p.sagas.find(s => s.island === island && (s.done === day || (!s.done && day > s.day)))
      : Saga.waiting(p.sagas, day);
    if (!entry) return showMail();
    const ep = Saga.get(entry.island);
    const partner = orchardFriend(entry.pet);
    const back = () => { if (!completed || !offerRest(showMail)) showMail(); };
    modal(completed ? ep.title + ' · 完成啦！' : ep.title,
      Saga.render(entry, partner, { art, btn }), back, 'saga-sheet', 'saga');
    if (completed) {
      celebrate(24);
      speak(ep.win);
    } else if (!entry.pick) speak(ep.prompt);
  }
  function pickSaga(island, n) {
    if (panel !== 'saga') return;
    study.tick();
    const day = StudyTime.day();
    if (!Saga.answer(data.post.sagas, island, day, n)) return;
    const ep = Saga.get(island);
    const done = n === ep.answer;
    save();
    S.play(done ? 'correct' : 'click');
    showSaga(island, done);
    if (done && !data.warmup && !due().length) markWish('math');
  }
  function openPetCoach(pet, back = showMail) {
    quiet();
    const roster = Pets.list(data, src);
    const student = pet || roster.find(p => p.id === activeSpirit() && p.open) || roster[0];
    const nextFact = (exclude = '') => PetCoach.pickFact(weak(), due(), Object.keys(data.facts), exclude);
    PetCoach.open({
      data, pet: student, fact: nextFact(), modal, art, svg, save, back, nextFact,
      sound: name => S.play(name),
      speak: words => speak(words),
      tick: () => study.tick(),
    });
  }
  function wishAdventure() {
    const plan = planToday();
    if (data.post.adventure) return showMail();
    if (plan.form) return openAtlas(plan.form.id,showMail);
    shop.open({back:showMail,data,tier:cleared(),battle:null,preview:plan.weapon});
    $('.forge-test')?.classList.add('mail-target');
  }
  function orchardFriend(id) {
    const spirit = Pets.list(data,src).find(p=>p.id===id && p.open);
    if (spirit) return spirit;
    const visitor = X.creatures.find(c=>c.id===id && X.allowedPet(data.expedition,id));
    return visitor ? {id,name:visitor.name,src:src(id)} : null;
  }
  function showPicnic(completed = false) {
    const p = data.post, day = StudyTime.day();
    if (!Post.waiting(p,day) && !(completed && p.orchard?.done === day)) return showMail();
    const partner = orchardFriend(p.orchard.pet);
    const back = () => { if (!completed || !offerRest(showMail)) showMail(); };
    modal(completed ? '野餐开始啦！' : '果园里的野餐',
      window.SproutPlates.picnic(p.orchard.pick,partner,{art,btn}),back,'plates-sheet picnic-sheet','picnic');
    if (completed) {
      celebrate(24);
      speak('每人四个，正好分完！谢谢六六！');
    } else if (!p.orchard.pick) speak('还记得果园里那一篮桃子吗？十二个桃子，平分给三个伙伴，每人几个？');
  }
  function sharePeaches(n) {
    if (panel !== 'picnic') return;
    study.tick();
    const day = StudyTime.day();
    if (!Post.share(data.post,day,n)) return;
    const done = n === 4;
    save();
    S.play(done?'correct':'click');
    showPicnic(done);
    // 到期的隔天练习、已开始的复习都不能用故事跳过。故事不计金币、答题数或宠物喂食。
    if (done && !data.warmup && !due().length) markWish('math');
  }
  function eyeSettings() {
    modal('护眼小闹钟','<p>按今天的活动时间提醒一次。等答完题或闯完关，小芽再来陪六六休息。</p>'+
      '<div class="alarm-choices">'+[0,15,20,30].map(n=>btn('alarm:'+n,n?n+' 分钟':'关闭',
      'btn '+(data.post.alarm===n?'gold':''),'','aria-pressed="'+(data.post.alarm===n)+'"')).join('')+
      '</div><p class="note">今天已活动 '+shortTime()+' · '+(data.post.rested === StudyTime.day() ? '今天已提醒过' : '进度自动保存')+'</p>'+
      btn('close','选好了','btn blue'),settings,'eye-settings','eyeSettings');
  }
  function offerRest(next) {
    study.tick();
    const day = StudyTime.day();
    if (!Post.shouldRest(data.post,day,today())) return false;
    data.post.rested = day;
    save();
    quiet();
    const roster = Pets.list(data,src);
    const partner = roster.find(p => p.id === activeSpirit() && p.open) ||
      (data.expedition.pet ? {id:data.expedition.pet,src:src(data.expedition.pet),name:'小伙伴'} : roster[0]);
    window.SproutNap.show({modal,art,btn,pet:partner,minutes:Math.floor(today()/60000),reduced:data.reduced,home,
      resume() { clearModal(); next?.(); }});
    // 这是伙伴的晚安对白。即使家长关闭自动读题，也可以单独保留灵宠说话。
    if (data.petVoice && !data.muted) narrator.say(window.SproutNap.quote,'soft',()=>{});
    return true;
  }
  function home() {
    const firstLoad = !homeDate;
    homeDate = StudyTime.day();
    const plan = planToday();
    const warmup = data.warmup || (due().length && !Object.values(data.recalls).some((r) => r.day === StudyTime.day()));
    const ordinary = data.drill
      ? btn('keepPractice', art('book') + '继续练习 · 第 ' + (data.drill.idx + 1) + ' 题', 'drill-resume btn')
      : '';
    const letter = '<i class="mail-slot" aria-hidden="true">'+(!data.post.opened ? art(plan.sender[1],'mail-guest') : '')+Post.envelope+'</i>';
    const mail = btn('mail',letter+'小芽的来信<b class="mail-count">'+(plan.count===2?'已盖章':plan.count+'/2')+'</b>',
      'drill-resume btn home-mail'+(!data.post.opened?' mail-new':''),'小芽的每日来信');
    const quick = warmup ? btn('warmup',data.warmup?'续练':'复习','btn mail-resume',warmLabel()) : '';
    const practiceLink = '<div class="two-drills mail-dock'+(ordinary?' has-drill':'')+'">'+mail+quick+ordinary+'</div>';
    const cover = avatar ? 'field' : data.kid ? 'covernew' : 'cover';
    goto(
      'home',
      art(cover, 'sky') + (avatar ? '' : art(cover, 'cover-edge')) +
        (avatar ? hero('jump', 'custom-cover') : '') +
        dust(29) +
        `<div class="top"><div class="profile-tools">${playerCard()}${btn('days', '今日活动 <b data-today>' + shortTime() + '</b>', 'time-chip')}</div>${tools()}</div>
 <div class="home-body">
  ${art('logo', 'logo', '星芽奇旅 · 九九乘法大冒险')}
  ${rotateTip()}
  ${btn('start', svg('play') + (preferKingdom() ? (data.voyage ? '继续进阶' : '进阶冒险') : data.checkpoint || cleared() ? '继续冒险' : '开始冒险'), 'start-btn')}
  ${practiceLink}
  <nav class="home-nav" aria-label="冒险菜单"></nav>
 </div>`,
    );
    if (avatar) $('.home').classList.add('user');
    else if (data.kid) $('.home').classList.add('with-liu');
    if (practiceLink) $('.home').classList.add('unfinished');
    fitHomeNav();
    if (!firstLoad) deliverMail();
  }
  function header(title, back = 'home', right = counter()) {
    return `<div class="top sub">${round(back, 'back', '返回')}<h1>${title}</h1>${right}</div>`;
  }
  function settings() {
    quiet();
    const items = [
      ['music', '背景音乐'],
      ['sfx', '游戏音效'],
      ['read', '自动读题'],
      ['petVoice', '灵宠说话'],
      ['chiefVoice', '首领说话'],
      ['auto', '自动前进'],
      ['rainbow', '彩虹门 · 新关卡'],
      ...(!display.installed ? [['autoFull', '自动全屏']] : []),
      ['reduced', '减少动效'],
    ];
    modal(
      '游戏设置 · 6.0',
      `<div class="theme-picker" role="group" aria-label="冒险配乐">
        <span>冒险配乐</span>
        ${btn('theme:new', art('star') + '六六，出发啦！', 'theme-option', '六六，出发啦！', 'aria-pressed="' + data.cheerful + '"')}
        ${btn('theme:classic', '经典', 'theme-option', '经典配乐', 'aria-pressed="' + !data.cheerful + '"')}
      </div>
      <div class="set-list">${items.map(([k, t]) => btn('toggle:' + k, `<span>${t}</span><i></i>`, 'toggle', '', 'role="switch" aria-checked="' + data[k] + '"')).join('')}
      ${btn('eyeSettings', '护眼小闹钟 · '+(data.post.alarm ? data.post.alarm+'分' : '关')+svg('right'),'toggle alarm-change')}
      ${btn('voices', '读题声音 · ' + narrator.profile(data.voiceStyle).name + svg('right'), 'toggle voice-change')}
      ${btn('challenge', '动作难度 · ' + X.difficulty[data.expedition.mode] + svg('right'), 'toggle difficulty-change')}</div>
 <div class="row settings-links">${btn('pad', '手机操作', 'btn small blue')}${btn('help', '怎么玩', 'btn small')}${btn('replayIntro', '重播开场', 'btn small')}${btn('backup', '存档', 'btn small')}</div>
 ${canSave ? '' : '<p class="note">当前无法保存，请及时备份</p>'}`,
      clearModal,
      'settings',
      'settings',
    );
  }
  function controlBar(middle = '') {
    return `<div class="control-bar">
       <div class="move">${btn('left', svg('left'), 'round hold', '向左走')}${btn('right', svg('right'), 'round hold', '向右走')}</div>
       ${middle}
       <div class="actions">${btn('attack', art('gear0') + '<span>攻击</span>', 'round hold', '攻击，按住连发')}${btn('jump', svg('jump') + '<span class="jump-caption">跳跃</span>', 'round hold', '跳跃，连点可在空中连跳，按住滑翔过沟')}</div>
     </div>`;
  }
  function padSettings() {
    Pad.settings({
      modal, art, btn, svg, controls: data.controls, sound: S,
      back: page === 'field' ? showPause : settings,
      change() {
        if (gamePad) Pad.apply(view.querySelector('.control-bar'), data.controls);
        save();
      },
    });
  }
  function practiceYard() {
    window.SproutPractice.open({
      modal, art, picture, sound: S, reduced: data.reduced, controls: data.controls,
      back: padSettings, svg, btn, controlBar,
      mount: (root, onKey, onWalk) => Pad.mount(root, onKey, onWalk, data.controls),
    });
  }
  function voices() {
    modal('读题声音',
      `<p>点一种声音试听，游戏会记住你的选择。</p>
       <div class="voice-options" role="group" aria-label="选择读题声音">
        ${narrator.profiles.map(p => btn('voice:' + p.id,
          art(p.art) + '<b>' + p.name + '</b><span>' + svg('sound') + '试听</span>',
          'voice-option', p.name + '，选择并试听', 'aria-pressed="' + (data.voiceStyle === p.id) + '"')).join('')}
       </div>
       <div class="row">${btn('toggle:read','<span>自动读题</span><i></i>','toggle','','role="switch" aria-checked="' + data.read + '"')}
       ${btn('close','选好了','btn gold small')}</div>
       <p class="note">游戏内置了酷霸之子的配音。未收录的长句由本机普通话朗读。</p>`,
      settings, 'voices', 'voices');
  }
  function help(back = settings) {
    modal(
      '冒险小指南',
      `<div class="explain"><p>${art('star')} 向右走，收集星星。空中也能一直点跳跃。过沟时按住跳跃，快掉下去会自动再跳，到了平台上方就能落地。</p>
 <p>${art('kidjump')} 点「手机操作」可以去训练场。用儿童大按键时，左手滑动换方向，右手按住攻击滑到跳跃，边打边跳。</p>
 <p>${art('gear0')} 碰到发光的武器就能捡起，点武器名切换。近战要靠近再打，按住能连招。想隔着沟打，就换魔杖或枪。</p>
 <p>${art('gear8')} 点首页的「武器」就能进商店免费试招。第一件基础武器任选，攒金币可以进化。暂停后打开武器库，还能换回以前的招式。</p>
 <p>${art('gem')} 从第 2 关开始，彩虹门会替换部分宝箱。看算式，点数字过桥。键盘按 1 选上门、2 选下门。桥头会等你选好，没想好就点提示。</p>
 <p>${art('star')} 独立选对得 5 颗星和 3 秒冲刺。连对 3 次得护盾，5 次迎来星星雨。提示免费，点灵宠可请它带路。过门后在暂停页能回看讲解。</p>
 <p>${art('dragon')} 刚好多一列或少一列时，点星柱或按跳跃，帮小龙修桥。小龙也能免费接力。隔天试试新故事，自己答对就能在桥上插旗！</p>
 <p>${petIcon()} 在「灵宠乐园」选伙伴。讲解和重看都免费。确认让它代答才花 3 颗星，同一题只收一次。</p>
 <p>${art('hedgehog')} 看到叹号就准备跳！小怪发射的光球，可以跳过去，也能按住攻击打掉。</p>
 <p>${art('gear5')} 遇见带武器的小怪后，就能在怪物图鉴里查看它在哪儿出没。打赢它，点发光的「换」或按 K，就能在本关试用它的武器。</p>
 <p>${art('heart')} 第一关开箱前有云朵接住你。之后掉进深谷或爱心用光，可以从旗子复活。答对宝箱题能恢复一颗心。</p>
 <p>${art('rex')} 走完 5 段路后挑战首领。看到「跳！」就起跳，看到「反击！」就攻击。连招要躲两次，打赢能拿金币买武器！</p>
 <p>${art('crown')} 每座岛的第 3 关有特别首领。留意头顶的招式和脚下的落点。被笼子困住时，跳一下或按攻击就能出来。最后一岛要连赢三战，每战都会回满爱心。</p>
 <p>${art('chest')} 第 3 段路开箱后自己选路。想吸星星就去花园，想滑翔得更远就走云路。</p>
 <p>${art('crown')} 在冒险地图点「9 × 19」，可以先看看星狮王国的十座岛。闯过九九冒险全部 27 关，就能出发！进阶宝箱自动打开，第 3 段会放一次乘法动画。想挑战自己可以点「我来试试」。</p>
 <p>${petIcon()} 去灵宠乐园摸摸头、击个掌、选故事。点亮四颗心，伙伴身边会有星光。路上点伙伴或按 H 就能打招呼。</p>
 <p>${art('gear5')} 在武器商店选下一种进化，进试炼连对三题就能免费升级。完成隔天挑战可半价进化一次，全靠自己答对就免费。勋章当天有效。</p>
 <p>${art('gear22')} 回风弯刀出招时看一看，交换两个数，乘积不变。主线连对三题，下一段星光爆裂和时光爆裂共多一次充能。</p>
 <p>${art('bag')} 首页有「更多」宝箱时，点一下就能找到九岛机关、变身图鉴和我的背包。大屏上可以直接点它们。</p>
 <p>${art('isle3')} 九座岛藏着九个乘法机关。想试试星桥选路？点「九岛机关」里的灯塔。主线过桥后，星光会照亮首领的第一招。</p>
 <p>${art('jump')} 首领出招太快？点「小芽慢动作」放慢躲招。第一次失败就能跟小芽练一招。用剑弹回飞弹，用锤子敲碎震波！想考考爸爸，可以去图鉴的练习场造桥。</p>
 <p>${art('cup')} 完成一关得 1 枚星章。独立答对至少 3 题、收集至少 15 颗星星，各多得 1 枚。</p>
 <p>${art('dragon')} 点「变身图鉴」挑选新能力，暂停时也能换。怪物图鉴共有 24 种小怪，遇见 12 种就能获得浮岛探险家称号。</p>
 <p>${art('gem')} 打开第一个宝箱，看看天空中发光的小岛。点它去找隐藏宝藏，也能在图鉴中回来继续。</p>
 <p>${art('bulb')} 点「星光魔法」暂停时间。算出小怪总数，清除当前路段的小怪，或在首领战恢复爱心并获得保护。</p>
 <p>${art('bag')} 收集的星星能解锁背包里的新拖尾。点口诀图鉴可以自由练习。</p></div>
 <p class="note">← → 移动，空格跳跃，J 攻击，K 换武器，数字 1、2、3 选答案。自动前进会帮你跳跃和战斗。</p>${btn('close', '知道啦', 'btn gold')}`,
      back,
      'help',
    );
  }
  const covered = () => allFacts.filter(([a,b]) => progress(L.key(a,b)).first > 0).length;
  // 只补没独立做过的题，借用该口诀所在关卡的固定位置。不会挤掉机关和原本的复习题。
  function footprints() {
    const missing = allFacts.map(([a,b]) => L.key(a,b)).filter(k => !progress(k).first);
    const trail = data.trail;
    const rows = Object.entries(trail.bridges);
    const flags = rows.filter(([,b])=>b.flag).length;
    const pending = rows.filter(([k,b])=>!b.flag && b.day < StudyTime.day() && Trail.freshToday(trail,k) &&
      (Trail.advanced(k) || data.recalls[k]?.day < StudyTime.day()));
    const plus = Object.keys(trail.log).filter(Trail.advanced);
    const count = event => plus.filter(id => trail.log[id][event]).length;
    const current = data.checkpoint;
    const choices = missing.map(k => {
      const {n,idx} = Trail.route(k);
      if (n > nextLevel()) return '';
      const past = current?.n === n && (current.boss || current.idx > idx || current.idx === idx && current.result);
      return btn('track:' + k, k.replace('x',' × ') + '<small>' + (past ? '下次再跑' :
        islandOf(n) + '-' + stageOf(n)) + '</small>', 'track-choice', '', past ? 'disabled' : '');
    }).join('');
    const badge = ([k,b]) => btn('transfer:' + k, art('dragon') + b.size + ' × ' + b.count + '　换个故事', 'btn small gold');
    modal('星桥足迹',
      '<div class="trail-overview">' + art('dragon') + '<div><b>独立答对 ' + covered() + ' / 45 句</b>' +
      '<p>修好 ' + rows.length + ' 座桥　·　获得 ' + flags + ' 面旗</p></div></div>' +
      (pending.length ? '<div class="trail-due"><b>隔天挑战</b>' + pending.map(badge).join('') + '</div>' : '') +
      (choices ? '<p>选一句还没独立答对的口诀，去它所在的关卡找宝箱。</p><div class="track-grid">' +
        choices + '</div>' : missing.length ? '<p>已开放的口诀都答对过啦！去下一关找新口诀吧。</p>' :
        '<p>九九口诀全部独立答对过啦！隔天换个故事再试试。</p>') +
      (rows.length ? '<div class="trail-postcards">' + rows.map(([k,b]) =>
        '<div>' + Trail.stamp({bridges:{[k]:b}}, Trail.advanced(k) ? b.count : b.island, Trail.advanced(k)) +
        '<strong>' + b.size + ' × ' + b.count + '</strong><small>' +
        (Trail.advanced(k) ? K.route(b.count).title : islands[b.island-1]) + (b.flag ? ' · 已插旗' : ' · 已通桥') + '</small></div>').join('') + '</div>' : '') +
      (kingdomOpen() ? '<p>进阶篇单独记录　看过动画 ' + data.kingdom.seen.length + '/90　独立答对 ' +
        count('solo') + ' 题　借助完成 ' + count('help') + ' 题　自己改对 ' + count('correct') + ' 题</p>' : '') +
      btn('close','返回','btn small'), page === 'map' ? clearModal : report, 'trail-page','footprints');
  }
  function track(id, confirm) {
    const route = Trail.route(id);
    if (!route || route.n > nextLevel() || progress(id).first) return;
    const cp = data.checkpoint;
    if (cp && cp.n !== route.n && !confirm) {
      return modal('去找这句口诀吗？', '<p>前往' + label(route.n) + '后，原关卡需要重新跑。已获得的星星和金币会保留。</p>' +
        '<div class="row">' + btn('close','先留在这里') + btn('confirmTrack:'+id,'出发','btn gold') + '</div>', footprints);
    }
    launch(route.n, false, false, 0, id);
  }
  // 星桥的隔天小故事不发金币或星星。当天首次无提示答对才在地图上插旗。
  function transfer(id) {
    const b = data.trail.bridges[id];
    const day = StudyTime.day();
    if (!b || b.flag || b.day >= day) return footprints();
    const plus = Trail.advanced(id), a = b.size, n = b.count;
    const q = plus ? {a,b:n,answer:a*n,options:shuffled([a*n,a*(n-1),a*(n===19?n-2:n+1)])} : L.make(a,n,'story',0);
    const prompt = plus ? n + ' 辆小车，每辆坐 ' + a + ' 人，一共坐了多少人？' : q.prompt;
    const canFlag = Trail.freshToday(data.trail,id,day) && (plus || data.recalls[id]?.day < day);
    modal('小龙的新故事', '<div class="trail-tale">' + art('dragon') + '<b>' + prompt + '</b></div>' +
      '<div class="answers">' + q.options.map(v=>'<button class="choice" data-story="' + v + '">' + v + '</button>').join('') +
      '</div><p role="status" class="tale-result">自己试一试，跳过也没关系。</p>' +
      btn('close','下次再来','btn small tale-back'),footprints,'tale-sheet','transfer');
    let settled = false;
    $('.tale-sheet .answers').addEventListener('click', e => {
      const button = e.target.closest('[data-story]');
      if (!button || settled || button.disabled) return;
      const correct = Number(button.dataset.story) === q.answer;
      settled = true;
      const independent = correct && canFlag && day === StudyTime.day();
      if (plus) {
        Trail.note(data.trail,q,independent ? 'solo' : correct ? 'help' : 'attempt');
        if (independent) Trail.flag(data.trail,id);
      } else {
        const f = progress(id);
        f.total++;
        if (independent) { f.first++; f.streak++; }
        else { f.streak = 0; f.miss++; }
        data.facts[id] = f;
        Trail.publish(data,q,independent,{missed:!correct, assisted:correct && !independent});
      }
      for (const item of layer.querySelectorAll('[data-story]')) {
        item.disabled = true;
        if (Number(item.dataset.story) === q.answer) item.classList.add('right');
      }
      if (!correct) Trail.note(data.trail,q,'view');
      $('.tale-result').textContent = a + ' × ' + n + ' = ' + q.answer + '　' +
        (b.flag ? '小龙帮你插上小旗啦！' : correct ? '答对啦！改天再试。' : n + ' 组，每组 ' + a + ' 个。隔天再试试！');
      $('.tale-back').textContent = '收好足迹';
      if (b.flag) celebrate(30);
      S.play(correct ? 'correct' : 'hint');
      save();
      if (page === 'map' && b.flag) {
        const mark = $('[data-do="island:' + b.island + '"] .trail-mark');
        if (mark && !plus) mark.outerHTML = Trail.stamp(data.trail,b.island);
      }
    });
  }
  function report() {
    flush();
    const facts = Object.values(data.facts),
      total = facts.reduce((s, p) => s + p.total, 0),
      first = facts.reduce((s, p) => s + p.first, 0);
    modal(
      '六六的成长记录',
      `<button class="row trophy" data-do="footprints">${art('cup')}<span>${cleared()} / 27 关　·　${levelStars()} / 81 枚星章<small>星桥足迹　独立答对 ${covered()} / 45 句 ›</small></span></button>
 ${btn('history', `<span>今日总时长 <b data-today>${shortTime()}</b></span><span>解题与搭建 <b data-solved-today>${solveTime(StudyTime.day())}</b></span>${svg('right')}`, 'today-report', '查看冒险与练习总时长及解题与搭建时长')}
 <div class="stats">${[
   [total, '累计答题'],
   [total ? Math.round((first / total) * 100) + '%' : '—', '独立答对率'],
   [retained().length + '/45', '隔天还记得'],
   [data.best, '最高连对'],
 ]
   .map(([v, t]) => `<div><b>${v}</b>${t}</div>`)
   .join('')}</div>
 ${btn('recall', '今天独立算对 ' + todayFacts().length + ' 句　·　隔天再练 ' + due().length + ' 句' + svg('right'), 'recall-link')}
 <div class="review-list">${
   weak().length
     ? '建议复习　' +
       weak()
         .slice(0, 6)
         .map((k) => k.replace('x', ' × '))
         .join('、')
     : '暂时没有需要复习的错题'
 }</div>
 ${btn(hasBuddy() ? 'buddyPage' : 'buddy', art('star') + (hasBuddy() ? '六六星 · ' + buddyNames[buddyRank()] + '　伙伴成长' : '用 6 × 6 唤醒六六星') + svg('right'), 'companion')}
 ${kingdomOpen() ? btn('kingdom', art('crown') + '星狮王国　' + data.kingdom.cleared + '/10 关　·　动画 ' + data.kingdom.seen.length + '/90' + svg('right'), 'companion') : ''}
 ${cleared() === 27 ? btn('award', art('cup') + '六六的通关奖状', 'btn gold') : ''}
 <div class="row">${btn('book', '口诀图鉴')}${weak().length ? btn('practice:weak', '复习错题', 'btn gold') : btn('practice:mixed', '练一练', 'btn gold')}</div>`,
      clearModal,
      'report',
      'report',
    );
  }
  function recallPage() {
    const waiting = due();
    const events = event => Object.keys(data.trail.log).filter(k => !Trail.advanced(k) && data.trail.log[k][event] === StudyTime.day());
    const group = (name, ids, empty) => `<section><h3>${name} · ${ids.length} 句</h3>
      <p>${ids.length ? ids.map((k) => k.replace('x', ' × ')).join('、') : empty}</p></section>`;
    modal(
      '六六记住了哪些口诀？',
      '<div class="recall-list">' + Post.example(data.post,data.trail.log) +
        group('今天独立算对', todayFacts(), '今天还没有独立答对的口诀。') +
        group('闪亮金星 · 手输答对', data.post.shiny, '三选一独立答对后，可以在每日来信里试试手输。') +
        group('隔天还记得', retained(), '换一天，第一次就能自己答对，才会出现在这里。') +
        group('今天借助完成', events('help'), '用过提示或亲手补桥后完成。') +
        group('今天自己改对', events('correct'), '答错后自己再答对。') +
        group('今天看过讲解', events('view'), '看过讲解不代表独立完成。') +
        group('今天尝试过', events('attempt'), '选错后，随时可以再试。') +
        group('今天记错牌的位置', todayFacts('turned'), '翻错位置不算算错。') +
        group('隔天再练', waiting, '今天没有到期的口诀。') +
        '</div>' +
        '<p class="note">每栏按口诀去重，同一句可能有几种经历。翻错牌不算算错。5.0 前的提示和改错记录保留在历史中，不推测完成方式。</p>' +
        '<div class="row">' +
        btn('close', '返回') +
        (data.warmup || waiting.length ? btn('practice:recall', warmLabel(), 'btn gold') : '') +
        '</div>',
      report,
      'recall-sheet',
      'recall',
    );
  }
  function buddyPage() {
    const rank = buddyRank();
    const left = (rank === 1 ? 3 : 9) - data.buddyFacts.length;
    modal(
      '六六星的成长',
      `<div class="orbit rank${rank}">${art('star')}${rank === 3 ? art('crown') : ''}</div>
      <h3>${buddyNames[rank]} · 第 ${rank} 阶</h3>
      <div class="buddy-track">${times(9, (i) => art('star', 'icon' + (i < data.buddyFacts.length ? '' : ' unlit')))}</div>
      <p>${rank === 3 ? '六六星戴上皇冠啦！' : '再独立答对 ' + left + ' 句不同的口诀，就能点亮' + buddyNames[rank + 1] + '！'}</p>
      <p class="note">从唤醒六六星开始收集。三句点亮光环，九句戴上皇冠。交换两个数算同一句。</p>
      <div class="row">${btn('buddy', data.buddy ? '跟随已开启' : '跟随已关闭', 'btn small', '切换六六星跟随')}${btn('close', '知道了', 'btn gold')}</div>`,
      report,
      'buddy-sheet',
      'buddyPage',
    );
  }
  function pack() {
    modal(
      '我的背包',
      `<div class="pack-top">${hero('fly')}<div><div class="row">${art('star')} ${data.stars} 颗星星</div><p>当前拖尾 · ${fxNames[data.fx]}</p></div></div>
 ${btn('armory', art('gear' + data.gear) + '我的武器　' + data.owned.length + ' / ' + items.length + '　' + art('gold') + data.gold + svg('right'), 'armory-link')}
 ${btn('spirits', petIcon() + '灵宠乐园　' + Pets.list(data, src).filter(p => p.open).length + ' / 6　' + svg('right'), 'armory-link pet-entry')}
 <div class="fx-list">${fxNames.map((name, i) => btn('fx:' + i, `<i class="fx fx${i}"></i>${name}<span>${data.fx === i ? svg('check') : cost[i] > totalStars() ? art('star') + cost[i] : '可装备'}</span>`, 'fx-btn' + (data.fx === i ? ' chosen' : ''))).join('')}</div>
 <p class="note">累计收集 ${totalStars()} 颗星。灵宠花掉的星星也算，拖尾一直保留。</p>
 <div class="row role-picker">${btn('kid', '六六', 'btn small' + (!avatar && data.kid ? ' gold' : ''), '选择六六', `aria-pressed="${!avatar && data.kid}"`)}${btn('original', '小芽', 'btn small' + (!avatar && !data.kid ? ' gold' : ''), '选择小芽', `aria-pressed="${!avatar && !data.kid}"`)}${btn('upload', svg('upload') + '自定义角色', 'btn small' + (avatar ? ' gold' : ''))}</div>
 <p class="note">选择本机角色图片，仅保存在本机。推荐透明背景 PNG。</p>`,
      clearModal,
      'pack',
      'pack',
    );
  }
  $('#photo').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024)
      return toast('请选择小于 12 MB 的 PNG、JPG 或 WebP 图片');
    const url = URL.createObjectURL(file);
    try {
      const img = await load(url),
        c = document.createElement('canvas'),
        scale = 640 / Math.max(img.width, img.height);
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const encoded = c.toDataURL('image/webp', 0.94);
      if (panel !== 'pack') return;
      avatar = encoded;
      home();
      pack();
      S.play('transform');
      try {
        localStorage.setItem(photoKey, encoded);
        toast('新伙伴，出发吧！');
      } catch {
        toast('本次可以使用，浏览器无法保存图片');
      }
    } catch {
      toast('读不到这张图，换一张试试吧');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const kingdomUI = { art, btn, svg, header, dust };
  let selectedStar = 10;
  function kingdom(b = data.voyage?.chapter || K.next(data.kingdom)) {
    selectedStar = K.available(data, b) ? b : K.next(data.kingdom);
    goto('kingdom', K.chart(data, selectedStar, kingdomUI));
  }
  function selectStar(b) {
    if (page !== 'kingdom' || !K.route(b)) return;
    // 王国开放前可以逐岛看守关角色，开放后沿用原有的闯关顺序。
    if (kingdomOpen() && !K.available(data, b)) return toast('闯过「' + K.route(b - 1).title + '」就能解锁啦！');
    selectedStar = b;
    for (const el of view.querySelectorAll('.orbit-stop'))
      el.setAttribute('aria-pressed', String(el.dataset.do === 'selectStar:' + b));
    $('.orbit-detail').innerHTML = K.detail(data, b, kingdomUI);
  }
  function startVoyage(b, replace = false) {
    if (!K.available(data, b)) return;
    const old = data.voyage;
    if (old && old.chapter !== b && !replace) {
      return modal('换一座岛吗？', '<p>换岛后「' + K.route(old.chapter).title +
        '」要从头跑。收集的星星、金币和看过的动画都会保留。</p><div class="row">' +
        btn('voyage:' + old.chapter, '继续原关卡') + btn('switchStar:' + b, '换岛', 'btn gold') +
        '</div>', clearModal);
    }
    launch(K.route(b).n, false, false, b);
  }
  function screening(b = selectedStar, slicing = false) {
    if (!kingdomOpen() || !K.route(b)) return;
    goto('screening', K.library(data.kingdom, b, kingdomUI, slicing));
  }
  // 进入安全路段前已结算题目。重新打开只恢复过桥动画，不再判题或发奖。
  function mountCrossing(root, spec, chapter, done) {
    const lab = !!chapter, cp = run;
    companion?.hide();
    if (!data.read && !spec.manual) Friends.play(data,activeSpirit(),'bridge');
    const island = lab ? K.route(chapter).island : islandOf(cp.n);
    $('#notice').classList.remove('show');
    root.querySelector('.encounter')?.remove();
    rescue = Rescue.mount(root, spec, {
      art: src, kid: data.kid, mode: lab ? 'lab' : 'field', reduced: data.reduced,
      sound: name => S.play(name), speak: data.read && !data.muted ? speak : null,
      touch: () => study.touch(), resolved: spec.manual,
      ready: () => (lab ? panel === 'starlab' : !panel) && cp === run,
      onResolve(manual) {
        study.tick();
        spec.manual = manual;
        const newBridge = Trail.assist(data.trail, spec, island, manual);
        if (manual && !lab && !cp.chapter) {
          const q = cp.qs[spec.idx];
          if (data.recalls[q.key]?.day === StudyTime.day()) data.recalls[q.key].assisted = true;
        }
        if (newBridge) celebrate(14);
        save();
      },
      done() {
        rescue = null;
        quiet();
        done();
      }
    });
    study.touch();
  }
  function openCrossing() {
    const cp = run;
    field.pause(true);
    mountCrossing($('.field'), cp.crossing, 0, () => {
      delete cp.crossing;
      save();
      field.pause(false);
      toggleAuto(autoOn);
      // 暂停世界时按住的方向仍然有效，不要求孩子松手重按。
      for (const key of ['left','right','attack','jump'])
        if ($('.control-bar .pressed[data-do="' + key + '"]')) field.key(key,true);
      study.touch();
    });
  }
  function showStars(a, b, after, continueLabel, back, directCut = false) {
    if (!kingdomOpen() || panel || !K.route(b) || !Number.isInteger(a) || a < 1 || a > 9) return;
    study.tick();
    gamePad?.reset();
    quiet();
    $('#notice').classList.remove('show');
    returnFocus = document.activeElement;
    view.inert = true;
    panel = 'starlab';
    S.music('puzzle');
    const leave = () => {
      clearModal();
      S.music(page === 'field' ? fieldMusic(run) : page === 'victory' ? 'end' : 'home');
    };
    const voyage = page === 'field' && run?.chapter === b ? run : null;
    const q = { kind: 'advanced', a, b, answer: a * b };
    let used = !!voyage?.bridgeUsed;
    const lessonNote = name => {
      const viewed = data.trail.log[Trail.key(q)]?.view === StudyTime.day();
      Trail.note(data.trail,q,name === 'solo' && viewed ? 'help' : name);
      save();
    };
    const starBridge = (spec, finish) => {
      used = true;
      if (voyage) {
        voyage.bridgeUsed = true;
        voyage.labBridge = spec;
        save();
      }
      mountCrossing($('.starlab'), spec, b, () => {
        if (voyage) { delete voyage.labBridge; save(); }
        finish();
      });
    };
    modalBack = () => {
      rescue?.destroy();
      rescue = null;
      leave();
      back?.();
    };
    lesson = window.SproutStarLab.open({
      root: layer, art: src, a, b, reduced: data.reduced, continueLabel, directCut,
      report: lessonNote, crossing: starBridge, canBridge: () => !used, autoBridge: !!voyage,
      pendingBridge: voyage?.labBridge,
      sound: name => S.play(name),
      speak: data.read && !data.muted ? speak : null,
      done(viewed = true) {
        if (viewed) K.record(data.kingdom, a, b);
        leave();
        save();
        if (voyage || !offerRest(after)) after();
      },
    });
    if (!directCut) attachHelp($('.lab-coach'), q, () => {
      lessonNote('help');
      lesson.complete();
    });
    study.touch();
  }
  function openStarChest() {
    // 自动奖励不经过答题流程，不会写进错题本、隔天复习或独立答对率。
    const collect = () => {
      if (!run?.atGate || !run.chapter) return;
      if (run.idx === 2) run.watched = true;
      run.battle.hp = Math.min(3, run.battle.hp + (X.aid(data.expedition) > 0 ? 2 : 1));
      run.nextPower = ['magnet', 'wing', 'rainbow', 'magnet', ''][run.idx];
      nextSection();
    };
    if (run.idx === 2 && !run.watched) {
      showStars(run.factor, run.chapter, collect, '继续冒险', () => kingdom(run.chapter));
    } else collect();
  }
  function finishVoyage() {
    const b = run.chapter, a = run.factor, k = data.kingdom;
    const first = !K.cleared(k, b);
    if (!run.autoUsed) X.tune(data.expedition, true, !run.scarred);
    if (first) {
      k.cleared = b - 9;
      if (b === 19 && data.spirit === 'prince' && !data.expedition.pet) {
        k.companion = true;
        data.spirit = '';
      }
      S.play('levelup');
    }
    data.voyage = null;
    save();
    page = 'victory';
    const headline = b === 19 ? '六六，星狮王国通关啦！' : '六六，' + K.route(b).title + '过关啦！';
    const message = b === 19 ? (first ? '小星王子加入队伍啦！' : '星狮父子期待下一次挑战！') :
      (first ? '下一站　' + K.route(b + 1).title : '星星都收好啦！');
    view.innerHTML = '<div class="screen victory coronation">' + art('night', 'sky') + dust(42) +
      '<section class="prize-scroll"><h2>' + headline + '</h2><div class="prize-heroes">' +
      art('photo', 'star-photo', '六六的通关照片') + art('kidjump', 'star-hero') + K.icon('cub', 'star-prince') +
      '</div><div class="prize-note"><p>' + message + '</p><div>' + art('star') + ' +' + run.earned +
      '　' + art('gold') + ' +' + run.goldWon + '</div>' +
      btn('replayStar', svg('play') + a + ' × ' + b + ' = ' + a * b + '　重看', 'btn small') +
      '</div><div class="row">' + btn('home', '回家') + btn('kingdom', '星狮王国') +
      (b === 19 ? btn('screening', '乘法放映室', 'btn gold') : btn('voyage:' + (b + 1), '下一关', 'btn gold')) +
      '</div></section></div>';
    celebrate(88);
    speak(headline);
    offerRest();
  }

  function map() {
    const points = [
      [15, 18],
      [47, 14],
      [81, 18],
      [74, 50],
      [41, 50],
      [10, 51],
      [19, 84],
      [53, 82],
      [86, 84],
    ];
    const path = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
    goto(
      'map',
      art('field', 'sky') +
        dust() +
        header('冒险地图', 'home', '<div class="map-links">' +
          btn('footprints', art('dragon') + '足迹', 'btn small') +
          (kingdomOpen() ? btn('kingdom', art('crown') + '9 × 19', 'btn gold kingdom-entry', '进入星狮王国 9 × 19 进阶篇') :
            counter() + btn('previewKingdom', svg('lock') + '<b>9 × 19</b><span>' + (Placement.vanguardUnlocked(data.levels) ? '先遣试玩' : '未解锁') + '</span>' + svg('right'),
              'btn kingdom-entry kingdom-peek', '预览 9 × 19 星狮王国地图')) + '</div>') +
        `<div class="map-dock">${cleared() < 15 ? btn('placement', '⚡ 高手跳级', 'btn small gold', '高手跳级试炼，答对直飞更高岛屿') : ''}${btn('rush', '⚡ 60秒极速塔', 'btn small blue', '60 秒星光极速塔连斩')}</div>` +
        `<div class="route">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="#397d9b80" stroke-width="1.4" stroke-linecap="round"/><path d="${path}" fill="none" stroke="white" stroke-width=".85" stroke-dasharray=".75 1.65" stroke-linecap="round"/></svg>
 ${points
   .map(([x, y], i) => {
     const completed = Math.max(0, Math.min(3, cleared() - i * 3)),
       locked = i * 3 > cleared();
     const active = !locked && i === islandOf(data.checkpoint?.n || nextLevel()) - 1;
     return btn(
       'island:' + (i + 1),
       art('isle' + (i + 1), 'island-img') + Trail.stamp(data.trail,i+1) +
         `<i>${locked ? svg('lock') : completed === 3 ? svg('check') : i + 1}</i><span>${islands[i]}</span>`,
       'island' + (locked ? ' locked' : '') + (active ? ' current' : ''),
       islands[i] + ' ' + (locked ? '尚未解锁' : completed + '/3关'),
       `style="left:${x}%;top:${y}%"`,
     );
   })
   .join('')}</div>`,
    );
  }
  function showIsland(i) {
    if (i * 3 - 3 > cleared()) return toast(`先完成${islands[i - 2]}的 3 关，就能来这里啦`);
    modal(
      islands[i - 1],
      `<p>探索 ${i} 的乘法　·　首领 ${Math.ceil(i / 3)} 只　·　各 ${Math.ceil(i / 3) + 2} 格血</p>${art('isle' + i, 'island-large')}<div class="stack selection">${times(
        3,
        (j) => {
          const n = (i - 1) * 3 + j + 1,
            locked = n > nextLevel();
          const trials = j === 2 ? times(waves(n), wave => {
            const chief = Chiefs.at(n,wave);
            const known = data.levels[n] || (data.checkpoint?.n === n && data.checkpoint.boss && data.checkpoint.wave >= wave);
            return chief ? Chiefs.icon(chief, !known) : '';
          }) : '';
          return btn(
            'level:' + n,
            `<b>${i}-${j + 1}　${stages[j]}</b>${trials ? '<span class="chief-line">' + trials + '</span>' : ''}<span>${locked ? svg('lock') : data.checkpoint?.n === n ? '继续' : data.levels[n] ? rating(data.levels[n]) : '出发 ' + svg('right')}</span>`,
            'level' + (locked ? ' locked' : ''),
            '',
            locked ? 'disabled' : '',
          );
        },
      )}</div>${kingdomOpen() ? btn('kingdom', art('crown') + '9 × 19　星狮王国', 'btn gold small') :
        btn('previewKingdom', svg('lock') + '9 × 19　通关 27 关后解锁' + svg('right'), 'advanced-lock', '预览星狮王国地图，通关九九冒险 27 关后解锁')}`,
      clearModal,
      'stage-select',
    );
  }
  const rating = (n) => times(3, (i) => art('star', 'icon' + (i >= n ? ' unlit' : '')));
  let bookNum = 1,
    bookTab = 0,
    bookSel = 1,
    bookHeat = false;
  function book(reset = true) {
    if (reset) {
      bookNum = data.bookState?.a || (cleared() ? islandOf(nextLevel()) : 2);
      bookSel = data.bookState?.b || 3;
      bookTab = 0;
    }
    goto(
      'book',
      art('field', 'sky') +
        dust(12) +
        header('口诀图鉴', 'home', btn('report', art('cup') + '记录', 'btn small')) +
        `<div class="book-wrap"><section class="paper handbook">
 <div class="tabs">${['九九表', '练习场', '错题本', '星星工坊'].map((t, i) => btn('tab:' + i, t, 'pill' + (bookTab === i ? ' current' : ''))).join('')}</div>
 <div class="book-content"></div></section></div>`,
    );
    renderBook();
  }
  function dots(size, groups) {
    return `<div class="dot-grid" role="img" aria-label="${groups} 组星星，每组 ${size} 颗" style="--max:${Math.max(size, groups)};--groups:${groups};--size:${size}">${times(groups, (i) => `<div class="dot-row" style="--row:${i}">${times(size, () => art('star', 'dot'))}</div>`)}</div>`;
  }
  function renderBook() {
    study.tick();
    data.bookState = { a: bookNum, b: bookSel };
    save();
    const box = $('.book-content');
    const focused = box.contains(document.activeElement) && document.activeElement.dataset.do;
    document.querySelectorAll('.tabs button').forEach((b, i) => b.classList.toggle('current', bookTab === i));
    if (bookTab === 3) {
      workshop();
      return;
    }
    if (bookTab === 0) {
      const a = bookNum,
        b = bookSel;
      const modeSwitch = `<div class="hm-switch" role="tablist" aria-label="视图切换">
        ${btn('bookView:list', '九九表', !bookHeat ? 'current' : '', '', 'aria-pressed="' + !bookHeat + '"')}
        ${btn('bookView:heat', '✨ 星空热力图', bookHeat ? 'current' : '', '', 'aria-pressed="' + bookHeat + '"')}
      </div>`;
      if (bookHeat) {
        box.innerHTML = `<div class="book-stack">${modeSwitch}${Heatmap.render(data, { btn })}</div>`;
      } else {
        box.innerHTML = `<div class="book-stack">${modeSwitch}<div class="learn">
   <div class="tables"><div class="nums">${times(9, (i) => btn('number:' + (i + 1), '' + (i + 1), 'number' + (a === i + 1 ? ' active' : '')))}</div>
   <div class="facts">${times(9, (i) => {
     const j = i + 1,
       learnt = !!data.recalls[L.key(a, j)]?.retained;
     return btn(
       'fact:' + j,
       `<span>${a} × ${j} = ${a * j}</span><span>${L.rhyme(a, j)}</span>${learnt ? art('star') : ''}`,
       'fact' + (j === b ? ' selected' : ''),
       learnt ? '隔天还记得 ' + L.rhyme(a, j) : L.rhyme(a, j),
     );
   })}</div></div>
   <div class="visual"><h2>${L.rhyme(a, b)}${btn('speakFact', svg('sound'), 'read', '听口诀')}</h2>
   <p>${b} 组，每组 ${a} 颗，一共 ${a * b} 颗</p>
   ${dots(a, b)}
   <div class="row">${btn('swap', svg('swap') + '交换', 'btn small')}${MagicNums.get(a * b) ? btn('magic:' + (a * b), art('star') + '魔法变形', 'btn small blue') : ''}${btn('practice:facts', '练习 ×' + a, 'btn small gold')}</div></div>
  </div></div>`;
      }
    } else if (bookTab === 1) {
      const modes = [
        ['mixed', 'chest', '混合挑战', '试试不同的题型'],
        ['memory', 'gem', '翻牌记忆', '记住答案在哪里'],
        ['pattern', 'bulb', '找规律', '找出藏起来的数'],
        ['missing', 'map', '乘法侦探', '猜猜少了几组'],
      ];
      box.innerHTML = `<div class="practice-menu"><h2>今天想练什么？</h2>
  <div class="bridge-links">${btn('rush', '⚡ 60秒极速塔', 'btn gold small')}${btn('machines', art('isle3') + '九岛机关', 'btn small')}${btn('bridge', art('jump') + '星桥救援', 'btn gold small')}
  ${btn('maker', art('kidjump') + '造桥考爸爸', 'btn gold small')}</div>
  <div class="modes">${modes.map(([id, icon, title, sub]) => btn('practice:' + id, art(icon) + `<span>${title}<small>${sub}</small></span>`, 'btn mode')).join('')}</div>
  ${data.drill ? btn('keepPractice', '继续上次练习 · 第 ' + (data.drill.idx + 1) + ' 题', 'btn gold small') : ''}${btn('peaches', art('bulb')+'乘法还是加法？','btn small plate-entry')}</div>`;
    } else {
      const list = weak();
      box.innerHTML = `<div class="review"><h2>${list.length ? '再练一练，点亮星星' : '错题本是空的！'}</h2>
  ${list.length ? `<p>同一句口诀连续独立答对两次，就能移出错题本。</p><div class="weak-list">${list.map((key) => btn('review:' + key, key.replace('x', ' × '), 'pill')).join('')}</div>${btn('practice:weak', '复习错题', 'btn gold')}` : hero('jump') + `<p>遇到难题不用怕，它会在这里等你回来复习。</p>${btn('practice:mixed', '练一练', 'btn gold')}`}
  </div>`;
    }
    if (focused) {
      const action = focused.startsWith('fact:') ? 'fact:' + bookSel : focused;
      box.querySelector('[data-do="' + action + '"]')?.focus({ preventScroll:true });
    }
  }
  // Two rectangles that differ only by rotation use the same multiplication fact.
  const targets = [12, 4, 6, 8, 9, 16, 18, 24, 36];
  const ways = (target) => allFacts.filter(([a, b]) => a * b === target).map(([a, b]) => L.key(a, b));
  let project = targets.findIndex((n) => data.builds[n]?.length !== ways(n).length);
  if (project === -1) project = 0;
  let width = 2,
    rows = 2;
  function workshop(message = '') {
    const target = targets[project],
      solutions = ways(target),
      found = data.builds[target] || [];
    const done = found.length === solutions.length,
      delta = target - width * rows;
    const control = (name, value, caption) => `<div class="step"><span>${caption}</span>
  ${btn('arrange:' + name + '-', '−', 'adjust', '减少' + caption, value <= 1 ? 'disabled' : '')}
  <b>${value}</b>
  ${btn('arrange:' + name + '+', '＋', 'adjust', '增加' + caption, value >= 9 ? 'disabled' : '')}
 </div>`;
    const path = found.map((k) => k.replace('x', ' × ')).join('　');
    const status =
      delta === 0
        ? found.includes(L.key(width, rows))
          ? '这种排法已经找到了'
          : '正好！点「收下」试试'
        : '还' + (delta > 0 ? '差 ' : '多了 ') + Math.abs(delta) + ' 颗';
    const magicStat = MagicNums.progress(data.builds);
    const ribbon = `<div class="mn-ribbon"><span>百变魔法数 (${magicStat.lit}/${magicStat.total})</span>${MagicNums.all().map(m =>
      btn('magic:' + m.n, (magicStat.done[m.n] ? art('star') : '') + m.n, magicStat.done[m.n] ? 'lit' : '', '看 ' + m.n + ' 的魔法变形')
    ).join('')}</div>`;
    $('.book-content').innerHTML = `<div class="book-stack">${ribbon}<div class="workshop">
  <div class="work-table">
   <h2>摆出 ${target} 颗星星</h2>
   ${dots(width, rows)}
   <div class="work-count">${width} × ${rows} = ${width * rows}</div>
  </div>
  <div class="controls stack">
   <div class="work-title">${btn('arrange:prev', svg('left'), 'adjust', '上一题')}<b>星星工坊　${project + 1} / ${targets.length}</b>${btn('arrange:next', svg('right'), 'adjust', '下一题')}</div>
   <p>${done ? '两种排法都找到了！' : '试试两种排法，横竖交换只算一种。'}</p>
   ${control('width', width, '每组颗数')}${control('rows', rows, '一共几组')}
   <div class="work-status" aria-live="polite">${message || (done ? '太棒了！' : status)}</div>
   <div class="row">${done ? btn('arrange:next', '下一题', 'btn gold') : btn('arrange:help', art('bulb') + '提示', 'btn') + btn('arrange:keep', '收下', 'btn gold')}</div>
   <div class="found">${art('gem')} 已找到 ${found.length} / ${solutions.length}　${path}</div>
  </div>
 </div></div>`;
  }
  function arrange(step) {
    const target = targets[project],
      key = L.key(width, rows),
      solutions = ways(target);
    const found = (data.builds[target] ??= []);
    const clamp = (n) => Math.min(9, Math.max(1, n));
    const change = step.endsWith('+') ? 1 : -1;
    let message = '';
    if (step.startsWith('width')) width = clamp(width + change);
    if (step.startsWith('rows')) rows = clamp(rows + change);
    if (step === 'prev' || step === 'next') {
      project = (project + (step === 'next' ? 1 : -1) + targets.length) % targets.length;
      width = rows = 2;
    } else if (step === 'keep') {
      if (!solutions.includes(key))
        message = width * rows < target ? '还不够，试着多摆几颗。' : '多了一些，试着拿掉几颗。';
      else if (found.includes(key)) message = '交换位置算同一种，换个数看看。';
      else {
        const waking = key === '6x6' && !hasBuddy();
        found.push(key);
        data.stars += 2;
        save();
        celebrate(waking ? 72 : 24);
        S.play(waking ? 'unlock' : 'correct');
        message = '收下啦！获得 2 颗星星';
        if (waking) {
          message = '六六三十六！六六星会陪你冒险啦！';
          toast('新伙伴「六六星」醒啦！');
        }
        speak(waking ? message : L.rhyme(width, rows));
      }
    } else if (step === 'help') {
      const next = solutions.find((k) => !found.includes(k));
      if (next) message = `试试每组 ${next[0]} 颗，要摆几组呢？`;
    }
    workshop(message);
    $(`[data-do="arrange:${step}"]`)?.focus({ preventScroll: true });
  }
  function shuffled(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function starBridge(maker = false) {
    const name = maker ? 'maker' : 'bridge';
    goto(name, '', 'puzzle');
    const module = maker ? window.BridgeMaker : window.StarBridge;
    module.mount($('.' + name), {
      tick: () => study.tick(),
      touch: () => study.touch(),
      draft: data.draft && { ...data.draft },
      saveDraft(draft) {
        data.draft = { ...draft };
        save();
      },
      start: data.bridgeStage,
      reduced: data.reduced,
      muted: data.muted,
      mute(value) {
        data.muted = value;
        sync();
        save();
      },
      checkpoint(stage) {
        data.bridgeStage = stage;
        save();
      },
      speak,
      exit: () => book(false),
    });
    study.touch();
    // 交接给家长、过桥成功时仍在同一页面，重新采样状态以停下解题计时。
    $('.' + name).addEventListener('click', () => study.tick());
  }
  // 自由试玩独立于闯关和普通练习。只有主线机关可以赢得岛屿印记。
  function windGallery() {
    const cards = window.SproutBreeze.names.map((name,k) => {
      const id = k+1, open = data.machines.includes(id);
      return btn('visit:'+id, art('isle'+id)+'<span><b>'+name+'</b><small>'+
        (open ? '回去看看' : '主线点亮后开放')+'</small></span>', 'machine-tile', '', open ? '' : 'disabled');
    });
    modal('风起九岛', '<div class="island-gallery">'+cards.join('')+'</div>'+
      '<p>岛上留下了你的足迹，换个办法再玩一次吧！</p>'+
      btn('machines','回到九岛机关','btn gold small'),machineGallery,'machine-guide wind-gallery','gallery');
  }
  function machineGallery() {
    const cards = window.Machines.names.map((name,k) => {
      const id = k + 1;
      const solved = data.machines.includes(id);
      const place = ['1-1','2-1','3-1','4-1','5-1','6-2','7-2','8-1','9-1'][k];
      return btn('machine:' + id, art('isle' + id) +
        '<span><b>' + name + '</b><small>' + (solved ? '主线已点亮' : ('第 ' + place + ' 关')) + '</small></span>' +
        (solved ? art('star','earned-stamp') : ''), 'machine-tile');
    });
    modal('九岛机关', '<div class="island-gallery">' + cards.join('') + '</div>' +
      '<p>选一座岛自由玩　·　主线已点亮 ' + data.machines.length + ' / 9</p>' +
      '<div class="row wind-switch">'+btn('machine:3', art('jump')+'陪小芽玩三轮星桥','btn gold small')+
      btn('windGallery',art('isle1')+'回访九岛','btn small blue')+'</div>',
      clearModal,'machine-guide','gallery');
  }
  function machineRoom(id = 0) {
    const practice = !!id;
    const exit = practice ? machineGallery : exitPuzzle;
    modal('乘法机关', '<div class="machine-host"></div>', exit, 'machine-panel', practice ? 'machine' : 'puzzle');
    const common = { art, speak, exit, sound:S, reduced:data.reduced };
    const options = practice ? { id, tick: () => study.tick() } : {
      run, puzzle, choose, save, controls:rewardControls, help: questionHelp,
      prize: () => {
        const gain = run.lastPrize ? '星星 +' + run.lastPrize : '已领取';
        return gain + (run.healed ? ' · 爱心 +' + (run.healCount || 1) : '') +
          (run.idx < 4 && run.idx !== 2 ? ' · ' + powerNames[run.nextPower] : '');
      },
    };
    window.Machines.mount($('.machine-host'), {...common, ...options});
    if (practice) {
      study.touch();
      $('.machine-host').addEventListener('click', () => study.tick());
    }
  }
  function practice(mode, hand = false, extraQuestion = null) {
    const short = mode === 'recall' || mode === 'bonus';
    if (short && data.warmup) return resumeDrill('warmup');
    if (data.drill?.mode === mode && (mode !== 'facts' || bookNum === data.drill.bookNum)) return resumeDrill();
    const kinds = ['calc', 'story', 'array', 'missing', 'pattern'];
    const pairs = mode === 'facts' ? Array.from({ length: 9 }, (_, i) => [bookNum, i + 1]) : allFacts;
    const qs = extraQuestion ? [extraQuestion] : short
      ? Trail.warmup(review.warmup(data.recalls, StudyTime.day(), mode === 'bonus', data.facts), data.trail)
      : mode === 'weak'
        ? review.practice(weak(), data.facts, data.recalls, StudyTime.day())
        : shuffled(pairs)
            .slice(0, 5)
            .map(([a, b], i) => L.make(a, b, ['mixed', 'facts'].includes(mode) ? kinds[i] : mode));
    if (!qs.length) return book(false);
    const from = page === 'book' || run?.from === 'book' ? 'book' : 'home';
    const slot = short ? 'warmup' : 'drill';
    data[slot] = {
      mode,
      from,
      qs,
      bookNum,
      bookSel,
      bookTab,
      idx: 0,
      first: 0,
      streak: 0,
      coins: [],
      assists: [],
      wrong: [],
      earned: 0,
    };
    if (hand && short) data[slot].hand = true;
    resumeDrill(slot);
  }
  function resumeDrill(slot = 'drill') {
    if (!data[slot]) return;
    goto('practice', art('field', 'sky') + dust(), 'puzzle');
    run = data[slot];
    ({ bookNum, bookSel, bookTab } = run);
    save();
    showPuzzle();
  }
  function askLevel(n) {
    if (n > nextLevel() || n < 1) return;
    if (data.checkpoint && data.checkpoint.n !== n) {
      return modal(
        '切换关卡？',
        `<p>会从新关卡开始，原来这关的宝箱进度会清空。收集的星星和学习记录都会保留。</p><div class="row">${btn('start', '继续原关卡')}${btn('switch:' + n, '切换关卡', 'btn gold')}</div>`,
        clearModal,
      );
    }
    launch(n);
  }
  function load(url) {
    return new Promise((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = url;
    });
  }
  const images = new Map();
  function picture(key) {
    if (!images.has(key))
      images.set(
        key,
        load(src(key)).catch((e) => {
          images.delete(key);
          throw e;
        }),
      );
    return images.get(key);
  }
  const { items } = window.Charms;
  function freshCombat(gear = data.gear) {
    return { gear, hp: 3, defeated: [], picked: Array(5).fill(-1) };
  }
  function previousPayouts(cp) {
    return Array.from({ length: 5 }, (_, i) =>
      i < cp.idx + Number(!!cp.result) ? (cp.assists.includes(i) || cp.wrong.includes(i) ? 1 : 2) : 0,
    );
  }
  const shop = window.SproutWorkshop.create({
    modal, art, svg, btn, picture, sound:S, day:() => StudyTime.day(), offerRest,
    onPreview(id) {
      const plan = planToday();
      if (!plan.form && plan.weapon === id) markWish('adventure');
    },
    trialAnswer(q,correct) {
      if (panel !== 'trial') return;
      const f = progress(q.key);
      f.total++;
      if (correct) {
        f.first++; f.streak++;
        if (q.options.length === 3) Post.unlock(data.post, q.key);
      }
      else { f.miss++; f.streak = 0; }
      data.facts[q.key] = f;
      Trail.publish(data,q,correct,{missed:!correct});
      study.touch();
      save();
    },
    trialWin(id) {
      if (panel !== 'trial' || !data.owned.includes(id)) return;
      equipEverywhere(id);
      updateWallet();
      save();
      celebrate(36);
    }
  });
  function equipEverywhere(id) {
    data.gear = id;
    for (const cp of [data.checkpoint, data.voyage]) if (cp?.battle) cp.battle.gear = id;
  }
  function armory() {
    const inGame = page === 'field';
    shop.open({
      back: inGame ? showPause : panel === 'pack' ? pack : clearModal,
      data, tier: cleared(), battle: inGame ? run.battle : null,
    });
  }
  function buy(i) {
    if (panel !== 'armory' || page === 'field') return;
    const before = data.gold;
    if (!F.buy(data, i)) return;
    updateWallet();
    equip(i, true);
    if (!data.reduced && before > data.gold)
      window.SproutFeel.spend($('.forge-wallet img'), $('.forge-feature'));
    S.play(F.get(i)?.stage ? 'evolve' : 'unlock');
    celebrate(24);
  }
  function equip(i, acquired = false) {
    const homePick = page !== 'field';
    if (panel !== 'armory' || !items[i]) return;
    const trial = !homePick && (run.battle.picked.includes(i) || run.battle.loot?.includes(i));
    if (!data.owned.includes(i) && !trial) return;
    if (homePick) {
      equipEverywhere(i);
      if (!acquired) S.play('equip');
    } else {
      if (data.owned.includes(i)) data.gear = i;
      field.equip(i);
    }
    save();
    shop.refresh(i, acquired, homePick ? null : run.battle);
  }
  function cycle() {
    if (page !== 'field' || !field || panel || run.lost) return;
    if (!field.cycle()) toast('靠近发光的武器，捡起来就能切换啦！');
  }
  function combatHUD() {
    const { hp, gear } = run.battle;
    const life = $('.life-tray');
    const previous = life.querySelectorAll('img:not(.empty-heart)').length;
    life.innerHTML = times(3, (i) => art('heart', i < hp ? 'icon' : 'icon empty-heart'));
    if (previous && hp > previous) {
      for (let i = previous; i < hp; i++) life.children[i].classList.add('new-heart');
    }
    life.setAttribute('aria-label', '还剩 ' + hp + ' 颗爱心');
    const item = items[gear];
    const extra = (gear === 37 || gear === 38) && run.battle.burstBonus;
    $('#gearName').textContent = item.name + (extra ? ' +1' : '');
    const meter = $('.equipped-art');
    if (meter.dataset.gear !== String(gear)) {
      meter.innerHTML = art(item.icon, meter.dataset.gear == null ? 'icon' : 'icon new-gear');
      meter.dataset.gear = gear;
    }
    const attack = $('[data-do="attack"]');
    attack.querySelector('img').src = src(item.icon);
    attack.style.setProperty('--aura', item.color);
    const style = meleeStyle(gear);
    const action = { sword:'挥剑', hammer:'重砸', crescent:'挥刃', vortex:'旋风', drill:'连钻', spike:'针刺' }[style];
    const ranged = {
      0:'星弹', 2:'回旋', 3:'火球', 4:'雪球',
      13:'连射', 14:'双射', 15:'光束', 16:'点火', 17:'高抛', 18:'喷火',
      19:'冰刺', 20:'霜花', 21:'暴雪', 25:'投弹', 26:'连爆', 27:'追踪',
      37:'爆裂', 38:'时光', 39:'泡泡', 40:'月牙',
    }[gear];
    attack.querySelector('span').textContent = action || ranged || '攻击';
    attack.setAttribute('aria-label', item.name + (action ? '，近战，按住连续' + action : '，远程攻击，按住连发'));
    const swap = $('.gear-cycle'), prize = items[run.battle.newGear];
    swap.classList.toggle('has-loot', !!prize);
    swap.title = prize ? '换上' + prize.name + '（K）' : (action ? '近战 · ' : '远程 · ') + item.tip + '（K 换武器）';
    swap.setAttribute('aria-label',item.name + '，' + swap.title);
    swap.querySelector('.swap-label').innerHTML = (prize ? art(prize.icon) : '· ') + '换';
    const syn = Synergy.active({ gear, form: X.active(data.expedition, run), pet: activeSpirit() });
    let chip = $('.synergy-chip');
    if (syn) {
      if (!chip) {
        chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'synergy-chip';
        chip.dataset.do = 'synergy';
        swap.parentElement?.append(chip);
      }
      chip.textContent = syn.badge + ' ' + syn.name;
      chip.setAttribute('aria-label', '元素共鸣：' + syn.name + '，点击查看全部共鸣');
    } else chip?.remove();
    $('.field').classList.toggle('low-life', hp === 1);
  }
  function combatChange(type, stats, detail) {
    run.battle = stats;
    if (type === 'defeat' && detail.actor?.gear != null && stats.newGear != null) combatHUD();
    if (type !== 'defeat') {
      if (type === 'burst' && detail.bonus) toast('三连对！加送的爆裂发动啦！');
      combatHUD();
      if (type === 'hurt') {
        run.scarred = true;
        const el = $('.life-tray');
        el.classList.remove('wobble');
        void el.offsetWidth;
        el.classList.add('wobble');
      }
      if (type === 'sleep')
        toast(detail.heal ? (detail.shield ? '爱心 +1，护盾也亮了！' : '云朵小憩 · 爱心 +1') : '月亮深眠 · 护盾亮了！');
      if (type === 'burst' && !detail.bonus && detail.slow && !run.boss) toast('时光爆裂 · 小怪和飞弹变慢 3 秒！');
      if (type === 'pickup' && !autoOn)
        toast(
          detail.gear === stats.gear
            ? items[detail.gear].name + ' · ' + items[detail.gear].tip
            : items[detail.gear].name + '可用，点武器名切换',
        );
      if (type === 'switch' && !panel) toast(items[stats.gear].name + ' · ' + items[stats.gear].tip);
    }
    save();
  }
  const waves = (n) => Math.ceil(n / 9);
  const bossHealth = (n) => 2 + waves(n);
  const waveCount = cp => cp.chapter ? K.waves(cp.chapter) : waves(cp.n);
  const stageName = cp => cp.chapter ? '×' + cp.chapter + '　' + K.route(cp.chapter).title : label(cp.n);
  const activeSpirit = () => data.kingdom.companion ? 'cub' : data.spirit;
  const pet = () => activeSpirit() || data.expedition.pet;
  function petIcon() {
    const roster = Pets.list(data, src);
    const p = roster.find(p => p.id === activeSpirit()) || roster[0];
    return '<img class="icon" alt="" src="' + p.src + '">';
  }
  function guideQuestion() {
    return { ...puzzle.q, special: bridgeQuest() ? 'bridge' : starQuest() ? 'six' : '',
      machine: machineQuest(), move: run.machine?.move };
  }
  function callPet(q) {
    const learned = q.replay || Help.knows(data, q);
    const label = learned ? '免费重看' : q.kind === 'advanced' ? '换个解法' : '灵宠帮忙';
    return btn('petAsk', petIcon() + '<b>' + label + '</b>', 'pet-call', label + (learned ? '' : '，免费讲解'), learned ? 'data-known' : '');
  }
  function attachHelp(host, q, solve) {
    host.insertAdjacentHTML('beforeend', callPet(q));
    const button = host.querySelector('.pet-call');
    button.onclick = (ev) => {
      ev.stopPropagation();
      askSpirit({ ...q, attempt: !!button.closest('.starlab[data-phase="try"]') }, solve, false);
    };
  }
  function questionHelp() {
    const q = guideQuestion();
    return !run.result || puzzle.assisted || Help.knows(data, q) ? callPet({...q,replay:!!run.result}) : '';
  }
  function guideAnswer() {
    const q = guideQuestion();
    if (run.result) {
      if (puzzle.assisted || Help.knows(data, q)) askSpirit({ ...q, replay: true }, renderPuzzle, false);
      return;
    }
    askSpirit(q, () => {
      puzzle.hidden = true;
      if (q.kind === 'memory') run.flipped = true;
      if (starQuest()) run.filled = true;
      if (bridgeQuest()) run.planks = q.answer;
      choose(q.options.indexOf(q.answer), true);
    }, true);
  }
  function askSpirit(q, solve, mark) {
    if (!['starlab', 'secret', 'nova', 'puzzle'].includes(panel)) return;
    const original = layer.firstElementChild;
    const previous = panel, back = modalBack, focus = document.activeElement;
    gamePad?.reset();
    study.tick();
    quiet();
    lesson?.pause(true);
    original.inert = true;
    panel = 'petConfirm';
    modalBack = Help.ask({
      hello:id => Friends.play(data,id,'hint'),
      root: layer, q, data, active: activeSpirit(), src, art, btn, svg, quiet,
      sound: name => S.play(name),
      speak: data.read && !data.muted ? speak : null,
      changed() {
        Trail.note(data.trail, q, 'view');
        if (mark && !puzzle.assisted) {
          run.assists.push(run.idx);
          puzzle.assisted = true;
        }
        save();
      },
      begin() {
        panel = 'spiritlab';
        study.touch();
      },
      finish(done) {
        study.tick();
        original.inert = false;
        panel = previous;
        modalBack = back;
        if (done) solve();
        else {
          if (Help.knows(data, q) || (mark && puzzle.assisted)) {
            const b = original.querySelector('.pet-call');
            b.querySelector('b').textContent = '免费重看';
            b.title = '免费重看';
            b.dataset.known = '';
            b.setAttribute('aria-label', '免费重看');
          }
          if (focus?.isConnected) focus.focus({ preventScroll: true });
          lesson?.pause(false);
        }
        if (studying()) study.touch();
      },
    });
  }
  function showSpirits(back, joining = false) {
    quiet();
    Pets.open(data, src, activeSpirit(), { modal, art, svg, back, save, joining, speak, quiet, btn, sync, offerRest,
      coach: (pet, backToSpirits) => openPetCoach(pet, backToSpirits),
      sound:name=>S.play(name),
      audio() {
        if (data.muted) return toast('游戏已静音，在首页点喇叭打开声音');
        data.petVoice = !data.petVoice;
        if (!data.petVoice) voice.stop();
        const volume = $('[data-do="sound"]');
        if (volume) volume.innerHTML = svg(silent() ? 'mute' : 'sound');
        save();
      },
      choose(id) {
        if (id && !Pets.list(data, src).some(p => p.id === id && p.open)) return;
        data.kingdom.companion = id === 'cub';
        data.spirit = id === 'cub' ? '' : id;
        S.play(id ? 'discover' : 'swap');
        expeditionChange();
        showSpirits(back,!!id);
      },
    });
  }
  const fieldMusic = cp => (cp?.chapter || cp?.n === 27) && cp.boss ? 'royal' : 'field';
  const guardians = [
    ['rex', '熔岩龙王'],
    ['drake', '寒冰天凤'],
    ['griffin', '金羽狮鹫'],
  ];
  function bossHUD() {
    const [icon, ordinary] = guardians[(run.n - 1 + run.wave) % 3];
    const role = K.royal(run);
    const chief = Chiefs.at(run.n, run.wave, run.chapter);
    const title = role ? K.name(role) : Chiefs.names[chief] || ordinary;
    const board = $('.boss-meter');
    board.dataset.wave = String(run.wave + 1);
    if (chief) board.dataset.chief = chief;
    else delete board.dataset.chief;
    board.innerHTML =
      (role ? K.icon(role) : chief ? Chiefs.icon(chief) : art(icon)) +
      `<div><b>${title} <small>第 ${run.wave + 1} / ${waveCount(run)} 战</small></b>
      <div class="boss-health">${times(bossHealth(run.n), (i) => '<i class="' + (i < run.remaining ? 'full' : '') + '"></i>')}</div></div>
      <strong>${run.remaining}</strong>`;
    const charged = run.remaining >= 3 && run.rain?.strike;
    if (charged) board.insertAdjacentHTML('beforeend', '<span class="wind-charge">蓄力 ×2</span>');
    board.setAttribute('aria-label', title + '，还剩' + run.remaining + '格' + (charged ? '，蓄力双倍' : ''));
    const bossKey = `${run.n}-${run.wave}-${role || chief || icon}`;
    if (run.boss && run._intelShown !== bossKey) {
      run._intelShown = bossKey;
      const info = Synergy.bossIntel(role || chief || icon, run.battle.gear);
      const host = $('.field');
      if (host) {
        host.querySelector('.boss-intel-toast')?.remove();
        const card = document.createElement('div');
        card.className = 'boss-intel-toast';
        card.setAttribute('role', 'status');
        card.innerHTML = `<span><b>${info.name}</b> 弱点：<b>${info.weak}</b></span>` +
          `<em class="${info.countered ? '' : 'hint'}">${info.countered ? '✅ 当前武器克制！' : info.tip}</em>`;
        host.append(card);
        setTimeout(() => card.remove(), 3500);
      }
    }
  }
  const moveNames = { charge: '冲撞', throw: '投掷', dive: '俯冲', quake: '震地' };
  // 每次交手，同一招只喊一次。开场白或灵宠还没说完，就让下一次蓄力再喊。
  const announced = new Set();
  function chiefLine(chief, key) {
    if (data.muted || !data.chiefVoice || run.lost || !run.remaining || document.hidden ||
        announced.has(key) || voice.playing() || narrator.busy()) return;
    announced.add(key);
    voice.play(chief, key);
  }
  function speedHUD(enabled, active) {
    const meter = $('.boss-meter');
    if (enabled) meter.dataset.slow = active ? 'active' : 'ready';
    else delete meter.dataset.slow;
  }
  function bossCue({ cue, phase, combo, move, nextMove, kind, gear, countered, chief, skill, nextSkill }) {
    const meter = $('.boss-meter');
    meter.dataset.state = cue;
    meter.dataset.combo = String(combo || 0);
    // 灵宠继续说话，落点和操作提示出现时先收起气泡。
    $('.pet-caption')?.classList.toggle('dodging', cue === 'jump' || cue === 'open' || phase === 'attack');
    if (run.bridgeLight) meter.dataset.light = 'on';
    else delete meter.dataset.light;
    const call = $('.battle-call');
    if (chief && phase === 'patrol') {
      announced.clear();
      chiefLine(chief, 'enter');
      call.textContent = window.SproutChiefLines[chief].enter;
      delete call.dataset.defense;
      return;
    }
    if (skill && phase === 'warn' && cue === 'guard') chiefLine(chief, skill);
    const label = (action,id) => Chiefs.label(id) || (action === 'throw' && kind === 'drake' && !run.chapter ? '冰球' : moveNames[action]);
    const count = combo ? ' ' + combo + '/2' : '';
    if (cue === 'open') call.innerHTML = (autoOn && lastTurn() ? '最后一击！点攻击' : '反击！') + '<kbd>J</kbd>';
    else if (cue === 'jump') call.innerHTML = svg('jump') + (combo === 2 ? '再跳！' : '跳！') + count + '<kbd>空格</kbd>';
    else if (phase === 'rest' && combo === 1) call.textContent = '接着躲' + label(nextMove,nextSkill);
    else if (phase === 'warn') call.textContent = (combo ? '连招' + count + ' · ' : '准备躲') + label(move,skill);
    else call.textContent = phase === 'attack' ? '出招中' : '护盾中';
    window.BossDojo.guide(call, { cue, phase, combo, move, nextMove, gear, countered, nextSkill });
  }
  function lastTurn() {
    return run?.boss && run.finale === true && run.wave + 1 === waveCount(run) && run.remaining === 1;
  }
  function bossShout(doubled = false) {
    if (!run || run.chapter || !run.qs?.length) return;
    const bossGateIdx = run.rain?.slots?.findIndex(s => s?.special === 'boss');
    const q = (bossGateIdx >= 0 && run.qs[bossGateIdx]) ||
      [...run.qs].reverse().find(item => item && item.a >= 1 && item.a <= 9 && item.b >= 1 && item.b <= 9) ||
      run.qs[0];
    if (!q || q.a < 1 || q.a > 9 || q.b < 1 || q.b > 9) return;
    const rhyme = L.rhyme(q.a, q.b);
    const host = $('.field');
    if (host) {
      host.querySelector('.rhyme-shout')?.remove();
      const banner = document.createElement('div');
      banner.className = 'rhyme-shout';
      banner.setAttribute('role', 'status');
      banner.innerHTML = `<small>${doubled ? '双倍反击' : '必杀口诀'}</small>${rhyme}！`;
      host.append(banner);
      setTimeout(() => banner.remove(), data.reduced ? 900 : 1500);
    }
    if (!data.muted && (data.read || data.petVoice || data.chiefVoice)) {
      narrator.say(rhyme, data.voiceStyle, () => {});
    }
  }
  function bossHit(remaining) {
    run.remaining = remaining;
    bossHUD();
    $('.boss-health')?.children[remaining]?.classList.add('just-hit');
    if (!remaining) {
      $('.battle-call').textContent = '打赢啦！';
      bossShout(false);
    }
    save();
  }
  function won() {
    // Credit a wave together with its checkpoint so a refresh cannot pay it twice.
    const repeat = data.levels[run.n] || data.paidWaves[run.n] > run.wave;
    const payout = run.chapter ? K.reward(data.kingdom, run.chapter, run.wave)
      : repeat ? 5 : 20 + 5 * (waves(run.n) - 1);
    if (!run.chapter && !repeat) {
      if (run.wave + 1 < waveCount(run)) data.paidWaves[run.n] = run.wave + 1;
      else delete data.paidWaves[run.n];
    }
    data.gold += payout;
    run.goldWon = (run.goldWon || 0) + payout;
    if (run.wave + 1 === waveCount(run)) {
      finish();
      return;
    }
    run.wave++;
    delete run.battle.burstBonus;
    run.ward = 0;
    run.fuel = 8;
    F.rearm(run.battle);
    delete run.bossLosses;
    delete run.missedAttack;
    run.remaining = bossHealth(run.n);
    run.battle.hp = 3;
    run.battle.defeated = [];
    save();
    bossHUD();
    combatHUD();
    expeditionHUD();
    S.play('heal');
    toast('+' + payout + (run.chapter ? ' 金币，满血再战！' : ' 金币，爱心已满！'));
    return {
      combat: run.battle,
      royal: K.royal(run),
      wave: run.wave,
      remaining: run.remaining,
      auto: autoOn,
      form: X.active(data.expedition, run),
      ward: 0,
    };
  }
  function fallen(reason, detail) {
    study.pause();
    S.music('off');
    quiet();
    run.lost = reason;
    run.scarred = true;
    if (!autoOn) X.tune(data.expedition, false);
    if (run.boss && detail?.boss) {
      run.bossLosses = Math.min(2, (run.bossLosses || 0) + 1);
      run.missedAttack = window.BossDojo.capture(detail);
    }
    run.battle.hp = 0;
    delete run.position;
    gamePad?.reset();
    $('#notice').classList.remove('show');
    combatHUD();
    save();
  }
  function gameOver(reason) {
    const cliff = reason === 'fall';
    const coach = canCoach(run);
    const bossTip = coach ? window.BossDojo.tip(run.missedAttack, run.battle.gear, Chiefs.at(run.n,run.wave,run.chapter)) : '看到「跳！」就起跳，等「反击！」再攻击。<br>选小芽慢动作，躲招时会慢一点。';
    const roadTip = (cliff ? '快到边缘再跳，空中还能接着跳。' : '看到叹号就跳开，按住攻击键就能连续施法。') +
      '<br>' + (X.aid(data.expedition) > 0 ? '小芽来帮忙，下一次会多留一点准备时间。' : '六六，收集的星星已经存好啦！');
    modal(
      cliff ? '掉下悬崖了！' : '爱心用完了！',
      `<div class="fallen-art">${art('cloud')}${hero('idle')}${art('star')}${art('star')}</div>
    <b>${stageName(run)}　·　${run.boss ? '首领战 ' + (run.wave + 1) + ' / ' + waveCount(run) : run.idx + ' / 5 段'}</b>
    <p>${run.boss ? bossTip : roadTip}</p>
    ${run.boss ? '<div class="boss-help">' + btn('retrySlow', art('idle') + '小芽慢动作', 'btn blue') +
      (coach ? btn('dojo', art('jump') + '练一招', 'btn dojo-invite', '跟小芽练一招') : '') + '</div>' : ''}
    <div class="retry-bar">${btn('home', '回家', 'btn small')}${run.boss ? btn('retryFlag', run.slow ? '原速再战' : '再战首领', 'btn gold') : (run.idx ? btn('retryFlag', '从旗子复活', 'btn small') : '') + btn('retryLevel', '本关重来', 'btn gold')}</div>`,
      null,
      'retry' + (run.boss ? ' boss-retry' : '') + (coach ? ' can-coach' : ''),
      'retry',
    );
  }
  function canCoach(cp) {
    return cp?.boss && cp.lost && cp.bossLosses >= 1 && window.BossDojo?.valid(cp.missedAttack);
  }
  function coach() {
    if (panel !== 'retry' || !canCoach(run) || !field?.arenaArt) return;
    window.BossDojo.open({
      modal,
      study,
      art,
      picture,
      svg,
      sound: S,
      scene: field.arenaArt,
      reduced: data.reduced,
      island: islandOf(run.n),
      stage: stageOf(run.n),
      wave: run.wave,
      royal: K.royal(run),
      attack: run.missedAttack,
      gear: run.battle.gear,
      back: () => gameOver(run.lost),
      retry: () => launch(run.n, false, true, run.chapter),
    });
  }
  function revive(cp, restart) {
    if (restart && !cp.boss) {
      // Keep coins and previously awarded answers. A retry never duplicates rewards.
      return {
        ...makeRun(cp.n, cp.chapter),
        ...(cp.chapter ? { factor: cp.factor, watched: cp.watched } : {}),
        qs: cp.qs,
        rain: cp.rain,
        bridgeUsed: !!cp.bridgeUsed,
        coins: cp.coins.slice(),
        earned: cp.earned,
        paid: cp.paid.slice(),
        discoveries: cp.discoveries,
        newFriends: cp.newFriends,
        single: cp.single,
        scarred: true,
        autoUsed: cp.autoUsed,
        spells: cp.spells,
        autoOn: cp.autoOn,
      };
    }
    const battle = { ...cp.battle, hp: 3, defeated: [] };
    const fresh = { ...cp, battle, fuel: 8, ward: 0 };
    F.rearm(battle);
    if (fresh.boss) fresh.remaining = bossHealth(cp.n);
    delete fresh.position;
    delete fresh.lost;
    return fresh;
  }
  function makeRun(n, chapter) {
    const qs = chapter ? [] : review.campaign(islandOf(n), stageOf(n), data.recalls, StudyTime.day(), weak());
    if (n === 7) {
      qs[3].options = shuffled([7, 9, 12]);
      qs[4].options = shuffled([13, 15, 16]);
    }
    return {
      n,
      ...(chapter ? { chapter, factor: K.factor(data.kingdom, chapter) } : {}),
      qs,
      idx: 0,
      first: 0,
      streak: 0,
      coins: [],
      assists: [],
      wrong: [],
      earned: 0,
      battle: freshCombat(),
      paid: [0, 0, 0, 0, 0],
      power: '',
      atGate: false,
    };
  }
  async function launch(n, restart = false, retryNow = false, chapter = 0, trackId = '') {
    if (chapter && (!K.available(data, chapter) || K.route(chapter).n !== n)) return;
    // 两篇各保留一个断点。刷新或导入后仍能选择陪练。
    const slot = chapter ? 'voyage' : 'checkpoint';
    const cp = data[slot];
    const returning = cp?.n === n && (!chapter || cp.chapter === chapter);
    const offer = !retryNow && returning && cp.boss && cp.lost;
    const retry = !!(!offer && returning && cp.lost);
    S.play(retry ? 'revive' : 'start');
    const island = islandOf(n),
      stage = stageOf(n);
    const checkpoint = retry ? revive(cp, restart) : returning ? cp : makeRun(n, chapter);
    X.normalize(checkpoint);
    checkpoint.battle ??= freshCombat();
    checkpoint.paid ??= previousPayouts(checkpoint);
    Rain.prepare(checkpoint, data);
    if (trackId && !chapter) {
      const index = checkpoint.qs.findIndex(q => q.key === trackId);
      if (index >= checkpoint.idx && !checkpoint.boss && !checkpoint.rain.results[index] &&
        !checkpoint.rain.hints.includes(index) && !checkpoint.rain.guides.includes(index)) {
        checkpoint.rain.slots[index] = null;
        checkpoint.target = index;
      }
    }
    const tutorial = n === 1 && !data.levels[1] && !checkpoint.idx && !checkpoint.paid[0] && !checkpoint.atGate;
    goto(
      'field',
      art(window.SproutWorlds.sky(island, stage, !!checkpoint.boss), 'sky scene' + island) +
        `<div class="tint tint${island}"></div><canvas id="world" aria-label="向右移动，收集星星，寻找宝箱和彩虹门"></canvas>
 <div class="top"><div class="adventure-stats">
 <div class="level-info glass"><b>${stageName(checkpoint)}</b><div class="gems"></div></div>
 <div class="life-board"><span>Lv.${cleared() + 1}</span><div class="life-tray" role="img"></div></div></div>
 <div class="tools">${btn('collected', art('star') + '<b id="count">0</b>', 'starcounter cream', '本关收集的星星')}${soundBtn()}${round('pause', 'pause', '暂停')}</div></div>
 <div class="buffs">${btn('cycle', '<span class="equipped-art"></span><span id="gearName"></span><span class="swap-label">· 换</span>', 'gear-cycle', '切换武器（K）')}<div id="ability"></div></div>
 <div class="magic-dock"></div><div class="secret-door"></div>
 ${checkpoint.boss ? '<div class="boss-meter" role="img"></div>' : ''}
 ${controlBar(rotateTip('field') + '<div class="guide">' +
   (checkpoint.boss ? '<div class="battle-call" role="status"></div>' : '<div class="how">← → 移动　空格跳跃　J 攻击　K 换武器</div>') +
   (checkpoint.boss && chapter ? '<div class="wind-mode">' + btn('takeStrike', '最后一下我来', 'btn small gold', '', 'hidden') : '') +
   btn('auto', '自动前进', 'btn small') + (checkpoint.boss && chapter ? '</div>' : '') + '</div>')}`,
      fieldMusic(checkpoint),
    );
    const canvas = $('#world'),
      sky = $('.field .sky');
    run = checkpoint;
    if (chapter) $('.field').dataset.chapter = chapter;
    if (run.boss) {
      $('.field').classList.add('arena');
      canvas.setAttribute('aria-label', '首领战，按住 J 键攻击，空格跳跃躲避');
      bossHUD();
    }
    autoOn = run.autoOn ?? data.auto;
    Pad.apply(view.querySelector('.control-bar'), data.controls);
    refreshHUD();
    const assets = {};
    const trials = F.trials(n, chapter);
    const gearIds = new Set([...data.owned, ...run.battle.picked, ...trials, ...Scouts.through(n,4,!!chapter)]);
    try {
      const list = [
        'idle',
        'run',
        'jump',
        'fly',
        'ground',
        'meadow',
        'cloud',
        'star',
        'chest',
        ...(chapter ? ['book'] : []),
        'gem',
        'heart',
        'crown',
        'isle' + island,
        ...window.Charms.assets,
        ...[...gearIds].filter(id => F.get(id)).map(id => items[id].icon),
        ...(data.kid && !avatar ? window.SproutMotion.assets : []),
      ];
      await Promise.all(
        list.map(async (k) => {
          const name = data.kid && !avatar && ['idle', 'run', 'jump', 'fly'].includes(k) ? 'kid' + k : k;
          assets[k.startsWith('isle') ? 'isle' : k] = await picture(name);
        }),
      );
      const custom = avatar ? await load(avatar) : null;
      const [bunnyIdle, bunnyJump] = tutorial ? await Promise.all([picture('idle'), picture('jump')]) : [];
      await Promise.all(Pets.list(data, src).filter(p => (p.open || p.id === K.royal(checkpoint)) && !assets[p.id]).map(async p => {
        assets[p.id] = await load(p.src);
      }));
      if (canvas !== $('#world')) return;
      data[slot] = run;
      data.kingdomLast = !!chapter;
      save();
      // 只在站稳且没有危险时介绍新伙伴。错过的发现仍可从本关手记查看。
      let safe = false, upcoming;
      const waiting = [];
      function invite() {
        clearTimeout(upcoming);
        if (!safe || !waiting.length || !canvas.isConnected || checkpoint !== run || gates?.active() || run.atGate || panel) return;
        upcoming = setTimeout(() => {
          if (!safe || checkpoint !== run || !canvas.isConnected || panel || gates?.active() || run.atGate || run.lost) return;
          if ($('#notice.show') || $('.encounter') || $('.rg-result')) return invite();
          const {kind,count} = waiting.shift();
          const title = count === X.creatures.length ? '怪物图鉴全部点亮！' :
            count === 12 ? '获得称号 · 浮岛探险家' : '发现 ' + X.creatures.find(c => c.id === kind).name;
          S.play('discover');
          canvas.parentElement.insertAdjacentHTML('beforeend',
            '<div class="encounter" role="status">' + art(kind) + title + '</div>');
          const el = $('.encounter');
          setTimeout(() => { el.remove(); invite(); }, 2000);
        }, 300);
      }
      if (!run.boss && run.rain?.slots.some(Boolean)) {
        gates = window.SproutGateHUD.create({
          root: canvas.parentElement, run, data, assets, field: () => field,
          review: q => Trail.note(data.trail, q, 'view'),
          ready: () => !!field && !panel && !run?.lost && run === checkpoint,
          pet: activeSpirit, petIcon, art, save, sound: name => S.play(name), speak, quiet, touch: () => study.touch(),
        });
      }
      companion = Friends.follow(canvas.parentElement, {
        active:activeSpirit, data, touch:() => study.touch(),
        ready:() => !panel && !rescue && !gates?.active() && run === checkpoint && !run.lost && !run.atGate,
      });
      field = window.createField(canvas, {
        friend:companion, bladePair:bladeFact,
        ...gates?.cfg,
        onFork(i) {
          companion?.hide();
          gates?.cfg.onFork(i);
          if (!data.read && !data.gateLearned) Friends.play(data,activeSpirit(),'gate');
        },
        rainStrike: !!(run.boss && run.rain?.strike),
        myFinish: lastTurn,
        repaired: () => data.machines.includes(island),
        lastPath: () => data.windPaths[island],
        strikeSpent(doubled) {
          run.rain.strike = false;
          if (doubled) {
            S.play('rainPrize');
            bossShout(true);
            const meter = $('.boss-meter');
            meter.classList.add('wind-double');
            setTimeout(() => meter.classList.remove('wind-double'), 1150);
          }
          // 和这次命中一起由 bossHit 保存，避免扣掉蓄力却漏记伤害。
        },
        controls: data.controls,
        giftStep: n === 1 && !data.levels[1] ? step => {
          const screen = canvas.parentElement;
          if (!screen?.dataset.gift || screen.dataset.gift === step) return;
          screen.dataset.gift = step;
          const notice = $('#notice');
          if (notice.textContent === '星星会自己飞过来！') notice.classList.remove('show');
        } : null,
        safeSpot(value) {
          safe = value;
          if (!safe) canvas.parentElement?.querySelector('.encounter')?.remove();
          invite();
        },
        island,
        stage,
        assets,
        custom,
        kid: data.kid && !avatar,
        tutorial,
        bunnyIdle,
        bunnyJump,
        coach(step) {
          const screen = canvas.parentElement;
          const how = screen.querySelector('.guide .how');
          const touch = matchMedia('(any-pointer: coarse)').matches;
          const cues = {
            right: '按住 → 向右走',
            jump: touch ? '向右走，按住黄键过沟' : '向右走，按住空格过沟',
            rescue: touch ? '跟小芽跳！点 ↑' : '跟小芽跳！按空格',
            attack: data.controls.autoAttack ? '靠近小怪自动打' : meleeStyle(run.battle.gear)
              ? (touch ? '靠近小怪，按住红键' : '靠近小怪，按住 J')
              : !touch ? '按住 J 攻击' : data.controls.large ? '按住红键，滑到黄键跳' : '按住红色攻击键',
            go: '真棒！向右找宝箱',
          };
          if (step === 'jump' || step === 'rescue') companion?.say('jump');
          if (step) screen.dataset.coach = step;
          else delete screen.dataset.coach;
          how.setAttribute('role', 'status');
          how.textContent = cues[step] || '← → 移动　空格跳跃　J 攻击　K 换武器';
        },
        combat: run.battle,
        boss: run.boss,
        advanced: !!chapter,
        royal: K.royal(run),
        wave: run.wave,
        remaining: run.remaining,
        owned: data.owned,
        trials,
        bossHit,
        bossCue,
        speedHUD,
        slow: run.slow === true,
        bridgeLight: n === 7 && run.boss && run.bridgeLight === true,
        lightSpent() {
          delete run.bridgeLight;
          save();
        },
        won,
        tier: cleared(),
        combatChange,
        fallen,
        gameOver,
        fx: data.fx,
        reduced: data.reduced,
        buddy: data.buddy && hasBuddy(),
        buddyRank: buddyRank(),
        form: X.active(data.expedition, run),
        companion: pet(),
        hat: data.expedition.hat,
        aid: X.aid(data.expedition),
        ward: run.ward,
        protection(left) {
          const changed = Math.ceil(run.ward) !== Math.ceil(left);
          run.ward = left;
          if (changed) {
            dirty = true;
            expeditionHUD();
          }
        },
        drain(dt) {
          const before = Math.ceil(run.fuel);
          run.fuel = Math.max(0, run.fuel - dt);
          if (Math.ceil(run.fuel) !== before) {
            dirty = true;
            expeditionHUD();
          }
          return !run.fuel;
        },
        spotted(kind, id) {
          const e = data.expedition;
          if (X.record(e, run, island, kind, id)) {
            if (e.seen[kind].count === 1) {
              (run.newFriends ??= []).push(kind);
              waiting.push({kind,count:Object.keys(e.seen).length});
              invite();
            }
            if (run.idx === 1 && !run.boss && !$('.nova-btn') && !run.spells) expeditionHUD();
            save();
          }
        },
        route: run.route,
        position: run.position,
        atGate: run.atGate,
        start: run.idx,
        collected: run.coins,
        power: run.power,
        scroll: (f) => {
          sky.style.objectPosition = `${f * 100}% 50%`;
        },
        sound: (name, event) => S.play(name, event),
        tip: toast,
        pickup(id) {
          study.touch();
          if (!run.coins.includes(id)) {
            run.coins.push(id);
            if (run.coins.length === 5 || run.coins.length === 15) companion?.say('star');
            data.stars++;
            run.earned++;
            $('#count').textContent = run.coins.length;
            $('#count').parentElement.classList.remove('pop');
            void $('#count').offsetWidth;
            $('#count').parentElement.classList.add('pop');
            save();
          }
        },
        gate(idx, lane) {
          if (idx !== run.idx) return;
          companion?.hide();
          voice.stop();
          if (run.rain?.slots[idx]) {
            if (gates?.active()) throughGate(lane);
            return;
          }
          study.tick();
          run.atGate = true;
          delete run.position;
          if (!chapter || (idx === 2 && !run.watched)) save();
          if (chapter) openStarChest();
          else showPuzzle();
        },
      });
      gamePad = Pad.mount(canvas.parentElement, movement, fraction => {
        if (panel || rescue || run?.lost || gates?.active()) return;
        if (autoOn) toggleAuto(false);
        field.walkTo(fraction);
      }, data.controls);
      if (offer) {
        field.pause(true);
        S.music('off');
        gameOver(run.lost);
      } else if (panel === 'pause') field.pause(true);
      else if (run.atGate) chapter ? openStarChest() : showPuzzle();
      else {
        study.touch();
        toggleAuto(autoOn);
        if (run.crossing && !run.boss) return openCrossing();
        if (run.boss && run.rain?.strike) {
          // 蓄力标志常驻在血条旁，避免把尚未生效的奖励说成破盾。
          S.play('starlight');
        } else if (run.bridgeLight && run.boss) {
          S.play('starlight');
          toast('星桥照亮落点！看到「跳！」就跳');
        } else if (retry) toast(run.slow ? '小芽帮你放慢躲招！' : '满血复活！六六，再来一次吧！');
        else if (run.boss && run.remaining > 0) {
          if (chapter) toast(K.royal(run) === 'cub' ? '王子要俯冲啦！' : '留意脚下的落点！');
          else if (!Chiefs.at(run.n, run.wave)) toast('点亮起的按钮！');
        }
        else if (checkpoint.target != null && checkpoint.idx <= checkpoint.target) {
          const q = checkpoint.qs[checkpoint.target];
          toast('足迹任务　去第 ' + (checkpoint.target + 1) + ' 段找 ' + q.a + ' × ' + q.b + '！');
        }
        else if (returning) toast('欢迎回来，六六！从上次的地方继续吧。');
        else {
          const greeting = chapter ? '小怪会发射光球！按住攻击打掉它，或跳过去！' : tutorial
            ? '六六，带小芽去开宝箱吧！'
            : n === 2 && data.machines.includes(1) ? '风车吹来一阵风，跟着小芽去果园！'
            : stage === 1
              ? stories[island - 1]
              : stage === 2
                ? '六六，记住卡牌上的数字哦！'
                : '六六，试着找出数字的规律吧！';
          toast(greeting);
          speak(greeting);
        }
        const speakingChief = run.boss && data.chiefVoice && Chiefs.at(run.n,run.wave,run.chapter);
        if (!speakingChief && activeSpirit() && (retry || run.boss || !data.read)) {
          companion.say(retry ? 'retry' : run.boss ? 'boss' : 'start');
        }
      }
    } catch (e) {
      if (canvas !== $('#world')) return;
      console.error(e);
      modal('云路还没铺好', '<p>没能加载关卡，重试一次吧。</p>' + btn(chapter ? 'voyage:' + chapter : 'level:' + n, '再试一次', 'btn gold'), home);
    }
  }
  function expeditionHUD() {
    if (!run?.n || !$('.magic-dock')) return;
    const e = data.expedition,
      site = X.secrets[islandOf(run.n) - 1];
    const magic = run.boss || run.idx > 1 || (run.idx === 1 && run.discoveries.some(slot => slot >= 8));
    const screen = $('.field');
    if (run.idx !== 1) delete screen.dataset.gift;
    const f = X.forms.find((x) => x.id === e.form);
    const caption = f
      ? f.id === 'rainbow'
        ? run.fuel > 0
          ? '彩虹 ' + Math.ceil(run.fuel) + ' 秒'
          : '彩虹充能中'
        : f.name.slice(0, 2)
      : '变身';
    const charged = !(run.spells & X.spellsBit(run));
    $('.magic-dock').innerHTML =
      btn('atlas', art('crown') + caption, 'suit-chip', '变身图鉴（V）') +
      (magic && charged
        ? btn('nova', art('gem') + '星光魔法', 'nova-btn', '星光魔法（M）')
        : run.ward > 0
          ? '<span class="nova-btn">' + art('gem') + '保护 ' + Math.ceil(run.ward) + ' 秒</span>'
          : '');
    $('.secret-door').innerHTML =
      !run.chapter && !run.boss && run.idx >= 1 && e.gates[site.id] !== 3
        ? btn(
            'secret',
            art('isle' + site.id) + '<span>' + site.door + '秘境</span>',
            'door-btn',
            '发现隐藏地图（E）',
          )
        : '';
  }
  function expeditionChange() {
    save();
    if (page === 'field' && field) {
      gates?.refresh();
      const e = data.expedition;
      field.dress(X.active(e, run), pet(), e.hat, X.aid(e));
      expeditionHUD();
    }
  }
  function holdField() {
    if (!field || rescue || run?.lost || run?.atGate || run?.remaining === 0 || panel) return false;
    gates?.cancel();
    study.pause();
    field.pause(true);
    gamePad?.reset();
    hushPet();
    flush();
    return true;
  }
  function challenge() {
    const e = data.expedition;
    const back = page === 'field' ? showPause : settings;
    const tips = [
      '连续失败会放慢预警，连续两关无伤会加快',
      '多留一点准备时间，开箱最多恢复两颗心',
      '按关卡逐步变难',
      '小怪和首领更快出招，后九关留意俯冲后的三个落点',
    ];
    modal(
      '动作难度',
      '<div class="difficulty-list">' +
        X.difficulty
          .map(
            (title, i) =>
              '<button data-difficulty="' +
              i +
              '" aria-pressed="' +
              (i === e.mode) +
              '"><b>' +
              title +
              '</b><small>' +
              tips[i] +
              '</small>' +
              (i === e.mode ? svg('check') : '') +
              '</button>',
          )
          .join('') +
        '</div><p class="note">只调整手动战斗和跳跃，乘法内容不变。</p>' +
        btn('close', '知道啦', 'btn gold small'),
      back,
      'difficulty-panel',
      'difficulty',
    );
    $('.difficulty-list').onclick = (ev) => {
      const b = ev.target.closest('[data-difficulty]');
      if (!b) return;
      e.mode = +b.dataset.difficulty;
      S.play('click');
      expeditionChange();
      back();
    };
  }
  function openAtlas(initial, exit) {
    if (!exit) {
      if (page === 'field' && panel !== 'pause') {
        if (!holdField()) return;
        exit = resume;
      } else exit = page === 'field' ? showPause : clearModal;
    }
    const e = data.expedition;
    window.SproutAtlas.open({
      art,
      svg,
      btn,
      modal,
      e,
      levels: cleared(),
      exit,
      character: data.kid && !avatar,
      reduced: data.reduced,
      sound: S,
      islands,
      initial,
      companion: pet,
      save(property) {
        if (property === 'pet') { data.kingdom.companion = false; data.spirit = ''; }
        if (property === 'form' && e.form && planToday().form?.id === e.form) markWish('adventure');
        expeditionChange();
      },
      enter: run?.chapter ? null : (id, back) => vaultRoom(false, id, back, exit),
    });
  }
  function enterVault(nova) {
    if (page !== 'field' || !run?.n || run.lost || panel) return;
    if (!nova && run.chapter) return;
    if (nova && run.spells & X.spellsBit(run)) return toast('星光魔法已经用过啦！');
    if (!nova && (run.boss || run.idx < 1)) return toast('第一个宝箱后，留意天空里的小岛！');
    if (nova && !run.boss && !run.idx) return toast('打开第一个宝箱后获得魔法！');
    if (nova && !run.boss && run.idx === 1 && !run.discoveries.some(slot => slot >= 8))
      return toast('看到小怪时，魔法就会亮起来！');
    if (nova && !run.boss && !field?.targets()) return toast('这段路上的小怪已经走啦！');
    if (run.chapter) {
      // 进阶章的星光魔法直接施放，不能再弹出一道九九表题。
      if (field?.starMagic()) {
        run.spells |= X.spellsBit(run);
        if (run.boss) S.play('starlight');
        save();
        expeditionHUD();
      }
      return;
    }
    if (!holdField()) return;
    vaultRoom(nova, islandOf(run.n), resume, resume);
  }
  function vaultRoom(nova, id, back, exit) {
    const fromAtlas = panel === 'atlas';
    const e = data.expedition,
      site = X.secrets[id - 1];
    if (!nova && !Object.hasOwn(e.gates, id)) {
      e.gates[id] = 0;
      save();
    }
    const restore = (fn) => () => {
      S.music(page === 'field' ? fieldMusic(run) : page === 'victory' ? 'end' : 'home');
      fn();
    };
    S.play('portal');
    S.music('puzzle');
    window.SproutVault.open({
      modal,
      art,
      svg,
      sound: S,
      study,
      speak,
      celebrate,
      id,
      nova,
      fromAtlas,
      level: run?.n || 1,
      boss: !!run?.boss,
      wave: run?.wave || 0,
      stage: e.gates[id] || 0,
      actor: data.kid ? 'kidjump' : 'jump',
      back: restore(back),
      goAtlas: restore(() => openAtlas(String(id), exit)),
      guide(el, q, solve) { attachHelp(el.querySelector('.vault-path'), q, solve); },
      complete(n) {
        if (nova) {
          run.spells |= X.spellsBit(run);
          if (run.boss) run.ward = 5;
          field.starMagic();
          if (run.boss) S.play('starlight');
        } else if (n > (e.gates[id] || 0)) {
          e.gates[id] = n;
          if (n === 3) {
            data.gold += site.gold;
            if (page === 'victory' && run?.n && islandOf(run.n) === id) $('.detour')?.remove();
            updateWallet();
          }
        }
        save();
        expeditionHUD();
      },
    });
  }
  function refreshHUD() {
    combatHUD();
    expeditionHUD();
    const count = run.boss ? 5 : run.idx;
    $('.gems').innerHTML = times(5, (i) => art('gem', 'icon' + (i < count ? '' : ' unlit'))) + `<b>${count}/5</b>`;
    $('#count').textContent = run.coins.length;
    $('#ability').innerHTML = run.power
      ? art(run.power === 'magnet' ? 'star' : run.power === 'wing' ? 'heart' : 'gem') + powerNames[run.power]
      : '';
    if (!run.boss) $('.guide .how').style.visibility = run.idx > 0 ? 'hidden' : '';
  }
  function toggleAuto(value) {
    autoOn = value;
    if (run?.n && value) run.autoUsed = true;
    if (run?.n && run.autoOn !== value) {
      run.autoOn = value;
      save();
    }
    field?.key('auto', autoOn);
    const b = $('[data-do="auto"]');
    if (!b) return;
    b.classList.toggle('blue', autoOn);
    b.textContent = autoOn ? (run.boss && run.finale ? '改为全自动' : '停止自动') : run.boss ? '自动战斗' : '自动前进';
    if (run.boss) {
      const meter = $('.boss-meter');
      const opt = $('[data-do="takeStrike"]');
      if (opt) opt.hidden = !autoOn || !!run.finale;
      meter.classList.toggle('wind-finish', !!(autoOn && run.finale));
      if (meter.dataset.state === 'open') $('.battle-call').innerHTML =
        (autoOn && lastTurn() ? '最后一击！点攻击' : '反击！') + '<kbd>J</kbd>';
    }
    b.setAttribute('aria-pressed', String(autoOn));
  }
  function pause() {
    if (panel || !field || run?.lost) return;
    gates?.cancel();
    rescue?.pause(true);
    study.pause();
    flush();
    field.pause(true);
    S.play('pause');
    S.music('off');
    showPause();
  }
  function latestGate() {
    const results = run?.rain?.results;
    for (let i = (run?.idx || 0) - 1; i >= 0; i--) if (results?.[i]) return i;
    return -1;
  }
  // 回看已经通过的门只播放教学，不再次提交答案或消耗星星。
  function rainReview() {
    const idx = latestGate();
    if (idx < 0) return;
    Trail.note(data.trail, Rain.question(run,idx), 'view');
    save();
    const roster = Pets.list(data,src);
    const teacher = roster.find(p => p.id === activeSpirit() && p.open) || roster[0];
    layer.replaceChildren();
    panel = 'spiritlab';
    const back = modalBack = () => {
      quiet();
      lesson?.destroy();
      lesson = null;
      showPause();
    };
    lesson = window.SproutSpiritLab.open({
      root: layer, q: Rain.question(run,idx), pet: teacher, reduced: data.reduced, art: src,
      sound: name => S.play(name), speak: data.read && !data.muted ? speak : null,
      done: back, continueLabel: '回到暂停页',
    });
    study.touch();
  }
  function showPause() {
    modal(
      '冒险暂停',
      `<p>${stageName(run)} · ${run.boss ? '首领战 ' + (run.wave + 1) + ' / ' + waveCount(run) : '已走完 ' + run.idx + ' / 5 段'}${latestGate() >= 0 ? btn('rainReview', '回看彩虹门', 'rg-review') : ''}</p>
 <div class="pause-atlas">${btn('pad', '手机操作', 'btn small blue')}${btn('atlas', art('dragon') + '变身图鉴', 'btn small')}${btn('challenge', '动作 · ' + X.paceName(X.aid(data.expedition)), 'btn small')}${fullButton()}</div>
 ${run.boss ? '<div class="wind-assists">' : ''}${run.boss && autoOn ? btn('finishMode', '最后一下我来 · ' + (run.finale ? '开' : '关'), 'btn small slow-toggle', '', 'aria-pressed="' + !!run.finale + '"') : ''}
 ${run.boss ? btn('slow', art('idle') + '小芽慢动作 · ' + (run.slow ? '开' : '关') +
   (autoOn ? '（手动战斗时生效）' : ''), 'btn small slow-toggle' + (run.slow ? ' blue' : ''), '', 'aria-pressed="' + !!run.slow + '"') : ''}${run.boss ? '</div>' : ''}
 <div class="stack">${btn('resume', '继续冒险', 'btn gold')}<div class="row">${btn('armory', art('gear' + run.battle.gear) + '武器库', 'btn small')}${btn('spirits', petIcon() + '灵宠', 'btn small pet-pause')}${btn(run.chapter ? 'kingdom' : 'map', run.chapter ? '星狮王国' : '冒险地图', 'btn small')}${btn('home', '保存并回家', 'btn small')}</div></div>
 <p class="note">今日活动 ${duration(today())} · 解题与搭建 ${solveTime(StudyTime.day())} · ${run.boss ? '首领战进度已保存' : '已记住最近的落脚点'}</p>`,
      resume,
      'pause',
      'pause',
    );
  }
  function resume() {
    clearModal();
    if (rescue) rescue.pause(false);
    else field?.pause(false);
    study.touch();
    toggleAuto(autoOn);
    S.music(fieldMusic(run));
  }

  const kindNames = {
    calc: '口算挑战',
    story: '生活小侦探',
    array: '数一数',
    missing: '乘法侦探',
    pattern: '找规律',
    memory: '翻牌记忆',
  };
  const bridgeQuest = () => run?.n === 7 && run.idx === 3 && run.qs[3].a === 3 && run.qs[3].b === 4;
  const machineQuest = () => run?.n ? window.Machines.match(run) : 0;
  const starQuest = () => run?.n === 17 && run.idx === 0 && run.qs[0].key === '6x6';
  // 看懂分组是独立的小故事，不拿选对运算符冒充记住了乘积。
  function peachQuestion(parent, pair = 0) {
    const p = data.post;
    const orchard = parent && run.n === 2 && !run.chapter && run.idx === 4 && puzzle.q.answer !== 12;
    const sets = [[3,4],[4,3],[2,5],[5,2],[3,6],[4,5],[3,2],[5,4]];
    // 自选两题从同一对数字开始，插题则避开紧接着要答的乘积。
    let seq = pair === 1 ? p.plate - p.plate % 2 : p.plate;
    const numbers = () => sets[Math.floor(seq/2) % sets.length];
    if (parent) {
      for (let i = 0; i < sets.length; i++, seq += 2) {
        const [x,y] = numbers();
        if ((seq % 2 ? x + y : x * y) !== puzzle.q.answer) break;
      }
    }
    const [a,b] = orchard ? [3,4] : numbers();
    const multiply = orchard || seq % 2 === 0;
    const q = window.SproutPlates.make(a,b,multiply,Math.random() < .5);
    plate = {q, seq:parent ? p.plate : seq, parent, pair, orchard, partner:orchard ? orchardFriend(pet()) : null,
      missed:false, assisted:false, done:false};
    renderPeach();
    speak(q.prompt);
  }
  function renderPeach() {
    modal(plate.orchard ? '风吹来三盘桃子' : '乘法还是加法？',window.SproutPlates.render(plate.q,{...plate,btn,art}),
      leavePeach,'plates-sheet','plates');
  }
  function leavePeach() {
    const parent = plate.parent;
    plate = null;
    if (parent) {
      run.plateSeen = run.idx;
      save();
      showPuzzle();
    } else clearModal();
  }
  function peachAction(name,i) {
    if (panel !== 'plates' || !plate) return;
    const {q,done} = plate;
    if (name === 'plateRead') return speak(done ? q.explain : q.prompt,true);
    if (done) {
      if (name !== 'plateNext') return;
      const next = !plate.parent && plate.pair === 1 ? () => peachQuestion(false,2) : leavePeach;
      if (!offerRest(next)) next();
      return;
    }
    if (name === 'platePick' && i === q.answer) {
      study.tick();
      plate.done = true;
      if (plate.orchard) Post.harvest(data.post,StudyTime.day(),plate.partner?.id);
      data.post.plate = (plate.seq + 1) % 20000;
      if (plate.parent) run.plateSeen = run.idx;
      S.play('correct');
      save();
      renderPeach();
      celebrate(12);
      speak(q.explain);
    } else {
      if (name === 'plateHint') plate.assisted = true;
      else if (name === 'platePick') plate.missed = true;
      else return;
      S.play(plate.missed?'retry':'hint');
      renderPeach();
      speak(q.hint);
    }
  }
  function typing() {
    return run === data.warmup && !!run?.hand && !run.result && !run.useChoices &&
      data.post.ready.includes(puzzle.q.key);
  }
  function renderPad() {
    const {q,missed,assisted} = puzzle;
    const show = q.kind === 'story' && !missed && !assisted ? '一共有 □' : q.equation;
    const prompt = q.kind === 'calc' ? '自己算一算，按出答案。' : q.prompt;
    const hint = missed || assisted ? (missed ? '再想想，' : '') + q.hint :
      data.post.shiny.includes(q.key) ? '这句已经点亮啦，再来试试！' : '第一次就独立答对，点亮一颗金星！';
    const entry = '<output class="pad-value" aria-live="polite">' + (run.digits || '?') + '</output>';
    const keys = [1,2,3,4,5,6,7,8,9,'back',0,'ok'].map(v=>btn('digit:'+v,
      v==='ok' ? '确定' : v==='back' ? '退格' : v, 'num-key '+(typeof v==='number'?'':v),
      v==='back'?'删除一位':v==='ok'?'提交答案':'输入 '+v, (v==='ok'||v==='back')&&!run.digits?'disabled':'')).join('');
    modal('黄金挑战',`<div class="pad-order">${run.idx+1} / ${run.qs.length}</div>
      <div class="pad-layout"><div class="pad-story${q.kind==='array'?' pad-array'+(q.groups>5?' two-sets':''):''}">
      <div class="pad-prompt">${prompt}${btn('read',svg('sound'),'read','听题目')}</div>
      ${q.kind==='array'?dots(q.size,q.groups):''}
      <div class="pad-expr ${q.kind==='pattern'?'sequence':''}">${show.replace('□',entry)}</div>
      <div class="pad-hint" role="status">${missed||assisted?'':art('star')}${hint}</div>
      <div class="pad-foot">${btn('choices','换成选项','btn small') }${!assisted&&!missed ? btn('hint',art('bulb')+'提示','btn small') : ''}</div></div>
      <div class="num-keys" role="group" aria-label="星星数字键盘">${keys}</div></div>`,
      exitPuzzle,'number-pad','puzzle');
  }
  function digit(key) {
    if (panel !== 'puzzle' || !typing()) return;
    if (key === 'ok') {
      if (!run.digits) return;
      const answer = Number(run.digits);
      delete run.digits;
      if (answer === puzzle.q.answer) return choose(puzzle.q.options.indexOf(answer),false,true);
      if (!puzzle.missed) run.wrong.push(run.idx);
      puzzle.missed = true;
      Trail.note(data.trail,puzzle.q,'attempt');
      save();
      S.play('retry');
      renderPad();
      speak('再想一想。'+puzzle.q.hint);
      return;
    }
    const old = run.digits || '';
    if (key === 'back') run.digits = old.slice(0,-1);
    else if (/^\d$/.test(key) && old.length<2) run.digits = old==='0' ? key : old+key;
    else return;
    const field = $('.pad-value');
    field.textContent = run.digits || '?';
    for (const b of document.querySelectorAll('.num-key.ok,.num-key.back')) b.disabled = !run.digits;
    save();
  }
  function questionPrompt(q) {
    if (starQuest()) return run.filled ? '六排星星，一共多少颗？' : '五排有 30 颗。六六，帮我补上最后一排！';
    if (bridgeQuest()) return '每块桥板要 3 颗星，4 块要几颗？';
    if (typing() && q.kind === 'calc') return '自己算一算，按出答案。';
    return q.kind === 'memory' && run.faceUp ? '牌翻开啦，再算一次。' : q.prompt;
  }
  const questionText = (q) =>
    questionPrompt(q) + (['calc', 'pattern', 'memory'].includes(q.kind) ? q.equation : '');
  function showPuzzle() {
    document.querySelectorAll('.pressed').forEach((b) => b.classList.remove('pressed'));
    const q = run.qs[run.idx],
      memory = q.kind === 'memory';
    $('#notice').classList.remove('show');
    puzzle = {
      q,
      hidden: !memory || !!run.flipped,
      seen: run.seen || [],
      assisted: run.assists.includes(run.idx),
      missed: run.wrong.includes(run.idx),
    };
    // 不改原题、选项、计分、旧档模板。仅在原来的 1 × 9 生活题换成果园情境。
    if (run.n === 2 && !run.chapter && run.idx === 4 && q.kind === 'story' && q.a === 1 && q.b === 9 && !q.difficulty)
      puzzle.q = {...q, orchard:true, prompt:'每棵树结 1 个桃子，9 棵树一共几个？',
        hint:'从左到右数一数，每棵树上都有一个桃子。',explain:'9 棵树，每棵 1 个，一共 9 个桃子。'};
    S.music('puzzle');
    // 每座岛的寻宝关有一次看图对比。机关、翻牌、彩虹门和隔天复习的计分流程保持独立。
    if (!run.result && run.plateSeen !== run.idx && q.kind === 'story' && !machineQuest() && !bridgeQuest() &&
        !puzzle.missed && !puzzle.assisted && (run.mode === 'mixed' || (run.n && stageOf(run.n) === 2 && run.idx === 4 && !run.paid[4])))
      return peachQuestion(true);
    renderPuzzle();
    if (!run.result && !bridgeQuest() && !machineQuest())
      speak(!puzzle.hidden ? '记住三张牌上的数字，准备好就翻面。' : questionText(puzzle.q));
  }
  function mainBridge() {
    modal('星桥救援', '<div class="bridge-quest"></div>', exitPuzzle, 'quest-panel', 'puzzle');
    window.StarBridge.mount($('.bridge-quest'), {
      mission: {
        solved: !!run.result,
        options: puzzle.q.options,
        seen: puzzle.seen,
        amount: run.planks || 0,
        choose(i, amount) {
          run.planks = amount;
          choose(i);
        },
        count(amount) {
          run.planks = amount;
          if (!puzzle.assisted) run.assists.push(run.idx);
          puzzle.assisted = true;
          save();
        },
        prize() {
          return (run.lastPrize ? '星星 +' + run.lastPrize : '已领取') + ' · ' + powerNames[run.nextPower];
        },
      },
      reduced: data.reduced,
      muted: data.muted,
      mute(value) {
        data.muted = value;
        sync();
        save();
      },
      exit: exitPuzzle,
      speak,
    });
    $('.br-head').insertAdjacentHTML('beforeend', questionHelp());
  }
  function sixthRow() {
    return `<div class="constellation ${run.filled ? 'filled' : ''}">
      <div class="star-square" role="img" aria-label="${run.filled ? '六排星星' : '五排星星，空着最后一排'}，每排六颗">
      ${times(36, (i) => art('star', i >= 30 ? 'final-row' : ''))}</div>
      <div class="star-request">${art(hasBuddy() ? 'jump' : 'idle')}<b>30 ＋ 6 = ?</b>
      ${run.filled ? '' : btn('lastRow', '补上 6 颗星', 'btn gold')}</div></div>`;
  }
  function rewardControls() {
    if (run.n === 1 && run.idx === 1 && run.first === 2 && !run.paid[2])
      return '<div class="pair-offer">' + btn('continue', '继续冒险', 'btn gold') +
        btn('pairUp', art('star') + '试试两颗一组', 'btn') + '</div>';
    if (run.n && run.idx === 2)
      return `<div class="fork" role="group" aria-label="选一条路继续">
      ${btn('continue', art('star') + '<span>星星花园<small>磁力自动吸星</small></span>', 'trail-pick garden')}
      ${btn('cloudPath', art('cloud') + '<span>飞翼云路<small>滑翔得更远</small></span>', 'trail-pick skyway')}</div>`;
    if (run.n && run.idx === 4 && autoOn) return '<div class="wind-finale">' +
      btn('continue', '自动战斗', 'btn small') + btn('myFinish', '最后一下我来', 'btn gold next small') + '</div>';
    return btn(
      'continue',
      (run.idx + 1 === run.qs.length ? (run.n ? '挑战首领' : '查看成果') : run.n ? '继续冒险' : '下一题') + svg('right'),
      'btn gold next',
    );
  }
  function renderPuzzle() {
    if (typing()) return renderPad();
    const { q, hidden, seen, assisted, missed } = puzzle,
      memory = q.kind === 'memory',
      preview = memory && !hidden;
    const done = run.result;
    if (done && run.quick && !run.buddyUp && !run.waking && run.n && run.idx !== 2 && run.idx !== 4) {
      modal('答对啦！', '<div class="reward"><b>' + art('star') + ' +' + (run.lastPrize ?? 2) +
        '　' + q.a + ' × ' + q.b + ' = ' + q.a * q.b + '</b>' +
        btn('continue','继续跑 ' + svg('right'),'btn gold next') + '</div>',
        exitPuzzle, 'quick-prize', 'puzzle');
      return;
    }
    const hasHint = assisted || missed;
    if (bridgeQuest()) return mainBridge();
    if (machineQuest()) return machineRoom();
    const title = starQuest() ? '六六星的约定' : kindNames[q.kind];
    const body = done
      ? `<div class="reward">
  <h3>${run.shiny ? '<span class="shiny-win">' + art('star')+' 闪亮金星 +1</span>' : run.waking ? '六六星醒啦！' : run.buddyUp ? buddyNames[buddyRank()] + '长大啦！' : starQuest() ? '六六星来庆祝啦！' : run.firstTry ? ['六六，答对啦！', '真棒，一次答对！', '好眼力！', '又解开一题！', '全都解开啦！'][run.idx] : '解开啦！'}</h3>
  <div class="equation">${q.a} × ${q.b} = <strong>${q.a * q.b}</strong></div>
  <div class="rhyme">${L.rhyme(q.a, q.b)} ${btn('read', svg('sound'), 'read', '听口诀')}</div>
  ${starQuest() ? '<p class="star-party">' + art('star') + '五六三十，再添一排，30 ＋ 6 = 36！' + art('star') + '</p>' : '<p>' + (run.waking ? '六六三十六，这是你的专属口诀！六六星来陪你冒险啦。' : q.explain) + '</p>'}
  <div class="prize">${art('star')} ${run.lastPrize === 0 ? '已领取' : '+' + (run.lastPrize ?? (run.firstTry ? 2 : 1))} ${run.healed ? art('heart') + ' +' + (run.healCount || 1) : ''}${run.n && run.idx === 2 ? '　选一条路继续' : run.n && run.idx < 4 ? '　获得' + powerNames[run.nextPower] : ''}</div>
  ${rewardControls()}
 </div>`
      : `<div class="problem">
 <div class="ask">${preview ? '记住数字的位置，准备好就翻面。' : questionPrompt(q)}${btn('read', svg('sound'), 'read', '听题目')}</div>
 ${run.n === 1 && run.idx === 2 && run.single && !run.paid[2] ? btn('singleAgain', '换回一颗一组', 'hint-btn switch-back') : ''}
 ${q.kind === 'array' ? dots(q.size, q.groups) : ''}
 ${starQuest() ? sixthRow() : preview ? '' : q.orchard ? window.SproutPlates.trees() : q.kind === 'story' && !hasHint ? `<div class="story-art">${hero('idle')}${art('bulb')}</div>` : `<div class="equation ${q.kind === 'pattern' ? 'sequence' : ''}">${q.equation.replace('□', '<strong>?</strong>')}</div>`}
 <div class="answers ${memory ? 'memory' : ''}">${q.options
   .map((v, i) => {
     const wrong = seen.includes(i),
       facedown = memory && hidden && !run.faceUp && !wrong;
     return btn(
       'answer:' + i,
       `<small>${i + 1}</small><b>${facedown ? '?' : v}</b>`,
       'choice' + (facedown ? ' back' : '') + (wrong ? ' tried' : ''),
       facedown ? '第' + (i + 1) + '张牌' : '选择 ' + v,
       preview || wrong ? 'disabled' : '',
     );
   })
   .join('')}</div>
 ${
   preview
     ? btn('flip', '记住了，翻面！', 'btn gold')
     : `<div class="hint-area">${hasHint ? `<p aria-live="polite">${missed ? '再想一想。' : ''}${q.hint}</p>` : btn('hint', art('bulb') + '看提示', 'hint-btn')}${memory && !run.faceUp ? btn('peek', '再看一次', 'hint-btn') : ''}</div>`
 }
 </div>`;
    modal(
      title,
      `<div class="q-progress">${questionHelp() || art(run.n ? 'chest' : 'book')}<span>${run.idx + 1} / ${run.qs.length}</span></div>${body}`,
      exitPuzzle,
      'quiz' +
        (done ? ' correct' : '') +
        (starQuest() && !done ? ' constellation-panel' + (run.filled ? '' : ' pending-stars') : ''),
      'puzzle',
    );
  }
  function readPuzzle() {
    const q = puzzle.q;
    speak(
      run.result
        ? L.rhyme(q.a, q.b) + '。' + q.explain
        : q.kind === 'memory' && !puzzle.hidden
          ? '记住数字的位置，准备好就翻面。'
          : questionText(q),
      true,
    );
  }
  function assist() {
    Trail.note(data.trail, puzzle.q, 'view');
    if (!puzzle.assisted) {
      run.assists.push(run.idx);
      puzzle.assisted = true;
      save();
    }
    S.play('hint');
    renderPuzzle();
    speak(puzzle.q.hint);
  }
  function choose(i, guided = false, typed = false) {
    if (typing() !== typed) return;
    if (panel !== 'puzzle' || run.result || !puzzle.hidden || puzzle.seen.includes(i)) return;
    if (guided && (!puzzle.assisted || puzzle.q.options[i] !== puzzle.q.answer)) return;
    if (!guided && machineQuest() && !$('.machine-host [data-do="answer:' + i + '"]:not(:disabled)')) return;
    if (!machineQuest() && starQuest() && !run.filled) return;
    const { q } = puzzle;
    quiet();
    if (q.options[i] !== q.answer) {
      // 牌的位置和口诀分开判断。亮牌后从三个完整选项重选，算错才记入错题。
      if (q.kind === 'memory' && !run.faceUp) {
        run.faceUp = true;
        save();
        S.play('flip');
        renderPuzzle();
        if (!machineQuest()) speak(questionText(q));
        return;
      }
      if (!puzzle.missed) {
        run.wrong.push(run.idx);
        puzzle.missed = true;
      }
      Trail.note(data.trail, q, 'attempt');
      puzzle.seen.push(i);
      run.seen = puzzle.seen;
      save();
      if (bridgeQuest()) return;
      S.play('retry');
      renderPuzzle();
      const el = $(`[data-do="answer:${i}"]`);
      el?.classList.add('wobble');
      if (!machineQuest()) {
        if (puzzle.seen.length > 1 && $('.hint-area p')) {
          const line = $('.hint-area p');
          const explanation = q.kind === 'missing' ? q.explain : q.a + ' 个一组，共 ' + q.b + ' 组。' + L.rhyme(q.a,q.b);
          line.textContent = explanation;
          line.insertAdjacentHTML('afterbegin', art('jump', 'wind-helper') +
            '<span class="wind-count" aria-hidden="true">' + times(q.b, j => '<i style="--j:'+j+'">'+(j+1)*q.a+'</i>') + '</span> ');
          speak(explanation);
        } else speak('再想一想。' + q.hint);
      }
      return;
    }
    // 只让数值相同的答案归位。找因数、翻牌和灵宠代答不能把选项误画成乘积。
    const source = !guided && !data.reduced && q.kind !== 'missing' && q.answer === q.a * q.b
      ? $(`.choice:not(.back)[data-do="answer:${i}"] b`)?.getBoundingClientRect() : null;
    // 当天已看完整答案的口诀，换一轮、换问法或换成手输也仍是跟练。
    if (!puzzle.assisted && data.petExplained[q.key] === StudyTime.day()) {
      puzzle.assisted = true;
      run.assists.push(run.idx);
    }
    const firstTry = !puzzle.assisted && !puzzle.missed;
    run.quick = !!(firstTry && run.n && !run.chapter && run.idx !== 2 && run.idx !== 4 &&
      (q.kind === 'calc' || q.kind === 'array') && progress(q.key).first > 0 &&
      !machineQuest() && !bridgeQuest() && !starQuest() && !(run.n === 1 && run.idx === 1));
    study.tick();
    run.waking = q.key === '6x6' && !hasBuddy();
    const oldRank = buddyRank();
    // 本关重来会保留原题和选项。重复打开同一只宝箱只结算本次表现和星星差额。
    const repeated = run.n && run.paid[run.idx] > 0;
    if (!repeated) {
      const record = progress(q.key);
      record.total++;
      if (firstTry) {
        record.first++;
        record.streak++;
      } else {
        record.streak = 0;
        record.miss++;
      }
      data.facts[q.key] = record;
      const day = StudyTime.day(), previous = data.recalls[q.key];
      const remembered = Trail.publish(data, q, firstTry, {
        assisted: puzzle.assisted,
        missed: puzzle.missed,
        corrected: puzzle.missed && !puzzle.assisted,
        turned: q.kind === 'memory' && run.faceUp,
      });
      if (run === data.warmup && remembered) {
        if (typed) data.post.typed[q.key] = day;
        (run.remembered ??= []).push(q.key);
        if (run.qs.length === 1) {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          run.yesterday = previous.day === StudyTime.day(yesterday);
        }
      }
      if (firstTry && hasBuddy() && data.buddyFacts.length < 9 && !data.buddyFacts.includes(q.key))
        data.buddyFacts.push(q.key);
    }
    run.buddyUp = oldRank > 0 && buddyRank() > oldRank;
    if (firstTry) {
      run.first++;
      run.streak++;
    } else {
      run.streak = 0;
    }
    data.best = Math.max(data.best, run.streak);
    if (firstTry && !typed && !guided && q.options.length === 3 && !bridgeQuest() && !machineQuest() &&
        q.kind !== 'memory') {
      Post.unlock(data.post, q.key);
      if (!repeated) data.post.picked[q.key] = StudyTime.day();
    }
    const shiny = typed && firstTry && Post.earn(data.post, q.key);
    if (shiny) run.shiny = true;
    const reward = (firstTry ? 2 : 1) + Number(shiny);
    const stars = run.n ? Math.max(0, reward - run.paid[run.idx]) : reward;
    run.lastPrize = stars;
    if (run.n) {
      run.paid[run.idx] += stars;
      run.healed = run.battle.hp < 3;
      if (run.healed) {
        run.healCount = Math.min(3 - run.battle.hp, X.aid(data.expedition) > 0 ? 2 : 1);
        run.battle.hp += run.healCount;
        S.play('heal');
      }
    }
    data.stars += stars;
    run.earned += stars;
    run.firstTry = firstTry;
    run.result = true;
    const badge = machineQuest();
    if (badge && !data.machines.includes(badge)) data.machines.push(badge);
    if (badge >= 2) Saga.unlock(data.post.sagas, badge, StudyTime.day(), activeSpirit());
    if (badge === 7) data.windPaths[badge] = run.machine?.move === 7;
    run.nextPower = powers[(run.idx + (run.n ? stageOf(run.n) - 1 : 0)) % 3];
    if (run.n && run.idx === 3 && stageOf(run.n) === 1) run.nextPower = 'rainbow';
    save();
    S.play(run.shiny || run.waking || run.buddyUp ? 'unlock' : 'correct');
    if (!bridgeQuest() || guided) renderPuzzle();
    if (source) window.SproutFeel.solve(source, $('.reward .equation strong'));
    if (run.quick && $('.quick-prize')) {
      // 仅刚刚独立完成的熟题自动接续。重载、求助、切屏和自主阅读都可停下。
      const current = $('.quick-prize');
      const next = current.querySelector('.next');
      const stop = () => { clearTimeout(timer); current.classList.remove('wind-flow'); };
      const timer = setTimeout(() => {
        if (current.isConnected && !document.hidden && current.classList.contains('wind-flow')) forward();
      }, data.read ? 3200 : 2000);
      current.style.setProperty('--flow-time', data.read ? '3.2s' : '2s');
      current.classList.add('wind-flow');
      next.insertAdjacentHTML('beforebegin', btn('stayHere', '慢慢看', 'btn small wind-wait'));
      current.querySelector('.wind-wait').onclick = e => {
        e.stopPropagation();
        stop();
        e.currentTarget.remove();
      };
    }
    celebrate(run.waking || run.buddyUp ? 72 : 18);
    speak((guided ? '一起记一记。' : run.idx === 0 ? '六六，答对啦！' : '') + L.rhyme(q.a, q.b));
  }
  function throughGate(lane) {
    const idx = run.idx;
    const event = Rain.settle(run, data, lane);
    if (!event) return;
    study.tick();
    const q = Rain.question(run, idx);
    const {win, result, fresh, combo} = event;
    if (fresh && run.chapter) {
      const event = result === 'miss' ? 'attempt' : result === 'hit' &&
        data.trail.log[Trail.key(q)]?.view !== StudyTime.day() ? 'solo' : 'help';
      Trail.note(data.trail, q, event);
    }
    if (fresh && !run.chapter) {
      const row = progress(q.key);
      row.total++;
      if (win) {
        row.first++;
        row.streak++;
        if (hasBuddy() && data.buddyFacts.length < 9 && !data.buddyFacts.includes(q.key))
          data.buddyFacts.push(q.key);
      } else { row.streak = 0; row.miss++; }
      data.facts[q.key] = row;
      Trail.publish(data, q, win, { assisted: result === 'help', missed: result === 'miss' });
    }
    if (win) {
      if (combo === 3) run.battle.rainShield = true;
      field.rainbowBoost(combo === 3);
    }
    // 作答后与开箱共用下一段及存档流程，不写入已领取的宝箱奖励。
    const spec = fresh && result === 'miss' && !run.bridgeUsed && q.kind !== 'missing' &&
      Rescue.plan(q.a, q.b, event.choice);
    if (spec) {
      run.bridgeUsed = true;
      run.crossing = { ...spec, idx };
    } else if (fresh && (result === 'miss' || event.hinted || event.guided)) Trail.note(data.trail, q, 'view');
    gates.finish(event, !!spec);
    delete run.position;
    delete run.route;
    run.nextPower = run.chapter ? 'magnet' : '';
    nextSection(true);
  }
  function forward(route = 'magnet', finale = false) {
    if (panel !== 'puzzle' || !run.result) return;
    if ((run.n || run.idx+1 < run.qs.length) && offerRest(() => {renderPuzzle(); forward(route,finale);})) return;
    if (run.n && run.idx === 4) run.finale = !!(autoOn && finale);
    if (machineQuest() === 3) run.bridgeLight = true;
    delete run.machine;
    if (run.idx === 2) delete run.single;
    if (run.n && run.idx === 2) run.route = run.nextPower = route;
    else delete run.route;
    delete run.planks;
    delete run.filled;
    nextSection();
  }
  // 只拿已经做过的题演示交换律，绝不展示下一只宝箱的答案。
  function bladeFact() {
    if (!run?.n) return;
    const current = !run.boss && Rain.question(run,run.idx);
    const allowed = (a,b) => a !== b && (!current || a*b !== current.a*current.b);
    for (let i = run.boss ? 4 : run.idx - 1; i >= 0; i--) {
      if (run.rain?.slots[i] && run.rain.results[i] !== 'hit') continue;
      const q = run.chapter ? (run.rain?.slots[i] && Rain.question(run,i)) : run.qs[i];
      if (q && allowed(q.a,q.b)) return [q.a,q.b];
    }
    const remembered = Object.keys(data.facts).filter(k => /^[1-9]x[1-9]$/.test(k) &&
      allowed(+k[0],+k[2]) && data.facts[k]?.first > 0);
    return remembered.at(-1)?.split('x').map(Number);
  }
  function nextSection(fromGate = false) {
    run.idx++;
    if (run.n) {
      delete run.battle.burstBonus;
      if (!run.chapter && run.streak === 3) run.battle.burstBonus = true;
    }
    run.atGate = false;
    run.result = false;
    delete run.quick;
    delete run.useChoices;
    delete run.shiny;
    delete run.digits;
    delete run.flipped;
    delete run.faceUp;
    delete run.seen;
    if (run.idx === (run.chapter ? 5 : run.qs.length)) {
      if (!run.n) return finish();
      Object.assign(run, { idx: 4, boss: true, wave: 0, remaining: bossHealth(run.n), power: '' });
      run.battle.hp = 3;
      delete run.battle.rainShield;
      run.fuel = 8;
      F.rearm(run.battle);
      run.battle.defeated = [];
      delete run.position;
      save();
      launch(run.n, false, false, run.chapter);
      return;
    }
    if (run.n) {
      run.power = run.nextPower;
      run.fuel = 8;
      F.rearm(run.battle);
      run.battle.defeated = [];
      save();
      if (panel) clearModal();
      puzzle = null;
      if (run.n === 1 && run.idx === 1 && !data.levels[1]) $('.field').dataset.gift = 'magnet';
      refreshHUD();
      S.music('field');
      field.advance(run.power, data.buddy && hasBuddy(), run.battle, run.route, buddyRank());
      if (data.expedition.form === 'rainbow') field.dress('rainbow');
      study.touch();
      toggleAuto(autoOn);
      if (run.crossing) return openCrossing();
      if (fromGate) return;
      if (run.streak === 3) {
        companion?.say('cheer');
        if ([37,38].includes(run.battle.gear)) return toast('连对三题！这段路多一次爆裂！');
      }
      if (run.n === 1 && run.idx === 4 && !run.chapter && data.machines.includes(1)) {
        S.play('starlight');
        return toast('四架风车一起送风，乘风冲刺！');
      }
      if (run.chapter) {
        if (run.idx === 3) toast('星阵点亮！带上彩虹冲刺吧！');
        return;
      }
      toast(
        run.n === 7 && run.idx === 4 ? '带上 12 颗星，去灯塔接小芽！' :
        { magnet: '星星会自己飞过来！', wing: '按住跳跃，能滑翔得更远！', rainbow: '加速、吸星、滑翔更远！' }[
          run.power
        ],
      );
    } else {
      save();
      showPuzzle();
    }
  }
  function exitPuzzle() {
    modal(
      '想休息一下吗？',
      `<p>${run.n ? '已经保存进度，下次就从这里继续。' : run === data.warmup ? '进度已保存，首页点「续练」就能继续。' : '练习已保存，下次点「继续练习」就能回来。'}</p><div class="row">${btn('close', '继续答题', 'btn gold')}${btn(run.n ? 'home' : 'leavePractice', run.n ? '保存并回家' : '退出练习')}</div>`,
      renderPuzzle,
      'confirm',
    );
  }
  function leavePractice() {
    if (run === data.warmup || run?.mode === 'recall' || run?.mode === 'bonus') return home();
    if (run?.from === 'book') book(false);
    else home();
  }
  function finishWarmup() {
    const memory = run.remembered || [], single = run.qs.length === 1;
    const wish = run.mode === 'recall' || !due().length;
    const anotherWish = wish && !planToday().count && data.post.opened;
    const title = wish && !data.post.math && data.post.opened ? '数学小愿实现啦！' :
      run.mode === 'bonus' ? '加练完成！' : '隔天挑战完成！';
    const rhyme = (key) => L.rhyme(Number(key[0]), Number(key[2]));
    const message = memory.length
      ? single && data.recalls[memory[0]]?.day === StudyTime.day()
        ? `${run.yesterday ? '昨天' : '上次'}的${rhyme(memory[0])}，今天你自己想起来啦！`
        : '你又自己想起了 ' + memory.length + ' 句！' + memory.map(rhyme).join('、') + '。'
      : run.first === run.qs.length
        ? '这次全是你自己解开的！'
        : '认真想，试一试，你把每题都解开了！';
    const resume = data.drill ? btn('keepPractice', '接着做第 ' + (data.drill.idx + 1) + ' 题', 'btn gold') : '';
    const fx = fxNames.filter((_, i) => cost[i] > totalStars() - run.earned && cost[i] <= totalStars());
    const day = StudyTime.day();
    const medal = run.mode === 'recall' && ![data.trialDay,data.trialHalf,data.trialUsed].includes(day);
    const perfect = run.first === run.qs.length && !run.assists.length && !run.wrong.length;
    if (medal) data[perfect ? 'trialDay' : 'trialHalf'] = day;
    data.warmup = null;
    data.practice++;
    save();
    view.innerHTML = `<div class="screen victory">${art('field', 'sky')}${dust(28)}<div class="beam"></div>
      <div class="paper result recall-result">
        <h2>${title}</h2>
        <div class="souvenir">${art('photo', 'real-photo', '六六的通关照片')}${art('kidjump', 'celebrant', '卡通六六')}${art('star', 'badge-star')}</div>
        <p class="recall-message">${message}</p>
        ${fx.length ? '<p>新拖尾「' + fx.join('、') + '」已解锁！</p>' : ''}
        ${medal ? btn('shop',art('crown')+' 今日勋章 · 去工坊'+(perfect?'免费':'半价')+'进化一次','btn small gold trial-gift') : ''}
        ${btn('report', art('star') + ' +' + run.earned + '　独立答对 ' + run.first + ' / ' + run.qs.length + ' 题　·　成长记录' + svg('right'), 'recall-score')}
        <div class="row${anotherWish?' has-adventure':''}">${btn('leavePractice', '今天到这儿', resume || anotherWish ? 'btn' : 'btn gold')}${resume}${btn('practice:bonus', '再练一句')}${anotherWish ? btn('nextWish','去做冒险小愿','btn gold') : ''}</div>
      </div></div>`;
    page = 'victory';
    celebrate(48);
    speak(message);
    if (wish) markWish('math');
    offerRest();
  }
  function finish() {
    clearTimeout(toastTimer);
    $('#notice').classList.remove('show');
    clearModal();
    closeField();
    puzzle = null;
    S.music('end');
    S.play('win');
    if (run === data.warmup) return finishWarmup();
    if (run.chapter) return finishVoyage();
    const n = run.n,
      coins = run.coins.length;
    const score = 1 + (run.first >= 3) + (coins >= 15);
    const perfect = run.first === 5;
    const firstClear = n && !data.levels[n];
    const newForm = firstClear && X.forms.find((f) => f.level === n && !X.unlocked(data.expedition, cleared(), f));
    const gold = run.goldWon || 0;
    if (n) {
      if (!run.autoUsed) X.tune(data.expedition, true, !run.scarred);
      data.levels[n] = Math.max(data.levels[n] || 0, score);
      data.checkpoint = null;
      if (firstClear) S.play('levelup');
    } else {
      data.practice++;
      data.drill = null;
    }
    const newFX = fxNames.filter((_, i) => cost[i] > totalStars() - run.earned && cost[i] <= totalStars());
    save();
    const final = n === 27,
      headline = final
        ? '六六点亮了九座浮岛！'
        : n
          ? '六六，闯关成功！'
          : perfect
            ? '六六，五题全对！'
            : '练习完成！';
    const action = n
      ? final
        ? btn('kingdom', '9 × 19 进阶篇', 'btn gold')
        : btn('level:' + (n + 1), stageOf(n) === 3 ? '下一座岛' : '下一关', 'btn gold')
      : run.mode === 'weak' && !weak().length
        ? btn('report', '看看成长记录', 'btn gold')
        : btn('practice:' + run.mode, '再练一次', 'btn gold');
    const levelup = n
      ? `<div class="boss-prize">${art('gold')}<span><b>首领奖励　+${gold} 金币</b>${firstClear ? `<small class="level-reward">升到 ${cleared() + 1} 级！${n <= 3 ? guardians[n - 1][1] + '成了灵宠' : '武器施法更快啦'}</small>` : '<small>再接再厉！</small>'}</span></div>`
      : '';
    const souvenir = `<div class="souvenir">${art('photo', 'real-photo', '六六的通关照片')}${art('kidjump', 'celebrant', '卡通六六')}${art('star', 'badge-star')}</div>`;
    const badges = [
      ['过关', true, '首领已过'],
      ['收集', coins >= 15, coins + ' / 25 颗'],
      ['独立解题', run.first >= 3, run.first + ' / 5 题'],
    ].map(([title, lit, hint]) => '<div class="medal-slot">' + art('star', 'icon' + (lit ? '' : ' unlit'), lit ? '已点亮' : '还在努力') +
      '<b>' + title + '</b><small>' + hint + '</small></div>').join('');
    const miss = run.qs.find((q,i) => run.wrong.includes(i) || run.assists.includes(i));
    const nextHint = miss ? '明天再试试 ' + miss.a + ' × ' + miss.b + ' 吧！' :
      run.first === 5 ? '五题都靠自己，真棒！' : '跑到终点啦！下次试试点彩虹门。';
    const invite = n && firstClear && n <= 3 ? guardians[n-1] : null;
    const unlocked = newForm ? '解锁' + newForm.name + ' · 手记里换装'
      : newFX.length ? '新拖尾「' + newFX.join('、') + '」' : final ? '九座岛都点亮啦！'
      : firstClear && stageOf(n) === 3 ? '新地图「' + islands[islandOf(n)] + '」已开启！' : '';
    view.innerHTML = `<div class="screen victory">${art(final ? 'night' : 'field', 'sky')}${dust(40)}<div class="beam"></div><div class="paper result ${firstClear ? 'upgraded' : ''} ${n ? 'journal-result' : ''}">
   <h2>${headline}</h2>
   ${n ? `<div class="journey-photo">${souvenir}<div class="earned-total">${art('star')} 星星 +${run.earned}</div></div>
   <div class="medals">${badges}</div><p class="next-hint">${nextHint}</p>
   ${levelup}
   <div class="discoveries">${invite ? btn('takeFriend',art(invite[0]) + (n===1?'带龙王去果园':'带'+invite[1]+'出发'), 'mini-link wind-invite') : unlocked}
    ${final ? btn('map','冒险地图','mini-link') : ''}
   </div>` : `${souvenir}
   <div class="row prize-row">${art('star')} +${run.earned} <span>独立答对 ${run.first} / 5 题</span></div>
   <p>${unlocked || (perfect ? '五题都靠自己，真棒！' : '需要练习的口诀已记到错题本。')}</p>`}
   <div class="row">${btn(n ? 'home' : 'leavePractice', n ? '回家' : '返回')}${n ? btn('journal', '本关手记') : ''}${final ? btn('award', '领取奖状', 'btn gold') : ''}${action}</div>
 </div></div>`;
    page = 'victory';
    celebrate(88);
    speak(headline);
    offerRest();
  }
  function journal() {
    const id = islandOf(run.n), site = X.secrets[id-1];
    const form = X.forms.find(f=>f.level===run.n);
    const links = btn('level:'+run.n,'再玩一次','btn small') +
      btn('shop',art('gold')+'买武器','btn gold small') +
      btn('atlas'+(form?':'+form.id:''),art('crown')+'去变身','btn small') +
      (data.expedition.gates[site.id] !== 3 ? btn('detour',art('isle' + id) + site.door + '秘境','btn small detour') : '') +
      (data.machines.includes(id) ? btn('visit:'+id,'回访'+islands[id-1],'btn small blue') : '');
    const friends = X.creatures.filter(c => run.newFriends?.includes(c.id));
    const row = run.qs.map((q,i) => {
      const gate = {hit:'彩虹门选对啦', pass:'彩虹门路过', miss:'再记一记', help:'跟着提示走'}[run.rain?.results[i]];
      const note = gate || (run.assists.includes(i) ? '借提示完成' : run.wrong.includes(i) ? '自己改对' : '自己想出来');
      return btn('chant:' + i, '<b>' + q.a + ' × ' + q.b + ' = ' + (q.a*q.b) + '</b><span>' +
        L.rhyme(q.a,q.b) + '</span><small>' + note + '</small>' + svg('sound'), 'story-line');
    });
    modal('六六的本关手记', '<div class="story-list">' + row.join('') + '</div>' +
      '<p>集满 15 颗星，点亮收集章。独立答对 3 题，点亮解题章。</p>' +
      '<div class="wind-links">'+ links +
      (friends.length ? btn('lookFriends', art(friends[0].id) + '新发现 '+friends.length+' 种', 'btn small') : '') +
      '</div>'+btn('close','收好手记','btn gold small'),clearModal,'journal-sheet','journal');
  }
  function award() {
    if (cleared() !== 27) return;
    const fromReport = !!panel;
    modal(
      '九九乘法冒险家',
      `<article class="diploma">
  <div class="seal">${art('photo', 'real-photo', '六六的照片')}${art('cup')}</div>
  <h3>九九乘法冒险家</h3>
  <h4>授予　<b>六六</b></h4>
  <p>你穿过 9 座浮岛，跑完了 135 段路，<br>点亮星辉城堡，独立答对 ${covered()} 句口诀！</p>
  <div class="postmarks">${times(9, (i) => art('isle' + (i + 1)))}</div>
  <p>遇到难题时，你愿意停下来想一想，再试一次。<br>这就是冒险家最了不起的本领！</p>
  <div class="sign">${hero('jump')} 星芽奇旅 · 星辉城堡</div>
 </article>
 <div class="row">${btn('close', '返回')}${btn('print', '打印奖状', 'btn gold')}</div>`,
      fromReport ? report : clearModal,
      'award',
      'award',
    );
    S.play('unlock');
    celebrate(46);
  }
  function backup() {
    modal(
      '本地存档',
      `<p>备份九九冒险、9 × 19 进阶篇、普通练习和隔天挑战进度，以及星星、金币、武器、灵宠、已解锁的讲解、活动与解题时长、设置等。备份里不包含照片。</p><div class="stack">${btn('export', '下载存档', 'btn gold')}${btn('import', '读取存档')}${btn('reset', '重新开始', 'btn small')}</div><p class="note">读取存档会替换当前进度，建议先下载备份。</p>`,
      settings,
      'backup',
    );
  }
  function download() {
    flush();
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.href = url;
    a.download = '星芽奇旅-六六的冒险存档.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  // Rebuild questions from known templates on import. Never render strings from a file.
  function decode(raw) {
    const num = (x, max = 1e8) => {
      if (!Number.isInteger(x) || x < 0 || x > max) throw Error();
      return x;
    };
    const d = defaults();
    d.controls = Pad.clean(raw.controls);
    d.voiceStyle = savedVoice(raw);
    for (const target of targets) {
      const valid = ways(target);
      if (Array.isArray(raw.builds?.[target]))
        d.builds[target] = valid.filter((k) => raw.builds[target].includes(k));
    }
    if (raw.v !== 1 || !raw.facts || !raw.levels) throw Error();
    d.days = StudyTime.clean(raw.days);
    d.solveDays = StudyTime.cleanSolving(raw.solveDays, d.days);
    for (const k of Object.keys(d)) if (typeof d[k] === 'boolean' && typeof raw[k] === 'boolean') d[k] = raw[k];
    if (raw.bookState) d.bookState = { a: num(raw.bookState.a, 9) || 2, b: num(raw.bookState.b, 9) || 3 };
    if (raw.bridgeStage != null) d.bridgeStage = num(raw.bridgeStage, 2);
    if (raw.draft)
      d.draft = {
        count: num(raw.draft.count, 9) || 1,
        size: num(raw.draft.size, 9) || 1,
        scene: num(raw.draft.scene, 2),
        mode: num(raw.draft.mode, 2),
      };
    for (const k of ['stars', 'practice', 'best']) d[k] = num(raw[k]);
    d.gateChain = num(raw.gateChain ?? 0, 4);
    d.gateSides = /^[01]{0,2}$/.test(raw.gateSides || '') ? String(raw.gateSides || '') : '';
    d.fx = num(raw.fx, 5);
    for (let i = 1; i <= 27 && raw.levels[i]; i++) d.levels[i] = num(raw.levels[i], 3);
    d.kingdom = K.clean(raw.kingdom, d.levels);
    d.expedition = X.clean(raw.expedition, Object.keys(d.levels).length);
    cleanSpirit(d, raw);
    d.machines = machineBadges(raw.machines);
    d.windPaths = windChoices(raw.windPaths, d.machines);
    d.gold = num(raw.gold ?? 0);
    const equipment = (raw.owned ?? []).map(x => num(x, items.length - 1));
    d.owned = F.inventory(equipment);
    if (equipment.some(id => !d.owned.includes(id))) throw Error();
    d.gear = num(raw.gear ?? 0, items.length - 1);
    if (!d.owned.includes(d.gear)) throw Error();
    for (const [a, b] of allFacts) {
      const k = L.key(a, b),
        f = raw.facts[k];
      if (f)
        d.facts[k] = {
          total: num(f.total),
          first: num(f.first, f.total),
          streak: num(f.streak, f.total),
          miss: num(f.miss, f.total),
        };
    }
    d.post = Post.clean(raw.post, d.facts);
    d.recalls = review.clean(raw.recalls, d.facts);
    d.trail = Trail.clean(raw.trail, d.facts);
    d.buddyFacts = [...new Set(Array.isArray(raw.buddyFacts) ? raw.buddyFacts : [])]
      .filter((k) => typeof k === 'string' && /^[1-9]x[1-9]$/.test(k) && d.facts[k]?.first)
      .slice(0, 9);
    for (const name of ['checkpoint', 'drill', 'warmup', 'voyage']) {
      const c = raw[name];
      if (!c) continue;
      const advanced = name === 'voyage';
      const fieldRun = name === 'checkpoint' || advanced;
      const n = fieldRun ? num(c.n, Math.min(Object.keys(d.levels).length + 1, 27)) : null;
      if ((fieldRun && !n) || !Array.isArray(c.qs)) throw Error();
      if (advanced && (!K.available(d, c.chapter) || K.route(c.chapter).n !== n || c.qs.length ||
        !num(c.factor, 9) || c.result || (c.atGate && c.idx !== 2))) throw Error();
      const count = advanced ? 5 : c.qs.length;
      if (name === 'warmup') {
        if (count < 1 || count > 5 || (c.mode !== 'recall' && !(c.mode === 'bonus' && count === 1))) throw Error();
      } else if (count !== 5 || (name === 'drill' && c.mode === 'recall' && raw.warmup)) throw Error();
      const ids = (arr, limit) => [...new Set(arr.map((i) => num(i, limit)))];
      const power = (p) => (powers.includes(p) ? p : '');
      const qs = c.qs.map((q) => {
        const item = L.make(q.a, q.b, q.kind, q.storyId, q.difficulty);
        if (
          Array.isArray(q.options) &&
          q.options.length === 3 &&
          new Set(q.options).size === 3 &&
          q.options.includes(item.answer) &&
          q.options.every((x) => Number.isInteger(x) && x >= 1 && x <= 81)
        )
          item.options = q.options;
        return item;
      });
      const saved = (d[name] = {
        qs,
        idx: num(c.idx, count - 1),
        coins: ids(c.coins, 24),
        assists: ids(c.assists, count - 1),
        wrong: ids(c.wrong, count - 1),
        first: num(c.first, count),
        streak: num(c.streak, count),
        earned: num(c.earned, c.rain && fieldRun ? 41 : 35),
        power: power(c.power),
        nextPower: power(c.nextPower),
        atGate: !!c.atGate,
        result: !!((!n || c.atGate) && c.result),
        firstTry: !!c.firstTry,
        waking: !!c.waking,
        buddyUp: !!c.buddyUp,
        flipped: !!c.flipped,
        seen: advanced ? [] : ids(c.seen || [], 2).filter((i) => qs[c.idx].options[i] !== qs[c.idx].answer),
      });
      if (advanced) {
        saved.chapter = c.chapter;
        saved.factor = c.factor;
        saved.watched = c.watched === true || c.idx > 2;
        if (c.labBridge && saved.atGate && saved.idx === 2 && !saved.watched) {
          const spec = Rescue.plan(saved.factor,saved.chapter,c.labBridge.choice);
          if (!spec) throw Error();
          saved.labBridge = spec;
          if (typeof c.labBridge.manual === 'boolean') saved.labBridge.manual = c.labBridge.manual;
          saved.bridgeUsed = true;
        }
        if (saved.flipped) throw Error();
      }
      if (c.faceUp === true && saved.flipped && qs[saved.idx].kind === 'memory') saved.faceUp = true;
      if (!advanced && n === 17 && !saved.idx && c.filled) saved.filled = true;
      if (n === 7 && saved.idx === 3 && c.planks != null) saved.planks = num(c.planks, 12);
      if (n && saved.idx === 3 && ['magnet', 'wing'].includes(c.route) && saved.power === c.route)
        saved.route = c.route;
      if (n) {
        saved.n = n;
        Rain.restore(saved, c.rain, d);
        if (!advanced && c.target != null) saved.target = num(c.target,4);
        if (c.bridgeUsed === true) saved.bridgeUsed = true;
        if (c.crossing && !c.boss && !c.lost && !saved.atGate && saved.idx > 0) {
          const idx = saved.idx - 1, q = Rain.question(saved, idx);
          const spec = Rescue.plan(q.a, q.b, c.crossing.choice);
          if (!spec || saved.rain?.results[idx] !== 'miss' || q.kind === 'missing' ||
            !saved.rain.slots[idx]?.options.includes(spec.choice)) throw Error();
          saved.crossing = { ...spec, idx };
          if (typeof c.crossing.manual === 'boolean') saved.crossing.manual = c.crossing.manual;
          saved.bridgeUsed = true;
        }
        saved.newFriends = X.creatures.map(m => m.id).filter(id => Array.isArray(c.newFriends) && c.newFriends.includes(id));
        if (n === 1 && saved.idx === 2 && qs[2].key === '2x3' && c.single?.a === 1 && c.single.b === 3) {
          saved.single = L.make(1,3,c.single.kind,c.single.storyId);
          if (Array.isArray(c.single.options) && c.single.options.length === 3 &&
              c.single.options.every(v=>Number.isInteger(v) && v>=1 && v<=81) && c.single.options.includes(3))
            saved.single.options = c.single.options;
        }
        if (!advanced && saved.atGate && c.machine && window.Machines.match(saved)) saved.machine = window.Machines.clean(c.machine);
        for (const key of ['discoveries', 'scarred', 'autoUsed', 'spells', 'fuel', 'ward']) saved[key] = c[key];
        X.normalize(saved);
        if (c.boss) {
          if (saved.idx !== 4 || saved.atGate || saved.result) throw Error();
          saved.boss = true;
          if (c.slow === true) saved.slow = true;
          if (c.finale === true) saved.finale = true;
          if (n === 7 && c.bridgeLight === true) saved.bridgeLight = true;
          saved.wave = num(c.wave, waveCount(saved) - 1);
          saved.remaining = num(c.remaining, bossHealth(n));
          saved.goldWon = num(c.goldWon ?? 0, 90);
          if (advanced && saved.wave === 1 && !K.cleared(d.kingdom, c.chapter)) d.kingdom.princePaid = c.chapter;
          if (c.bossLosses && window.BossDojo?.valid(c.missedAttack)) {
            saved.bossLosses = num(c.bossLosses, 2);
            saved.missedAttack = window.BossDojo.capture(c.missedAttack);
          }
        }
        saved.paid =
          Array.isArray(c.paid) && c.paid.length === 5 ? c.paid.map((x) => num(x, 2)) : previousPayouts(saved);
        if (c.quick === true && saved.result && saved.firstTry && !advanced && [0,1,3].includes(saved.idx) &&
            !window.Machines.match(saved) && !(saved.n === 7 && saved.idx === 3)) {
          saved.quick = true;
          saved.lastPrize = num(c.lastPrize ?? 2, 2);
        }
        saved.healed = !!c.healed;
        if (saved.healed) saved.healCount = c.healCount === 2 ? 2 : 1;
        if (c.lost === 'hurt' || c.lost === 'fall') saved.lost = c.lost;
        const stats = c.battle;
        saved.battle = freshCombat(d.gear);
        if (stats) {
          const picked = saved.battle.picked.map((_, i) =>
            i > saved.idx || stats.picked[i] === -1 ? -1 : num(stats.picked[i], items.length - 1),
          );
          const gear = num(stats.gear, items.length - 1);
          const loot = ids(stats.loot ?? [],items.length - 1);
          const obtainable = Scouts.through(n,saved.idx,advanced);
          if (loot.some(id => !obtainable.includes(id))) throw Error();
          if (!d.owned.includes(gear) && !picked.includes(gear) && !loot.includes(gear)) throw Error();
          saved.battle = {
            ...(loot.length ? {loot} : {}),
            ...(loot.includes(stats.newGear) && stats.newGear !== gear ? {newGear:stats.newGear} : {}),
            ...(!saved.boss && stats.rainShield === true ? {rainShield:true} : {}),
            ...(stats.shieldSpent === true ? { shieldSpent: true } : {}),
            ...(stats.sleepSpent === true ? { sleepSpent: true } : {}),
            ...(stats.sleepSpent === true && stats.dreamShield === true ? { dreamShield: true } : {}),
            ...(stats.burstSpent === true ? { burstSpent: true } : {}),
            ...(!advanced && saved.streak === 3 && stats.burstBonus === true ? { burstBonus: true } : {}),
            gear,
            picked,
            hp: saved.lost ? 0 : Math.max(1, num(stats.hp, 3)),
            defeated: ids(stats.defeated, 4),
          };
        }
        if (typeof c.autoOn === 'boolean') saved.autoOn = c.autoOn;
        const p = c.position;
        if (p && [p.island, p.stage, p.index, p.tile, p.x].every(Number.isFinite)) {
          saved.position = { island: p.island, stage: p.stage, index: p.index, tile: p.tile, x: p.x };
        }
      } else {
        if (name !== 'warmup' && !['mixed', 'weak', 'recall', 'memory', 'facts', 'pattern', 'missing'].includes(c.mode)) throw Error();
        if (name === 'warmup' && Array.isArray(c.remembered)) {
          saved.remembered = [...new Set(c.remembered)].filter((k) => qs.some((q) => q.key === k));
          saved.yesterday = !!c.yesterday;
        }
        Object.assign(saved, {
          mode: c.mode,
          from: c.from === 'book' ? 'book' : 'home',
          bookNum: num(c.bookNum, 9) || 2,
          bookSel: num(c.bookSel, 9) || 3,
          bookTab: num(c.bookTab, 3),
        });
      }
      if (c.plateSeen === c.idx) saved.plateSeen = c.idx;
      if (name === 'warmup' && c.hand === true) {
        saved.hand = true;
        if (c.useChoices) saved.useChoices = true;
        else if (!saved.result && typeof c.digits === 'string' && /^[0-9]{1,2}$/.test(c.digits)) saved.digits = c.digits;
        if (saved.result && c.shiny && d.post.shiny.includes(qs[c.idx].key)) saved.shiny = true;
      }
      if (c.lastPrize !== undefined) saved.lastPrize = num(c.lastPrize, saved.shiny ? 3 : 2);
    }
    splitPractice(d);
    d.paidWaves = waveLedger({...d,paidWaves:raw.paidWaves});
    return d;
  }
  function replaceData(replacement, reset = false) {
    modal(
      reset ? '从头开始？' : '读取这份存档？',
      `<p>${reset ? '星星、金币、武器、关卡、每日时长和学习记录都会清空。' : '将恢复 ' + Object.keys(replacement.levels).length + ' 个已通关关卡、' + replacement.gold + ' 枚金币和 ' + replacement.stars + ' 颗星星。'}</p><p>当前进度将被替换。</p>
 <div class="row">${btn('close', '取消')}<button type="button" class="btn gold" id="confirm">${reset ? '确认清空' : '确认读取'}</button></div>`,
      backup,
      'confirm',
    );
    $('#confirm').onclick = () => {
      study.destroy();
      data = replacement;
      if (reset) { cleanSpirit(data,data); data.post = Post.clean(); }
      startClock();
      bookNum = data.bookState?.a || 1;
      bookSel = data.bookState?.b || 1;
      bookTab = 0;
      project = Math.max(
        0,
        targets.findIndex((n) => data.builds[n]?.length !== ways(n).length),
      );
      width = rows = 2;
      save();
      sync();
      home();
      toast(reset ? '新的旅程开始啦' : '读取成功！');
    };
  }
  function uploadSave() {
    const input = $('#progressFile');
    input.value = '';
    input.onchange = async () => {
      try {
        const f = input.files[0];
        if (!f || f.size > 300000) throw Error();
        const d = decode(JSON.parse(await f.text()));
        if (panel) replaceData(d);
      } catch {
        toast('这份存档读不出来，请检查文件');
      }
    };
    input.click();
  }

  function action(id, el) {
    if (opening) {
      if (id === 'skipIntro') opening();
      return;
    }
    const [name, arg] = id.split(':'),
      i = Number(arg);
    if (data.autoFull && ['start', 'level', 'switch', 'voyage', 'switchStar', 'warmup', 'keepPractice', 'wishMath', 'handMail', 'practice', 'machine', 'bridge', 'maker'].includes(name))
      display.enter();
    if (
      ![
        'answer',
        'sound',
        'hint',
        'read',
        'speakFact',
        'flip',
        'continue',
        'start',
        'pause',
        'attack',
        'cycle',
        'retryLevel',
        'retryFlag',
        'jump',
        'right',
        'left',
      ].includes(name)
    )
      S.play(name === 'close' || name === 'home' ? 'back' : 'click');
    if (panel === 'navMore' && extraEntries.includes(name)) modalBack();
    switch (name) {
      case 'mail': case 'backMail': showMail(); break;
      case 'stamps': monthOffset = 0; showStamps(); break;
      case 'month': monthOffset = Math.min(0,monthOffset+i); showStamps(); break;
      case 'wishMath': case 'handMail': wishMath(name==='handMail'); break;
      case 'wishAdventure': wishAdventure(); break;
      case 'nextWish': home(); wishAdventure(); break;
      case 'peachMail': showPicnic(); break;
      case 'peachShare': sharePeaches(i); break;
      case 'peachStep': sharePeaches(data.post.orchard?.pick===5 ? 4 : data.post.orchard?.pick+1); break;
      case 'picnicReturn': if (panel === 'picnic') modalBack(); break;
      case 'sagaMail': showSaga(); break;
      case 'sagaPick': {
        const [islandId, pickVal] = (arg || '').split('-').map(Number);
        pickSaga(islandId, pickVal);
        break;
      }
      case 'coachMail': openPetCoach(null, showMail); break;
      case 'placement':
        Placement.open({
          data, modal, art, svg, save, back: clearModal,
          sound: name => S.play(name),
          speak: words => speak(words),
          onJump(island) { clearModal(); map(); showIsland(island); },
        });
        break;
      case 'vanguard': {
        const track = K.route(i);
        if (track && Placement.vanguardUnlocked(data.levels) && i <= 14) {
          showStars(track.a, i, () => kingdom(i), '切完啦', () => kingdom(i), true);
        }
        break;
      }
      case 'rush':
        Rush.open({
          data, modal, art, svg, save,
          back: () => { clearModal(); if (page === 'book') renderBook(); },
          sound: name => S.play(name),
          speak: words => speak(words),
          tick: () => study.tick(),
        });
        break;
      case 'synergy':
        Synergy.showGuide({
          build: {
            gear: run?.battle?.gear ?? data.gear,
            form: run ? X.active(data.expedition, run) : data.expedition.form,
            pet: activeSpirit(),
          },
          modal,
          back: clearModal,
        });
        break;
      case 'bookView':
        bookHeat = arg === 'heat';
        renderBook();
        break;
      case 'heat': {
        const [ha, hb] = (arg || '').split('-').map(Number);
        if (ha >= 1 && ha <= 9 && hb >= 1 && hb <= 9) {
          bookNum = ha;
          bookSel = hb;
          bookHeat = false;
          renderBook();
          speak(L.rhyme(ha, hb));
        }
        break;
      }
      case 'magic': {
        const goWorkshop = (num) => {
          const idx = targets.indexOf(num);
          if (idx >= 0) project = idx;
          width = rows = 2;
          bookTab = 3;
          clearModal();
          renderBook();
        };
        MagicNums.open(i, {
          data, modal, art, svg, back: clearModal, goWorkshop,
          sound: name => S.play(name),
          speak: words => speak(words),
        });
        break;
      }
      case 'eyeSettings': eyeSettings(); break;
      case 'alarm':
        if (panel === 'eyeSettings' && [0,15,20,30].includes(i)) {
          data.post.alarm = i;
          save();
          eyeSettings();
        }
        break;
      case 'more':
        showMore();
        break;
      case 'atlas':
        openAtlas(arg);
        break;
      case 'rainReview':
        if (panel === 'pause') rainReview();
        break;
      case 'challenge':
        challenge();
        break;
      case 'secret':
        enterVault(false);
        break;
      case 'nova':
        enterVault(true);
        break;
      case 'dismissRotate':
        $('#app').classList.add('rotate-muted');
        break;
      case 'start':
        if (preferKingdom()) {
          if (data.voyage) launch(data.voyage.n, false, false, data.voyage.chapter);
          else kingdom();
        } else askLevel(data.checkpoint?.n || nextLevel());
        break;
      case 'sound':
        if (soundsOff()) {
          data.music = data.sfx = true;
          data.muted = false;
        } else data.muted = !data.muted;
        sync();
        save();
        el.innerHTML = svg(data.muted ? 'mute' : 'sound');
        S.play('click');
        break;
      case 'full':
        display.toggle(exiting => {
          if (!el.isConnected || el.closest('[inert]')) return;
          if (exiting) toast('请用浏览器的退出全屏按钮');
          else fullscreenGuide();
        });
        break;
      case 'settings':
        settings();
        break;
      case 'pad':
        padSettings();
        break;
      case 'yard':
        practiceYard();
        break;
      case 'voices':
        voices();
        break;
      case 'theme':
        data.cheerful = arg === 'new';
        for (const b of document.querySelectorAll('.theme-option')) b.setAttribute('aria-pressed', String(b === el));
        sync();
        save();
        if (data.muted || !data.music) toast(data.muted ? '已选好，打开首页声音就能听到' : '已选好，打开背景音乐就能听到');
        break;
      case 'voice':
        data.voiceStyle = narrator.profile(arg).id;
        data.voicePicked = true;
        for (const b of document.querySelectorAll('.voice-option')) b.setAttribute('aria-pressed', String(b === el));
        save();
        speak(narrator.preview, true);
        break;
      case 'replayIntro':
        clearModal();
        welcome(true);
        break;
      case 'days':
      case 'history':
        history(i || 0);
        break;
      case 'keepPractice':
        resumeDrill();
        break;
      case 'toggle':
        data[arg] = !data[arg];
        if (arg === 'autoFull' && data.autoFull) display.reset();
        if (arg === 'auto') for (const cp of [data.checkpoint, data.voyage]) if (cp) cp.autoOn = data.auto;
        if (data[arg] && ['music', 'sfx', 'read', 'chiefVoice'].includes(arg)) data.muted = false;
        sync();
        save();
        el.setAttribute('aria-checked', String(data[arg]));
        if (arg === 'read' && data.read) speak('你好，一起来冒险吧。', true);
        $('[data-do="sound"]').innerHTML = svg(
          silent() ? 'mute' : 'sound',
        );
        break;
      case 'close':
        modalBack?.();
        break;
      case 'help':
        help();
        break;
      case 'backup':
        backup();
        break;
      case 'export':
        download();
        break;
      case 'import':
        uploadSave();
        break;
      case 'reset':
        replaceData(defaults(), true);
        break;
      case 'footprints':
        footprints();
        break;
      case 'track':
      case 'confirmTrack':
        track(arg,name === 'confirmTrack');
        break;
      case 'transfer':
        transfer(arg);
        break;
      case 'report':
        report();
        break;
      case 'recall':
        recallPage();
        break;
      case 'warmup':
        practice('recall');
        break;
      case 'buddyPage':
        buddyPage();
        break;
      case 'award':
        award();
        break;
      case 'print':
        window.print();
        break;
      case 'buddy':
        if (hasBuddy()) {
          data.buddy = !data.buddy;
          save();
          buddyPage();
          break;
        }
        project = targets.indexOf(36);
        width = rows = 2;
        bookTab = 3;
        book(false);
        toast('六六，把两个数都调到 6，再点「收下」！');
        break;
      case 'pack':
        pack();
        break;
      case 'petHome':
      case 'spirits':
        showSpirits(panel === 'pause' ? showPause : panel === 'pack' ? pack : clearModal);
        break;
      case 'petAsk':
        if (panel === 'puzzle' && puzzle) guideAnswer();
        break;
      case 'armory':
      case 'shop':
        armory();
        break;
      case 'forge':
        if (panel === 'armory') shop.select(arg);
        break;
      case 'buy':
        buy(i);
        break;
      case 'equip':
        equip(i);
        break;
      case 'cycle':
        cycle();
        break;
      case 'dojo':
        coach();
        break;
      case 'slow':
        if (panel === 'pause' && run?.boss) {
          if (run.slow) delete run.slow;
          else run.slow = true;
          field.slowMotion(run.slow);
          save();
          showPause();
          $('[data-do="slow"]').focus({ preventScroll: true });
        }
        break;
      case 'retrySlow':
      case 'retryLevel':
      case 'retryFlag':
        if (panel === 'retry' && run?.lost) {
          if (name === 'retrySlow' && run.boss) run.slow = true;
          else delete run.slow;
          launch(run.n, name === 'retryLevel', true, run.chapter);
        }
        break;
      case 'upload':
        $('#photo').click();
        break;
      case 'kid':
      case 'original':
        data.kid = name === 'kid';
        save();
        avatar = '';
        try {
          localStorage.removeItem(photoKey);
        } catch {}
        home();
        pack();
        break;
      case 'fx':
        if (totalStars() < cost[i]) return toast('再收集 ' + (cost[i] - totalStars()) + ' 颗星星就能解锁');
        data.fx = i;
        save();
        pack();
        S.play('transform');
        break;
      case 'home':
        home();
        break;
      case 'previewKingdom':
      case 'kingdom':
        kingdom();
        break;
      case 'selectStar':
        selectStar(i);
        break;
      case 'voyage':
      case 'switchStar':
        startVoyage(i, name === 'switchStar');
        break;
      case 'lionPet':
        if (page === 'kingdom' && kingdomOpen() && data.kingdom.cleared === 10) {
          data.kingdom.companion = !data.kingdom.companion;
          data.spirit = '';
          save();
          kingdom(selectedStar);
          toast(data.kingdom.companion ? '小星王子来陪你啦！' : '小星王子回家休息啦！');
        }
        break;
      case 'screening':
        screening(run?.chapter || selectedStar);
        break;
      case 'reel':
        screening(i, !!$('.film-cut[aria-pressed=true]'));
        break;
      case 'filmMode':
      case 'cutMode':
        if (page === 'screening') screening(i, name === 'cutMode');
        break;
      case 'cutFilm':
      case 'watch':
        if (page === 'screening' && K.validCode(i)) {
          const b = Math.floor(i / 10), cutting = name === 'cutFilm';
          showStars(i % 10, b, () => screening(b, cutting), '返回片单', null, cutting);
        }
        break;
      case 'replayStar':
        if (page === 'victory' && run?.chapter) showStars(run.factor, run.chapter, () => {}, '返回奖励');
        break;
      case 'map':
        map();
        break;
      case 'island':
        showIsland(i);
        break;
      case 'level':
        askLevel(i);
        break;
      case 'switch':
        launch(i);
        break;
      case 'book':
        book();
        break;
      case 'tab':
        bookTab = i;
        renderBook();
        break;
      case 'arrange':
        arrange(arg);
        break;
      case 'number':
        bookNum = i;
        renderBook();
        break;
      case 'fact':
        bookSel = i;
        renderBook();
        speak(L.rhyme(bookNum, bookSel));
        break;
      case 'speakFact':
        speak(L.rhyme(bookNum, bookSel), true);
        break;
      case 'swap': {
        const regroup = data.reduced ? null : window.SproutFeel.transpose($('.learn .dot-grid'));
        [bookSel, bookNum] = [bookNum, bookSel];
        renderBook();
        regroup?.($('.learn .dot-grid'));
        break;
      }
      case 'review':
        [bookNum, bookSel] = arg.split('x').map(Number);
        bookTab = 0;
        renderBook();
        break;
      case 'bridge':
        starBridge();
        break;
      case 'maker':
        starBridge(true);
        break;
      case 'windGallery':
        windGallery();
        break;
      case 'visit':
        if (data.machines.includes(i)) window.SproutBreeze.visit(i, {
          modal, art, back: panel === 'journal' ? journal : windGallery, sound: k=>S.play(k), tick:()=>study.touch(),
          last: data.windPaths[i],
          remember(second) {
            if (second === data.windPaths[i]) return;
            data.windPaths[i] = second;
            save();
          },
        });
        break;
      case 'machines':
        machineGallery();
        break;
      case 'takeFriend': {
        if (page !== 'victory' || !run?.n || run.n>3 || !data.levels[run.n]) break;
        data.spirit = guardians[run.n-1][0];
        data.kingdom.companion = false;
        save();
        S.play('discover');
        askLevel(run.n+1);
        break;
      }
      case 'journal':
        journal();
        break;
      case 'lookFriends':
        openAtlas('monsters',journal);
        break;
      case 'chant': {
        const q = run.qs[i];
        speak(L.rhyme(q.a,q.b),true);
        break;
      }
      case 'detour': {
        const id = islandOf(run.n);
        vaultRoom(false,id,clearModal,clearModal);
        break;
      }
      case 'machine':
        if (i >= 1 && i <= 9) machineRoom(i);
        break;
      case 'pairUp':
        if (run?.n === 1 && run.idx === 1 && run.result && run.first === 2 && !run.paid[2]) {
          run.single = run.qs[2];
          run.qs[2] = L.make(2, 3, 'array');
          forward();
        }
        break;
      case 'singleAgain':
        if (run?.single && run.idx === 2 && !run.result && !run.paid[2]) {
          run.qs[2] = run.single;
          delete run.single;
          delete run.seen;
          run.assists = run.assists.filter(idx => idx !== 2);
          run.wrong = run.wrong.filter(idx => idx !== 2);
          save();
          showPuzzle();
        }
        break;
      case 'practice':
        practice(arg);
        break;
      case 'leavePractice':
        leavePractice();
        break;
      case 'pause':
        pause();
        break;
      case 'resume':
        resume();
        break;
      case 'myFinish':
        if (panel === 'puzzle' && run.n && run.idx === 4 && run.result && autoOn) {
          forward('magnet', true);
        }
        break;
      case 'takeStrike':
        if (run?.boss && run.chapter && !panel && autoOn) {
          run.finale = true;
          save();
          toggleAuto(true);
        }
        break;
      case 'finishMode':
        if (panel === 'pause' && autoOn && run.boss) {
          run.finale = !run.finale;
          save();
          showPause();
        }
        break;
      case 'auto':
        if (run.boss && autoOn && run.finale) {
          delete run.finale;
          save();
          toggleAuto(true);
        } else toggleAuto(!autoOn);
        break;
      case 'collected':
        toast(`本关拾取 ${run.coins.length} / 25 颗星星，收集 15 颗能多得一枚星章`);
        break;
      case 'read':
        readPuzzle();
        break;
      case 'hint':
        assist();
        break;
      case 'peek':
        puzzle.hidden = false;
        run.flipped = false;
        save();
        S.play('flip');
        renderPuzzle();
        if (!machineQuest()) speak('记住数字的位置，准备好就翻面。');
        break;
      case 'flip':
        puzzle.hidden = true;
        run.flipped = true;
        save();
        S.play('flip');
        renderPuzzle();
        if (!machineQuest()) speak(questionText(puzzle.q));
        break;
      case 'peaches': peachQuestion(false,1); break;
      case 'plateRead': case 'plateHint': case 'platePick': case 'plateNext': peachAction(name,i); break;
      case 'digit': digit(arg); break;
      case 'choices':
        if (panel==='puzzle' && typing()) {
          run.useChoices = true;
          delete run.digits;
          save();
          renderPuzzle();
        }
        break;
      case 'answer':
        choose(i);
        break;
      case 'lastRow':
        if (panel === 'puzzle' && starQuest() && !run.result && !run.filled) {
          run.filled = true;
          save();
          S.play('transform');
          renderPuzzle();
          speak(questionPrompt(puzzle.q));
        }
        break;
      case 'cloudPath':
        if (run?.idx === 2 && run.n) forward('wing');
        break;
      case 'continue':
        forward();
        break;
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (b?.classList.contains('hold')) return;
    if (b && !b.disabled) action(b.dataset.do, b);
  });
  function syncFullscreen() {
    for (const b of document.querySelectorAll('[data-do="full"]')) {
      b.innerHTML = svg(display.active() ? 'shrink' : 'full');
      b.title = display.active() ? '退出全屏' : '进入全屏';
      b.setAttribute('aria-label', b.title);
    }
  }
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('webkitfullscreenchange', syncFullscreen);
  const keyMap = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    KeyJ: 'attack',
  };
  function movement(code, down) {
    if (field && down && code === 'right' && panel === 'puzzle' && run?.result && $('.quick-prize')) forward();
    if (!field || panel || run?.lost) return;
    if (rescue) {
      if (code === 'jump' && down) rescue.jump();
      return;
    }
    if (down && (code === 'right' || code === 'left') && autoOn && !gates?.active()) toggleAuto(false);
    field.key(code, down);
  }
  document.addEventListener('pointerdown', S.unlock);
  document.addEventListener('keydown', (e) => {
    S.unlock();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (opening) {
      if (['Escape', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        opening();
      }
      return;
    }
    if (['starlab', 'spiritlab', 'petConfirm'].includes(panel) && e.repeat && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      return;
    }
    if (panel === 'retry' && e.key === 'Enter' && !e.target.closest('button')) {
      e.preventDefault();
      if (!e.repeat) action('retryLevel');
      return;
    }
    if (page === 'field' && !panel && run?.lost) return;
    if (!panel && gates?.active()) {
      if (['KeyV', 'KeyE', 'KeyM', 'KeyK'].includes(e.code)) return;
      if (e.key === 'Escape' && gates.asking()) { gates.cancel(); return; }
      if (/^[12]$/.test(e.key)) {
        e.preventDefault();
        if (!e.repeat) gates.pick(Number(e.key) - 1);
        return;
      }
    }
    if (e.key === 'Escape') {
      if (e.repeat) return;
      if (modalBack) modalBack();
      else if (page === 'field') pause();
      else if (page === 'screening') kingdom(selectedStar);
      else if (page === 'kingdom') map();
      else if (page === 'bridge' || page === 'maker') book(false);
      else if (page !== 'home') home();
      return;
    }
    if (page === 'field' && !panel && e.code === 'KeyH') {
      e.preventDefault();
      if (!e.repeat) companion?.say('',true);
      return;
    }
    if (panel === 'picnic' && /^[1-5]$/.test(e.key)) {
      e.preventDefault();
      if (!e.repeat) sharePeaches(Number(e.key));
      return;
    }
    if (panel === 'plates' && (/^[12]$/.test(e.key) || e.key==='Enter' && !e.target.closest('button'))) {
      e.preventDefault();
      if (!e.repeat) peachAction(e.key==='Enter'?'plateNext':'platePick',Number(e.key)-1);
      return;
    }
    if (panel === 'puzzle') {
      if (typing()) {
        if (/^[0-9]$/.test(e.key) || ['Backspace','Delete','Enter'].includes(e.key) &&
            (e.key!=='Enter' || !e.target.closest('button') || e.target.closest('.num-key'))) {
          e.preventDefault();
          if (!e.repeat) digit(e.key==='Enter'?'ok':e.key.length===1?e.key:'back');
        }
        return;
      }
      if (e.repeat) return;
      if (['ArrowRight','KeyD'].includes(e.code) && run.result && $('.quick-prize')) {
        e.preventDefault();
        forward();
        gamePad?.keyboard(e.code,'right',true);
        return;
      }
      if (/^[123]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (!run.result && bridgeQuest()) $('.bridge-quest [data-bridge="pick' + i + '"]')?.click();
        else if (!run.result && machineQuest()) $('.machine-host [data-mx-key="' + i + '"]')?.click();
        else if (run.result && run.idx === 2 && run.n && i < 2) forward(i ? 'wing' : 'magnet');
        else choose(i);
      } else if (['Enter', ' '].includes(e.key) && !e.target.closest('button')) {
        e.preventDefault();
        if (run.result) forward();
        else if (!machineQuest() && starQuest() && !run.filled) action('lastRow');
        else if (!puzzle.hidden) action('flip');
      }
      return;
    }
    if (panel) {
      if (panel === 'machine' && /^[123]$/.test(e.key) && !e.repeat)
        $('.machine-host [data-mx-key="' + (Number(e.key) - 1) + '"]')?.click();
      if (['secret', 'nova'].includes(panel) && /^[123]$/.test(e.key) && !e.repeat)
        $('.vault [data-solve="' + (Number(e.key) - 1) + '"]')?.click();
      return;
    }
    if (rescue && ['KeyM','KeyV','KeyE','KeyK'].includes(e.code)) return;
    if (page === 'field' && !e.repeat && ['KeyM', 'KeyE', 'KeyV'].includes(e.code)) {
      e.preventDefault();
      if (e.code === 'KeyV') openAtlas();
      else enterVault(e.code === 'KeyM');
      return;
    }
    if (page === 'bridge' && !e.repeat && /^[123]$/.test(e.key)) {
      view.querySelectorAll('.br-choice')[Number(e.key) - 1]?.click();
      return;
    }
    if (page === 'field' && e.code === 'KeyK') {
      e.preventDefault();
      if (!e.repeat) cycle();
      return;
    }
    if (page === 'field' && keyMap[e.code]) {
      e.preventDefault();
      if (!e.repeat) gamePad?.keyboard(e.code, keyMap[e.code], true);
      return;
    }
    if (e.repeat || e.target.closest('button')) return;
    if (page === 'home' && e.key === 'Enter') action('start');
    if (page === 'field' && e.key.toLowerCase() === 'p') pause();
  });
  document.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) gamePad?.keyboard(e.code, keyMap[e.code], false);
  });
  window.addEventListener('blur', () => {
    gamePad?.reset();
    hushPet();
    flush();
  });
  // All meaningful changes are saved immediately. Closing an idle tab must not overwrite newer progress.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      $('.quick-prize.wind-flow .wind-wait')?.click();
      flush();
      quiet();
      if (page === 'field' && !panel) pause();
    }
  });
  window.addEventListener('pagehide', () => {
    quiet();
    flush();
  });
  $('#confetti').addEventListener('animationend', (e) => {
    if (e.target.tagName === 'I') e.target.remove();
  });
  let opening = null;
  function welcome(replay = false) {
    const key = saveKey + '.intro',
      date = StudyTime.day();
    if (!replay) {
      try {
        if (localStorage.getItem(key) === date) return;
      } catch {}
    }
    const n = data.checkpoint?.n || nextLevel();
    const prompt =
      cleared() === 27
        ? '星狮王国的大门开啦，六六，出发吧！'
        : data.checkpoint || cleared()
          ? `接着探索${islands[islandOf(n) - 1]}吧！`
          : '跟小芽一起，点亮九座浮岛！';
    view.inert = true;
    opening = window.playOpening({
      art,
      btn,
      rotate: rotateTip('intro'),
      container: $('#app'),
      reduced: data.reduced,
      prompt,
      back: !!(data.checkpoint || cleared() || data.drill || data.warmup),
      finish: () => {
        view.inert = false;
        opening = null;
        deliverMail();
        try {
          localStorage.setItem(key, date);
        } catch {}
      },
    });
    if (replay) {
      S.play('start');
      speak('欢迎你，六六！' + prompt);
    }
  }
  // 本地的进阶断点也要校验。只恢复该槽，损坏时保留两篇已通关记录和原版存档。
  if (data.voyage) {
    try {
      const restored = decode({ ...defaults(), levels: data.levels, kingdom: data.kingdom,
        voyage: data.voyage, gear: data.gear, owned: data.owned, spirit: data.spirit });
      data.voyage = restored.voyage;
      data.kingdom = restored.kingdom;
    } catch {
      data.voyage = null;
    }
  }
  startClock();
  sync();
  home();
  welcome();
  deliverMail();
  setInterval(() => {
    if (document.hidden) return;
    updatePosition();
    if (dirty && Math.abs(Date.now() - lastWrite) >= 3000) save();
    // 设备停在首页过夜时，同样显示新一天到期的口诀。
    if (page === 'home' && !panel && !opening && homeDate !== StudyTime.day()) home();
    if (page === 'home' || panel === 'report') showTime();
  }, 1000);
  if (!canSave) toast('浏览器限制了存档，可以在设置里备份进度');
})();

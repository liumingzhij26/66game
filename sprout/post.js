// 日期只取设备本地日历。存档里不存模板、按钮和图片，印章按天去重。
(() => {
  'use strict';
  const valid = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && StudyTime.day(d + 'T12:00:00') === d;
  const serial = day => Date.parse(day + 'T00:00:00Z') / 86400000;
  const facts = xs => [...new Set(Array.isArray(xs) ? xs : [])].filter(k =>
    typeof k === 'string' && /^[1-9]x[1-9]$/.test(k) && k[0] <= k[2]);
  const senders = [
    ['小芽','jump','我在草原捡到两颗许愿星，一起点亮它们吧！'],
    ['松果松鼠','squirrel','我的树屋开门啦！六六，来帮我实现两个小愿望吧。'],
    ['冰雪精灵','snowman','雪地里藏着两颗小星星，和我一起找找吧！'],
    ['喷火幼龙','dragon','六六，带我去九岛探险吧！我有两个小心愿。'],
    ['翻滚刺猬','hedgehog','今天也想和你做搭档！猜猜我想玩什么？'],
    ['小芽','fly','我在星辉城堡等你，完成心愿就来盖章吧！'],
    ['松果松鼠','squirrel','六六，我带来了一封藏着两颗星星的信。'],
  ];
  // 只存真实装篮的日期、当时的同伴和上一次摆盘。没完成的篮子不被重玩覆盖。
  function readBasket(item) {
    if (!valid(item?.day)) return null;
    const pet = typeof item.pet === 'string' && /^[a-z]{1,20}$/.test(item.pet) ? item.pet : '';
    const done = valid(item.done) && item.done > item.day ? item.done : '';
    const pick = Number.isInteger(item.pick) && item.pick >= 1 && item.pick <= 5 && item.pick !== 4 ? item.pick : 0;
    return {day:item.day,pet,pick:done ? 4 : pick,done};
  }
  function harvest(p,day,pet) {
    if (p.orchard && (!p.orchard.done || p.orchard.done >= day)) return;
    p.orchard = readBasket({day,pet});
  }
  const waiting = (p,day) => !!p.orchard && !p.orchard.done && day > p.orchard.day;
  function share(p,day,n) {
    if (!waiting(p,day) || !Number.isInteger(n) || n < 1 || n > 5) return false;
    p.orchard.pick = n;
    if (n === 4) p.orchard.done = day;
    return true;
  }
  // 和隔天挑战使用相同的队列。连续的同类合并，交错时保留顺序。
  function preview(p,queue) {
    const order = queue.slice(0,5).map(key => p.ready.includes(key));
    if (!order.includes(true)) return '手输 1 题';
    const blocks = [];
    for (const type of order) {
      const last = blocks[blocks.length-1];
      if (last?.type === type) last.n++;
      else blocks.push({type,n:1});
    }
    const label = b => b.type ? '手输' : '选';
    if (blocks.length > 2) return blocks.map(b=>label(b)+b.n).join(' → ');
    return blocks.map((b,i) => (blocks.length === 1 ? '' : i ? '再' : '先')+label(b)+' '+b.n+' 题').join('，');
  }
  // 三选一与隔日手输只从交卷处写入，不能从累计答对次数、金星或普通回忆反推。
  function example(p,log) {
    const rows = [...new Set([...Object.keys(log),...Object.keys(p.picked),...Object.keys(p.typed)])]
      .filter(k=>/^[1-9]x[1-9]$/.test(k))
      .map(k=>{
        const dates = [log[k]?.view,p.picked[k],p.typed[k]];
        const actual = dates.filter(Boolean);
        return {k,dates,count:actual.length,last:actual.sort().pop()};
      }).filter(r=>r.count).sort((a,b)=>b.count-a.count || b.last.localeCompare(a.last));
    const row=rows[0];
    if (!row) return '';
    const fields=['看过讲解','独立选对','隔天自己输对'];
    return '<section class="post-example"><h3>'+row.k.replace('x',' × ')+' 的学习记录</h3><div>'+
      row.dates.map((day,i)=>'<span>'+fields[i]+'<b>'+(day || '暂无记录')+'</b></span>').join('')+'</div></section>';
  }
  function clean(raw, rows = {}) {
    // 旧档只有汇总的独立答对数。新档单独记录真正做过三选一的口诀。
    const ready = facts(raw?.ready ?? Object.keys(rows)).filter(k => rows[k]?.first > 0);
    const stamped = [...new Set(Array.isArray(raw?.stamps) ? raw.stamps : [])].filter(valid).sort();
    const evidence = input => Object.fromEntries(ready.filter(k=>valid(input?.[k])).map(k=>[k,input[k]]));
    return {
      ready, shiny:facts(raw?.shiny).filter(k => ready.includes(k)), stamps:stamped,
      orchard:readBasket(raw?.orchard), sagas:window.SproutSaga ? window.SproutSaga.clean(raw?.sagas) : [],
      picked:evidence(raw?.picked), typed:evidence(raw?.typed),
      day:valid(raw?.day) ? raw.day : '', opened:raw?.opened === true, math:raw?.math === true,
      adventure:raw?.adventure === true, form:typeof raw?.form === 'string' ? raw.form : '',
      alarm:[15,20,30].includes(raw?.alarm) ? raw.alarm : 0, rested:valid(raw?.rested) ? raw.rested : '',
      plate:Number.isSafeInteger(raw?.plate) && raw.plate >= 0 ? raw.plate % 20000 : 0,
    };
  }
  function today(p, day, forms, wearing) {
    const id = Math.abs(serial(day));
    if (p.day !== day) {
      const done = p.stamps.includes(day);
      const options = forms.filter(f => f.id !== wearing);
      const form = id % 3 === 1 && options.length ? options[Math.floor(id/3) % options.length].id : '';
      Object.assign(p, {day, opened:false, math:done, adventure:done, form});
    }
    const form = forms.find(f => f.id === p.form);
    // 每三个自然日安排两次新武器和一次衣橱体验，试招不要求持有。
    const weapon = 5 + (id - Math.floor((id+1)/3) + 5) % 36;
    return {sender:senders[id % senders.length], form, weapon, count:Number(p.math) + Number(p.adventure)};
  }
  function mark(p, day, task) {
    if (p.day !== day || !['math','adventure'].includes(task) || p[task]) return false;
    p[task] = true;
    if (p.math && p.adventure && !p.stamps.includes(day)) {
      p.stamps.push(day);
      p.stamps.sort();
    }
    return true;
  }
  function streak(p,day) {
    let last = -Infinity, count = 0, best = 0;
    for (const d of p.stamps) {
      if (d > day) break;
      const n = serial(d);
      count = n === last + 1 ? count + 1 : 1;
      best = Math.max(best, count);
      last = n;
    }
    return {now:serial(day) - last <= 1 ? count : 0, best,
      title:best >= 7 ? '七星领航员' : best >= 3 ? '许愿小邮差' : ''};
  }
  const shouldRest = (p,day,ms) => !!p.alarm && p.rested !== day && ms >= p.alarm * 60000;
  function unlock(p,key) {
    if (!p.ready.includes(key)) p.ready.push(key);
  }
  function earn(p,key) {
    if (!p.ready.includes(key) || p.shiny.includes(key)) return false;
    p.shiny.push(key);
    return true;
  }
  const envelope = `<svg viewBox="0 0 82 68" aria-hidden="true" class="mail-icon">
    <g stroke="#aa5722" stroke-width="2.6" stroke-linejoin="round"><path fill="#f9b13b" d="M6 26L37 4Q41 1 45 4L76 26V55Q76 62 70 62H12Q6 62 6 55Z"/>
    <rect x="13" y="11" width="56" height="41" rx="5" fill="#fffcde"/>
    <path d="M6 26L41 44L76 26V55Q76 62 70 62H12Q6 62 6 55Z" fill="#ffd461"/><path fill="#ffed9b" d="M9 60L41 38L73 60Q71 62 67 62H14Z"/></g>
    <circle cx="41" cy="39" r="13" fill="#f25947" stroke="#aa402d" stroke-width="2"/>
    <path d="M41 29l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#fff8ab"/></svg>`;
  function calendar(p, day, offset, {btn,svg,art}) {
    const date = new Date(day + 'T12:00:00');
    date.setDate(1);
    date.setMonth(date.getMonth()+offset);
    const first = date.getDay(), month = date.getMonth(), year = date.getFullYear();
    const stamped = new Set(p.stamps);
    let html = [...'日一二三四五六'].map(s=>'<b>'+s+'</b>').join('') + '<i></i>'.repeat(first);
    while (date.getMonth() === month) {
      const d = StudyTime.day(date);
      html += `<div class="${d === day ? 'is-today' : ''} ${stamped.has(d) ? 'is-stamped' : ''}" aria-label="${d}${stamped.has(d) ? ' 已盖章' : ''}"><span>${date.getDate()}</span>${stamped.has(d) ? art('star') : ''}</div>`;
      date.setDate(date.getDate()+1);
    }
    const record = streak(p,day);
    return `<div class="post-month">${btn('month:-1',svg('left'),'btn small','上个月')}<b>${year} 年 ${month+1} 月</b>${btn('month:1',svg('right'),'btn small','下个月',offset === 0 ? 'disabled':'')}</div>
    <div class="post-calendar">${html}</div><div class="post-badges"><strong>连盖 ${record.now} 天</strong>
    <b class="${record.best>=3?'got':''}">3 天 · 许愿小邮差</b><b class="${record.best>=7?'got':''}">7 天 · 七星领航员</b></div>
    <div class="post-footer">${btn('backMail','回到来信','btn small blue')}<span>累计 ${p.stamps.length} 枚 · 最长 ${record.best} 天</span></div>`;
  }
  function letter(p, plan, {art,svg,btn,math,hand,quest,order,basket,saga,coach}) {
    const [sender,picture,words] = plan.sender;
    const record = streak(p,p.day);
    const date = new Date(p.day+'T12:00:00');
    const star = ok => ok ? '<b class="wish-check">'+svg('check')+'</b>' : svg('right');
    const advent = plan.form ? '换上' + plan.form.name : '试一试' + quest;
    const heroCard = basket
      ? btn('peachMail',art('jump')+'<span><b>小芽的野餐邀请</b><small>还记得果园里的 12 个桃子吗？</small></span>'+basket+'<strong>分桃子'+svg('right')+'</strong>','post-invite','和小芽分 12 个桃子')
      : saga
        ? btn('sagaMail',art(saga.icon)+'<span><b>'+saga.title+'</b><small>'+saga.invite+'</small></span><strong>'+saga.cta+svg('right')+'</strong>','post-invite post-saga',saga.title)
        : '<div class="post-greeting">'+art(picture)+'<div><b>亲爱的六六</b><p>'+(plan.count === 2?'两个心愿都实现啦！今天的印章已经盖好，明天见！':words)+'</p></div><span>来自'+sender+'</span></div>';
    return `<div class="post-date">${date.getMonth()+1} 月 ${date.getDate()} 日</div>
    ${heroCard}
    <div class="post-wishes">
    ${btn('wishMath',art('book')+'<span><small>数学小愿</small>'+math+'</span>'+star(p.math),'post-wish math'+(p.math?' fulfilled':''),'',p.math?'disabled':'')}
    ${btn('wishAdventure',art(plan.form?'crown':'gear'+plan.weapon)+'<span><small>冒险小愿</small>'+advent+'</span>'+star(p.adventure),'post-wish explore'+(p.adventure?' fulfilled':''),'',p.adventure?'disabled':'')}
    </div>
    <div class="post-footer">${btn('stamps',(plan.count===2?'<em>六六今日印章</em>':'星芽手账　'+plan.count+'/2')+svg('right'),'btn small stamp-link'+(plan.count===2?' sealed':''))}
    ${coach ? btn('coachMail',art('bulb')+'当小老师','btn small blue','帮灵宠找出算错的地方') : ''}
    ${btn('handMail',art('star')+(hand?'手输赢金星':'黄金挑战')+' · '+p.shiny.length+'/45','btn small gold','',hand?'':'disabled')}</div>
    <div class="post-tip">${!hand?(p.ready.length?'先完成上次练习，就能再挑战金星。':'三选一独立答对一句，就能手输赢金星。'):order ? '黄金挑战　'+order : record.title?'已获得称号「'+record.title+'」 · 连盖 '+record.now+' 天':'每句口诀首次独立手输答对，点亮一颗金星。'}</div>`;
  }
  window.SproutPost = {clean, today, mark, streak, unlock, earn, shouldRest, letter, calendar, envelope,
    harvest, waiting, share, preview, example};
})();

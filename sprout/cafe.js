// 小食堂只结算最后确认的套餐。分错、退出、重看都不花星星。
(() => {
  'use strict';
  const ids = ['prince','rex','drake','griffin','king','cub'];
  const price = 3;
  const stickers = ['小食客','美食家','星级大厨'];
  const rank = count => !count ? 0 : count < 3 ? 1 : count < 6 ? 2 : 3;
  const steps = [[3,4],[2,5],[2,3],[3,5],[2,4],[3,2],[2,6],[3,3],[2,2],[3,6]];
  const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');

  function clean(raw) {
    const empty = {spent:0,meals:{}};
    const spent = raw?.spent;
    if (!Number.isSafeInteger(spent) || spent <= 0 || spent > 99999999 || spent % price) return empty;
    const meals = {};
    let count = 0;
    for (const id of ids) {
      const n = raw.meals?.[id];
      if (n === undefined) continue;
      if (!Number.isSafeInteger(n) || n < 1 || n > spent / price) return empty;
      count += n;
      meals[id] = n;
    }
    if (count < spent / price || count > 3 * spent / price) return empty;
    const tab = {spent,meals};
    for (const id of Object.keys(meals)) {
      const r = raw.last?.[id];
      if (r && ['candy','berry'].includes(r.kind) &&
          steps.some(([g,e])=>g===r.groups && e===r.each)) {
        (tab.last ||= {})[id] = {kind:r.kind,groups:r.groups,each:r.each};
      }
    }
    return tab;
  }

  function order(kind, chosen, pets, spent, turn = spent / price) {
    const [groups,each] = steps[turn % steps.length];
    const total = groups * each;
    const others = pets.filter(p=>p.open && p.id !== chosen);
    const team = [chosen];
    if (others.length >= groups-1) {
      for (let i=0;i<groups-1;i++) team.push(others[(turn+i)%others.length].id);
    }
    return {kind,groups,each,total,team,spent,turn,taken:0,paid:false};
  }

  // 两种模式共用同一份分盘记录。平均分一轮每盘加一颗，备餐一次装好一盘。
  function split(o) {
    return Array.from({length:o.groups},(_,i)=>o.kind === 'candy'
      ? Math.floor((o.taken+o.groups-1-i)/o.groups)
      : Math.max(0,Math.min(o.each,o.taken-i*o.each)));
  }
  function deal(o, answer) {
    if (o.paid || o.taken >= o.total) return false;
    if (answer === undefined) {
      if (o.shortage) {
        delete o.shortage;
        o.taken = 0;
      } else o.taken += o.kind==='candy' ? 1 : o.each;
    }
    else if (answer === (o.kind==='candy' ? o.each : o.total)) o.taken = o.total;
    else if (o.kind==='candy' && Number.isInteger(answer) && answer>=1 && answer<=6) {
      // 留下少分的糖，下次点击可以接着分。多分时只放现有的糖，缺口留给虚线。
      o.shortage = Math.max(0,answer-o.each);
      o.taken = o.shortage ? 0 : answer*o.groups;
      return false;
    }
    else return false;
    delete o.shortage;
    return true;
  }

  function pay(data,o) {
    const tab = data.cafe;
    if (o.paid || o.taken !== o.total || o.spent !== tab.spent || data.stars < price ||
        !Number.isSafeInteger(data.stars) || tab.spent + price > 99999999) return false;
    o.paid = true;
    data.stars -= price;
    tab.spent += price;
    for (const id of o.team) {
      tab.meals[id] = (tab.meals[id] || 0) + 1;
      (tab.last ||= {})[id] = {kind:o.kind,groups:o.groups,each:o.each};
    }
    return true;
  }

  function snack(kind) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true" class="cafe-food" stroke-linejoin="round" stroke-width="2.4">' +
      (kind === 'berry'
        ? '<g transform="rotate(16 32 32)"><path d="M31 60C15 55 0 26 12 16Q20 10 32 16Q47 8 54 18C66 34 41 63 31 60Z" fill="#dc3455" stroke="#87213c"/>'+
          '<path d="M32 55C20 53 6 31 13 19Q23 11 35 19C65 7 46 52 32 55" fill="#ff615e"/>'+
          '<path d="M30 15Q25 8 14 10L23 17Q15 18 13 25Q23 23 29 20L33 29L39 19L51 22L44 14L51 7Q41 6 35 12L33 3Q28 6 30 15Z" fill="#93d24b" stroke="#388152"/>'+
          '<path d="M17 28Q17 25 21 25" stroke="white" stroke-width="4" stroke-linecap="round"/>'+
          '<path d="M25 30v2m13-4v2m8 5v2m-14-1v2m-11 2v2m17 3v2m-9 0v2" stroke="#fff5a0" stroke-linecap="round" stroke-width="3"/></g>'
        : '<g transform="rotate(-21 32 32)"><path d="M19 29L5 17Q0 23 5 31L3 44L23 37M45 29L59 17Q64 23 59 31L61 44L41 37" fill="#6cdef5" stroke="#3067a6"/>'+
          '<circle cx="32" cy="32" r="20" fill="#9362ed" stroke="#523497"/><circle cx="30" cy="29" r="17" fill="#bd87ff"/>'+
          '<path d="M32 16L37 26L48 28L40 36L41 46L32 41L22 46L24 35L16 28L27 26Z" fill="#ffdb47" stroke="#fff9ce"/>'+
          '<path d="M18 23Q20 18 25 17" stroke="#fff" stroke-linecap="round" fill="none" stroke-width="3"/></g>')+'</svg>';
  }

  function badge(data,id) {
    const r = rank(data.cafe?.meals[id]);
    if (!r) return '';
    return '<span class="cf-badge" data-rank="'+r+'" role="img" aria-label="'+stickers[r-1]+'贴纸">'+
      snack(data.cafe.last?.[id]?.kind || 'berry')+'<b>'+repeat(r,()=>'★')+'</b></span>';
  }

  function open(data,pets,current,ui,back,rematch) {
    const {modal,art,svg,save,sound,quiet,speak} = ui;
    const lookup = id => pets.find(p=>p.id===id);
    const meals = id => data.cafe.meals[id] || 0;
    const dish = kind => kind==='berry' ? '莓果' : '星星糖';
    let chosen = current, o, root;
    const avatar = p => '<img alt="" src="'+p.src+'">';
    const stars = n => art('star')+' '+n;
    const button = (key,body,extra='')=>'<button type="button" data-cafe="'+key+'" '+extra+'>'+body+'</button>';
    const find = selector => root.querySelector(selector);
    const label = id => stickers[rank(meals(id))-1] || '等你来喂';
    const stamp = (p) => '<span class="cf-stamp" data-rank="'+rank(meals(p.id))+'">'+avatar(p)+
      (meals(p.id) ? '<i>'+repeat(rank(meals(p.id)),()=>art('star'))+'</i>' : '')+'</span>';

    function show(phase,body) {
      quiet();
      const finish = go => phase === 'ate' && ui.offerRest?.(go) || go();
      modal('星芽小食堂','<div class="cf-wallet" aria-label="还有 '+data.stars+' 颗星星">'+stars(data.stars)+'</div>'+
        '<div class="cf-view">'+body+'</div>',()=>finish(back),'cafe','cafe');
      root = document.querySelector('.sheet.cafe');
      root.dataset.phase = phase;
      root.addEventListener('click',e=>{
        const b = e.target.closest('button[data-cafe]');
        if (!b || b.disabled || !root.contains(b)) return;
        const [key,value] = b.dataset.cafe.split(':');
        if (key==='back') return finish(back);
        if (key==='menu') return finish(menu);
        if (key==='pet' && lookup(value)?.open) {
          chosen = value;
          sound('swap');
          menu();
          find('[data-cafe="pet:'+chosen+'"]').focus({preventScroll:true});
        } else if (key==='order') {
          o = order(value,chosen,pets,data.cafe.spent);
          sound('flip');
          serve();
        } else if (key==='another') {
          // 免费换题不消耗星星，也不把分过几盘算成喂过几餐。
          let next = o.turn + 1;
          if (steps[next % steps.length][1] === o.each) next++;
          o = order(o.kind,chosen,pets,data.cafe.spent,next);
          sound('flip');
          serve();
        } else if (key==='deal' || key==='pick') {
          if (o.taken===o.total) return;
          const right = deal(o,key==='deal' ? undefined : Number(value));
          if (!right) {
            sound('retry');
            if (o.kind==='candy') return update(Number(value));
            const delta = Number(value) - o.total;
            find('.cf-hint').textContent = '拿 '+value+' 颗，'+(delta>0 ? '多了 ' : '还少 ')+Math.abs(delta)+' 颗。试试一盘盘拿！';
            return;
          }
          sound(o.taken===o.total ? 'correct' : 'star');
          update();
        } else if (key==='pay' && pay(data,o)) {
          b.disabled = true;
          save();
          for (const tally of document.querySelectorAll('.player-card,.starcounter[data-do="report"]')) {
            tally.querySelector('b').textContent = data.stars;
            tally.setAttribute('aria-label',tally.getAttribute('aria-label').replace(/已收集 \d+ 颗/,'已收集 '+data.stars+' 颗'));
          }
          sound('unlock');
          feast();
        }
      });
    }

    function menu() {
      const snackCard = (kind,name) => button('order:'+kind,snack(kind)+'<span>'+dish(kind)+'<small>'+name+'</small></span>'+svg('right'));
      const p = lookup(chosen), n = meals(chosen);
      const until = ([1,3,6][rank(n)] ?? n) - n;
      show('menu','<div class="cf-line">选一位伙伴来开饭</div>'+
        '<div class="cf-guests">'+pets.map(p=>button('pet:'+p.id,
          (p.open ? stamp(p) : '<span class="cf-locked">'+svg('lock')+'</span>')+
          '<b>'+(p.open ? p.name : '待解锁')+'</b><small>'+(p.open ? label(p.id) : p.how)+'</small>',
          p.open ? 'aria-pressed="'+(p.id===chosen)+'"' : 'disabled')).join('')+'</div>'+
        '<div class="cf-album">'+p.name+' · '+(until>0 ? '再吃 '+until+' 餐，领取「'+stickers[rank(n)]+'」贴纸' : '已集齐 3 张贴纸 · 共 '+n+' 餐')+'</div>'+
        '<div class="cf-orders">'+snackCard('berry','一共几颗')+snackCard('candy','平均分一分')+'</div>'+
        '<div class="cf-price">'+(data.stars<price ? '星星不够，也能免费练习' : '算好再决定要不要喂')+' · 每餐 '+stars(price)+'</div>');
    }

    function serve() {
      const {groups,each,total,team,kind} = o;
      const share = kind==='candy';
      const single = team.length === 1;
      const unit = single ? '盘' : '只';
      const question = share
        ? total+' 颗星星糖，平均分'+(single ? '成 ' : '给 ')+groups+' '+unit+(single ? '' : '灵宠')+'，每'+unit+'几颗？'
        : groups+' '+unit+(single ? '' : '灵宠')+'，每'+unit+(single ? '放 ' : '吃 ')+each+' 颗莓果，一共几颗？';
      const guests = team.map(id=>'<span>'+avatar(lookup(id))+'</span>').join('');
      show('serve','<div class="cf-question">'+question+'</div>'+
        '<div class="cf-board" style="--guests:'+groups+'"><div class="cf-pets">'+guests+'</div>'+
        '<div class="cf-trays">'+repeat(groups,()=>'<div class="cf-tray"></div>')+'</div></div>'+
        '<div class="cf-hint" role="status"></div>'+
        '<div class="cf-serve">'+button('deal',snack(kind)+(share?'分一颗':'拿一盘'))+
        '<div class="cf-quick"><b>'+(share?'每'+unit:'一共')+'几颗？</b>'+
        repeat(6,i=>{const v=(i+1)*(share?1:groups);return button('pick:'+v,v);})+
        '</div></div><div class="cf-actions"></div>');
      update();
      speak(question);
    }

    function update(guess) {
      const {groups,each,total,taken,kind,shortage=0} = o;
      const ready = taken === total, share = kind === 'candy';
      const counts = shortage ? Array(groups).fill(each) : split(o);
      const unit = o.team.length===1 ? '盘' : '只';
      root.querySelectorAll('.cf-tray').forEach((plate,i)=>{
        plate.classList.toggle('cf-target', !ready && !shortage && (share ? taken%groups : taken/each)===i);
        plate.setAttribute('aria-label','第 '+(i+1)+' 盘有 '+counts[i]+' 颗'+(shortage?'，缺 '+shortage+' 颗':''));
        const key = counts[i]+'-'+shortage;
        if (plate.dataset.count === key) return;
        plate.dataset.count = key;
        plate.innerHTML = '<span>'+repeat(counts[i],()=>snack(kind))+
          repeat(shortage,()=>'<i class="cf-empty" aria-hidden="true"></i>')+'</span><b>'+counts[i]+'</b>';
      });
      const actions = find('.cf-actions');
      const menuBtn = button('menu','换一份')+button('another','换一题');
      if (!ready) {
        for (const b of root.querySelectorAll('.cf-quick button'))
          b.classList.toggle('cf-tried', b.dataset.cafe==='pick:'+guess);
        const dealBtn = find('[data-cafe=deal]');
        if (share) dealBtn.lastChild.textContent = shortage ? '收回重分' : '分一颗';
        const hint = find('.cf-hint');
        hint.classList.toggle('cf-short', !!shortage);
        if (shortage) {
          hint.textContent = '每'+unit+' '+guess+' 颗，要 '+groups*guess+' 颗，还差 '+groups*shortage+' 颗。';
          actions.innerHTML = menuBtn;
          return;
        }
        find('.cf-hint').innerHTML = share
          ? (guess?'每'+unit+' '+guess+' 颗，':'')+'还剩 '+(total-taken)+' 颗 <span class="cf-basket" aria-hidden="true">'+repeat(total-taken,()=>snack(kind))+'</span>'
          : '已拿 '+taken+' 颗，试试一盘盘拿或直接选总数';
        actions.innerHTML = menuBtn;
        return;
      }
      find('.cf-hint').classList.remove('cf-short');
      const equation = each+' × '+groups+' = '+total;
      find('.cf-hint').textContent = (share ? equation : counts.join(' + ')+' = '+total)+'　'+(share ? total+' ÷ '+groups+' = '+each : equation);
      find('.cf-serve').innerHTML = '<strong>'+(share ? '每盘 '+each+' 颗，正好分完！' : '一共 '+total+' 颗，每盘一样多！')+'</strong>';
      actions.innerHTML = menuBtn+button('pay',data.stars<price ? '还差 '+(price-data.stars)+' 颗星' : '开饭 · 花 '+stars(price),data.stars<price?'disabled':'aria-label="花 '+price+' 颗星星开饭"');
      speak(share ? '每盘 '+each+' 颗，正好分完！' : '一共 '+total+' 颗，每盘一样多！');
    }

    function feast() {
      const p = lookup(chosen), n = meals(chosen);
      const meal = id => '<div class="cf-eater"><canvas width="360" height="320"></canvas>'+
        '<div>'+snack(o.kind)+art('heart')+'</div><b>'+lookup(id).name+'</b></div>';
      const prizes = o.team.filter(id=>rank(meals(id))!==rank(meals(id)-1));
      show('ate','<div class="cf-line">开饭啦！</div><div class="cf-guests-eating">'+o.team.map(meal).join('')+'</div>'+
        '<div class="cf-prizes">'+(prizes.length ? '新贴纸'+prizes.map(id=>'<strong>'+stamp(lookup(id))+label(id)+'</strong>').join('')
          : p.name+'吃得好开心！已经吃了 '+n+' 餐')+'</div>'+
        '<div class="cf-actions">'+button('back','回乐园')+button('menu','再来一餐')+'</div>');
      root.querySelectorAll('canvas').forEach((canvas,i)=>{
        const id = o.team[i], image = new Image(), c = canvas.getContext('2d');
        image.onload = () => {
          const start = performance.now();
          function chew(now) {
            if (!canvas.isConnected) return;
            const t = data.reduced ? 2 : Math.min(2,(now-start)/1000);
            const bite = t<1.3 ? Math.max(0,Math.sin((t-.3)*Math.PI*4)) : 0;
            c.setTransform(1,0,0,1,0,0);
            c.clearRect(0,0,360,320);
            c.translate(180,165+12*bite);
            window.SproutPetFace.draw(c,image,id,Math.min(312,265*image.width/image.height),
              {mouth:bite,mood:t>.65?'cheer':'idle',time:t,reduced:data.reduced});
            if (t<2) requestAnimationFrame(chew);
          }
          chew(start);
        };
        image.src = lookup(id).src;
      });
    }
    if (rematch==='orchard') {
      o = order('candy',chosen,pets,data.cafe.spent,0);
      serve();
    } else if (rematch && data.cafe.last?.[chosen]) {
      const last = data.cafe.last[chosen];
      const turn = steps.findIndex(([g,e])=>g===last.groups && e===last.each);
      o = order(last.kind==='candy'?'berry':'candy',chosen,pets,data.cafe.spent,turn);
      serve();
    } else menu();
  }
  window.SproutCafe = { clean, snack, badge, open, order, split, deal, pay, rank };
})();

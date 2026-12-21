// 小食堂只结算最后确认的套餐。分错、退出、重看都不花星星。
(() => {
  'use strict';
  const ids = ['prince','jr','rex','drake','griffin','king','cub'];
  const price = 3;
  const stickers = ['小食客','美食家','星级大厨'];
  const rank = count => !count ? 0 : count < 3 ? 1 : count < 6 ? 2 : 3;
  const steps = [[3,4],[2,5],[2,3],[3,5],[2,4],[3,2],[2,6],[3,3],[2,2],[3,6]];
  const bigSteps = [[4,4],[4,5],[4,6],[5,5],[5,6],[4,7],[6,6],[5,7],[6,7],[4,8],[6,8],[7,8],[5,9],[6,9],[7,9],[8,9]];
  const chefSteps = [[3,4,2],[3,5,1],[4,3,3],[4,4,2],[3,6,2],[5,4,3],[4,6,3],[5,6,2],[6,5,4],[6,7,3],[7,6,5],[8,6,4]];
  const friends = ['hedgehog','squirrel','bee','frog','turtle','crab','snowman','dragon','robot'];
  const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');

  function poolFor(kind, tier = 0) {
    if (kind === 'big') {
      const limit = Math.min(9, Math.max(5, tier + 4));
      return bigSteps.filter(([g, e]) => g <= limit && e <= limit);
    }
    if (kind === 'chef') {
      const limit = Math.min(9, Math.max(4, tier + 3));
      return chefSteps.filter(([g, e]) => g <= limit && e <= limit);
    }
    return steps;
  }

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
      const validClassic = r && ['candy','berry'].includes(r.kind) &&
        steps.some(([g,e])=>g===r.groups && e===r.each);
      const validBig = r && r.kind === 'big' && bigSteps.some(([g,e])=>g===r.groups && e===r.each);
      const validChef = r && r.kind === 'chef' && chefSteps.some(([g,e,rem])=>g===r.groups && e===r.each && (r.rem===undefined || r.rem===rem));
      if (validClassic || validBig || validChef) {
        (tab.last ||= {})[id] = r.kind === 'chef' && Number.isInteger(r.rem)
          ? {kind:r.kind,groups:r.groups,each:r.each,rem:r.rem}
          : {kind:r.kind,groups:r.groups,each:r.each};
      }
    }
    return tab;
  }

  function order(kind, chosen, pets, spent, turn = spent / price, tier = 0) {
    const list = poolFor(kind, tier);
    const entry = list[turn % list.length];
    const [groups, each, rem = 0] = entry;
    const total = groups * each;
    const bag = total + rem;
    const others = pets.filter(p=>p.open && p.id !== chosen);
    const team = [chosen];
    const petSlots = Math.min(groups, 3);
    if (others.length >= petSlots - 1) {
      for (let i=0;i<petSlots-1;i++) team.push(others[(turn+i)%others.length].id);
    }
    const o = {kind,groups,each,total,team,spent,turn,taken:0,paid:false};
    if (rem) { o.rem = rem; o.bag = bag; o.pocketed = false; }
    if (tier) o.tier = tier;
    return o;
  }

  // 两种模式共用同一份分盘记录。平均分一轮每盘加一颗，备餐一次装好一盘。
  function split(o) {
    const share = o.kind === 'candy' || o.kind === 'chef';
    return Array.from({length:o.groups},(_,i)=>share
      ? Math.floor((o.taken+o.groups-1-i)/o.groups)
      : Math.max(0,Math.min(o.each,o.taken-i*o.each)));
  }
  function deal(o, answer) {
    if (o.paid || o.taken >= o.total) return false;
    const share = o.kind === 'candy' || o.kind === 'chef';
    if (answer === undefined) {
      if (o.shortage) {
        delete o.shortage;
        o.taken = 0;
      } else o.taken += share ? 1 : o.each;
    }
    else if (answer === (share ? o.each : o.total)) o.taken = o.total;
    else if (share && Number.isInteger(answer) && answer>=1 && answer<=9) {
      // 留下少分的糖，下次点击可以接着分。多分时只放现有的糖，缺口留给虚线。
      o.shortage = Math.max(0,answer-o.each);
      o.taken = o.shortage ? 0 : answer*o.groups;
      return false;
    }
    else return false;
    delete o.shortage;
    return true;
  }

  function pocket(o) {
    if (o.kind !== 'chef' || o.paid || o.taken !== o.total || o.pocketed) return false;
    o.pocketed = true;
    return true;
  }

  function pay(data,o) {
    const tab = data.cafe;
    if (o.paid || o.taken !== o.total || (o.kind === 'chef' && !o.pocketed) || o.spent !== tab.spent || data.stars < price ||
        !Number.isSafeInteger(data.stars) || tab.spent + price > 99999999) return false;
    o.paid = true;
    data.stars -= price;
    tab.spent += price;
    for (const id of o.team) {
      tab.meals[id] = (tab.meals[id] || 0) + 1;
      (tab.last ||= {})[id] = o.kind === 'chef'
        ? {kind:o.kind,groups:o.groups,each:o.each,rem:o.rem}
        : {kind:o.kind,groups:o.groups,each:o.each};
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
    const tier = Math.ceil(Object.keys(data.levels || {}).length / 3);
    const dish = kind => kind==='berry' ? '莓果' : kind==='big' ? '大餐桌' : kind==='chef' ? '余数分糖' : '星星糖';
    const visualKind = kind => (kind === 'candy' || kind === 'chef') ? 'candy' : 'berry';
    let chosen = current, o, root;
    const avatar = p => '<img alt="" src="'+p.src+'">';
    const stars = n => art('star')+' '+n;
    const button = (key,body,extra='')=>'<button type="button" data-cafe="'+key+'" '+extra+'>'+body+'</button>';
    const find = selector => root.querySelector(selector);
    const label = id => stickers[rank(meals(id))-1] || '等你来喂';
    const stamp = (p) => '<span class="cf-stamp" data-rank="'+rank(meals(p.id))+'">'+avatar(p)+
      (meals(p.id) ? '<i>'+repeat(rank(meals(p.id)),()=>art('star'))+'</i>' : '')+'</span>';
    function extraGuests(count, turn) {
      const seen = Object.keys(data.expedition?.seen || {}).filter(id => friends.includes(id));
      const pool = seen.length ? [...seen, ...friends.filter(id => !seen.includes(id))] : friends;
      return Array.from({length: count}, (_, i) => '<span>' + art(pool[(turn + i) % pool.length], 'cf-friend') + '</span>').join('');
    }
    function quickValues(o) {
      const share = o.kind === 'candy' || o.kind === 'chef';
      if (o.kind === 'berry' || o.kind === 'candy') {
        return Array.from({length: 6}, (_, i) => (i + 1) * (share ? 1 : o.groups));
      }
      const start = Math.max(1, Math.min(4, o.each - 2));
      return Array.from({length: 6}, (_, i) => (start + i) * (share ? 1 : o.groups));
    }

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
          o = order(value,chosen,pets,data.cafe.spent,data.cafe.spent / price,tier);
          sound('flip');
          serve();
        } else if (key==='another') {
          // 免费换题不消耗星星，也不把分过几盘算成喂过几餐。
          const list = poolFor(o.kind, tier);
          let next = o.turn + 1;
          if (list[next % list.length][1] === o.each) next++;
          o = order(o.kind,chosen,pets,data.cafe.spent,next,tier);
          sound('flip');
          serve();
        } else if (key==='pocket') {
          if (!pocket(o)) return;
          sound('starlight');
          update();
        } else if (key==='deal' || key==='pick') {
          if (o.taken===o.total) return;
          const share = o.kind==='candy' || o.kind==='chef';
          const right = deal(o,key==='deal' ? undefined : Number(value));
          if (!right) {
            sound('retry');
            if (share) return update(Number(value));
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
      const snackCard = (kind,name) => button('order:'+kind,snack(visualKind(kind))+'<span>'+dish(kind)+'<small>'+name+'</small></span>'+svg('right'));
      const p = lookup(chosen), n = meals(chosen);
      const until = ([1,3,6][rank(n)] ?? n) - n;
      const bigMax = Math.min(9, Math.max(5, tier + 4));
      show('menu','<div class="cf-line">选一位伙伴来开饭</div>'+
        '<div class="cf-guests">'+pets.map(p=>button('pet:'+p.id,
          (p.open ? stamp(p) : '<span class="cf-locked">'+svg('lock')+'</span>')+
          '<b>'+(p.open ? p.name : '待解锁')+'</b><small>'+(p.open ? label(p.id) : p.how)+'</small>',
          p.open ? 'aria-pressed="'+(p.id===chosen)+'"' : 'disabled')).join('')+'</div>'+
        '<div class="cf-album">'+p.name+' · '+(until>0 ? '再吃 '+until+' 餐，领取「'+stickers[rank(n)]+'」贴纸' : '已集齐 3 张贴纸 · 共 '+n+' 餐')+'</div>'+
        '<div class="cf-orders">'+snackCard('berry','一共几颗')+snackCard('candy','平均分一分')+
          snackCard('big','4～'+bigMax+' 桌大口诀')+snackCard('chef','余数归厨师')+'</div>'+
        '<div class="cf-price">'+(data.stars<price ? '星星不够，也能免费练习' : '算好再决定要不要喂')+' · 每餐 '+stars(price)+'</div>');
    }

    function serve() {
      const {groups,each,total,team,kind,bag,rem} = o;
      const share = kind==='candy' || kind==='chef';
      const vKind = visualKind(kind);
      const big = kind==='big' || kind==='chef';
      const single = !big && team.length === 1;
      const unit = single ? '盘' : '位';
      const question = kind==='chef'
        ? bag+' 颗星星糖，平均分给 '+groups+' 位伙伴，每人最多几颗？剩下的归小厨师！'
        : kind==='big'
          ? groups+' 位朋友围坐大餐桌，每人 '+each+' 颗莓果，一共几颗？'
          : share
            ? total+' 颗星星糖，平均分'+(single ? '成 ' : '给 ')+groups+(single ? ' 盘' : ' 只灵宠')+'，每'+(single ? '盘' : '只')+'几颗？'
            : groups+(single ? ' 盘' : ' 只灵宠')+'，每'+(single ? '盘放 ' : '只吃 ')+each+' 颗莓果，一共几颗？';
      const extra = big && groups > team.length ? extraGuests(groups - team.length, o.turn) : '';
      const guests = team.map(id=>'<span>'+avatar(lookup(id))+'</span>').join('') + extra;
      const vals = quickValues(o);
      show('serve','<div class="cf-question">'+question+'</div>'+
        '<div class="cf-board'+(groups > 4 ? ' cf-wide' : '')+'" style="--guests:'+groups+'"><div class="cf-pets">'+guests+'</div>'+
        '<div class="cf-trays">'+repeat(groups,()=>'<div class="cf-tray"></div>')+'</div></div>'+
        '<div class="cf-hint" role="status"></div>'+
        '<div class="cf-serve">'+button('deal',snack(vKind)+(share?'分一颗':'拿一盘'))+
        '<div class="cf-quick"><b>'+(share?'每'+(single?'盘':big?'人':'只'):'一共')+'几颗？</b>'+
        vals.map(v=>button('pick:'+v,v)).join('')+
        '</div></div><div class="cf-actions"></div>');
      update();
      speak(question);
    }

    function update(guess) {
      const {groups,each,total,taken,kind,shortage=0,rem=0,bag=total,pocketed} = o;
      const share = kind === 'candy' || kind === 'chef';
      const vKind = visualKind(kind);
      const ready = taken === total && (kind !== 'chef' || pocketed);
      const needPocket = kind === 'chef' && taken === total && !pocketed;
      const counts = shortage ? Array(groups).fill(each) : split(o);
      const unit = kind==='big' || kind==='chef' ? '位' : o.team.length===1 ? '盘' : '只';
      root.querySelectorAll('.cf-tray').forEach((plate,i)=>{
        plate.classList.toggle('cf-target', !ready && !needPocket && !shortage && (share ? taken%groups : taken/each)===i);
        plate.setAttribute('aria-label','第 '+(i+1)+' 盘有 '+counts[i]+' 颗'+(shortage?'，缺 '+shortage+' 颗':''));
        const key = counts[i]+'-'+shortage;
        if (plate.dataset.count === key) return;
        plate.dataset.count = key;
        const shown = Math.min(counts[i], groups > 5 ? 3 : 6);
        plate.innerHTML = '<span>'+repeat(shown,()=>snack(vKind))+
          repeat(Math.min(shortage, 4),()=>'<i class="cf-empty" aria-hidden="true"></i>')+'</span><b>'+counts[i]+'</b>';
      });
      const actions = find('.cf-actions');
      const menuBtn = button('menu','换一份')+button('another','换一题');
      if (needPocket) {
        find('.cf-hint').classList.remove('cf-short');
        find('.cf-hint').innerHTML = '每人 '+each+' 颗！还剩 <b>'+rem+'</b> 颗不够每人再分 1 颗 <span class="cf-basket" aria-hidden="true">'+repeat(rem,()=>snack(vKind))+'</span>';
        find('.cf-serve').innerHTML = button('pocket',art('kidjump')+' 装进六六口袋（余 '+rem+' 颗）','class="cf-pocket-btn"');
        actions.innerHTML = menuBtn;
        speak('还剩 '+rem+' 颗不够分啦，装进小厨师六六的口袋吧！');
        return;
      }
      if (!ready) {
        for (const b of root.querySelectorAll('.cf-quick button'))
          b.classList.toggle('cf-tried', b.dataset.cafe==='pick:'+guess);
        const dealBtn = find('[data-cafe=deal]');
        if (share) dealBtn.lastChild.textContent = shortage ? '收回重分' : '分一颗';
        const hint = find('.cf-hint');
        hint.classList.toggle('cf-short', !!shortage);
        if (shortage) {
          const need = groups * guess;
          hint.textContent = '每'+unit+' '+guess+' 颗，要 '+need+' 颗，还差 '+(need - bag)+' 颗。';
          actions.innerHTML = menuBtn;
          return;
        }
        const left = bag - taken;
        find('.cf-hint').innerHTML = share
          ? (guess?'每'+unit+' '+guess+' 颗，':'')+'还剩 '+left+' 颗 <span class="cf-basket" aria-hidden="true">'+repeat(Math.min(left, 18),()=>snack(vKind))+(left > 18 ? '…' : '')+'</span>'
          : '已拿 '+taken+' 颗，试试一盘盘拿或直接选总数';
        actions.innerHTML = menuBtn;
        return;
      }
      find('.cf-hint').classList.remove('cf-short');
      const equation = each+' × '+groups+' = '+total;
      find('.cf-hint').textContent = kind==='chef'
        ? bag+' = '+groups+' × '+each+' + '+rem+'　每人 '+each+' 颗，余 '+rem+' 颗归厨师！'
        : (share ? equation : (groups <= 5 ? counts.join(' + ')+' = '+total : groups+' 个 '+each+' = '+total))+'　'+(share ? total+' ÷ '+groups+' = '+each : equation);
      find('.cf-serve').innerHTML = '<strong>'+(kind==='chef' ? '余下的 '+rem+' 颗进六六口袋啦！' : share ? '每盘 '+each+' 颗，正好分完！' : '一共 '+total+' 颗，每盘一样多！')+'</strong>';
      actions.innerHTML = menuBtn+button('pay',data.stars<price ? '还差 '+(price-data.stars)+' 颗星' : '开饭 · 花 '+stars(price),data.stars<price?'disabled':'aria-label="花 '+price+' 颗星星开饭"');
      speak(kind==='chef' ? '每人 '+each+' 颗，剩下的 '+rem+' 颗归小厨师六六！' : share ? '每盘 '+each+' 颗，正好分完！' : '一共 '+total+' 颗，每盘一样多！');
    }

    function feast() {
      const p = lookup(chosen), n = meals(chosen);
      const meal = id => '<div class="cf-eater"><canvas width="360" height="320"></canvas>'+
        '<div>'+snack(visualKind(o.kind))+art('heart')+'</div><b>'+lookup(id).name+'</b></div>';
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
              {mouth:bite,mood:t>.65?'cheer':'idle',time:t,age:Math.max(0,t-.65),reduced:data.reduced});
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
      const nextKind = last.kind==='candy' ? 'berry' : last.kind==='berry' ? 'candy' : last.kind;
      const list = poolFor(nextKind, tier);
      const turn = Math.max(0, list.findIndex(([g,e])=>g===last.groups && e===last.each));
      o = order(nextKind,chosen,pets,data.cafe.spent,turn,tier);
      serve();
    } else menu();
  }
  window.SproutCafe = { clean, snack, badge, open, order, split, deal, pocket, pay, rank, poolFor };
})();

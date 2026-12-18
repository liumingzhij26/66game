// 两种故事用同一对数字，先看桃子怎么摆，再选算式。画面和讲解都从同一组盘子生成。
window.SproutPlates = (() => {
  'use strict';
  function make(a, b, multiply, flip = false) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 2 || a > 5 || b < 2 || b > 6 || a === b)
      throw new RangeError('请选择两个不同的数，盘数为 2～5，每盘 2～6 个');
    const counts = multiply ? Array(a).fill(b) : [a, b];
    const total = counts.reduce((sum, n) => sum + n, 0);
    const options = [a + ' × ' + b, a + ' + ' + b];
    if (flip) options.reverse();
    const stem = multiply ? `${a} 盘桃子，每盘 ${b} 个` : `一盘有 ${a} 个桃子，另一盘有 ${b} 个`;
    return {
      a, b, multiply: !!multiply, flip: !!flip, counts, total, options, stem,
      answer: !!multiply === !!flip ? 1 : 0,
      prompt: stem + '。一共有多少个桃子？选一个算式吧！',
      hint: multiply ? `每盘一样多，有 ${a} 个 ${b} 哦！` : '两盘不一样多，把两个数加起来。',
      explain: multiply ? `${a} 个 ${b} 相加，就是 ${a} 乘 ${b}，一共 ${total} 个桃子。`
        : `两盘不一样多，${a} 加 ${b}，一共 ${total} 个桃子。`,
    };
  }

  // 一枚桃子的圆心在 (0,0)。同一盘最多两排，相邻果实不重叠。
  const artDefs = `<svg class="plate-art" aria-hidden="true" width="0" height="0">
    <defs>
      <radialGradient id="plate-fruit" cx=".36" cy=".28" r=".76">
        <stop stop-color="#fffac4"/><stop offset=".34" stop-color="#ffce85"/>
        <stop offset=".73" stop-color="#ff7870"/><stop offset="1" stop-color="#ee3f59"/>
      </radialGradient>
      <linearGradient id="plate-leaf" x2=".8" y2="1">
        <stop stop-color="#e7ff57"/><stop offset=".63" stop-color="#89db21"/><stop offset="1" stop-color="#2dba52"/>
      </linearGradient>
      <linearGradient id="plate-base" x2="0" y2="1">
        <stop stop-color="#a8f5ff"/><stop offset="1" stop-color="#46beee"/>
      </linearGradient>
      <linearGradient id="plate-glaze" x2="0" y2="1">
        <stop stop-color="#bfedff"/><stop offset=".42" stop-color="#f8ffff"/><stop offset="1" stop-color="#fffbe8"/>
      </linearGradient>
      <g id="plate-peach" stroke-linejoin="round" stroke-linecap="round">
        <ellipse cy="16" rx="16" ry="4.7" fill="#7c3955" opacity=".19"/>
        <path d="M-2-12Q0-25 17-22Q12-8-2-9" fill="url(#plate-leaf)" stroke="#417e35" stroke-width="1.7"/>
        <path d="M-1-10Q4-16 10-18" fill="none" stroke="#498e31" stroke-width="1.4"/>
        <path d="M0-12Q-8-19-15-11C-22-1-15 12-3 16Q0 19 4 16C17 13 22-3 14-11Q8-17 0-12Z"
          fill="url(#plate-fruit)" stroke="#bd4152" stroke-width="1.9"/>
        <path d="M-1-12Q6-7 1 9Q10-5 1-12Z" fill="#d4514a" opacity=".74"/>
        <path d="M-13-4Q-12-10-7-10" stroke="#ffffe9" stroke-width="3.3" fill="none"/>
        <circle cx="-12" cy="1" r="1.6" fill="#fff7dc"/>
        <path d="M6 12Q13 9 14 2" fill="none" stroke="#ffae98" stroke-width="2"/>
      </g>
      <g id="plate-bowl">
        <ellipse cx="82" cy="92" rx="66" ry="16" fill="#217b85" opacity=".16"/>
        <ellipse cx="82" cy="62" rx="77" ry="49" fill="url(#plate-base)" stroke="#207ba4" stroke-width="3"/>
        <ellipse cx="82" cy="56" rx="77" ry="48" fill="#e3faff" stroke="#338cc0" stroke-width="2.7"/>
        <ellipse cx="82" cy="56" rx="73" ry="44" fill="url(#plate-glaze)" stroke="white" stroke-width="4"/>
        <ellipse cx="82" cy="56" rx="68" ry="40" fill="none" stroke="#6cd4f3" stroke-width="2.5"/>
        <path d="M12 68Q15 76 25 82M152 68Q149 76 139 82" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
      </g>
    </defs>
  </svg>`;
  function dish(count, i, gap = false) {
    const slots = count + Number(gap);
    const top = slots === 2 ? 0 : Math.floor(slots / 2);
    const fruit = Array.from({ length: slots }, (_, n) => {
      const row = n < top ? top : slots - top;
      const col = n < top ? n : n - top;
      const x = 82 + (col - (row - 1) / 2) * (slots <= 4 ? 49 : 40);
      const y = !top ? 55 : n < top ? 36 : 75;
      if (n === count) return `<circle class="missing-peach" cx="${x}" cy="${y}" r="17" fill="#fff7ec" stroke="#cd533c" stroke-width="3" stroke-dasharray="6 4"/>`;
      const size = !top ? 1.27 : slots <= 4 ? 1.06 : .97;
      return `<use href="#plate-peach" transform="translate(${x} ${y}) scale(${size})"/>`;
    }).join('');
    return `<div class="plate-dish" style="--dish:${i}">
      <svg viewBox="0 0 164 116" aria-hidden="true"><use href="#plate-bowl"/>${fruit}</svg>
      <b>${gap ? '差 1 个' : count+' 个'}</b>
    </div>`;
  }
  function basket(count = 12, defs = true) {
    const fruits = Array.from({length:count}, (_,i) =>
      `<use href="#plate-peach" transform="translate(${32+i%4*34} ${85-Math.floor(i/4)*29}) scale(.85)"/>`).join('');
    return (defs ? artDefs : '') + `<svg class="picnic-basket" viewBox="0 0 165 142" role="img" aria-label="篮子里有 ${count} 个桃子">
      <path fill="#a15b27" d="M5 88Q82 54 160 88L147 116H17Z"/>
      <path d="M21 94C24-20 140-20 144 94" stroke="#965027" stroke-width="13" fill="none"/>
      <path d="M21 94C24-20 140-20 144 94" stroke="#ffce64" stroke-width="7" fill="none"/>
      ${fruits}
      <g stroke="#9c5227" stroke-linejoin="round" stroke-width="3">
        <path fill="#f8a646" d="M8 94Q12 119 29 135Q83 144 136 135Q154 119 157 94Z"/>
        <path fill="none" stroke="#ffd669" stroke-width="7" d="M30 99L42 134M56 102L61 137M82 102V138M110 102L105 137M135 99L124 134"/>
        <path fill="#ffcf5b" d="M9 85Q80 101 156 85Q171 83 159 99Q82 116 6 99Q-4 83 9 85Z"/>
        <path fill="#fff898" d="M82 92L89 106L105 108L93 119L96 133L82 126L68 133L71 119L59 108L75 106Z"/>
      </g></svg>`;
  }
  function trees() {
    const tree = `<g id="orchard-tree">
      <ellipse rx="28" ry="5" cx="35" cy="75" fill="#43995d" opacity=".26"/>
      <path fill="#cb7540" stroke="#a35724" stroke-width="3" d="M29 75L32 38H38L42 75Z"/>
      <path fill="url(#plate-leaf)" stroke="#4b962e" stroke-width="2.8" d="M14 54C-4 53 1 26 12 24Q16 0 34 6Q55 0 59 24Q73 35 61 50Q54 58 42 54Q33 62 24 54Z"/>
      <use href="#plate-peach" transform="translate(35 35) scale(1.1)"/>
    </g>`;
    return artDefs + `<svg class="orchard-trees" viewBox="0 0 668 82" role="img" aria-label="9 棵树，每棵树上有 1 个桃子">
      <defs>${tree}</defs>${Array.from({length:9},(_,i)=>`<use href="#orchard-tree" x="${i*74+3}"/>`).join('')}</svg>`;
  }
  function picnic(pick, partner, {btn,art}) {
    const done = pick === 4;
    const left = Math.max(0,12 - 3*pick);
    const guests = [partner ? '<img class="icon" src="'+partner.src+'" alt="'+partner.name+'">' : art('dragon'),art('jump'),art('squirrel')];
    const clue = done ? '每人 4 个，正好分完！12 ÷ 3 = 4' :
      pick === 5 ? '每人 5 个要 15 个。还差 3 个，看虚线圈！' :
      pick ? '每人 '+pick+' 个，还剩 '+left+' 个。再分一轮？' : '12 个桃子，分给 3 位伙伴，每人几个？';
    const choices = [1,2,3,4,5].map(n=>btn('peachShare:'+n,n,'btn picnic-num','每人 '+n+' 个','aria-pressed="'+(n===pick)+'"')).join('');
    return `<div class="picnic${done?' shared':''}">
      <div class="plate-cloth picnic-table" data-pick="${pick}">${artDefs}
        ${guests.map((img,i)=>`<div class="picnic-guest">${img}${dish(Math.min(pick,4),i,pick===5)}</div>`).join('')}
      </div>
      <div class="picnic-choices">
        <div class="picnic-hint" role="status">${basket(left,false)}<span>${clue}</span></div>
        ${done ? '<b>'+(partner?.name || '小芽')+'说「谢谢六六！我们一样多！」</b>'+btn('picnicReturn','回到来信','btn gold picnic-return') :
          '<div class="picnic-keys">'+choices+'</div>'+btn('peachStep',pick===5?'每人少 1 个':pick?'每人再分 1 个':'每人先分 1 个','btn blue picnic-add')}
      </div>
    </div>`;
  }
  const readIcon = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2 10a2 2 0 0 1 2-2h3l5-4q2-1 2 1v14q0 2-2 1l-5-4H4a2 2 0 0 1-2-2z"/>
    <path d="M17 9q2 3 0 6m3-9q4 6 0 12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
  </svg>`;
  function render(q, {missed, done, assisted, art, btn, orchard, partner}) {
    const hint = missed || assisted;
    const scene = q.counts.map((count,i)=>dish(count,i)).join('');
    const state = done ? 'solved' : hint ? 'guided' : 'fresh';
    const instruction = done ? (q.multiply ? `每盘一样多！<br>${q.counts.join(' + ')} = ${q.total}` : '两盘不一样多，合起来用加法！')
      : hint ? (missed ? '再看看！' : '') + q.hint : '一共有几个？选个算式吧！';
    const choices = q.options.map((op, i) => btn('platePick:' + i,
      `<small aria-hidden="true">${i+1}</small>${op}`, 'btn plate-op',
      '选择 ' + op.replace('×', '乘').replace('+', '加'), missed && i !== q.answer ? 'disabled' : '')).join('');
    const solved = `<strong class="plate-result">${q.options[q.answer]} = ${q.total} 个</strong>`;
    const foot = done ? btn('plateNext', '继续', 'btn gold plate-next') : hint ? '' :
      btn('plateHint', art('bulb') + '看提示', 'plate-help');
    return `${btn('plateRead', readIcon, 'round plate-read', done ? '听讲解' : '听题目')}
      <div class="plate-body ${state}" data-plates="${q.counts.length}">
        ${artDefs}
        <div class="plate-figure">
          <strong class="plate-stem">${orchard && done ? (partner?.name || '小芽')+'把桃子装进了篮子！' : q.stem}</strong>
          <div class="plate-cloth${orchard?' windy-orchard':''}" role="img" aria-label="${orchard && done ? '篮子里有 12 个桃子' : q.counts.map((n,i) => `第${i+1}盘有${n}个桃子`).join('，')}">${orchard && done ?
            (partner?'<img class="icon" alt="" src="'+partner.src+'">':art('jump'))+basket(12,false) : scene}</div>
        </div>
        <div class="plate-steps">
          <div class="plate-note" role="status">${instruction}</div>
          <div class="plate-choices">${done ? solved : choices}</div>
          <div class="plate-footer">${foot}</div>
        </div>
      </div>`;
  }
  return Object.freeze({make,render,basket,trees,picnic});
})();

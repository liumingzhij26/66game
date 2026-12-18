// 只在安全的休息点展示。小芽的手、耳朵和嘴分开画，灵宠沿用冒险时的表情。
window.SproutNap = (() => {
  'use strict';
  const quote = '六六今天超棒！小芽要眯一会儿保护眼睛啦，我们明天再来冒险好不好？';
  const room = `<svg viewBox="0 0 480 266" aria-hidden="true">
    <defs>
      <linearGradient id="nap-sky" x2="0" y2="1"><stop stop-color="#21307c"/><stop offset=".58" stop-color="#5955af"/><stop offset="1" stop-color="#c492cf"/></linearGradient>
      <radialGradient id="nap-moon"><stop stop-color="#ffdb83" stop-opacity=".6"/><stop offset="1" stop-color="#ffa43b" stop-opacity="0"/></radialGradient>
      <radialGradient id="nap-fur" cx=".44" cy=".34" r=".65"><stop stop-color="#fffff8"/><stop offset=".83" stop-color="#ffefd7"/><stop offset="1" stop-color="#f6c9b8"/></radialGradient>
      <linearGradient id="nap-bed" x2="0" y2="1"><stop stop-color="#e0ddff"/><stop offset="1" stop-color="#aa9fdf"/></linearGradient>
      <path id="nap-ray" d="M0-7Q.7-.9 5 0Q1 .5 0 7Q-1 1-5 0Q-1-1 0-7" fill="#fff2af"/>
    </defs>
    <path d="M0 0h480v266H0z" fill="url(#nap-sky)"/>
    <circle cx="55" cy="53" r="68" fill="url(#nap-moon)"/>
    <path d="M58 23A30 30 0 1 0 84 64A28 28 0 0 1 58 23" fill="#ffe083" stroke="#fff2b0" stroke-width="3"/>
    <g fill="#fff8dc">${Array.from({length:39}, (_,i)=>`<circle cx="${(241*i+15*i*i+5)%478}" cy="${(77*i+11)%162}" r="${i%3/2+.65}"/>`).join('')}</g>
    <g class="nap-shine"><use href="#nap-ray" x="74" y="38"/><use href="#nap-ray" x="143" y="31"/><use href="#nap-ray" x="245" y="82"/><use href="#nap-ray" x="315" y="47"/><use href="#nap-ray" x="435" y="85"/><use href="#nap-ray" x="394" y="26"/><use href="#nap-ray" x="17" y="92"/></g>
    <path d="M0 117Q29 98 54 138Q100 130 116 189H345Q380 124 414 144Q443 97 480 112V266H0" fill="#bcb8ff" opacity=".42"/>
    <path d="M0 154Q26 141 55 168H387Q406 142 443 161Q460 131 480 136V266H0" fill="#ffeeef" opacity=".44"/>
    <path d="M33 239C21 206 40 163 33 128Q28 98 65 112Q141 103 230 141Q299 101 425 109Q457 96 445 138L457 224Z" fill="url(#nap-bed)" stroke="#fff4ed" stroke-width="5"/>
    <g stroke="#a26268" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <g class="nap-ears">
        <path d="M122 124C89 116 59 70 95 62Q120 60 143 113M184 114Q213 49 230 67Q252 90 206 126" fill="url(#nap-fur)"/>
        <path d="M122 114Q83 77 98 74Q107 71 131 113M196 111Q221 63 227 78Q231 89 206 115" fill="#ffafac" stroke="none"/>
      </g>
      <path d="M166 107Q166 81 153 76" stroke="#67ad4e" stroke-width="6"/>
      <path d="M164 87Q126 87 132 57Q167 57 164 87M165 85Q159 58 191 55Q195 83 165 85" fill="#94e653" stroke="#358458"/>
      <path d="M158 80L145 68M170 77L182 65" stroke="#61bc32"/>
      <path d="M108 164Q95 209 150 220L218 207Q238 194 215 164" fill="#149e8c" stroke="#08586e"/>
      <path d="M99 140C114 71 217 75 229 141Q244 195 166 195Q80 193 99 140Z" fill="url(#nap-fur)"/>
      <g stroke="none" fill="#ffb4a8"><ellipse cx="121" cy="158" rx="13" ry="7"/><ellipse cx="205" cy="158" rx="13" ry="7"/></g>
      <path d="M123 139Q134 152 146 139M181 139Q193 152 204 139" fill="none" stroke="#572c3a" stroke-width="4.3"/>
      <path d="M159 147Q164 145 169 147L164 151Z" fill="#ec7572" stroke="#d8635a"/>
      <g class="nap-yawn" fill="#983e50" stroke="#713645">
        <ellipse cx="164" cy="164" rx="9" ry="10"/><ellipse cx="164" cy="168" rx="6" ry="4" fill="#ff9a88" stroke="none"/>
      </g>
      <path d="M124 189Q164 207 205 188" fill="none" stroke="#55dac0" stroke-width="8"/>
      <g class="nap-paw" fill="url(#nap-fur)">
        <path d="M125 193C99 197 92 174 100 158Q103 144 119 143Q139 141 140 158Q135 187 125 193"/>
        <path d="M115 145Q120 145 123 150M105 150Q110 149 113 153" stroke-width="2" fill="none"/>
      </g>
      <ellipse cx="213" cy="194" rx="16" ry="13" fill="url(#nap-fur)"/>
    </g>
    <g class="nap-zzz" font-family="sans-serif" font-weight="bold" fill="#fff6c7"><text x="246" y="126" font-size="18">z</text><text x="257" y="107" font-size="23">z</text><text x="268" y="82" font-size="28">Z</text></g>
  </svg>`;
  const blanket = `<svg class="nap-quilt" viewBox="0 0 480 266" aria-hidden="true">
    <defs>
      <linearGradient id="nap-cover" x2="0" y2="1"><stop stop-color="#599cf6"/><stop offset="1" stop-color="#354996"/></linearGradient>
      <pattern id="nap-stars" width="71" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
        <path d="M16 11L20 19 29 20 22 27 24 35 16 31 8 35 10 27 3 21 12 19Z" stroke="#fff6c3" stroke-width="2" stroke-linejoin="round" fill="#ffd274"/>
        <circle cx="52" cy="44" r="2.5" fill="#c7edff"/>
      </pattern>
      <path id="nap-curve" d="M-10 202C87 169 161 220 233 202S353 179 490 205V279H-10Z"/>
    </defs>
    <use href="#nap-curve" fill="url(#nap-cover)"/>
    <use href="#nap-curve" fill="url(#nap-stars)"/>
    <path d="M-10 202C87 169 161 220 233 202S353 179 490 205" stroke="#e3f6ff" stroke-width="14" fill="none"/>
    <path d="M-10 212C87 179 161 230 233 212S353 189 490 215" stroke="#bdd2ff" stroke-width="3" stroke-dasharray="6 5" fill="none"/>
  </svg>`;

  function animate(canvas, pet, still) {
    const image = new Image();
    const context = canvas.getContext('2d');
    let start;
    function draw(now) {
      if (!canvas.isConnected) return;
      start ??= now;
      const t = still ? 3.4 : (now - start) / 1000;
      const yawn = Math.max(0, 1 - Math.abs(t - 1.36) / .93);
      const blink = Math.min(1, Math.max(0, (t - .42) * 2.6));
      context.clearRect(0, 0, 420, 420);
      context.save();
      context.translate(210, 220 + 9 * blink - 11 * yawn);
      context.rotate(-.09 * blink);
      window.SproutPetFace.draw(context, image, pet.id, Math.min(389, 367 * image.width / image.height),
        {mouth:yawn, blink, time:t, reduced:still, mood:still ? 'pat' : 'idle'});
      context.restore();
      // 眯眼后停止重绘，仅让小被子轻轻起伏。减弱动态时也给小龙加载眼睑图层的时间。
      if (still ? now-start<300 : t<3.4) requestAnimationFrame(draw);
    }
    image.onload = () => requestAnimationFrame(draw);
    image.src = pet.src;
  }

  function show({ modal, pet, minutes, reduced, home, resume }) {
    const still = reduced || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    modal('小芽困啦', `<div class="nap-scene${still ? ' still' : ''}" role="img" aria-label="小芽和${pet?.name || '伙伴'}盖上小被子，打个哈欠">
        ${room}<canvas width="420" height="420"></canvas>${blanket}
      </div>
      <div class="nap-note">
        <strong>一起玩了 ${minutes} 分钟</strong>
        <p>${quote}</p>
        <div class="nap-buttons"><button type="button" class="btn gold" data-nap="home">保存回家</button>
        <button type="button" class="btn" data-nap="resume">继续冒险</button></div>
      </div>`,resume,'nap','nap');
    const sheet = document.querySelector('.sheet.nap');
    sheet.querySelector('[data-nap="home"]').onclick = home;
    sheet.querySelector('[data-nap="resume"]').onclick = resume;
    if (pet?.src) animate(sheet.querySelector('canvas'), pet, still);
  }
  return Object.freeze({show,quote});
})();

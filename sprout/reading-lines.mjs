// 读题用的酷霸之子配音。整句优先，变化的题目只在自然停顿处拆句。
// 用题面本身作索引，不按乘积猜题意，缺因数和填空题不会读出答案。
import './lessons.js';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const bridgeEquations = ['3 × 4 = 12', '3 × 5 = 15', '5 × 3 = 15'];

const machines = [
  // 风车修理铺
  '每架风车补 1 片叶，4 架共补几片？',
  '点风车装上蓝叶，也可以直接选答案。',
  '风车转啦！数数刚装上的蓝叶。',
  '每架只缺 1 片，把 4 个 1 加起来。',
  // 花篮成双
  '4 只花篮，每篮放 2 朵花。一共几朵？',
  '点花篮装花，也可以直接选答案。',
  '两篮有 4 朵。再装同样的两篮呢？',
  '左边 4 朵，右边也有 4 朵。',
  '2 朵，4 朵，6 朵……再加 2 朵。',
  // 星桥选路
  '原来有 12 颗，背包里有 3 颗。',
  '刚好用完！桥上现在一共几颗星？',
  '背包空了，桥上还缺星星。',
  '每块 3 颗，共 4 块。怎么铺能刚好用完？',
  '原来 12 颗，又添了 3 颗。点亮灯塔吧！',
  '还缺 1 颗。看看桥上的空位，换条路试试！',
  '接一块要 3 颗，每块添一颗要 4 颗。',
  '12 加 3 是多少？',
  // 小芽浇花
  '花圃有 5 排，已经开了 3 排。还要浇几排？',
  '每排开 4 朵花，5 排共几朵？',
  '看看有几排小花苞还没开花。',
  '还有一排没有开花，再想一想。',
  '3 排有 12 朵，2 排有 8 朵。',
  '水多带了一壶！还有几排需要浇？',
  '已经开了 3 排，5 排减去 3 排。',
  '12 朵加 8 朵，一共几朵？',
  // 糖果分家
  '一共 5 盒糖，小芽拿 2 盒。六六拿剩下几盒？',
  '每盒 5 颗糖，两人一共有几颗？',
  '红盒给小芽。帮六六拿走剩下的糖。',
  '还有一盒没有人拿。',
  '小芽拿了 10 颗，六六拿了 15 颗。',
  '六六少了一盒，哪种分法刚刚好？',
  '总共 5 盒，分出去 2 盒。',
  '两盒加三盒，算一算 10 加 15。',
  // 六六星的约定
  '五排有 30 颗星。最后一排要补几颗？',
  '六排星星，一共多少颗？',
  '让每排星星一样多，唤醒六六星！',
  '最右边还少 1 颗星。',
  '再添一排，就能从五六三十推出六六……',
  '这排排满了，手上还多 1 颗星。',
  '一排排数一数，让第六排和第一排一样多。',
  '五六三十，再添 6 颗星。',
  // 冰湖两条路
  '把 8 排冰砖分两段，记住数字再翻面。',
  '每排 7 块冰砖，8 排一共几块？',
  '牌翻开啦！每排 7 块，8 排一共几块？',
  '试试两条路，再记住数字在哪里。',
  '35 ＋ 21 ＝ ？　两种铺法都能过湖。',
  '49 ＋ 7 ＝ ？　两种铺法都能过湖。',
  '蓝色 35 块，绿色 21 块。合起来是多少？',
  '蓝色 49 块，绿色 7 块。合起来是多少？',
  // 月光矿车
  '每辆矿车装 8 颗宝石，24 颗能装满几车？',
  '点矿车装宝石，或直接选出车数。',
  '已经装了 8 颗，还剩 16 颗。',
  '已经装了 16 颗，还剩 8 颗。',
  '24 颗运完了！看看一共装了几车。',
  '每次运 8 颗。8、16、24，运了几次？',
  // 城堡晚安灯
  '城堡有 7 层，最上面两层要睡了。怎么关灯？',
  '每层 9 盏灯。剩下 5 层还亮着几盏灯？',
  '每层 9 盏灯，一次关掉两层。',
  '只关了两盏，其他窗户还亮着。',
  '原来 63 盏灯，关掉两层就是少了 18 盏。',
  '看完整一排灯。两层有两排。',
  '9 × 7 ＝ 63，63 减去 18。',
];

export function readingLines(standard) {
  const lines = standard.slice();
  const add = (key, words = key) => lines.push({key, words});
  [
    '算一算，选出答案。', '自己算一算，按出答案。', '记住数字的位置，准备好就翻面。',
    '记住数字的位置，找出答案。', '牌翻开啦，再算一次。', '找规律，方框里填几？',
    '看看最后两个数相差多少。', '看看前两个数相差多少。', '一起记一记。', '答对啦！',
    '跟小芽一起，点亮九座浮岛！', '星狮王国的大门开啦，六六，出发吧！',
    '六六，捡起发光的武器，按住攻击吧！', '六六，去樱桃树下找一找宝箱吧！',
    '六六，海风来啦！试试按住跳跃滑翔。', '六六，跟着星星穿过溪流花园吧！',
    '六六，快看！晚霞把枫叶染红啦。', '六六，这座岛藏着你的专属口诀！',
    '六六，踩着雪花去找宝箱吧！', '六六，月亮邀请你来矿洞寻宝啦！',
    '六六，星辉城堡就在前面啦！', '风车吹来一阵风，跟着小芽去果园！',
    '六六，记住卡牌上的数字哦！', '六六，试着找出数字的规律吧！',
    '小怪会发射光球！按住攻击打掉它，或跳过去！', '六六点亮了九座浮岛！',
    '六六，五题全对！', '练习完成！', '这次全是你自己解开的！',
    '认真想，试一试，你把每题都解开了！', '六六，星狮王国通关啦！',
    '每棵树结 1 个桃子，9 棵树一共几个？', '从左到右数一数，每棵树上都有一个桃子。',
    '9 棵树，每棵 1 个，一共 9 个桃子。', '每人四个，正好分完！谢谢六六！',
    '每块桥板要 3 颗星，4 块要几颗？', '再加 1 块，每块还是 3 颗。现在一共要几颗？',
    '把 15 颗星平分到 3 块桥板上，每块放几颗？', '五排有 30 颗。六六，帮我补上最后一排！',
  ].forEach(text => add(text));
  for (const island of ['风车草原','樱桃花谷','晴空海岸','溪流花园','枫糖小镇','蘑菇森林','冰雪乐园','月光矿洞','星辉城堡'])
    add('接着探索' + island + '吧！');

  const products = new Set(), hints = new Set();
  for (let a = 1; a <= 9; ++a) {
    add('每组 ' + a + ' 个，');
    add(a + ' 组一共几个？');
    for (let b = 1; b <= 9; ++b) {
      products.add(a * b);
      hints.add(Lessons.make(a,b).hint);
    }
  }
  for (const n of products) add('几组能凑到 ' + n + ' 个？');
  for (const n of products) add(String(n), n + '。');
  add('□', '几？');
  for (const hint of hints) add(hint);
  for (const text of machines)
    add(text, text.replaceAll('＋', '加').replace('×', '乘以').replace('＝ ？', '等于几？').replace('＝', '等于'));
  for (const text of bridgeEquations)
    add(text, text.replace('×', '乘以').replace('=', '等于') + '。');

  // 从真实题库拆出每份数量和后半句，同一条录音能用于不同因数和难度。
  const parts = new Set();
  for (let id = 0; id < 12; ++id) {
    for (let n = 1; n <= 9; ++n) {
      for (const difficulty of [0, 1, 2]) {
        const {prompt} = Lessons.make(n,n,'story',id,difficulty);
        const split = prompt.search(/[，。]/);
        parts.add(prompt.slice(0,split));
        parts.add(prompt.slice(split+1));
      }
    }
  }
  for (const text of parts) {
    // 让数字和量词连读，避免把「2 盒」读成停顿很长的「二，盒」。
    const words = text.replace(/\s/g,'').replace(/[1-9]/g, n => '零一两三四五六七八九'[n]);
    add(text, words.endsWith('？') ? words : words + '，');
  }

  // 寻宝关先辨认桃子的摆法，再答应用题。直接复用游戏题面和解说。
  const host = {window:{}};
  for (const file of ['plates.js','kingdom.js'])
    runInNewContext(readFileSync(new URL(file,import.meta.url),'utf8'),host);
  const plates = new Set();
  for (const [a,b] of [[3,4],[4,3],[2,5],[5,2],[3,6],[4,5],[3,2],[5,4]]) {
    for (const multiply of [true,false]) {
      const q = host.window.SproutPlates.make(a,b,multiply);
      plates.add(q.stem + '。');
      plates.add(q.prompt.slice(q.stem.length+1));
      plates.add(q.hint);
      plates.add(q.explain);
    }
  }
  for (const text of plates) add(text, text.replace(/\s/g,'').replace(/(?<!\d)2(?=盘|个)/g,'两'));
  for (const route of host.window.SproutKingdom.routes.slice(0,-1)) add('六六，'+route.title+'过关啦！');
  return lines;
}

// 答对后的小喇叭会重播口诀和完整讲解。算式连读，量词单独录，避免为每种物品重复录制同一道算式。
export function answerLines() {
  const equations = new Set(), units = new Set(), items = new Set(), explanations = new Set();
  for (let a = 1; a <= 9; ++a) for (let b = 1; b <= 9; ++b) {
    const [product, groups] = Lessons.make(a,b,'missing').explain.split('，');
    equations.add(product);
    explanations.add(groups);
    explanations.add(Lessons.make(a,b).explain);
    explanations.add(Lessons.make(a,b,'array').explain);
    for (const level of [0,2]) {
      const [step, fill] = Lessons.make(a,b,'pattern',0,level).explain.split('，');
      explanations.add(step);
      explanations.add(fill);
    }
  }
  for (let id = 0; id < 12; ++id) for (let b = 1; b <= 9; ++b) {
    const [,group,,item] = Lessons.make(1,b,'story',id).explain.split(' ');
    items.add(group);
    items.add(item);
    for (const level of [1,2]) {
      const {explain} = Lessons.make(1,b,'story',id,level);
      for (const [,equation,unit] of explain.matchAll(/([\d +×−=]+)(（.）)/g)) {
        equations.add(equation);
        units.add(unit);
      }
    }
  }
  for (const key of bridgeEquations) equations.delete(key);
  const wins = [
    '四架风车都转起来了！', '两篮加两篮，4 ＋ 4 ＝ 8！',
    '多一块，多 3 颗。灯塔亮啦！', '每块多一颗，四块多 4 颗！', '你用 30 ＋ 6 搭出了六六三十六！',
    '灯塔亮啦！星光会照出首领的第一招。', '五排花开齐啦！12 ＋ 8 ＝ 20。',
    '两人一起分享，10 ＋ 15 ＝ 25！', '五六三十，再添一排，30 ＋ 6 ＝ 36！', '六六星醒啦！',
    '两条路，35 ＋ 21 和 49 ＋ 7 都是 56！', '3 辆矿车都装满了，宝石到站啦！',
    '晚安，星辉城堡！63 − 18 ＝ 45。',
  ];
  const digits = '零一二三四五六七八九';
  const number = n => n < 10 ? digits[n] :
    (n < 20 ? '' : digits[Math.floor(n/10)]) + '十' + (n%10 ? digits[n%10] : '');
  const keys = new Set([...equations,...units,...items,...explanations,...wins]);
  return Array.from(keys, key => {
    const text = key.replace(/[\s（）]/g,'').replace(/[+＋]/g,'加').replace(/−/g,'减')
      .replace(/×/g,'乘以').replace(/[=＝]/g,'等于').replace(/(?<!\d)2(?=个|组|辆)/g,'两').replace(/\d+/g,number);
    const words = /[。！]$/.test(text) ? text : text + (/一共有$|^每次/.test(text) ? '，' : '。');
    return {key, words};
  });
}

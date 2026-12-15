'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../study.js'), 'utf8');
require('../study.js');
const { clean, day } = globalThis.StudyTime;

function make({ start = new Date(2026, 11, 14, 14).getTime(), days = {}, enabled = true, focused = true } = {}) {
  const document = new EventTarget();
  const window = new EventTarget();
  document.hasFocus = () => focused;
  document.hidden = false;
  let timestamp = start, updates = 0, timer, solving = false;
  const solveDays = {};
  const ctx = vm.createContext({
    window, document,
    setInterval(fn, ms) {
      assert.equal(ms, 1000);
      timer = fn;
      return 1;
    },
    clearInterval(id) {
      assert.equal(id, 1);
      timer = null;
    },
  });
  vm.runInContext(source, ctx);
  const clock = ctx.StudyTime.create({
    active: () => enabled, now: () => timestamp, days, changed: () => updates++,
    solving: () => solving, solveDays,
  });
  return {
    clock, days, solveDays,
    set solving(value) { solving = value; },
    get written() { return updates; },
    get total() { return Object.values(days).reduce((sum, n) => sum + n, 0); },
    set active(value) { enabled = value; },
    get interval() { return timer; },
    jump(ms) { timestamp += ms; },
    wait(ms) { timestamp += ms; timer?.(); },
    emit(event) {
      if (event === 'hidden' || event === 'visible') {
        document.hidden = event === 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
      } else if (['focus', 'blur', 'pagehide', 'pageshow'].includes(event)) {
        if (event === 'focus' || event === 'blur') focused = event === 'focus';
        window.dispatchEvent(new Event(event));
      } else document.dispatchEvent(new Event(event));
    },
  };
}

test('按本地日期存整数毫秒，读取旧档时丢弃错误日期或异常时长', () => {
  assert.equal(day(new Date(2026, 0, 2, 0, 0, 1)), '2026-01-02');
  assert.equal(day(new Date(2025, 11, 31, 23, 59, 59, 999).getTime()), '2025-12-31');
  const expected = { '2024-02-29': 1245, '2026-05-03': 0 };
  const raw = {
    ...expected, '2025-02-29': 300, '2026-04-31': 999, '2026-05-32': 1,
    '2026-03-09': 1.25, '2026-03-11': '50', '2026-03-12': -10,
    '2026-03-13': Infinity, '2026-03-14': 86_400_001, '2026-3-7': 12, other: {},
  };
  assert.deepEqual(clean(raw), expected);
  assert.deepEqual(clean(null), {});
  assert.deepEqual(clean([]), {});
  assert.deepEqual(clean(undefined), {});
});

test('按天累计，重复结算不多记，页面重载后继承同一天的时长', () => {
  const s = make({enabled: false});
  s.emit('click');
  s.wait(5000);
  assert.equal(s.written, 0);
  s.active = true;
  s.clock.touch();
  s.wait(1000);
  s.jump(645);
  s.clock.tick();
  s.clock.tick();
  assert.equal(s.written, 2);
  s.jump(250);
  s.clock.destroy();
  assert.equal(s.total, 1895);
  assert.equal(s.interval, null);
  s.emit('keydown'); s.wait(500); s.clock.touch(); s.clock.tick(); s.clock.destroy();
  assert.equal(s.total, 1895);
  const r = make({days: clean(JSON.parse(JSON.stringify(s.days)))});
  r.wait(3105);
  assert.deepEqual(r.days, { '2026-12-14': 5000 });
  r.active = false;
  r.wait(8000);
  assert.equal(r.total, 5000);
});

test('跨本地午夜分配时长，跨年时两天都保留', () => {
  const s = make({ start: new Date(2026, 11, 31, 23, 59, 59, 600).getTime() });
  s.wait(1000);
  assert.deepEqual(s.days, { '2026-12-31': 400, '2027-01-01': 600 });
  assert.equal(s.written, 1);
  s.wait(600);
  assert.equal(s.days['2027-01-01'], 1200);
});

test('赶路时间不能混进解题，两个计时跨午夜分段且共用空闲截止点', () => {
  const s = make({start: new Date(2026, 11, 31, 23, 59, 55).getTime()});
  s.wait(3250);
  s.jump(750);
  s.solving = true;
  s.clock.touch();
  s.wait(3000);
  assert.deepEqual(s.days, {'2026-12-31':5000,'2027-01-01':2000});
  assert.deepEqual(s.solveDays, {'2026-12-31':1000,'2027-01-01':2000});
  s.wait(60000);
  s.wait(5000);
  assert.equal(s.solveDays['2027-01-01'],59000);
  s.clock.touch(); s.wait(700);
  s.clock.pause(); s.wait(6000);
  assert.equal(s.solveDays['2027-01-01'],59700);
  assert.deepEqual(StudyTime.cleanSolving(s.solveDays,s.days),s.solveDays);
  assert.deepEqual(StudyTime.cleanSolving(undefined,s.days),{});
  assert.deepEqual(StudyTime.cleanSolving({'2027-01-01':59701,'2027-01-02':1},s.days),{});
});

test('空闲 60 秒停计，点击、鼠标、触摸、键盘和游戏主动触发可恢复', () => {
  const s = make();
  s.wait(59_500);
  s.wait(1000);
  s.wait(10_000);
  assert.equal(s.total, 60_000);
  s.jump(2500);
  for (const event of ['click', 'pointerdown', 'touchstart', 'mousedown', 'keydown', 'wheel']) {
    const baseline = s.total;
    s.emit(event);
    assert.equal(s.total, baseline);
    s.wait(1234);
    assert.equal(s.total, baseline + 1234);
    s.clock.pause();
    s.wait(3456);
    assert.equal(s.total, baseline + 1234);
  }
  s.clock.touch(); s.wait(1000);
  assert.equal(s.total, 60_000 + 6 * 1234 + 1000);
});

test('失焦、隐藏和离开页面立即结算，在后台点击也不计入，切回恢复', () => {
  const s = make({focused: false});
  s.wait(1000); s.emit('keydown'); s.wait(2000);
  assert.equal(s.total, 0);
  for (const [leave, enter] of [['blur', 'focus'], ['hidden', 'visible'], ['pagehide', 'pageshow']]) {
    s.emit('focus');
    const baseline = s.total;
    s.jump(510); s.emit(leave);
    assert.equal(s.total, baseline + 510);
    s.wait(8000); s.clock.touch(); s.wait(15_000);
    assert.equal(s.total, baseline + 510);
    s.emit(enter); s.wait(400);
    assert.equal(s.total, baseline + 910);
  }
  s.clock.pause(); s.emit('blur'); s.emit('focus'); s.wait(2000);
  assert.equal(s.total, 3 * 910);
  s.clock.touch(); s.wait(120);
  assert.equal(s.total, 3 * 910 + 120);
});

test('长时间休眠和系统校时不额外增加时长，恢复活动后可继续', () => {
  const s = make();
  s.wait(1000);
  s.wait(2 * 3600_000);
  s.wait(-3600_000);
  s.wait(1000);
  assert.equal(s.total, 1000);
  s.clock.touch();
  s.wait(1000);
  assert.equal(s.total, 2000);
});

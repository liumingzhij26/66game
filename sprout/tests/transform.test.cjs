// node --test sprout/tests/transform.test.cjs
// Test the renderer as a pure view of the physics, including a browser that blocks local pixel reads.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');

function setup() {
  let depth = 0,
    reads = 0;
  const gradient = { addColorStop() {} };
  const output = [];
  const ctx = new Proxy(
    {
      globalAlpha: 1,
      save() {
        depth++;
      },
      restore() {
        assert.ok(depth > 0);
        depth--;
      },
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      getTransform: () => ({ a: 1 }),
      getImageData() {
        reads++;
        throw new Error('unavailable');
      },
      drawImage(image, ...args) {
        output.push(['image', image.key, ...args]);
      },
    },
    {
      get(target, name) {
        if (name in target) return target[name];
        return (...args) => {
          assert.ok(
            args.every((a) => typeof a !== 'number' || Number.isFinite(a)),
            name,
          );
          output.push([name, ...args]);
        };
      },
    },
  );
  const host = {
    window: {},
    document: { createElement: () => ({ key: 'dyed', getContext: () => ctx }) },
  };
  for (const file of ['../transform.js', '../motion.js']) {
    vm.runInNewContext(readFileSync(require.resolve(file), 'utf8'), host);
  }
  const art = Object.fromEntries(
    ['idle', 'jump', 'fly', 'run', ...host.window.SproutMotion.assets].map((key) => [
      key,
      { key, width: 286, height: 410 },
    ]),
  );
  const frame = (options = {}, changes = {}) => {
    output.length = 0;
    const hero = Object.freeze({
      dir: 1,
      x: 130,
      y: 505,
      on: true,
      stride: 0,
      dx: 0,
      dy: 0,
      bounce: 0,
      ...changes,
    });
    host.window.SproutMotion.draw(ctx, art, hero, { kid: true, time: 0, ...options });
    assert.equal(depth, 0);
    assert.ok(output.some(([op]) => op === 'image'));
    return output.slice();
  };
  return { frame, reads: () => reads };
}

test('七种变身和三种秘境头饰适配多帧跑跳、待机、小芽与自定义形象', () => {
  const { frame } = setup();
  for (const form of ['', 'fire', 'ice', 'thunder', 'angel', 'knight', 'rainbow', 'super']) {
    for (const hat of ['', 'ring', 'cap', 'crown']) {
      const opts = { form, hat };
      for (const stride of [0, 0.75, 1.23, 1.99, 2.65, 3.13]) frame(opts, { dx: 310, stride });
      frame(opts, { idle: 7 });
      frame(opts, { idle: 15 });
      frame(opts, { on: false, dy: -354 });
      for (const cheerAge of [0, .11, .27, .56]) frame({ ...opts, cheering: true, cheerAge });
      frame({ ...opts, hurt: 1 });
      frame({ ...opts, attack: 1 });
      frame({ ...opts, kid: false });
      frame({ ...opts, kid: false, custom: { key: 'avatar', width: 120, height: 160 } });
    }
  }
});
test('减少动效后静止形象不随时间改变，绘制使用缓存且不改写物理状态', () => {
  const { frame, reads } = setup();
  const options = { form: 'super', reduced: true };
  frame(options); // Warm up the dyed cel before comparing draw calls.
  assert.deepEqual(frame(options), frame({ ...options, time: 15 }, { idle: 15 }));
  assert.equal(reads(), 1);
  assert.notDeepEqual(frame({ form: 'super' }), frame({ form: 'super', time: 1.1 }));
  assert.equal(reads(), 1);
});

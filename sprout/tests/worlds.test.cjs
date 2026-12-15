// node --test sprout/tests/worlds.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require.resolve('../worlds.js'), 'utf8');
function scene(options) {
  const surfaces = [];
  const commands = [];
  function context(keepTrace = false) {
    const stack = [];
    const ctx = {
      globalAlpha: 1,
      save() {
        stack.push(this.globalAlpha);
      },
      restore() {
        assert.ok(stack.length > 0);
        this.globalAlpha = stack.pop();
      },
      drawImage(texture, ...values) {
        if (keepTrace) commands.push([texture.id, ...values]);
        assert.ok(values.every(Number.isFinite));
        assert.ok(values[2] > 0 && values[3] > 0);
      },
      ellipse(x, y, rx, ry, angle) {
        assert.ok([x, y, rx, ry, angle].every(Number.isFinite));
        assert.ok(rx >= 0 && ry >= 0);
        if (keepTrace) commands.push(['ellipse', x, y, rx, ry, angle]);
      },
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    };
    return new Proxy(ctx, { get: (target, k) => target[k] ?? (() => {}) });
  }
  const host = {
    window: {},
    Path2D: class {},
    document: {
      createElement(tag) {
        assert.equal(tag, 'canvas');
        const image = { id: surfaces.length, getContext: () => context() };
        surfaces.push(image);
        return image;
      },
    },
  };
  vm.runInNewContext(source, host);
  const { sky, create } = host.window.SproutWorlds;
  const ctx = context(true);
  const world = create({ ctx, art: { isle: { id: 'island' } }, ...options });
  function draw(time, camera, w = 1558, h = 720) {
    commands.length = 0;
    world.back(time, camera, w, h, 0.6 * (h - 720));
    world.front(time, camera, w, h, 0.6 * (h - 720));
    assert.equal(ctx.globalAlpha, 1);
    assert.equal(commands.filter((row) => row[0] === 'island').length, 1);
    return commands.slice();
  }
  return { sky, draw, surfaces, world };
}
test('27 关及首领使用有效底图，横竖屏不拉长地标，复用并释放离屏缓存', () => {
  for (let island = 1; island <= 9; island++)
    for (let stage = 1; stage <= 3; stage++)
      for (const arena of [true, false]) {
        const { draw, surfaces, world, sky } = scene({ island, stage, arena });
        assert.ok(['night', 'dusk', 'field'].includes(sky(island, stage, arena)));
        const a = draw(0, -331);
        // 先让偶尔出现的鲸鱼、闪电等景物经历整个周期。
        for (let i = 1; i < 11; i++) draw(i * 0.77, 184 * i);
        const allocated = surfaces.length;
        assert.ok(allocated > 0);
        const b = draw(1.45, -331);
        assert.notDeepEqual(a, b);
        const c = draw(8.1, 6442, arena ? 804 : 550, arena ? 1740 : 1191).find((r) => r[0] === 'island');
        assert.equal(c[3], c[4]);
        assert.equal(surfaces.length, allocated);
        world.destroy();
        assert.ok(surfaces.every((img) => img.width === 0 && img.height === 0));
      }
});
test('减少动态效果时，时间推移不会让天空和前景继续飘动', () => {
  for (let island = 1; island <= 9; island++) {
    const { draw } = scene({ island, stage: 3, arena: false, reduced: true });
    assert.deepEqual(draw(0, 341), draw(39, 341));
  }
});

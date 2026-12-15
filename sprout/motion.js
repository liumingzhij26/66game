// Motion is a view of the live physics. No timers survive a pause, retry or costume change.
(() => {
  'use strict';

  const { abs, sin, PI, max, min } = Math;
  // Hip centre, sole height and scale for each cel. The cape and outstretched
  // hands change the bounding box, so centering by image width would jitter.
  const cels = {
    actstep1: [197, 407, 0.338],
    actstep2: [188, 402, 0.335],
    actstep3: [183, 407, 0.342],
    actstep4: [188, 393, 0.352],
    actstep5: [174, 406, 0.336],
    actstep6: [184, 405, 0.342],
    actland: [189, 362, 0.328],
    actcast: [197, 404, 0.348],
    actouch: [198, 406, 0.344],
    idle: [188, 448, 0.341],
    jump: [213, 446, 0.328],
    fly: [214, 448, 0.317],
  };
  const assets = Object.keys(cels).filter((key) => key.startsWith('act'));
  const steps = ['actstep1', 'actstep2', 'actstep3', 'actstep4', 'actstep5', 'actstep6'];
  const impulse = [5, 10, 7, 12, 8];
  const unit = (n) => max(0, min(n, 1));

  function draw(ctx, art, p, options) {
    const { time, reduced, custom, kid, wing, attack = 0, hurt = 0, gear = 0, fall = 0 } = options;
    const boy = kid && !custom && art.actstep1;
    const moving = p.on && abs(p.dx) > 25;
    const speed = unit(abs(p.dx) / 335);
    // One complete cycle covers 168 world units. A slow walk therefore
    // advances the feet less often, without changing the physics clock.
    const cycle = (p.stride / (0.021 * 84)) % 2;
    const phase = cycle % 1;
    const stretch = phase < 0.32;
    const support = !stretch && phase < 0.68;
    const runPose = steps[(cycle >= 1 ? 3 : 0) + (stretch ? 0 : support ? 1 : 2)];
    const gliding = p.flying || (wing && p.dy > 0);
    let pose = 'idle',
      x = 0,
      y = 0,
      angle = 0;

    if (fall > 0) {
      pose = boy ? 'actouch' : 'jump';
      if (!reduced) {
        // The field supplies the actual drop over a cliff. On a hit, add a
        // short ballistic tumble solely to the drawn character.
        if (p.y < 640) {
          x = -39 * fall;
          y = -266 * fall + 381 * fall * fall;
        }
        angle = -fall * 0.73;
      }
    } else if (hurt > 0.28) {
      pose = boy ? 'actouch' : 'jump';
      if (!reduced) {
        const recoil = sin(PI * unit((1 - hurt) / 0.72));
        x = -11 * recoil;
        y = -13 * recoil;
        angle = -0.1 * recoil;
      }
    } else if (attack > (moving ? 0.54 : 0.18)) {
      // Air casts keep their jump momentum. A short follow-through on
      // the ground makes room for the running feet between rapid casts.
      pose = boy ? 'actcast' : 'run';
      if (!reduced) {
        const release = sin(PI * unit((1 - attack) / (moving ? 0.46 : 0.82)));
        x = (impulse[gear] || 5) * release;
        y = moving ? -6 * release : 0;
        angle = p.on ? -0.027 * release : -0.11 + unit((p.dy + 500) / 1000) * 0.22;
      }
    } else if (!p.on) {
      pose = gliding ? 'fly' : 'jump';
      if (!reduced) {
        // A moving jump pushes off on the trailing foot, tucks at the
        // apex, then reaches for the ledge. Gliding keeps both arms open.
        if (boy && !gliding && speed > 0.25) {
          if (p.dy < -515 && p.jumps === 1) pose = cycle < 1 ? 'actstep3' : 'actstep6';
          if (p.dy > 355) pose = cycle < 1 ? 'actstep4' : 'actstep1';
        }
        angle = gliding ? sin(time * 5) * 0.045 : 0.09 * (unit((p.dy + 624) / 1248) * 2 - 1);
      }
    } else if (!reduced && p.bounce > 0.6 && boy) {
      pose = 'actland';
    } else if (moving) {
      pose = boy ? runPose : support && !reduced ? 'idle' : 'run';
      if (!reduced) {
        // Short unsupported flight between contacts. The planted boot
        // rolls back a little relative to the hips as the body passes it.
        const air = max(0, 1 - min(phase, 1 - phase) / 0.34);
        y = -(boy ? 12 : 15) * speed * air * (2 - air);
        x = support ? (0.5 - phase) * 17 * speed : 0;
        angle = support ? 0.017 * speed : 0;
      }
    } else if (!reduced) {
      if (boy && p.bounce > 0.25) pose = 'actstep2';
      else angle = sin(time * 2.7) * 0.012;
    }

    const sprite = custom || art[pose];
    let width, height, left, top;
    if (boy) {
      const [hip, sole, scale] = cels[pose];
      width = sprite.width * scale;
      height = sprite.height * scale;
      left = -hip * scale;
      top = -sole * scale;
    } else {
      height = custom ? 143 * min(1, sprite.height / sprite.width) : pose === 'fly' ? 135 : 149;
      width = (sprite.width * height) / sprite.height;
      left = -width * (custom ? 0.5 : pose === 'idle' ? 0.68 : 0.61);
      top = -height + (custom ? 0 : 4);
    }

    ctx.save();
    if (fall > 0) ctx.globalAlpha *= 1 - unit((fall - 0.43) / 0.57);
    ctx.translate(p.x + p.dir * x, p.y + y);
    ctx.scale(p.dir, 1);
    if (angle) ctx.rotate(angle);
    if (window.SproutTransform)
      window.SproutTransform.draw(ctx, { art, sprite, left, top, width, height, pose, boy: !!boy, p, ...options });
    else ctx.drawImage(sprite, left, top, width, height);
    ctx.restore();
  }

  window.SproutMotion = { assets, draw };
})();

# 六六的动作原画

用内置 imagegen 生成透明九宫格，参考图为 `assets/kididle.webp` 和 `assets/kidrun.webp`。切分后保留透明通道，用 cwebp 输出游戏用图。

- 跑步六帧位于 `assets/actstep1.webp` 至 `assets/actstep6.webp`。
- 落地、施法、撞击分别位于 `assets/actland.webp`、`assets/actcast.webp` 和 `assets/actouch.webp`。

## 生成提示词

Use case: identity-preserve, original fantasy game sprite sheet.
Use both supplied images as references for the SAME original illustrated child hero. Draw a production-quality square 3×3 sprite sheet of EXACTLY NINE different isolated full-body animation cels of this same boy. Precisely 3 columns, 3 rows of equal-size invisible square cells, one pose centered in each cell, reading left to right. NO lines or boxes, no title, no text, no numbers. Leave completely clear gutters and margins, each pose entirely contained in its own cell, no touching. Transparent alpha background. No shadows on the ground, no particles, no effects, no items in hands. Keep the same right-facing three-quarter side view throughout, all eyes looking RIGHT and cape billowing back towards LEFT. Show every shoe and entire cape and hair.
Preserve exactly the reference character's large brown eyes, spiky short black hair with warm highlights, light-blue rolled sleeves, burgundy plaid tie, star brooch, emerald teal cape with gold edge, brown shoulder satchel, short dark trousers, brown ankle boots. Maintain chibi size with large head about 43% of height. Maintain warm clean outlines, glossy eyes, vibrant hand-painted shading and finished detailed rendering throughout. Keep face shape and head size IDENTICAL across all 9 frames. Each cell almost filled with the boy and no other art.
The first two rows are SIX key frames of a side-scrolling run cycle to the right. Natural opposing arm and leg swings. Keep head and torso shape consistent. Must clearly vary positions of legs and alternate which leg leads between rows. Each of the following is a separate cell:
Top left: Running with camera-side leg extending forward, far leg stretched behind, opposite arm thrust forward like the second reference.
Top middle: Down pose, weight on near boot planted directly below hips, both knees bent, far foot kicking up behind him, elbows bent by sides.
Top right: Up pose, far knee now lifted high in front of chest, near leg stretches back diagonally, near fist raised in front.
Middle left: opposite long stride, far leg extended forward, near boot behind him, near arm swings forward.
Middle center: passing pose with BOTH feet directly under torso, far boot planted, near knee flexing, both hands close.
Middle right: near knee high out front, far leg stretched down and behind. Near arm swinging back.
Bottom row is three unique special actions.
Bottom left: deep crouched landing after a big jump, knees tightly bent, both boots on ground, one hand braced low close to ground.
Bottom middle: powerful MAGIC CAST to the RIGHT. Feet apart on ground, lunging slightly forward, one arm outstretched towards right with OPEN palm out to project a spell, opposite hand at waist. Cheerful determined face. Empty hand. No magic graphics.
Bottom right: comical surprised recoil pose from a bump, body leans back, eyes squeezed shut and mouth makes small O, arms flung out, one foot raised. Cute, completely unharmed.
All nine are fully visible and centered on the same true transparent background.

// 월하검 — 배경(시차·세로 시차)과 맵 짓기: 땅·들보·금 간 벽·보물상자·가시·불구멍·산신각·안내 글
import { Phaser, BASE_H, FLOOR, V, rnd, T, overlap, hud } from './core.js';
import { SAVE, writeSave } from './save.js';

/* ---------------- 배경 ---------------- */
// 배경 물체는 월드에 두고, 카메라가 위로 올라간 만큼(dy) 1-sy 비율로 따라 올려서 세로 시차를 만든다.
export function buildBackdrop(sc, st) {
  const L = sc.bg = { tiles: [], par: [] };
  const P = (o, sy) => { L.par.push([o, o.y, sy]); return o; };
  L.sky = P(sc.add.image(0, BASE_H + 40, st.sky || 'sky_night').setOrigin(0, 1).setScrollFactor(0, 1).setDepth(-100), 0.04);
  L.skyRed = P(sc.add.image(0, BASE_H + 40, 'sky_red').setOrigin(0, 1).setScrollFactor(0, 1).setDepth(-99).setAlpha(0), 0.04);
  L.stars = P(sc.add.image(0, BASE_H - 150, 'stars').setOrigin(0, 1).setScrollFactor(0, 1).setDepth(-98).setAlpha(0.9), 0.06);
  const mx = st.moon ? st.moon[0] : 0.72, my = st.moon ? st.moon[1] : 62, ms = st.moon ? st.moon[2] : 1;
  L.halo = P(sc.add.image(0, my, 'halo').setScrollFactor(0, 1).setDepth(-97).setBlendMode('ADD').setScale(ms).setAlpha(0.8), 0.08);
  L.moon = P(sc.add.image(0, my, 'moon').setScrollFactor(0, 1).setDepth(-96).setScale(ms), 0.08);
  L.moonRed = P(sc.add.image(0, my, 'moon_red').setScrollFactor(0, 1).setDepth(-95).setScale(ms).setAlpha(0), 0.08);
  L.moonFx = mx;
  const ts = (key, y, h, d, f, a, sy) => { const o = sc.add.tileSprite(0, y, 512, h, key).setOrigin(0, 0).setScrollFactor(0, 1).setDepth(d).setAlpha(a); L.tiles.push([o, f]); P(o, sy); return o; };
  L.cl1 = ts('clouds', 4, 110, -97.5, 0.04, 0.85, 0.12);
  L.cl1r = ts('clouds_red', 4, 110, -97.4, 0.04, 0, 0.12);
  L.mtf = ts('mtn_far', 58, 140, -90, 0.08, 1, 0.2);
  L.mtn = ts('mtn_near', 92, 110, -86, 0.14, 1, 0.3);
  L.cl2 = ts('clouds2', 96, 80, -84, 0.2, 0.4, 0.35);
  L.mist1 = ts('mist', 150, 48, -80, 0.22, 0.9, 0.4);
  for (const [k, x, y] of st.far || []) P(sc.add.image(x, y || 178, 'props', k).setOrigin(0.5, 1).setScrollFactor(0.3, 1).setDepth(-78), 0.45);
  L.mist2 = ts('mist', 162, 48, -70, 0.42, 0.8, 0.55);
  for (const [k, x, y, fl] of st.mid || []) P(sc.add.image(x, y || 190, 'props', k).setOrigin(0.5, 1).setScrollFactor(0.55, 1).setDepth(-60).setFlipX(!!fl).setTint(0x9890c8), 0.7);
  L.mist3 = ts('mist', 172, 48, -55, 0.7, 0.55, 0.8);
  for (const [k, x, y, fl] of st.back || []) {
    const im = sc.add.image(x, y || FLOOR, 'props', k).setOrigin(0.5, 1).setDepth(-30).setFlipX(!!fl);
    if (k !== 'near_lantern') im.setTint(k === 'near_tree' ? 0x7a70a8 : 0xb0a8d8);
    else { const g = sc.add.image(x, (y || FLOOR) - 14, 'glow').setBlendMode('ADD').setTint(0xffa040).setDepth(-29).setAlpha(0.55); sc.tweens.add({ targets: g, alpha: 0.3, duration: rnd(300, 600), yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3] }); }
  }
  L.petals = sc.add.particles(0, 0, 'px', { frame: 'petal', x: { min: -20, max: 520 }, y: -8, lifespan: 9000, speedX: { min: -24, max: -8 }, speedY: { min: 10, max: 22 }, rotate: { min: 0, max: 360 }, frequency: st.petals || 380, alpha: { start: 1, end: 0.4 } }).setScrollFactor(0, 0).setDepth(55);
  L.update = (sc2, t) => {
    const cam = sc2.cameras.main, dy = cam.scrollY - (BASE_H - V.H);
    L.moon.x = L.moonRed.x = L.halo.x = V.W * L.moonFx - cam.scrollX * 0.02;
    for (const [o, f] of L.tiles) o.width = V.W + 4, o.tilePositionX = cam.scrollX * f + (o === L.cl1 || o === L.cl1r ? t * 0.004 : o === L.cl2 ? t * 0.009 : o.texture.key.startsWith('mist') ? t * 0.006 : 0);
    for (const [o, y0, sy] of L.par) o.y = y0 + dy * (1 - sy);
  };
  return L;
}

/* ---------------- 맵 ---------------- */
export function buildLevel(sc) {
  const st = sc.st, si = sc.si;
  sc.solids = []; sc.beams = []; sc.cracks = []; sc.chests = []; sc.hazards = []; sc.shrines = []; sc.vents = [];
  const edges = [...st.solids, ...(st.cracks || [])];
  const touches = (ex, y, h) => edges.some(([sx, sy, sw, sh]) => (Math.abs(sx - ex) < 3 || Math.abs(sx + sw - ex) < 3) && sy < y + h && sy + sh > y);
  const block = (x, y, w, h) => {
    const z = sc.add.zone(x + w / 2, y + h / 2, w, h); sc.physics.add.existing(z, true); sc.solids.push(z);
    const g = [];
    if (w <= 40 && h >= 40) {                       // 벽: 붉은 기둥 + 회벽 + 단청
      const key = `twall_${w}_${h}`; if (!sc.textures.exists(key)) sc.textures.addCanvas(key, sc.genWall(w, h));
      g.push(sc.add.image(x, y, key).setOrigin(0, 0).setDepth(6));
    } else if (y + h < FLOOR) {                     // 떠 있는 길: 기와 지붕 + 들린 처마
      g.push(sc.add.tileSprite(x, y - 1, w, 16, 'roof').setOrigin(0, 0).setTilePosition(x, 0).setDepth(6));
      if (!touches(x, y, h)) g.push(sc.add.image(x - 12, y - 9, 'eave_l').setOrigin(0, 0).setDepth(6));
      if (!touches(x + w, y, h)) g.push(sc.add.image(x + w - 2, y - 9, 'eave_r').setOrigin(0, 0).setDepth(6));
      if (h > 16) g.push(sc.add.rectangle(x + 2, y + 15, w - 4, h - 15, 0x0c0a16).setOrigin(0, 0).setDepth(5));
    } else {                                        // 땅: 돌바닥
      const dh = h + 40;
      g.push(sc.add.tileSprite(x, y, w, dh, 'ground').setOrigin(0, 0).setTilePosition(x, y - FLOOR).setDepth(5),
        sc.add.tileSprite(x, y - 1, w, 6, 'lip').setOrigin(0, 0).setTilePosition(x, 0).setDepth(6),
        sc.add.rectangle(x, y, 2, dh, 0x0a0816).setOrigin(0, 0).setDepth(6), sc.add.rectangle(x + w - 2, y, 2, dh, 0x0a0816).setOrigin(0, 0).setDepth(6));
    }
    z.gfx = g; return z;
  };
  for (const [x, y, w, h] of st.solids) block(x, y, w, h);
  for (const [x, y, w, nop] of st.beams || []) {
    const z = sc.add.zone(x + w / 2, y + 3, w, 6); sc.physics.add.existing(z, true);
    z.body.checkCollision.down = false; z.body.checkCollision.left = false; z.body.checkCollision.right = false; sc.beams.push(z);
    sc.add.tileSprite(x, y, w, 9, 'beam').setOrigin(0, 0).setTilePosition(x, 0).setDepth(6);
    if (!nop) { const bot = st.solids.reduce((b, [sx, sy, sw]) => (x + 6 > sx && x + 6 < sx + sw && sy > y) ? Math.min(b, sy) : b, FLOOR + 40);
      sc.add.rectangle(x + 4, y + 9, 3, bot - y - 9, 0x3a0c18).setOrigin(0, 0).setDepth(4); sc.add.rectangle(x + w - 7, y + 9, 3, bot - y - 9, 0x3a0c18).setOrigin(0, 0).setDepth(4); }
  }
  // 금 간 벽: 세 번 베면 무너진다
  for (const [x, y, w, h] of st.cracks || []) {
    const z = sc.add.zone(x + w / 2, y + h / 2, w, h); sc.physics.add.existing(z, true); sc.solids.push(z);
    const key = `crack_${w}_${h}`; if (!sc.textures.exists(key)) sc.textures.addCanvas(key, sc.genCrack(w, h));
    z.img = sc.add.image(x, y, key).setOrigin(0, 0).setDepth(7); z.hp = 3; z.crack = true; sc.cracks.push(z);
  }
  // 보물상자 (한 번 열면 저장)
  (st.chests || []).forEach(([x, y, rw], i) => {
    const id = `s${si}c${i}`, open = SAVE.opened && SAVE.opened.includes(id);
    const s = sc.add.sprite(x, y || FLOOR, 'chest', open ? 1 : 0).setOrigin(0.5, 1).setDepth(9);
    const c = { s, id, rw, open, x, y: y || FLOOR, glow: null };
    if (!open) { c.glow = sc.add.image(x, (y || FLOOR) - 8, 'glow').setBlendMode('ADD').setTint(0xffd27a).setScale(0.6).setDepth(8).setAlpha(0.5); sc.tweens.add({ targets: c.glow, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 }); }
    sc.chests.push(c);
  });
  // 가시 (닿으면 피해 + 마지막 안전한 곳으로)
  for (const [x, w, y] of st.spikes || []) {
    const yy = y || FLOOR; sc.add.tileSprite(x, yy - 11, w, 12, 'spikes').setOrigin(0, 0).setDepth(7);
    sc.hazards.push({ x: x + 2, y: yy - 8, w: w - 4, h: 8 });
  }
  // 불구멍: 주기적으로 여우불 기둥이 솟는다
  for (const [x, per, off, y] of st.vents || []) {
    const yy = y || FLOOR; sc.add.image(x, yy - 1, 'vent').setOrigin(0.5, 0).setDepth(7);
    sc.vents.push({ x, y: yy, per: per || 2.4, t: off || 0, state: 0 });
  }
  // 산신각: 위로 눌러 기도 = 상점 + 회복 + 되살아날 곳
  for (const [x, y] of st.shrines || []) {
    const yy = y || FLOOR;
    const im = sc.add.image(x, yy, 'props', 'mid_shrine').setOrigin(0.5, 1).setDepth(-20).setScale(0.62).clearTint();
    const g = sc.add.image(x, yy - 22, 'glow').setBlendMode('ADD').setTint(0x7cf0d8).setScale(1.1).setDepth(-19).setAlpha(0.45);
    sc.tweens.add({ targets: g, alpha: 0.2, scale: 0.9, duration: 1200, yoyo: true, repeat: -1 });
    sc.shrines.push({ x, y: yy, im });
  }
  // 안내 글
  // 안내 부적: 말뚝에 붙은 부적. 가까이 가면 화면 아래에 글이 뜬다
  sc.signs = [];
  for (const [x, , k] of st.signs || []) {
    const yy = FLOOR;
    sc.add.rectangle(x, yy, 3, 22, 0x2a1c18).setOrigin(0.5, 1).setDepth(-9);
    sc.add.rectangle(x, yy - 21, 9, 2, 0x3a2820).setOrigin(0.5, 0.5).setDepth(-9);
    const t = sc.add.sprite(x, yy - 20, 'tal').play('tal').setOrigin(0.5, 0).setScale(0.55).setDepth(-8);
    t.anims.setProgress(Math.random());
    const g = sc.add.image(x, yy - 14, 'glow').setBlendMode('ADD').setTint(0xffd27a).setScale(0.35).setAlpha(0.35).setDepth(-9);
    sc.signs.push({ x, k, g });
  }
  sc.hintNow = null;
  // 낭떠러지 아래 어둠
  sc.add.rectangle(0, FLOOR + 30, st.width, 200, 0x05040c).setOrigin(0, 0).setDepth(3);
}

export function updateWorld(sc, dt) {
  const p = sc.player, pr = p.hurtbox();
  for (const h of sc.hazards) if (!p.dead && overlap(h, pr)) p.fallBack(12);
  for (const v of sc.vents) {
    v.t += dt; const ph = v.t % v.per;
    if (ph > v.per - 0.7 && v.state === 0) { v.state = 1; v.warn = sc.add.image(v.x, v.y - 2, 'warn').setDepth(8).setTint(0xff6040); sc.tweens.add({ targets: v.warn, alpha: 0.3, duration: 90, yoyo: true, repeat: -1 }); sc.pEmber.explode(4, v.x, v.y - 2); }
    if (ph < v.per - 0.7 && v.state === 1) {
      v.state = 0; v.warn && v.warn.destroy();
      const pl = sc.add.sprite(v.x, v.y + 2, 'pillar').setOrigin(0.5, 1).setDepth(43).setBlendMode('ADD').play('pillar').setTint(0xff7a4a).setScale(0.7, 0.42);
      sc.tweens.add({ targets: pl, alpha: 0, delay: 420, duration: 200, onComplete: () => pl.destroy() });
      sc.addHitbox({ rect: { x: v.x - 8, y: v.y - 100, w: 16, h: 100 }, dmg: 14, ttl: 0.55, hostile: true, hit: new Set() });
      if (Math.abs(p.spr.x - v.x) < 220) sc.sfx.fire();
    }
  }
  // 산신각 근처: 글 보이기, 위로 누르면 기도
  let hint = null;
  for (const s of sc.shrines) {
    const near = Math.abs(p.spr.x - s.x) < 26 && Math.abs(p.spr.y - s.y) < 30 && !p.dead;
    if (near) hint = T.pray;
    if (near && sc.inputPressedUp() && p.onGround && p.state === 'move') sc.pray(s);
  }
  for (const s of sc.signs) {
    const near = Math.abs(p.spr.x - s.x) < 70 && p.spr.y > FLOOR - 70;
    s.g.setAlpha(near ? 0.7 : 0.35);
    if (near && !hint) hint = T[s.k] || s.k;
  }
  if (hint !== sc.hintNow) { sc.hintNow = hint; hud.hint(hint); }
}

// 베기·되받아친 탄이 금 간 벽·상자에 닿았는지
export function hitProps(sc, r, dmg) {
  let any = false;
  for (const z of sc.cracks) {
    if (z.broken) continue;
    const b = { x: z.x - z.width / 2, y: z.y - z.height / 2, w: z.width, h: z.height };
    if (!overlap(r, b)) continue;
    any = true; z.hp--; sc.shake(90, 2); sc.sfx.hit(false);
    sc.tweens.add({ targets: z.img, x: z.img.x + 2, duration: 40, yoyo: true, repeat: 2 });
    for (let i = 0; i < 8; i++) sc.pDot.explode(1, b.x + rnd(0, b.w), b.y + rnd(0, b.h));
    if (z.hp <= 0) {
      z.broken = true; sc.solids.splice(sc.solids.indexOf(z), 1); z.body.enable = false;
      sc.sfx.crumble(); sc.shake(260, 3); sc.freeze(80);
      for (let i = 0; i < 14; i++) { const d = sc.add.rectangle(b.x + rnd(0, b.w), b.y + rnd(0, b.h), rnd(2, 5), rnd(2, 5), 0x3c3462).setDepth(30);
        sc.tweens.add({ targets: d, y: FLOOR + 4, x: d.x + rnd(-30, 30), angle: rnd(-200, 200), alpha: 0, duration: rnd(500, 900), ease: 'Quad.easeIn', onComplete: () => d.destroy() }); }
      z.img.destroy(); sc.banner('', '숨은 길이 열렸다');
    }
  }
  for (const c of sc.chests) {
    if (c.open || !overlap(r, { x: c.x - 11, y: c.y - 18, w: 22, h: 18 })) continue;
    any = true; sc.openChest(c);
  }
  return any;
}
export { writeSave };

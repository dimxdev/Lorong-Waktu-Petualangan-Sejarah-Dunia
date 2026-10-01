// Lorong Waktu: a small history platformer on a 960x540 canvas.
// Level data lives in levels.js, sound effects in audio.js.

(() => {
  'use strict';

  const W = 960;
  const H = 540;
  const GRAV = 2300;
  const RUN = 280;
  const JUMP_V = 830; // about 150 px of jump height when the key is held
  const MAX_FALL = 1100;
  const START_LIVES = 3;
  const GATE_W = 76;
  const GATE_H = 132;

  const ASSETS = {
    player: 'assets/player.png',
    item_ankh: 'assets/item_ankh.png',
    item_laurel: 'assets/item_laurel.png',
    item_scroll: 'assets/item_scroll.png',
    enemy_scarab: 'assets/enemy_scarab.png',
    enemy_goose: 'assets/enemy_goose.png',
    enemy_rat: 'assets/enemy_rat.png',
    bg_egypt: 'assets/bg_egypt.jpg',
    bg_rome: 'assets/bg_rome.jpg',
    bg_medieval: 'assets/bg_medieval.jpg',
  };

  // enemy sprites face left; h is the drawn height in px
  const ENEMY_DEFS = {
    scarab: { sprite: 'enemy_scarab', h: 56, speed: 70, hop: 2, freq: 10 },
    goose: { sprite: 'enemy_goose', h: 74, speed: 95, hop: 8, freq: 6 },
    rat: { sprite: 'enemy_rat', h: 52, speed: 115, hop: 3, freq: 14 },
  };

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage');
  const overlay = document.getElementById('overlay');
  const muteBtn = document.getElementById('mute');

  const IMG = {};
  const keys = { left: false, right: false, jump: false, jumpPressed: false };

  // loading | title | playing | fact | quiz | clear | over | win | paused
  let mode = 'loading';
  let scale = 1;
  let li = 0;
  let L = LEVELS[0];
  let platforms = [];
  let solids = [];
  let player = null;
  let enemies = [];
  let items = [];
  let checkpoints = [];
  let gate = { x: 0 };
  let particles = [];
  let floaters = [];
  let collected = [];
  let journal = [];
  let journalAtStart = 0;
  let quiz = null;
  let score = 0;
  let levelStartScore = 0;
  let lives = START_LIVES;
  let best = loadBest();
  let time = 0;
  let banner = 0;
  let shakeT = 0;
  let gateLock = 0;
  const cam = { x: 0 };

  // ---------- helpers ----------
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function loadBest() {
    try { return Number(localStorage.getItem('lorong-waktu-best')) || 0; } catch (e) { return 0; }
  }

  function saveBest() {
    try { localStorage.setItem('lorong-waktu-best', String(best)); } catch (e) { /* storage blocked */ }
  }

  function loadAssets() {
    return Promise.all(Object.entries(ASSETS).map(([key, src]) => new Promise((resolve) => {
      const im = new Image();
      im.onload = () => { IMG[key] = im; resolve(); };
      im.onerror = () => { console.warn('Aset tidak ditemukan:', src); resolve(); };
      im.src = src;
    })));
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    scale = canvas.width / W;
  }

  // ---------- level setup ----------
  function useLevel(i) {
    li = i;
    L = LEVELS[i];
    platforms = L.platforms;
    solids = platforms.filter((p) => p.solid);
  }

  function newPlayer() {
    return {
      x: 80, y: GROUND_Y - 70, w: 26, h: 70,
      vx: 0, vy: 0, onGround: true, face: 1,
      coyote: 0, buf: 0, inv: 1, sq: 0, prevBottom: GROUND_Y,
    };
  }

  function makeEnemy(e) {
    const def = ENEMY_DEFS[e.type];
    const im = IMG[def.sprite];
    const w = im ? (im.width / im.height) * def.h : def.h * 1.5;
    return {
      def, w, h: def.h, feetY: GROUND_Y, hop: 0,
      x: e.range[0], minX: e.range[0], maxX: e.range[1] - w,
      dir: 1, speed: def.speed, alive: true, dieT: 0, phase: rand(0, 6),
    };
  }

  function startLevel(i) {
    useLevel(i);
    player = newPlayer();
    enemies = L.enemies.map(makeEnemy);
    items = L.artifacts.map((a, k) => ({ x: a.x, y: a.y, fact: a.fact, taken: false, phase: k * 1.7 }));
    checkpoints = L.checkpoints.map((x) => ({ x, active: false }));
    gate = { x: L.gate };
    particles = [];
    floaters = [];
    collected = [];
    lives = START_LIVES;
    cam.x = 0;
    banner = 3.4;
    shakeT = 0;
    gateLock = 0;
    levelStartScore = score;
    journalAtStart = journal.length;
    keys.jumpPressed = false;
    hideOverlay();
    mode = 'playing';
  }

  function toTitle() {
    useLevel(0);
    player = null;
    enemies = [];
    items = [];
    particles = [];
    floaters = [];
    mode = 'title';
    showOverlay(titleHtml());
  }

  // ---------- update ----------
  function stepPlayer(dt) {
    const p = player;
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const accel = (p.onGround ? 3400 : 2200) * dt;
    p.vx += clamp(dir * RUN - p.vx, -accel, accel);
    if (dir) p.face = dir;

    p.coyote = p.onGround ? 0.1 : p.coyote - dt;
    p.buf = keys.jumpPressed ? 0.12 : p.buf - dt;
    keys.jumpPressed = false;
    if (p.buf > 0 && p.coyote > 0) {
      p.vy = -JUMP_V;
      p.onGround = false;
      p.coyote = 0;
      p.buf = 0;
      p.sq = -0.2;
      Sfx.jump();
    }
    // letting go of the jump key early cuts the jump short
    p.vy = Math.min(MAX_FALL, p.vy + GRAV * (p.vy < 0 && !keys.jump ? 2.4 : 1) * dt);

    p.x += p.vx * dt;
    for (const s of solids) {
      if (!overlap(p, s)) continue;
      p.x = p.vx > 0 ? s.x - p.w : s.x + s.w;
      p.vx = 0;
    }
    p.x = clamp(p.x, 0, L.width - p.w);

    const wasGround = p.onGround;
    const fallSpeed = p.vy;
    p.y += p.vy * dt;
    p.onGround = false;
    for (const s of platforms) {
      if (p.x + p.w <= s.x || p.x >= s.x + s.w) continue;
      if (p.vy >= 0 && p.prevBottom <= s.y + 1 && p.y + p.h >= s.y) {
        p.y = s.y - p.h;
        p.vy = 0;
        p.onGround = true;
      } else if (s.solid && p.vy < 0 && p.y < s.y + s.h && p.y + p.h > s.y) {
        p.y = s.y + s.h;
        p.vy = 0;
      }
    }
    if (!wasGround && p.onGround && fallSpeed > 380) {
      p.sq = 0.22;
      Sfx.land();
      dust(p.x + p.w / 2, p.y + p.h);
    }
    p.sq -= p.sq * Math.min(1, dt * 12);
    p.inv = Math.max(0, p.inv - dt);
  }

  function stepEnemies(dt) {
    for (const e of enemies) {
      if (!e.alive) {
        e.dieT = Math.max(0, e.dieT - dt);
        continue;
      }
      e.x += e.dir * e.speed * dt;
      if (e.x <= e.minX) { e.x = e.minX; e.dir = 1; }
      if (e.x >= e.maxX) { e.x = e.maxX; e.dir = -1; }
      e.hop = Math.abs(Math.sin(time * e.def.freq + e.phase)) * e.def.hop;
    }
  }

  function enemyBox(e) {
    return { x: e.x + e.w * 0.14, y: e.feetY - e.h * 0.86 - e.hop, w: e.w * 0.72, h: e.h * 0.86 };
  }

  function checkEnemies() {
    const p = player;
    for (const e of enemies) {
      if (!e.alive) continue;
      const box = enemyBox(e);
      if (!overlap(p, box)) continue;
      if (p.vy > 60 && p.prevBottom <= box.y + 18) {
        e.alive = false;
        e.dieT = 0.4;
        p.vy = keys.jump ? -640 : -430;
        p.onGround = false;
        p.sq = -0.12;
        score += 50;
        floaters.push({ x: e.x + e.w / 2, y: box.y, text: '+50', life: 0.9, color: '#ffe39a' });
        burst(e.x + e.w / 2, box.y + box.h / 2, '#ffffff', 10, 200);
        Sfx.stomp();
      } else if (p.inv <= 0) {
        hurt(p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1);
      }
    }
  }

  function hurt(knockDir) {
    const p = player;
    lives--;
    shakeT = 0.25;
    Sfx.hurt();
    if (lives <= 0) { gameOver(); return; }
    p.inv = 1.6;
    p.vx = knockDir * 260;
    p.vy = -380;
    p.onGround = false;
  }

  function fall() {
    lives--;
    shakeT = 0.3;
    Sfx.hurt();
    if (lives <= 0) { gameOver(); return; }
    const x = checkpoints.reduce((best, c) => (c.active ? Math.max(best, c.x) : best), 80);
    Object.assign(player, { x, y: GROUND_Y - player.h - 2, vx: 0, vy: 0, inv: 1.6, onGround: false });
    cam.x = clamp(x - W * 0.42, 0, L.width - W);
  }

  function checkItems() {
    for (const it of items) {
      if (it.taken) continue;
      const bob = Math.sin(time * 3 + it.phase) * 5;
      if (!overlap(player, { x: it.x - 24, y: it.y - 24 + bob, w: 48, h: 48 })) continue;
      it.taken = true;
      score += 100;
      collected.push(it.fact);
      journal.push(it.fact);
      Sfx.collect();
      burst(it.x, it.y + bob, '#ffe39a', 18, 260);
      showFact(it.fact);
      return;
    }
  }

  function checkCheckpointAndGate() {
    const p = player;
    for (const c of checkpoints) {
      if (c.active || p.x + p.w / 2 < c.x) continue;
      c.active = true;
      Sfx.checkpoint();
      floaters.push({ x: c.x, y: GROUND_Y - 120, text: 'Checkpoint!', life: 1.3, color: '#62e6ff' });
      burst(c.x, GROUND_Y - 86, '#62e6ff', 14, 200);
    }
    const door = { x: gate.x - GATE_W / 2, y: GROUND_Y - GATE_H, w: GATE_W, h: GATE_H };
    if (gateLock <= 0 && overlap(p, door)) openQuiz();
  }

  function updatePlaying(dt) {
    const p = player;
    p.prevBottom = p.y + p.h;
    stepPlayer(dt);
    stepEnemies(dt);
    if (mode === 'playing') checkEnemies();
    if (mode === 'playing') checkItems();
    if (mode === 'playing') checkCheckpointAndGate();
    if (mode === 'playing' && p.y > H + 60) fall();
    cam.x += (p.x + p.w / 2 - W * 0.42 - cam.x) * Math.min(1, dt * 7);
    cam.x = clamp(cam.x, 0, L.width - W);
  }

  function updateFx(dt) {
    for (const q of particles) {
      q.life -= dt;
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    particles = particles.filter((q) => q.life > 0);
    for (const f of floaters) {
      f.life -= dt;
      f.y -= 36 * dt;
    }
    floaters = floaters.filter((f) => f.life > 0);
    shakeT = Math.max(0, shakeT - dt);
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      const life = rand(0.35, 0.8);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, g: 600, life, max: life, color, size: rand(2, 4.5) });
    }
  }

  function dust(x, y) {
    for (let i = 0; i < 6; i++) {
      const life = rand(0.2, 0.4);
      particles.push({ x: x + rand(-8, 8), y, vx: rand(-70, 70), vy: rand(-60, -10), g: 80, life, max: life, color: 'rgba(255,255,255,0.7)', size: rand(2, 4) });
    }
  }

  // ---------- drawing ----------
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // draws an image centred on cx with its bottom edge at by
  function drawSprite(key, cx, by, h, flip) {
    const im = IMG[key];
    if (!im) {
      ctx.fillStyle = '#ff4fd8';
      ctx.fillRect(cx - h / 4, by - h, h / 2, h);
      return;
    }
    const w = (im.width / im.height) * h;
    ctx.save();
    ctx.translate(cx, by);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore();
  }

  function drawBackground(camX) {
    const im = IMG[L.bg];
    if (!im) {
      ctx.fillStyle = '#243044';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    const bw = Math.round((im.width * H) / im.height);
    const px = camX * 0.35;
    const first = Math.floor(px / bw);
    for (let k = first; k <= first + 2; k++) {
      const x = Math.round(k * bw - px);
      if (x >= W) break;
      if (k & 1) {
        // every other tile is mirrored so the scenery never shows a hard seam
        ctx.save();
        ctx.translate(x + bw, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(im, 0, 0, bw, H);
        ctx.restore();
      } else {
        ctx.drawImage(im, x, 0, bw + 1, H);
      }
    }
    // everything below the ground line is "void": it is what you see inside a pit
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, L.theme.void);
    ctx.fillStyle = L.theme.void;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = g;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  }

  function drawGround(s, camX) {
    const x = Math.round(s.x - camX);
    if (x > W || x + s.w < 0) return;
    const th = L.theme;
    ctx.fillStyle = th.body;
    ctx.fillRect(x, s.y, s.w, s.h);

    // brick joints are laid out in world space so they do not swim while scrolling
    const bw = 64;
    const bh = 26;
    ctx.strokeStyle = th.line;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = s.y + 12, row = 0; y < s.y + s.h; y += bh, row++) {
      ctx.moveTo(x, y + 0.5);
      ctx.lineTo(x + s.w, y + 0.5);
      const off = (row & 1) * (bw / 2);
      for (let wx = Math.ceil((s.x - off) / bw) * bw + off; wx < s.x + s.w; wx += bw) {
        const jx = Math.round(wx - camX) + 0.5;
        ctx.moveTo(jx, y);
        ctx.lineTo(jx, Math.min(y + bh, s.y + s.h));
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = th.top;
    ctx.fillRect(x, s.y, s.w, 12);
    ctx.fillStyle = th.topLight;
    ctx.fillRect(x, s.y, s.w, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, s.y + 12, s.w, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, s.y, 3, s.h);
    ctx.fillRect(x + s.w - 3, s.y, 3, s.h);

    if (L.id === 'medieval') {
      ctx.fillStyle = th.topLight;
      for (let wx = Math.ceil(s.x / 18) * 18; wx < s.x + s.w - 8; wx += 18) {
        const tx = Math.round(wx - camX);
        ctx.beginPath();
        ctx.moveTo(tx, s.y);
        ctx.lineTo(tx + 4, s.y - 6);
        ctx.lineTo(tx + 8, s.y);
        ctx.fill();
      }
    }
  }

  function drawLedge(s, camX) {
    const x = Math.round(s.x - camX);
    if (x > W || x + s.w < 0) return;
    const th = L.theme;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(x + 5, s.y + s.h, s.w - 10, 5);
    rrect(x, s.y, s.w, s.h, 6);
    ctx.fillStyle = th.body;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = th.top;
    ctx.fillRect(x, s.y, s.w, 10);
    ctx.fillStyle = th.topLight;
    ctx.fillRect(x, s.y, s.w, 3);
    ctx.restore();
    rrect(x, s.y, s.w, s.h, 6);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawCheckpoint(c, camX) {
    const x = c.x - camX;
    if (x < -60 || x > W + 60) return;
    const on = c.active;
    ctx.fillStyle = '#5c4d86';
    ctx.fillRect(x - 3, GROUND_Y - 78, 6, 78);
    ctx.save();
    ctx.translate(x, GROUND_Y - 94);
    if (on) {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 50);
      g.addColorStop(0, 'rgba(98,230,255,0.6)');
      g.addColorStop(1, 'rgba(98,230,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-50, -50, 100, 100);
    }
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(14, -16);
    ctx.lineTo(2, 0);
    ctx.lineTo(14, 16);
    ctx.lineTo(-14, 16);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.fillStyle = on ? '#bdf6ff' : '#8f86ad';
    ctx.fill();
    ctx.strokeStyle = '#241a47';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = on ? '#f4c24e' : '#5c4d86';
    ctx.fillRect(-17, -21, 34, 5);
    ctx.fillRect(-17, 16, 34, 5);
    ctx.restore();
  }

  function drawGate(camX) {
    const x = gate.x - camX;
    if (x < -130 || x > W + 130) return;
    const th = L.theme;
    const cy = GROUND_Y - 70;

    ctx.lineWidth = 3;
    ctx.strokeStyle = th.line;
    for (const dx of [-48, 48]) {
      ctx.fillStyle = th.body;
      ctx.fillRect(x + dx - 11, GROUND_Y - 150, 22, 150);
      ctx.strokeRect(x + dx - 11, GROUND_Y - 150, 22, 150);
      ctx.fillStyle = th.top;
      ctx.fillRect(x + dx - 15, GROUND_Y - 158, 30, 10);
    }
    ctx.fillStyle = th.top;
    ctx.fillRect(x - 62, GROUND_Y - 170, 124, 14);
    ctx.strokeRect(x - 62, GROUND_Y - 170, 124, 14);

    const glow = ctx.createRadialGradient(x, cy, 6, x, cy, 100);
    glow.addColorStop(0, 'rgba(98,230,255,0.5)');
    glow.addColorStop(1, 'rgba(98,230,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 100, cy - 100, 200, 200);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, cy, 38, 66, 0, 0, Math.PI * 2);
    ctx.clip();
    const fill = ctx.createLinearGradient(x, cy - 66, x, cy + 66);
    fill.addColorStop(0, '#5b2bd8');
    fill.addColorStop(0.5, '#2fd4ff');
    fill.addColorStop(1, '#8a4dff');
    ctx.fillStyle = fill;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x - 40, cy - 68, 80, 136);
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 14]);
    for (let i = 0; i < 3; i++) {
      ctx.lineDashOffset = -time * (30 + i * 18) * (i % 2 ? -1 : 1);
      ctx.beginPath();
      ctx.ellipse(x, cy, 12 + i * 10, 22 + i * 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.lineWidth = 5;
    ctx.strokeStyle = '#bdf6ff';
    ctx.beginPath();
    ctx.ellipse(x, cy, 38, 66, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawItems(camX) {
    for (const it of items) {
      if (it.taken) continue;
      const x = it.x - camX;
      if (x < -80 || x > W + 80) continue;
      const y = it.y + Math.sin(time * 3 + it.phase) * 5;
      const g = ctx.createRadialGradient(x, y, 4, x, y, 42);
      g.addColorStop(0, 'rgba(255,230,140,0.55)');
      g.addColorStop(1, 'rgba(255,230,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 42, y - 42, 84, 84);
      drawSprite(L.item, x, y + 24, 48, false);
      // two twinkling sparkles orbiting the artifact
      for (let k = 0; k < 2; k++) {
        const a = time * 2 + it.phase + k * Math.PI;
        const sx = x + Math.cos(a) * 30;
        const sy = y + Math.sin(a) * 22;
        const r = 2 + Math.abs(Math.sin(time * 6 + k)) * 2;
        ctx.fillStyle = '#fff6cf';
        ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }
    }
  }

  function drawEnemies(camX) {
    for (const e of enemies) {
      const x = e.x + e.w / 2 - camX;
      if (x < -160 || x > W + 160) continue;
      if (!e.alive && e.dieT <= 0) continue;
      const t = e.alive ? 0 : 1 - e.dieT / 0.4;
      ctx.save();
      ctx.globalAlpha = e.alive ? 1 : 1 - t;
      ctx.translate(x, e.feetY);
      ctx.scale(1, e.alive ? 1 : 1 - 0.8 * Math.min(1, t * 3));
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 0, e.w * 0.4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSprite(e.def.sprite, 0, -e.hop, e.h, e.dir > 0);
      ctx.restore();
    }
  }

  function drawPlayer(camX) {
    const p = player;
    if (!p) return;
    if (p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0) return;
    const cx = p.x + p.w / 2 - camX;
    const by = p.y + p.h;
    let bob = 0;
    let rot = 0;
    if (p.onGround && Math.abs(p.vx) > 40) {
      const t = time * 15;
      bob = -Math.abs(Math.sin(t)) * 4;
      rot = Math.sin(t) * 0.06 * p.face;
    } else if (p.onGround) {
      bob = Math.sin(time * 3) * 0.8;
    }
    const air = p.onGround ? 0 : clamp(-p.vy / 5000, -0.06, 0.1);
    const sy = 1 - p.sq + air;
    const sx = 1 + p.sq - air;

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, p.onGround ? by : GROUND_Y, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, by + bob);
    ctx.rotate(rot);
    ctx.scale(p.face * sx, sy);
    drawSprite('player', 0, 0, 84, false);
    ctx.restore();
  }

  function drawParticles(camX) {
    for (const q of particles) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - camX - q.size / 2, q.y - q.size / 2, q.size, q.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,10,40,0.85)';
    for (const f of floaters) {
      ctx.globalAlpha = clamp(f.life * 2, 0, 1);
      ctx.strokeText(f.text, f.x - camX, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - camX, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function heart(x, y, s, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.9);
    ctx.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.7, -s * 1.1, 0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.5, -s * 0.1, 0, s * 0.9);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2a0f1f';
    ctx.stroke();
    ctx.restore();
  }

  function drawHud() {
    const panel = 'rgba(15,10,34,0.62)';
    ctx.fillStyle = panel;
    rrect(12, 12, 138, 40, 10);
    ctx.fill();
    for (let i = 0; i < START_LIVES; i++) heart(40 + i * 40, 33, 12, i < lives);

    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    const title = `Zaman ${li + 1}/${LEVELS.length} · ${L.title}`;
    const tw = ctx.measureText(title).width + 36;
    ctx.fillStyle = panel;
    rrect(W / 2 - tw / 2, 12, tw, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe39a';
    ctx.fillText(title, W / 2, 38);

    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    const stats = `Artefak ${collected.length}/${items.length}   Skor ${score}`;
    const sw = ctx.measureText(stats).width + 30;
    ctx.fillStyle = panel;
    rrect(W - 12 - sw, 12, sw, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#f3eefc';
    ctx.textAlign = 'right';
    ctx.fillText(stats, W - 27, 38);
    ctx.textAlign = 'center';

    if (banner > 0) {
      ctx.globalAlpha = clamp(Math.min(banner, 3.4 - banner) * 2.5, 0, 1);
      ctx.fillStyle = '#62e6ff';
      ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`ZAMAN ${li + 1}`, W / 2, 112);
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(20,10,40,0.8)';
      ctx.font = '700 46px Georgia, serif';
      ctx.strokeText(L.title, W / 2, 160);
      ctx.fillStyle = '#ffe39a';
      ctx.fillText(L.title, W / 2, 160);
      ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeText(L.era, W / 2, 192);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(L.era, W / 2, 192);
      ctx.globalAlpha = 1;
    }
  }

  function render() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, W, H);

    if (mode === 'loading') {
      ctx.fillStyle = '#0a0614';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe39a';
      ctx.font = '700 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Memuat lorong waktu…', W / 2, H / 2);
      return;
    }

    ctx.save();
    if (shakeT > 0) ctx.translate(rand(-1, 1) * shakeT * 20, rand(-1, 1) * shakeT * 20);
    const camX = Math.round(cam.x);
    drawBackground(camX);
    for (const s of platforms) {
      if (s.solid) drawGround(s, camX);
      else drawLedge(s, camX);
    }
    if (mode !== 'title') {
      for (const c of checkpoints) drawCheckpoint(c, camX);
      drawGate(camX);
      drawItems(camX);
      drawEnemies(camX);
      drawPlayer(camX);
      drawParticles(camX);
    }
    ctx.restore();

    if (mode !== 'title') drawHud();
  }

  // ---------- overlay screens ----------
  function showOverlay(html) {
    overlay.innerHTML = html;
    overlay.hidden = false;
  }

  function hideOverlay() {
    overlay.hidden = true;
    overlay.innerHTML = '';
  }

  const factsList = (list) => list
    .map((f) => `<li><span class="yr">${f.year}</span><span>${f.title}</span></li>`)
    .join('');

  function titleHtml() {
    const eras = LEVELS
      .map((l, i) => `<button class="btn ghost" data-action="start" data-level="${i}">${i + 1} · ${l.title}</button>`)
      .join('');
    return `<div class="card" role="dialog" aria-label="Menu utama">
      <p class="kicker">Petualangan Sejarah Dunia</p>
      <h1>LORONG WAKTU</h1>
      <p class="lead">Jam pasir sang penjelajah waktu retak, dan pecahannya tersebar di tiga zaman. Kumpulkan artefak, pelajari kisahnya, hindari musuh, lalu lewati Gerbang Waktu.</p>
      <div class="controls">
        <span><kbd>←</kbd><kbd>→</kbd> atau <kbd>A</kbd><kbd>D</kbd> bergerak</span>
        <span><kbd>Spasi</kbd> atau <kbd>↑</kbd> lompat (injak musuh!)</span>
        <span><kbd>P</kbd> jeda</span>
        <span><kbd>M</kbd> suara</span>
      </div>
      <p class="muted touch-only">Gunakan tombol ◀ ▶ untuk bergerak dan ▲ untuk melompat.</p>
      <div class="actions"><button class="btn" data-action="start" data-level="0">Mulai Petualangan <small>Enter</small></button></div>
      <div class="eras"><span class="muted">atau langsung ke zaman:</span>${eras}</div>
      <p class="best">Skor tertinggi: <b>${best}</b></p>
    </div>`;
  }

  function showFact(f) {
    mode = 'fact';
    showOverlay(`<div class="card" role="dialog" aria-label="Fakta sejarah">
      <p class="kicker">Fakta Sejarah · Artefak ${collected.length}/${items.length}</p>
      <div class="badge">${f.year}</div>
      <h2 class="fact-title">${f.title}</h2>
      <p class="fact-text">${f.text}</p>
      <div class="actions"><button class="btn" data-action="resume">Lanjutkan <small>Spasi</small></button></div>
    </div>`);
  }

  function resumePlaying() {
    hideOverlay();
    keys.jumpPressed = false;
    mode = 'playing';
  }

  function openQuiz() {
    mode = 'quiz';
    quiz = { wrong: new Set(), shake: false };
    renderQuiz();
  }

  function renderQuiz() {
    const q = L.quiz;
    const missed = items.length - collected.length;
    const options = q.options
      .map((o, i) => {
        const wrong = quiz.wrong.has(i);
        return `<button class="option${wrong ? ' wrong' : ''}" data-action="answer" data-i="${i}"${wrong ? ' disabled' : ''}><span class="num">${i + 1}</span>${o}</button>`;
      })
      .join('');
    const note = quiz.wrong.size
      ? `<p class="hint">Belum tepat. ${q.hint}</p>`
      : '<p class="muted">Pilih satu jawaban (atau tekan 1, 2, 3) untuk membuka gerbang.</p>';
    const back = missed > 0
      ? `<div class="actions"><button class="btn ghost" data-action="back">Kembali, masih ada ${missed} artefak <small>Esc</small></button></div>`
      : '';
    showOverlay(`<div class="card${quiz.shake ? ' shake' : ''}" role="dialog" aria-label="Kuis Gerbang Waktu">
      <p class="kicker">Gerbang Waktu</p>
      <h2>${q.question}</h2>
      <div class="options">${options}</div>
      ${note}${back}
    </div>`);
  }

  function answerQuiz(i) {
    if (mode !== 'quiz' || quiz.wrong.has(i)) return;
    if (i === L.quiz.answer) {
      const bonus = quiz.wrong.size === 0 ? 200 : 100;
      score += bonus;
      Sfx.right();
      finishLevel(bonus);
    } else {
      quiz.wrong.add(i);
      quiz.shake = true;
      Sfx.wrong();
      renderQuiz();
    }
  }

  function cancelQuiz() {
    if (mode !== 'quiz') return;
    // step back from the gate so it does not re-open straight away
    player.x = gate.x - GATE_W / 2 - player.w - 120;
    player.vx = 0;
    gateLock = 1.2;
    resumePlaying();
  }

  function finishLevel(bonus) {
    mode = 'clear';
    const last = li === LEVELS.length - 1;
    const stars = 1 + (collected.length >= 3 ? 1 : 0) + (collected.length === items.length ? 1 : 0);
    const sorted = [...collected].sort((a, b) => a.sort - b.sort);
    showOverlay(`<div class="card" role="dialog" aria-label="Zaman selesai">
      <p class="kicker">Gerbang Waktu terbuka</p>
      <h2>${L.title} selesai!</h2>
      <div class="stars">${'★'.repeat(stars)}<span class="off">${'★'.repeat(3 - stars)}</span></div>
      <div class="stats">
        <div><b>${collected.length}/${items.length}</b>Artefak</div>
        <div><b>+${bonus}</b>Bonus kuis</div>
        <div><b>${score}</b>Skor</div>
      </div>
      <ul class="journal">${factsList(sorted)}</ul>
      <div class="actions"><button class="btn" data-action="next">${last ? 'Lihat Hasil Akhir' : 'Zaman Berikutnya'} <small>Enter</small></button></div>
    </div>`);
  }

  function nextLevel() {
    if (mode !== 'clear') return;
    if (li >= LEVELS.length - 1) showWin();
    else startLevel(li + 1);
  }

  function gameOver() {
    mode = 'over';
    Sfx.over();
    showOverlay(`<div class="card" role="dialog" aria-label="Permainan berakhir">
      <p class="kicker">Perjalanan terhenti</p>
      <h2>Nyawamu habis di ${L.title}</h2>
      <p class="lead">Artefak yang sempat kamu kumpulkan: ${collected.length}/${items.length}. Pelajari lagi lorongnya, lalu coba lagi.</p>
      <div class="actions">
        <button class="btn" data-action="retry">Coba Lagi <small>Enter</small></button>
        <button class="btn ghost" data-action="title">Menu Utama</button>
      </div>
    </div>`);
  }

  function retryLevel() {
    if (mode !== 'over') return;
    score = levelStartScore;
    journal.length = journalAtStart;
    startLevel(li);
  }

  function showWin() {
    mode = 'win';
    Sfx.win();
    const newBest = score > best;
    if (newBest) {
      best = score;
      saveBest();
    }
    const timeline = [...journal].sort((a, b) => a.sort - b.sort);
    showOverlay(`<div class="card" role="dialog" aria-label="Tamat">
      <p class="kicker">Jam pasir utuh kembali</p>
      <h2>Kamu menyelamatkan Lorong Waktu!</h2>
      <div class="stats">
        <div><b>${score}</b>Skor akhir</div>
        <div><b>${journal.length}/${LEVELS.reduce((n, l) => n + l.artifacts.length, 0)}</b>Fakta ditemukan</div>
        <div><b>${best}</b>${newBest ? 'Rekor baru!' : 'Skor tertinggi'}</div>
      </div>
      <p class="muted">Linimasa sejarah yang kamu kumpulkan:</p>
      <ul class="journal">${factsList(timeline)}</ul>
      <div class="actions"><button class="btn" data-action="title">Main Lagi <small>Enter</small></button></div>
    </div>`);
  }

  function pauseGame() {
    if (mode !== 'playing') return;
    mode = 'paused';
    keys.left = keys.right = keys.jump = false;
    showOverlay(`<div class="card" role="dialog" aria-label="Jeda">
      <p class="kicker">Permainan dijeda</p>
      <h2>Jeda</h2>
      <div class="actions">
        <button class="btn" data-action="resume">Lanjutkan <small>P</small></button>
        <button class="btn ghost" data-action="title">Menu Utama</button>
      </div>
    </div>`);
  }

  const actions = {
    start: (d) => { score = 0; journal = []; startLevel(Number(d.level) || 0); },
    resume: () => { if (mode === 'fact' || mode === 'paused') resumePlaying(); },
    answer: (d) => answerQuiz(Number(d.i)),
    back: cancelQuiz,
    next: nextLevel,
    retry: retryLevel,
    title: toTitle,
  };

  overlay.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    Sfx.unlock();
    actions[btn.dataset.action](btn.dataset);
  });

  // ---------- input ----------
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  };
  const isConfirm = (e) => e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';

  // returns true when the key was used by a menu / dialog
  function handleUiKey(e) {
    const digit = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    const n = digit ? Number(digit[2]) : 0;
    switch (mode) {
      case 'title':
        if (isConfirm(e)) { actions.start({ level: 0 }); return true; }
        if (n >= 1 && n <= LEVELS.length) { actions.start({ level: n - 1 }); return true; }
        return false;
      case 'fact':
        if (isConfirm(e)) { resumePlaying(); return true; }
        return false;
      case 'quiz':
        if (n >= 1 && n <= L.quiz.options.length) { answerQuiz(n - 1); return true; }
        if (e.code === 'Escape') { cancelQuiz(); return true; }
        return false;
      case 'clear':
        if (isConfirm(e)) { nextLevel(); return true; }
        return false;
      case 'over':
        if (isConfirm(e)) { retryLevel(); return true; }
        if (e.code === 'Escape') { toTitle(); return true; }
        return false;
      case 'win':
        if (isConfirm(e)) { toTitle(); return true; }
        return false;
      case 'paused':
        if (e.code === 'KeyP' || e.code === 'Escape' || isConfirm(e)) { resumePlaying(); return true; }
        return false;
      default:
        return false;
    }
  }

  function syncMuteButton() {
    muteBtn.textContent = Sfx.isMuted() ? '🔇' : '🔊';
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    Sfx.unlock();
    if (e.code === 'KeyM') {
      Sfx.toggleMute();
      syncMuteButton();
      return;
    }
    if (handleUiKey(e)) {
      e.preventDefault();
      return;
    }
    if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'playing') {
      pauseGame();
      return;
    }
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (k === 'jump' && !e.repeat) keys.jumpPressed = true;
    keys[k] = true;
  });

  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) keys[k] = false;
  });

  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.jump = false;
    pauseGame();
  });

  muteBtn.addEventListener('click', () => {
    Sfx.unlock();
    Sfx.toggleMute();
    syncMuteButton();
    muteBtn.blur();
  });

  // on-screen buttons for touch screens
  document.querySelectorAll('#touch [data-key]').forEach((btn) => {
    const k = btn.dataset.key;
    const set = (down) => {
      if (down && k === 'jump' && !keys.jump) keys.jumpPressed = true;
      keys[k] = down;
      btn.classList.toggle('on', down);
    };
    btn.addEventListener('contextmenu', (e) => e.preventDefault()); // long-press must not open a menu
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.unlock(); set(true); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => btn.addEventListener(t, () => set(false)));
  });

  // ---------- main loop ----------
  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    if (mode !== 'paused' && mode !== 'loading') time += dt;

    if (mode === 'title') {
      cam.x = (Math.sin(time * 0.12) * 0.5 + 0.5) * (L.width - W);
    } else if (mode === 'playing') {
      banner = Math.max(0, banner - dt);
      gateLock = Math.max(0, gateLock - dt);
      const steps = Math.max(1, Math.ceil(dt / (1 / 90)));
      for (let i = 0; i < steps && mode === 'playing'; i++) updatePlaying(dt / steps);
    }
    if (mode !== 'paused') updateFx(dt);

    render();
    requestAnimationFrame(frame);
  }

  new ResizeObserver(resize).observe(stage);
  resize();
  syncMuteButton();
  requestAnimationFrame(frame);

  loadAssets().then(() => {
    toTitle();
  });

  // handy for testing from the browser console: open index.html?debug
  if (location.search.includes('debug')) {
    window.__lorong = {
      start: (i) => actions.start({ level: i }),
      state: () => ({ mode, level: li, score, lives, collected: collected.length, x: player && Math.round(player.x), y: player && Math.round(player.y), onGround: player && player.onGround }),
      teleport: (x) => { player.x = x; player.y = GROUND_Y - player.h - 2; player.vy = 0; },
      world: () => ({ player, enemies, items, solids, platforms, level: L, gate, checkpoints }),
      keys,
    };
  }
})();

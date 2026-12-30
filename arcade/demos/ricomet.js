// A small taste of Ricomet: dash, ricochet, and keep the chain going.
import { element, showPanel, runLoop } from './stage.js';

const MARGIN = 16;
const DASH_SPEED = 1050;
const SMASH_SPEED = 240; // faster than this, the comet smashes what it hits
const MAX_DASHES = 3;
const { PI, hypot, sin, cos, atan2, min, max, random } = Math;

export function start(stage) {
  const canvas = element('canvas', { tabIndex: 0, ariaLabel: 'Ricomet demo' });
  const context = canvas.getContext('2d');
  stage.replaceChildren(canvas);

  const arena = { width: 960, height: 540 };
  let comet, enemies, sparks, trail, wave, score, combo, hearts, dashes, safeFor, playing = false;
  let aim = null; // direction being aimed, as an angle
  let dragFrom = null;
  let keyAngle = -PI / 4;
  const keys = new Set();

  function reset() {
    const portrait = canvas.clientHeight > canvas.clientWidth;
    Object.assign(arena, portrait ? { width: 540, height: 860 } : { width: 960, height: 540 });
    comet = { x: arena.width / 2, y: arena.height / 2, vx: 0, vy: 0 };
    enemies = [];
    sparks = [];
    trail = [];
    wave = score = combo = 0;
    hearts = 3;
    dashes = MAX_DASHES;
    safeFor = 0;
    aim = dragFrom = null;
    playing = true;
    canvas.focus();
  }

  function nextWave() {
    wave += 1;
    for (let i = 0; i < 3 + wave * 2; i += 1) {
      // Spawn around the edge, away from the comet.
      const side = i % 4;
      const x = side === 0 ? 40 : side === 1 ? arena.width - 40 : 40 + random() * (arena.width - 80);
      const y = side === 2 ? 40 : side === 3 ? arena.height - 40 : 40 + random() * (arena.height - 80);
      if (hypot(x - comet.x, y - comet.y) < 170) enemies.push({ x: arena.width - x, y: arena.height - y, sides: 3 + (i % 4), spin: random() * PI });
      else enemies.push({ x, y, sides: 3 + (i % 4), spin: random() * PI });
    }
  }

  function dash(angle) {
    if (!playing || dashes < 1) return;
    dashes -= 1;
    combo = 0;
    comet.vx = cos(angle) * DASH_SPEED;
    comet.vy = sin(angle) * DASH_SPEED;
  }

  function burst(x, y, color) {
    for (let i = 0; i < 14; i += 1) {
      const angle = random() * PI * 2;
      const speed = 60 + random() * 260;
      sparks.push({ x, y, vx: cos(angle) * speed, vy: sin(angle) * speed, life: 0.6, color });
    }
  }

  function update(realDt) {
    if (keys.has('ArrowLeft')) keyAngle -= 3 * realDt;
    if (keys.has('ArrowRight')) keyAngle += 3 * realDt;
    if (keys.size) aim = keyAngle;
    const dt = realDt * (aim === null ? 1 : 0.25); // time slows while aiming

    if (!enemies.length) nextWave();
    dashes = min(MAX_DASHES, dashes + dt * 0.45);
    safeFor = max(0, safeFor - dt);

    const drag = Math.exp(-1.5 * dt);
    comet.vx *= drag;
    comet.vy *= drag;
    comet.x += comet.vx * dt;
    comet.y += comet.vy * dt;
    if (comet.x < MARGIN || comet.x > arena.width - MARGIN) {
      comet.vx *= -1;
      comet.x = min(arena.width - MARGIN, max(MARGIN, comet.x));
    }
    if (comet.y < MARGIN || comet.y > arena.height - MARGIN) {
      comet.vy *= -1;
      comet.y = min(arena.height - MARGIN, max(MARGIN, comet.y));
    }
    trail.unshift({ x: comet.x, y: comet.y });
    trail.length = min(trail.length, 22);

    const smashing = hypot(comet.vx, comet.vy) > SMASH_SPEED;
    enemies = enemies.filter((enemy) => {
      const angle = atan2(comet.y - enemy.y, comet.x - enemy.x);
      const speed = 38 + wave * 5;
      enemy.x += cos(angle) * speed * dt;
      enemy.y += sin(angle) * speed * dt;
      enemy.spin += dt * 1.5;
      if (hypot(comet.x - enemy.x, comet.y - enemy.y) > 32) return true;
      if (smashing) {
        combo += 1;
        score += 10 * combo;
        dashes = min(MAX_DASHES, dashes + 0.6); // every kill gives some dash back
        burst(enemy.x, enemy.y, '#ff35c4');
        return false;
      }
      if (safeFor > 0) return true;
      hearts -= 1;
      safeFor = 1.5;
      burst(comet.x, comet.y, '#35f0ff');
      return false;
    });

    for (const spark of sparks) {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.life -= dt;
    }
    sparks = sparks.filter((spark) => spark.life > 0);

    if (hearts <= 0) {
      playing = false;
      showPanel(stage, `${score} points`, `You reached wave ${wave}. The full game adds upgrades, bosses and a new Daily Run every day.`, 'Play again', reset);
    }
  }

  function polygon(x, y, radius, sides, turn) {
    context.beginPath();
    for (let i = 0; i <= sides; i += 1) context.lineTo(x + cos(turn + (i / sides) * PI * 2) * radius, y + sin(turn + (i / sides) * PI * 2) * radius);
    context.stroke();
  }

  function view() {
    const scale = min(canvas.clientWidth / arena.width, canvas.clientHeight / arena.height);
    return { scale, left: (canvas.clientWidth - arena.width * scale) / 2, top: (canvas.clientHeight - arena.height * scale) / 2 };
  }

  function draw() {
    const ratio = min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    const { scale, left, top } = view();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#05030a';
    context.fillRect(0, 0, width, height);
    context.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio);

    context.fillStyle = '#0d0820';
    context.fillRect(0, 0, arena.width, arena.height);
    context.lineWidth = 1;
    context.strokeStyle = '#2a1d55';
    context.beginPath();
    for (let x = 60; x < arena.width; x += 60) { context.moveTo(x, 0); context.lineTo(x, arena.height); }
    for (let y = 60; y < arena.height; y += 60) { context.moveTo(0, y); context.lineTo(arena.width, y); }
    context.stroke();
    context.lineWidth = 3;
    context.strokeStyle = '#8a5cff';
    context.strokeRect(1.5, 1.5, arena.width - 3, arena.height - 3);

    context.strokeStyle = '#ff35c4';
    for (const enemy of enemies) {
      polygon(enemy.x, enemy.y, 17, enemy.sides, enemy.spin);
      polygon(enemy.x, enemy.y, 7, enemy.sides, enemy.spin);
    }
    for (const spark of sparks) {
      context.globalAlpha = spark.life / 0.6;
      context.fillStyle = spark.color;
      context.fillRect(spark.x - 2, spark.y - 2, 4, 4);
    }
    trail.forEach((point, i) => {
      context.globalAlpha = 0.5 * (1 - i / trail.length);
      context.fillStyle = '#35f0ff';
      context.beginPath();
      context.arc(point.x, point.y, 14 * (1 - i / trail.length), 0, PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;

    if (aim !== null) {
      context.strokeStyle = dashes >= 1 ? '#eaffff' : '#6a6480';
      context.setLineDash([10, 8]);
      context.beginPath();
      context.moveTo(comet.x, comet.y);
      context.lineTo(comet.x + cos(aim) * 150, comet.y + sin(aim) * 150);
      context.stroke();
      context.setLineDash([]);
    }
    context.globalAlpha = safeFor > 0 ? 0.5 : 1;
    context.fillStyle = '#35f0ff';
    context.beginPath();
    context.arc(comet.x, comet.y, 14, 0, PI * 2);
    context.fill();
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(comet.x, comet.y, 6, 0, PI * 2);
    context.fill();
    context.globalAlpha = 1;

    context.font = '600 22px Rubik, sans-serif';
    context.textAlign = 'left';
    context.fillText(`Score ${score}`, 20, 36);
    context.fillText(`Wave ${wave}`, 20, 64);
    context.textAlign = 'right';
    context.fillText(`Lives ${max(0, hearts)}`, arena.width - 20, 36);
    for (let i = 0; i < MAX_DASHES; i += 1) {
      context.fillStyle = '#2a1d55';
      context.fillRect(arena.width - 20 - (MAX_DASHES - i) * 40, 50, 34, 9);
      context.fillStyle = '#35f0ff';
      context.fillRect(arena.width - 20 - (MAX_DASHES - i) * 40, 50, 34 * min(1, max(0, dashes - i)), 9);
    }
    if (combo > 1) {
      context.textAlign = 'center';
      context.fillStyle = '#ffe14a';
      context.fillText(`${combo} in a row`, arena.width / 2, 36);
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!playing || dragFrom) return;
    dragFrom = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragFrom?.id !== event.pointerId) return;
    const dx = event.clientX - dragFrom.x;
    const dy = event.clientY - dragFrom.y;
    aim = hypot(dx, dy) > 12 ? atan2(dy, dx) : null;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (dragFrom?.id !== event.pointerId) return;
    if (aim !== null) dash(aim);
    dragFrom = aim = null;
  });
  canvas.addEventListener('pointercancel', () => { dragFrom = aim = null; });
  canvas.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') keys.add(event.key);
    else if (event.code === 'Space' && !event.repeat) {
      dash(keyAngle);
      aim = null;
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    if (!keys.size && !dragFrom) aim = null;
  });
  canvas.addEventListener('blur', () => keys.clear());

  reset();
  return runLoop((dt) => {
    if (playing) update(dt);
    draw();
  });
}

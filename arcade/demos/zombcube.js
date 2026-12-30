// A small taste of ZombCube: hold out for five waves and beat the Boss Cube.
import * as THREE from '../vendor/three.js';
import { element, showPanel, runLoop } from './stage.js';
import { addBlock, createView, material } from './view3d.js';

const WAVES = 5;
const ARENA = 24;
const EYE = 1.6;
const WALK_SPEED = 6.5;
const SHOT_SPEED = 55;
const FIRE_GAP = 0.22;
const { PI, abs, atan2, cos, floor, hypot, max, min, random, sin } = Math;
const WASD = /^(Key[WASD]|Arrow(Up|Down|Left|Right)|Space)$/;

function drawTexture(size, draw) {
  const canvas = element('canvas', { width: size, height: size });
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The angry grin from the game, drawn on a coloured square.
const faceTexture = (color) => drawTexture(256, (context) => {
  context.fillStyle = color;
  context.fillRect(0, 0, 256, 256);
  context.strokeStyle = '#0a0202';
  context.lineWidth = 8;
  context.lineJoin = 'round';
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(128 + side * 88, 56);
    context.quadraticCurveTo(128 + side * 82, 112, 128 + side * 30, 104);
    context.closePath();
    context.stroke();
  }
  context.beginPath();
  context.moveTo(38, 146);
  context.quadraticCurveTo(128, 178, 218, 146);
  context.quadraticCurveTo(190, 226, 128, 226);
  context.quadraticCurveTo(66, 226, 38, 146);
  for (let x = 72; x <= 184; x += 28) {
    context.moveTo(x, 160);
    context.lineTo(x + 4, 214);
  }
  context.stroke();
});

const floorTexture = () => {
  const texture = drawTexture(256, (context) => {
    context.fillStyle = '#17171c';
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = '#34343f';
    context.lineWidth = 9;
    context.beginPath();
    for (const [x1, y1, x2, y2] of [[0, 64, 64, 64], [64, 64, 128, 128], [128, 128, 192, 64], [192, 64, 256, 64], [128, 128, 128, 200], [128, 200, 64, 256], [128, 200, 192, 256], [64, 0, 64, 64], [192, 0, 192, 64]]) {
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
    }
    context.stroke();
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 12);
  return texture;
};

export function start(stage) {
  const canvas = element('canvas', { tabIndex: 0, ariaLabel: 'ZombCube demo' });
  const scoreText = element('span');
  const waveText = element('span');
  const health = element('span');
  stage.replaceChildren(canvas, element('div', { className: 'stage-hud' }, scoreText, element('div', { className: 'health' }, health), waveText));

  const view = createView(canvas, { fov: 65, portraitFov: 80, background: 0x0a0a10, fog: [18, 62] });
  const { scene, camera } = view;
  scene.add(new THREE.HemisphereLight(0xc4c8ff, 0x2a2430, 1.9));
  const ringLight = new THREE.PointLight(0xff2020, 25, 16);
  ringLight.position.set(0, 3, 0);
  scene.add(ringLight);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2 + 2, ARENA * 2 + 2), new THREE.MeshLambertMaterial({ map: floorTexture() }));
  ground.rotation.x = -PI / 2;
  scene.add(ground);
  const wall = material(0x2b2d36);
  const cyan = new THREE.MeshBasicMaterial({ color: 0x35c8ff });
  for (const side of [-1, 1]) {
    addBlock(scene, wall, ARENA * 2 + 2, 5, 0.5, 0, 2.5, side * (ARENA + 1));
    addBlock(scene, wall, 0.5, 5, ARENA * 2 + 2, side * (ARENA + 1), 2.5, 0);
    addBlock(scene, cyan, ARENA * 2, 0.08, 0.08, 0, 3.6, side * (ARENA + 0.7));
    addBlock(scene, cyan, 0.08, 0.08, ARENA * 2, side * (ARENA + 0.7), 3.6, 0);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.5, 4, 14), new THREE.MeshBasicMaterial({ color: 0xff0808 }));
  ring.rotation.x = -PI / 2;
  ring.scale.z = 0.12;
  scene.add(ring);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4, 0.35, 6, 20, PI), material(0x8a3fd0, 0x22083a));
  arch.position.set(-12, 0, -15);
  scene.add(arch);

  // The blaster: black with green grips, like the first one in the game.
  const blaster = new THREE.Group();
  const black = new THREE.MeshBasicMaterial({ color: 0x141418, fog: false });
  const green = new THREE.MeshBasicMaterial({ color: 0x1f7d25, fog: false });
  addBlock(blaster, black, 0.09, 0.1, 0.62, 0, 0, -0.1);
  addBlock(blaster, green, 0.095, 0.05, 0.4, 0, 0.045, -0.02);
  addBlock(blaster, green, 0.07, 0.2, 0.09, 0, -0.13, 0.12).rotation.x = 0.25;
  camera.add(blaster);
  const sight = new THREE.Mesh(new THREE.RingGeometry(0.006, 0.0085, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, fog: false }));
  sight.position.z = -0.6;
  camera.add(sight);

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const skins = ['#e01818', '#1f7a28', '#8c1212'].map((color) => {
    const map = faceTexture(color);
    return new THREE.MeshLambertMaterial({ map, emissive: new THREE.Color(color).multiplyScalar(0.35) });
  });
  const shotShape = new THREE.SphereGeometry(0.11, 10, 8);
  const shotPaints = [0x4f8bff, 0xff4a2a, 0xff3fd0].map((color) => new THREE.MeshBasicMaterial({ color }));
  const powerShape = new THREE.TorusGeometry(0.4, 0.12, 8, 20);
  const powerPaint = new THREE.MeshBasicMaterial({ color: 0xffe11a });

  const player = { x: 0, z: 0, yaw: 0, pitch: 0 };
  const keys = new Set();
  const thumb = { x: 0, y: 0 }; // the moving thumb on a touch screen
  let touching = false;
  let firing = false;
  let enemies = [];
  let shots = [];
  let bits = [];
  let power = null;
  let wave, score, life, reload, tripleFor, playing = false, time = 0;

  function clearScene() {
    for (const { mesh } of [...enemies, ...shots, ...bits, ...(power ? [power] : [])]) mesh.removeFromParent();
    enemies = [];
    shots = [];
    bits = [];
    power = null;
  }

  function reset() {
    clearScene();
    Object.assign(player, { x: 0, z: 0, yaw: 0, pitch: 0 });
    wave = score = reload = tripleFor = 0;
    life = 100;
    firing = false;
  }

  function addEnemy(size, strength, speed) {
    // Come in from an edge, never right next to the player.
    let x;
    let z;
    do {
      const along = (random() * 2 - 1) * (ARENA - 2);
      const edge = (random() < 0.5 ? -1 : 1) * (ARENA - 2);
      [x, z] = random() < 0.5 ? [along, edge] : [edge, along];
    } while (hypot(x - player.x, z - player.z) < 12);
    const mesh = new THREE.Mesh(cube, skins[floor(random() * skins.length)]);
    mesh.scale.setScalar(size);
    mesh.position.set(x, size / 2, z);
    scene.add(mesh);
    enemies.push({ mesh, size, strength, speed, bite: 0, phase: random() * PI * 2 });
  }

  function nextWave() {
    wave += 1;
    if (wave > 1) life = min(100, life + 25);
    for (let i = 0; i < 3 + wave * 2; i += 1) addEnemy(1.1 + random() * 0.4, 1, 2.4 + wave * 0.35 + random() * 0.6);
    if (wave === WAVES) addEnemy(4.2, 24, 2.3);
  }

  function finish(title, text) {
    playing = false;
    firing = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    showPanel(stage, title, text, 'Play again', () => { reset(); play(); });
  }

  function play() {
    playing = true;
    canvas.focus();
    // Not every browser allows this; dragging still turns the view without it.
    if (!touching && matchMedia('(pointer: fine)').matches) Promise.resolve(canvas.requestPointerLock?.()).catch(() => {});
  }

  function fire(pitch) {
    reload = FIRE_GAP;
    for (const spread of tripleFor > 0 ? [-0.07, 0, 0.07] : [0]) {
      const direction = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, player.yaw + spread, 0, 'YXZ'));
      const mesh = new THREE.Mesh(shotShape, shotPaints[floor(random() * shotPaints.length)]);
      mesh.position.copy(camera.position).addScaledVector(direction, 0.8);
      scene.add(mesh);
      shots.push({ mesh, velocity: direction.multiplyScalar(SHOT_SPEED), life: 1 });
    }
  }

  function burst(enemy) {
    for (let i = 0; i < 10; i += 1) {
      const size = enemy.size * (0.12 + random() * 0.16);
      const { x, y, z } = enemy.mesh.position;
      const mesh = addBlock(scene, enemy.mesh.material, size, size, size, x, y, z);
      bits.push({ mesh, velocity: new THREE.Vector3((random() - 0.5) * 9, 2 + random() * 5, (random() - 0.5) * 9), life: 0.9 });
    }
  }

  function movePlayer(dt) {
    const held = (code) => (keys.has(code) ? 1 : 0);
    player.yaw += (held('ArrowLeft') - held('ArrowRight')) * 2.2 * dt;
    let right = held('KeyD') - held('KeyA') + thumb.x;
    let forward = max(held('KeyW'), held('ArrowUp')) - max(held('KeyS'), held('ArrowDown')) - thumb.y;
    const length = max(1, hypot(right, forward));
    right /= length;
    forward /= length;
    player.x += (right * cos(player.yaw) - forward * sin(player.yaw)) * WALK_SPEED * dt;
    player.z += (-right * sin(player.yaw) - forward * cos(player.yaw)) * WALK_SPEED * dt;
    player.x = max(-ARENA + 1, min(ARENA - 1, player.x));
    player.z = max(-ARENA + 1, min(ARENA - 1, player.z));
  }

  // The nearest cube straight ahead, whatever its height.
  function cubeAhead() {
    let nearest = null;
    for (const { mesh, size } of enemies) {
      const dx = mesh.position.x - player.x;
      const dz = mesh.position.z - player.z;
      const away = hypot(dx, dz);
      const turn = atan2(-dx, -dz) - player.yaw;
      if (abs(atan2(sin(turn), cos(turn))) > max(0.05, (size * 0.6) / away)) continue;
      if (!nearest || away < nearest.away) nearest = { away, pitch: atan2(mesh.position.y - EYE, away) };
    }
    return nearest;
  }

  function update(dt) {
    movePlayer(dt);
    camera.position.set(player.x, EYE, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    if (!enemies.length) nextWave();

    reload = max(0, reload - dt);
    tripleFor = max(0, tripleFor - dt);
    if (reload === 0) {
      if (firing) fire(player.pitch);
      else if (touching || keys.has('Space')) {
        // Thumbs and keys get help aiming up and down; on touch the blaster also fires by itself.
        const target = cubeAhead();
        if (target || !touching) fire(target?.pitch ?? player.pitch);
      }
    }

    for (const enemy of enemies) {
      const at = enemy.mesh.position;
      const dx = player.x - at.x;
      const dz = player.z - at.z;
      const away = hypot(dx, dz) || 1;
      const reach = enemy.size / 2 + 0.7;
      if (away > reach) {
        at.x += (dx / away) * enemy.speed * dt;
        at.z += (dz / away) * enemy.speed * dt;
      }
      at.y = enemy.size / 2 + abs(sin(time * 5 + enemy.phase)) * 0.25;
      enemy.mesh.rotation.y = atan2(dx, dz);
      enemy.bite = max(0, enemy.bite - dt);
      if (away < reach + 0.35 && enemy.bite === 0) {
        enemy.bite = 0.8;
        life -= enemy.size > 2 ? 25 : 10;
      }
      // Keep the swarm from bunching into one cube.
      for (const neighbour of enemies) {
        if (neighbour === enemy) continue;
        const gapX = at.x - neighbour.mesh.position.x;
        const gapZ = at.z - neighbour.mesh.position.z;
        const gap = hypot(gapX, gapZ) || 1;
        const overlap = (enemy.size + neighbour.size) * 0.55 - gap;
        if (overlap <= 0) continue;
        at.x += (gapX / gap) * overlap * 0.1;
        at.z += (gapZ / gap) * overlap * 0.1;
      }
    }

    shots = shots.filter((shot) => {
      const at = shot.mesh.position;
      let hit = null;
      // Several short steps, so a fast shot can't pass through a cube.
      for (let i = 0; i < 4 && !hit; i += 1) {
        at.addScaledVector(shot.velocity, dt / 4);
        hit = enemies.find(({ mesh, size }) => abs(at.x - mesh.position.x) < size * 0.6 && abs(at.y - mesh.position.y) < size * 0.6 && abs(at.z - mesh.position.z) < size * 0.6);
      }
      shot.life -= dt;
      if (hit) {
        hit.strength -= 1;
        score += 10;
        if (hit.strength <= 0) {
          burst(hit);
          hit.mesh.removeFromParent();
          enemies = enemies.filter((enemy) => enemy !== hit);
          if (!power && tripleFor === 0 && random() < 0.2) {
            const mesh = new THREE.Mesh(powerShape, powerPaint);
            mesh.position.set(hit.mesh.position.x, 1, hit.mesh.position.z);
            scene.add(mesh);
            power = { mesh };
          }
        }
      }
      if (!hit && shot.life > 0 && at.y > 0) return true;
      shot.mesh.removeFromParent();
      return false;
    });

    if (power) {
      power.mesh.rotation.y = time * 3;
      if (hypot(power.mesh.position.x - player.x, power.mesh.position.z - player.z) < 1.5) {
        power.mesh.removeFromParent();
        power = null;
        tripleFor = 8;
      }
    }

    if (life <= 0) finish('The cubes got you', `You scored ${score} and reached wave ${wave} of ${WAVES}.`);
    else if (wave === WAVES && !enemies.length) finish('You survived!', `You scored ${score}. The full game never runs out of waves, and you can bring three friends.`);
  }

  function animate(dt) {
    time += dt;
    bits = bits.filter((bit) => {
      bit.velocity.y -= 14 * dt;
      bit.mesh.position.addScaledVector(bit.velocity, dt);
      bit.mesh.position.y = max(0.05, bit.mesh.position.y);
      bit.life -= dt;
      if (bit.life > 0) return true;
      bit.mesh.removeFromParent();
      return false;
    });
    blaster.position.set(0.24, -0.23 + sin(time * 2) * 0.004, -0.55 + (reload / FIRE_GAP) * 0.05);
    scoreText.textContent = `Score ${score}`;
    waveText.textContent = tripleFor > 0 ? `Triple Shot ${Math.ceil(tripleFor)}` : `Wave ${max(1, wave)} of ${WAVES}`;
    health.style.transform = `scaleX(${max(0, life) / 100})`;
  }

  function look(dx, dy, rate) {
    player.yaw -= dx * rate;
    player.pitch = max(-0.9, min(0.9, player.pitch - dy * rate));
  }

  // Mouse: look around and hold to fire. Touch: left half walks, right half looks.
  const fingers = new Map();
  canvas.addEventListener('pointerdown', (event) => {
    if (!playing) return;
    if (event.pointerType === 'mouse') firing = true;
    else {
      touching = true;
      const box = canvas.getBoundingClientRect();
      const role = event.clientX - box.left < box.width / 2 ? 'walk' : 'look';
      fingers.set(event.pointerId, { role, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY });
    }
    if (document.pointerLockElement !== canvas) canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!playing) return;
    if (event.pointerType === 'mouse') {
      if (document.pointerLockElement === canvas || event.buttons) look(event.movementX, event.movementY, 0.0022);
      return;
    }
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    if (finger.role === 'look') look(event.clientX - finger.x, event.clientY - finger.y, 0.006);
    else {
      thumb.x = max(-1, min(1, (event.clientX - finger.startX) / 50));
      thumb.y = max(-1, min(1, (event.clientY - finger.startY) / 50));
    }
    finger.x = event.clientX;
    finger.y = event.clientY;
  });
  const release = (event) => {
    if (event.pointerType === 'mouse') firing = false;
    if (fingers.get(event.pointerId)?.role === 'walk') Object.assign(thumb, { x: 0, y: 0 });
    fingers.delete(event.pointerId);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('keydown', (event) => {
    if (!WASD.test(event.code)) return;
    keys.add(event.code);
    event.preventDefault();
  });
  canvas.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('blur', () => {
    keys.clear();
    firing = false;
  });

  // Pressing Escape gives the mouse back, so pause until the player returns.
  let locked = false;
  const onLockChange = () => {
    const now = document.pointerLockElement === canvas;
    if (locked && !now && playing) {
      playing = false;
      firing = false;
      showPanel(stage, 'Paused', 'The cubes are waiting.', 'Keep playing', play);
    }
    locked = now;
  };
  document.addEventListener('pointerlockchange', onLockChange);

  reset();
  camera.position.set(0, EYE, 0);
  showPanel(stage, 'Survive the cube', 'Hold out for five waves and beat the Boss Cube. Yellow rings give you Triple Shot. With only a keyboard, turn with the left and right arrows and fire with Space.', 'Start', play);

  const stopLoop = runLoop((dt) => {
    if (playing) update(dt);
    animate(dt);
    view.draw();
  });
  return () => {
    playing = false;
    stopLoop();
    document.removeEventListener('pointerlockchange', onLockChange);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    view.dispose();
  };
}

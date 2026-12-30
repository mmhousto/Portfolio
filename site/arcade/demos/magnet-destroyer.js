// A small taste of Magnet Destroyer: flip your polarity and wreck an endless office.
import * as THREE from '../vendor/three.js';
import { element, showPanel, runLoop } from './stage.js';
import { addBlock, createView, material } from './view3d.js';

const HALF_WIDTH = 5;
const SPAWN_Z = -75;
const ROW_GAP = 16;
const LANES = [-3.6, -1.2, 1.2, 3.6];
const MAX_CARRIED = 9;
const PULL_RADIUS = 3.6;
const { PI, abs, cos, floor, hypot, max, min, random, sin } = Math;
const pick = (list) => list[floor(random() * list.length)];
const other = (color) => (color === 'red' ? 'blue' : 'red');

function tileTexture(repeatX, repeatY, background, line) {
  const tile = element('canvas', { width: 128, height: 128 });
  const context = tile.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, 128, 128);
  context.strokeStyle = line;
  context.lineWidth = 3;
  context.strokeRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(tile);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8;
  return texture;
}

export function start(stage) {
  const canvas = element('canvas', { tabIndex: 0, ariaLabel: 'Magnet Destroyer demo' });
  const scoreText = element('span');
  const carryText = element('span');
  stage.replaceChildren(canvas, element('div', { className: 'stage-hud' }, scoreText, carryText));

  const view = createView(canvas, { fov: 55, portraitFov: 78, background: 0x6b696c, fog: [35, 78] });
  const { scene, camera } = view;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x55585e, 2.4));
  const lamp = new THREE.DirectionalLight(0xffffff, 1.4);
  lamp.position.set(-3, 10, 6);
  scene.add(lamp);

  // The office stands still while its textures and furniture slide past.
  const LENGTH = 100;
  const floorTexture = tileTexture(10, LENGTH, '#8d8f92', '#6f7174');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF_WIDTH * 2 + 1, LENGTH), new THREE.MeshLambertMaterial({ map: floorTexture }));
  ground.rotation.x = -PI / 2;
  ground.position.z = -LENGTH / 2 + 12;
  scene.add(ground);
  const wallTexture = tileTexture(LENGTH / 4, 1, '#34383f', '#23262b');
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(LENGTH, 4), new THREE.MeshLambertMaterial({ map: wallTexture }));
    wall.rotation.y = (-side * PI) / 2;
    wall.position.set(side * (HALF_WIDTH + 0.5), 2, ground.position.z);
    scene.add(wall);
  }

  const paint = { red: material(0xe32222, 0x300000), blue: material(0x1f9be8, 0x00182a) };
  const green = material(0x23b04a, 0x03260c);
  const magnet = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), paint.red);
  scene.add(magnet);

  const FURNITURE = {
    chair(group, color) {
      addBlock(group, color, 0.6, 0.1, 0.6, 0, 0, 0);
      addBlock(group, color, 0.6, 0.65, 0.1, 0, 0.35, 0.27);
      for (const x of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) addBlock(group, color, 0.08, 0.45, 0.08, x, -0.25, z);
    },
    desk(group, color) {
      addBlock(group, color, 1.3, 0.1, 0.7, 0, 0.2, 0);
      for (const x of [-0.58, 0.58]) addBlock(group, color, 0.1, 0.65, 0.65, x, -0.15, 0);
    },
    couch(group, color) {
      addBlock(group, color, 1.3, 0.35, 0.65, 0, -0.1, 0);
      addBlock(group, color, 1.3, 0.55, 0.18, 0, 0.25, 0.3);
      for (const x of [-0.65, 0.65]) addBlock(group, color, 0.16, 0.5, 0.65, x, 0, 0);
    },
  };

  const keys = new Set();
  let things = []; // beams, walls and loose furniture coming towards you
  let carried = [];
  let flung = [];
  let debris = [];
  let polarity, speed, distance, nextRow, row, smashed, playing = false;

  function add(kind, mesh, x, z, color) {
    mesh.position.x = x;
    mesh.position.z = z;
    scene.add(mesh);
    things.push({ kind, mesh, color });
  }

  function addFurniture(z, color) {
    const mesh = new THREE.Group();
    FURNITURE[pick(Object.keys(FURNITURE))](mesh, paint[color]);
    mesh.position.y = 0.5;
    mesh.rotation.y = random() * PI * 2;
    add('furniture', mesh, (random() * 2 - 1) * (HALF_WIDTH - 1), z, color);
  }

  function addRow(z) {
    row += 1;
    if (row % 6 === 0) {
      const wall = new THREE.Group();
      addBlock(wall, green, HALF_WIDTH * 2 + 1, 2.4, 0.4, 0, 1.2, 0);
      add('wall', wall, 0, z);
    } else {
      const lanes = [...LANES].sort(() => random() - 0.5).slice(0, 1 + floor(random() * 3));
      for (const x of lanes) {
        const color = pick(['red', 'blue']);
        const beam = new THREE.Group();
        addBlock(beam, paint[color], 0.9, 4, 0.9, 0, 2, 0);
        add('beam', beam, x, z, color);
      }
    }
    // Both colours before every wall, so there is always something to throw.
    for (const color of ['red', 'blue', pick(['red', 'blue'])]) addFurniture(z + 5 + random() * 6, color);
  }

  function burst(position, color, count) {
    for (let i = 0; i < count; i += 1) {
      const size = 0.12 + random() * 0.3;
      const mesh = addBlock(scene, color, size, size, size, position.x + (random() - 0.5) * 2, 0.4 + random() * 1.6, position.z);
      debris.push({ mesh, velocity: new THREE.Vector3((random() - 0.5) * 9, 2 + random() * 6, -4 - random() * 12), life: 1.2 });
    }
  }

  function smashWall(wall) {
    wall.gone = true;
    smashed += 1;
    for (let x = -4; x <= 4; x += 2) burst({ x, z: wall.mesh.position.z }, green, 6);
  }

  function dropCarried(count) {
    for (const piece of carried.splice(0, count)) {
      burst(magnet.position, piece.color === 'red' ? paint.red : paint.blue, 3);
      piece.mesh.removeFromParent();
    }
  }

  function clearScene() {
    for (const { mesh } of [...things, ...carried, ...flung, ...debris]) mesh.removeFromParent();
    things = [];
    carried = [];
    flung = [];
    debris = [];
  }

  function reset() {
    clearScene();
    polarity = 'red';
    magnet.material = paint.red;
    magnet.position.set(0, 0.7, 0);
    speed = 11;
    distance = row = smashed = 0;
    for (let z = -26; z > SPAWN_Z; z -= ROW_GAP) {
      addRow(z);
      nextRow = SPAWN_Z - (z - ROW_GAP); // how far to go before the next row appears
    }
  }

  function play() {
    reset();
    playing = true;
    canvas.focus();
  }

  // Flipping makes everything you carry the same colour as you, so it flies off.
  function flip() {
    if (!playing) return;
    polarity = other(polarity);
    magnet.material = paint[polarity];
    carried.forEach((piece, i) => flung.push({ ...piece, life: 1.3, vx: (i % 3 - 1) * 5 }));
    carried = [];
  }

  function crash(reason) {
    playing = false;
    burst(magnet.position, paint[polarity], 16);
    showPanel(stage, `You scored ${points()}`, `${reason} You smashed ${smashed} ${smashed === 1 ? 'wall' : 'walls'}.`, 'Play again', play);
  }

  const points = () => floor(distance) + smashed * 10;

  function update(dt) {
    speed = min(24, speed + dt * 0.2);
    const step = speed * dt;
    distance += step;
    floorTexture.offset.y = distance % 1; // one tile is one unit long
    wallTexture.offset.x = (distance / 4) % 1;

    nextRow -= step;
    if (nextRow <= 0) {
      addRow(SPAWN_Z);
      nextRow += ROW_GAP;
    }

    const held = (...codes) => (codes.some((code) => keys.has(code)) ? 1 : 0);
    const { position } = magnet;
    position.x += (held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')) * 11 * dt;

    for (const thing of things) {
      const at = thing.mesh.position;
      at.z += step;
      const dx = at.x - position.x;
      const away = hypot(dx, at.z);
      if (thing.kind === 'furniture') {
        if (thing.color === polarity || carried.length >= MAX_CARRIED || away > PULL_RADIUS) continue;
        at.x -= dx * min(1, dt * 9);
        at.z -= at.z * min(1, dt * 9);
        if (away < 1.3) {
          thing.taken = true;
          carried.push(thing);
        }
      } else if (thing.kind === 'beam') {
        if (thing.color === polarity) {
          if (at.z > -10 && at.z < 0) position.x += Math.sign(dx) * min(abs(dx), 1.6 * dt); // matching beams pull you in
        } else if (!thing.hit && abs(at.z) < 0.9 && abs(dx) < 0.95) {
          thing.hit = true;
          if (!carried.length) return crash(`You were ${polarity} and hit a ${thing.color} beam.`);
          dropCarried(carried.length); // the wreckage takes the hit
        }
      } else if (!thing.gone && at.z > -0.9 && at.z < 1) {
        if (!carried.length) return crash('You hit a green wall with nothing to throw at it.');
        smashWall(thing);
        dropCarried(3);
      }
    }
    position.x = max(-HALF_WIDTH + 0.5, min(HALF_WIDTH - 0.5, position.x));

    carried.forEach((piece, i) => {
      const angle = (i / max(4, carried.length)) * PI * 2 + distance * 0.12;
      piece.mesh.position.set(position.x + cos(angle) * 1.05, 0.75 + (i % 3) * 0.3, position.z + sin(angle) * 0.9);
      piece.mesh.rotation.y += dt * 2;
    });

    flung = flung.filter((piece) => {
      const at = piece.mesh.position;
      at.x += piece.vx * dt;
      at.z -= 34 * dt;
      piece.mesh.rotation.x += dt * 9;
      piece.life -= dt;
      const target = things.find((thing) => !thing.gone && thing.kind !== 'furniture' && abs(thing.mesh.position.z - at.z) < 1
        && (thing.kind === 'wall' || abs(thing.mesh.position.x - at.x) < 1));
      if (target?.kind === 'wall') smashWall(target);
      else if (target) {
        target.gone = true;
        burst(target.mesh.position, paint[target.color], 10);
      }
      if (!target && piece.life > 0) return true;
      piece.mesh.removeFromParent();
      return false;
    });

    things = things.filter((thing) => {
      if (thing.taken) return false;
      if (!thing.gone && thing.mesh.position.z < 12) return true;
      thing.mesh.removeFromParent();
      return false;
    });
  }

  function updateDebris(dt) {
    debris = debris.filter((piece) => {
      piece.velocity.y -= 16 * dt;
      piece.mesh.position.addScaledVector(piece.velocity, dt);
      piece.mesh.position.y = max(0.1, piece.mesh.position.y);
      piece.life -= dt;
      if (piece.life > 0) return true;
      piece.mesh.removeFromParent();
      return false;
    });
  }

  // Drag to move, tap to flip.
  let drag = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (drag) return;
    drag = { id: event.pointerId, x: event.clientX, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    drag.x = event.clientX;
    drag.moved += abs(dx);
    if (playing && drag.moved > 8) magnet.position.x += (dx / min(canvas.clientWidth, 700)) * HALF_WIDTH * 2.6;
  });
  const release = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (event.type === 'pointerup' && drag.moved <= 8) flip();
    drag = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') { if (!event.repeat) flip(); }
    else if (/^(Key[AD]|Arrow(Left|Right))$/.test(event.code)) keys.add(event.code);
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('blur', () => keys.clear());

  reset();
  showPanel(stage, 'Flip your polarity, wreck the office',
    'Beams of the other color are deadly. Furniture of the other color sticks to you: flip to fling it through green walls, or keep it as a shield.', 'Start', play);

  const stopLoop = runLoop((dt) => {
    if (playing) update(dt);
    updateDebris(dt);
    camera.position.set(magnet.position.x * 0.55, 6.2, 8.2);
    camera.rotation.set(-0.5, 0, 0);
    scoreText.textContent = `Score ${points()}`;
    carryText.textContent = `Carrying ${carried.length}`;
    view.draw();
  });
  return () => {
    stopLoop();
    view.dispose();
  };
}

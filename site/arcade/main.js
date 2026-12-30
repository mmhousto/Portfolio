// The arcade: a 3D room with one booth per game. Walk up to a booth to play.
import * as THREE from './vendor/three.js';
import { createBooth, createRoom, BOOTH_RADIUS } from './world.js';

const byId = (id) => document.getElementById(id);
const games = JSON.parse(byId('games').textContent);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;

const EYE_HEIGHT = 1.7;
const WALK_SPEED = 6.5;
const ROOM_RADIUS = 14;
const STATUE_RADIUS = 2.4;

const player = { x: 0, z: 11.5, yaw: 0, pitch: 0.04 };
const keys = new Set();
const stick = { x: 0, y: 0 };
let trip = null; // an automatic walk to a booth
let nearby = null;
let stopGame = null;

const canvas = byId('world');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  const link = document.createElement('a');
  link.href = '../#projects';
  link.textContent = 'project list';
  byId('hint').replaceChildren('This browser can’t show the 3D room, but the buttons above still open each game. There is also a plain ', link, '.');
}

// ---- Booths and room ----

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f0b10);
scene.fog = new THREE.Fog(0x0f0b10, 18, 58);
const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 120);
camera.rotation.order = 'YXZ';

const booths = games.map((game) => {
  const angle = ((game.booth - 1) * 60 + 30) * (Math.PI / 180);
  return { game, angle, x: BOOTH_RADIUS * Math.sin(angle), z: -BOOTH_RADIUS * Math.cos(angle) };
});

for (const booth of booths) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = booth.game.title;
  button.addEventListener('click', () => (renderer ? travelTo(booth) : openGame(booth.game)));
  byId('booths').append(button);
  booth.button = button;
}

// ---- Moving around ----

function travelTo(booth) {
  const distance = BOOTH_RADIUS - 8.2;
  const to = { x: distance * Math.sin(booth.angle), z: -distance * Math.cos(booth.angle), yaw: -booth.angle, pitch: 0.06 };
  // Turn the short way round.
  to.yaw = player.yaw + Math.atan2(Math.sin(to.yaw - player.yaw), Math.cos(to.yaw - player.yaw));
  if (reducedMotion) Object.assign(player, to);
  else trip = { from: { ...player }, to, progress: 0 };
}

function updatePlayer(dt) {
  if (trip) {
    trip.progress = Math.min(1, trip.progress + dt / 1.1);
    const eased = trip.progress * trip.progress * (3 - 2 * trip.progress);
    for (const key of ['x', 'z', 'yaw', 'pitch']) player[key] = trip.from[key] + (trip.to[key] - trip.from[key]) * eased;
    if (trip.progress === 1) trip = null;
  } else {
    const held = (...codes) => (codes.some((code) => keys.has(code)) ? 1 : 0);
    const turn = held('ArrowRight', 'KeyE') - held('ArrowLeft', 'KeyQ');
    player.yaw -= turn * 2 * dt;
    let right = held('KeyD') - held('KeyA') + stick.x;
    let forward = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') - stick.y;
    const length = Math.max(1, Math.hypot(right, forward));
    right /= length;
    forward /= length;
    player.x += (right * Math.cos(player.yaw) - forward * Math.sin(player.yaw)) * WALK_SPEED * dt;
    player.z += (-right * Math.sin(player.yaw) - forward * Math.cos(player.yaw)) * WALK_SPEED * dt;
  }

  // Stay inside the room and outside the statue in the middle.
  const fromCentre = Math.hypot(player.x, player.z);
  if (fromCentre > 0.001) {
    const allowed = Math.min(ROOM_RADIUS, Math.max(STATUE_RADIUS, fromCentre));
    player.x *= allowed / fromCentre;
    player.z *= allowed / fromCentre;
  }
  camera.position.set(player.x, EYE_HEIGHT, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
}

function updateNearby() {
  let closest = null;
  let best = 8.5;
  for (const booth of booths) {
    const dx = booth.x - player.x;
    const dz = booth.z - player.z;
    const distance = Math.hypot(dx, dz);
    const facing = (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / distance;
    if (distance < best && facing > 0.45) {
      closest = booth;
      best = distance;
    }
  }
  if (closest === nearby) return;
  nearby?.button.removeAttribute('aria-current');
  nearby = closest;
  byId('card').hidden = !nearby;
  byId('hint').hidden = Boolean(nearby);
  if (!nearby) return;
  const { game, button } = nearby;
  button.setAttribute('aria-current', 'true');
  byId('card-title').textContent = game.title;
  byId('card-description').textContent = game.description;
  byId('card-offer').textContent = game.playUrl && touch ? `${game.offer}. Works best on a computer.` : `${game.offer}.`;
  byId('card-store').textContent = game.storeLabel;
  byId('card-store').href = game.storeUrl;
}

function setUpControls() {
  addEventListener('keydown', (event) => {
    if (byId('player').open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Enter' && nearby && document.activeElement === document.body) {
      event.preventDefault(); // otherwise this key press also clicks a button in the player
      openGame(nearby.game);
      return;
    }
    if (/^(Arrow|Key[WASDQE]$)/.test(event.code)) {
      keys.add(event.code);
      trip = null;
    }
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => keys.clear());

  // Drag to look; a click or tap on a booth's screen plays it.
  let drag = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (drag) return;
    document.activeElement?.blur();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved < 6) return;
    trip = null;
    player.yaw += dx * 0.004;
    player.pitch = Math.max(-0.7, Math.min(0.8, player.pitch + dy * 0.004));
  });
  const endDrag = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (event.type === 'pointerup' && drag.moved < 6) clickBooth(event);
    drag = null;
    canvas.classList.remove('is-dragging');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  const pad = byId('stick');
  const knob = pad.firstElementChild;
  let finger = null;
  const moveStick = (event) => {
    if (event.pointerId !== finger) return;
    const box = pad.getBoundingClientRect();
    const reach = box.width / 2;
    let x = (event.clientX - box.left - reach) / reach;
    let y = (event.clientY - box.top - reach) / reach;
    const length = Math.max(1, Math.hypot(x, y));
    x /= length;
    y /= length;
    Object.assign(stick, { x, y });
    knob.style.transform = `translate(${x * reach * 0.6}px, ${y * reach * 0.6}px)`;
  };
  const releaseStick = (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    Object.assign(stick, { x: 0, y: 0 });
    knob.style.transform = '';
  };
  pad.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    finger = event.pointerId;
    trip = null;
    pad.setPointerCapture(finger);
    moveStick(event);
  });
  pad.addEventListener('pointermove', moveStick);
  pad.addEventListener('pointerup', releaseStick);
  pad.addEventListener('pointercancel', releaseStick);
}

const raycaster = new THREE.Raycaster();
function clickBooth(event) {
  const point = new THREE.Vector2((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
  raycaster.setFromCamera(point, camera);
  const [hit] = raycaster.intersectObjects(booths.map((booth) => booth.screen));
  const booth = booths.find((candidate) => candidate.screen === hit?.object);
  if (!booth) return;
  if (booth === nearby) openGame(booth.game);
  else travelTo(booth);
}

// ---- Playing a game ----

async function openGame(game) {
  const dialog = byId('player');
  const stage = byId('stage');
  if (dialog.open) return;
  keys.clear();
  byId('player-title').textContent = game.title;
  byId('player-controls').textContent = game.controls;
  dialog.showModal();

  if (game.playUrl) {
    const frame = document.createElement('iframe');
    frame.title = game.title;
    frame.allow = 'autoplay; fullscreen; gamepad';
    // Lets the game run and save, but not take over the whole tab.
    frame.sandbox = 'allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-forms';
    frame.src = game.playUrl;
    stage.replaceChildren(frame);
    frame.focus();
    return;
  }
  try {
    const demo = await import(`./demos/${game.slug}.js`);
    if (dialog.open) stopGame = demo.start(stage);
  } catch (error) {
    console.error(error);
    const message = document.createElement('p');
    message.className = 'stage-panel';
    message.textContent = 'This demo could not start in your browser.';
    stage.replaceChildren(message);
  }
}

byId('play').addEventListener('click', () => nearby && openGame(nearby.game));
byId('close').addEventListener('click', () => byId('player').close());
byId('fullscreen').hidden = !document.fullscreenEnabled;
byId('fullscreen').addEventListener('click', () => byId('stage').requestFullscreen());
byId('player').addEventListener('close', () => {
  stopGame?.();
  stopGame = null;
  byId('stage').replaceChildren(); // removing the frame unloads the game
});

// ---- Start ----

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 84 : 68;
  camera.updateProjectionMatrix();
}

async function start() {
  await document.fonts.load('700 64px Rubik').catch(() => {}); // the signs are drawn with it
  const updates = [createRoom(scene)];
  for (const booth of booths) {
    const built = createBooth(booth.game);
    built.group.position.set(booth.x, 0, booth.z);
    built.group.rotation.y = -booth.angle;
    scene.add(built.group);
    booth.screen = built.screen;
    updates.push((time) => built.update(time, player, booth));
  }
  setUpControls();
  addEventListener('resize', resize);
  resize();
  byId('hint').textContent = touch
    ? 'Use the stick to walk and drag to look around. Walk up to a game to play it.'
    : 'Walk with W A S D or the arrow keys, and drag to look around. Walk up to a game to play it.';

  let last = performance.now();
  let time = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (byId('player').open) return; // leave the graphics card to the game
    if (!reducedMotion) time += dt;
    updatePlayer(dt);
    updateNearby();
    for (const update of updates) update(time);
    renderer.render(scene, camera);
  });
}

if (renderer) start();

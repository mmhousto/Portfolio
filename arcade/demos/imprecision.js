// A small archery range in the style of Imprecision: ten arrows, three targets.
import * as THREE from '../vendor/three.js';
import { element, showPanel, runLoop } from './stage.js';

const ARROWS = 10;
const GRAVITY = 9.8;
const STAR_SCORES = [40, 60, 80];
const RINGS = [['#f5c83a', 10], ['#d8322c', 8], ['#2f7fd6', 6], ['#1d1d22', 4], ['#f4f1ea', 2]]; // centre first
const TARGET_RADIUS = 1.1;
const { PI, sin, cos, min, max, floor, hypot } = Math;

export function start(stage) {
  const canvas = element('canvas', { tabIndex: 0, ariaLabel: 'Imprecision archery demo' });
  const status = element('div', { ariaLive: 'polite' });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  stage.replaceChildren(canvas, element('div', { className: 'stage-controls' }, status));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101c3f);
  scene.fog = new THREE.Fog(0x101c3f, 25, 75);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 1.7, 0);
  scene.add(camera, new THREE.HemisphereLight(0x9db4ff, 0x20351f, 1.8));
  const moonlight = new THREE.DirectionalLight(0xffe2b8, 1.6);
  moonlight.position.set(-6, 10, 8);
  scene.add(moonlight);

  const material = (color) => new THREE.MeshLambertMaterial({ color });
  const block = new THREE.BoxGeometry(1, 1, 1);
  const wood = material(0x5a3a20);
  const greens = [material(0x1f6b2a), material(0x2c8a37), material(0x2f7a2a)];
  function addBlock(parent, blockMaterial, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(block, blockMaterial);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  addBlock(scene, greens[2], 120, 1, 140, 0, -0.5, -40);
  addBlock(scene, material(0x8a6a3c), 3.4, 0.04, 60, 0, 0.01, -28);
  addBlock(scene, new THREE.MeshBasicMaterial({ color: 0xf3eed6, fog: false }), 6, 6, 1, 22, 26, -80);
  for (let i = 0; i < 44; i += 1) {
    const side = i % 2 ? 1 : -1;
    const x = side * (8 + ((i * 5.3) % 17));
    const z = -4 - ((i * 7.9) % 58);
    const size = 0.9 + (i % 5) * 0.18;
    addBlock(scene, wood, 0.5 * size, 1.8 * size, 0.5 * size, x, 0.9 * size, z);
    for (let layer = 0; layer < 3; layer += 1) {
      const width = (2.5 - layer * 0.7) * size;
      addBlock(scene, greens[(i + layer) % 2], width, 0.95 * size, width, x, (2.2 + layer * 0.95) * size, z);
    }
  }

  const targets = [[-3.5, 1.9, -14, 0], [3.2, 2.2, -21, 1.6], [0, 2.8, -30, 2.6]].map(([x, y, z, sway]) => {
    const group = new THREE.Group();
    RINGS.forEach(([color], i) => {
      const radius = (TARGET_RADIUS * (i + 1)) / RINGS.length;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.2 - i * 0.02, 32), material(color));
      ring.rotation.x = PI / 2;
      group.add(ring);
    });
    for (const post of [-0.8, 0.8]) addBlock(group, wood, 0.14, y + 0.6, 0.14, post, -y / 2 + 0.3, -0.2);
    group.position.set(x, y, z);
    scene.add(group);
    return { group, x, sway };
  });

  function createArrow() {
    const arrow = new THREE.Group(); // points along -z
    addBlock(arrow, wood, 0.03, 0.03, 0.85, 0, 0, 0);
    addBlock(arrow, material(0xc9ced6), 0.06, 0.06, 0.1, 0, 0, -0.46);
    addBlock(arrow, material(0xd8322c), 0.14, 0.02, 0.14, 0, 0, 0.36);
    addBlock(arrow, material(0xd8322c), 0.02, 0.14, 0.14, 0, 0, 0.36);
    return arrow;
  }

  const bow = new THREE.Group();
  for (let i = -5; i <= 5; i += 1) addBlock(bow, wood, 0.03, 0.075, 0.035, 0, i * 0.07, i * i * 0.0052);
  bow.position.set(0.16, -0.17, -0.62);
  bow.rotation.z = -0.25;
  const nocked = createArrow();
  nocked.scale.setScalar(0.62);
  bow.add(nocked);
  camera.add(bow);
  const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xf4f1ea }));
  bow.add(string);
  const sight = new THREE.Mesh(new THREE.RingGeometry(0.0045, 0.0065, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, fog: false }));
  sight.position.z = -0.6;
  camera.add(sight);

  const aim = { yaw: 0, pitch: 0.03 };
  const keys = new Set();
  let flying = [];
  let landed = [];
  let left, score, power, drawing, playing, time = 0;

  const say = (text) => { status.textContent = `${text} Score ${score}, ${left} ${left === 1 ? 'arrow' : 'arrows'} left.`; };

  function reset() {
    for (const { arrow } of [...flying, ...landed]) arrow.removeFromParent();
    flying = [];
    landed = [];
    left = ARROWS;
    score = power = 0;
    drawing = false;
    playing = true;
    say('Aim above the far targets, because arrows drop.');
    canvas.focus();
  }

  function fire() {
    if (!drawing) return;
    drawing = false;
    if (power > 0.15 && left > 0) {
      const arrow = createArrow();
      const direction = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
      arrow.position.copy(camera.position).addScaledVector(direction, 0.7);
      scene.add(arrow);
      flying.push({ arrow, velocity: direction.multiplyScalar(14 + 34 * power) });
      left -= 1;
      say('');
    }
    power = 0;
  }

  // Returns true once the arrow has stopped.
  function moveArrow({ arrow, velocity }, dt) {
    const before = arrow.position.clone();
    velocity.y -= GRAVITY * dt;
    arrow.position.addScaledVector(velocity, dt);
    arrow.lookAt(before); // for objects, lookAt turns +z, so the tip (-z) leads
    for (const { group } of targets) {
      const face = group.position.z + 0.1;
      if (before.z < face || arrow.position.z > face) continue;
      const share = (before.z - face) / (before.z - arrow.position.z);
      const hit = before.lerp(arrow.position, share);
      const distance = hypot(hit.x - group.position.x, hit.y - group.position.y);
      if (distance > TARGET_RADIUS) return false;
      const points = RINGS[min(RINGS.length - 1, floor((distance / TARGET_RADIUS) * RINGS.length))][1];
      score += points;
      arrow.position.copy(hit);
      group.attach(arrow); // rides along with a moving target
      say(points === 10 ? 'Bullseye!' : `${points} points.`);
      return true;
    }
    if (arrow.position.y > 0.05 && arrow.position.z > -75) return false;
    say('Missed.');
    return true;
  }

  function update(dt) {
    time += dt;
    const turn = 0.5 * dt;
    if (keys.has('ArrowLeft')) aim.yaw += turn;
    if (keys.has('ArrowRight')) aim.yaw -= turn;
    if (keys.has('ArrowUp')) aim.pitch += turn;
    if (keys.has('ArrowDown')) aim.pitch -= turn;
    aim.yaw = min(0.6, max(-0.6, aim.yaw));
    aim.pitch = min(0.4, max(-0.25, aim.pitch));
    // Your hands are never perfectly still.
    camera.rotation.set(aim.pitch + sin(time * 1.7) * 0.0025, aim.yaw + cos(time * 1.3) * 0.0025, 0);

    if (drawing) power = min(1, power + dt / 0.9);
    const pull = power * 0.2;
    nocked.visible = left > 0;
    nocked.position.z = -0.05 + pull;
    const points = string.geometry.attributes.position;
    points.setXYZ(0, 0, 0.36, 0.13);
    points.setXYZ(1, 0, 0, 0.17 + pull);
    points.setXYZ(2, 0, -0.36, 0.13);
    points.needsUpdate = true;
    sight.scale.setScalar(2.4 - power * 1.4);

    for (const target of targets) target.group.position.x = target.x + sin(time * 0.8 + target.sway) * target.sway;
    flying = flying.filter((shot) => {
      if (!moveArrow(shot, dt)) return true;
      landed.push(shot);
      return false;
    });

    if (playing && left === 0 && !flying.length) {
      playing = false;
      const stars = STAR_SCORES.filter((needed) => score >= needed).length;
      showPanel(stage, `${score} points, ${stars} of 3 stars`, 'The full game has 50 Precision levels and a story where the targets fight back.', 'Shoot again', reset);
    }
  }

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width && height && (canvas.dataset.size !== `${width}x${height}`)) {
      canvas.dataset.size = `${width}x${height}`;
      renderer.setPixelRatio(min(devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = camera.aspect < 1 ? 70 : 50;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }

  // Moving the pointer turns the view, so a finger can start anywhere.
  let last = null;
  canvas.addEventListener('pointermove', (event) => {
    if (last && playing && last.id === event.pointerId) {
      aim.yaw -= (event.clientX - last.x) * 0.0016;
      aim.pitch -= (event.clientY - last.y) * 0.0016;
    }
    last = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerleave', () => { last = null; });
  const pull = () => { if (playing && left > 0) drawing = true; };
  canvas.addEventListener('pointerdown', (event) => {
    last = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    pull();
  });
  canvas.addEventListener('pointerup', fire);
  canvas.addEventListener('pointercancel', () => { drawing = false; power = 0; });
  canvas.addEventListener('keydown', (event) => {
    if (event.key.startsWith('Arrow')) keys.add(event.key);
    else if (event.code === 'Space') { if (!event.repeat) pull(); } else return;
    event.preventDefault();
  });
  canvas.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    if (event.code === 'Space') fire();
  });
  canvas.addEventListener('blur', () => { keys.clear(); drawing = false; power = 0; });

  reset();
  const stopLoop = runLoop((dt) => {
    update(dt);
    draw();
  });
  return () => {
    stopLoop();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}

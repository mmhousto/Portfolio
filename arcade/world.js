// Everything you see in the arcade room: floor, sign, statue and themed booths.
import * as THREE from './vendor/three.js';
import { ILLUSIONS, FRAGMENT_COMMON } from './illusions.js';

export const BOOTH_RADIUS = 17;
const MAGENTA = 0xff00ff;
const { PI, sin, cos, abs } = Math;

const lit = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, emissive });
const neon = (color) => new THREE.MeshBasicMaterial({ color });

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
const box = (parent, material, w, h, d, x, y, z) => add(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);

function drawTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const glowTexture = drawTexture(128, 128, (context) => {
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
});

function addGlow(parent, color, size, x, y, z) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sprite.scale.set(size, size, 1);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  return sprite;
}

function addSign(parent, text, color, y) {
  const texture = drawTexture(1024, 160, (context) => {
    context.font = '700 96px Rubik, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = color;
    context.shadowBlur = 28;
    context.fillStyle = color;
    context.fillText(text, 512, 84, 980);
    context.shadowBlur = 0;
    context.fillStyle = '#fff';
    context.globalAlpha = 0.75;
    context.fillText(text, 512, 84, 980);
  });
  add(parent, new THREE.PlaneGeometry(7.2, 1.125), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }), 0, y, 0.15);
}

// ---- The room ----

const WELCOME = {
  W: ['1...1', '1...1', '1.1.1', '1.1.1', '11111'],
  E: ['11111', '1....', '1111.', '1....', '11111'],
  L: ['1....', '1....', '1....', '1....', '11111'],
  C: ['11111', '1....', '1....', '1....', '11111'],
  O: ['11111', '1...1', '1...1', '1...1', '11111'],
  M: ['11111', '1.1.1', '1.1.1', '1...1', '1...1'],
};

export function createRoom(scene) {
  scene.add(new THREE.HemisphereLight(0xc9a6d6, 0x1a0f1d, 1.1));

  const tiles = drawTexture(256, 256, (context) => {
    context.fillStyle = '#2a1c2e';
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = '#0c070d';
    context.lineWidth = 6;
    context.strokeRect(0, 0, 256, 256);
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(90, 90);
  const floor = add(scene, new THREE.PlaneGeometry(130, 130), new THREE.MeshLambertMaterial({ map: tiles }));
  floor.rotation.x = -PI / 2;

  // WELCOME in blocks, like the banner on the portfolio page.
  const sign = new THREE.Group();
  const block = new THREE.BoxGeometry(0.62, 0.62, 0.62);
  const magenta = neon(MAGENTA);
  [...'WELCOME'].forEach((letter, index) => {
    WELCOME[letter].forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === '1') add(sign, block, magenta, (index - 3) * 3.8 + (x - 2) * 0.62, (4 - y) * 0.62, 0);
    }));
  });
  sign.position.set(0, 12.5, -25);
  scene.add(sign);
  addGlow(scene, MAGENTA, 38, 0, 13.5, -26).material.opacity = 0.55;
  const wash = new THREE.PointLight(MAGENTA, 260, 40);
  wash.position.set(0, 9, -20);
  scene.add(wash);

  // A joystick in the middle of the room.
  const dark = lit(0x34203a);
  add(scene, new THREE.CylinderGeometry(1.5, 1.8, 0.7, 6), dark, 0, 0.35, 0);
  add(scene, new THREE.TorusGeometry(1.55, 0.05, 8, 6), neon(MAGENTA), 0, 0.72, 0).rotation.set(PI / 2, 0, PI / 6);
  const lever = new THREE.Group();
  lever.position.y = 0.7;
  add(lever, new THREE.CylinderGeometry(0.13, 0.13, 1.5, 12), lit(0xb9a9bd), 0, 0.75, 0);
  add(lever, new THREE.SphereGeometry(0.46, 24, 16), lit(0xff2fd0, 0x7a0060), 0, 1.75, 0);
  scene.add(lever);

  // Glowing cubes drifting overhead.
  const cubes = [];
  const cube = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  for (let i = 0; i < 26; i += 1) {
    const angle = i * 2.4;
    const radius = 7 + ((i * 7.3) % 27);
    const mesh = add(scene, cube, magenta, radius * sin(angle), 6.5 + ((i * 3.7) % 9), radius * cos(angle));
    mesh.add(addGlow(mesh, MAGENTA, 2.6, 0, 0, 0));
    cubes.push({ mesh, y: mesh.position.y });
  }

  return (time) => {
    lever.rotation.set(sin(time * 0.7) * 0.22, 0, cos(time * 0.9) * 0.22);
    cubes.forEach(({ mesh, y }, i) => {
      mesh.position.y = y + sin(time * 0.5 + i) * 0.4;
      mesh.rotation.set(time * 0.2 + i, time * 0.25, 0);
    });
  };
}

// ---- Booths ----
// Each theme adds its props to the booth and returns a function that moves them.
// In a booth, +z points to the middle of the room and the screen is at z = 0.

const THEMES = {
  zombcube: {
    color: '#ff2a2a',
    floor: 0x2b1518,
    build(group) {
      add(group, new THREE.TorusGeometry(3.3, 0.14, 8, 48), neon(0xff1010), 0, 0.12, 3.4).rotation.x = PI / 2;
      const eye = neon(0xff5a1f);
      const cubes = [[-5, 1.5, 0x7a1414], [-4.3, 3.9, 0x1f5a22], [5, 1.4, 0x1f5a22], [4.4, 3.8, 0x7a1414], [-6.3, 3, 0x1f5a22], [6.4, 3, 0x7a1414]].map(([x, z, color], i) => {
        const cube = new THREE.Group();
        const size = 1.1 + (i % 3) * 0.2;
        box(cube, lit(color, new THREE.Color(color).multiplyScalar(0.25)), size, size, size, 0, 0, 0);
        for (const side of [-1, 1]) {
          box(cube, eye, 0.26, 0.09, 0.05, side * 0.24, 0.14, size / 2).rotation.z = side * 0.45;
        }
        box(cube, eye, 0.55, 0.08, 0.05, 0, -0.22, size / 2);
        cube.position.set(x, size / 2, z);
        group.add(cube);
        return { cube, rest: size / 2 };
      });
      // The cubes watch you and hop.
      return (time, local) => cubes.forEach(({ cube, rest }, i) => {
        cube.position.y = rest + abs(sin(time * 2.2 + i * 1.3)) * 0.35;
        cube.rotation.y = Math.atan2(local.x - cube.position.x, local.z - cube.position.z);
      });
    },
  },

  kaleidoscope: {
    color: '#7df0ff',
    floor: 0x17212e,
    build(group, screen) {
      // The real Mirror Bloom illusion, slowed down, in place of a picture.
      const time = { value: 4 };
      screen.material = new THREE.ShaderMaterial({
        uniforms: { t: time },
        vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 at; uniform float t; ${FRAGMENT_COMMON} ${ILLUSIONS.find((item) => item.name === 'Mirror Bloom').source}
          void main() { gl_FragColor = vec4(clamp(illusion((at * 2.0 - 1.0) * vec2(1.7778, 1.0), t), 0.0, 1.0), 1.0); }`,
      });
      const flowers = [-5, 5].map((x) => {
        const flower = new THREE.Group();
        for (let ring = 0; ring < 3; ring += 1) {
          const petals = 6 + ring * 2;
          for (let i = 0; i < petals; i += 1) {
            const petal = add(flower, new THREE.TorusGeometry(0.42 + ring * 0.12, 0.025, 6, 24), neon(ring % 2 ? 0xff3fb4 : 0x4fe3ff));
            const angle = (i / petals) * PI * 2;
            petal.position.set(cos(angle) * (0.35 + ring * 0.38), sin(angle) * (0.35 + ring * 0.38), 0);
          }
        }
        flower.position.set(x, 2.6, 1.8);
        group.add(flower);
        return flower;
      });
      return (now) => {
        time.value = 4 + now * 0.4;
        flowers.forEach((flower, i) => { flower.rotation.z = now * (i ? 0.15 : -0.15); });
      };
    },
  },

  'magnet-destroyer': {
    color: '#ff5b4d',
    floor: 0x2a2d33,
    build(group) {
      const magnet = new THREE.Group();
      const red = lit(0xd21f1f, 0x3a0505);
      add(magnet, new THREE.TorusGeometry(1, 0.32, 12, 24, PI), red);
      for (const x of [-1, 1]) {
        add(magnet, new THREE.CylinderGeometry(0.32, 0.32, 0.9, 16), red, x, -0.45, 0);
        add(magnet, new THREE.CylinderGeometry(0.33, 0.33, 0.4, 16), lit(0xd9dde2), x, -1.1, 0);
      }
      magnet.position.set(-5, 3.2, 2);
      group.add(magnet);
      const steel = lit(0x9aa3ad);
      const scraps = Array.from({ length: 14 }, (_, i) => {
        const shape = [new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.TorusGeometry(0.17, 0.07, 6, 6), new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8)][i % 3];
        return add(group, shape, steel);
      });
      box(group, lit(0xb81818), 2.2, 2.2, 2.2, 5.2, 1.1, 1.6);
      add(group, new THREE.SphereGeometry(0.5, 20, 14), lit(0xe02020, 0x400000), 5.2, 2.7, 1.6);
      return (time) => {
        magnet.rotation.set(0.15, sin(time * 0.6) * 0.5, sin(time * 0.8) * 0.12);
        scraps.forEach((scrap, i) => {
          const pull = (time * 0.22 + i / scraps.length) % 1; // rises to the magnet, then drops back
          const swirl = i * 2.4 + time;
          const width = 1.5 * (1 - pull);
          scrap.position.set(-5 + cos(swirl) * width, 0.2 + pull * 1.7, 2 + sin(swirl) * width);
          scrap.rotation.set(time + i, time * 1.3, 0);
        });
      };
    },
  },

  'paddle-balls': {
    color: '#5f8bff',
    floor: 0x1e1a4a,
    build(group) {
      const paddle = new THREE.BoxGeometry(0.28, 1.7, 0.5);
      const left = add(group, paddle, neon(0x47f0ff), -5.8, 2, 2.4);
      const right = add(group, paddle, neon(0xffb21f), 5.8, 2, 2.4);
      const ball = add(group, new THREE.SphereGeometry(0.26, 20, 14), neon(0xffffff));
      ball.add(addGlow(ball, 0x47f0ff, 1.8, 0, 0, 0));
      return (time) => {
        const lap = (time * 0.45) % 2;
        const across = lap < 1 ? lap : 2 - lap;
        ball.position.set(-5.5 + across * 11, 1.2 + 4.3 * 4 * across * (1 - across) * 0.95, 2.4); // gravity makes it arc
        left.position.y = 1.4 + sin(time * 1.4) * 0.25;
        right.position.y = 1.4 + cos(time * 1.4) * 0.25;
      };
    },
  },

  imprecision: {
    color: '#38b6ff',
    floor: 0x1f4a22,
    build(group) {
      const trunk = lit(0x5a3a20);
      const leaves = [lit(0x1f6b2a), lit(0x2c8a37)];
      for (const [x, z, size] of [[-5.6, 0.6, 1.25], [-6.6, 3, 0.9], [5.9, 0.4, 1.1], [7, 2.7, 1.3]]) {
        box(group, trunk, 0.45 * size, 1.6 * size, 0.45 * size, x, 0.8 * size, z);
        for (let layer = 0; layer < 3; layer += 1) {
          const width = (2.1 - layer * 0.6) * size;
          box(group, leaves[layer % 2], width, 0.8 * size, width, x, (1.9 + layer * 0.8) * size, z);
        }
      }
      const target = new THREE.Group();
      ['#f4f1ea', '#1d1d22', '#2f7fd6', '#d8322c', '#f5c83a'].forEach((color, i) => {
        add(target, new THREE.CylinderGeometry(0.95 - i * 0.18, 0.95 - i * 0.18, 0.1 + i * 0.02, 28), lit(color)).rotation.x = PI / 2;
      });
      box(target, trunk, 0.14, 2, 0.14, 0, -1, -0.12);
      target.position.set(4.4, 1.6, 3.2);
      target.rotation.y = -0.5;
      group.add(target);
      // A torch by the screen.
      box(group, trunk, 0.18, 2, 0.18, -4.3, 1, 2.6);
      const flame = box(group, neon(0xff9a2a), 0.34, 0.5, 0.34, -4.3, 2.25, 2.6);
      const glow = addGlow(group, 0xff7a1a, 3, -4.3, 2.3, 2.6);
      return (time) => {
        flame.scale.y = 1 + sin(time * 5) * 0.12;
        glow.material.opacity = 0.8 + sin(time * 3.1) * 0.1;
      };
    },
  },

  ricomet: {
    color: '#35f0ff',
    floor: 0x1c1140,
    build(group) {
      const grid = new THREE.GridHelper(8, 10, 0x8a5cff, 0x4a2f9c);
      grid.position.set(0, 0.13, 3.4);
      group.add(grid);
      const pink = neon(0xff35c4);
      const enemies = [[-5, 2.2, 1.6, 3], [5.2, 3.2, 1.4, 6], [-6, 4, 2.4, 6], [6, 1.6, 2.6, 3]].map(([x, y, z, sides]) => add(group, new THREE.TorusGeometry(0.55, 0.06, 6, sides), pink, x, y, z));
      const comet = add(group, new THREE.SphereGeometry(0.22, 16, 12), neon(0xeaffff));
      const trail = Array.from({ length: 14 }, () => addGlow(group, 0x35f0ff, 1, 0, 0, 0));
      // Triangle waves bounce it between the walls.
      const bounce = (value) => abs(((value % 2) + 2) % 2 - 1);
      const place = (object, time) => object.position.set(-4 + bounce(time * 0.37) * 8, 0.6, 0.8 + bounce(time * 0.61) * 5.2);
      return (time) => {
        place(comet, time);
        trail.forEach((sprite, i) => {
          place(sprite, time - i * 0.035);
          sprite.scale.setScalar(1.3 - i * 0.075);
        });
        enemies.forEach((enemy, i) => { enemy.rotation.set(time * 0.4, time * 0.6 + i, 0); });
      };
    },
  },
};

export function createBooth(game) {
  const theme = THEMES[game.slug];
  const group = new THREE.Group();
  const frame = neon(theme.color);

  add(group, new THREE.CylinderGeometry(4.7, 4.9, 0.1, 48), lit(theme.floor), 0, 0.05, 3.4);
  const edge = add(group, new THREE.TorusGeometry(4.8, 0.04, 6, 64), frame, 0, 0.1, 3.4);
  edge.rotation.x = PI / 2;

  box(group, lit(0x1a121d), 7.1, 4.3, 0.3, 0, 3.05, -0.2);
  const screen = add(group, new THREE.PlaneGeometry(6.4, 3.6), new THREE.MeshBasicMaterial({ color: 0x222222 }), 0, 3.05, 0);
  for (const y of [-1.95, 1.95]) box(group, frame, 6.98, 0.08, 0.1, 0, 3.05 + y, 0);
  for (const x of [-3.45, 3.45]) box(group, frame, 0.08, 3.98, 0.1, x, 3.05, 0);
  addSign(group, game.title, theme.color, 5.85);

  const light = new THREE.PointLight(theme.color, 55, 15);
  light.position.set(0, 4.4, 3.6);
  group.add(light);

  const animate = theme.build(group, screen);
  if (screen.material.isMeshBasicMaterial) {
    new THREE.TextureLoader().load(`../images/${game.image}`, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      screen.material.dispose();
      screen.material = new THREE.MeshBasicMaterial({ map: texture });
    });
  }

  const local = new THREE.Vector3();
  return {
    group,
    screen,
    update(time, player) {
      local.set(player.x, 0, player.z);
      group.worldToLocal(local);
      animate(time, local);
    },
  };
}

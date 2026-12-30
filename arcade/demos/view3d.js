// The renderer, scene and camera shared by the 3D demos.
import * as THREE from '../vendor/three.js';

const cube = new THREE.BoxGeometry(1, 1, 1);

export const material = (color, emissive = 0) => new THREE.MeshLambertMaterial({ color, emissive });

export function addBlock(parent, blockMaterial, w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(cube, blockMaterial);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createView(canvas, { fov, portraitFov, background, fog }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(background, ...fog);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 150);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  let size = '';

  return {
    scene,
    camera,
    draw() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (width && height && size !== `${width}x${height}`) {
        size = `${width}x${height}`;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.fov = camera.aspect < 1 ? portraitFov : fov;
        camera.updateProjectionMatrix();
      }
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

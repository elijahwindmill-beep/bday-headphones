// 3D headphones: drag sideways to turn. Bundled to ../scene.js (see README).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const box = document.getElementById('stage');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const START = 0.72;

async function run() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(3, 1.5, -2); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(22, 1, 0.05, 5);
  cam.position.set(0, 0.1, 0.61); cam.lookAt(0, 0.009, 0);

  const { scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('headphones.glb');
  model.traverse(o => {
    if (o.isMesh && o.material.name.endsWith('_clear'))
      o.material = new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .04, transparent: true, opacity: .16, clearcoat: 1, clearcoatRoughness: .03, depthWrite: false });
    // Dark parts read as grey under room light: hold their reflections down
    else if (o.isMesh && /_(pu|pad|fabric|mesh|plastic_black|port_dark)$/.test(o.material.name)) o.material.envMapIntensity = .35;
    else if (o.isMesh && /_module2?$/.test(o.material.name)) o.material.color.multiplyScalar(4);
  });
  const b = new THREE.Box3().setFromObject(model);
  model.position.sub(b.getCenter(new THREE.Vector3()));
  const turn = new THREE.Group(); turn.add(model); scene.add(turn);

  let user = 0, vel = 0, drag = null, seen = true, prev = 0, t = 0;
  const pose = () => { turn.rotation.y = START + user + (still ? 0 : Math.sin(t * .5) * .16); renderer.render(scene, cam); };
  const size = () => { const n = box.clientWidth, h = box.clientHeight; renderer.setSize(n, h, false); cam.aspect = n / h; cam.updateProjectionMatrix(); pose(); };
  box.append(renderer.domElement);
  new ResizeObserver(size).observe(box); size();
  box.classList.add('live');

  box.addEventListener('pointerdown', e => { drag = { x: e.clientX, at: e.timeStamp }; vel = 0; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const d = (e.clientX - drag.x) * .009, dt = Math.max(1, e.timeStamp - drag.at) / 1000;
    user += d; vel = vel * .6 + d / dt * .4; drag = { x: e.clientX, at: e.timeStamp };
  });
  const up = e => { if (drag && e.timeStamp - drag.at > 80) vel = 0; drag = null; };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('keydown', e => { const k = { ArrowLeft: -.25, ArrowRight: .25 }[e.key]; if (k) { user += k; e.preventDefault(); } });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(box);
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now;
    if (!seen) return;
    if (!drag) { user += vel * dt; vel *= Math.exp(-3.5 * dt); if (!vel || Math.abs(vel) < .02) vel = 0; t += dt; }
    pose();
  });
}
run().catch(() => {}); // the still picture stays

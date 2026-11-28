// SceneManager: mounts a registered scene into a container with three.js.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export interface SceneHandle {
  select: (id: string | null) => void;
  zoom: (factor: number) => void;
  rotate: (radians: number) => void;
  reset: () => void;
  setPlaying: (p: boolean) => void;
  dispose: () => void;
}

interface Built {
  update: (dt: number) => void;
  /** world position getter for each selectable id */
  anchors: Map<string, () => THREE.Vector3>;
  pickables: THREE.Object3D[];
  cameraStart: THREE.Vector3;
}

function noiseTexture(base: string, accent: string, bands = false) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  if (!g) return new THREE.CanvasTexture(c);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = accent;
    g.globalAlpha = Math.random() * 0.25;
    if (bands) g.fillRect(0, Math.random() * 128, 256, 2 + Math.random() * 6);
    else g.fillRect(Math.random() * 256, Math.random() * 128, 4 + Math.random() * 16, 2 + Math.random() * 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const PLANETS = [
  { id: "mercury", color: "#a8a29e", accent: "#57534e", r: 0.18, d: 3.2, p: 0.24 },
  { id: "venus", color: "#e7c48a", accent: "#b45309", r: 0.3, d: 4.3, p: 0.62 },
  { id: "earth", color: "#2f7bd8", accent: "#3f9b52", r: 0.32, d: 5.5, p: 1 },
  { id: "mars", color: "#c2552d", accent: "#7c2d12", r: 0.24, d: 6.6, p: 1.88 },
  { id: "jupiter", color: "#d6b38a", accent: "#8a5a3b", r: 0.8, d: 8.6, p: 11.9, bands: true },
  { id: "saturn", color: "#e3cf9a", accent: "#a1844b", r: 0.68, d: 10.8, p: 29.5, bands: true, ring: true },
  { id: "uranus", color: "#9be3ea", accent: "#5fb3c0", r: 0.46, d: 12.6, p: 84, bands: true },
  { id: "neptune", color: "#3d63e0", accent: "#1e3a8a", r: 0.45, d: 14.2, p: 165, bands: true },
] as const;

function buildSolar(scene: THREE.Scene): Built {
  const anchors = new Map<string, () => THREE.Vector3>();
  const pickables: THREE.Object3D[] = [];
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 48, 48),
    new THREE.MeshBasicMaterial({ map: noiseTexture("#ffcc33", "#ff7a00") }),
  );
  sun.userData["id"] = "sun";
  scene.add(sun);
  pickables.push(sun);
  anchors.set("sun", () => sun.getWorldPosition(new THREE.Vector3()));
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1.9, 32, 32),
    new THREE.MeshBasicMaterial({ color: "#ffb347", transparent: true, opacity: 0.18, depthWrite: false }),
  );
  scene.add(glow);
  scene.add(new THREE.PointLight("#fff2d6", 220, 0, 1.6));
  scene.add(new THREE.AmbientLight("#4a5c8a", 0.6));

  const pivots: { pivot: THREE.Object3D; mesh: THREE.Mesh; speed: number }[] = [];
  for (const p of PLANETS) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(p.d - 0.01, p.d + 0.01, 128),
      new THREE.MeshBasicMaterial({ color: "#5fd8ff", transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    const pivot = new THREE.Object3D();
    pivot.rotation.y = Math.random() * Math.PI * 2;
    scene.add(pivot);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.r, 32, 32),
      new THREE.MeshStandardMaterial({ map: noiseTexture(p.color, p.accent, "bands" in p), roughness: 0.85 }),
    );
    mesh.position.x = p.d;
    mesh.userData["id"] = p.id;
    pivot.add(mesh);
    if ("ring" in p) {
      const r = new THREE.Mesh(
        new THREE.RingGeometry(p.r * 1.3, p.r * 2.1, 64),
        new THREE.MeshBasicMaterial({ color: "#d9c7a0", transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
      );
      r.rotation.x = -Math.PI / 2.4;
      mesh.add(r);
    }
    pickables.push(mesh);
    anchors.set(p.id, () => mesh.getWorldPosition(new THREE.Vector3()));
    pivots.push({ pivot, mesh, speed: 0.6 / Math.sqrt(p.p) });
  }
  // stars
  const starPos = new Float32Array(1500 * 3);
  for (let i = 0; i < starPos.length; i++) starPos[i] = (Math.random() - 0.5) * 160;
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#cfefff", size: 0.15 })));

  return {
    anchors,
    pickables,
    cameraStart: new THREE.Vector3(0, 11, 20),
    update: (dt) => {
      sun.rotation.y += dt * 0.1;
      for (const p of pivots) {
        p.pivot.rotation.y += dt * p.speed;
        p.mesh.rotation.y += dt;
      }
    },
  };
}

function buildAtom(scene: THREE.Scene): Built {
  const anchors = new Map<string, () => THREE.Vector3>();
  const pickables: THREE.Object3D[] = [];
  scene.add(new THREE.AmbientLight("#8aa4ff", 0.7));
  const key = new THREE.DirectionalLight("#ffffff", 2.4);
  key.position.set(4, 6, 5);
  scene.add(key);
  scene.add(new THREE.PointLight("#00e6ff", 30, 0, 2));

  const nucleus = new THREE.Group();
  scene.add(nucleus);
  const protonMat = new THREE.MeshStandardMaterial({ color: "#ff5a6e", roughness: 0.35 });
  const neutronMat = new THREE.MeshStandardMaterial({ color: "#9fb4d8", roughness: 0.35 });
  const ball = new THREE.SphereGeometry(0.32, 24, 24);
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(ball, i % 2 === 0 ? protonMat : neutronMat);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 12);
    const th = Math.PI * (1 + Math.sqrt(5)) * i;
    m.position.setFromSphericalCoords(0.42, phi, th);
    m.userData["id"] = i % 2 === 0 ? "proton" : "neutron";
    nucleus.add(m);
    pickables.push(m);
  }
  anchors.set("nucleus", () => new THREE.Vector3());
  anchors.set("proton", () => nucleus.children[0]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3());
  anchors.set("neutron", () => nucleus.children[1]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3());

  const electrons: { mesh: THREE.Mesh; radius: number; speed: number; phase: number; tilt: THREE.Object3D }[] = [];
  const shells = [
    { r: 2.2, n: 2, tilt: 0.3 },
    { r: 3.6, n: 4, tilt: -0.5 },
  ];
  const eMat = new THREE.MeshStandardMaterial({ color: "#00e6ff", emissive: "#00b8ff", emissiveIntensity: 1.4 });
  for (const s of shells) {
    for (let k = 0; k < s.n; k++) {
      const tilt = new THREE.Object3D();
      tilt.rotation.set(s.tilt + k * 0.9, k * 0.7, 0);
      scene.add(tilt);
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(s.r, 0.012, 8, 160),
        new THREE.MeshBasicMaterial({ color: "#5fd8ff", transparent: true, opacity: 0.35 }),
      );
      tilt.add(orbit);
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), eMat);
      e.userData["id"] = "electron";
      tilt.add(e);
      pickables.push(e);
      electrons.push({ mesh: e, radius: s.r, speed: 1.6 / s.r, phase: (k / s.n) * Math.PI * 2, tilt });
    }
  }
  anchors.set("electron", () => electrons[0]?.mesh.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3());
  let t = 0;
  return {
    anchors,
    pickables,
    cameraStart: new THREE.Vector3(0, 2.5, 9),
    update: (dt) => {
      t += dt;
      nucleus.rotation.y += dt * 0.4;
      nucleus.rotation.x += dt * 0.15;
      for (const e of electrons) {
        const a = t * e.speed * 2 + e.phase;
        e.mesh.position.set(Math.cos(a) * e.radius, Math.sin(a) * e.radius, 0);
      }
    },
  };
}

const BUILDERS: Record<string, (s: THREE.Scene) => Built> = {
  "solar-system": buildSolar,
  atom: buildAtom,
};

export function mountScene(
  sceneId: string,
  container: HTMLElement,
  onSelect: (id: string | null) => void,
): SceneHandle | null {
  const builder = BUILDERS[sceneId];
  if (!builder) return null;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  const built = builder(scene);
  camera.position.copy(built.cameraStart);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 2;
  controls.maxDistance = 60;

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.62, 48),
    new THREE.MeshBasicMaterial({ color: "#00e6ff", transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false }),
  );
  marker.visible = false;
  marker.renderOrder = 10;
  scene.add(marker);

  let selected: string | null = null;
  let playing = true;
  const resize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.position.copy(built.cameraStart).multiplyScalar(Math.max(1, h / w));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downAt = { x: 0, y: 0 };
  const onDown = (e: PointerEvent) => {
    downAt = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(built.pickables, false)[0];
    const id = hit ? (hit.object.userData["id"] as string | undefined) ?? null : null;
    selected = id;
    onSelect(id);
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);

  const clock = new THREE.Clock();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (playing) built.update(dt);
    const anchor = selected ? built.anchors.get(selected) : undefined;
    if (anchor) {
      marker.visible = true;
      marker.position.copy(anchor());
      marker.lookAt(camera.position);
      const dist = camera.position.distanceTo(marker.position);
      marker.scale.setScalar(Math.max(0.4, dist * 0.06));
    } else marker.visible = false;
    controls.update();
    renderer.render(scene, camera);
  };
  loop();
  container.dataset["sceneReady"] = "true";

  return {
    select: (id) => {
      selected = id;
    },
    zoom: (f) => {
      const dir = camera.position.clone().sub(controls.target);
      const len = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(dir.setLength(len));
    },
    rotate: (rad) => {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
      camera.position.copy(controls.target).add(offset);
    },
    reset: () => {
      camera.position.copy(built.cameraStart);
      controls.target.set(0, 0, 0);
    },
    setPlaying: (p) => {
      playing = p;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          const m = o.material as THREE.Material & { map?: THREE.Texture | null };
          m.map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

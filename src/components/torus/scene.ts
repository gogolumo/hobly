import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/** A closed UV grid: eight words per revolution, eight staggered tube rows. */
function makeTypography(renderer: THREE.WebGLRenderer) {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#bff400";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#101008";
  ctx.font = '900 340px "Hobly Torus Texture"';
  ctx.textBaseline = "alphabetic";
  const text = "hobly";
  const metrics = ctx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent;
  const descent = metrics.actualBoundingBoxDescent;
  const cellWidth = canvas.width / 8;
  const cellHeight = canvas.height / 8;
  const scaleY = (cellHeight * 0.93) / (ascent + descent);
  const scaleX = (cellWidth * 1.015) / metrics.width;
  for (let row = -1; row <= 8; row++) {
    const stagger = (row % 2) * cellWidth * 0.5;
    for (let column = -2; column <= 8; column++) {
      ctx.save();
      ctx.translate(
        column * cellWidth + stagger,
        row * cellHeight + cellHeight * 0.035 + ascent * scaleY,
      );
      ctx.scale(scaleX, scaleY);
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.offset.set(0.075, 0.035);
  texture.center.set(0.5, 0.5);
  texture.rotation = Math.PI;
  return texture;
}

export function mountTorus(host: HTMLDivElement) {
  const surface = document.createElement("canvas");
  const context = surface.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: true,
  });
  if (!context) {
    host.dataset.renderer = "fallback";
    return () => {};
  }
  const renderer = new THREE.WebGLRenderer({
    canvas: surface,
    context,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: true,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0, 0, 7);
  camera.lookAt(0, 0, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xffffff, 0xf2f2d8, 0.65));
  const key = new THREE.DirectionalLight(0xffffff, 2.7);
  key.position.set(-3.5, 6, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -2.5;
  key.shadow.camera.right = key.shadow.camera.top = 2.5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.7);
  fill.position.set(4, 0, 4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2);
  rim.position.set(1, 3, -4);
  scene.add(rim);

  const texture = makeTypography(renderer);
  const geometry = new THREE.TorusGeometry(1, 0.54, 96, 256);
  geometry.scale(1, 1, 0.78);
  const material = new THREE.MeshPhysicalMaterial({
    map: texture,
    color: 0xf5ffae,
    roughness: 0.38,
    metalness: 0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.4,
    ior: 1.38,
    specularIntensity: 0.3,
    envMapIntensity: 0.28,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  const pose = new THREE.Euler(0.9, -0.23, -0.76, "XYZ");
  mesh.rotation.copy(pose);
  const rig = new THREE.Group();
  rig.rotation.z = -0.5;
  rig.add(mesh);
  scene.add(rig);

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(hover: hover) and (pointer: fine)");
  const pointer = new THREE.Vector2();
  const smoothPointer = new THREE.Vector2();
  let visible = true;
  let lost = false;
  let disposed = false;
  let frame = 0;
  let elapsed = 0;
  let lastTime = 0;
  let count = 0;

  function onScreen() {
    const bounds = host.getBoundingClientRect();
    return (
      bounds.bottom >= -50 &&
      bounds.top <= window.innerHeight + 50 &&
      bounds.right >= -50 &&
      bounds.left <= window.innerWidth + 50
    );
  }

  function render() {
    renderer.render(scene, camera);
    host.dataset.frames = String(++count);
  }
  function draw(time: number) {
    frame = 0;
    if (
      disposed ||
      lost ||
      !visible ||
      !onScreen() ||
      document.hidden ||
      motion.matches
    )
      return;
    frame = requestAnimationFrame(draw);
    if (time - lastTime < 1000 / 30) return;
    elapsed += Math.min((time - (lastTime || time)) / 1000, 0.06);
    lastTime = time;
    smoothPointer.lerp(pointer, 0.045);
    mesh.rotation.set(
      pose.x + Math.sin(elapsed * 0.34) * 0.026 + smoothPointer.y * 0.035,
      pose.y + Math.sin(elapsed * 0.26) * 0.035 + smoothPointer.x * 0.055,
      pose.z + Math.sin(elapsed * 0.22) * 0.024,
    );
    mesh.position.set(
      smoothPointer.x * 0.025,
      Math.sin(elapsed * 0.65) * 0.045,
      0,
    );
    render();
  }
  function resume() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    host.dataset.motion = motion.matches ? "reduced" : "animated";
    if (motion.matches) {
      mesh.rotation.copy(pose);
      mesh.position.set(0, 0, 0);
      smoothPointer.set(0, 0);
      if (!lost && !disposed && visible && onScreen() && !document.hidden)
        render();
    } else if (
      visible &&
      onScreen() &&
      !document.hidden &&
      !lost &&
      !disposed
    ) {
      frame = requestAnimationFrame(draw);
    }
  }
  function resize() {
    const size = Math.max(1, host.clientWidth);
    renderer.setSize(size, size, false);
    if (!lost && !disposed && visible && onScreen() && !document.hidden)
      render();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      resume();
    },
    { rootMargin: "50px" },
  );
  observer.observe(host);
  const hero = host.closest(".hero");
  function move(event: Event) {
    if (!desktop.matches || motion.matches || !hero) return;
    const e = event as PointerEvent;
    const rect = hero.getBoundingClientRect();
    pointer.set(
      THREE.MathUtils.clamp(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -1,
        1,
      ),
      THREE.MathUtils.clamp(
        ((e.clientY - rect.top) / rect.height) * 2 - 1,
        -1,
        1,
      ),
    );
  }
  function leave() {
    pointer.set(0, 0);
  }
  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    host.dataset.ready = "false";
    resume();
  }
  function contextRestored() {
    lost = false;
    resize();
    host.dataset.ready = "true";
    resume();
  }
  hero?.addEventListener("pointermove", move, { passive: true });
  hero?.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", resume);
  motion.addEventListener("change", resume);
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  resize();
  host.dataset.renderer = "webgl";
  host.dataset.ready = "true";
  resume();

  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    resizeObserver.disconnect();
    hero?.removeEventListener("pointermove", move);
    hero?.removeEventListener("pointerleave", leave);
    document.removeEventListener("visibilitychange", resume);
    motion.removeEventListener("change", resume);
    canvas.removeEventListener("webglcontextlost", contextLost);
    canvas.removeEventListener("webglcontextrestored", contextRestored);
    geometry.dispose();
    material.dispose();
    texture.dispose();
    environment.dispose();
    key.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

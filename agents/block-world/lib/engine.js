/**
 * Block World engine: thousands of rounded blocks in one draw call, moving
 * between shapes as a single "stage" number changes.
 *
 *   const world = createBlockWorld(canvas, { formations: [{ blocks: grid() }, { blocks: sphere() }] });
 *   world.start();
 *   world.setStage(1);   // fold the grid into a sphere
 *
 * Needs three.js (built and tested with r187) and WebGL2. Check supportsBlockWorld() first and show a still image if it says no.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BLOCK_GLSL } from "./shader.js";
                                                                                                

/** True when this browser can draw a block world (WebGL2). */
export function supportsBlockWorld()          {
  try {
    return typeof document !== "undefined" && !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

const DEFAULT_PALETTE = ["#f2f1ee", "#d9d6cf", "#3a5cff"];
const DEFAULT_DIR       = [0.35, 0.3, 1];
const UP = new THREE.Vector3(0, 1, 0);

/** Seeded random numbers, so colours and seeds are the same on every load. */
function random(seed        ) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

                                                                                           
function boundsOf(blocks         )      {
  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (const b of blocks) {
    const s = b[3];
    if (!(s > 0)) continue;
    const h = (s * (b[5] ?? 1)) / 2;
    min.min(new THREE.Vector3(b[0] - s / 2, b[1] - h, b[2] - s / 2));
    max.max(new THREE.Vector3(b[0] + s / 2, b[1] + h, b[2] + s / 2));
  }
  if (min.x === Infinity) min.set(-1, -1, -1), max.set(1, 1, 1);
  const centre = min.clone().add(max).multiplyScalar(0.5);
  return { min, max, centre, span: max.clone().sub(min).length() };
}

                                                                                                         

/** Camera framing for one formation, wide and tall versions. Fills in anything the view leaves out. */
function framingOf(view                  , box     , tall         )        {
  const v = tall ? { ...view, ...view?.phone } : view ?? {};
  const dir = new THREE.Vector3(...(v.dir ?? view?.dir ?? DEFAULT_DIR)).normalize();
  const centre = v.centre ? new THREE.Vector3(...v.centre) : box.centre.clone();
  let fit = v.fit;
  if (!fit) {
    // Measure the box as the camera will see it, then leave a margin.
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    let w = 0;
    let h = 0;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(centre);
      w = Math.max(w, Math.abs(c.dot(right)) * 2);
      h = Math.max(h, Math.abs(c.dot(up)) * 2);
    }
    fit = [w * 1.4, h * 1.4];
  }
  return { dir, centre, w: fit[0], h: fit[1], side: v.side ?? [0, 0] };
}

export function createBlockWorld(canvas                   , options                   )             {
  const o = { ...options };
  const formations = [...o.formations];
  if (!canvas || !formations?.length) throw new Error("createBlockWorld needs a canvas and at least one formation.");
  const palette = o.palette?.length ? o.palette : DEFAULT_PALETTE;
  const count = Math.max(1, o.count ?? Math.max(...formations.map((f) => f.blocks.length)));

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let still = motion.matches;
  const small = matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  const transparent = !!o.transparent;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio || 1, o.maxPixelRatio ?? (small ? 1.5 : 1.75));
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps your colours close to their real values
  const shadows = o.shadows !== false;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn every second frame below
  if (transparent) renderer.setClearColor(0x000000, 0);

  /* ------------------------------ formations → one texture ------------------------------ */
  // Three rows of texels per formation: [x, y, z, size], [r, g, b, glow], [tall, 0, 0, 0].
  const W = Math.min(count, 2048);
  const R = Math.ceil(count / W);
  const height = formations.length * 3 * R;
  if (height > renderer.capabilities.maxTextureSize) {
    renderer.dispose();
    throw new Error(`Too many blocks or formations for this device (${count} blocks × ${formations.length} formations).`);
  }
  const data = new Float32Array(W * height * 4);
  const colour = new THREE.Color();
  const texel = (f        , row        , i        ) => (((f * 3 + row) * R + Math.floor(i / W)) * W + (i % W)) * 4;
  const pack = (form           , f        ) => {
    const blocks = form.blocks;
    const n = blocks.length;
    const pick = random(9001 + f * 131);
    for (let i = 0; i < count; i++) {
      const own = i < n ? blocks[i] : undefined;
      // Spare blocks wait, hidden, inside a block of this shape, so they grow from it in the next one.
      const at = own ?? blocks[i % Math.max(1, n)] ?? [0, 0, 0, 0];
      const block = at         ;
      data.set([block[0], block[1], block[2], own ? Math.max(0, own[3]) : 0], texel(f, 0, i));
      const r = pick();
      let c = block[4];
      let slot = -1;
      if (!c) {
        const fc = form.colour;
        if (typeof fc === "function") c = fc(i, block);
        else if (Array.isArray(fc)) c = fc[Math.floor(r * fc.length)];
        else if (fc) c = fc;
        else {
          slot = r < 0.8 || palette.length < 2 ? 0 : r < 0.97 || palette.length < 3 ? 1 : 2;
          c = palette[slot];
        }
      }
      colour.set(c);
      const g = form.glow ?? (Array.isArray(o.glow) ? o.glow[Math.max(0, slot)] ?? 0 : o.glow) ?? 0;
      data.set([colour.r, colour.g, colour.b, typeof g === "function" ? g(i, block) : g], texel(f, 1, i));
      data.set([block[5] ?? 1, 0, 0, 0], texel(f, 2, i));
    }
  };
  formations.forEach(pack);
  const forms = new THREE.DataTexture(data, W, height, THREE.RGBAFormat, THREE.FloatType);
  forms.needsUpdate = true;

  const boxes = formations.map((f) => boundsOf(f.blocks));
  let span = Math.max(...boxes.map((b) => b.span)) / 10;

  /* ------------------------------ scene ------------------------------ */
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.05);
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = o.environment ?? 0.55;

  const key = new THREE.DirectionalLight("#ffffff", o.light ?? 2.6);
  const keyDir = new THREE.Vector3(-0.45, 0.85, 0.6).normalize();
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.setScalar(small ? 1024 : 1536);
    key.shadow.normalBias = 0.02;
    key.shadow.bias = -0.0006;
    key.shadow.radius = 5;
  }
  scene.add(key, key.target);

  const backgrounds = formations.map((f) => new THREE.Color(f.background ?? o.background ?? "#f4f3f0"));
  const background = backgrounds[0].clone();
  if (!transparent) scene.background = background;

  const uniforms                                 = {
    uForms: { value: forms },
    uW: { value: W },
    uR: { value: R },
    uStage: { value: 0 },
    uLast: { value: formations.length - 1 },
    uStagger: { value: o.stagger ?? 0.55 },
    uArc: { value: o.arc ?? 1 },
    uSpan: { value: span },
    uTime: { value: 0 },
    uIntro: { value: o.intro === false || still ? 1 : 0 },
    uWave: { value: 0 },
    uTouch: { value: 1 },
    uPress: { value: 0 },
    uRadius: { value: 1 },
    uShockAge: { value: 99 },
    uRayO: { value: new THREE.Vector3(0, 0, 999) },
    uRayD: { value: new THREE.Vector3(0, 0, -1) },
    uShockAt: { value: new THREE.Vector3() },
    uView: { value: new THREE.Vector3(0, 0, 1) },
  };

  // Shared corners let the GPU reuse each vertex instead of shading it three times.
  const raw = new RoundedBoxGeometry(1, 1, 1, 1, Math.min(0.5, o.bevel ?? 0.16));
  raw.deleteAttribute("uv");
  const box = mergeVertices(raw);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(box.getIndex());
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));
  geometry.instanceCount = count;
  const seeds = new Float32Array(count * 4);
  const seedRandom = random(11);
  for (let i = 0; i < seeds.length; i++) seeds[i] = seedRandom();
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));

  const material = new THREE.MeshStandardMaterial({ roughness: o.roughness ?? 0.5, metalness: o.metalness ?? 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      BLOCK_GLSL +
      shader.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 blockP; vec3 objectNormal; placeBlock(position, normal, blockP, objectNormal);")
        .replace("#include <begin_vertex>", "vec3 transformed = blockP;");
    shader.fragmentShader =
      "varying vec3 vBlock;\nvarying float vGlow;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", "diffuseColor.rgb = vBlock;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vBlock * vGlow;");
  };
  // Shadows must move exactly like the blocks, so the depth pass runs the same shader.
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      BLOCK_GLSL + shader.vertexShader.replace("#include <begin_vertex>", "vec3 transformed; vec3 unusedN; placeBlock(position, vec3(0.0, 1.0, 0.0), transformed, unusedN);");
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = shadows;
  mesh.frustumCulled = false; // the shader moves blocks, so three.js can't know where they are
  scene.add(mesh);

  const floorMaterial = new THREE.ShadowMaterial({ color: o.shadow?.colour ?? "#000000", opacity: o.shadow?.opacity ?? 0.16 });
  const floorGeometry = new THREE.PlaneGeometry(1, 1);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.visible = shadows;
  scene.add(floor);

  /* ------------------------------ camera ------------------------------ */
  const camera = new THREE.PerspectiveCamera(o.fov ?? 28, 1, 0.05, 1000);
  let width = 1;
  let viewH = 1;
  let frames          = [];
  const reframe = () => {
    const tall = width / viewH < 0.85;
    frames = formations.map((f, i) => framingOf(f.view, boxes[i], tall));
  };
  const dir = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const look = new THREE.Vector2();
  let visibleHeight = 10;
  const distanceFor = (f       ) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // A picture moved aside has less room on one side, so the shape must fit in what is left.
    const w = f.w / Math.max(0.2, 1 - 2 * Math.abs(f.side[0]));
    const h = f.h / Math.max(0.2, 1 - 2 * Math.abs(f.side[1]));
    return Math.max(h / (2 * tan), w / (2 * tan * camera.aspect));
  };
  function place(stage        ) {
    const i = THREE.MathUtils.clamp(Math.floor(stage), 0, Math.max(0, frames.length - 2));
    const a = frames[i];
    const b = frames[Math.min(i + 1, frames.length - 1)];
    const t = THREE.MathUtils.smoothstep(stage - i, 0, 1);
    dir.lerpVectors(a.dir, b.dir, t);
    const parallax = still ? 0 : o.parallax ?? 0.06;
    dir.applyAxisAngle(UP, -look.x * parallax);
    dir.y += look.y * parallax * 0.8;
    dir.normalize();
    centre.lerpVectors(a.centre, b.centre, t);
    const dist = THREE.MathUtils.lerp(distanceFor(a), distanceFor(b), t);
    visibleHeight = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.copy(centre).addScaledVector(dir, dist);
    camera.lookAt(centre);
    const sx = THREE.MathUtils.lerp(a.side[0], b.side[0], t);
    const sy = THREE.MathUtils.lerp(a.side[1], b.side[1], t);
    camera.setViewOffset(width, viewH, -sx * width, sy * viewH, width, viewH);
    camera.updateMatrixWorld();
    (uniforms.uView.value                 ).copy(dir);

    // Ground and light follow the shape that is showing.
    const ba = boxes[i];
    const bb = boxes[Math.min(i + 1, boxes.length - 1)];
    const floorY = THREE.MathUtils.lerp(ba.min.y, bb.min.y, t) - span * 0.02;
    const reach = Math.max(ba.span, bb.span);
    floor.position.set(centre.x, floorY, centre.z);
    floor.scale.setScalar(reach * 6);
    key.target.position.copy(centre);
    key.position.copy(centre).addScaledVector(keyDir, reach * 1.6);
    key.target.updateMatrixWorld();
    if (shadows) {
      const c = key.shadow.camera;
      c.left = c.bottom = -reach * 0.65;
      c.right = c.top = reach * 0.65;
      c.near = reach * 0.1;
      c.far = reach * 3.5;
      c.updateProjectionMatrix();
    }
    const touchA = formations[i].touch ?? 1;
    const touchB = formations[Math.min(i + 1, formations.length - 1)].touch ?? 1;
    uniforms.uTouch.value = THREE.MathUtils.lerp(touchA, touchB, t);
  }

  /* ------------------------------ pointer ------------------------------ */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, inside: false, down: false };
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  const aim = (x        , y        ) => {
    ndc.set((x / width) * 2 - 1, 1 - (y / viewH) * 2);
    ray.setFromCamera(ndc, camera);
  };

  function setPointer(x               , y = 0, down = false) {
    if (x === null) {
      pointer.inside = false;
      pointer.down = false;
      return;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.inside = x >= 0 && y >= 0 && x <= width && y <= viewH;
    pointer.down = down && pointer.inside;
    dirty = true;
  }
  function pulse(x = width / 2, y = viewH / 2) {
    if (still || o.shock === false) return;
    aim(x, y);
    plane.setFromNormalAndCoplanarPoint(dir, centre);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    (uniforms.uShockAt.value                 ).copy(hit);
    uniforms.uShockAge.value = 0;
    dirty = true;
  }

  // Built-in pointer handling: hold to press, click or tap to send a ring. Links, buttons and fields keep their clicks.
  const skip = (e       ) => e.target instanceof Element && !!e.target.closest("a, button, input, select, textarea, label, summary, [data-blocks-ignore]");
  const local = (e              ) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top]         ;
  };
  let tap                                             = null;
  const onMove = (e              ) => {
    const [x, y] = local(e);
    setPointer(x, y, pointer.down && e.pointerType === "mouse");
  };
  const onDown = (e              ) => {
    if (skip(e)) return;
    const [x, y] = local(e);
    if (e.pointerType === "mouse") {
      setPointer(x, y, e.button === 0);
      if (pointer.inside && e.button === 0) pulse(x, y);
    } else tap = { x, y, t: performance.now() };
  };
  const onUp = (e              ) => {
    pointer.down = false;
    if (tap && e.pointerType !== "mouse") {
      const [x, y] = local(e);
      if (Math.hypot(x - tap.x, y - tap.y) < 12 && performance.now() - tap.t < 400) pulse(x, y);
      tap = null;
      setPointer(null);
    }
  };
  const onLeave = () => setPointer(null);
  const onCancel = () => {
    tap = null;
    setPointer(null);
  };
  if (o.pointer !== false) {
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onDown, { passive: true });
    addEventListener("pointerup", onUp, { passive: true });
    addEventListener("pointercancel", onCancel, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }

  /* ------------------------------ frame loop ------------------------------ */
  let target = 0;
  let stage = 0;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let average = 1 / 60;
  let count2 = 0;
  let wanted = false;
  let onScreen = true;
  let dirty = true;
  let ready = false;
  const listeners = new Set                         ();

  function draw(dt        ) {
    const ease = (rate        ) => (still || dt === 0 ? 1 : 1 - Math.exp(-rate * dt));
    const before = stage;
    stage += (target - stage) * ease(o.speed ?? 7);
    if (Math.abs(target - stage) < 0.0005) stage = target;
    const moving = stage !== before || uniforms.uIntro.value < 1 || uniforms.uShockAge.value < 4;
    if (still && !moving && !dirty) return; // nothing to redraw: save the battery
    dirty = false;

    uniforms.uStage.value = stage;
    uniforms.uTime.value += dt;
    uniforms.uShockAge.value += dt;
    uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + dt / (o.intro || 2.2));
    uniforms.uWave.value = still ? 0 : (o.wave ?? 0.04) * span;
    look.x += ((pointer.inside ? ndc.x : 0) - look.x) * ease(3);
    look.y += ((pointer.inside ? -ndc.y : 0) - look.y) * ease(3);

    const i = Math.min(Math.floor(stage), backgrounds.length - 2);
    if (i >= 0) background.lerpColors(backgrounds[i], backgrounds[i + 1], THREE.MathUtils.clamp(stage - i, 0, 1));
    place(stage);

    uniforms.uRadius.value = visibleHeight * 0.09;
    const pressing = pointer.down && o.press !== false && !still;
    uniforms.uPress.value += ((pressing ? 1 : 0) - uniforms.uPress.value) * ease(6);
    if (pointer.inside) {
      aim(pointer.x, pointer.y);
      (uniforms.uRayO.value                 ).copy(ray.ray.origin);
      (uniforms.uRayD.value                 ).lerp(ray.ray.direction, ease(12)).normalize();
    }

    renderer.shadowMap.needsUpdate = shadows && (dt === 0 || still || count2++ % 2 === 0);
    renderer.render(scene, camera);
    listeners.forEach((fn) => fn(api));
    if (!ready) {
      ready = true;
      o.onReady?.();
    }
  }
  function loop(now        ) {
    raf = requestAnimationFrame(loop);
    // The first frame's timestamp can be a little before performance.now(), so never let time run backwards.
    const dt = Math.max(0, (now - last) / 1000);
    last = Math.max(last, now);
    // If frames stay slow, lower the resolution instead of the frame rate.
    // A smoothed frame time, so frames that alternate between fast and slow still count as slow.
    if (dt > 0 && dt < 0.2 && !still) {
      average += (dt - average) * 0.05;
      slow = average > 0.02 ? slow + dt : 0; // seconds spent under about 50 fps
      if (slow > 1 && ratio > 0.8) {
        ratio = Math.max(0.8, ratio * 0.84);
        renderer.setPixelRatio(ratio);
        slow = 0;
        average = 1 / 60;
      }
    }
    draw(Math.min(dt, 0.05));
  }
  const running = () => raf !== 0;
  function run() {
    if (raf || !wanted || !onScreen || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    listeners.forEach((fn) => fn(api)); // lets pins hide themselves
  }
  const onVisibility = () => (document.hidden ? pause() : run());
  document.addEventListener("visibilitychange", onVisibility);
  const onMotion = () => {
    still = motion.matches;
    if (still) uniforms.uIntro.value = 1;
    dirty = true;
  };
  motion.addEventListener("change", onMotion);
  const io =
    o.autoPause !== false && "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          onScreen ? run() : pause();
        })
      : null;
  io?.observe(canvas);

  function resize() {
    const b = canvas.getBoundingClientRect();
    width = Math.max(1, b.width);
    viewH = Math.max(1, b.height);
    renderer.setSize(width, viewH, false);
    camera.aspect = width / viewH;
    camera.updateProjectionMatrix();
    reframe();
    dirty = true;
    if (!raf) draw(0);
  }
  resize();

  const api             = {
    setStage(value, { jump = false } = {}) {
      if (!Number.isFinite(value)) return;
      target = THREE.MathUtils.clamp(value, 0, formations.length - 1);
      if (jump || still) stage = target;
      dirty = true;
      if (!raf) draw(0);
    },
    get stage() {
      return stage;
    },
    get target() {
      return target;
    },
    setPointer,
    pulse,
    setFormation(index, form) {
      if (index < 0 || index >= formations.length) throw new Error(`setFormation: there is no formation ${index}.`);
      if (form.blocks.length > count) console.warn(`setFormation: ${form.blocks.length} blocks, but this world has ${count}. The rest are left out.`);
      formations[index] = form;
      pack(form, index);
      forms.needsUpdate = true;
      boxes[index] = boundsOf(form.blocks);
      span = Math.max(...boxes.map((b) => b.span)) / 10;
      uniforms.uSpan.value = span;
      backgrounds[index].set(form.background ?? o.background ?? "#f4f3f0");
      reframe();
      dirty = true;
      if (!raf) draw(0);
    },
    tune(values) {
      Object.assign(o, values);
      if (values.stagger !== undefined) uniforms.uStagger.value = values.stagger;
      if (values.arc !== undefined) uniforms.uArc.value = values.arc;
      dirty = true;
    },
    pin(point      )      {
      const v = new THREE.Vector3(...point).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (0.5 - v.y * 0.5) * viewH;
      return { x, y, visible: running() && v.z < 1 && x > -40 && y > -40 && x < width + 40 && y < viewH + 40 };
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    resize,
    start() {
      wanted = true;
      run();
    },
    stop() {
      wanted = false;
      pause();
    },
    get running() {
      return running();
    },
    canvas,
    formations,
    get quality() {
      return ratio;
    },
    get count() {
      return count;
    },
    dispose() {
      wanted = false;
      pause();
      listeners.clear();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onCancel);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      [forms, raw, box, geometry, material, depth, floorGeometry, floorMaterial, env, room, key].forEach((item) => item.dispose());
      renderer.dispose();
    },
  };
  return api;
}

                                                                                 

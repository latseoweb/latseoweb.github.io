/* Scroll effects for the homepage (letter portal, spiral gallery, gravity) and /majaslapas-izstrade/
   (photo tunnel, jelly). Each effect starts only if its section is on the page. Nothing runs without
   html.fx, which the page sets inline only when prefers-reduced-motion is not "reduce"; the HTML/CSS
   defaults are the static fallbacks. Heavy libs load on demand from pinned CDN versions. */
const CDN = {
  gsap: "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js",
  st: "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js",
  matter: "https://cdn.jsdelivr.net/npm/matter-js@0.19.0/build/matter.min.js",
  three: "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js",
};
const $ = (s) => document.querySelector(s);
const wide = () => matchMedia("(min-width: 768px)").matches;
const loaded = {};
const script = (src) => (loaded[src] ||= new Promise((ok, err) => {
  const s = document.createElement("script");
  s.src = src; s.onload = ok; s.onerror = err;
  document.head.appendChild(s);
}));
const gsapReady = () => script(CDN.gsap).then(() => script(CDN.st)).then(() => {
  window.gsap.registerPlugin(window.ScrollTrigger);
  return window.ScrollTrigger;
});
// Runs fn once when el gets within `margin` of the viewport.
const near = (el, margin, fn) => {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
};
// Calls fn(true/false) as el enters/leaves the viewport (pause render loops off-screen).
const onScreen = (el, fn) => new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting)).observe(el);

/* ---------- 10. Letter portal: scroll zooms through the counter of the "O" ---------- */
function portal(sec) {
  const word = sec.querySelector(".portal__word");
  const o = sec.querySelector("[data-portal-o]");
  let origin = "50% 50%", maxScale = 60;
  const measure = () => {
    word.style.transform = "none";
    const w = word.getBoundingClientRect(), r = o.getBoundingClientRect();
    // with line-height:1 the span box centre sits on the O's counter (cap-height middle)
    origin = `${r.left - w.left + r.width / 2}px ${r.top - w.top + r.height * 0.5}px`;
    word.style.transformOrigin = origin;
    // counter is ~0.3 of the glyph height; scale until it covers the whole viewport
    maxScale = (2.2 * Math.max(innerWidth, innerHeight)) / (r.height * 0.3);
  };
  gsapReady().then((ST) => {
    measure();
    ST.create({
      trigger: sec, start: "top top", end: "bottom bottom", scrub: true,
      onRefreshInit: measure,
      onUpdate: (self) => {
        const p = self.progress;
        word.style.transform = `scale(${1 + Math.pow(p, 3) * (maxScale - 1)})`;
      },
    });
  }).catch(() => {});
}

/* ---------- 9. Spiral gallery: CSS 3D helix, scroll sets --p (0..1) ---------- */
function spiral(sec) {
  const track = sec.querySelector(".spiral__track");
  const stage = sec.querySelector(".spiral__stage");
  const HDR = 72; // sticky stage sits under the sticky header
  // Measured live on every frame (no cached trigger positions): CSS loaded late above the section
  // (ix-*.css swap, instrument scripts) shifts its offset, which left a cached progress stuck at 1.
  const span = () => Math.max(1, sec.offsetHeight - stage.offsetHeight);
  let raf = 0;
  const update = () => {
    raf = 0;
    if (!wide()) return;
    const p = Math.min(1, Math.max(0, (HDR - sec.getBoundingClientRect().top) / span()));
    track.style.setProperty("--p", p.toFixed(4));
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("load", queue);
  update();
  // keyboard users: bring a focused item to the front
  track.addEventListener("focusin", (e) => {
    const li = e.target.closest("li");
    if (!li || !wide()) return;
    const n = track.children.length, i = [...track.children].indexOf(li);
    const top = sec.getBoundingClientRect().top + scrollY - HDR;
    scrollTo({ top: top + span() * (i / (n - 1)), behavior: "instant" });
  });
}

/* ---------- 3. Gravity: words fall and pile up (matter.js), draggable with a mouse ---------- */
function gravity(box) {
  near(box, "0px 0px -25% 0px", () => script(CDN.matter).then(() => {
    const { Engine, Bodies, Composite, Body, Mouse, MouseConstraint } = window.Matter;
    const items = [...box.children];
    const sizes = items.map((li) => [li.offsetWidth, li.offsetHeight]);
    box.classList.add("is-live");
    let W = box.clientWidth, H = box.clientHeight;
    const engine = Engine.create();
    engine.gravity.y = 1;
    const T = 60;
    const ground = Bodies.rectangle(W / 2, H + T / 2, W * 3, T, { isStatic: true });
    const left = Bodies.rectangle(-T / 2, -H, T, H * 4, { isStatic: true });
    const right = Bodies.rectangle(W + T / 2, -H, T, H * 4, { isStatic: true });
    const bodies = items.map((li, i) => {
      const [w, h] = sizes[i];
      return Bodies.rectangle(Math.min(W - w / 2, Math.max(w / 2, Math.random() * W)), -h - i * (h + 8),
        w, h, { angle: (Math.random() - 0.5) * 0.6, restitution: 0.25, friction: 0.4, chamfer: { radius: 2 } });
    });
    Composite.add(engine.world, [ground, left, right, ...bodies]);

    if (matchMedia("(pointer: fine)").matches) {
      const mouse = Mouse.create(box);
      mouse.pixelRatio = 1;
      // matter.js blocks page scrolling over the box with these; the page must keep scrolling
      for (const ev of ["mousewheel", "DOMMouseScroll", "wheel"]) mouse.element.removeEventListener(ev, mouse.mousewheel);
      for (const ev of ["touchstart", "touchmove", "touchend"]) {
        mouse.element.removeEventListener(ev, ev === "touchstart" ? mouse.mousedown : ev === "touchmove" ? mouse.mousemove : mouse.mouseup);
      }
      Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } }));
      box.classList.add("is-drag");
    }

    let run = false, raf = 0, last = 0;
    const frame = (t) => {
      Engine.update(engine, Math.min(t - (last || t - 16.7), 33) || 16.7);
      last = t;
      bodies.forEach((b, i) => {
        const [w, h] = sizes[i];
        items[i].style.transform = `translate(${(b.position.x - w / 2).toFixed(1)}px,${(b.position.y - h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`;
      });
      if (run) raf = requestAnimationFrame(frame);
    };
    onScreen(box, (vis) => {
      run = vis;
      cancelAnimationFrame(raf);
      last = 0;
      if (vis) raf = requestAnimationFrame(frame);
    });
    addEventListener("resize", () => {
      W = box.clientWidth; H = box.clientHeight;
      Body.setPosition(ground, { x: W / 2, y: H + T / 2 });
      Body.setPosition(right, { x: W + T / 2, y: -H });
      bodies.forEach((b) => { if (b.position.x > W) Body.setPosition(b, { x: W - 40, y: -40 }); });
    });
  }).catch(() => {}));
}

/* ---------- 8. Photo tunnel: rings of real screenshots/covers, scroll flies the camera ---------- */
function tunnel(sec) {
  const ok = wide() && (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
  if (!ok) return; // mobile / no WebGL: the HTML gallery stays
  const urls = [...sec.querySelectorAll(".tunnel__grid img")].map((i) => i.getAttribute("src"));
  sec.classList.add("is-3d");
  const stage = sec.querySelector(".tunnel__stage");
  near(sec, "100% 0px", () => import(CDN.three).then((THREE) => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    stage.appendChild(renderer.domElement);
    const bg = getComputedStyle(sec).backgroundColor;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.Fog(bg, 4, 16);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 40);
    const loader = new THREE.TextureLoader();
    const textures = urls.map((u) => {
      const t = loader.load(u, () => (dirty = true));
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    const PER = 6, GAP = 3.2, R = 3, rings = Math.ceil(urls.length / PER) + 1;
    const geo = new THREE.PlaneGeometry(2.6, 1.625); // 16:10 like the screenshots
    const group = new THREE.Group();
    for (let k = 0; k < rings * PER; k++) {
      const ring = Math.floor(k / PER), a = (k % PER) * (Math.PI * 2 / PER) + ring * 0.5;
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textures[k % textures.length] }));
      m.position.set(Math.cos(a) * R, Math.sin(a) * R, -ring * GAP);
      m.lookAt(0, 0, m.position.z);
      group.add(m);
    }
    scene.add(group);
    const length = (rings - 1) * GAP;
    let p = 0, dirty = true, vis = false, raf = 0;
    const size = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
    };
    const progress = () => {
      const r = sec.getBoundingClientRect(), span = sec.offsetHeight - stage.offsetHeight;
      p = Math.min(1, Math.max(0, (72 - r.top) / span));
      dirty = true;
    };
    const loop = () => {
      if (dirty) {
        camera.position.z = 5 - p * (length + 3);
        group.rotation.z = p * 1.2;
        renderer.render(scene, camera);
        dirty = false;
      }
      if (vis) raf = requestAnimationFrame(loop);
    };
    size(); progress();
    addEventListener("resize", size);
    addEventListener("scroll", progress, { passive: true });
    onScreen(sec, (v) => { vis = v; cancelAnimationFrame(raf); if (v) raf = requestAnimationFrame(loop); });
  }).catch(() => { sec.classList.remove("is-3d"); stage.textContent = ""; }));
}

/* ---------- 5. Jelly: skew cards/images by scroll velocity, clamped to ±6deg ---------- */
function jelly(els) {
  els.forEach((e) => e.classList.add("jelly"));
  let last = scrollY, cur = 0, running = false;
  const tick = () => {
    const v = scrollY - last;
    last = scrollY;
    cur += (Math.max(-6, Math.min(6, v * 0.12)) - cur) * 0.18;
    if (Math.abs(cur) < 0.02 && v === 0) cur = 0;
    const val = cur.toFixed(2) + "deg";
    els.forEach((e) => e.style.setProperty("--skew", val));
    running = cur !== 0 || v !== 0;
    if (running) requestAnimationFrame(tick);
  };
  addEventListener("scroll", () => { if (!running) { running = true; requestAnimationFrame(tick); } }, { passive: true });
}

if (document.documentElement.classList.contains("fx")) {
  const p = $("[data-portal]"), s = $("[data-spiral]"), g = $("[data-gravity]"), t = $("[data-tunnel]");
  if (p) portal(p);
  if (s) spiral(s);
  if (g) gravity(g);
  if (t) tunnel(t);
  const j = [...document.querySelectorAll("#projekti .proof-grid > .pf, .tunnel__grid li")];
  if (j.length) jelly(j);
}

/* Scroll effects for the homepage (letter portal, spiral gallery, gravity) and /majaslapas-izstrade/
   (photo tunnel, jelly). Each effect starts only if its section is on the page. Nothing runs without
   html.fx, which the page sets inline only when prefers-reduced-motion is not "reduce"; the HTML/CSS
   defaults are the static fallbacks. Heavy libs load on demand from pinned CDN versions. */
const CDN = {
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
// Runs fn once when el gets within `margin` of the viewport.
const near = (el, margin, fn) => {
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: margin });
  io.observe(el);
};
// Calls fn(true/false) as el enters/leaves the viewport (pause render loops off-screen).
const onScreen = (el, fn) => new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting)).observe(el);

const HDR = 72; // sticky stages sit under the sticky header (--header-height)
// Progress 0..1 of a tall section whose sticky stage is pinned under the header. Measured live on every
// frame instead of cached trigger positions: late CSS/instrument scripts above shift the section.
const sticky = (sec, stage, fn) => {
  let raf = 0;
  const run = () => {
    raf = 0;
    const span = Math.max(1, sec.offsetHeight - stage.offsetHeight);
    fn(Math.min(1, Math.max(0, (HDR - sec.getBoundingClientRect().top) / span)));
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(run); };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("load", queue);
  run();
  return run;
};

/* ---------- 10. Letter portal (desktop): scroll zooms through the counter of the "O" ---------- */
function portal(sec) {
  const stage = sec.querySelector(".portal__stage");
  const inner = sec.querySelector(".portal__inner");
  const word = sec.querySelector(".portal__word");
  const o = sec.querySelector("[data-portal-o]");
  const fade = sec.querySelectorAll(".portal__sub, .portal__cue");
  let dx = 0, dy = 0, max = 40, measured = false;
  const measure = () => {
    measured = true;
    word.style.transform = "none";
    word.style.fontSize = "";
    // fit the word to the container's inner width (and at most ~half the stage height)
    const cs = getComputedStyle(inner);
    const avail = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const fs = parseFloat(getComputedStyle(word).fontSize);
    word.style.fontSize = Math.min(fs * avail / word.scrollWidth, stage.clientHeight * 0.52).toFixed(1) + "px";
    // exact centre of the O glyph from its ink box (canvas metrics of the same font)
    const f = getComputedStyle(word);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`;
    const m = ctx.measureText("O");
    const wr = word.getBoundingClientRect(), r = o.getBoundingClientRect();
    const baseline = r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    const cx = r.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
    const cy = baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    word.style.transformOrigin = `${(cx - wr.left).toFixed(1)}px ${(cy - wr.top).toFixed(1)}px`;
    const sr = stage.getBoundingClientRect();
    dx = sr.left + sr.width / 2 - cx;
    dy = sr.top + sr.height / 2 - cy;
    // the counter is roughly a third of the glyph width; grow it past the stage diagonal
    max = (1.3 * Math.hypot(sr.width, sr.height)) / ((m.actualBoundingBoxRight + m.actualBoundingBoxLeft) * 0.3);
    word.dataset.o = `${cx.toFixed(1)},${cy.toFixed(1)}`; // O centre in viewport px at p=0 (for checks)
  };
  const paint = (p) => {
    if (!wide()) return;
    if (!measured) measure();
    const e = Math.min(1, p * 1.6), s = 1 + (max - 1) * p * p * p;
    word.style.transform = `translate(${(dx * e).toFixed(1)}px,${(dy * e).toFixed(1)}px) scale(${s.toFixed(3)})`;
    fade.forEach((el) => (el.style.opacity = Math.max(0, 1 - p * 5).toFixed(2)));
    stage.style.opacity = Math.min(1, Math.max(0, (1 - p) / 0.45)).toFixed(3);
  };
  const run = sticky(sec, stage, paint);
  const again = () => { measured = false; run(); };
  addEventListener("resize", again);
  if (document.fonts) document.fonts.ready.then(again);
}

/* ---------- 9. Spiral gallery: CSS 3D helix, scroll sets --p; the caption shows the front project ---------- */
function spiral(sec) {
  const stage = sec.querySelector(".spiral__stage");
  const track = sec.querySelector(".spiral__track");
  const items = [...track.children];
  const now = Object.fromEntries([...sec.querySelectorAll("[data-now]")].map((e) => [e.dataset.now, e]));
  const n = items.length;
  let front = 0;
  const run = sticky(sec, stage, (p) => {
    if (!wide()) return;
    track.style.setProperty("--p", p.toFixed(4));
    const i = Math.round(p * (n - 1));
    if (i === front) return;
    front = i;
    now.name.textContent = items[i].querySelector(".spiral__name").textContent;
    now.tag.textContent = items[i].querySelector(".spiral__tag").textContent;
    now.metric.textContent = items[i].querySelector(".spiral__metric")?.textContent || "";
  });
  // keyboard users: scroll so the focused card comes to the front
  track.addEventListener("focusin", (e) => {
    const li = e.target.closest("li");
    if (!li || !wide()) return;
    const top = sec.getBoundingClientRect().top + scrollY - HDR;
    scrollTo({ top: top + (sec.offsetHeight - stage.offsetHeight) * (items.indexOf(li) / (n - 1)), behavior: "instant" });
    run();
  });
}

/* ---------- 3. Gravity (desktop): the list items fall and pile up (matter.js), draggable with a mouse ---------- */
function gravity(box) {
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    start();
  }, { threshold: 0.5 });
  io.observe(box);
  const start = () => script(CDN.matter).then(() => {
    const { Engine, Bodies, Composite, Body, Mouse, MouseConstraint } = window.Matter;
    const items = [...box.children];
    const b0 = box.getBoundingClientRect();
    // each word starts above its current (flex, settled) spot, so the pile ends up roughly where it was
    const rects = items.map((li) => li.getBoundingClientRect());
    const sizes = rects.map((r) => [r.width, r.height]);
    box.classList.add("is-live");
    let W = box.clientWidth;
    const H = box.clientHeight;
    const engine = Engine.create();
    const T = 200;
    const ground = Bodies.rectangle(W / 2, H + T / 2, W * 3, T, { isStatic: true });
    const left = Bodies.rectangle(-T / 2, 0, T, H * 6, { isStatic: true });
    const right = Bodies.rectangle(W + T / 2, 0, T, H * 6, { isStatic: true });
    const bodies = rects.map((r, i) => Bodies.rectangle(r.left - b0.left + r.width / 2, r.top - b0.top + r.height / 2 - H * 0.8 - i * 40,
      r.width, r.height, { angle: (Math.random() - 0.5) * 0.5, restitution: 0.2, friction: 0.5, chamfer: { radius: 1 } }));
    Composite.add(engine.world, [ground, left, right, ...bodies]);
    if (matchMedia("(pointer: fine)").matches) {
      const mouse = Mouse.create(box);
      mouse.pixelRatio = 1;
      // matter.js blocks page scrolling over the box with these; the page must keep scrolling
      for (const ev of ["mousewheel", "DOMMouseScroll", "wheel"]) mouse.element.removeEventListener(ev, mouse.mousewheel);
      mouse.element.removeEventListener("touchstart", mouse.mousedown);
      mouse.element.removeEventListener("touchmove", mouse.mousemove);
      mouse.element.removeEventListener("touchend", mouse.mouseup);
      Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } }));
      box.classList.add("is-drag");
    }
    let run = false, raf = 0, last = 0;
    const frame = (t) => {
      Engine.update(engine, last ? Math.min(t - last, 33) : 16.7);
      last = t;
      bodies.forEach((b, i) => {
        const [w, h] = sizes[i];
        items[i].style.transform = `translate(${(b.position.x - w / 2).toFixed(1)}px,${(b.position.y - h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`;
      });
      if (run) raf = requestAnimationFrame(frame);
    };
    frame(0);
    onScreen(box, (vis) => {
      run = vis;
      cancelAnimationFrame(raf);
      last = 0;
      if (vis) raf = requestAnimationFrame(frame);
    });
    addEventListener("resize", () => {
      W = box.clientWidth;
      Body.setPosition(ground, { x: W / 2, y: H + T / 2 });
      Body.setPosition(right, { x: W + T / 2, y: 0 });
      bodies.forEach((b) => { if (b.position.x > W) Body.setPosition(b, { x: W - 80, y: -40 }); });
    });
  }).catch(() => {});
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
  if (p && wide()) portal(p);
  if (s) spiral(s);
  if (g && wide()) gravity(g);
  if (t) tunnel(t);
  const j = [...document.querySelectorAll("#projekti .proof-grid > .pf, .tunnel__grid li")];
  if (j.length) jelly(j);
}

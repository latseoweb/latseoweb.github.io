/* Scroll effects for the homepage (letter portal, spiral gallery) and /majaslapas-izstrade/ (photo tunnel,
   jelly). Each effect starts only if its section is on the page. Nothing runs without html.fx, which the
   page sets inline only when prefers-reduced-motion is not "reduce"; the HTML/CSS defaults are the static
   fallbacks. three.js loads on demand from a pinned CDN version. */
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
const $ = (s) => document.querySelector(s);
const wide = () => matchMedia("(min-width: 768px)").matches;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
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
// Scroll progress 0..1 of a tall section whose sticky stage is pinned under the header, eased toward the
// scroll position by `k` per frame (rAF runs only while it moves). Measured live, never cached: late
// CSS/instrument scripts above the section shift it. `reach` < 1 makes p hit 1 before the stage unpins.
const sticky = (sec, stage, paint, { k = 0.12, reach = 1 } = {}) => {
  let target = 0, cur = -1, raf = 0;
  const measure = () => {
    const span = Math.max(1, sec.offsetHeight - stage.offsetHeight);
    target = clamp01((HDR - sec.getBoundingClientRect().top) / span / reach);
  };
  const tick = () => {
    raf = 0;
    measure();
    cur = cur < 0 ? target : cur + (target - cur) * k;
    if (Math.abs(target - cur) < 0.0005) cur = target;
    paint(cur);
    if (cur !== target) raf = requestAnimationFrame(tick);
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("load", queue);
  tick();
  return { repaint: () => paint(cur), jump: () => { measure(); cur = target; paint(cur); } };
};

/* ---------- 10. Letter portal (desktop): zoom through the counter of the "O" into the hero ---------- */
function portal(sec) {
  const stage = sec.querySelector(".portal__stage");
  const inner = sec.querySelector(".portal__inner");
  const word = sec.querySelector(".portal__word");
  const o = sec.querySelector("[data-portal-o]");
  const fade = sec.querySelectorAll(".portal__sub, .portal__cue");
  let g = null; // geometry, measured once per size
  const measure = () => {
    word.style.transform = "none";
    word.style.fontSize = "";
    // fit the word to the container's inner width (and at most ~half the stage height)
    const cs = getComputedStyle(inner);
    const avail = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const fs0 = parseFloat(getComputedStyle(word).fontSize);
    word.style.fontSize = Math.min(fs0 * avail / word.scrollWidth, stage.clientHeight * 0.52).toFixed(1) + "px";
    // the O's counter (the hole), found by scanning the glyph rendered in the same font on a canvas
    const f = getComputedStyle(word), fs = parseFloat(f.fontSize);
    const c = document.createElement("canvas"), pad = Math.ceil(fs * 0.2);
    c.width = Math.ceil(fs * 1.2) + pad * 2; c.height = Math.ceil(fs * 1.6);
    const x = c.getContext("2d", { willReadFrequently: true });
    x.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`;
    const m = x.measureText("O"), by = Math.ceil(fs * 1.2);
    x.fillText("O", pad, by);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const ink = (px, py) => d[(py * c.width + px) * 4 + 3] > 128;
    const mx = Math.round(pad + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2);
    const my = Math.round(by - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    let l = mx, r = mx, t = my, b = my;
    while (l > 0 && !ink(l - 1, my)) l--;
    while (r < c.width - 1 && !ink(r + 1, my)) r++;
    while (t > 0 && !ink(mx, t - 1)) t--;
    while (b < c.height - 1 && !ink(mx, b + 1)) b++;
    // canvas -> page: pen x = the span's left edge; baseline from the font box with line-height:1
    const wr = word.getBoundingClientRect(), or = o.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const base = or.top + (or.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    const cx = or.left + ((l + r + 1) / 2 - pad), cy = base + ((t + b + 1) / 2 - by);
    const rx = (r - l + 1) / 2 - 1, ry = (b - t + 1) / 2 - 1; // 1px inside the ink edge
    word.style.transformOrigin = `${(cx - wr.left).toFixed(1)}px ${(cy - wr.top).toFixed(1)}px`;
    word.dataset.o = `${cx.toFixed(1)},${cy.toFixed(1)},${rx.toFixed(1)},${ry.toFixed(1)}`; // for checks
    g = {
      hx: cx - sr.left, hy: cy - sr.top, rx, ry,
      dx: sr.width / 2 - (cx - sr.left), dy: sr.height / 2 - (cy - sr.top),
      // scale at which the hole, centred on the stage, covers all four corners
      max: 1.03 * Math.hypot(sr.width / 2 / rx, sr.height / 2 / ry),
    };
  };
  const paint = (p) => {
    if (!wide()) return;
    if (!g) measure();
    const e0 = clamp01(p / 0.6), e = e0 * e0 * (3 - 2 * e0); // the O glides to the centre first
    const s = Math.exp(Math.log(g.max) * p);                  // constant perceived zoom speed
    const tx = g.dx * e, ty = g.dy * e;
    word.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
    const mask = `radial-gradient(ellipse ${(g.rx * s).toFixed(1)}px ${(g.ry * s).toFixed(1)}px at ${(g.hx + tx).toFixed(1)}px ${(g.hy + ty).toFixed(1)}px, transparent 99%, #000 100%)`;
    stage.style.webkitMaskImage = stage.style.maskImage = mask;
    fade.forEach((el) => (el.style.opacity = clamp01(1 - p * 4).toFixed(3)));
    sec.classList.toggle("is-done", p >= 0.999);
  };
  const s = sticky(sec, stage, paint, { reach: 0.85 });
  const again = () => { g = null; s.repaint(); };
  addEventListener("resize", again);
  if (document.fonts) document.fonts.ready.then(again);
}

/* ---------- 9. Spiral gallery: CSS 3D helix driven by --p; counter, rail and caption follow the front card ---------- */
function spiral(sec) {
  const stage = sec.querySelector(".spiral__stage");
  const track = sec.querySelector(".spiral__track");
  const items = [...track.children];
  const now = Object.fromEntries([...sec.querySelectorAll("[data-now]")].map((e) => [e.dataset.now, e]));
  const n = items.length, TURN = 45;
  let front = -1;
  const paint = (p) => {
    if (!wide()) return;
    stage.style.setProperty("--p", p.toFixed(4));
    items.forEach((li, i) => {
      const c = Math.cos(((i - p * (n - 1)) * TURN * Math.PI) / 180);
      li.style.setProperty("--veil", (0.6 * (1 - c) / 2).toFixed(3)); // cards further back are paler...
      li.style.setProperty("--o", clamp01((c + 1) / 0.4).toFixed(3));    // ...and the ones right behind fade out
      li.style.setProperty("--pop", Math.pow(Math.max(0, c), 8).toFixed(3)); // the front card steps forward
    });
    const i = Math.round(p * (n - 1));
    if (i === front) return;
    front = i;
    now.i.textContent = String(i + 1).padStart(2, "0");
    now.name.textContent = items[i].querySelector(".spiral__name").textContent;
    now.tag.textContent = items[i].querySelector(".spiral__tag").textContent;
    now.metric.textContent = items[i].querySelector(".spiral__metric")?.textContent || "";
  };
  const s = sticky(sec, stage, paint);
  // keyboard users: scroll so the focused card comes to the front
  track.addEventListener("focusin", (e) => {
    const li = e.target.closest("li");
    if (!li || !wide()) return;
    const top = sec.getBoundingClientRect().top + scrollY - HDR;
    scrollTo({ top: top + (sec.offsetHeight - stage.offsetHeight) * (items.indexOf(li) / (n - 1)), behavior: "instant" });
    s.jump();
  });
}

/* ---------- 8. Photo tunnel: rings of real screenshots/covers, scroll flies the camera; end card at the end ---------- */
function tunnel(sec) {
  const ok = wide() && (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
  if (!ok) return; // mobile / no WebGL: the HTML gallery (with the same end card under it) stays
  const urls = [...sec.querySelectorAll(".tunnel__grid img")].map((i) => i.getAttribute("src"));
  const stage = sec.querySelector(".tunnel__stage");
  const end = sec.querySelector(".tunnel__end");
  const home = end.parentNode;
  sec.classList.add("is-3d");
  stage.appendChild(end); // real HTML over the canvas
  near(sec, "100% 0px", () => import(THREE_URL).then((THREE) => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.prepend(renderer.domElement);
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
      p = clamp01((HDR - r.top) / span);
      const v = clamp01((p - 0.85) / 0.15); // end card fades in over the last 15%
      end.style.setProperty("--end", v.toFixed(3));
      end.classList.toggle("is-on", v > 0.02);
      end.classList.toggle("is-live", v > 0.5); // clickable once clearly visible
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
  }).catch(() => { sec.classList.remove("is-3d"); home.appendChild(end); stage.querySelector("canvas")?.remove(); }));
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
  const p = $("[data-portal]"), s = $("[data-spiral]"), t = $("[data-tunnel]");
  if (p && wide()) portal(p);
  if (s) spiral(s);
  if (t) tunnel(t);
  const j = [...document.querySelectorAll("#projekti .proof-grid > .pf, .tunnel__grid li")];
  if (j.length) jelly(j);
}

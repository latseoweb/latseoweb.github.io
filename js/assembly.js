// The three sheets align, the design wipes over the drawing, then the SEO notes lift.
(() => {
  const hero = document.querySelector('.workshop');
  const pin = hero.querySelector('.workshop__pin');
  const model = hero.querySelector('.assembly__model');
  const controls = hero.querySelector('.assembly__controls');
  const buttons = [...controls.children];
  const notes = [...hero.querySelector('.assembly__notes').children];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const clamp = n => Math.min(1, Math.max(0, n));
  let pinned = false, frame = 0, active = -1, last = -1;

  function paint(progress) {
    if (progress === last) return;
    last = progress;
    const stage = progress * (buttons.length - 1);
    const open = clamp(1 - stage);
    const reveal = clamp(stage - 1);
    model.style.setProperty('--open', open);
    model.style.setProperty('--guides', clamp(1 - Math.abs(1 - stage) * 2.4));
    model.style.setProperty('--cut', (1 - reveal) * 100 + '%');
    model.style.setProperty('--inspect', clamp((stage - 1.68) * 4) * clamp((2.85 - stage) * 2));
    model.style.setProperty('--scan', clamp(Math.min(reveal, 1 - reveal) * 14));
    const index = Math.round(stage);
    if (active === index) return;
    active = index;
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      notes[i].hidden = i !== index;
    });
  }

  function position() {
    const start = hero.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top);
    return {start, distance: pin.parentElement.offsetHeight - pin.offsetHeight};
  }
  function update() {
    frame = 0;
    if (!pinned) return;
    const {start, distance} = position();
    paint(clamp(-start / distance));
  }
  function resize() {
    const style = getComputedStyle(pin);
    const space = innerHeight - parseFloat(style.top) - (parseFloat(style.getPropertyValue('--dock')) || 0);
    pinned = motion.matches && pin.offsetHeight <= space + 1;
    hero.classList.toggle('assembling', pinned);
    if (pinned) update();
    else paint(Math.max(0, active) / (buttons.length - 1));
  }

  paint(0);
  controls.classList.add('available');
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    const progress = i / (buttons.length - 1);
    if (!pinned) return paint(progress);
    const {start, distance} = position();
    window.scrollBy({top: start + distance * progress, behavior: 'smooth'});
  }));
  function resetTilt() {
    model.parentElement.style.transform = '';
  }
  pin.addEventListener('pointermove', event => {
    if (!motion.matches || innerWidth <= 850 || event.pointerType !== 'mouse') return;
    const x = event.clientX / innerWidth - .5;
    const y = event.clientY / innerHeight - .5;
    model.parentElement.style.transform = `perspective(1200px) rotateY(${x * 9}deg) rotateX(${-y * 6}deg)`;
  });
  pin.addEventListener('pointerleave', resetTilt);
  motion.addEventListener('change', () => { resetTilt(); resize(); });
  addEventListener('scroll', () => {
    if (!frame && pinned) frame = requestAnimationFrame(update);
  }, {passive: true});
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(pin);
  resize();
})();

// Previewing a format is independent of the quote until the visitor follows its link.
(() => {
  const formats = document.querySelector('.formats');
  const list = [...formats.querySelectorAll('details')];
  const samples = formats.querySelector('.samples');
  const previews = samples.querySelectorAll('.sample');
  const devices = samples.querySelectorAll('button');
  const calculator = document.getElementById('calc');
  const need = document.getElementById('calc-need');
  const selected = () => calculator.querySelector('[name="package"]:checked');

  function show(row) {
    list.forEach((item, i) => {
      item.open = row === item;
      previews[i].hidden = row !== item;
    });
  }
  list.forEach(row => {
    row.addEventListener('toggle', () => {
      if (row.open) show(row);
    });
    row.querySelector('.text-link').addEventListener('click', () => {
      if (row.dataset.package === 'landing') {
        const input = selected();
        if (input) {
          input.checked = false;
          input.dispatchEvent(new Event('change', {bubbles: true}));
        }
        need.value = row.dataset.need;
      } else {
        calculator.querySelector(`[name="package"][value="${row.dataset.package}"]`).click();
      }
    });
  });
  devices.forEach((button, i) => button.addEventListener('click', () => {
    samples.classList.toggle('phone', i === 1);
    devices.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  }));
  function sync() {
    const row = list.find(item => item.dataset.package === selected()?.value);
    if (row) show(row);
  }
  calculator.addEventListener('change', event => {
    if (event.target.name === 'package') sync();
  });
  addEventListener('DOMContentLoaded', sync);
  samples.hidden = false;
})();

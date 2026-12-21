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
  const devices = samples.querySelectorAll('.samples__devices button');
  const compact = matchMedia('(max-width:760px)');
  const grid = formats.querySelector('.formats__grid');
  const calculator = document.getElementById('calc');
  const need = document.getElementById('calc-need');
  const selected = () => calculator.querySelector('[name="package"]:checked');

  function positionSample() {
    const row = list.find(item => item.open);
    if (compact.matches && row) {
      if (samples.parentElement !== row) row.querySelector('summary').after(samples);
    } else if (samples.parentElement !== grid) grid.append(samples);
  }
  function show(row) {
    list.forEach((item, i) => {
      item.open = row === item;
      previews[i].hidden = row !== item;
    });
    positionSample();
  }
  list.forEach(row => {
    row.querySelector('summary').addEventListener('click', event => {
      if (!compact.matches || row.open) return;
      event.preventDefault();
      show(row);
      row.scrollIntoView({block: 'start'});
    });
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
  compact.addEventListener('change', positionSample);
  positionSample();
  samples.hidden = false;
})();

// Each miniature has its own local interaction. No order or booking leaves the page.
(() => {
  const samples = document.querySelector('.samples');
  samples.querySelectorAll('button[aria-expanded]').forEach(button => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
    });
  });
  function singleChoice(selector, onSelect) {
    const buttons = samples.querySelectorAll(selector + ' button');
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      onSelect(button);
    }));
  }
  singleChoice('.studio-menu', button => {
    const menu = [...samples.querySelectorAll('.studio-menu button')];
    samples.querySelectorAll('.studio-pages > div').forEach((page, i) => {
      page.hidden = menu[i] !== button;
    });
  });
  singleChoice('.course-slots', button => {
    samples.querySelector('.course-signup span').textContent = '✓ ' + button.textContent;
  });
  const shop = samples.querySelector('.sample--veikals');
  const en = document.documentElement.lang === 'en';
  shop.querySelectorAll('[data-cost]').forEach(button => {
    button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      const cart = [...shop.querySelectorAll('[aria-pressed="true"]')];
      const total = cart.reduce((sum, product) => sum + Number(product.dataset.cost), 0);
      shop.querySelector('.shop-brand output').value = cart.length;
      shop.querySelector('.shop-total output').value = en ? '€' + total : total + ' €';
    });
  });
})();

// Keep the linked gallery intact without JavaScript. Build the index from the same project data.
(() => {
  const section = document.querySelector('.work-index');
  const cards = [...section.querySelectorAll('.proof-card')];
  const choices = section.querySelector('.work-index__choices');
  const buttons = cards.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', 'work-preview');
    const name = document.createElement('span');
    name.textContent = card.querySelector('.proof-card__name').textContent;
    const metric = document.createElement('span');
    const result = card.querySelector('.proof-card__metric')?.textContent;
    metric.textContent = result?.match(/\d+ → \d+/)?.[0] || '—';
    button.append(name, metric);
    button.addEventListener('click', () => {
      select(index);
      const preview = cards[index];
      if (preview.getBoundingClientRect().top < 0) preview.scrollIntoView({block: 'start'});
    });
    choices.append(button);
    return button;
  });
  function select(index) {
    cards.forEach((card, i) => {
      card.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  choices.addEventListener('keydown', event => {
    const i = buttons.indexOf(event.target);
    const next = {ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1,
      Home: 0, End: cards.length - 1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + cards.length) % cards.length;
    buttons[index].focus();
    select(index);
  });
  select(0);
  section.querySelector('.work-index__list').hidden = false;
  section.classList.add('interactive');
})();

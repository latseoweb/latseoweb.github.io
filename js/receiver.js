// Keep the cord anchored while the handset follows the pointer.
(() => {
  const hero = document.querySelector('.lineup');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const receiver = hero.querySelector('.receiver');
  function move(event) {
    if (!motion.matches) return;
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    receiver.style.transform = `perspective(1200px) rotateY(${x * 7}deg) rotate(${y * 2.8}deg)`;
  }
  function reset() { receiver.style.transform = ''; }
  hero.addEventListener('pointermove', move);
  hero.addEventListener('pointerleave', reset);
  hero.addEventListener('pointercancel', reset);
  motion.addEventListener('change', reset);
})();

// The English homepage handles audit requests in its own contact form.
document.querySelector('.lineup a[href="#get-quote"]')?.addEventListener('click', () => {
  const need = document.getElementById('home-need');
  if (need) need.value = 'Free video audit';
});

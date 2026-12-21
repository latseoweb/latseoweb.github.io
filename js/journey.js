// Map the pinned portion of the section to four reversible stages.
(() => {
  const section = document.querySelector('.journey');
  const pin = section.querySelector('.container');
  const rail = section.querySelector('.journey__rail');
  const panels = section.querySelector('.journey__panels');
  const notes = section.querySelector('.trial__feedback');
  const buttons = rail.querySelectorAll('button');
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  let frame=0, active=-1, visible=false;
  function draw(){
    frame=0;
    if(!section.classList.contains('guided')) return;
    const distance=section.offsetHeight-pin.offsetHeight;
    const offset=parseFloat(getComputedStyle(pin).top)-section.getBoundingClientRect().top;
    const progress=Math.max(0,Math.min(1,offset/distance));
    const step=Math.min(3,Math.floor(progress*4));
    section.style.setProperty('--progress',progress);
    section.style.setProperty('--scan',Math.min(1,progress*4));
    if(active===step) return;
    active=step;
    section.dataset.step=step;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===step)));
    for(const group of [rail,panels,notes]){
      [...group.children].forEach((el,i)=>el.classList.toggle('current',i===step));
    }
  }
  function queue(){
    if(visible && !frame) frame=requestAnimationFrame(draw);
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    const start=section.getBoundingClientRect().top-parseFloat(getComputedStyle(pin).top);
    const distance=section.offsetHeight-pin.offsetHeight;
    window.scrollBy({top:start+distance*(i+.5)/buttons.length,behavior:'smooth'});
  }));
  function fit(){
    section.classList.toggle('guided',motion.matches);
    if(!motion.matches) return;
    // Keep every step readable on short screens and at large text sizes.
    if(pin.offsetHeight+parseFloat(getComputedStyle(pin).top)>innerHeight+1){
      section.classList.remove('guided');
      return;
    }
    draw();
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    queue();
  }).observe(section);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',fit);
  motion.addEventListener('change',fit);
  document.fonts.ready.then(fit);
  fit();
})();

(() => {
  const hero = document.querySelector('.workshop');
  const pin = hero.querySelector('.workshop__pin');
  const model = hero.querySelector('.assembly__model');
  const controls = hero.querySelector('.assembly__controls');
  const buttons = [...controls.children];
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const clamp = n => Math.min(1,Math.max(0,n));
  let frame=0, pinned=false;
  function paint(progress) {
    const join=clamp(progress*2);
    const reveal=clamp(progress*2-1);
    model.style.setProperty('--open',1-join);
    model.style.setProperty('--cut',(1-reveal)*100+'%');
    const index=Math.round(progress*2);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  }
  function position(){
    const start=hero.getBoundingClientRect().top-parseFloat(getComputedStyle(pin).top);
    return {start, distance:pin.parentElement.offsetHeight-pin.offsetHeight};
  }
  function update(){
    frame=0;
    if(!pinned) return;
    const {start,distance}=position();
    paint(clamp(-start/distance));
  }
  function schedule(){
    if(!frame && pinned) frame=requestAnimationFrame(update);
  }
  function resize(){
    pinned=motion.matches && pin.offsetHeight<=innerHeight-parseFloat(getComputedStyle(pin).top)-(innerWidth<=700?65:0)+1;
    hero.classList.toggle('assembling',pinned);
    if(pinned) update(); else paint(1);
  }
  controls.classList.add('available');
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    if(!pinned){paint(i/2);return;}
    const {start,distance}=position();
    window.scrollBy({top:start+distance*i/2,behavior:'smooth'});
  }));
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize);
  new ResizeObserver(resize).observe(pin);
  motion.addEventListener('change',resize);
  resize();
})();

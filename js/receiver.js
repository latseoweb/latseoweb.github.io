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

// Let native scrolling run the projector. A static, linked gallery is the fallback.
(() => {
  const section = document.querySelector('.portfolio');
  const stage = section.querySelector('.container');
  const canvas = stage.querySelector('canvas');
  const cards = [...stage.querySelectorAll('.proof-card')];
  const images = cards.map(card => card.querySelector('img'));
  const buttons = stage.querySelectorAll('.channels button');
  const counter = stage.querySelector('.channel-number');
  const finishes = stage.querySelectorAll('[data-finish]');
  let finish = finishes[0].dataset.finish;
  function selectFinish(button){
    finish=button.dataset.finish;
    finishes.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  }
  finishes.forEach(button=>button.addEventListener('click',()=>{
    selectFinish(button);
    queue();
  }));
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 580px)');
  let render, active=-1, frame=0, x=0, y=0, loading=false, intersecting=false;
  const clamp = n => Math.min(1,Math.max(0,n));
  const top = () => parseFloat(getComputedStyle(stage).top);
  const travel = () => section.offsetHeight-stage.offsetHeight;

  function update(){
    frame=0;
    if(!section.classList.contains('playing')) return;
    const rect=section.getBoundingClientRect();
    const progress=clamp((top()-rect.top)/travel());
    const enter=clamp((rect.top-top())/stage.offsetHeight);
    const channel=progress*cards.length;
    const index=Math.min(cards.length-1,Math.floor(channel));
    // Swing through the centre as a new site comes on screen.
    const phase=clamp((channel-.36)/(cards.length-.72));
    const yaw=-.32*Math.cos(phase*Math.PI*2);
    const turn=Math.sin(Math.PI*channel)**2;
    if(index!==active){
      const focused=cards.includes(document.activeElement);
      cards.forEach((card,i)=>{card.hidden=i!==index;});
      if(focused) cards[index].focus({preventScroll:true});
      counter.textContent='0'+(index+1)+' / 0'+cards.length;
      buttons[0].disabled=index===0;
      buttons[1].disabled=index===cards.length-1;
      selectFinish(finishes[index % finishes.length]);
      active=index;
    }
    stage.style.setProperty('--playhead',progress);
    const fading=render(index,enter,turn,yaw,x,y,finish);
    if(fading) queue();
  }
  function queue(){
    if(!frame && intersecting) frame=requestAnimationFrame(update);
  }
  function stop(){
    section.classList.remove('playing');
    cards.forEach(card=>card.hidden=false);
    active=-1;
    window.removeEventListener('scroll',queue);
  }
  async function setup(){
    if(!motion.matches){stop();return;}
    if(loading || !intersecting || section.classList.contains('playing')) return;
    loading=true;
    try {
      if(!render){
        images.forEach(img=>img.loading='eager');
        const [module]=await Promise.all([import('./computer.js'),...images.map(img=>img.decode())]);
        render=module.computer(canvas,images);
      }
      if(!motion.matches || section.getBoundingClientRect().bottom<0) return;
      section.classList.add('playing');
      update();
      window.addEventListener('scroll',queue,{passive:true});
    } catch (error) {
      console.warn("Using the static project gallery.",error);
      stop();
    } finally { loading=false; }
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    const index=active+(i?1:-1);
    const offset=section.getBoundingClientRect().top-top()+travel()*(index+.28)/cards.length;
    window.scrollBy({top:offset,behavior:'smooth'});
  }));
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse') return;
    const rect=canvas.getBoundingClientRect();
    x=(event.clientX-rect.left)/rect.width-.5;
    y=(event.clientY-rect.top)/rect.height-.5;
    queue();
  });
  canvas.addEventListener('pointerleave',()=>{x=y=0;queue();});
  canvas.addEventListener('webglcontextlost',stop);
  canvas.addEventListener('webglcontextrestored',setup);
  motion.addEventListener('change',setup);
  new ResizeObserver(queue).observe(stage);
  new IntersectionObserver(([entry])=>{
    intersecting=entry.isIntersecting;
    if(intersecting){setup();queue();}
  },{rootMargin:'500px 0px'}).observe(section);
})();

// Map the pinned portion of the section to four reversible stages.
(() => {
  const section = document.querySelector('.journey');
  const pin = section.querySelector('.container');
  const rail = section.querySelector('.journey__rail');
  const panels = section.querySelector('.journey__panels');
  const notes = section.querySelector('.trial__feedback');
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
    for(const group of [rail,panels,notes]){
      [...group.children].forEach((el,i)=>el.classList.toggle('current',i===step));
    }
  }
  function queue(){
    if(visible && !frame) frame=requestAnimationFrame(draw);
  }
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

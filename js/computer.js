// Local Three.js r180 subset. The display is a canvas texture of each actual site.
import * as T from './vendor/three.js';

export function computer(canvas, images) {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33,1,.1,80);
  const rig = new T.Group();
  scene.add(rig);
  const paint = (color, roughness=.35, metalness=.12) =>
    new T.MeshStandardMaterial({color,roughness,metalness});
  const shell=paint(0x21644b), edge=paint(0x10392c), black=paint(0x061812);
  const mint=paint(0xcfdcd1), brass=paint(0xedb363,.3,.5);
  function part(geometry,material,x,y,z,parent=rig){
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  function box(w,h,d,r,mat,x,y,z,parent){
    return part(new T.RoundedBoxGeometry(w,h,d,3,r),mat,x,y,z,parent);
  }
  function bank(w,h,d,r,mat,positions,parent=rig){
    const mesh = new T.InstancedMesh(new T.RoundedBoxGeometry(w,h,d,2,r),mat,positions.length);
    positions.forEach((v,i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(...v)));
    parent.add(mesh);
  }
  // Rear case, front moulding, vent slots and the recessed glass surround.
  box(4.65,3.8,2.7,.3,edge,0,.32,-.95);
  box(5.04,4.05,.14,.07,black,0,.32,.38);
  box(5.15,4.15,.88,.19,shell,0,.32,.84);
  box(4.65,3.08,.16,.08,edge,0,.59,1.27);
  box(4.5,2.96,.14,.07,black,0,.59,1.35);
  box(4.5,.28,2.65,.12,black,0,-1.84,-.23);
  for (const sign of [-1,1]) {
    bank(.035,1.25,.06,.015,black,Array.from({length:14},(_,i)=>[sign*2.324,.98,i*.13-1.68]));
  }
  bank(.047,.32,.048,.018,black,Array.from({length:17},(_,i)=>[-.95+i*.085,-1.31,1.28]));
  box(.84,.24,.065,.03,edge,1.39,-1.31,1.3);
  box(.52,.095,.07,.02,black,1.39,-1.31,1.34);
  box(.13,.05,.08,.02,new T.MeshBasicMaterial({color:0xbaff67}),.86,-1.31,1.3);
  part(new T.CylinderGeometry(.145,.145,.12,32),brass,2.1,-1.31,1.32).rotation.x=Math.PI/2;

  function surface(w,h){
    const el=document.createElement('canvas');
    el.width=w; el.height=h;
    const texture=new T.CanvasTexture(el);
    texture.colorSpace=T.SRGBColorSpace;
    return {ctx:el.getContext('2d'),texture};
  }
  const badge=surface(360,96);
  badge.ctx.font='bold 70px sans-serif';
  badge.ctx.fillStyle='#e5ffeb';
  badge.ctx.fillText('LatSEO',10,73);
  part(new T.PlaneGeometry(1.13,.3),new T.MeshBasicMaterial({map:badge.texture,transparent:true}),-1.77,-1.32,1.3);
  const screen=surface(960,600);
  const glass=new T.PlaneGeometry(4.33,2.71,40,28);
  const pos=glass.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)/2.165, y=pos.getY(i)/1.355;
    pos.setXYZ(i,pos.getX(i)*(1-.018*y**6),pos.getY(i)*(1-.03*x**6),.115*(1-x*x)*(1-y*y));
  }
  part(glass,new T.MeshBasicMaterial({map:screen.texture}),0,.59,1.43);
  const keyboard=new T.Group();
  rig.add(keyboard);
  keyboard.rotation.x=.15;
  box(4.9,.27,1.62,.105,shell,0,0,0,keyboard);
  box(4.68,.09,1.46,.04,black,0,.12,0,keyboard);
  const keys=[];
  for(let row=0;row<5;row++) for(let col=0;col<16;col++){
    if(row===4 && col>=4 && col<=10) continue;
    if(col===15 && row===2) continue;
    keys.push([(col-7.5)*.286,.215,(row-2)*.28]);
  }
  bank(.257,.15,.25,.034,mint,keys,keyboard);
  box(1.97,.15,.25,.036,mint,-.143,.215,.56,keyboard);
  box(.257,.15,.25,.03,brass,2.145,.215,0,keyboard);
  const cord=new T.CatmullRomCurve3([[-1,-1.65,-1],[-3.4,-1.9,-1.5],[-3.2,-1.9,1.9],[-1.85,-1.9,2.42]].map(p=>new T.Vector3(...p)));
  part(new T.TubeGeometry(cord,56,.052,10,false),edge,0,0,0);
  scene.add(new T.HemisphereLight(0xebfff2,0x829682,1.55));
  function light(color,power,x,y,z){
    const lamp=new T.DirectionalLight(color,power);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  light(0xfff8dc,2.25,-4,6,6);
  light(0x87ffcc,5,4,3,-4);
  light(0x98baff,2,-5,1,-2);
  let current=-1, width=0, height=0;
  function show(index){
    const c=screen.ctx;
    c.drawImage(images[index],0,0,960,600);
    c.fillStyle='#001e181f';
    for(let i=0;i<600;i+=4)c.fillRect(0,i,960,1);
    const shine=c.createLinearGradient(0,0,420,600);
    shine.addColorStop(0,'#efffff40');
    shine.addColorStop(.55,'#ffffff00');
    c.fillStyle=shine;c.fillRect(0,0,960,600);
    screen.texture.needsUpdate=true;
    current=index;
  }
  const from = shell.color.clone(), to = shell.color.clone();
  let selected, started;
  return (index,enter,turn,yaw,x,y,finish)=>{
    const now = performance.now();
    if (selected !== finish) {
      // Retarget from the displayed colour even when scrolling reverses mid-fade.
      from.copy(shell.color);
      to.set(finish);
      started = now;
      selected = finish;
    }
    const t = Math.min(1,(now-started)/700);
    shell.color.lerpColors(from,to,t*t*(3-2*t));
    edge.color.copy(shell.color).multiplyScalar(.34);
    if(index!==current) show(index);
    if(width!==canvas.clientWidth || height!==canvas.clientHeight){
      width=canvas.clientWidth; height=canvas.clientHeight;
      if(!width || !height)return;
      renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
    }
    camera.position.set(0,1.65,Math.max(12.9,14.4/camera.aspect));
    camera.lookAt(0,-.43,0);
    rig.rotation.set(.055+.078*y+.09*turn, yaw+1.85*enter+.22*x, -.04+.18*enter+.055*turn);
    rig.position.set(-yaw*.68,-1.15*enter+.09*turn,0);
    rig.scale.setScalar(1-.35*enter+.045*turn);
    keyboard.position.set(.03,-1.94-.32*enter,2.96+.46*enter);
    renderer.render(scene,camera);
    return t < 1;
  };
}

/* Camera, moving objects, undo, lights and saving. The house itself is in house.js. */
{
const $=i=>document.getElementById(i),canvas=$('c'),KEY='villa3d-1';
const R=new T.WebGLRenderer({canvas,antialias:true});
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const cam=new T.PerspectiveCamera(62,1,.04,70);
let S={set:'b',light:'day'},saved=null;
try{saved=JSON.parse(localStorage.getItem(KEY));if(saved&&saved.S)Object.assign(S,saved.S)}catch(e){}
let mode='look',sel=null,dirty=true;const redraw=()=>{dirty=true},reshade=()=>{R.shadowMap.needsUpdate=true;dirty=true};

/* ---------- light ---------- */
const hemi=new T.HemisphereLight(0xffffff,0x8a6a58,.6),amb=new T.AmbientLight(0xffe2cc,.2),sun=new T.DirectionalLight(0xfff0d8,1.6);
sun.position.set(1.5,7.5,21);sun.target.position.set(4.5,0,7.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:9,bottom:-9,near:1,far:32});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;
scene.add(hemi,amb,sun,sun.target);
let env;function probe(){
  const rt=new T.WebGLCubeRenderTarget(256,{format:T.RGBFormat,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cc=new T.CubeCamera(.1,40,rt);
  scene.environment=null;cc.position.set(3,1.5,6.9);scene.add(cc);cc.update(R,scene);scene.remove(cc);
  const p=new T.PMREMGenerator(R);if(env)env.dispose();env=p.fromCubemap(rt.texture);scene.environment=env.texture;p.dispose();rt.dispose();
}
function lighting(){const d=S.light==='day';hemi.intensity=d?.55:.12;amb.intensity=d?.28:.2;sun.intensity=d?1.7:0;for(const l of lamps)l.intensity=l.userData.k*(d?.3:.95);
  LEAVES.color.set(d?0xffffff:0x0c1420);R.toneMappingExposure=d?1:1.2;scene.background=col(d?'#c9a27c':'#1d0906');for(const m of Object.values(mats))if(m.isMeshStandardMaterial)m.envMapIntensity=m===MIRROR?1.5:d?.5:.6;probe();reshade();press('light',S.light)}

/* ---------- camera: walking, or orbiting from outside ---------- */
const spots={door:[4.9,10.9,.12,-.06,66],table:[2.9,10.4,.1,-.12,64],miro:[3.3,5.6,PI/2,.05,62],lamp:[6.3,8.95,-PI/2,-.03,72],phone:[1.5,3.2,-PI/2+.15,0,62],books:[3.9,1.3,-PI/2,-.08,66],garden:[2.6,6.2,PI+.12,-.04,66]};
const W={x:0,z:0,yaw:0,pitch:0,fov:62},O={t:V(4.3,0,4.7),yaw:.55,pitch:.85,d:17};let orbit=false,tw=null;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function aim(){
  if(orbit){cam.fov=38;const c=Math.cos(O.pitch);cam.position.set(O.t.x+O.d*c*Math.sin(O.yaw),O.t.y+O.d*Math.sin(O.pitch),O.t.z+O.d*c*Math.cos(O.yaw));cam.up.set(0,1,0);cam.lookAt(O.t)}
  else{cam.fov=W.fov;cam.position.set(W.x,1.55,W.z);cam.rotation.set(W.pitch,W.yaw,0,'YXZ')}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  for(const a of arch)a.g.visible=!orbit||cam.position.clone().sub(a.p).dot(a.n)>0;
  for(const c of scene.children)if(c.material===LEAVES)c.visible=!orbit;
  const n=V(),p=V();for(const it of items)if(it.kind==='wall'&&!it.gone){n.set(0,0,1).transformDirection(it.g.matrixWorld);it.g.visible=!orbit||cam.position.clone().sub(it.g.getWorldPosition(p)).dot(n)>0}else if(it.kind==='ceil')it.g.visible=!it.gone&&!orbit;
  redraw()}
function go(k){select(null);tw=null;const a=canvas.clientWidth/canvas.clientHeight;
  if(k==='doll'||k==='top'){orbit=true;const f=Math.max(1,1.05/a);O.t.set(4.4,0,k==="top"?4.6:5);O.yaw=k==='top'?0:.6;O.pitch=k==='top'?1.5607:.86;O.d=(k==='top'?25:24.5)*f;aim();say(k==='top'?'The whole plan. Drag to turn it, pinch or scroll to zoom.':'Drag to spin the house. Two fingers or right-drag to slide it.')}
  else{const s=spots[k],was=orbit;orbit=false;const to={x:s[0],z:s[1],yaw:s[2],pitch:s[3],fov:Math.min(86,s[4]*(a<1?1.25:1))};
    if(was||still){Object.assign(W,to);aim()}else{const f={...W},t0=performance.now();let dy=(to.yaw-f.yaw)%(2*PI);if(dy>PI)dy-=2*PI;if(dy<-PI)dy+=2*PI;tw=n=>{let u=clamp((n-t0)/900,0,1);u=u*u*(3-2*u);for(const q of['x','z','pitch','fov'])W[q]=f[q]+(to[q]-f[q])*u;W.yaw=f.yaw+dy*u;aim();if(u===1)tw=null}}}
  $('go').value=k}
const inRoom=(x,z)=>{const m=.22;for(const r of Object.values(rooms))if(x>r[0]+(r===rooms.yellow||r===rooms.hall?-.3:m)&&x<r[1]-m&&z>r[2]+m&&z<r[3]-m)return !(x>4.2&&x<6.05&&Math.abs(z-6.5)<.25);return doorways.some(d=>x>=d[0]-.1&&x<=d[1]+.1&&z>d[2]+.18&&z<d[3]-.18)||doorways.some(d=>x>d[0]+.18&&x<d[1]-.18&&z>=d[2]-.1&&z<=d[3]+.1)};
function step(k,m){tw=null;
  if(k==='in'||k==='out'){zoom(k==='in'?1-m*.6:1+m*.6);return}
  if(orbit){const s=m*2.5,c=Math.cos(O.yaw),n=Math.sin(O.yaw),[r,f]={f:[0,1],b:[0,-1],l:[-1,0],r:[1,0]}[k];O.t.x+=(r*c-f*n)*s;O.t.z+=(-r*n-f*c)*s;aim();return}
  const c=Math.cos(W.yaw),n=Math.sin(W.yaw),[r,f]={f:[0,1],b:[0,-1],l:[-1,0],r:[1,0]}[k],dx=(r*c-f*n)*m,dz=(-r*n-f*c)*m;
  if(inRoom(W.x+dx,W.z)||!inRoom(W.x,W.z))W.x+=dx;if(inRoom(W.x,W.z+dz)||!inRoom(W.x,W.z))W.z+=dz;aim()}
function zoom(k){if(orbit)O.d=clamp(O.d*k,2,48);else W.fov=clamp(W.fov*k,9,88);aim()}

/* ---------- objects ---------- */
const ray=new T.Raycaster(),mouse=new T.Vector2(),shown=o=>{while(o){if(!o.visible)return false;o=o.parent}return true};
const owner=o=>{while(o&&!o.userData.it)o=o.parent;return o&&o.userData.it};
const cast=(e,ok)=>{const b=canvas.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);return ray.intersectObjects(scene.children,true).find(h=>h.object.isMesh&&h.object.material!==BLOB&&h.object.material!==LEAVES&&shown(h.object)&&(!ok||ok(h)))};
const hint=new T.BoxHelper(new T.Object3D(),0xffd489);hint.material.depthTest=false;hint.material.transparent=true;hint.renderOrder=9;hint.visible=false;scene.add(hint);
const say=t=>{$('tip').textContent=t};
function select(it){sel=it;document.body.classList.toggle('sel',!!it);$('edit').hidden=!it;hint.visible=!!it;if(it){$('ename').textContent=it.name;hint.setFromObject(it.g)}redraw()}
const snap=()=>JSON.stringify(items.map(i=>[i.id,i.g.position.toArray().map(n=>+n.toFixed(3)),i.g.rotation.toArray().slice(0,3).map(n=>+n.toFixed(3)),+i.g.scale.x.toFixed(3),i.gone?1:0,(owner(i.g.parent)||{}).id||0]));
function restore(j){for(const[id,p,r,s,gone,on]of JSON.parse(j)){const i=byId[id];if(!i)continue;const par=on&&byId[on]?byId[on].g:scene;if(i.g.parent!==par)par.add(i.g);i.g.position.fromArray(p);i.g.rotation.set(...r);i.g.scale.setScalar(s);i.gone=!!gone}refresh()}
const refresh=()=>{for(const i of items)i.g.visible=!i.gone&&(!i.set||i.set===S.set);scene.updateMatrixWorld(true);aim();reshade()};
const first=snap(),past=[];
const store=()=>{$('undo').disabled=!past.length;try{localStorage.setItem(KEY,JSON.stringify({S,items:snap()}))}catch(e){}};
const act=f=>{const b=snap();f();scene.updateMatrixWorld(true);if(sel)hint.setFromObject(sel.g);if(snap()!==b){past.push(b);if(past.length>80)past.shift();store()}aim();reshade()};
const inside=(o,g)=>{while(o){if(o===g)return true;o=o.parent}return false};
const flat=new T.Plane(),hit=V(),nn=V();
let drag=null;
function grab(it,h){drag={it,before:snap(),off:it.g.getWorldPosition(V()).sub(h.point),n:null,y:h.point.y};nn.set(0,0,1).transformDirection(it.g.matrixWorld);drag.n=nn.clone()}
function slide(e){const it=drag.it,g=it.g;
  if(it.kind==='wall'){const h=cast(e,h=>h.object.userData.wall&&!inside(h.object,g));if(!h)return;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(Math.abs(n.y)>.3)return;
    if(n.dot(drag.n)<.9){drag.n.copy(n);drag.off.set(0,0,0);g.rotation.set(0,Math.atan2(n.x,n.z),0)}
    const gap=.005+(it.id==='miro'?.025:0),o=drag.off.clone();o.addScaledVector(n,-o.dot(n));g.position.copy(h.point).add(o).addScaledVector(n,gap);g.position.y=clamp(g.position.y,.2,H-.1)}
  else if(it.kind==='top'){const h=cast(e,h=>!inside(h.object,g)&&(h.object.userData.floor||(()=>{const o=owner(h.object);return o&&o.kind!=='wall'&&o.kind!=='ceil'&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.8})()));if(!h)return;
    const o=owner(h.object),par=o&&(!o.set||o.set===it.set)?o.g:scene;if(g.parent!==par)par.attach(g);g.position.copy(par.worldToLocal(h.point.clone()));if(par!==scene)g.position.y+=.001}
  else{const b=canvas.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);flat.set(V(0,1,0),-drag.y);if(!ray.ray.intersectPlane(flat,hit)||hit.distanceTo(cam.position)>40)return;g.position.x=clamp(hit.x+drag.off.x,.1,8.95);g.position.z=clamp(hit.z+drag.off.z,-2.65,11.38)}
  g.updateMatrixWorld(true);hint.setFromObject(g);reshade()}
function drop(){const d=drag;drag=null;if(snap()!==d.before){past.push(d.before);store();say('Moved. It stays there in this browser; Undo or Reset brings it back.')}aim();reshade()}

/* ---------- pointer and keys ---------- */
const pts=new Map();let moved=0,pinch=0,mid=null,downHit=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});tw=null;
  if(pts.size===1){moved=0;downHit=cast(e);if(mode==='move'&&e.button===0&&downHit){const it=owner(downHit.object);if(it){select(it);grab(it,downHit)}}}
  else{if(drag)drop();pinch=0;mid=null}});
canvas.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m=[(a.x+b.x)/2,(a.y+b.y)/2];if(pinch)zoom(pinch/d);if(mid&&orbit)pan(m[0]-mid[0],m[1]-mid[1]);pinch=d;mid=m;return}
  if(drag){if(moved>5)slide(e);return}
  if(orbit){if(e.buttons&2||e.shiftKey)pan(dx,dy);else{O.yaw-=dx*.006;O.pitch=clamp(O.pitch+dy*.005,.12,1.5607);aim()}}
  else{const k=W.fov/canvas.clientHeight*PI/180;W.yaw+=dx*k;W.pitch=clamp(W.pitch+dy*k,-1.35,1.35);aim()}});
const pan=(dx,dy)=>{const k=O.d*.7/canvas.clientHeight,c=Math.cos(O.yaw),n=Math.sin(O.yaw);O.t.x-=(dx*c+dy*n)*k;O.t.z-=(-dx*n+dy*c)*k;aim()};
const up=e=>{if(!pts.delete(e.pointerId))return;pinch=0;mid=null;if(drag){drop();return}
  if(moved<7&&e.type==='pointerup'&&!pts.size){const it=downHit&&owner(downHit.object);if(mode==='move')select(it||null);else say(it?it.name:'Drag to look around. Scroll or pinch to zoom.')}};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-80,80)*.0022))},{passive:false});
const held=new Set(),keys={ArrowUp:'f',ArrowDown:'b',ArrowLeft:'l',ArrowRight:'r',w:'f',s:'b',a:'l',d:'r','+':'in','=':'in','-':'out'};
addEventListener('keydown',e=>{if(e.target.closest('select,button')&&!keys[e.key]||e.target.closest('select')||e.ctrlKey&&e.key!=='z'||e.metaKey&&e.key!=='z')return;
  if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('undo').click();return}
  if(e.key==='Escape')select(null);else if((e.key==='Delete'||e.key==='Backspace')&&sel)$('rm').click();else if(keys[e.key]){held.add(keys[e.key]);e.preventDefault()}});
addEventListener('keyup',e=>held.delete(keys[e.key]));addEventListener('blur',()=>held.clear());
for(const b of $('pad').children){b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.k)});for(const n of['pointerup','pointerleave','pointercancel'])b.addEventListener(n,()=>held.delete(b.dataset.k));b.addEventListener('click',e=>{if(!e.detail)step(b.dataset.k,.3)})}

/* ---------- buttons ---------- */
const press=(id,v)=>{for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===v)};
const group=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)f(b.dataset.v)});
group('mode',v=>{mode=v;press('mode',v);select(null);say(v==='move'?'Drag any object to move it. Tap it to turn, resize or remove it.':'Drag to look around. Scroll or pinch to zoom.')});
group('set',v=>{S.set=v;press('set',v);select(null);refresh();store()});
group('light',v=>{S.light=v;lighting();store()});
$('go').addEventListener('change',e=>go(e.target.value));
const edit=(id,f)=>$(id).addEventListener('click',()=>sel&&act(()=>f(sel)));
const spin=a=>i=>i.kind==='wall'?i.g.rotateZ(a/3):i.g.rotateY(a);
edit('rl',spin(PI/12));edit('rr',spin(-PI/12));
edit('up',i=>{i.g.position.y=Math.min(H+.6,i.g.position.y+.05)});edit('dn',i=>{i.g.position.y=Math.max(i.kind==='floor'?0:-1.2,i.g.position.y-.05)});
edit('sm',i=>i.g.scale.setScalar(Math.max(.3,i.g.scale.x*.92)));edit('bg',i=>i.g.scale.setScalar(Math.min(3,i.g.scale.x*1.087)));
$('rm').addEventListener('click',()=>{const i=sel;if(!i)return;act(()=>{i.gone=true;i.g.visible=false});select(null);say(i.name+' removed. Undo brings it back.')});
$('ok').addEventListener('click',()=>select(null));
$('undo').addEventListener('click',()=>{if(!past.length)return;select(null);restore(past.pop());store()});
$('reset').addEventListener('click',()=>{const b=snap();if(b===first)return;past.push(b);select(null);restore(first);store();say('Everything is back in place. Undo returns your arrangement.')});

/* ---------- start ---------- */
const size=()=>{const m=canvas.parentElement;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(m.clientWidth,m.clientHeight,false);cam.aspect=m.clientWidth/Math.max(1,m.clientHeight);aim()};
if(saved&&saved.items)try{restore(saved.items)}catch(e){restore(first)}else refresh();
press('mode',mode);press('set',S.set);lighting();$('undo').disabled=true;
const ro=new ResizeObserver(size);ro.observe(canvas.parentElement);size();go('door');if(tw){tw(performance.now()+2000)}
let last=performance.now();
(function loop(n){requestAnimationFrame(loop);const dt=Math.min(.05,((n||last)-last)/1000);last=n||last;if(tw)tw(n);for(const k of held)step(k,dt*(k==='in'||k==='out'?1.6:1.9));if(dirty){dirty=false;R.render(scene,cam)}})();
manager.onProgress=(u,a,b)=>{$('load').textContent=`Hanging the pictures… ${a} of ${b}`};
manager.onLoad=()=>{lighting();$('load').hidden=true};manager.onError=()=>{$('load').hidden=true};
window.villa={cam,W,O,go,R,area:Object.values(rooms).reduce((a,r)=>a+(r[1]-r[0])*(r[3]-r[2]),0),aim};
}

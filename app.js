/* Camera, moving objects, undo, lights and saving. The house itself is in house.js. */
{
const $=i=>document.getElementById(i),canvas=$('c'),KEY='villa3d-1';
for(const[m,h]of[[RED,'a94e2e'],[OLIVE,'8a7636']])m.userData.hex=h;
const R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
R.outputEncoding=T.LinearEncoding;R.toneMapping=T.NoToneMapping;R.autoClear=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const cam=new T.PerspectiveCamera(62,1,.04,70);
let S={set:'a',light:'day'},saved=null;
try{saved=JSON.parse(localStorage.getItem(KEY));if(saved&&saved.S)Object.assign(S,saved.S)}catch(e){}
let mode='look',sel=null,dirty=true,orbit=false;const redraw=()=>{dirty=true},reshade=()=>{stale();dirty=true};

const hint=new T.BoxHelper(new T.Object3D(),0xffd489);hint.material.depthTest=false;hint.material.transparent=true;hint.renderOrder=9;hint.visible=false;scene.add(hint);
/* ---------- light ----------
   Daylight enters through the windows and the front door, the sun shines in, every lamp glows, and all of it bounces off walls and floor.
   Each pass uses one lamp, one spot in a window or one bounce, with real shadows. Many passes averaged give the finished light.
   The same passes are stored in the room (GIU), so the light stays right while you walk. */
const phone=matchMedia('(pointer:coarse)').matches;
const amb=new T.AmbientLight(0xffffff,.05),sun=new T.DirectionalLight(0xffe2b8,0),rover=new T.PointLight(0xffffff,0,6,1.6),beam=new T.SpotLight(0xffffff,0,13,1.35,1,2);
const SUN=V(1.5,7.5,21),AIM=V(4.5,0,7.5);sun.position.copy(SUN);sun.target.position.copy(AIM);
sun.castShadow=rover.castShadow=beam.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:9,bottom:-9,near:1,far:40});sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;
rover.shadow.mapSize.set(512,512);rover.shadow.camera.near=.05;rover.shadow.bias=-.004;rover.shadow.normalBias=.015;beam.shadow.mapSize.set(phone?512:1024,phone?512:1024);beam.shadow.camera.near=.06;beam.shadow.bias=-.0015;beam.shadow.normalBias=.012;
scene.add(amb,sun,sun.target,rover,beam,beam.target);const suns=[sun,rover,beam];for(const l of[amb,...suns])l.layers.enableAll();for(const l of suns)l.shadow.autoUpdate=false;R.shadowMap.autoUpdate=true;for(const l of lamps)l.visible=false;
let base={},active=[],CYCLE=60,PASSES=180;
const lampOn=l=>{for(let o=l.parent;o;o=o.parent){const i=o.userData.it;if(i&&(i.gone||i.set&&i.set!==S.set))return false}return true};
function levels(){const d=S.light==='day';base={d,amb:d?.05:.04,sun:d?3.4:0,lamp:d?.55:1.35,win:d?2.1:0,back:d?1.5:2.6}}
function plan(){active=lamps.filter(lampOn);CYCLE=3*Math.max(8,active.length);PASSES=CYCLE*Math.max(2,Math.round((phone?110:260)/CYCLE))}
/* openings that let daylight in: x0, x1, y0, y1, z, direction */
const OPEN_=[[1.2,2.5,.6,2.7,11.22,-1],[4.7,5.75,.1,2.45,11.3,-1],[6.9,8.3,.6,2.7,11.22,-1],[2.8,3.85,.6,2.5,-2.7,1]],COOL=new T.Color(.86,.95,1.08),AREA=OPEN_.map(o=>(o[1]-o[0])*(o[3]-o[2])),SUMA=AREA.reduce((a,b)=>a+b);
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const pane=(q,u,v)=>{let t=q*SUMA,i=0;while(i<3&&t>AREA[i])t-=AREA[i++];const o=OPEN_[i];return{p:V(o[0]+(o[1]-o[0])*u,o[2]+(o[3]-o[2])*v,o[4]),n:V(0,0,o[5])}};
const cosDir=(n,u,v)=>{const a=2*PI*u,r=Math.sqrt(v),t=Math.abs(n.y)>.9?V(1,0,0):V(0,1,0),x=t.clone().cross(n).normalize(),y=n.clone().cross(x);return x.multiplyScalar(Math.cos(a)*r).addScaledVector(y,Math.sin(a)*r).addScaledVector(n,Math.sqrt(1-v))};
const fall=(d,c,k)=>Math.pow(Math.max(0,1-d/c),k),shell=[],bray=new T.Raycaster();
const point=(p,n,c,i,dist,dec)=>{beam.position.copy(p);beam.target.position.copy(p).add(n);beam.color.copy(c);beam.intensity=i;beam.distance=dist;beam.decay=dec;beam.shadow.needsUpdate=true};
function bounce(k,w){const u=halton(k,2),v=halton(k,3),q=halton(k,5),s=halton(k,7),a=halton(k,11);let o,d,c,e;
  if(base.d&&s<.5){const f=pane(q,a,halton(k,13));o=f.p;d=cosDir(f.n,u,v);c=COOL.clone();e=t=>base.win*fall(t,13,2)/.5}
  else if(base.d&&s<.75){const f=pane(q*.98,u,v);o=f.p;d=AIM.clone().sub(SUN).normalize();if(f.n.z>0)return;c=sun.color.clone();e=()=>base.sun*.5/.25}
  else{if(!active.length)return;const l=active[Math.floor(q*active.length)],y=2*v-1,r=Math.sqrt(1-y*y);o=l.getWorldPosition(V());d=V(r*Math.cos(2*PI*u),y,r*Math.sin(2*PI*u));c=l.color.clone();e=t=>l.userData.k*base.lamp*active.length*fall(t,l.distance,1.6)*.42/(base.d?.25:1)}
  bray.set(o,d);bray.near=.02;const h=bray.intersectObjects(shell.filter(m=>m.visible&&(!m.parent||m.parent.visible)),false)[0];if(!h)return;
  const m=h.object.material,al=m===FLOOR?new T.Color(.46,.45,.44):m.color.clone();c.multiply(al);const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);
  point(h.point.addScaledVector(n,.05),n,c,e(h.distance)*base.back*w,10,1.5)}
function studio(i){const kind=i%3,k=Math.floor(i/3)+1,u=halton(k,2),v=halton(k,3);BLOB.visible=false;amb.intensity=base.amb;sun.intensity=rover.intensity=beam.intensity=0;
  if(kind===0){if(base.sun){sun.intensity=base.sun*3;sun.position.set(SUN.x+(u-.5)*.9,SUN.y+(v-.5)*.9,SUN.z);sun.shadow.needsUpdate=true}
    if(active.length){const l=active[(k-1)%active.length];l.getWorldPosition(rover.position);const s=halton(k,5)*2*PI,r=.17;rover.position.x+=Math.cos(s)*r*u;rover.position.z+=Math.sin(s)*r*u;rover.position.y+=(v-.5)*r;rover.color.copy(l.color);rover.distance=l.distance;rover.intensity=l.userData.k*base.lamp*3*active.length;rover.shadow.needsUpdate=true}}
  else if(kind===1&&base.d){const f=pane(halton(k,5),u,v);point(f.p,f.n,COOL,base.win*3,13,2)}
  else bounce(base.d?k:2*k+kind,base.d?3:1.5);
  for(const l of suns){l.updateMatrixWorld();if(l.target)l.target.updateMatrixWorld()}}
const calm=()=>{GIU.uMode.value=1;amb.intensity=sun.intensity=rover.intensity=beam.intensity=0;BLOB.visible=!fresh;BLOB.opacity=.6};

/* what mirrors and shiny things reflect */
let env,cubeAt=null;const cubeRT=new T.WebGLCubeRenderTarget(phone?512:1024,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cubeCam=new T.CubeCamera(.08,40,cubeRT);scene.add(cubeCam);
function probe(){calm();BLOB.visible=false;const p=orbit?V(3,1.5,6.9):cam.position.clone();MIRROR.envMap=null;MIRROR.needsUpdate=true;const m0=MIRROR.color.getHex();MIRROR.color.set(0x8a8078);scene.environment=null;cubeCam.position.copy(p);FL.uGain.value=0;cubeCam.update(R,scene);
  const g=new T.PMREMGenerator(R);if(env)env.dispose();env=g.fromCubemap(cubeRT.texture);scene.environment=env.texture;g.dispose();MIRROR.color.setHex(m0);MIRROR.envMap=cubeRT.texture;MIRROR.needsUpdate=true;cubeAt=p}
let ready=false;function lighting(){const d=S.light==='day';levels();plan();lamps.forEach((l,i)=>l.color.copy(WARM[i]).lerp(new T.Color(1,.86,.7),d?.2:.45));LEAVES.color.set(d?0xffffff:0x0a1018).multiplyScalar(d?2.1:1);scene.background=col(d?'#c9a27c':'#160705');for(const m of Object.values(mats))if(m.isMeshStandardMaterial)m.envMapIntensity=1;FLOOR.envMapIntensity=.25;GLASS.envMapIntensity=1.4;stale();if(ready){bakeStart();for(let i=0;i<CYCLE;i++){studio(tick++);bakePass(true)}}calm();probe();dirty=true;press('light',S.light)}

/* ---------- picture: floor reflection, averaging, glow and film look ---------- */
const FL={uRef:{value:null},uMat:{value:new T.Matrix4()},uGain:{value:0},uJit:{value:new T.Vector2()}};
FLOOR.onBeforeCompile=s=>{GI(s);Object.assign(s.uniforms,FL);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uMat;varying vec4 vRef;varying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq=modelMatrix*vec4(position,1.);vW=wq.xyz;vRef=uMat*wq;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRef;uniform float uGain;uniform vec2 uJit;varying vec4 vRef;varying vec3 vW;').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
  if(uGain>0.){vec3 vd=normalize(cameraPosition-vW);float fr=.055+.75*pow(1.-clamp(vd.y,0.,1.),4.);vec2 q=vRef.xy/vRef.w;float wob=sin(vW.x*9.+sin(vW.z*7.))*.0012;vec3 r=vec3(0.);
    for(int i=0;i<4;i++){float a=float(i)*1.571+uJit.x*6.283;r+=min(texture2D(uRef,q+vec2(cos(a),sin(a))*(.0012+.0045*uJit.y)+wob).rgb,vec3(6.));}
    outgoingLight=outgoingLight*(1.-fr*.6)+r*.25*fr*uGain;}
  gl_FragColor = vec4( outgoingLight, diffuseColor.a );`)};
const HF={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat},gl2=R.capabilities.isWebGL2;R.getContext().getExtension('EXT_color_buffer_float');R.getContext().getExtension('EXT_color_buffer_half_float');
const live=gl2&&!phone?new T.WebGLMultisampleRenderTarget(4,4,HF):new T.WebGLRenderTarget(4,4,HF),shot=new T.WebGLRenderTarget(4,4,HF),sum=new T.WebGLRenderTarget(4,4,{...HF,depthBuffer:false}),refl=new T.WebGLRenderTarget(4,4,HF),glowA=new T.WebGLRenderTarget(4,4,{...HF,depthBuffer:false}),glowB=new T.WebGLRenderTarget(4,4,{...HF,depthBuffer:false});
const quadS=new T.Scene(),quadC=new T.OrthographicCamera(-1,1,1,-1,0,1),quadM=new T.Mesh(new T.PlaneGeometry(2,2));quadM.frustumCulled=false;quadS.add(quadM);
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',shader=(f,u,o)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;'+f,uniforms:u,depthTest:false,depthWrite:false,...o});
const addM=shader('uniform sampler2D t;void main(){gl_FragColor=min(texture2D(t,v),vec4(24.));}',{t:{value:null}},{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,transparent:true});
const blurM=shader('uniform sampler2D t;uniform vec2 d;uniform float k,cut;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float g=exp(-float(i*i)/26.);vec3 s=min(texture2D(t,v+d*float(i)).rgb*k,vec3(8.));c+=max(s-cut,0.)*g;w+=g;}gl_FragColor=vec4(c/w,1.);}',{t:{value:null},d:{value:new T.Vector2()},k:{value:1},cut:{value:0}});
const film=shader(`uniform sampler2D a,b,g,eye;uniform float key,n,mixB,ex,asp,sat;
vec3 aces(vec3 c){c*=ex/.6*clamp(pow(key/exp(texture2D(eye,vec2(.5)).r),.55),.6,2.6);c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec3 c=texture2D(a,v).rgb;if(mixB>0.)c=mix(c,texture2D(b,v).rgb/n,mixB);c+=texture2D(g,v).rgb*.5;vec2 q=(v-.5)*vec2(min(asp,1.4),1.);c*=1.-.42*dot(q,q);c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`,{a:{value:null},b:{value:null},g:{value:null},n:{value:1},mixB:{value:0},ex:{value:1},asp:{value:1},sat:{value:.9},eye:{value:null},key:{value:.16}});
const pass=(m,to,clear=true)=>{quadM.material=m;R.setRenderTarget(to);R.autoClear=clear;R.render(quadS,quadC);R.autoClear=true};
const cam2=new T.PerspectiveCamera(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function floorMirror(){if(orbit||cam.position.y<.05){FL.uGain.value=0;return}
  const d=cam.getWorldDirection(V()),t=cam.position.clone().add(d);cam2.position.set(cam.position.x,-cam.position.y,cam.position.z);cam2.up.set(0,1,0).applyQuaternion(cam.quaternion);cam2.up.y*=-1;t.y*=-1;cam2.lookAt(t);cam2.projectionMatrix.copy(cam.projectionMatrix);cam2.updateMatrixWorld();cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert();
  FL.uMat.value.copy(bias).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);const h=hint.visible;hint.visible=false;FL.uGain.value=0;FL.uRef.value=null;R.setRenderTarget(refl);R.render(scene,cam2);hint.visible=h;FL.uRef.value=refl.texture;FL.uGain.value=1}
/* ---------- storing light: a flat map for walls, floor and ceiling, and a grid of points in the air for everything else ---------- */
const AT=2048,mapT=o=>new T.WebGLRenderTarget(AT,AT,{...HF,depthBuffer:false}),gridT=()=>new T.WebGLRenderTarget(120,180,{...HF,depthBuffer:false}),LM=[mapT(),mapT(),mapT()],PR=[gridT(),gridT(),gridT()];
{let X=2,Y=2,row=0;const K=64,place=(w,h)=>{w=Math.ceil(w*K);h=Math.ceil(h*K);if(X+w+4>AT){X=2;Y+=row+4;row=0}const r=[X,Y,w,h];X+=w+4;row=Math.max(row,h);return r};
 const give=(mesh,r,f)=>{const q=mesh.geometry,p=q.attributes.position,a=new Float32Array(p.count*2),t=V(),ix=q.index;for(let i=0;i<p.count;i++){t.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);const[u,v]=f(t);a[i*2]=u;a[i*2+1]=v}
   const id=i=>ix?ix.getX(i):i,[i,j,k]=[id(0),id(1),id(2)],turn=(a[j*2]-a[i*2])*(a[k*2+1]-a[i*2+1])-(a[k*2]-a[i*2])*(a[j*2+1]-a[i*2+1])<0;
   for(let i=0;i<p.count;i++){const u=turn?1-a[i*2]:a[i*2];a[i*2]=(r[0]+.5+u*(r[2]-1))/AT;a[i*2+1]=(r[1]+.5+a[i*2+1]*(r[3]-1))/AT}q.setAttribute('lm',new T.BufferAttribute(a,2));mesh.layers.enable(1);mesh.receiveShadow=true;shell.push(mesh)};
 scene.updateMatrixWorld(true);const rf=place(9.3,14.4),rc=place(9.3,14.4),flat=t=>[(t.x+.1)/9.3,(t.z+2.9)/14.4];
 for(const m of scene.children)if(m.isMesh&&(m.material===FLOOR||m.material===CEIL))give(m,m.material===FLOOR?rf:rc,flat);
 for(const w of arch){const r=place(w.b-w.a,H);for(const m of w.face.children)give(m,r,t=>[((w.axis==='x'?t.z:t.x)-w.a)/(w.b-w.a),t.y/H])}
 if(Y+row>AT)console.error('light map is full');
 const P=[],N=[],L=[],D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];for(let a=0;a<6;a++)for(let y=0;y<GR.y;y++)for(let z=0;z<GR.z;z++)for(let x=0;x<GR.x;x++){const wx=GR.ox+x*GR.s,wz=GR.oz+z*GR.s;if(!Object.values(rooms).some(r=>wx>r[0]&&wx<r[1]&&wz>r[2]&&wz<r[3]))continue;P.push(GR.ox+x*GR.s,GR.oy+y*GR.sy,GR.oz+z*GR.s);N.push(...D[a]);L.push((a*GR.x+x+.5)/120,(y*GR.z+z+.5)/180)}
 const q=new T.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',N,3],['lm',L,2],['uv',new Array(L.length).fill(0),2]])q.setAttribute(k,new T.Float32BufferAttribute(a,s));const o=new T.Points(q,new T.MeshStandardMaterial({roughness:1}));o.receiveShadow=true;o.frustumCulled=false;o.layers.set(2);scene.add(o)}
const flatCam=new T.OrthographicCamera(-30,30,30,-30,.1,90);flatCam.position.set(4,40,5);flatCam.rotation.x=-PI/2;flatCam.updateMatrixWorld();
const keepM=shader(`uniform sampler2D t;uniform float k,grid;uniform vec2 px;void main(){vec4 c=texture2D(t,v);if(grid>.5){if(c.a*k<.5){gl_FragColor=vec4(0.);return;}vec3 q=c.rgb*k;float w=clamp(dot(q,vec3(.33))*14.,.01,1.);gl_FragColor=vec4(q*w,w);return;}
 if(c.a*k<.5){c=vec4(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec4 s=texture2D(t,v+vec2(float(i),float(j))*px);if(s.a*k>.5)c+=s;}gl_FragColor=vec4(c.rgb/max(c.a,.001),1.);return;}gl_FragColor=vec4(c.rgb*k,1.);}`,{t:{value:null},k:{value:1},grid:{value:0},px:{value:new T.Vector2(1/AT,1/AT)}});
const tinyT=new T.WebGLRenderTarget(4,4);let bakeN=0,tick=0,fresh=false;function stale(){bakeN=0;fresh=false;plan()}
function bakeStart(){R.setClearColor(0,0);for(const s of[LM,PR]){R.setRenderTarget(s[1]);R.clear()}}
function bakePass(own){const bg=scene.background,e=scene.environment;scene.background=null;R.setClearColor(0,0);if(own){GIU.uMode.value=0;R.setRenderTarget(tinyT);R.render(scene,cam)}GIU.uMode.value=2;GIU.uLM.value=GIU.uPR.value=null;
  [LM,PR].forEach((s,i)=>{flatCam.layers.set(i+1);R.setRenderTarget(s[0]);R.clear();R.render(scene,flatCam);addM.uniforms.t.value=s[0].texture;pass(addM,s[1],false)});scene.background=bg;bakeN++;
  if(bakeN%CYCLE===0){[LM,PR].forEach((s,i)=>{const u=keepM.uniforms;u.t.value=s[1].texture;u.k.value=1/bakeN;u.grid.value=i;pass(keepM,s[2])});fresh=true;if(bakeN===CYCLE)cubeAt=null}GIU.uLM.value=LM[2].texture;GIU.uPR.value=PR[2].texture}
/* the eye adapts: bright rooms are toned down, dark ones opened up */
const eyeT=new T.WebGLRenderTarget(1,1,{...HF,depthBuffer:false}),eyeM=shader('uniform sampler2D t;uniform float a;void main(){float s=0.;for(int i=0;i<12;i++)for(int j=0;j<8;j++){vec3 c=texture2D(t,vec2((float(i)+.5)/12.,(float(j)+.5)/8.)).rgb;s+=log(clamp(dot(c,vec3(.3,.59,.11)),.004,3.));}gl_FragColor=vec4(vec3(s/96.),a);}',{t:{value:null},a:{value:1}},{transparent:true});let snapEye=true;
let n=0,stopAt=0,calmDone=false,lastF=0;const WARM=lamps.map(l=>l.color.clone());
function show(){eyeM.uniforms.t.value=live.texture;eyeM.uniforms.a.value=snapEye?1:.07;snapEye=false;pass(eyeM,eyeT,false);film.uniforms.eye.value=eyeT.texture;const t=clamp((n-CYCLE)/(CYCLE*.8),0,1),src=n>=CYCLE?sum:live;
  blurM.uniforms.t.value=src.texture;blurM.uniforms.k.value=n>=CYCLE?1/n:1;blurM.uniforms.cut.value=1.1;blurM.uniforms.d.value.set(1.6/glowA.width,0);pass(blurM,glowA);blurM.uniforms.t.value=glowA.texture;blurM.uniforms.k.value=1;blurM.uniforms.cut.value=0;blurM.uniforms.d.value.set(0,1.6/glowA.height);pass(blurM,glowB);
  const u=film.uniforms;u.a.value=live.texture;u.b.value=sum.texture;u.g.value=glowB.texture;u.n.value=Math.max(1,n);u.mixB.value=t*t*(3-2*t);u.ex.value=1;u.key.value=(base.d?.17:.135)*(orbit?base.d?5:2.2:1);u.asp.value=cam.aspect;u.sat.value=base.d?.88:.82;pass(film,null)}
function liveFrame(){const nr=orbit?Math.max(.1,O.d*.12):.04;if(cam.near!==nr){cam.near=nr;cam.updateProjectionMatrix()}calm();cam.clearViewOffset();FL.uJit.value.set(.1,.35);floorMirror();R.setRenderTarget(live);R.render(scene,cam);n=0;calmDone=false;stopAt=performance.now();show()}
function better(){ /* one more averaged pass */
  if(!calmDone){calmDone=true;if(!orbit&&(!cubeAt||cubeAt.distanceTo(cam.position)>.5))probe();R.setRenderTarget(sum);R.setClearColor(0,0);R.clear()}
  if(n>=PASSES&&bakeN>=PASSES)return false;if(!bakeN)bakeStart();
  if(n%6===0||n<2){calm();BLOB.visible=false;floorMirror()}studio(tick++);
  if(n<PASSES){GIU.uMode.value=3;const w=shot.width,h=shot.height;cam.setViewOffset(w,h,halton(n+1,2)-.5,halton(n+1,3)-.5,w,h);FL.uJit.value.set(halton(n+1,5),halton(n+1,7));const hv=hint.visible;R.setRenderTarget(shot);R.render(scene,cam);hint.visible=hv;cam.clearViewOffset();addM.uniforms.t.value=shot.texture;pass(addM,sum,false);n++}
  if(bakeN<PASSES)bakePass(false);if(n>CYCLE||n===PASSES)show();return true}

/* ---------- camera: walking, or orbiting from outside ---------- */
const spots={door:[4.9,10.9,.12,-.06,66],table:[2.9,10.4,.1,-.12,64],miro:[3.3,5.6,PI/2,.05,62],lamp:[6.3,8.95,-PI/2,-.03,72],phone:[1.5,3.2,-PI/2+.15,0,62],books:[3.9,1.3,-PI/2,-.08,66],garden:[2.6,6.2,PI+.12,-.04,66]};
const W={x:0,z:0,yaw:0,pitch:0,fov:62},O={t:V(4.3,0,4.7),yaw:.55,pitch:.85,d:17};let tw=null;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function aim(){
  if(orbit){cam.fov=38;const c=Math.cos(O.pitch);cam.position.set(O.t.x+O.d*c*Math.sin(O.yaw),O.t.y+O.d*Math.sin(O.pitch),O.t.z+O.d*c*Math.cos(O.yaw));cam.up.set(0,1,0);cam.lookAt(O.t)}
  else{cam.fov=W.fov;cam.position.set(W.x,1.55,W.z);cam.rotation.set(W.pitch,W.yaw,0,'YXZ')}
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  for(const a of arch)a.g.visible=!a.gone&&(!orbit||cam.position.clone().sub(a.p).dot(a.n)>0);
  for(const c of scene.children)if(c.material===LEAVES)c.visible=!orbit;
  const n=V(),p=V();for(const it of items)if(it.kind==='wall'&&!it.gone){n.set(0,0,1).transformDirection(it.g.matrixWorld);it.g.visible=!orbit||cam.position.clone().sub(it.g.getWorldPosition(p)).dot(n)>0}else if(it.kind==='ceil')it.g.visible=!it.gone&&!orbit;
  redraw()}
function go(k){select(null);tw=null;const a=canvas.clientWidth/canvas.clientHeight;
  if(k==='doll'||k==='top'){orbit=true;const f=Math.max(1,1.05/a);O.t.set(4.4,0,k==="top"?4.6:5);O.yaw=k==='top'?0:.6;O.pitch=k==='top'?1.5607:.86;O.d=(k==='top'?25:24.5)*f;aim();say(k==='top'?'The whole plan. Drag to turn it, pinch or scroll to zoom.':'Drag to spin the house. Two fingers or right-drag to slide it.')}
  else{const s=spots[k],was=orbit;orbit=false;const to={x:s[0],z:s[1],yaw:s[2],pitch:s[3],fov:Math.min(86,s[4]*(a<1?1.25:1))};
    if(was||still){Object.assign(W,to);aim()}else{const f={...W},t0=performance.now();let dy=(to.yaw-f.yaw)%(2*PI);if(dy>PI)dy-=2*PI;if(dy<-PI)dy+=2*PI;tw=n=>{let u=clamp((n-t0)/900,0,1);u=u*u*(3-2*u);for(const q of['x','z','pitch','fov'])W[q]=f[q]+(to[q]-f[q])*u;W.yaw=f.yaw+dy*u;aim();if(u===1)tw=null}}}
  $('go').value=k}
/* you can stand on any floor, but not inside a wall that is still there */
const loc=V(),near=(v,s,m)=>s.some(([a,b])=>v>a-m&&v<b+m);
const inRoom=(x,z)=>{
  let ok=Object.values(rooms).some(r=>x>r[0]-.16&&x<r[1]+.16&&z>r[2]-.16&&z<r[3]+.16);
  for(const i of items)if(i.def&&!i.gone){if(i.def.t==='floor'){i.g.worldToLocal(loc.set(x,0,z));ok=ok||Math.abs(loc.x)<i.def.w/2&&Math.abs(loc.z)<i.def.d/2}}
  if(!ok)return false;
  for(const w of arch)if(!w.gone){const[u,v]=w.axis==='x'?[z,x]:[x,z];if(Math.abs(v-w.c)<.2&&near(u,w.block,.05))return false}
  for(const i of items)if(i.solid&&!i.gone){i.g.worldToLocal(loc.set(x,0,z));if(Math.abs(loc.z)<.24+(i.def&&i.def.t==='pillar'?i.def.w/2:0)&&near(loc.x,i.solid,.12))return false}
  return true};
function step(k,m){tw=null;
  if(k==='in'||k==='out'){zoom(k==='in'?1-m*.6:1+m*.6);return}
  if(orbit){const s=m*2.5,c=Math.cos(O.yaw),n=Math.sin(O.yaw),[r,f]={f:[0,1],b:[0,-1],l:[-1,0],r:[1,0]}[k];O.t.x+=(r*c-f*n)*s;O.t.z+=(-r*n-f*c)*s;aim();return}
  const c=Math.cos(W.yaw),n=Math.sin(W.yaw),[r,f]={f:[0,1],b:[0,-1],l:[-1,0],r:[1,0]}[k],dx=(r*c-f*n)*m,dz=(-r*n-f*c)*m;
  if(inRoom(W.x+dx,W.z)||!inRoom(W.x,W.z))W.x+=dx;if(inRoom(W.x,W.z+dz)||!inRoom(W.x,W.z))W.z+=dz;aim()}
function zoom(k){if(orbit)O.d=clamp(O.d*k,2,48);else W.fov=clamp(W.fov*k,9,88);aim()}

/* ---------- objects ---------- */
const ray=new T.Raycaster(),mouse=new T.Vector2();function shown(o){while(o){if(!o.visible)return false;o=o.parent}return true}
const owner=o=>{while(o&&!o.userData.it)o=o.parent;return o&&o.userData.it};
const cast=(e,ok)=>{const b=canvas.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);return ray.intersectObjects(scene.children,true).find(h=>h.object.isMesh&&h.object.material!==BLOB&&h.object.material!==LEAVES&&shown(h.object)&&(!ok||ok(h)))};

const say=t=>{$('tip').textContent=t};
let wallSel=null;
const PAINT=['#a94e2e','#7a1f2b','#d9a441','#8a7636','#54653f','#3f6677','#e9e2d2','#c9b79a','#5a3a28','#221c1a'];
function select(it,w){sel=it||null;wallSel=w||null;const on=!!(sel||wallSel);document.body.classList.toggle('sel',on);$('edit').hidden=!on;hint.visible=on;if(!on){redraw();return}
  $('build').hidden=true;press('mode',mode);$('ename').textContent=sel?sel.name:'Wall of the house';hint.setFromObject(sel?sel.g:w.face);
  const d=sel&&sel.def,l=d&&parts[d.t]&&parts[d.t].lim||{};
  $('acts').hidden=!sel;$('sm').hidden=$('bg').hidden=!!(d&&d.t!=='copy'&&Object.keys(l).length);
  for(const k of['w','h','d']){$('row-'+k).hidden=!l[k];if(l[k]){const e=$('s-'+k);e.min=l[k][0];e.max=l[k][1];e.value=d[k];$('o-'+k).textContent=d[k].toFixed(2)+' m'}}
  $('paint').hidden=!(wallSel||d&&d.c);redraw()}
/* everything people can change: added things (c), paint, floor and removed walls (r), and where objects are (i) */
const room={all:null,cols:{},gone:[],floor:'check'};
const snap=()=>JSON.stringify({c:items.filter(i=>i.def).map(i=>i.def),r:room,i:items.map(i=>[i.id,i.g.position.toArray().map(n=>+n.toFixed(3)),i.g.rotation.toArray().slice(0,3).map(n=>+n.toFixed(3)),+i.g.scale.x.toFixed(3),i.gone?1:0,(owner(i.g.parent)||{}).id||0])});
function dress(it){const g=it.g,d=it.def,was=cur;for(const k of[...g.children])if(k.isMesh)g.remove(k);
  cur=new T.Group();parts[d.t].build(d);const n=merge(cur);cur=was;for(const k of[...n.children]){if(it.solid||parts[d.t].solid)k.userData.wall=k.material===mats['pl'+d.c];if(k.material===FLOOR)k.userData.floor=true;g.add(k)}
  it.solid=parts[d.t].solid&&d.h!==undefined&&parts[d.t].solid(d)}
function make(d){let it;
  if(d.t==='copy'){const o=byId[d.of];if(!o||o.def)return;const g=new T.Group();for(const k of o.g.children)if(k.isMesh)g.add(k.clone());it={id:d.id,name:o.name,kind:o.kind,g,set:undefined,gone:false,def:d,solid:o.solid}}
  else{const p=parts[d.t];it={id:d.id,name:p.name,kind:p.kind||'floor',g:new T.Group(),gone:false,def:d};dress(it)}
  it.g.userData.it=it;scene.add(it.g);items.push(it);byId[it.id]=it;return it}
const drop1=it=>{for(const k of[...it.g.children])if(k.userData.it)scene.attach(k);it.g.parent.remove(it.g);items.splice(items.indexOf(it),1);delete byId[it.id]};
/* a layout can arrive in a link, so check every value before using it */
const num=(v,a,b,f)=>typeof v==='number'&&isFinite(v)?clamp(v,a,b):f,hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:null;
const clean=d=>{if(!d||typeof d!=='object'||!/^x\d{1,9}$/.test(d.id))return;if(d.t==='copy')return typeof d.of==='string'&&byId.hasOwnProperty(d.of)?{id:d.id,t:'copy',of:d.of}:undefined;if(!parts.hasOwnProperty(d.t))return;const p=parts[d.t],o={id:d.id,t:d.t};for(const k of['w','h','d'])if(p[k]!==undefined)o[k]=num(d[k],p.lim[k][0],p.lim[k][1],p[k]);if(p.c)o.c=hex(d.c)||p.c;return o};
function restore(j){let s=typeof j==='string'?JSON.parse(j):j;if(Array.isArray(s))s={i:s};
  const defs=(s.c||[]).slice(0,400).map(clean).filter(Boolean),keep=new Set(defs.map(d=>d.id));
  for(const i of items.filter(i=>i.def&&!keep.has(i.id)))drop1(i);
  for(const d of defs){const i=byId[d.id];if(!i)make(d);else if(JSON.stringify(i.def)!==JSON.stringify(d)){if(i.def.t!==d.t){drop1(i);make(d)}else{i.def=d;if(d.t!=='copy')dress(i)}}}
  const r=s.r||{};room.all=hex(r.all);room.cols={};for(const w of arch)if(r.cols&&hex(r.cols[w.id]))room.cols[w.id]=r.cols[w.id];room.gone=(Array.isArray(r.gone)?r.gone:[]).filter(n=>Number.isInteger(n));room.floor=floors.hasOwnProperty(r.floor)?r.floor:'check';decorate();
  for(const i of items)if(i.g.parent!==scene)i.home=i.g.parent,scene.add(i.g);
  for(const[id,p,q,k,gone,on]of s.i||[]){const i=byId.hasOwnProperty(id)&&byId[id];if(!i)continue;const par=on&&on!==id&&byId.hasOwnProperty(on)?byId[on]:null;let up=par&&par.g;while(up&&up!==i.g)up=up.parent;(par&&!up?par.g:scene).add(i.g);i.home=null;i.g.position.set(...[0,1,2].map(n=>num(p[n],-20,30,0)));i.g.rotation.set(...[0,1,2].map(n=>num(q[n],-7,7,0)));i.g.scale.setScalar(num(k,.1,4,1));i.gone=!!gone}
  for(const i of items)if(i.home){i.home.add(i.g);i.home=null}
  refresh()}
function decorate(){for(const w of arch){w.gone=room.gone.includes(w.wall);w.face.visible=!w.gone;w.mat.color.copy(col(room.cols[w.id]||room.all||'#'+w.base.userData.hex))}
  RED.color.copy(col(room.all||'#'+RED.userData.hex));for(const f of fixtures)f.g.visible=!room.gone.includes(f.wall);FLOOR.map=floors[room.floor];FLOOR.bumpScale=room.floor==='check'?.0025:0;press('floors',room.floor)}
const refresh=()=>{for(const i of items)i.g.visible=!i.gone&&(!i.set||i.set===S.set);scene.updateMatrixWorld(true);aim();reshade()};
let first;const past=[];
const store=()=>{$('undo').disabled=!past.length;try{localStorage.setItem(KEY,JSON.stringify({S,items:snap()}))}catch(e){}};
const act=f=>{const b=snap();f();scene.updateMatrixWorld(true);if(sel)hint.setFromObject(sel.g);refresh();if(snap()!==b){past.push(b);if(past.length>80)past.shift();store()}aim();reshade()};
const inside=(o,g)=>{while(o){if(o===g)return true;o=o.parent}return false};
const flat=new T.Plane(),hit=V(),nn=V();
let drag=null;
function grab(it,h){drag={it,before:snap(),off:it.g.getWorldPosition(V()).sub(h.point),n:null,y:h.point.y};nn.set(0,0,1).transformDirection(it.g.matrixWorld);drag.n=nn.clone()}
function slide(e){const it=drag.it,g=it.g;
  if(it.kind==='wall'){if(g.parent!==scene)scene.attach(g);const h=cast(e,h=>h.object.userData.wall&&!inside(h.object,g));if(!h)return;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(Math.abs(n.y)>.3)return;
    if(n.dot(drag.n)<.9){drag.n.copy(n);drag.off.set(0,0,0);g.rotation.set(0,Math.atan2(n.x,n.z),0)}
    const gap=.005+(it.id==='miro'?.025:0),o=drag.off.clone();o.addScaledVector(n,-o.dot(n));g.position.copy(h.point).add(o).addScaledVector(n,gap);g.position.y=clamp(g.position.y,.2,H-.1);const o2=owner(h.object);if(o2&&o2.def)o2.g.attach(g)}
  else if(it.kind==='top'){const h=cast(e,h=>!inside(h.object,g)&&(h.object.userData.floor||(()=>{const o=owner(h.object);return o&&o.kind!=='wall'&&o.kind!=='ceil'&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.8})()));if(!h)return;
    const o=owner(h.object),par=o&&(!o.set||o.set===it.set)?o.g:scene;if(g.parent!==par)par.attach(g);g.position.copy(par.worldToLocal(h.point.clone()));if(par!==scene)g.position.y+=.001}
  else{const b=canvas.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);flat.set(V(0,1,0),-drag.y);if(!ray.ray.intersectPlane(flat,hit)||hit.distanceTo(cam.position)>40)return;g.position.x=clamp(hit.x+drag.off.x,-6,15);g.position.z=clamp(hit.z+drag.off.z,-8,17);if(it.solid)for(const k of['x','z'])g.position[k]=Math.round(g.position[k]*20)/20}
  g.updateMatrixWorld(true);hint.setFromObject(g);reshade()}
function drop(){const d=drag;drag=null;if(snap()!==d.before){past.push(d.before);store();say('Moved. It stays there in this browser; Undo or Reset brings it back.')}aim();reshade()}

/* ---------- pointer and keys ---------- */
let pen=null;const line=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffd489,transparent:true,opacity:.65}));line.visible=false;scene.add(line);
const ground=e=>{const b=canvas.getBoundingClientRect();mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);flat.set(V(0,1,0),0);const p=V();if(!ray.ray.intersectPlane(flat,p)||p.distanceTo(cam.position)>60)return null;p.x=Math.round(p.x*20)/20;p.z=Math.round(p.z*20)/20;return p};
const stroke=e=>{const q=ground(e);if(!q)return;let a=Math.atan2(-(q.z-pen.z),q.x-pen.x);a=Math.round(a/(PI/12))*(PI/12);return{a,w:Math.min(11,Math.round(Math.hypot(q.x-pen.x,q.z-pen.z)*20)/20)}};
function sketch(e){const s=stroke(e);if(!s||s.w<.1)return;line.visible=true;line.scale.set(s.w,.5,.12);line.rotation.y=s.a;line.position.set(pen.x+Math.cos(s.a)*s.w/2,.25,pen.z-Math.sin(s.a)*s.w/2);say('Wall, '+s.w.toFixed(2)+' m long');redraw()}
function finish(e){const s=e.type==='pointerup'&&stroke(e),p=pen;pen=null;line.visible=false;if(!s||s.w<.3){say('Drag from one end of the wall to the other.');redraw();return}
  let it;act(()=>{it=make({id:nextId(),t:'wall',w:s.w,h:H,c:room.all||parts.wall.c});it.g.position.set(p.x+Math.cos(s.a)*s.w/2,0,p.z-Math.sin(s.a)*s.w/2);it.g.rotation.y=s.a});say('Wall added, '+s.w.toFixed(2)+' m. Draw another, or press Move things to adjust it.')}
const nextId=()=>{let n=1;while(byId['x'+n])n++;return'x'+n};
const pts=new Map();let moved=0,pinch=0,mid=null,downHit=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});tw=null;
  if(pts.size===1){moved=0;if(mode==='draw'&&e.button===0){pen=ground(e);return}downHit=cast(e);if(mode==='move'&&e.button===0&&downHit){const it=owner(downHit.object);if(it){select(it);grab(it,downHit)}}}
  else{if(pen){pen=null;line.visible=false}if(drag)drop();pinch=0;mid=null}});
canvas.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m=[(a.x+b.x)/2,(a.y+b.y)/2];if(pinch)zoom(pinch/d);if(mid&&orbit)pan(m[0]-mid[0],m[1]-mid[1]);pinch=d;mid=m;return}
  if(pen){sketch(e);return}
  if(drag){if(moved>5)slide(e);return}
  if(orbit){if(e.buttons&2||e.shiftKey)pan(dx,dy);else{O.yaw-=dx*.006;O.pitch=clamp(O.pitch+dy*.005,.12,1.5607);aim()}}
  else{const k=W.fov/canvas.clientHeight*PI/180;W.yaw+=dx*k;W.pitch=clamp(W.pitch+dy*k,-1.35,1.35);aim()}});
const pan=(dx,dy)=>{const k=O.d*.7/canvas.clientHeight,c=Math.cos(O.yaw),n=Math.sin(O.yaw);O.t.x-=(dx*c+dy*n)*k;O.t.z-=(-dx*n+dy*c)*k;aim()};
const up=e=>{if(!pts.delete(e.pointerId))return;pinch=0;mid=null;if(pen){finish(e);return}if(drag){drop();return}
  if(moved<7&&e.type==='pointerup'&&!pts.size){const it=downHit&&owner(downHit.object);if(mode==='move')select(it||null,!it&&downHit&&arch.find(w=>w.id===downHit.object.userData.house));else say(it?it.name:'Drag to look around. Scroll or pinch to zoom.')}};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-80,80)*.0022))},{passive:false});
const held=new Set(),keys={ArrowUp:'f',ArrowDown:'b',ArrowLeft:'l',ArrowRight:'r',w:'f',s:'b',a:'l',d:'r','+':'in','=':'in','-':'out'};
addEventListener('keydown',e=>{if(e.target.closest('input'))return;if(e.target.closest('select,button')&&!keys[e.key]||e.target.closest('select')||(e.ctrlKey||e.metaKey)&&e.key!=='z'&&e.key!=='d')return;
  if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('undo').click();return}
  if(e.key==='Escape')select(null);else if(e.key==='d'&&(e.ctrlKey||e.metaKey)&&sel){e.preventDefault();$('cp').click()}else if((e.key==='Delete'||e.key==='Backspace')&&(sel||wallSel))$('rm').click();else if(keys[e.key]){held.add(keys[e.key]);e.preventDefault()}});
addEventListener('keyup',e=>held.delete(keys[e.key]));addEventListener('blur',()=>held.clear());
for(const b of $('pad').children){b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.k)});for(const n of['pointerup','pointerleave','pointercancel'])b.addEventListener(n,()=>held.delete(b.dataset.k));b.addEventListener('click',e=>{if(!e.detail)step(b.dataset.k,.3)})}

/* ---------- buttons ---------- */
const press=(id,v)=>{for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.v===v)};
const group=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)f(b.dataset.v)});
group('mode',v=>{mode=v;press('mode',v);select(null);$('build').hidden=true;say(v==='move'?'Drag any object to move it. Tap it to turn, resize or remove it.':'Drag to look around. Scroll or pinch to zoom.')});
group('set',v=>{S.set=v;press('set',v);select(null);refresh();store()});
group('light',v=>{S.light=v;lighting();store()});
$('go').addEventListener('change',e=>go(e.target.value));
const edit=(id,f)=>$(id).addEventListener('click',()=>sel&&act(()=>f(sel)));
const spin=a=>i=>i.kind==='wall'?i.g.rotateZ(a/3):i.g.rotateY(a);
edit('rl',spin(PI/12));edit('rr',spin(-PI/12));
edit('r9',i=>i.kind==='wall'?i.g.rotateZ(PI/2):i.g.rotateY(PI/2));
edit('up',i=>{i.g.position.y=Math.min(H+.6,i.g.position.y+.05)});edit('dn',i=>{i.g.position.y=Math.max(i.kind==='floor'?0:-1.2,i.g.position.y-.05)});
edit('sm',i=>i.g.scale.setScalar(Math.max(.3,i.g.scale.x*.92)));edit('bg',i=>i.g.scale.setScalar(Math.min(3,i.g.scale.x*1.087)));
$('rm').addEventListener('click',()=>{const i=sel,w=wallSel;if(i){act(()=>{i.gone=true});select(null);say(i.name+' removed. Undo brings it back.')}
  else if(w){let n=0;act(()=>{room.gone.push(w.wall);const q=V();for(const o of items)if(o.kind==='wall'&&!o.gone){o.g.getWorldPosition(q);if(arch.some(f=>{const[u,v]=f.axis==='x'?[q.z,q.x]:[q.x,q.z];return f.wall===w.wall&&Math.abs(v-f.c)<.09&&u>=f.a&&u<=f.b})){o.gone=true;n++}}decorate()});select(null);say('Wall removed'+(n?', with the '+n+' things hanging on it':'')+'. Undo brings it back.')}});
const copy=(i,par)=>{const d=i.def&&i.def.t!=='copy'?{...i.def,id:nextId()}:{id:nextId(),t:'copy',of:i.def?i.def.of:i.id},n=make(d);par.add(n.g);n.g.position.copy(i.g.position);n.g.rotation.copy(i.g.rotation);n.g.scale.copy(i.g.scale);for(const k of[...i.g.children])if(k.userData.it&&!k.userData.it.gone)copy(k.userData.it,n.g);return n};
$('cp').addEventListener('click',()=>{if(!sel)return;const i=sel;let n;act(()=>{n=copy(i,i.g.parent);n.g.position.add(i.kind==='wall'?V(0,-.3,0):V(.35,0,.35))});select(n);say('Copied. Drag the copy where you want it.')});
let before=null;for(const k of['w','h','d']){$('s-'+k).addEventListener('input',e=>{if(!sel||!sel.def)return;before=before||snap();sel.def[k]=+e.target.value;$('o-'+k).textContent=(+e.target.value).toFixed(2)+' m';dress(sel);scene.updateMatrixWorld(true);hint.setFromObject(sel.g);tint();reshade()});$('s-'+k).addEventListener('change',()=>{if(before&&snap()!==before){past.push(before);store()}before=null})}
const swatches=(id,f)=>{for(const c of PAINT){const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label','Colour '+c);b.dataset.c=c;$(id).append(b)}const e=document.createElement('input');e.type='color';e.value='#a94e2e';e.id=id+'-any';e.setAttribute('aria-label','Any colour');$(id).append(e);e.addEventListener('change',()=>f(e.value));$(id).addEventListener('click',v=>{if(v.target.dataset.c)f(v.target.dataset.c)})};
swatches('paint1',c=>{if(wallSel){const w=wallSel;act(()=>{room.cols[w.id]=c;decorate()})}else if(sel&&sel.def)act(()=>{sel.def.c=c;dress(sel);tint()})});
swatches('paint2',c=>act(()=>{room.all=c;room.cols={};decorate()}));
const tint=()=>{for(const m of Object.values(mats))if(m.isMeshStandardMaterial)m.envMapIntensity=m===GLASS?1.4:1};
group('floors',v=>act(()=>{room.floor=v;decorate()}));
$('bt').addEventListener('click',()=>{const o=$('build').hidden;select(null);$('build').hidden=!o;if(o)tab(curTab)});$('bx').addEventListener('click',()=>{$('build').hidden=true});
/* small pictures of every piece, drawn by the same engine the first time a tab is opened */
const pics={},studioS=new T.Scene();studioS.background=new T.Color(0xe9d9bd).convertSRGBToLinear();{const k=new T.DirectionalLight(0xfff2dd,1.9);k.position.set(-2,4,4);studioS.add(k,new T.HemisphereLight(0xffffff,0xb59a80,.75))}
const photoRT=new T.WebGLRenderTarget(176,176);const pc=new T.PerspectiveCamera(24,1,.01,60);
function picture1(key){if(pics[key])return pics[key];GIU.uMode.value=0;let g;const from=key[0]==='@'&&byId[key.slice(1)];
  if(from){g=new T.Group();const add=(o,to)=>{for(const k of o.children)if(k.isMesh){if(k.material!==BLOB)to.add(k.clone())}else if(k.userData.it){const q=new T.Group();q.position.copy(k.position);q.rotation.copy(k.rotation);q.scale.copy(k.scale);to.add(q);add(k,q)}};add(from.g,g)}
  else{const was=cur;cur=new T.Group();parts[key].build(parts[key]);g=merge(cur);cur=was;for(const k of[...g.children])if(k.material===BLOB||k.material===CEIL)g.remove(k)}
  const wallish=(from?from.kind:parts[key].kind)==='wall',b=new T.Box3().setFromObject(g),s=b.getBoundingSphere(new T.Sphere());studioS.environment=env.texture;studioS.add(g);
  const a=wallish?.35:key==='stairs'?2.3:.6,e=wallish?.12:key==='floor'||key==='rug'?.9:.32,d=s.radius/Math.sin(12*PI/180)*.92;pc.position.set(s.center.x+Math.sin(a)*Math.cos(e)*d,s.center.y+Math.sin(e)*d,s.center.z+Math.cos(a)*Math.cos(e)*d);pc.lookAt(s.center);pc.far=d+s.radius*2;pc.updateProjectionMatrix();
  R.setRenderTarget(photoRT);R.render(studioS,pc);const px=new Uint8Array(176*176*4);R.readRenderTargetPixels(photoRT,0,0,176,176,px);R.setRenderTarget(null);studioS.remove(g);if(!from)g.children.forEach(k=>k.geometry.dispose());
  const c=document.createElement('canvas');c.width=c.height=176;const x=c.getContext('2d'),im=x.createImageData(176,176);for(let j=0;j<176;j++)for(let i=0;i<176;i++){const p=((175-j)*176+i)*4,q=(j*176+i)*4;for(let k=0;k<3;k++)im.data[q+k]=255*Math.pow(px[p+k]/255,1/2.2);im.data[q+3]=255}x.putImageData(im,0,0);return pics[key]=c.toDataURL('image/jpeg',.86)}
let curTab='Walls',ticket=0;
function tab(t){curTab=t;press('tabs',t);const box=$('adds');box.textContent='';const mine=++ticket;for(const k of menu[t]){const from=k[0]==='@'?byId[k.slice(1)]:null;if(k[0]==='@'&&!from)continue;const b=document.createElement('button'),im=document.createElement('img'),s=document.createElement('span');b.dataset.v=k;im.alt='';im.width=im.height=88;s.textContent=from?from.name.replace(/, turn it.*/,''):k==='wall'?'Wall':parts[k].name;b.append(im,s);box.append(b)}
  const todo=[...box.children];(function next(){if(mine!==ticket||!todo.length){dirty=true;return}const b=todo.shift();b.firstChild.src=picture1(b.dataset.v);requestAnimationFrame(next)})()}
$('tabs').innerHTML=Object.keys(menu).map(k=>`<button data-v="${k}">${k}</button>`).join('');group('tabs',tab);
$('draw').addEventListener('click',()=>{go('top');mode='draw';press('mode','');$('build').hidden=true;say('Drag from one end of the wall to the other.')});
const wallAhead=()=>{ray.setFromCamera(mouse.set(0,0),cam);const h=orbit?null:ray.intersectObjects(scene.children,true).find(h=>h.object.userData.wall&&shown(h.object)&&Math.abs(h.face.normal.y)<.3);if(!h)return{p:V(.01,1.8,9.4),r:PI/2};const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);return{p:h.point.clone().addScaledVector(n,.006),r:Math.atan2(n.x,n.z)}};
group('adds',t=>{if(t[0]==='@'){const o=byId[t.slice(1)];let c;act(()=>{c=copy(o,scene);c.set=undefined;const at=orbit?O.t:V(W.x-Math.sin(W.yaw)*2.8,0,W.z-Math.cos(W.yaw)*2.8);c.g.scale.setScalar(1);if(c.kind==='wall'){const q=wallAhead();c.g.position.copy(q.p);c.g.rotation.set(0,q.r,0)}else c.g.position.set(at.x,c.kind==='ceil'?H:c.kind==='top'?.8:0,at.z)});mode='move';select(c);say('Added. Drag it into place.');return}
  const p=parts[t],d={id:nextId(),t};for(const k of['w','h','d','c'])if(p[k]!==undefined)d[k]=p[k];if(p.solid&&room.all)d.c=room.all;let it;
  act(()=>{it=make(d);const at=orbit?O.t.clone():V(W.x-Math.sin(W.yaw)*2.4,0,W.z-Math.cos(W.yaw)*2.4);
    if(it.kind==='wall'){const q=wallAhead();it.g.position.copy(q.p);it.g.rotation.y=q.r}
    else{it.g.position.set(Math.round(at.x*20)/20,it.kind==='ceil'?H:it.kind==='top'?.8:0,Math.round(at.z*20)/20);if(!orbit)it.g.rotation.y=Math.round(W.yaw/(PI/2))*PI/2}tint()});
  mode='move';select(it);say('Added. Drag it into place.')});
/* a link that carries this arrangement: only what differs from the original house */
$('share').addEventListener('click',async()=>{const s=JSON.parse(snap()),o=new Map(JSON.parse(first).i.map(a=>[a[0],JSON.stringify(a)]));s.i=s.i.filter(a=>o.get(a[0])!==JSON.stringify(a));s.s=S.set;
  const u=location.href.split('#')[0]+'#v='+btoa(JSON.stringify(s)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  try{await navigator.clipboard.writeText(u);say('Link copied. Whoever opens it sees your version.')}catch(e){$('link').hidden=false;$('link').value=u;$('link').select();say('Copy the link from the box above.')}});
$('ok').addEventListener('click',()=>select(null));
$('undo').addEventListener('click',()=>{if(!past.length)return;select(null);restore(past.pop());store()});
$('reset').addEventListener('click',()=>{const b=snap();if(b===first)return;past.push(b);select(null);restore(first);store();say('Everything is back in place. Undo returns your arrangement.')});

/* ---------- start ---------- */
const size=()=>{const m=canvas.parentElement;R.setPixelRatio(Math.min(devicePixelRatio||1,phone?1.5:2));R.setSize(m.clientWidth,m.clientHeight,false);const w=canvas.width||4,h=canvas.height||4;for(const t of[live,shot,sum])t.setSize(w,h);refl.setSize(w>>1||2,h>>1||2);for(const t of[glowA,glowB])t.setSize(w>>2||2,h>>2||2);cam.aspect=m.clientWidth/Math.max(1,m.clientHeight);aim()};
decorate();first=snap();
let sent=null;try{if(location.hash.startsWith('#v=')){sent=JSON.parse(atob(location.hash.slice(3).replace(/-/g,'+').replace(/_/g,'/')));history.replaceState(null,'',location.pathname+location.search)}}catch(e){}
const load=j=>{try{restore(j);return true}catch(e){restore(first);return false}};
if(saved&&saved.items)load(saved.items);else refresh();
if(sent){const mine=snap(),a=JSON.parse(first);const m=new Map((sent.i||[]).map(q=>[q[0],q]));sent.i=a.i.map(q=>m.get(q[0])||q).concat((sent.i||[]).filter(q=>!a.i.some(z=>z[0]===q[0])));if(sent.s==='a'||sent.s==='b')S.set=sent.s;if(load(sent)&&mine!==first)past.push(mine)}
press('mode',mode);press('set',S.set);lighting();$('undo').disabled=!past.length;
const ro=new ResizeObserver(size);ro.observe(canvas.parentElement);size();go('door');if(tw){tw(performance.now()+2000)}
let last=performance.now();
(function loop(n){requestAnimationFrame(loop);const dt=Math.min(.05,((n||last)-last)/1000);last=n||last;if(tw)tw(n);for(const k of held)step(k,dt*(k==='in'||k==='out'?1.6:1.9));if(dirty){dirty=false;liveFrame()}else if(performance.now()-stopAt>140&&!pts.size&&!document.hidden){const now=performance.now(),quick=now-lastF<22&&!phone;better();if(quick)better()}lastF=performance.now()})();
manager.onProgress=(u,a,b)=>{$('load').textContent=`Hanging the pictures… ${a} of ${b}`};
const open=()=>{if(ready)return;ready=true;lighting();snapEye=true;$('load').hidden=true};
/* pictures from the browser's memory can be ready before this line runs; and one that never arrives must not keep the door shut */
manager.onLoad=open;manager.onError=()=>setTimeout(open,1500);if(manager.done)open();setTimeout(open,15000);
window.villa={redraw,base,get n(){return n},get bakeN(){return bakeN},get CYCLE(){return CYCLE},get PASSES(){return PASSES},lighting,GIU,LM,PR,better,liveFrame,cam,W,O,go,R,area:Object.values(rooms).reduce((a,r)=>a+(r[1]-r[0])*(r[3]-r[2]),0),aim};
}

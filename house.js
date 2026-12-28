/* The house: materials, walls and every object. Units are metres.
   x runs right, z runs from the far wall (0) to the front door (11.4), y is up. */
const T=window.THREE,PI=Math.PI,H=3.2;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const scene=new T.Scene(),items=[],arch=[],byId={};
const col=h=>new T.Color(h).convertSRGBToLinear();
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();

/* ---------- materials ---------- */
const mats={};
const M=(h,rough=.6,metal=0,o)=>{const k=[h,rough,metal,JSON.stringify(o||0)].join();return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:col(h),roughness:rough,metalness:metal,...o}))};
const glow=h=>mats['g'+h]||(mats['g'+h]=new T.MeshBasicMaterial({color:col(h)}));
const manager=new T.LoadingManager(),loader=new T.TextureLoader(manager);manager.onLoad=()=>{manager.done=true};
const photo=n=>{if(mats['p'+n])return mats['p'+n];const t=loader.load('tex/'+n+'.jpg');t.encoding=T.sRGBEncoding;t.anisotropy=8;return mats['p'+n]=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.003,roughness:.5,color:new T.Color().setScalar({tapestry:1.55,lady:1.7,easel:1.2,drummer:1.9,dark:2,angell:1.1,angelr:1.1}[n]||1.25)})};
const draw=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;return t};
const RED=M('#a94e2e',.82),OLIVE=M('#8a7636',.8),TRIM=M('#9b9681',.5),CROWN=M('#a0967a',.5),CEIL=M('#d3dde0',.95),TILEB=M('#121112',.15);
/* wood has grain that follows the longest side of each piece; plaster and cloth have a fine surface */
/* repeating noise: px,py = how many bumps across and down */
const field=(N,px,py,oct=4)=>{const f=new Float32Array(N*N);let amp=1,tot=0;for(let o=0;o<oct;o++){const X=px<<o,Y=py<<o,L=new Float32Array(X*Y);for(let i=0;i<L.length;i++)L[i]=rnd();
    for(let y=0;y<N;y++){const v=y/N*Y,j=Math.floor(v),q=v-j,t=q*q*(3-2*q),r0=j%Y*X,r1=(j+1)%Y*X;for(let x=0;x<N;x++){const u=x/N*X,i=Math.floor(u),p=u-i,s=p*p*(3-2*p),a=i%X,b=(i+1)%X;f[y*N+x]+=amp*((L[r0+a]*(1-s)+L[r0+b]*s)*(1-t)+(L[r1+a]*(1-s)+L[r1+b]*s)*t)}}tot+=amp;amp*=.5}
  for(let i=0;i<f.length;i++)f[i]/=tot;return f};
const pixels=(N,f)=>draw(N,N,g=>{const im=g.createImageData(N,N),d=im.data;for(let i=0;i<N*N;i++){const c=f(i,i%N,Math.floor(i/N));d[i*4]=c[0]*255;d[i*4+1]=c[1]*255;d[i*4+2]=c[2]*255;d[i*4+3]=255}g.putImageData(im,0,0)});
const grey=(N,f)=>{const t=pixels(N,(i,x,y)=>{const v=f(i,x,y);return[v,v,v]});t.encoding=T.LinearEncoding;return t};
/* planed wood: growth rings, fibres and open pores; the bump map is the same wood without colour */
const timber=(rings,deep,pore)=>{const N=512,A=field(N,4,1,4),F=field(N,64,2,3),P=field(N,256,24,1),h=new Float32Array(N*N);
  const map=pixels(N,(i,x)=>{const r=.5+.5*Math.sin(2*PI*(x/N*rings+A[i]*3.1)),t=Math.min(1,.34*Math.pow(r,3)+.5*A[i]+.6*F[i]-.18),o=P[i]>pore?.86:1,v=(1-deep*t)*o;h[i]=(1-.35*t)*(o<1?.35:1);return[v,v*(1-.13*t),v*(1-.24*t)]});return[map,grey(N,i=>h[i])]};
const [OPEN,OPENB]=timber(7,.36,.8),[FINE,FINEB]=timber(11,.4,.87);
/* satin wall paint: brush marks and faint patches */
const brushA=field(512,3,3,5),brushB=field(512,120,26,2),brushC=field(512,60,60,2);
const plasterT=grey(512,i=>.35*brushA[i]+.4*brushB[i]+.25*brushC[i]),patchT=pixels(512,i=>{const v=.84+.2*brushA[i]+.03*brushB[i];return[Math.min(1,v),Math.min(1,v*.995),Math.min(1,v*.985)]});
const smudge=field(256,3,3,5),scrA=field(256,2,90,2),wearT=grey(256,i=>Math.min(1,.25+.75*smudge[i]+(scrA[i]>.72?.18:0)));
/* metal: tarnish gathers in patches */
const TARN=pixels(256,i=>{const t=Math.max(0,Math.min(1,(smudge[i]-.42)*3.2));return[1-.2*t,1-.25*t,1-.32*t]});
const weaveB=grey(256,(i,x,y)=>{const a=x/8*PI,b=y/8*PI,o=(Math.floor(x/8)+Math.floor(y/8))%2;return .15+.8*(o?Math.abs(Math.sin(a)):Math.abs(Math.sin(b)))}),slub=field(256,16,16,3);
const weaveT=weaveB,weaveC=pixels(256,(i,x,y)=>{const o=(Math.floor(x/8)+Math.floor(y/8))%2,e=o?Math.abs(Math.sin(x/8*PI)):Math.abs(Math.sin(y/8*PI)),v=.66+.24*e+.16*(slub[i]-.3);return[Math.min(1,v),Math.min(1,v),Math.min(1,v)]});
/* creased leather: cells with soft valleys between them */
const [HIDE,HIDEB]=(()=>{const N=256,C=22,P=[];for(let j=0;j<C;j++)for(let i=0;i<C;i++)P.push([i+rnd(),j+rnd()]);const v=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*C,w=y/N*C,ci=Math.floor(u),cj=Math.floor(w);let a=9,b=9;for(let dj=-1;dj<2;dj++)for(let di=-1;di<2;di++){const q=P[((cj+dj+C)%C)*C+(ci+di+C)%C],px=q[0]-((ci+di+C)%C)+ci+di,py=q[1]-((cj+dj+C)%C)+cj+dj,d=Math.hypot(px-u,py-w);if(d<a){b=a;a=d}else if(d<b)b=d}v[y*N+x]=Math.min(1,(b-a)*2.6)}
  return[pixels(N,i=>{const t=.55+.3*v[i]+.4*(smudge[i]-.35);return[Math.min(1,t),Math.min(1,t*.95),Math.min(1,t*.9)]}),grey(N,i=>v[i])]})();
/* woven cane: holes between crossing strands */
const [WEB,WEBB]=(()=>{const f=(x,y)=>{const u=(x%32)/32-.5,w=(y%32)/32-.5,d=[Math.abs(u),Math.abs(w),Math.abs(u+w)/1.41,Math.abs(u-w)/1.41],lim=[.17,.17,.07,.07];let v=0;d.forEach((q,i)=>{if(q<lim[i])v=Math.max(v,.6+.4*Math.cos(q/lim[i]*1.4))});return v};return[pixels(256,(i,x,y)=>{const v=f(x,y);return v?[v,v*.97,v*.9]:[.1,.07,.05]}),grey(256,(i,x,y)=>f(x,y))]})();
const speck=field(256,40,40,3),ROCK=pixels(256,i=>{const v=.7+.35*smudge[i]+(speck[i]>.6?-.22:speck[i]<.34?.1:0);return[Math.min(1,v),Math.min(1,v*.98),Math.min(1,v*.94)]});
const marbleT=draw(512,512,(g,w)=>{g.fillStyle='#f4f2ee';g.fillRect(0,0,w,w);for(let i=0;i<26;i++){g.strokeStyle=`rgba(90,95,105,${rr(.05,.3)})`;g.lineWidth=rr(.6,3);g.beginPath();let x=rr(0,w),y=rr(0,w),d=rr(0,6);g.moveTo(x,y);for(let k=0;k<40;k++){d+=rr(-.5,.5);x+=Math.cos(d)*14;y+=Math.sin(d)*14;g.lineTo(x,y)}g.stroke()}});
const special=(k,h,p,s,grain)=>{if(mats[k])return mats[k];const m=new T.MeshStandardMaterial({color:h.isColor?h.clone().convertSRGBToLinear():col(h),...p});m.userData.s=s;m.userData.grain=!!grain;return mats[k]=m};
const lum=h=>{const c=new T.Color(h);return c.r*.3+c.g*.59+c.b*.11};
const Wd=(h,r=.45)=>{const o=lum(h)>.38;return special('wd'+h+r,new T.Color(h).multiplyScalar(1.28),{map:o?OPEN:FINE,bumpMap:o?OPENB:FINEB,bumpScale:o?.0022:.0012,roughness:Math.min(1,r*1.75),roughnessMap:wearT},o?.5:.36,true)};
const Fb=h=>special('fb'+h,new T.Color(h).multiplyScalar(1.12),{map:weaveC,bumpMap:weaveB,bumpScale:.0012,roughness:.95},.06);
const plain=h=>special('pl'+h,h,{map:patchT,bumpMap:plasterT,bumpScale:.0022,roughness:.62},1.5);
const Mt=(h,r,k='mt')=>special(k+h+r,h,{metalness:.92,map:TARN,roughness:Math.min(1,r*1.5),roughnessMap:wearT,bumpMap:wearT,bumpScale:.0006},.3);
for(const m of[RED,OLIVE]){m.map=patchT;m.bumpMap=plasterT;m.bumpScale=.0022;m.roughness=.6;m.userData.s=1.5}
CEIL.bumpMap=plasterT;CEIL.bumpScale=.003;
const BLACK=Wd('#2a2320',.28),BROWN=Wd('#54301f',.36),WOOD=Wd('#9a6a48',.48),OAK=Wd('#c39a68',.5),DARK=Wd('#563627',.42),PINE=Wd('#b98658',.5);
const GOLD=Mt('#c99a45',.5),BRASS=Mt('#b8954a',.4),SILVER=Mt('#d6d4cd',.26),IRON=Mt('#3a3a3c',.6),MIRROR=new T.MeshBasicMaterial({color:0xdcdcd6});
const WHITE=M('#efede6',.12),CLOTH=Fb('#eceae4'),STONE=special('stone','#cbc3b2',{map:ROCK,bumpMap:ROCK,bumpScale:.003,roughness:.9},.3),RUBY=Fb('#7a1620'),GLASS=M('#1b2422',.04,0,{transparent:true,opacity:.17,depthWrite:false});
const CANE=special('cane','#c9a26a',{map:WEB,bumpMap:WEBB,bumpScale:.002,roughness:.7},.11),MARBLE=special('marble','#eeebe4',{map:marbleT,roughness:.12},.9),AMBER=M('#d98a1c',.06,0,{transparent:true,opacity:.78,emissive:col('#b8600c'),emissiveIntensity:.55}),LEATHER=special('lea','#5e3524',{map:HIDE,bumpMap:HIDEB,bumpScale:.0009,roughness:.55,roughnessMap:wearT},.13),SHADE=new T.MeshStandardMaterial({color:col('#e8b060'),emissive:col('#ffb35c'),emissiveIntensity:1.9,roughness:.8,side:2,emissiveMap:pixels(256,(i,x,y)=>{const p=.72+.28*Math.abs(Math.sin(x/256*PI*26)),q=Math.exp(-Math.pow((y/256-.55)*2.3,2)),v=p*(.3+.7*q);return[v,v*(.72+.2*q),v*(.42+.3*q)]})}),BULB=glow('#fff0cc');
BULB.color.multiplyScalar(4);
const [floorTex,floorB]=(()=>{const N=1024,q=N/4,V1=field(N,5,5,5),V2=field(N,24,24,3),k=[];for(let i=0;i<16;i++)k.push([rr(-.035,.035),rr(-.02,.02),rr(.35,.65)]);const edge=(x,y)=>{const u=x%q,v=y%q;return Math.min(u,v,q-1-u,q-1-v)};
  return[pixels(N,(i,x,y)=>{const e=edge(x,y);if(e<2.5){const g=.4+.18*V2[i];return[g,g*.97,g*.9]}const a=Math.floor(x/q),b=Math.floor(y/q),t=k[b*4+a],vein=Math.max(0,1-Math.abs(V1[i]-t[2])*46)*.05,w=e<7?.94:1;if((a+b)%2===0){const v=.075+.05*V1[i]+t[0]*.4+vein*.5;return[v*1.05,v,v]}const v=(.87+.07*V1[i]+t[0]-vein)*w;return[v,v*.995+t[1]*.4,v*.97+t[1]*.4]}),grey(N,(i,x,y)=>{const e=edge(x,y);return e<2.5?0:Math.min(1,.55+e/16)*(.96+.08*V1[i])})]})();
floorTex.repeat.set(.5,.5);
const FLOOR=new T.MeshStandardMaterial({map:floorTex,bumpMap:floorB,bumpScale:.0025,roughness:.3});
const damask=(a,b)=>new T.MeshStandardMaterial({roughness:.75,side:T.DoubleSide,map:draw(256,256,(g,w)=>{g.fillStyle=a;g.fillRect(0,0,w,w);g.strokeStyle=g.fillStyle=b;g.lineWidth=5;for(const[x,y]of[[64,64],[192,192]]){for(let i=0;i<8;i++){g.save();g.translate(x,y);g.rotate(i*PI/4);g.beginPath();g.ellipse(0,-32,9,20,0,0,7);g.fill();g.beginPath();g.arc(16,-50,12,0,4);g.stroke();g.restore()}g.beginPath();g.arc(x,y,9,0,7);g.fill()}})});
const DAMASK=damask('#8d1f2c','#d9a5a0'),DAMASK2=damask('#c2452f','#e2a04a');
for(const d of[DAMASK,DAMASK2])d.map.repeat.set(2,4);
const STRIPE=new T.MeshStandardMaterial({roughness:.9,map:draw(256,64,(g,w,h)=>{g.fillStyle='#e8dfcc';g.fillRect(0,0,w,h);['#39445c','#a02c42','#39445c','#a02c42'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(20+i*62,0,17,h)})})});
const LEAVES=new T.MeshBasicMaterial({map:draw(512,512,(g,w)=>{const k=g.createLinearGradient(0,0,0,w);k.addColorStop(0,'#eef6e8');k.addColorStop(1,'#c3cfb4');g.fillStyle=k;g.fillRect(0,0,w,w);for(let i=0;i<340;i++){const x=rr(0,w),y=rr(40,w),r=rr(14,58),q=g.createRadialGradient(x,y,0,x,y,r),c=`${rr(78,120)},${rr(8,22)}%,${i%6?rr(42,72):rr(80,94)}%`;q.addColorStop(0,`hsla(${c},.6)`);q.addColorStop(.65,`hsla(${c},.4)`);q.addColorStop(1,`hsla(${c},0)`);g.fillStyle=q;for(const o of[-w,0,w])g.setTransform(1,0,0,1,o,0),g.fillRect(x-r,y-r,2*r,2*r);g.setTransform(1,0,0,1,0,0)}})});
const ALAB=new T.MeshStandardMaterial({roughness:.3,emissive:col('#ffffff'),emissiveIntensity:1,color:0,emissiveMap:draw(512,128,(g,w,h)=>{g.fillStyle='#ff9d2e';g.fillRect(0,0,w,h);g.lineWidth=3;for(let i=0;i<13;i++){g.strokeStyle=i%2?'#b5421399':'#ffd27a99';g.beginPath();let x=rr(0,w),y=0;g.moveTo(x,y);while(y<h){x+=rr(-22,22);y+=rr(6,20);g.lineTo(x,y)}g.stroke()}})});
const blobT=draw(64,64,(g,w)=>{const k=g.createRadialGradient(32,32,2,32,32,32);k.addColorStop(0,'rgba(0,0,0,.62)');k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(0,0,w,w)});
const BLOB=new T.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const text=(s,w,h,bg,fg,font)=>new T.MeshStandardMaterial({roughness:.4,map:draw(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';s.split('|').forEach((l,i,a)=>g.fillText(l,w/2,h*(i+.5)/a.length))})});
const CLOCK=new T.MeshStandardMaterial({roughness:.4,map:draw(256,256,g=>{g.fillStyle='#f1ead8';g.fillRect(0,0,256,256);g.fillStyle='#1b1511';g.font='600 30px Georgia';g.textAlign='center';g.textBaseline='middle';'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((n,i)=>g.fillText(n,128+96*Math.sin(i*PI/6),128-96*Math.cos(i*PI/6)));g.lineWidth=7;g.beginPath();g.moveTo(128,128);g.lineTo(170,95);g.moveTo(128,128);g.lineTo(110,55);g.stroke()})});

/* ---------- stored light ----------
   uMode 1: use the light stored in the room (while moving). 2: write light into the store. 3: real lights (averaged picture). 0: plain (menu pictures). */
const GR={x:20,y:6,z:30,ox:-.2,oz:-2.9,s:.5,oy:.15,sy:.58},GIU={uMode:{value:0},uLM:{value:null},uPR:{value:null},uOcc:{value:7}};
const GI=T.MeshStandardMaterial.prototype.onBeforeCompile=function(s){Object.assign(s.uniforms,GIU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 lm;varying vec2 vLm;uniform float uMode;').replace('#include <fog_vertex>','#include <fog_vertex>\nvLm=lm;if(uMode>1.5&&uMode<2.5){gl_Position=vec4(lm*2.-1.,0.,1.);gl_PointSize=1.;}');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uMode,uOcc;uniform sampler2D uLM,uPR;varying vec2 vLm;
vec4 gridTap(float a,float y,vec2 g){return texture2D(uPR,(vec2(a*20.,y*30.)+g)/vec2(120.,180.));}
vec4 gridAxis(float a,float y,vec2 g){float f=floor(y);return mix(gridTap(a,f,g),gridTap(a,min(f+1.,5.),g),y-f);}
vec3 stored(vec3 p,vec3 n){p+=n*.16;vec2 g=clamp((p.xz-vec2(-.2,-2.9))/.5+.5,vec2(.5),vec2(19.5,29.5));float y=clamp((p.y-.15)/.58,0.,5.);vec3 w=n*n;
  vec4 c=gridAxis(n.x>0.?0.:1.,y,g)*w.x+gridAxis(n.y>0.?2.:3.,y,g)*w.y+gridAxis(n.z>0.?4.:5.,y,g)*w.z;return c.rgb/max(c.a,.004);}`)
  .replace('#include <lights_physical_fragment>','if(uMode>1.5&&uMode<2.5){diffuseColor.rgb=vec3(1.);metalnessFactor=0.;}\n#include <lights_physical_fragment>')
  .replace('#include <lights_fragment_end>',`if(uMode>.5)iblIrradiance*=0.;
#include <lights_fragment_end>
if(uMode>.5&&(uMode<1.5||uMode>2.5)){vec3 gp=(-vViewPosition)*mat3(viewMatrix)+cameraPosition,gn=inverseTransformDirection(normal,viewMatrix);vec3 ir=vLm.x>0.?texture2D(uLM,vLm).rgb:stored(gp,gn);
  if(uMode<1.5){reflectedLight.directDiffuse*=0.;reflectedLight.directSpecular*=0.;reflectedLight.indirectDiffuse=ir*material.diffuseColor;}
  reflectedLight.indirectSpecular*=mix(.3,1.,clamp(dot(ir,vec3(.3,.5,.2))*uOcc,0.,1.));}`)
  .replace('#include <tonemapping_fragment>','if(uMode>1.5&&uMode<2.5)gl_FragColor=vec4(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,1.);\n#include <tonemapping_fragment>')};

/* ---------- shape helpers: each adds to `cur`; y is the bottom of the shape ---------- */
let cur;
const put=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);cur.add(o);return o};
const rbox=(w,h,d)=>{const r=Math.min(.008,w*.22,h*.22,d*.22),P=[],N=[],U=[],s=[w/2,h/2,d/2];
  const v=(sx,sy,sz,ax)=>{const q=[sx,sy,sz].map((k,i)=>k*(i===ax?s[i]:s[i]-r)),n=[0,0,0];n[ax]=[sx,sy,sz][ax];return[q,n]};
  const tri=(a,b,c)=>{const e=V(...a[0]),f=V(...b[0]).sub(e),g=V(...c[0]).sub(e),n=f.cross(g),m=V(a[1][0]+b[1][0]+c[1][0],a[1][1]+b[1][1]+c[1][1],a[1][2]+b[1][2]+c[1][2]);for(const k of n.dot(m)>0?[a,b,c]:[a,c,b]){P.push(...k[0]);N.push(...k[1]);U.push(0,0)}};
  const quad=(a,b,c,e)=>{tri(a,b,c);tri(a,c,e)},S=[-1,1];
  for(let ax=0;ax<3;ax++){const i=(ax+1)%3,j=(ax+2)%3,at=(k,p,q,on)=>{const o=[0,0,0];o[ax]=k;o[i]=p;o[j]=q;return v(...o,on)};
    for(const k of S)quad(at(k,-1,-1,ax),at(k,1,-1,ax),at(k,1,1,ax),at(k,-1,1,ax));
    for(const p of S)for(const q of S)quad(at(-1,p,q,i),at(1,p,q,i),at(1,p,q,j),at(-1,p,q,j))}
  for(const x of S)for(const y of S)for(const z of S)tri(v(x,y,z,0),v(x,y,z,1),v(x,y,z,2));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g};
const keepUV=m=>m.map&&!m.userData.s;
const box=(w,h,d,m,x=0,y=0,z=0,ry=0)=>put(keepUV(m)||Math.min(w,h,d)<.007?new T.BoxGeometry(w,h,d):rbox(w,h,d),m,x,y+h/2,z,0,ry);
/* texture coordinates in metres, with grain along the longest side */
const project=(q,m)=>{const p=q.attributes.position,n=q.attributes.normal,u=q.attributes.uv,s=m.userData.s;q.computeBoundingBox();const d=q.boundingBox.getSize(V()).toArray(),L=m.userData.grain?d.indexOf(Math.max(...d)):1,o=rnd(),o2=rnd();
  for(let t=0;t<p.count;t+=3){const k=[0,1,2].map(i=>Math.abs(n.array[t*3+i]+n.array[t*3+3+i]+n.array[t*3+6+i])),D=k.indexOf(Math.max(...k)),ax=[0,1,2].filter(i=>i!==D),vv=ax.includes(L)?L:ax[1],uu=ax.find(i=>i!==vv);
    for(let i=t;i<t+3;i++)u.setXY(i,p.array[i*3+uu]/s+o,p.array[i*3+vv]/(m.userData.grain?s*3:s)+o2)}};
/* hanging cloth with folds */
const cloth=(w,h,m,x,y,z,folds=3,ry=0)=>{const g=new T.PlaneGeometry(w,h,28,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i)/w,b=.5-p.getY(i)/h;p.setZ(i,Math.sin(a*folds*2*PI+b*1.3)*.018*(.35+b)+Math.sin(a*5)*.01);p.setX(i,p.getX(i)*(1-.12*Math.sin(b*PI)))}g.computeVertexNormals();return put(g,m,x,y-h/2,z,0,ry)};
const folded=(prof,m,k=9,amp=.12,x=0,y=0,z=0)=>{const g=new T.LatheGeometry(prof.map(a=>new T.Vector2(a[0],a[1])),54),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),f=1+amp*Math.sin(a*k);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}g.computeVertexNormals();return put(g,m,x,y,z)};
const cyl=(a,b,h,m,x=0,y=0,z=0,n=16)=>put(new T.CylinderGeometry(a,b,h,n),m,x,y+h/2,z);
const ball=(r,m,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const o=put(new T.SphereGeometry(r,18,12),m,x,y,z);o.scale.set(sx,sy,sz);return o};
const ring=(R,r,m,x=0,y=0,z=0,rx=0,ry=0,arc=2*PI,rz=0)=>put(new T.TorusGeometry(R,r,8,28,arc),m,x,y,z,rx,ry,rz);
const lathe=(p,m,x=0,y=0,z=0,n=20)=>put(new T.LatheGeometry(p.map(a=>new T.Vector2(a[0],a[1])),n),m,x,y,z);
const tube=(p,r,m,n=16,closed=false)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a)),closed),n,r,7,closed),m);
const rod=(a,b,r,m,r2=r)=>{const p=V(...a),q=V(...b),o=put(new T.CylinderGeometry(r2,r,p.distanceTo(q),8),m);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),q.sub(p).normalize());return o};
const shape=pts=>{const s=new T.Shape();s.moveTo(...pts[0]);s.splineThru(pts.slice(1).map(p=>new T.Vector2(...p)));return s};
const ext=(s,d,m,x=0,y=0,z=0,rx=0,ry=0)=>put(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:14}),m,x,y,z,rx,ry);
const blob=(w,d)=>put(new T.PlaneGeometry(w*1.35,d*1.35),BLOB,0,.004,0,-PI/2);
/* one mesh per material keeps the whole house light enough for phones */
function merge(g){
  g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map();
  g.traverse(o=>{if(o.isMesh){if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)}});
  const out=[];
  for(const[m,os]of by){const P=[],N=[],U=[];
    for(const o of os){let q=o.geometry;if(q.index)q=q.toNonIndexed();else q=q.clone();if(m.userData.s)project(q,m);q.applyMatrix4(inv.clone().multiply(o.matrixWorld));P.push(q.attributes.position.array);N.push(q.attributes.normal.array);U.push(q.attributes.uv.array)}
    const cat=a=>{const r=new Float32Array(a.reduce((n,b)=>n+b.length,0));let i=0;for(const b of a){r.set(b,i);i+=b.length}return r};
    const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(cat(P),3));q.setAttribute('normal',new T.BufferAttribute(cat(N),3));q.setAttribute('uv',new T.BufferAttribute(cat(U),2));
    const k=new T.Mesh(q,m),clear=m.transparent||m.isMeshBasicMaterial;k.castShadow=!clear&&m!==SHADE&&m!==ALAB;k.receiveShadow=!clear;out.push(k)}
  g.clear();out.forEach(k=>g.add(k));return g;
}
const protos={};
/* kind: floor = slides on the floor, top = sits on any surface, wall = hangs on any wall, ceil = hangs from the ceiling */
function item(id,name,kind,x,y,z,r,build,o={}){
  let g;
  if(o.proto&&protos[o.proto])g=protos[o.proto].clone(true);
  else{cur=new T.Group();build();g=merge(cur);if(o.proto)protos[o.proto]=g.clone(true)}
  const it={id,name,kind,g,set:o.set,gone:false};g.userData.it=it;g.position.set(x,y,z);g.rotation.y=r||0;
  if(o.light){const l=new T.PointLight(col(o.light[3]||'#ff9a45'),1,o.light[2]||5.5,1.6);l.position.set(0,o.light[0],o.light[4]||0);l.userData.k=o.light[1];g.add(l);lamps.push(l)}
  (o.on?byId[o.on].g:scene).add(g);items.push(it);byId[id]=it;return it;
}
const lamps=[];

/* ---------- architecture ---------- */
/* a wall is a one-sided surface, so from outside you look through it */
function wall(axis,c,n,a,b,holes=[],m=RED,trim=true){
  const id='w'+arch.length,base=m;m=mats[id]=m.clone();const face=new T.Group(),deco=new T.Group();
  const quad=(u0,u1,y0,y1)=>{if(u1-u0<.001||y1-y0<.001)return;const w=u1-u0,h=y1-y0,o=new T.Mesh(new T.PlaneGeometry(w,h),m),u=(u0+u1)/2;
    if(axis==='x'){o.position.set(c,(y0+y1)/2,u);o.rotation.y=n>0?PI/2:-PI/2}else{o.position.set(u,(y0+y1)/2,c);o.rotation.y=n>0?0:PI}face.add(o)};
  const bar=(u0,u1,y,h,d,mm)=>{if(u1-u0<.01)return;cur=deco;const w=u1-u0,u=(u0+u1)/2,k=c+n*d/2;axis==='x'?box(d,h,w,mm,k,y,u):box(w,h,d,mm,u,y,k)};
  let p=a;const solid=[];
  for(const[h0,h1,lo,hi]of holes){quad(p,h0,0,H);if(h0>p)solid.push([p,h0]);quad(h0,h1,0,lo);quad(h0,h1,hi,H);p=h1}
  quad(p,b,0,H);if(b>p)solid.push([p,b]);
  if(trim){bar(a,b,H-.09,.09,.17,CROWN);bar(a,b,H-.16,.07,.1,CROWN);bar(a,b,H-.2,.035,.05,CROWN);bar(a,b,H-.235,.02,.03,CROWN);
    for(const[u0,u1]of solid){bar(u0,u1,0,.1,.016,TILEB);bar(u0,u1,1.27,.07,.026,TRIM);bar(u0,u1,1.292,.026,.04,TRIM);
      if(u1-u0>.8){const q=u0+.22,w=u1-.22;bar(q,w,1.02,.04,.022,TRIM);bar(q,w,.32,.04,.022,TRIM);bar(q,q+.04,.32,.74,.022,TRIM);bar(w-.04,w,.32,.74,.022,TRIM)}}}
  const N=axis==='x'?V(n,0,0):V(0,0,n);
  for(const g of[face,deco]){merge(g);scene.add(g)}
  face.children.forEach(k=>{k.userData.wall=true;k.castShadow=true});for(const g of[face,deco])g.children.forEach(k=>{k.userData.house=id});
  const block=[];p=a;for(const[h0,h1,lo]of holes)if(!lo){block.push([p,h0]);p=h1}block.push([p,b]);
  arch.push({id,g:deco,face,n:N,p:axis==='x'?V(c,1,a):V(a,1,c),axis,c,a,b,block,mat:m,base,gone:false});
}
const solidG=new T.Group(),fixtures=[];
/* trim that belongs to a wall and disappears with it */
const fix=(axis,c,u,f)=>{const g=new T.Group();cur=g;f();merge(g);scene.add(g);fixtures.push({axis,c,u,g})};
const jamb=(axis,c,t,a,b,hi,m=RED)=>fix(axis,c,(a+b)/2,()=>{if(axis==='x'){box(t,hi,.03,m,c,0,a-.015);box(t,hi,.03,m,c,0,b+.015);box(t,.03,b-a+.06,m,c,hi,(a+b)/2)}else{box(.03,hi,t,m,a-.015,0,c);box(.03,hi,t,m,b+.015,0,c);box(b-a+.06,.03,t,m,(a+b)/2,hi,c)}});
/* rooms as [x0,x1,z0,z1]; together about 100 m² */
const rooms={main:[0,4.35,0,11.4],yellow:[4.35,6.4,3.2,6.5],hall:[4.35,5.95,6.5,11.4],lamp:[6.05,9.05,6.5,11.4],books:[4.5,7.9,0,3.05],back1:[.1,2.1,-2.76,-.12],back2:[2.3,4.35,-2.76,-.12]};
const slab=(x0,x1,z0,z1)=>{
  const g=new T.PlaneGeometry(x1-x0,z1-z0),p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<4;i++){const x=p.getX(i)+(x0+x1)/2,z=-p.getY(i)+(z0+z1)/2;u.setXY(i,(x+z)/Math.SQRT2/.5,(x-z)/Math.SQRT2/.5)}
  const f=new T.Mesh(g,FLOOR);f.rotation.x=-PI/2;f.position.set((x0+x1)/2,0,(z0+z1)/2);f.receiveShadow=true;f.userData.floor=true;scene.add(f);
  const c=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),CEIL);c.rotation.x=PI/2;c.position.set((x0+x1)/2,H,(z0+z1)/2);c.castShadow=true;scene.add(c);
};
for(const r of Object.values(rooms))slab(...r);
CEIL.shadowSide=RED.shadowSide=OLIVE.shadowSide=T.DoubleSide;
wall('x',0,1,0,11.4);
wall('z',0,1,0,4.35,[[.52,1.49,0,2.5],[2.94,3.91,0,2.5]]);
wall('z',11.4,-1,0,5.95,[[1.2,2.5,.55,2.75],[4.7,5.75,0,2.5]]);
wall('x',4.35,-1,0,3.2,[[.35,2.15,0,2.5]]);
wall('z',3.2,1,4.35,4.95);wall('z',3.2,1,4.95,6.4,[],OLIVE);
wall('x',6.4,-1,3.2,6.5,[],OLIVE);wall('z',6.5,-1,5.95,6.4,[],OLIVE);
wall('x',5.95,-1,6.5,11.4,[[7.3,10.6,0,2.55]]);
wall('x',6.05,1,6.5,11.4,[[7.3,10.6,0,2.55]]);
wall('z',6.5,1,6.05,9.05);wall('x',9.05,-1,6.5,11.4);wall('z',11.4,-1,6.05,9.05,[[6.9,8.3,.55,2.75]]);
wall('x',4.5,1,0,3.05,[[.35,2.15,0,2.5]]);wall('z',0,1,4.5,7.9);wall('x',7.9,-1,0,3.05);wall('z',3.05,-1,4.5,7.9);
wall('z',-.12,-1,.1,2.1,[[.52,1.49,0,2.5]]);wall('x',.1,1,-2.76,-.12);wall('x',2.1,-1,-2.76,-.12);wall('z',-2.76,1,.1,2.1);
wall('z',-.12,-1,2.3,4.35,[[2.94,3.91,0,2.5]]);wall('x',2.3,1,-2.76,-.12);wall('x',4.35,-1,-2.76,-.12);wall('z',-2.76,1,2.3,4.35,[[2.75,3.9,.5,2.6]]);
jamb('x',4.425,.17,.35,2.15,2.5);jamb('x',6,.12,7.3,10.6,2.55);jamb('z',-.06,.14,.52,1.49,2.5,OAK);jamb('z',-.06,.14,2.94,3.91,2.5,OAK);
cur=solidG;
/* pilasters on the long wall, and the beam that divides the room */
for(const z of[4.15,6.5,8.95])fix('x',0,z,()=>{box(.13,H-.2,.24,RED,.065,0,z);box(.2,.16,.32,CROWN,.1,H-.32,z);box(.16,.07,.27,TRIM,.08,1.27,z);box(.15,.1,.26,TILEB,.075,0,z)});
cur=solidG;
box(4.35,.3,.24,RED,2.175,H-.3,6.5);box(1.6,.3,.2,RED,5.15,H-.3,6.5);box(.2,.3,3.3,RED,4.35,H-.3,4.85);
const glazed=(w,h,c,r,panel,m,t=.05)=>{const s=.075;box(s,h,t,m,s/2);box(s,h,t,m,w-s/2);box(w,s,t,m,w/2,h-s);box(w,s+.05,t,m,w/2,0);box(w,s,t,m,w/2,panel);box(w-.1,panel-.1,t*.5,m,w/2,.1);box(w-.32,panel-.32,t*.85,m,w/2,.22);
  const iw=w-2*s,y0=panel+s,ih=h-s-y0;for(let i=1;i<c;i++)box(.03,ih,t*.8,m,s+iw*i/c,y0);for(let i=1;i<r;i++)box(iw,.03,t*.8,m,w/2,y0+ih*i/r-.015);box(iw,ih,.008,GLASS,w/2,y0)};
/* door surrounds with carved heads on the far wall */
for(const x of[1.005,3.425])fix('z',0,x,()=>{box(.1,2.5,.07,TRIM,x-.53,0,.035);box(.1,2.5,.07,TRIM,x+.53,0,.035);box(1.3,.05,.17,TRIM,x,2.6,.085);box(1.2,.1,.11,TRIM,x,2.5,.055);for(let i=0;i<7;i++)ball(.075,TRIM,x-.42+i*.14,2.5,.03,1,.8,.3)});
/* windows, curtains, garden behind them */
const windowAt=(x0,x1)=>{const w=x1-x0,x=(x0+x1)/2,z=11.36;for(const a of[x0,x,x1])box(.05,2.2,.07,IRON,a,.55,z);for(const y of[.55,1.05,2.72])box(w,.04,.07,IRON,x,y,z);
  for(let i=1;i<9;i++)rod([x0+w*i/9,.55,11.44],[x0+w*i/9,2.75,11.44],.008,IRON);for(let i=0;i<4;i++)ring(.09,.008,IRON,x0+w*(i+.5)/4,1.9,11.44);
  box(w+.3,.13,.16,CROWN,x,2.78,11.32);for(const a of[x0-.05,x1+.05])box(.1,2.25,.05,TRIM,a,.52,11.375);
  const pts=[];const CUR=M('#f4f1e8',.95,0,{side:2,transparent:true,opacity:.8});for(const s of[-1,1]){const g=new T.PlaneGeometry(1,2.15,24,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=(p.getY(i)+1.075)/2.15,k=.12+.88*Math.pow(Math.abs(v-.42)/.58,1.4);p.setXYZ(i,s*(w/2*.98)*(1-u*Math.min(1,k)),p.getY(i),Math.sin(u*34)*.018)}if(s>0){}g.computeVertexNormals();put(g,CUR,x,1.65,11.28)}
};
fix('z',11.4,1.85,()=>windowAt(1.2,2.5));fix('z',11.4,7.6,()=>windowAt(6.9,8.3));
{const b=(w,h,x,y,z,r)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),LEAVES);o.position.set(x,y,z);o.rotation.y=r;scene.add(o)};b(11,5,4.5,1.8,13.2,PI);b(3,3.4,3.3,1.6,-4,0)}
/* carved wood over the opening to the lamp room */
const carve=(w,h,m)=>{const p=[[-w/2,0]];for(let i=0;i<=20;i++){const t=i/20;p.push([-w/2+w*t,h*(.55+.12*Math.sin(t*PI*9)+.38*Math.exp(-Math.pow((t-.5)*6,2)))])}p.push([w/2,0]);const s=new T.Shape(p.map(a=>new T.Vector2(...a)));ext(s,.035,m);const n=Math.round(w/.26);for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;ring(h*.2,.014,m,x,h*.32,.04,0,0,4.6,i);ball(h*.07,m,x,h*.32,.045)}for(let i=-3;i<=3;i++){const o=ball(h*.09,m,i*h*.13,h*.45,.045,.6,3,.5);o.rotation.z=-i*.3}};
/* the two faces of one real wall belong together; fill the strip of floor and ceiling between them */
{let n=0;for(const w of arch)w.wall=n++;
 for(const v of arch)for(const w of arch)if(v!==w&&v.axis===w.axis&&Math.abs(v.c-w.c)<.2&&Math.min(v.b,w.b)-Math.max(v.a,w.a)>.05){const o=w.wall;for(const q of arch)if(q.wall===o)q.wall=v.wall;
  if(w.c-v.c>.01){const lo=Math.max(v.a,w.a),hi=Math.min(v.b,w.b);v.axis==='x'?slab(v.c,w.c,lo,hi):slab(lo,hi,v.c,w.c)}}
 for(const f of fixtures)f.wall=(arch.find(w=>w.axis===f.axis&&Math.abs(w.c-f.c)<.2&&f.u>=w.a&&f.u<=w.b)||{}).wall}
merge(solidG);solidG.children.forEach(k=>k.userData.wall=k.material===RED);scene.add(solidG);

/* ---------- object builders ---------- */
const turned=(h,m,x,z,r=.045)=>{box(r*2,h*.3,r*2,m,x,h*.7,z);lathe([[r*.55,0],[r*.8,.02],[r*.6,h*.08],[r,h*.13],[r*.65,h*.18],[r*.75,h*.35],[r*1.05,h*.58],[r*.6,h*.63],[r,h*.68],[r*.7,h*.7]],m,x,0,z,12)};
const table=(w,d,h,m,top=m)=>{blob(w,d);box(w,.035,d,top,0,h-.035);box(w-.12,.13,d-.12,m,0,h-.165);for(const x of[-1,1])for(const z of[-1,1])turned(h-.05,m,x*(w/2-.08),z*(d/2-.08))};
const chairLegs=m=>{for(const[x,z]of[[-.15,.15],[.15,.15]])rod([x*1.2,0,z*1.25],[x,.45,z],.014,m,.019);ring(.155,.009,m,0,.2,0,PI/2);ring(.2,.016,m,0,.445,0,PI/2);cyl(.2,.2,.02,m,0,.445,0,24)};
/* two bentwood chairs: hoop back (black) and rail back (brown). Front faces +z */
const hoop=m=>()=>{blob(.45,.45);chairLegs(m);tube([[-.2,0,-.24],[-.17,.45,-.17],[-.19,.7,-.2],[-.13,.88,-.24],[0,.93,-.25],[.13,.88,-.24],[.19,.7,-.2],[.17,.45,-.17],[.2,0,-.24]],.014,m,44);tube([[-.09,.45,-.18],[-.1,.66,-.2],[0,.79,-.23],[.1,.66,-.2],[.09,.45,-.18]],.01,m,24)};
const rail=m=>()=>{blob(.45,.45);chairLegs(m);for(const s of[-1,1])tube([[s*.2,0,-.25],[s*.17,.45,-.17],[s*.18,.7,-.21],[s*.2,.92,-.29]],.015,m,18);const b=box(.38,.12,.018,m,0,.79,-.255);b.rotation.x=-.2;box(.35,.045,.016,m,0,.63,-.2);cyl(.13,.13,.006,DARK,0,.465,0,20)};
/* tall chair of the lamp room */
const tall=()=>{blob(.45,.45);const w=.42,s=new T.Shape([[-w/2,0],[w/2,0],[w/2-.03,1.55],[-w/2+.03,1.55]].map(a=>new T.Vector2(...a)));const hole=(x0,x1,y0,y1)=>s.holes.push(new T.Path([[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(a=>new T.Vector2(...a))));hole(-.155,-.115,.5,1.36);hole(-.04,.04,.5,1.36);hole(.115,.155,.5,1.36);hole(-.15,.15,.05,.4);const o=new T.Path();o.absellipse(0,1.46,.055,.018,0,2*PI);s.holes.push(o);for(const x of[-.078,.078])for(const y of[.82,.88,.94,1.14]){const c=new T.Path();c.absarc(x,y,.013,0,2*PI);s.holes.push(c)}
  const b=ext(s,.035,BLACK,0,0,-.21);b.rotation.x=-.05;for(const x of[-.19,.19]){box(.04,.45,.04,BLACK,x,0,.2);box(.03,.03,.4,BLACK,x,.18,0)}box(.42,.06,.42,BLACK,0,.41,0);box(.38,.03,.03,BLACK,0,.22,.2);const q=box(.39,.05,.38,STRIPE,0,.465,.01)};
const plateP=[[0,.004],[.075,.004],[.09,.012],[.135,.02],[.135,.024],[.088,.017],[0,.01]];
const setting=cup=>()=>{lathe(plateP,WHITE,0,0,0,30);ring(.112,.0018,cup?GOLD:M('#2b3a63',.3),0,.0205,0,PI/2);const p=lathe(plateP,WHITE,0,.012,0,30);p.scale.set(.76,1,.76);
  for(const[x,k]of[[-.17,1],[-.195,1],[.17,0],[.195,0]]){box(.008,.004,.12,SILVER,x,.001,.05);if(k){box(.022,.003,.02,SILVER,x,.002,-.02);for(let t=-1.5;t<2;t++)box(.0028,.003,.045,SILVER,x+t*.006,.002,-.052)}else box(.017,.003,.1,SILVER,x,.002,-.06)}
  if(cup===1){lathe([[.02,0],[.035,.008],[.05,.05],[.053,.056],[.047,.05],[.03,.01],[0,.008]],M('#ece2c4',.3),0,.028);}
  {lathe([[.03,0],[.03,.003],[.005,.008],[.004,.07],[.018,.085],[.031,.12],[.03,.15],[.026,.17]],GLASS,-.02,0,-.23,20)}const gx=.1,gz=-.2;lathe([[.034,0],[.034,.003],[.005,.008],[.004,.09],[.02,.105],[.038,.15],[.036,.19],[.03,.215]],GLASS,gx,0,gz,20);
  const n=folded([[.012,.11],[.03,.15],[.031,.2],[.036,.23],[.03,.3],[.016,.4],[.003,.47]],cup===2?Fb('#1d1918'):CLOTH,5,.16,gx,0,gz);n.rotation.z=.03};
const lampShade=(y,r1,r2,h,m=SHADE)=>{lathe([[r1,h],[r2,0]],m,0,y,0,20).material.side=2;ball(.02,BULB,0,y+h*.4,0)};
const beaded=(h,r)=>()=>{lathe([[.065,0],[.065,.01],[.03,.025],[.008,.045]],BRASS);for(let y=.05;y<h;y+=.022)ball(.012,BRASS,0,y,0);lampShade(h,r*.5,r,r*1.35)};
const candel=()=>{lathe([[.085,0],[.09,.012],[.06,.03],[.025,.06],[.03,.1],[.016,.14],[.024,.2],[.014,.25],[.026,.32],[.016,.4],[.03,.41]],SILVER);const cup=(x,y,z)=>lathe([[0,0],[.03,.006],[.014,.02],[.022,.05],[.026,.055]],SILVER,x,y,z,14);cup(0,.41,0);for(let i=0;i<4;i++){const a=i*PI/2+.4,c=Math.cos(a),s=Math.sin(a);tube([[0,.27,0],[c*.06,.23,s*.06],[c*.13,.27,s*.13],[c*.16,.33,s*.16]],.007,SILVER,14);cup(c*.16,.33,s*.16)}};
const stick=(h,m)=>()=>lathe([[.045,0],[.05,h*.05],[.02,h*.12],[.028,h*.25],[.014,h*.4],[.022,h*.6],[.014,h*.8],[.034,h*.93],[.036,h]],m);
const siphon=()=>{lathe([[.045,0],[.05,.01],[.05,.2],[.038,.24],[.018,.27]],M('#9fc4ad',.05,0,{transparent:true,opacity:.6}));cyl(.018,.02,.05,SILVER,0,.27);rod([0,.31,0],[.06,.29,0],.007,SILVER);rod([0,.32,0],[-.045,.335,0],.006,SILVER)};
const volume=(w,k,d,c,x,y,z=0)=>{const m=special('bk'+c,new T.Color(c).multiplyScalar(1.25),{map:HIDE,bumpMap:HIDEB,bumpScale:.0008,roughness:.75},.07);box(w,k,d,m,x,y,z);box(w*.72,k-.01,d*.97,CLOTH,x,y+.006,z-.004);for(const q of[.14,.3,.72,.86])box(w+.002,.004,.004,GOLD,x,y+k*q,z+d/2)};
const books=(n,cols,h=.22)=>()=>{let x=0;for(let i=0;i<n;i++){const w=rr(.022,.045),k=h*rr(.8,1.1);volume(w,k,.15,cols[i%cols.length],x+w/2,0);x+=w+.001}};
const stack=(l)=>()=>{let y=0;l.forEach((c,i)=>{const h=.03+.012*(i%3);box(.24-i*.02,h,.17-i*.01,M(c,.7),0,y,0,(i%2?.12:-.07));y+=h})};
const wineB=()=>{lathe([[.036,0],[.037,.01],[.037,.19],[.014,.24],[.014,.3],[0,.3]],M('#0f1a12',.1));cyl(.0375,.0375,.08,M('#e5dcc4',.8),0,.07)};
const picture=(n,w,h,rim=WOOD)=>()=>{box(w+.016,h+.016,.046,rim,0,-h/2-.008,.023);put(new T.PlaneGeometry(w,h),photo(n),0,0,.0475)};
const carvedFrame=(n,w,h)=>()=>{const m=Mt('#7a5228',.7);box(w+.02,h+.02,.05,m,0,-h/2-.01,.025);put(new T.PlaneGeometry(w,h),photo(n),0,0,.052)};
const oval=(w,h,m,t=.03)=>()=>{const o=ring(.5,t/w,m,0,0,.025);o.scale.set(w,h,1);const k=put(new T.CircleGeometry(.5,36),MIRROR,0,0,.018);k.scale.set(w,h,1)};
/* the gilt mirrors shaped like a head and shoulders */
const figureMirror=()=>{const half=[[.15,-.45],[.17,-.2],[.16,-.02],[.1,.1],[.045,.2],[.05,.28],[.08,.36],[.06,.44],[0,.48]],pts=[...half.map(p=>[p[0],p[1]]),...half.slice(0,-1).reverse().map(p=>[-p[0],p[1]])];const s=shape([[0,-.45],...pts,[0,-.45]]);ext(s,.02,GOLD);const m=ext(s,.004,MIRROR,0,-.005,.02);m.scale.set(.84,.93,1);tube([...pts.map(p=>[p[0],p[1],.025]),[-.15,-.45,.025],[.15,-.45,.025]],.012,GOLD,90)};
const drawerChest=(w,d,h,m,rows=1)=>{blob(w,d);box(w,.03,d,m,0,h-.03);box(w-.05,h-.14,d-.04,m,0,.11);for(const x of[-1,1])for(const z of[-1,1])box(.05,.12,.05,m,x*(w/2-.05),0,z*(d/2-.05));const n=w>.6?2:1;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(w-.08)/n,cw=(w-.12)/n;box(cw,.13,.012,m,x,h-.19,d/2-.018);box(.07,.02,.025,BRASS,x,h-.135,d/2-.005);box(cw,h-.42,.012,m,x,.16,d/2-.018);box(cw-.12,h-.54,.02,m,x,.22,d/2-.016);ball(.012,BRASS,x+cw/2-.04,h*.45,d/2)}};
const stand=(h,m,sq)=>()=>{blob(.35,.35);sq?box(.32,.025,.32,m,0,h-.025):cyl(.16,.16,.025,m,0,h-.025,0,24);for(let i=0;i<4;i++){const a=i*PI/2+PI/4,c=Math.cos(a),s=Math.sin(a);sq?rod([c*.23,0,s*.23],[c*.18,h-.02,s*.18],.018,m):tube([[c*.17,0,s*.17],[c*.11,h*.4,s*.11],[c*.13,h*.8,s*.13],[c*.13,h-.02,s*.13]],.014,m)}sq?box(.3,.015,.3,m,0,h*.45):cyl(.13,.13,.015,m,0,h*.2)};

const scarf=(bg,f)=>new T.MeshStandardMaterial({roughness:.5,side:2,map:draw(256,512,(g,w,k)=>{g.fillStyle=bg;g.fillRect(0,0,w,k);f(g,w,k)})});
const SCARF1=scarf('#f0e7d0',(g,w,k)=>{g.lineWidth=16;g.strokeStyle='#8a3a1c';g.strokeRect(10,10,w-20,k-20);g.lineWidth=7;g.strokeStyle='#c98a2a';g.strokeRect(28,28,w-56,k-56);for(let i=0;i<7;i++){g.fillStyle=['#27365f','#a32a2a','#c98a2a'][i%3];g.beginPath();g.arc(rr(60,w-60),60+i*62,rr(12,26),0,5);g.fill();g.strokeStyle='#4a3020';g.lineWidth=3;g.beginPath();g.arc(rr(60,w-60),80+i*60,26,0,4);g.stroke()}});
const SCARF2=scarf('#26345c',(g,w,k)=>{g.fillStyle='#cdb98c';g.fillRect(0,0,w,110);g.strokeStyle='#e6dcc0';g.lineWidth=5;for(let i=0;i<9;i++){g.beginPath();g.arc(w/2+(i%2?50:-50),150+i*42,20,0,6.3);g.stroke()}});
const SCARF3=scarf('#c9a13a',(g,w,k)=>{g.fillStyle='#2f5b45';for(let i=0;i<30;i++){g.beginPath();g.arc((i%4)*64+30,Math.floor(i/4)*66+30,17,0,7);g.fill()}});
const pinecone=(R,k)=>()=>{lathe([[R*.75,0],[R*.8,R*.12],[R*.35,R*.3],[R*.3,R*.6],[R*.5,R*.75]],k);for(let r=0;r<9;r++){const t=r/8,rad=R*.86*Math.sin(.5+t*2.5),y=R*.95+t*R*2;for(let i=0;i<10;i++){const a=(i+r*.5)*PI/5,o=ball(R*.3,k,Math.cos(a)*rad*.8,y,Math.sin(a)*rad*.8,.55,1,.9);o.rotation.set(0,-a,-.5)}}ball(R*.8,k,0,R*1.9,0,.9,1.35,.9)};
/* ---------- placing everything ---------- */
const Lw=PI/2,Rw=-PI/2;/* facing out of the left and right walls */
// left wall, from the far end to the garden window
const pic=(id,name,tex,w,h,x,y,z,r,f=picture,rim,o)=>item(id,name,'wall',x,y,z,r,f(tex,w,h,rim),o);
[[1.2,'printb'],[2.95,'printa']].forEach(([z,t],i)=>{item('gilt'+i,'Gilt mirror','wall',.005,2.32,z,Lw,figureMirror,{proto:'gilt'});pic('gp'+i,'Print in a gilt frame',t,.36,.42,.005,1.6,z,Lw,picture,GOLD)});
item('oval1','Oval mirror','wall',.005,2.1,2.08,Lw,oval(.38,.8,BROWN,.035));
item('tap','Woven tapestry','wall',.004,2.13,5.32,Lw,()=>{put(new T.PlaneGeometry(2.05,1.5),photo('tapestry'),0,0,.006)});
pic('miro','Joan Miró poster','miro',.8,1.12,.03,2.17,5.45,Lw,picture,BLACK);
pic('doc','Bullfight print with letter','doc',.6,.84,.005,2.2,7.7,Lw,picture,GOLD,{set:'b'});
pic('pl','Engraving of a palace','printl',.42,.39,.005,2.33,8.4,Lw,picture,GOLD,{set:'b'});pic('pr','Engraving of a landscape','printr',.37,.38,.005,2.3,7.1,Lw,picture,GOLD,{set:'b'});
item('oval2','Oval mirror with cord','wall',.005,1.5,7.7,Lw,()=>{oval(.24,.36,BLACK)();rod([.02,.2,.03],[.02,-.5,.03],.004,CLOTH);ball(.018,CLOTH,.02,-.5,.03,1,2,1)},{set:'b'});
pic('rt','Small print on red','redtop',.72,.56,.005,2.6,10,Lw,picture,RUBY);pic('bull','Bullfight engraving','bull',.7,.55,.005,1.85,10,Lw,carvedFrame);
item('console','Black serpentine console','floor',.3,0,5.35,Lw,()=>{blob(1.4,.5);const s=shape([[-.7,-.24],[-.7,.1],[-.5,.2],[-.25,.15],[0,.26],[.25,.15],[.5,.2],[.7,.1],[.7,-.24]]);s.closePath();ext(s,.035,BLACK,0,.86,0,PI/2);const s2=ext(s,.09,BLACK,0,.825,0,PI/2);s2.scale.set(.93,.9,1);for(const x of[-1,1])for(const z of[-1,1])tube([[x*.58,.75,z*.14],[x*.66,.6,z*.18],[x*.55,.3,z*.13],[x*.6,.04,z*.19],[x*.64,.015,z*.21]],.026,BLACK)});
item('c1','Beaded brass lamp','top',-.42,.86,-.02,0,beaded(.32,.095),{on:'console',light:[.4,1,4.5]});
item('c2','Tall brass lamp','top',.45,.86,-.05,0,()=>{lathe([[.06,0],[.05,.02],[.012,.05],[.014,.3],[.01,.55]],BRASS);lampShade(.55,.07,.11,.2)},{on:'console'});
item('c3','Old leather books','top',-.28,.86,-.07,0,books(12,['#9a7444','#7a5530','#b39562','#5e3a22','#c7ae7c']),{on:'console'});
item('c4','Small gilt frame','top',-.05,.865,.1,.2,()=>{box(.22,.018,.15,GOLD);box(.16,.02,.1,DARK)},{on:'console'});
item('tins','Old tin boxes','floor',.35,0,5.5,Lw,()=>{box(.12,.38,.12,IRON,-.1);box(.1,.3,.1,M('#4f7f9f',.5),.05)});
item('st1','Tall plant stand','floor',.28,0,3.9,0,stand(1.2,WOOD));item('st1c','Bronze candlestick','top',0,1.2,0,0,stick(.26,IRON),{on:'st1'});
item('st2','Pine column stand','floor',.32,0,8.72,0,stand(1.28,PINE,true));
item('st2c','Bronze lady candlestick','top',0,1.28,0,0,()=>{lathe([[.095,0],[.09,.03],[.05,.05],[.04,.06]],M('#4b4a3e',.5,.5));const m=M('#7d6a3c',.4,.7);lathe([[.045,.05],[.03,.12],[.035,.17],[.022,.21],[.03,.25],[.012,.275]],m);ball(.02,m,0,.295,0);for(const s of[-1,1])tube([[s*.028,.25,0],[s*.045,.3,0],[s*.02,.345,0]],.007,m);lathe([[.015,.33],[.035,.35],[.028,.38],[.036,.42]],m)},{on:'st2'});
item('bench','Black bentwood bench','floor',.36,0,7.7,Lw,()=>{blob(1.35,.5);box(1.2,.03,.42,CANE,0,.42,.02);tube([[-.62,.44,-.2],[.62,.44,-.2],[.62,.44,.24],[-.62,.44,.24]],.018,BLACK,60,true);for(const x of[-.58,.58])for(const z of[-.18,.2])rod([x,0,z*1.15],[x,.44,z],.018,BLACK);for(const x of[-.62,-.2,.2,.62])lathe([[.016,.42],[.02,.55],[.012,.6],[.02,.75],[.012,.9],[.018,1],[0,1.04]],BLACK,x,0,-.21,10);tube([[-.62,.92,-.21],[0,1,-.21],[.62,.92,-.21]],.016,BLACK);tube([[-.62,.52,-.21],[.62,.52,-.21]],.012,BLACK);for(const x of[-.41,0,.41]){const o=ring(.5,.032,BLACK,x,.72,-.21);o.scale.set(.27,.36,.4)}for(const s of[-1,1])tube([[s*.62,.75,-.2],[s*.66,.7,.05],[s*.68,.62,.24],[s*.66,.5,.2],[s*.65,.54,.1]],.013,BLACK)},{set:'b'});
item('bframe','Octagonal frame','top',.1,.45,.05,0,()=>{cyl(.24,.24,.03,WOOD,0,0,0,8);cyl(.19,.19,.032,M('#7d8a72',.2),0,0,0,8)},{on:'bench',set:'b'});
item('chW','Bentwood chair','floor',.4,0,9.9,Lw,hoop(BROWN),{proto:'hoopB'});
item('rack','Wooden towel stand with scarves','floor',.62,0,6.28,.5,()=>{blob(.8,.3);const m=Wd('#8a5436',.5);for(const x of[-.4,.4])for(const z of[-.12,.12])rod([x,0,z],[x,1.85,z*.6],.017,m);for(const y of[1.55,1.78])box(.84,.035,.03,m,0,y,.06);for(let i=0;i<9;i++)box(.012,.2,.012,m,-.32+i*.08,1.57,.06);for(const x of[-.4,.4])box(.03,.03,.24,m,x,.35,0);cloth(.3,.8,SCARF1,-.2,1.83,.1,3);cloth(.26,.5,SCARF1,-.2,1.83,-.07,2);cloth(.26,1.05,SCARF2,.12,1.83,.1,2);cloth(.2,.45,SCARF3,.32,1.83,.09,2)});
item('arm','Carved armchair','floor',.5,0,2.75,Lw,()=>{blob(.6,.6);box(.52,.06,.5,DARK,0,.4);for(const x of[-.23,.23]){box(.05,1.02,.05,DARK,x,0,-.23);box(.05,.62,.05,DARK,x,0,.22);box(.055,.035,.5,DARK,x,.62,0)}const s=shape([[-.24,.5],[-.27,.8],[-.2,1.02],[0,1.1],[.2,1.02],[.27,.8],[.24,.5]]);ext(s,.03,DARK,0,0,-.24);box(.46,.05,.44,RUBY,0,.46)});
item('side','Small carved table','floor',.42,0,1.75,Lw,()=>table(.75,.5,.78,OAK));
item('side1','White carved pillar','top',.12,.78,0,0,()=>{box(.17,.03,.17,WHITE);lathe([[.07,.03],[.08,.08],[.04,.14],[.055,.22],[.03,.3],[.045,.42],[.02,.52],[.03,.56],[0,.62]],STONE)},{on:'side'});item('side2','Wine bottle','top',-.22,.78,.05,0,wineB,{on:'side'});
item('st3','Small corner stand','floor',.25,0,.35,0,stand(1,DARK));
// only in the banquet photos
pic('lady','Portrait of a lady on a tapestry','lady',1.3,1.6,.006,2.1,7.75,Lw,(n,w,k)=>()=>{box(w-.01,k-.01,.02,Fb('#5d6b66'),0,-k/2,.01);put(new T.PlaneGeometry(w,k),photo(n),0,0,.0215)},null,{set:'a'});
pic('gs1','Small gilt frame','gsmall',.34,.42,.005,2.2,8.68,Lw,picture,GOLD,{set:'a'});pic('gs2','Gilt framed view','printr',.42,.42,.005,2.35,6.85,Lw,picture,GOLD,{set:'a'});
item('desk','Old writing desk','floor',.42,0,7.75,Lw,()=>{blob(1.1,.6);box(1.05,.22,.6,WOOD,0,.72);box(1.1,.03,.64,WOOD,0,.94);box(.9,.006,.46,GLASS,0,.972);for(const x of[-.46,.46])for(const z of[-.24,.24])turned(.74,WOOD,x,z,.035);for(const x of[-.25,.25]){ring(.03,.007,BRASS,x,.83,.31);rod([x,.8,.31],[x,.7,.31],.006,BRASS)}box(.9,.03,.4,WOOD,0,.2)},{set:'a'});
item('desk1','Gilt frames on the desk','top',0,.975,-.12,0,()=>{const f=(x,w,k,z,n)=>{const g=new T.Group(),q=cur;q.add(g);cur=g;box(w,k,.02,GOLD);n?put(new T.PlaneGeometry(w-.05,k-.05),photo(n),0,k/2,.0115):box(w-.05,k-.05,.022,STONE,0,.025);g.position.set(x,0,z);g.rotation.x=-.17;cur=q};f(.02,.42,.34,-.02,'printl');f(-.27,.2,.27,.08);f(.27,.17,.17,.08);f(.38,.11,.13,.13)},{on:'desk',set:'a'});
item('desk2','Green glass bowl','top',.36,.2,.02,0,()=>{lathe([[.05,0],[.09,.03],[.13,.09],[.12,.09],[0,.03]],M('#4f9a78',.08,0,{transparent:true,opacity:.6}));for(let i=0;i<3;i++)box(.24,.03,.17,Fb(['#b9a98a','#7a3b2c','#46566a'][i]),-.35,.03*i,0,i*.1)},{on:'desk',set:'a'});
item('easel','Easel with a mirror and brass lamp','floor',.62,0,9.15,1.15,()=>{blob(.6,.5);rod([-.28,0,.12],[-.03,1.9,-.08],.016,WOOD);rod([.28,0,.12],[.03,1.9,-.08],.016,WOOD);rod([0,0,-.42],[0,1.75,-.1],.014,WOOD);box(.6,.03,.07,WOOD,0,.78,.08);const g=new T.Group(),q=cur;q.add(g);cur=g;box(.5,.7,.03,GOLD);put(new T.PlaneGeometry(.42,.62),MIRROR,0,.35,.017);g.position.set(0,.82,.07);g.rotation.x=-.12;cur=q;tube([[0,1.75,-.06],[0,1.86,.02],[.02,1.8,.14]],.008,BRASS);const s=lathe([[.02,0],[.07,-.1]],BRASS,.02,1.8,.15);s.material=BRASS},{set:'a'});
item('obel','Glowing mosaic lamp','floor',.36,0,10.05,Lw,()=>{blob(.4,.4);box(.42,.7,.36,WOOD);const p=new T.CylinderGeometry(.045,.11,.62,4);put(p,new T.MeshStandardMaterial({emissive:0xffffff,emissiveIntensity:1.6,color:0,emissiveMap:draw(128,256,(g,w,k)=>{g.fillStyle='#ffb340';g.fillRect(0,0,w,k);for(let i=0;i<150;i++){g.fillStyle=['#fff0b0','#ff8a1e','#ffd070','#c85a10'][i%4];g.beginPath();g.arc(rr(0,w),rr(0,k),rr(3,9),0,7);g.fill()}})}),0,1.02,0,0,PI/4)},{set:'a',light:[1.05,.7,3.6]});
// small things seen in several photos
item('cone','Large carved pinecone','top',.62,.86,.02,0,pinecone(.085,Wd('#4a2c1c',.35)),{on:'console'});
item('redl','Little lamp with red shade','top',.3,.86,-.12,0,()=>{lathe([[.045,0],[.04,.015],[.012,.03],[.012,.2]],BRASS);lathe([[.045,.12],[.075,0]],new T.MeshStandardMaterial({color:col('#a3182a'),emissive:col('#c81e14'),emissiveIntensity:.75,emissiveMap:SHADE.emissiveMap,side:2}),0,.2)},{on:'console'});
pic('lean2','Print leaning on the wall','printwood',.42,.54,.16,.3,4.1,Lw,picture,WOOD);
[[.3,'l'],[4.08,'r']].forEach(([x,k])=>{item('cs'+k,'Corner stand','floor',x,0,.27,0,stand(1.18,DARK));item('cs'+k+'1','Candle lamp','top',0,1.18,0,0,()=>{lathe([[.05,0],[.045,.012],[.012,.03],[.016,.09],[.01,.16]],BRASS);cyl(.012,.012,.07,CLOTH,0,.16);ball(.014,BULB,0,.25,0,.8,1.7,.8)},{on:'cs'+k});pic('cs'+k+'2','Small gilt print',k==='l'?'printa':'printb',.27,.33,x,1.62,.005,0,picture,GOLD)});
item('vent','Ceiling vent','ceil',2.6,H-.004,5.2,0,()=>{box(.5,.012,.2,WHITE,0,-.012);for(let i=0;i<6;i++)box(.46,.008,.012,STONE,0,-.02,-.075+i*.03)});
[['so1',.02,.42,4.6,Lw],['so2',.02,.42,9.3,Lw],['so3',9.03,.42,8.2,Rw]].forEach(([id,x,y,z,r])=>item(id,'Wall socket','wall',x,y,z,r,()=>{box(.13,.085,.01,WHITE,0,-.042,.005);for(const s of[-1,1])cyl(.017,.017,.003,STONE,s*.03,0,.012).rotation.x=PI/2}));
item('sw1','Light switch','wall',4.345,1.62,2.98,Rw,()=>{box(.08,.12,.01,STONE,0,-.06,.005);box(.04,.06,.014,WHITE,0,-.03,.007)});
item('lchair','Leather armchair','floor',4.0,0,3.75,Rw+.2,()=>{blob(.75,.75);box(.7,.3,.68,LEATHER,0,.1);box(.7,.55,.16,LEATHER,0,.38,-.27);for(const s of[-1,1])box(.13,.3,.68,LEATHER,s*.285,.38);box(.44,.12,.5,LEATHER,0,.38,.07);for(const x of[-.28,.28])for(const z of[-.27,.27])box(.05,.1,.05,DARK,x,0,z);for(let i=0;i<9;i++)ball(.007,BRASS,-.32+i*.08,.13,.342)},{set:'a'});
item('lchair1','Magazines','top',0,.5,.08,.2,stack(['#e6e0d0','#a8472f','#d5cdb8']),{on:'lchair',set:'a'});
// far wall
item('angel1','Angel lunette','wall',1.005,2.86,.02,0,()=>{const s=new T.Shape();s.absarc(0,0,.4,0,PI);ext(s,.03,STONE,0,-.2);const g=new T.CircleGeometry(.4,32,0,PI);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,(u.getY(i)-.5)*2);put(g,photo('angell'),0,-.2,.032)});
item('angel2','Winged angel lunette','wall',3.425,2.86,.02,0,()=>{const s=new T.Shape();s.absarc(0,0,.4,0,PI);ext(s,.03,STONE,0,-.2);const g=new T.CircleGeometry(.4,32,0,PI);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,(u.getY(i)-.5)*2);put(g,photo('angelr'),0,-.2,.032)});
item('oval3','Dark oval mirror','wall',2.215,2.72,.005,0,oval(.4,.34,BLACK,.04));
[[.52,.9],[1.49,PI-.9]].forEach(([x,r],i)=>item('dl'+i,'Glazed door, turn it to open or close','floor',x,0,-.06,i?PI-.03:.03+(i?0:1.15),()=>glazed(.48,2.46,2,4,.75,OAK),{proto:'fd'}));
[2.94,3.91].forEach((x,i)=>item('dr'+i,'Glazed door, turn it to open or close','floor',x,0,-.06,i?PI:0,()=>glazed(.48,2.46,2,4,.75,OAK),{proto:'fd'}));
item('dress','Dresser with mirror','floor',2.215,0,.3,0,()=>{drawerChest(1.15,.46,.86,DARK);for(const x of[-.4,.4])box(.3,.13,.3,DARK,x,.86,-.05);for(const x of[-.3,.3])box(.05,1.2,.05,DARK,x,.86,-.17);const s=shape([[-.36,2.02],[-.3,2.12],[0,2.24],[.3,2.12],[.36,2.02]]);ext(s,.05,DARK,0,0,-.2);box(.6,1.05,.02,DARK,0,.98,-.18);box(.5,.95,.008,MIRROR,0,1.03,-.165)});
[-.42,.42].forEach((x,i)=>item('dlamp'+i,'Oil lamp','top',x,.99,-.02,0,()=>{lathe([[.06,0],[.05,.02],[.015,.05],[.03,.1],[.012,.14],[.012,.2]],BRASS);lathe([[.03,.2],[.06,.24],[.065,.32],[.04,.38]],SHADE)},{on:'dress',proto:'oil',...(i?{}:{light:[.35,1.1,5]})}));
[[.22],[4.13]].forEach(([x],i)=>item('br'+i,'Gilt wall bracket','wall',x,1.95,.005,0,()=>{box(.06,.22,.02,GOLD,0,-.05,.01);const c=lathe([[0,-.12],[.03,-.08],[.02,-.04],[.07,.0],[.075,.02],[0,.02]],GOLD,0,0,.07);rod([0,.02,.07],[0,.2,.07],.009,CLOTH)},{proto:'br'}));
// telephone wall
item('phone','Wall telephone','wall',4.345,1.72,2.68,Rw,()=>{box(.24,.62,.03,BROWN,0,-.33,.015);box(.2,.3,.16,BLACK,0,-.3,.1);box(.26,.05,.2,OAK,0,.02,.1);for(const s of[-1,1]){const o=ball(.035,BRASS,s*.045,.16,.09);o.scale.z=.7}rod([-.15,.22,.08],[.15,.22,.08],.013,BLACK);for(const s of[-1,1]){const c=cyl(.03,.018,.05,STONE,s*.15,.2,.1);c.rotation.x=1.2}rod([.1,-.1,.1],[.17,-.1,.1],.006,IRON);tube([[-.15,.2,.08],[-.17,-.1,.06],[-.15,-.45,.03]],.004,BLACK)});
item('bell','Brass bell','wall',4.345,2.3,2.68,Rw,()=>{const o=ball(.12,BRASS,0,0,.03);o.scale.z=.45;ball(.015,GOLD,0,0,.09);rod([0,.12,.03],[0,.2,.03],.01,BRASS)});
item('sconce','Glass wall lamp','wall',4.345,2.52,2.3,Rw,()=>{cyl(.05,.05,.02,BRASS,0,-.05,.01).rotation.x=PI/2;tube([[0,-.05,.02],[0,-.08,.15],[0,0,.27],[0,.02,.28]],.009,BRASS);const k=lathe([[.03,.02],[.1,.06],[.11,.14],[.095,.17]],SHADE,0,0,.28);ball(.03,BULB,0,.1,.28)},{light:[.15,1.1,5.5,'#ffa552',.35]});
item('pcab','Small cabinet','floor',4.14,0,2.68,Rw,()=>drawerChest(.46,.38,.92,WOOD));item('pcab1','Books and carved scroll','top',-.14,.92,0,0,()=>{books(6,['#6d3040','#3a2a30','#7b3445','#cfc4a8','#54283a'])();ring(.05,.018,STONE,.3,.07,0);box(.09,.05,.09,STONE,.3)},{on:'pcab'});
item('carvP','Carved panel','wall',4.345,2.55,1.25,Rw,()=>carve(1.5,.3,STONE));
// yellow room
/* engraved brass plate; the lettering is redrawn once the web font has arrived */
const signT=draw(1024,672,()=>{}),signDraw=()=>{const g=signT.image.getContext('2d'),w=1024,k=672,b=g.createLinearGradient(0,0,w,k);[[0,'#d9ae52'],[.35,'#c4943a'],[.6,'#dcb765'],[1,'#b17f2c']].forEach(a=>b.addColorStop(...a));g.fillStyle=b;g.fillRect(0,0,w,k);
  for(let i=0;i<500;i++){g.fillStyle=`rgba(${i%2?'255,236,180':'80,45,10'},.07)`;g.fillRect(0,(i*137.5)%k,w,1.5)}
  g.strokeStyle='#4a2612';g.lineWidth=9;g.strokeRect(44,44,w-88,k-88);g.lineWidth=3;g.strokeRect(62,62,w-124,k-124);
  g.textAlign='center';for(const[t,y,z]of[['CASA',262,150],['PATIO',490,232]]){g.font=`400 ${z}px "Yeseva One",Georgia,serif`;g.fillStyle='rgba(255,240,195,.75)';g.fillText(t,w/2+3,y+4);g.fillStyle='#43200f';g.fillText(t,w/2,y)}
  signT.needsUpdate=true;if(window.villa)villa.redraw()};
signDraw();if(document.fonts)document.fonts.load('400 100px "Yeseva One"').then(signDraw,()=>{});
item('sign','Casa Patio sign','wall',5.45,2.31,3.205,0,()=>{const w=.5,k=.328;box(w+.05,k+.05,.024,BROWN,0,-k/2-.025,.012);put(new T.PlaneGeometry(w,k),new T.MeshStandardMaterial({map:signT,roughness:.42,metalness:.25}),0,0,.0255);for(const x of[-1,1])for(const y of[-1,1])ball(.006,BRASS,x*(w/2-.012),y*(k/2-.012),.026)});
pic('pulp','Pulp Fiction poster','pulp',.55,.82,5.45,1.3,3.205,0,picture,BLACK);item('oval4','Oval mirror','wall',6.05,1.85,3.205,0,oval(.36,.5,BLACK,.05));
item('bdoor','Black panelled door','wall',6.395,1.22,4,Rw,()=>{box(1.2,2.44,.04,DARK,0,-1.22,.02);for(const s of[-1,1]){box(.52,2.36,.05,BLACK,s*.27,-1.2,.03);box(.36,1,.075,BLACK,s*.27,.02,.03);box(.36,.9,.075,BLACK,s*.27,-1.08,.03)}ball(.025,SILVER,.04,-.15,.09)});
[0,1].forEach(i=>item('td'+i,'Timber and glass door, turn it to open or close','floor',i?4.4:4.4,0,i?4.95:6.38,i?-.75:PI/2,()=>{glazed(.7,2.8,2,5,.75,BROWN);rod([.62,1.9,.05],[.62,1.15,.05],.004,CLOTH);ball(.02,CLOTH,.62,1.15,.05);folded([[.026,-.13],[.018,-.03],[.008,0]],CLOTH,9,.15,.62,1.14,.05)},{proto:'td'}));
// entrance
item('part','Timber and glass partition','floor',5.15,0,6.5,0,()=>{for(const x of[-.71,.71])box(.19,H-.3,.19,OAK,x);const g=new T.Group(),k=cur;k.add(g);cur=g;glazed(1.23,H-.32,4,4,.75,OAK);g.position.x=-.615;cur=k}).solid=[[-.8,.8]];
item('col','Carved column','floor',5.15,0,7.0,0,()=>{blob(.5,.5);box(.42,.06,.42,IRON);box(.36,.05,.36,IRON,0,.06);box(.28,1,.28,DARK,0,.1);for(let i=-3;i<=3;i++)box(.018,.72,.012,BLACK,i*.034,.18,.145);const o=ring(.09,.018,DARK,0,.98,.145,0,0,PI,PI);box(.38,.05,.38,DARK,0,1.1);box(.34,.03,.34,DARK,0,1.15)});
item('angel','Archangel statue','top',0,1.18,0,0,()=>{const skin=M('#d9a27c',.6),g=M('#4f6a4e',.7),b=M('#5d6b7c',.5,.3);box(.26,.06,.18,M('#8a8a63',.7));for(const s of[-1,1]){rod([s*.04,.06,0],[s*.04,.25,0],.022,skin);cyl(.026,.022,.08,b,s*.04,.06)}folded([[.1,.2],[.105,.23],[.07,.34],[.05,.4]],Fb('#4f6a4e'),11,.13);folded([[.05,.37],[.07,.43],[.078,.5],[.055,.54],[.028,.56]],Mt('#6b7684',.5),6,.05);ring(.055,.01,GOLD,0,.395,0,PI/2);
  ball(.041,skin,0,.605,0,.88,1.18,.98);ball(.0075,skin,0,.6,.041,.8,1.3,1);{const ink=M('#1c120d',.3),lip=M('#a8443a',.5),wh=M('#f3efe6',.25);for(const s of[-1,1]){ball(.0062,wh,s*.0135,.611,.0345,1.25,.8,.5);ball(.0036,ink,s*.0135,.611,.0375,1,1,.5);const b=ball(.007,M('#4a2c16',.8),s*.0138,.6205,.0355,1.3,.2,.4);b.rotation.z=-s*.15;ball(.009,M('#d98f78',.7),s*.021,.597,.0285,1,.9,.4)}ball(.0065,lip,0,.5865,.0355,1.3,.42,.5)}cyl(.018,.022,.03,skin,0,.55);const hair=M('#4a2c16',.8);for(let i=0;i<16;i++){const a=PI*.95+(i/15-.5)*4.2;ball(.017,hair,Math.cos(a+PI/2)*.038,.6+Math.sin(i*2.3)*.02,Math.sin(a+PI/2)*.034-.004)}ball(.04,hair,0,.625,-.008,1,.8,1);folded([[.043,.625],[.047,.632],[.035,.66],[.012,.68]],GOLD,8,.06);
  const fe=[Fb('#c9b98e'),Fb('#7d8a5c'),Fb('#8c4a3a')];for(const s of[-1,1])for(let r=0;r<3;r++)for(let i=0;i<7-r;i++){const o=ball(.05-r*.006,fe[r],s*(.07+i*.021+r*.004),.62-i*.012-r*.055-i*r*.012,-.05-r*.004,.26,1.25+r*.35,.1);o.rotation.z=-s*(.25+i*.12)}
  rod([-.07,.52,0],[-.15,.56,.05],.02,skin,.016);rod([-.15,.56,.05],[-.17,.68,.05],.016,skin,.012);ball(.016,skin,-.17,.69,.05);rod([-.17,.62,.05],[-.17,.93,.03],.004,SILVER);box(.06,.008,.012,GOLD,-.17,.725,.045);rod([.07,.52,0],[.11,.42,.07],.02,skin,.016);cloth(.2,.42,Fb('#8d1f2a'),.06,.54,-.075,3);box(.045,.06,.012,GOLD,.06,.36,.1);box(.034,.045,.014,WHITE,.06,.367,.1)},{on:'col'});
item('chand','Globe chandelier','ceil',5.15,H,7.6,0,()=>{cyl(.09,.09,.02,STONE,0,-.02);rod([0,-.02,0],[0,-.72,0],.006,BRASS);lathe([[.02,0],[.1,.02],[.02,.07]],STONE,0,-.78);for(let i=0;i<5;i++){const a=i*2*PI/5,x=Math.cos(a)*.27,z=Math.sin(a)*.27;tube([[0,-.75,0],[x*.6,-.78,z*.6],[x,-.92,z]],.008,BRASS);ball(.085,SHADE,x,-1.0,z)}ball(.1,STONE,0,-.98,0)},{light:[-1.25,1.1,6]});
item('front','Front door with painted leaves, turn it to open or close','floor',5.75,0,11.36,PI/2+.35,()=>{const w=1.03;box(.12,2.48,.05,BLACK,.06);box(.12,2.48,.05,BLACK,w-.06);box(w,.12,.05,BLACK,w/2,2.36);box(w,.16,.05,BLACK,w/2,0);const m=photo('glass');m.side=2;m.emissive=col('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.25;for(const s of[0,1]){const g=new T.PlaneGeometry(.395,2.2);if(s){const u=g.attributes.uv;for(let i=0;i<4;i++)u.setX(i,1-u.getX(i))}put(g,m,.3175+s*.395,1.26,0)}const o=ring(.5,.024,BLACK,w/2,1.26,0);o.scale.set(.7,2,1);for(const z of[-.05,.05]){cyl(.035,.035,.03,SILVER,w-.06,1.12,z).rotation.x=PI/2;tube([[w-.06,1.02,z*.6],[w-.06,.98,z*2],[w-.06,.86,z*2],[w-.06,.82,z*.6]],.012,SILVER)}});
[[-1,8.95]].forEach(([s,z])=>item('carvL','Carved panel with gilt figure','wall',5.945,2.57,z,Rw,()=>{carve(3.1,.42,M('#a8935c',.6));lathe([[.03,.2],[.05,.28],[.03,.36],[.015,.4]],GOLD,0,0,.08);ball(.032,GOLD,0,.43,.08)}));
// garden window wall
item('gm','Carved gilt mirror','wall',3.15,2.05,11.395,PI,()=>{oval(.32,.48,GOLD,.05)();for(let i=0;i<18;i++){const a=i*PI/9;ball(.045,GOLD,Math.cos(a)*.21,Math.sin(a)*.3,.02,1,1,.5)}ball(.08,GOLD,0,.36,.03,1.6,.8,.5)});
item('clockW','Wall clock','wall',.62,2.15,11.395,PI,()=>{box(.42,1.05,.02,WOOD,0,-.55,.01);const c=cyl(.15,.15,.07,BROWN,0,0,.05);c.rotation.x=PI/2;c.position.y=0;put(new T.CircleGeometry(.12,28),CLOCK,0,0,.088);box(.16,.24,.08,BROWN,0,-.34,.05);box(.18,.22,.06,BROWN,0,.2,.04)});
item('chest','Black chest','floor',3.2,0,11.05,PI,()=>{blob(.8,.5);box(.75,.95,.45,BLACK);for(const x of[-.18,.18])box(.32,.8,.01,IRON,x,.07,.228)});item('chest1','Bottle lamp','top',.12,.95,0,0,()=>{lathe([[.06,0],[.065,.03],[.06,.15],[.02,.2],[.02,.26]],AMBER);ball(.03,BULB,0,.12,0)},{on:'chest'});
item('ctab','Round corner table','floor',.45,0,10.85,0,()=>{blob(.5,.5);cyl(.28,.28,.025,WOOD,0,.78,0,30);for(let i=0;i<3;i++){const a=i*2.1;rod([Math.cos(a)*.2,0,Math.sin(a)*.2],[Math.cos(a)*.17,.78,Math.sin(a)*.17],.016,WOOD)}});
item('ctab1','Small bronze group','top',-.05,.805,0,.6,()=>{const m=M('#33291f',.4,.5);box(.16,.03,.12,m);lathe([[.05,.03],[.06,.1],[.03,.17],[.015,.2]],m,-.03);ball(.03,m,-.03,.23);lathe([[.04,.03],[.045,.08],[.02,.14]],m,.045);ball(.024,m,.045,.16)},{on:'ctab'});
// orange lamp room
item('pend','Orange alabaster lamp','ceil',7.85,H,8.95,0,()=>{cyl(.09,.09,.03,STONE,0,-.03);rod([0,-.03,0],[0,-.45,0],.006,BRASS);ball(.045,BRASS,0,-.47);rod([0,-.5,0],[0,-.95,0],.008,IRON);for(let i=0;i<3;i++){const a=i*2.094+.5;rod([Math.cos(a)*.03,-.48,Math.sin(a)*.03],[Math.cos(a)*.25,-.93,Math.sin(a)*.25],.004,BRASS)}const p=[];for(let i=0;i<=10;i++){const a=i/10*PI/2;p.push([.29*Math.sin(a),-1.12+.19*(1-Math.cos(a))])}p.push([.27,-.93]);lathe(p,ALAB,0,0,0,36);ALAB.side=2},{light:[-1.35,1.5,6,'#ff8a2e']});
item('ltab','Black dining table','floor',7.85,0,8.95,Lw,()=>table(.9,.9,.76,BLACK));
item('lrun','Damask runner','top',0,.762,0,0,()=>{box(.42,.006,.92,DAMASK);for(const s of[-1,1])box(.42,.3,.006,DAMASK,0,-.294,s*.462)},{on:'ltab'});
item('lp1','Place setting','top',0,.77,.27,0,setting(2),{on:'ltab',proto:'set2'});item('lp2','Place setting','top',0,.77,-.27,PI,setting(2),{on:'ltab',proto:'set2'});
item('lc1','Pewter candlestick','top',-.32,.765,0,0,stick(.27,IRON),{on:'ltab'});item('lc2','Carved candlestick','top',.3,.765,.08,0,stick(.36,M('#6b6a55',.7)),{on:'ltab'});item('lsi','Soda siphon','top',.3,.765,-.1,0,siphon,{on:'ltab'});
[[7.85,8.2,0],[7.85,9.7,PI],[8.72,8.05,Rw],[8.72,9.85,Rw]].forEach(([x,z,r],i)=>item('tall'+i,'High-backed chair','floor',x,0,z,r,tall,{proto:'tall'}));
pic('drum','Portrait of a drummer','drummer',.88,1.2,9.045,2.1,8.95,Rw,carvedFrame);pic('girl','Pencil portrait','girl',.66,.8,9.045,2.12,7.75,Rw,carvedFrame);pic('dark','Dark village painting','dark',.72,.88,9.045,2.12,10.15,Rw,picture,GOLD);
item('carvD','Carved wood fragment','wall',9.045,2.75,8.95,Rw,()=>{const o=box(.85,.1,.03,M('#6d4a22',.6),0,.04,.015);for(let i=0;i<5;i++){const x=-.34+i*.17;ring(.065,.018,GOLD,x,.04,.03,0,0,PI,PI);ball(.02,RUBY,x,.02,.035)}});
item('lean','Large red framed print','floor',8.86,0,8.95,Rw,()=>{const a=new T.Group(),k=cur;k.add(a);cur=a;box(.78,1.05,.03,BLACK);box(.72,.99,.034,RUBY,0,.03);box(.34,.5,.037,CANE,0,.26);a.rotation.x=-.1;a.position.y=.34;cur=k;box(.7,.34,.24,M('#8a4a2a',.6),0,0,.02);for(let i=0;i<6;i++)ball(.04,M(['#c9a13a','#3f6b52','#a83226'][i%3],.6),-.28+i*.11,.17,.14,1,1,.2)});
item('leanL','Little parchment lamp','top',0,.34,.12,0,()=>{lathe([[.05,0],[.02,.04],[.014,.25],[.02,.42]],IRON);lampShade(.42,.045,.08,.17)},{on:'lean'});
item('tri','Clock on a tripod','floor',8.65,0,10.7,PI+.8,()=>{blob(.5,.5);for(let i=0;i<3;i++){const a=i*2.094+.5;rod([Math.cos(a)*.26,0,Math.sin(a)*.26],[Math.cos(a)*.04,1.2,Math.sin(a)*.04],.016,PINE)}cyl(.06,.06,.03,BRASS,0,1.19);const c=cyl(.15,.15,.09,BROWN,0,1.32,0);c.rotation.x=PI/2;put(new T.CircleGeometry(.135,30),CLOCK,0,1.365,.047)});
item('wben','Pale carved bench','floor',7.5,0,10.98,PI,()=>{blob(1.4,.5);const m=M('#b39a72',.7);box(1.25,.035,.46,m,0,.43);for(const x of[-.56,.56])for(const z of[-.18,.18])rod([x*1.04,0,z*1.1],[x,.44,z],.02,m);for(const x of[-.6,.6]){rod([x,.44,-.2],[x*1.02,1.1,-.26],.018,m);tube([[x*1.02,.72,-.22],[x*1.05,.72,0],[x*1.02,.7,.16],[x,.46,.17]],.017,m)}box(1.25,.09,.025,m,0,1.02,-.255);for(const x of[-.38,0,.38]){const o=ball(.14,WOOD,x,.74,-.225,.8,1.6,.1);}});
item('wb1','Stack of books','top',.38,.465,.03,0,stack(['#b89f78','#c9b38c','#5f7f7a','#b9d6cc']),{on:'wben'});item('wb2','Stack of books','top',0,.465,.05,.2,stack(['#3a2320','#c2b59b','#8a3a30']),{on:'wben'});
item('sb','Oak sideboard','floor',7.75,0,6.8,0,()=>drawerChest(1.15,.48,.94,PINE));
item('demi','Amber demijohn','top',-.2,.94,0,0,()=>{lathe([[.1,0],[.19,.06],[.22,.18],[.2,.3],[.1,.4],[.04,.43],[.04,.48]],AMBER,0,0,0,28);cyl(.045,.045,.05,DARK,0,.47);box(.16,.09,.02,BLACK,.02,.36,.1)},{on:'sb'});
item('goose','Double gooseneck lamp','top',.36,.94,.02,0,()=>{cyl(.07,.075,.02,BRASS);tube([[0,.02,0],[.02,.2,0],[-.04,.36,0]],.007,BRASS);tube([[0,.02,0],[.06,.18,.02],[.16,.28,.03]],.007,BRASS);for(const[x,y,z,r]of[[-.04,.36,0,.1],[.16,.28,.03,-.8]]){const o=lathe([[.025,0],[.06,.12]],SHADE,x,y,z);o.rotation.z=r}},{on:'sb',light:[.5,.8,4.5]});
item('sbm','Gilt oval mirror','wall',7.55,2.12,6.505,0,oval(.6,.85,GOLD,.05));pic('let','Old handwritten letter','letter',.38,.52,8.3,2.1,6.505,0,picture,BLACK);
[['ovala',2.6,.2,.28],['ovalb',2.2,.29,.4],['ovalc',1.78,.25,.35]].forEach(([t,y,w,h],i)=>pic('ov'+i,'Small antique portrait',t,w,h,8.68,y,11.395,PI));
item('vit','Glass-topped display case','floor',6.75,0,8.95,Rw,()=>{blob(.95,.65);box(.92,.2,.6,WOOD,0,.72);box(.8,.01,.48,CANE,0,.925);for(const s of[-1,1]){box(.92,.07,.05,WOOD,0,.91,s*.275);box(.05,.07,.6,WOOD,s*.435,.91,0)}box(.84,.008,.52,GLASS,0,.965);for(const s of[-1,1])box(.2,.012,.24,CLOTH,s*.105-.05,.935,0);for(const x of[-.4,.4])for(const z of[-.24,.24])box(.06,.74,.06,WOOD,x,0,z);box(.84,.26,.5,DARK,0,.1);ball(.018,BRASS,0,.82,.31)});
item('v1','Apothecary jars','top',-.22,.36,.08,0,()=>{for(const[x,h]of[[0,.13],[.1,.17]]){lathe([[.035,0],[.04,.01],[.04,h*.7],[.02,h*.8],[.025,h*.85]],GLASS,x);ball(.02,GLASS,x,h*.95)}},{on:'vit'});item('v2','Old tin and cigar box','top',.17,.36,.06,0,()=>{box(.26,.07,.18,WOOD);cyl(.055,.055,.11,M('#6a6238',.5,.4),.02,.07);ring(.035,.009,IRON,-.2,.012,.02,PI/2)},{on:'vit'});
// bookcase room
item('bk','Black bookcase','floor',6.2,0,.3,0,()=>{blob(1.4,.5);box(1.35,2.3,.04,BLACK,0,.05,-.18);for(const x of[-.67,0,.67])box(.05,2.35,.42,BLACK,x);for(const y of[.05,.5,.92,1.32,1.72,2.3])box(1.4,.04,.42,BLACK,0,y);box(1.55,.08,.5,BLACK,0,2.33);for(const y of[.54,.96,1.36,1.76])for(const s of[0,1]){let x=-.63+s*.67;while(x<-.09+s*.67){const w=rr(.025,.05),h=rr(.2,.3);if(rnd()>.12)volume(w,h,.2,['#7a1f26','#4a2420','#8d2a2c','#33302e','#a08050'][Math.floor(rnd()*5)],x+w/2,y,.04);x+=w}}});
item('bk1','Plaster eagle','top',0,2.41,0,0,()=>{lathe([[.07,0],[.05,.03],[.05,.12],[.02,.18]],STONE);ball(.028,STONE,0,.2,.01);for(const s of[-1,1]){const w=ball(.07,STONE,s*.08,.14,-.01,.6,1.7,.3);w.rotation.z=-s*.5}},{on:'bk'});
item('btab','Dark dining table','floor',6,0,1.6,0,()=>table(.85,.8,.76,DARK));item('bp1','Place setting','top',0,.76,.24,0,setting(),{on:'btab',proto:'set0'});item('bp2','Place setting','top',0,.76,-.24,PI,setting(),{on:'btab',proto:'set0'});
[[6,2.3,PI],[6,.98,0],[5.2,2.6,2.4]].forEach(([x,z,r],i)=>item('bch'+i,'Bentwood chair','floor',x,0,z,r,rail(BROWN),{proto:'railB'}));
item('bpen','Hanging bulb lamp','ceil',6,H,1.6,0,()=>{cyl(.06,.06,.02,BRASS,0,-.02);rod([0,-.02,0],[0,-1.35,0],.005,IRON);lathe([[.02,.05],[.16,0],[.165,-.005]],BRASS,0,-1.42);ball(.04,BULB,0,-1.45)},{light:[-1.6,1.1,4.5]});
pic('bpr','Print in a gilt frame','printl',.5,.44,7.895,2.05,1.6,Rw,picture,GOLD);item('bcab','Small oak cabinet','floor',7.65,0,.7,Rw,()=>drawerChest(.5,.4,.95,PINE));
// small back rooms (only glimpsed in the photos)
item('cnt','Counter','floor',1.1,0,-2.4,0,()=>{blob(1.3,.5);box(1.3,.95,.5,DARK);box(1.36,.04,.55,WOOD,0,.95)});pic('cntp','Small print','ovalc',.35,.48,1.1,2,-2.755,0);
item('bbch','Bentwood chair','floor',3.4,0,-1.4,0,hoop(BLACK),{proto:'hoopK'});
// banquet layout
{const L=[[1.55,'t0'],[3.35,'t1'],[5.15,'t2']];
 L.forEach(([z,id],i)=>{item(id,'Banquet table','floor',2.35,0,z+1.05,0,()=>table(.95,1.79,.76,i<2?DARK:WOOD),{set:'a'});
  item(id+'w','White runner','top',0,.761,-.5,0,()=>{box(.97,.005,.42,CLOTH);for(const s of[-1,1])box(.005,.2,.42,CLOTH,s*.485,-.195)},{set:'a',on:id});
  item(id+'r','Damask runner','top',0,.761,.32,0,()=>{box(.98,.006,.4,DAMASK);for(const s of[-1,1])box(.006,.34,.4,DAMASK,s*.49,-.334)},{set:'a',on:id});
  for(const s of[-1,1])for(const k of[-1,0,1]){const n=id+(s>0?'r':'l')+(k+1);item('p'+n,'Place setting','top',s*.31,.768,k*.57,s*PI/2,setting(i===2?1:0),{set:'a',on:id,proto:i===2?'set1':'set0'});
   item('c'+n,'Bentwood chair','floor',2.35+s*.68,0,z+1.05+k*.57,-s*PI/2,s<0?hoop(BLACK):rail(BROWN),{set:'a',proto:s<0?'hoopK':'railB'})}
  item(id+'c',i===1?'Fruit bowl':'Silver candelabra','top',0,.768,.05,0,i===1?()=>{lathe([[.05,0],[.03,.03],[.09,.08],[.1,.14],[.09,.14],[0,.06]],WHITE);for(let j=0;j<4;j++)ball(.036,M('#9c1f24',.35),Math.cos(j*1.6)*.045,.15+(j===3?.03:0),Math.sin(j*1.6)*.045)}:candel,{set:'a',on:id});
  item(id+'f','Carved finial','top',0,.768,i===1?-.42:.52,0,()=>{lathe([[.045,0],[.05,.02],[.02,.05],[.025,.12],[.014,.16],[.03,.2]],BLACK);for(let r=0;r<4;r++)for(let k=0;k<7;k++){const a=(k+r*.5)*.9;const o=ball(.02,Wd('#5a6b3e',.4),Math.cos(a)*(.028-r*.005),.215+r*.022,Math.sin(a)*(.028-r*.005),.5,1,.8);o.rotation.y=-a}},{set:'a',on:id,proto:'fin'});
  if(i<2)item(id+'t','Silver sugar pot','top',.0,.768,i?.62:-.3,0,()=>{lathe([[.035,0],[.03,.012],[.05,.04],[.055,.075],[.04,.1],[.042,.105],[.02,.125],[.008,.14],[0,.15]],SILVER,0,0,0,28);for(const s of[-1,1])ring(.024,.004,SILVER,s*.062,.07,0)},{set:'a',on:id,proto:'pot'})})}
// small tables layout
item('s1','Dark table','floor',1.65,0,9.75,.1,()=>{table(1,.75,.76,BLACK)},{set:'b'});item('s1r','Damask runner','top',0,.761,0,0,()=>{box(.4,.006,.77,DAMASK);for(const s of[-1,1])box(.4,.3,.006,DAMASK,0,-.294,s*.386)},{on:'s1',set:'b'});item('s1a','Place setting','top',0,.768,.21,0,setting(),{on:'s1',set:'b',proto:'set0'});item('s1b','Place setting','top',0,.768,-.21,PI,setting(),{on:'s1',set:'b',proto:'set0'});item('s1c','Pewter candlestick','top',-.36,.76,0,0,stick(.27,IRON),{on:'s1',set:'b'});
[[1.7,10.4,PI],[1.6,9.1,0]].forEach(([x,z,r],i)=>item('s1h'+i,'Bentwood chair','floor',x,0,z,r,rail(BROWN),{set:'b',proto:'railB'}));
item('s2','Pine farmhouse table','floor',2.45,0,7.75,0,()=>table(1.35,.85,.78,PINE),{set:'b'});item('s2r','Gold and red runner','top',-.2,.781,0,0,()=>{box(.42,.006,.87,DAMASK2);for(const s of[-1,1])box(.42,.4,.006,DAMASK2,0,-.394,s*.436)},{on:'s2',set:'b'});item('s2a','Place setting','top',-.2,.788,.24,0,setting(),{on:'s2',set:'b',proto:'set0'});item('s2b','Place setting','top',-.2,.788,-.24,PI,setting(),{on:'s2',set:'b',proto:'set0'});item('s2c','Soda siphon','top',.4,.78,.1,0,siphon,{on:'s2',set:'b'});
[[2.25,8.45,PI],[2.25,7.05,0]].forEach(([x,z,r],i)=>item('s2h'+i,'Bentwood chair','floor',x,0,z,r,rail(BROWN),{set:'b',proto:'railB'}));
item('s3','Round marble table','floor',1.75,0,4.9,0,()=>{blob(.9,.9);cyl(.44,.44,.03,MARBLE,0,.75,0,40);cyl(.47,.45,.07,DARK,0,.68,0,40);for(let i=0;i<4;i++){const a=i*PI/2+.78,c=Math.cos(a),s=Math.sin(a);tube([[c*.36,.7,s*.36],[c*.42,.5,s*.42],[c*.3,.2,s*.3],[c*.38,.02,s*.38]],.028,DARK)}},{set:'b'});
item('trike','Antique tricycle','top',0,.785,0,.7,()=>{const w=(x,z,r)=>{ring(r,.012,BLACK,x,r+.012,z,0,0);for(let i=0;i<5;i++)rod([x-Math.cos(i*.63)*r,r+.012-Math.sin(i*.63)*r,z],[x+Math.cos(i*.63)*r,r+.012+Math.sin(i*.63)*r,z],.002,SILVER)};w(.26,0,.14);w(-.2,.17,.1);w(-.2,-.17,.1);rod([-.2,.112,-.17],[-.2,.112,.17],.008,IRON);tube([[-.2,.112,0],[-.05,.22,0],[.17,.3,0]],.012,IRON);rod([.26,.152,.02],[.17,.42,0],.01,IRON);tube([[.12,.43,.15],[.18,.44,.05],[.18,.44,-.05],[.12,.43,-.15]],.009,IRON);box(.16,.02,.09,BROWN,-.1,.29)},{on:'s3',set:'b'});
item('s4','Table with white cloth','floor',2.2,0,1.75,0,()=>{table(1.15,.8,.76,BROWN);box(1.18,.008,.83,CLOTH,0,.76);for(const s of[-1,1]){box(1.18,.27,.008,CLOTH,0,.495,s*.415);box(.008,.27,.83,CLOTH,s*.59,.495,0)}},{set:'b'});item('s4a','Place setting','top',0,.77,.22,0,setting(),{on:'s4',set:'b',proto:'set0'});item('s4b','Wine bottle','top',.3,.77,0,0,wineB,{on:'s4',set:'b'});item('s4h','Black chair with striped back','floor',2.2,0,2.5,PI,()=>{hoop(BLACK)();const b=box(.26,.32,.02,STRIPE,0,.52,-.19);b.rotation.x=-.1},{set:'b'});
LEAVES.map.repeat.set(2.5,1.3);

/* ---------- things people can add from the Build menu ---------- */
const skin=(u0,u1,h,t)=>{const w=u1-u0,x=(u0+u1)/2;if(w<.03)return;for(const s of[-1,1]){box(w,.1,.016,TILEB,x,0,s*(t/2+.008));if(h>2)box(w,.07,.03,TRIM,x,1.27,s*(t/2+.015))}};
const WT=.12;
/* w = length, h = height, d = depth, c = colour; lim holds the slider limits */
const parts={
 wall:{name:'New wall',w:2,h:H,c:'#a94e2e',lim:{w:[.3,11],h:[.4,H]},build:p=>{box(p.w,p.h,WT,plain(p.c));skin(-p.w/2,p.w/2,p.h,WT)},solid:p=>[[-p.w/2,p.w/2]]},
 doorway:{name:'Wall with doorway',w:2.4,h:H,c:'#a94e2e',lim:{w:[1.2,11],h:[2.3,H]},build:p=>{const s=(p.w-.95)/2;for(const q of[-1,1]){box(s,p.h,WT,plain(p.c),q*(p.w-s)/2);skin(q<0?-p.w/2:.475,q<0?-.475:p.w/2,p.h,WT);box(.07,2.15,WT+.05,TRIM,q*.475)}box(.95,p.h-2.15,WT,plain(p.c),0,2.15);box(1.1,.08,WT+.06,TRIM,0,2.13)},solid:p=>[[-p.w/2,-.475],[.475,p.w/2]]},
 window:{name:'Wall with window',w:2.4,h:H,c:'#a94e2e',lim:{w:[1.6,11],h:[2.4,H]},build:p=>{const s=(p.w-1.3)/2;for(const q of[-1,1])box(s,p.h,WT,plain(p.c),q*(p.w-s)/2);box(1.3,.85,WT,plain(p.c));box(1.3,p.h-2.25,WT,plain(p.c),0,2.25);for(const s of[-1,1])box(p.w,.1,.016,TILEB,0,0,s*(WT/2+.008));for(const x of[-.63,0,.63])box(.05,1.4,.08,WHITE,x,.85);for(const y of[.85,1.52,2.2])box(1.3,.05,.08,WHITE,0,y);box(1.24,1.36,.01,GLASS,0,.87);box(1.45,.05,.2,TRIM,0,.82)},solid:p=>[[-p.w/2,p.w/2]]},
 pillar:{name:'Pillar',w:.3,h:H,c:'#a94e2e',lim:{w:[.12,1.2],h:[.4,H]},build:p=>{box(p.w,p.h,p.w,plain(p.c));box(p.w+.06,.1,p.w+.06,TILEB);if(p.h>2)box(p.w+.12,.12,p.w+.12,CROWN,0,p.h-.12)},solid:p=>[[-p.w/2,p.w/2]]},
 door:{name:'Door',w:.9,h:2.1,c:'#5a3a28',lim:{w:[.6,1.4],h:[1.8,2.6]},build:p=>{const m=plain(p.c);box(p.w,p.h,.045,m,p.w/2);for(const y of[.15,p.h*.52])for(const s of[-1,1])box(p.w-.3,p.h*.38,.012,m,p.w/2,y,s*.028);for(const s of[-1,1])ball(.028,BRASS,p.w-.08,1.02,s*.05)}},
 floor:{name:'Extra room floor',w:3,d:3,lim:{w:[.5,10],d:[.5,10]},build:p=>{const g=new T.PlaneGeometry(p.w,p.d),q=g.attributes.position,u=g.attributes.uv;for(let i=0;i<4;i++){const x=q.getX(i),z=-q.getY(i);u.setXY(i,(x+z)/Math.SQRT2/.5,(x-z)/Math.SQRT2/.5)}put(g,FLOOR,0,.002,0,-PI/2);put(new T.PlaneGeometry(p.w,p.d),CEIL,0,H-.004,0,PI/2)}},
 rug:{name:'Rug',w:2,d:1.4,c:'#7a1f2b',lim:{w:[.5,5],d:[.5,5]},build:p=>{box(p.w,.012,p.d,Fb('#e2cfa4'));box(p.w-.12,.014,p.d-.12,Fb(p.c));box(p.w-.3,.016,p.d-.3,Fb('#e2cfa4'));box(p.w-.34,.018,p.d-.34,Fb(p.c))}},
 table:{name:'Table',w:1.4,d:.8,c:'#80563a',lim:{w:[.5,4],d:[.4,2]},build:p=>table(p.w,p.d,.76,Wd(p.c,.45))},
 round:{name:'Round table',w:.9,c:'#3d251a',lim:{w:[.4,2]},build:p=>{const m=Wd(p.c,.4),r=p.w/2;blob(p.w,p.w);cyl(r,r,.035,m,0,.725,0,40);lathe([[.24,0],[.25,.03],[.07,.09],[.05,.3],[.08,.45],[.05,.7],[.16,.725]],m)}},
 chair:{name:'Chair',c:'#3a1f14',build:p=>rail(Wd(p.c,.35))()},
 sofa:{name:'Sofa',w:1.8,c:'#54653f',lim:{w:[.8,3.2]},build:p=>{const m=Fb(p.c),w=p.w;blob(w,.85);for(const x of[-1,1])for(const z of[-.32,.32])box(.05,.1,.05,DARK,x*(w/2-.08),0,z);box(w,.24,.82,m,0,.1);box(w,.5,.2,m,0,.34,-.31);for(const s of[-1,1])box(.16,.28,.82,m,s*(w/2-.08),.34);const n=Math.max(1,Math.round((w-.32)/.7)),k=(w-.34)/n;for(let i=0;i<n;i++)box(k-.02,.13,.6,m,-(w-.34)/2+k*(i+.5),.34,.1)}},
 bed:{name:'Bed',w:1.6,c:'#c9b79a',lim:{w:[.8,2.2]},build:p=>{blob(p.w,2.1);box(p.w+.06,.28,2.06,WOOD);box(p.w+.06,1,.06,WOOD,0,0,-1.03);box(p.w,.22,2,CLOTH,0,.28);box(p.w+.04,.06,1.35,Fb(p.c),0,.47,.34);const n=p.w>1.2?2:1;for(let i=0;i<n;i++)ball(.3,CLOTH,(i-(n-1)/2)*p.w/2,.55,-.72,1,.28,.6)}},
 shelf:{name:'Shelf',w:1,h:2,c:'#80563a',lim:{w:[.4,3],h:[.5,3]},build:p=>{const m=Wd(p.c,.5);blob(p.w,.35);for(const s of[-1,1])box(.03,p.h,.32,m,s*(p.w/2-.015));box(p.w,p.h,.015,m,0,0,-.15);const n=Math.max(1,Math.round(p.h/.38));for(let i=0;i<=n;i++)box(p.w-.04,.03,.32,m,0,i*(p.h-.03)/n)}},
 lamp:{name:'Floor lamp',c:'#a88742',build:p=>{blob(.4,.4);cyl(.14,.15,.025,M(p.c,.4,.6));cyl(.012,.012,1.4,M(p.c,.4,.6));lampShade(1.38,.13,.2,.26)}},
 plant:{name:'Plant',c:'#a65f3d',build:p=>{blob(.5,.5);lathe([[.13,0],[.18,.3],[.2,.3],[.2,.35],[.17,.35],[.16,.31],[0,.31]],plain(p.c));const g=[M('#3f6b35',.7),M('#557f3d',.7)];for(let i=0;i<16;i++){const a=i*2.4,r=.12+.02*i,y=.65+(i%5)*.14;tube([[0,.3,0],[Math.cos(a)*r*.5,y*.8,Math.sin(a)*r*.5],[Math.cos(a)*r,y,Math.sin(a)*r]],.006,g[1],6);const o=ball(.1,g[i%2],Math.cos(a)*r,y,Math.sin(a)*r,1,.12,.55);o.rotation.y=-a;o.rotation.z=-.4}}},
 arm:{name:'Armchair',c:'#7a3b2c',build:p=>{const m=Fb(p.c);blob(.85,.85);for(const x of[-.32,.32])for(const z of[-.3,.3])box(.05,.14,.05,DARK,x,0,z);box(.8,.22,.78,m,0,.14);box(.8,.58,.18,m,0,.34,-.3);for(const s of[-1,1])box(.15,.28,.78,m,s*.325,.34);box(.5,.14,.58,m,0,.35,.08)}},
 stool:{name:'Stool',c:'#80563a',build:p=>{const m=Wd(p.c,.45);blob(.4,.4);cyl(.17,.17,.035,m,0,.44,0,28);for(let i=0;i<4;i++){const a=i*PI/2+.78;rod([Math.cos(a)*.18,0,Math.sin(a)*.18],[Math.cos(a)*.11,.45,Math.sin(a)*.11],.015,m)}ring(.155,.008,m,0,.16,0,PI/2)}},
 pew:{name:'Bench',w:1.4,c:'#80563a',lim:{w:[.6,3]},build:p=>{const m=Wd(p.c,.5);blob(p.w,.4);box(p.w,.045,.36,m,0,.42);for(const s of[-1,1])box(.05,.42,.3,m,s*(p.w/2-.12));box(p.w-.24,.06,.04,m,0,.2)}},
 coffee:{name:'Coffee table',w:1.1,d:.6,c:'#54321f',lim:{w:[.5,1.8],d:[.4,1.1]},build:p=>{const m=Wd(p.c,.35);blob(p.w,p.d);box(p.w,.04,p.d,m,0,.38);box(p.w-.14,.02,p.d-.14,m,0,.14);for(const x of[-1,1])for(const z of[-1,1])box(.05,.38,.05,m,x*(p.w/2-.05),0,z*(p.d/2-.05))}},
 deskn:{name:'Desk',w:1.4,d:.7,c:'#80563a',lim:{w:[.8,2.4],d:[.5,1]},build:p=>{const m=Wd(p.c,.42);blob(p.w,p.d);box(p.w,.04,p.d,m,0,.72);for(const s of[-1,1]){box(.36,.6,p.d-.08,m,s*(p.w/2-.2),.1);box(.38,.1,p.d-.12,DARK,s*(p.w/2-.2));for(let i=0;i<3;i++){box(.31,.17,.014,m,s*(p.w/2-.2),.13+i*.19,p.d/2-.035);box(.08,.014,.02,BRASS,s*(p.w/2-.2),.21+i*.19,p.d/2-.02)}}}},
 side2:{name:'Sideboard',w:1.3,h:.9,c:'#8a5c3c',lim:{w:[.45,2.4],h:[.7,1.3]},build:p=>drawerChest(p.w,.46,p.h,Wd(p.c,.45))},
 ward:{name:'Wardrobe',w:1.2,h:2.1,c:'#6b442c',lim:{w:[.6,2.6],h:[1.6,2.7]},build:p=>{const m=Wd(p.c,.42),n=Math.max(1,Math.round(p.w/.6)),k=p.w/n;blob(p.w,.6);box(p.w,p.h-.1,.56,m,0,.06);box(p.w-.06,.06,.5,DARK);box(p.w+.08,.07,.62,m,0,p.h-.07);for(let i=0;i<n;i++){const x=-p.w/2+k*(i+.5);box(k-.03,p.h-.22,.02,m,x,.1,.285);box(k-.17,p.h*.45,.02,m,x,p.h*.46,.297);box(k-.17,p.h*.28,.02,m,x,.18,.297);ball(.014,BRASS,x+(i%2?-1:1)*(k/2-.06),p.h*.44,.31)}}},
 full:{name:'Full bookcase',w:1.2,h:2.1,c:'#2a2320',lim:{w:[.5,3],h:[.8,2.8]},build:p=>{const m=Wd(p.c,.4);blob(p.w,.35);for(const s of[-1,1])box(.035,p.h,.34,m,s*(p.w/2-.017));box(p.w,p.h,.02,m,0,0,-.16);box(p.w+.06,.05,.38,m,0,p.h-.02);const n=Math.max(1,Math.round(p.h/.36)),q=(p.h-.05)/n;for(let i=0;i<n;i++){box(p.w-.05,.025,.33,m,0,i*q+.04);let x=-p.w/2+.045;while(x<p.w/2-.09){const w=rr(.022,.05);if(rnd()>.1)volume(w,Math.min(q-.07,rr(.19,.29)),.19,['#7a1f26','#4a2420','#33506a','#8a6a35','#2f4a38','#c7ae7c'][Math.floor(rnd()*6)],x+w/2,i*q+.066,.03);x+=w}}}},
 tv:{name:'Television',w:1.2,lim:{w:[.6,2]},build:p=>{const k=p.w*.5625;blob(p.w,.35);box(p.w+.3,.42,.4,DARK);box(p.w,k,.035,M('#0b0b0d',.25),0,.5);box(p.w-.02,k-.02,.036,M('#10131a',.04),0,.51,.002);box(.3,.08,.16,IRON,0,.42)}},
 kit:{name:'Kitchen unit',w:1.8,c:'#54653f',lim:{w:[.5,5]},build:p=>{const m=M(p.c,.45),n=Math.max(1,Math.round(p.w/.6)),k=p.w/n;blob(p.w,.6);box(p.w,.78,.56,m,0,.1);box(p.w,.1,.5,TILEB);box(p.w+.02,.04,.63,MARBLE,0,.88);for(let i=0;i<n;i++){const x=-p.w/2+k*(i+.5);box(k-.02,.74,.02,m,x,.12,.285);box(k-.14,.58,.012,m,x,.2,.297);box(.12,.012,.025,BRASS,x,.8,.305)}}},
 sink:{name:'Sink unit',c:'#e9e2d2',build:p=>{const m=M(p.c,.45);blob(.8,.6);box(.8,.78,.56,m,0,.1);box(.8,.1,.5,TILEB);for(const s of[-1,1]){box(.38,.74,.02,m,s*.2,.12,.285);box(.012,.12,.025,BRASS,s*.05,.55,.3)}for(const[w,d,x,z]of[[.82,.09,0,.27],[.82,.12,0,-.255],[.13,.5,-.345,0],[.13,.5,.345,0]])box(w,.04,d,MARBLE,x,.88,z);box(.56,.02,.42,SILVER,0,.74);for(const s of[-1,1]){box(.01,.16,.42,SILVER,s*.278,.74);box(.56,.16,.01,SILVER,0,.74,s*.2)}tube([[0,.92,-.25],[0,1.18,-.25],[0,1.24,-.17],[0,1.17,-.08]],.012,BRASS)}},
 stove:{name:'Stove',c:'#e9e2d2',build:p=>{const m=M(p.c,.3);blob(.6,.6);box(.6,.86,.58,m,0,.03);box(.6,.02,.6,IRON,0,.89);for(const x of[-.14,.14])for(const z of[-.14,.14]){ring(.075,.008,TILEB,x,.92,z,PI/2);cyl(.035,.04,.012,TILEB,x,.91,z)}box(.5,.42,.015,TILEB,0,.2,.295);box(.44,.02,.03,SILVER,0,.66,.31);for(let i=0;i<5;i++){const o=cyl(.02,.022,.025,BRASS,-.2+i*.1,.77,.3);o.rotation.x=PI/2}}},
 fridge:{name:'Fridge',c:'#e9e2d2',build:p=>{const m=M(p.c,.25);blob(.65,.65);box(.62,1.75,.6,m,0,.03);box(.6,.5,.04,m,0,1.25,.31);box(.6,1.18,.04,m,0,.05,.31);for(const[y,k]of[[1.32,.2],[.85,.3]])box(.02,k,.035,SILVER,-.25,y,.35)}},
 tub:{name:'Bathtub',build:()=>{blob(1.6,.75);const o=[[.0,.1],[.55,.1],[.68,.2],[.74,.5],[.8,.56],[.78,.58],[.71,.55],[.64,.24],[.5,.17],[0,.17]];const l=lathe(o,WHITE,0,.04,0,48);l.scale.z=.48;for(const x of[-.45,.45])for(const z of[-.2,.2])tube([[x,.18,z],[x*1.15,.1,z*1.2],[x*1.1,.0,z*1.25]],.022,BRASS);tube([[.72,.0,0],[.72,.7,0],[.66,.76,0],[.58,.72,0]],.013,BRASS)}},
 wc:{name:'Toilet',build:()=>{blob(.4,.65);const l=lathe([[.12,0],[.11,.1],[.13,.2],[.19,.36],[.2,.4],[.15,.4],[.1,.25],[0,.22]],WHITE,0,0,.08,30);l.scale.z=1.25;const r=ring(.17,.02,WOOD,0,.41,.08,PI/2);r.scale.y=1.25;box(.4,.36,.17,WHITE,0,.42,-.25);box(.42,.03,.19,WHITE,0,.78,-.25);box(.2,.42,.2,WHITE,0,0,-.2)}},
 basin:{name:'Washbasin',build:()=>{blob(.5,.45);lathe([[.12,0],[.09,.05],[.07,.4],[.1,.72]],WHITE);const l=lathe([[.08,.7],[.22,.78],[.28,.88],[.26,.88],[.18,.8],[0,.77]],WHITE,0,0,0,34);l.scale.z=.8;tube([[0,.87,-.18],[0,1,-.18],[0,1.02,-.1],[0,.98,-.06]],.01,BRASS)}},
 fire:{name:'Fireplace',w:1.4,c:'#cbc3b2',lim:{w:[1,2.2]},build:p=>{const m=plain(p.c),w=p.w;blob(w,.4);for(const s of[-1,1]){box(.24,1,.32,m,s*(w/2-.12));box(.28,.08,.36,m,s*(w/2-.12));box(.14,.7,.02,m,s*(w/2-.12),.16,.16)}box(w,.22,.32,m,0,.9);box(w+.14,.06,.42,m,0,1.12);box(w-.44,.92,.05,TILEB,0,0,-.13);for(let i=0;i<4;i++){const l=cyl(.045,.045,.5,BROWN,0,.03+(i>2?.08:0),-.02+(i%3-1)*.07);l.rotation.z=PI/2;l.rotation.y=(i-1)*.15}for(let i=0;i<7;i++)ball(.05,glow(i%2?'#ff9a2a':'#ff5a14'),-.18+i*.06,.17+(i%3)*.05,0,.55,1.9,.4)}},
 piano:{name:'Upright piano',c:'#221c1a',build:p=>{const m=Wd(p.c,.15);blob(1.5,.65);box(1.5,1.2,.32,m,0,0,-.15);box(1.54,.04,.38,m,0,1.2,-.14);box(1.5,.1,.34,m,0,.6,.16);box(1.34,.02,.15,WHITE,0,.7,.22);for(let i=0;i<36;i++)if(![2,6].includes(i%7))box(.012,.012,.09,TILEB,-.64+i*.0362,.72,.19);for(const s of[-1,1])box(.07,.6,.07,m,s*.7,0,.28);box(.6,.22,.02,m,0,.82,.02)}},
 cstand:{name:'Coat stand',c:'#3d251a',build:p=>{const m=Wd(p.c,.35);blob(.5,.5);lathe([[.03,.1],[.022,.5],[.026,1],[.018,1.7],[.03,1.76],[0,1.82]],m);for(let i=0;i<4;i++){const a=i*PI/2,c=Math.cos(a),s=Math.sin(a);tube([[0,.3,0],[c*.14,.2,s*.14],[c*.24,.02,s*.24]],.015,m);tube([[0,1.6,0],[c*.12,1.58,s*.12],[c*.19,1.72,s*.19]],.011,m)}}},
 pend:{name:'Hanging lamp',kind:'ceil',c:'#2f4a38',build:p=>{cyl(.05,.05,.02,BRASS,0,-.02);rod([0,-.02,0],[0,-.95,0],.004,TILEB);const l=lathe([[.03,.2],[.07,.17],[.2,0]],special('sh'+p.c,p.c,{roughness:.3,side:2},.4),0,-1.15);ball(.045,BULB,0,-1.09)}},
 tlamp:{name:'Table lamp',kind:'top',c:'#b8954a',build:p=>{lathe([[.07,0],[.07,.012],[.03,.03],[.05,.1],[.06,.16],[.03,.24],[.012,.27],[.012,.32]],M(p.c,.35,.5));lampShade(.31,.08,.15,.19)}},
 vase:{name:'Vase with flowers',kind:'top',c:'#3f6677',build:p=>{lathe([[.045,0],[.07,.05],[.075,.12],[.035,.2],[.045,.24],[.038,.24],[.03,.2]],M(p.c,.15));for(let i=0;i<11;i++){const a=i*2.4,r=.03+i*.012,y=.4+(i%4)*.045;tube([[0,.2,0],[Math.cos(a)*r*.6,.32,Math.sin(a)*r*.6],[Math.cos(a)*r,y,Math.sin(a)*r]],.003,M('#4c7a3a',.7),6);for(let k=0;k<6;k++)ball(.018,Fb(['#d6455a','#f0d9d0','#e0a23a'][i%3]),Math.cos(a)*r+Math.cos(k)*.016,y+(k%2)*.008,Math.sin(a)*r+Math.sin(k)*.016,1,.6,1)}}},
 candle:{name:'Silver candelabra',kind:'top',build:()=>{candel();for(let i=0;i<5;i++){const a=(i-1)*PI/2+.4,x=i?Math.cos(a)*.16:0,z=i?Math.sin(a)*.16:0,y=i?.385:.465;cyl(.009,.01,.14,CLOTH,x,y-.01,z);ball(.008,BULB,x,y+.145,z,.8,1.9,.8)}}},
 curt:{name:'Curtains',w:1.6,h:2.4,c:'#7a1f2b',lim:{w:[.6,5],h:[1,3]},kind:'wall',build:p=>{const y=p.h/2;rod([-p.w/2-.1,y,.09],[p.w/2+.1,y,.09],.013,BRASS);for(const s of[-1,1]){ball(.028,BRASS,s*(p.w/2+.12),y,.09);const m=special('cu'+p.c,p.c,{bumpMap:weaveT,bumpScale:.002,roughness:.9,side:2},.05);cloth(p.w*.34,p.h,m,s*p.w*.34,y,.09,5)}}},
 stairs:{name:'Stairs',w:.9,c:'#9a6a48',lim:{w:[.6,2]},build:p=>{const m=Wd(p.c,.45),n=17;for(let i=0;i<n;i++){box(p.w,.035,.29,m,0,(i+1)*H/n-.035,-i*.25);box(p.w-.04,H/n-.03,.02,WHITE,0,i*H/n,.12-i*.25)}for(const s of[-1,1]){rod([s*p.w/2,.9,.05],[s*p.w/2,H+.9,-(n-1)*.25],.022,m);for(let i=0;i<n;i+=2)rod([s*p.w/2,(i+1)*H/n,-i*.25],[s*p.w/2,(i+1)*H/n+.75,-i*.25],.01,IRON)}}},
 mirror:{name:'Mirror',kind:'wall',w:.6,h:.9,c:'#b98a3a',lim:{w:[.2,2.5],h:[.2,2.5]},build:p=>{box(p.w+.08,p.h+.08,.03,M(p.c,.35,.7),0,-p.h/2-.04,.015);box(p.w,p.h,.006,MIRROR,0,-p.h/2,.032)}}
};
const floors={check:floorTex};
const plankT=draw(512,512,(g,w)=>{for(let r=0;r<4;r++)for(let k=0;k<2;k++){g.fillStyle=`hsl(${rr(24,30)},${rr(38,48)}%,${rr(34,44)}%)`;g.fillRect(k*256+(r%2)*128-128,r*128,256,128);if(k)g.fillRect(k*256+(r%2)*128,r*128,256,128);for(let i=0;i<14;i++){g.fillStyle='rgba(60,30,12,.13)';g.fillRect(0,r*128+rr(4,122),w,rr(1,3))}g.fillStyle='#3a2212';g.fillRect(0,r*128,w,3);g.fillRect(k*256+(r%2)*128,r*128,3,128)}});
const tileT=(a,b)=>draw(256,256,(g,w)=>{g.fillStyle=b;g.fillRect(0,0,w,w);for(let i=0;i<4;i++){g.fillStyle=a[i%a.length];g.fillRect((i%2)*128+3,(i>>1)*128+3,122,122)}});
Object.assign(floors,{wood:plankT,clay:tileT(['#b0603c','#a85735','#b96a45','#ab5c3a'],'#d2b79a'),pale:tileT(['#dcd6c8','#d6cfc0','#e0dacd','#d9d2c4'],'#b5ad9d')});
for(const k of['wood','clay','pale']){floors[k].rotation=PI/4;floors[k].repeat.set(k==='wood'?.55:.8,k==='wood'?.55:.8)}

/* pictured menu: what is in each tab. Entries starting with @ are copies of things already in the house */
const menu={Walls:['wall','doorway','window','pillar','door','floor','stairs','curt'],Seats:['chair','stool','pew','arm','sofa','@tall0','@bench','@ct0l1','@lchair','@wben'],Tables:['table','round','coffee','deskn','@t0','@s2','@s3','@console','@desk'],Storage:['shelf','full','side2','ward','cstand','@dress','@sb','@bk','@vit'],Lights:['lamp','tlamp','pend','candle','@chand','@pend','@c1','@obel','@goose'],Decor:['rug','plant','vase','mirror','fire','piano','tv','@trike','@demi','@col','@gm','@miro','@tri','@cone'],Kitchen:['kit','sink','stove','fridge'],Bath:['tub','basin','wc'],Bed:['bed']};

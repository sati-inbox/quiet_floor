'use strict';
const T=THREE,$=id=>document.getElementById(id),CS=2,WH=3.2,rnd=Math.random,V3=T.Vector3;
const coarse=matchMedia('(pointer:coarse)').matches,HQ=!coarse||/hq=1/.test(location.search);
/* ---------- levels: # wall(row0=window) . wood m marble r rug g glass T table P start S safe E elevator ---------- */
const LEVELS=[
{m:["##################","#P..mm#.....rr..S#","#...mm#.....rr...#","#..rr........g...#","#......#.......E.#","##################"],w:[[9,2],[15,3],[9,4],[3,3]],sp:1.7},
{m:["####################","#P..#...mm...#....S#","#...#...mm...#.rr..#","#.rr............g..#","#...######.####.####","#...#..g...........#","#.T.#..........#..E#","####################"],w:[[9,2],[15,3],[9,5],[17,5],[2,3]],sp:2},
{m:["######################","#P..#....mm....#....S#","#...#....mm....#.rr..#","#.g...g.......g.....g#","#.###.######.#####.###","#...#...g.......#...E#","#...#..........#.....#","######################"],w:[[10,2],[17,3],[3,3],[11,5],[18,5],[3,6],[10,6]],sp:2.3}];
let grid,GW,GH,lv=0,state='menu',hasCard=false,LG=null,coins=6,msgT=0,lvlN=0,crack=0,tick=0;
const ch=(i,j)=>(j<0||i<0||j>=GH||i>=GW)?'#':grid[j][i];
const solid=c=>c==='#'||c==='T'||c==='B';
const blocked=(x,z,r)=>[[-r,-r],[r,-r],[-r,r],[r,r]].some(([a,b])=>solid(ch(Math.floor((x+a)/CS),Math.floor((z+b)/CS))));
const cc=v=>(v+.5)*CS,ce=(x,z)=>[Math.floor(x/CS),Math.floor(z/CS)];
function bfs(a,b){const k=p=>p[0]+','+p[1],q=[a],prev={};prev[k(a)]=null;
 while(q.length){const c=q.shift();if(c[0]==b[0]&&c[1]==b[1])break;
  for(const d of[[1,0],[-1,0],[0,1],[0,-1]]){const n=[c[0]+d[0],c[1]+d[1]];if(solid(ch(n[0],n[1]))||(k(n) in prev))continue;prev[k(n)]=c;q.push(n)}}
 const o=[];if(!(k(b) in prev))return o;let c=b;while(c&&!(c[0]==a[0]&&c[1]==a[1])){o.unshift(c);c=prev[k(c)]}return o}
/* ---------- renderer / scene ---------- */
const R=new T.WebGLRenderer({canvas:$('c'),antialias:!coarse,powerPreference:'high-performance'});
let finP=null,comp=null,fx=0,ssao=null,NOAO=[],fc=0,pr=Math.min(devicePixelRatio,2);R.setPixelRatio(pr);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.25;R.outputEncoding=T.sRGBEncoding;
const scene=new T.Scene();scene.background=new T.Color(0x04060b);scene.fog=new T.FogExp2(0x05070d,.04);
const cam=new T.PerspectiveCamera(72,1,.05,90);cam.rotation.order='YXZ';scene.add(cam);
const VM=new T.Group();cam.add(VM);{const sl=new T.MeshStandardMaterial({color:0x0b0b0e,roughness:.7}),sk=new T.MeshStandardMaterial({color:0x1a1210,roughness:.8});
 const a=new T.Mesh(new T.BoxGeometry(.09,.09,.5),sl);a.position.z=.1;VM.add(a);const h=new T.Mesh(new T.BoxGeometry(.1,.07,.14),sk);h.position.z=-.2;VM.add(h);
 VM.scr=new T.Mesh(new T.PlaneGeometry(.07,.045),new T.MeshBasicMaterial({color:0x40ff90}));VM.scr.position.set(0,.047,-.02);VM.scr.rotation.x=-Math.PI/2;VM.add(VM.scr);VM.position.set(-.26,-.24,-.45);VM.rotation.set(.1,.25,-.05)}
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();if(comp)comp.setSize(innerWidth*pr|0,innerHeight*pr|0)}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));if(window.visualViewport)visualViewport.addEventListener('resize',resize);resize();setTimeout(resize,400);
const hemi=new T.HemisphereLight(0x3a5080,0x150c06,.45);scene.add(hemi);
const moon=new T.DirectionalLight(0x8fb4ff,1.4);moon.castShadow=true;moon.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);
Object.assign(moon.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:70});moon.shadow.bias=-.0006;scene.add(moon,moon.target);
const PL=[0xffb35a,0x58d6ff,0xffb35a,0xff9a3a,0xffc27a].map(c=>{const l=new T.PointLight(c,1,15,2);scene.add(l);return l});
if(HQ)[PL[3],PL[4]].forEach(l=>{l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.bias=-.003;l.shadow.radius=3;l.shadow.camera.near=.3;l.shadow.camera.far=16});
/* ---------- procedural PBR textures ---------- */
const spk=(x,s,n,a,c)=>{for(let i=0;i<n;i++){x.fillStyle=`rgba(${c},${rnd()*a})`;x.fillRect(rnd()*s,rnd()*s,1+rnd()*2,1+rnd()*2)}};
const TX={
wood:[(x,s)=>{for(let i=0;i<6;i++){x.fillStyle=`hsl(24,45%,${20+rnd()*12}%)`;x.fillRect(i*s/6,0,s/6,s);x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=2;x.strokeRect(i*s/6,0,s/6,s);
 for(let k=0;k<16;k++){x.strokeStyle=`rgba(20,8,0,${rnd()*.3})`;x.lineWidth=1;x.beginPath();const p=i*s/6+rnd()*s/6;x.moveTo(p,0);x.lineTo(p+rnd()*4-2,s);x.stroke()}}},.4,0],
marble:[(x,s)=>{x.fillStyle='#8a8e99';x.fillRect(0,0,s,s);for(let i=0;i<14;i++){x.strokeStyle=`rgba(35,40,55,${.2+rnd()*.4})`;x.lineWidth=rnd()*2.2;x.beginPath();let px=rnd()*s,py=0;x.moveTo(px,py);for(let k=0;k<6;k++){px+=rnd()*60-30;py+=s/6;x.lineTo(px,py)}x.stroke()}spk(x,s,500,.15,'255,255,255')},.12,.1],
rug:[(x,s)=>{x.fillStyle='#4e0d1c';x.fillRect(0,0,s,s);spk(x,s,5000,.35,'0,0,0');spk(x,s,3000,.25,'200,80,90');x.strokeStyle='#c9a45a';x.lineWidth=6;x.strokeRect(14,14,s-28,s-28)},.97,0,1],
concrete:[(x,s)=>{x.fillStyle='#4b4e52';x.fillRect(0,0,s,s);for(let i=0;i<500;i++){x.fillStyle=`rgba(${rnd()<.5?'0,0,0':'200,200,200'},.06)`;x.beginPath();x.arc(rnd()*s,rnd()*s,rnd()*14,0,7);x.fill()}spk(x,s,1500,.4,'0,0,0')},.9,0],
metal:[(x,s)=>{x.fillStyle='#8a9097';x.fillRect(0,0,s,s);for(let i=0;i<400;i++){x.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*.15})`;x.fillRect(0,rnd()*s,s,1)}},.3,.9],
glass:[(x,s)=>{x.fillStyle='#16222e';x.fillRect(0,0,s,s);x.strokeStyle='rgba(215,235,255,.85)';for(let c=0;c<4;c++){const cx=rnd()*s,cy=rnd()*s;for(let r=0;r<12;r++){const a=r/12*6.28;let px=cx,py=cy;x.lineWidth=1+rnd();x.beginPath();x.moveTo(px,py);for(let k=0;k<5;k++){px+=Math.cos(a+rnd()-.5)*30;py+=Math.sin(a+rnd()-.5)*30;x.lineTo(px,py)}x.stroke()}}spk(x,s,300,.8,'255,255,255')},.08,.3,1]};
function mkMat(n){const[d,rough,met,bump]=TX[n],s=coarse?256:512,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');d(x,s);
 const px=x.getImageData(0,0,s,s).data,H=new Float32Array(s*s);for(let i=0;i<s*s;i++)H[i]=(px[i*4]*.3+px[i*4+1]*.59+px[i*4+2]*.11)/255;
 const mk=()=>{const q=document.createElement('canvas');q.width=q.height=s;return q},nc=mk(),rc=mk(),nx=nc.getContext('2d'),rx=rc.getContext('2d'),ni=nx.createImageData(s,s),ri=rx.createImageData(s,s);
 for(let y=0;y<s;y++)for(let i=0;i<s;i++){const o=(y*s+i)*4,dx=H[y*s+(i+1)%s]-H[y*s+(i+s-1)%s],dy=H[((y+1)%s)*s+i]-H[((y+s-1)%s)*s+i],k=3,l=Math.hypot(dx*k,dy*k,1);
  ni.data[o]=128+(-dx*k/l)*127;ni.data[o+1]=128+(dy*k/l)*127;ni.data[o+2]=128+(1/l)*127;ni.data[o+3]=255;
  const r=Math.min(1,rough*(.75+.5*H[y*s+i]))*255;ri.data[o]=ri.data[o+1]=ri.data[o+2]=r;ri.data[o+3]=255}
 nx.putImageData(ni,0,0);rx.putImageData(ri,0,0);
 const t=cv=>{const q=new T.CanvasTexture(cv);q.wrapS=q.wrapT=T.RepeatWrapping;q.anisotropy=4;return q};
 const map=t(c);map.encoding=T.sRGBEncoding;
 const m=new T.MeshStandardMaterial({map,roughnessMap:t(rc),roughness:1,metalness:met});
 if(bump){m.bumpMap=t(c);m.bumpScale=2}else{m.normalMap=t(nc);m.normalScale.set(1,1)}return m}
const M={};for(const k in TX)M[k]=mkMat(k);
const wetTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.fillStyle='rgba(120,160,200,.07)';x.fillRect(0,0,128,256);
 for(let i=0;i<70;i++){const px=rnd()*128,py=rnd()*200,l=10+rnd()*50;x.strokeStyle=`rgba(190,215,255,${.1+rnd()*.25})`;x.lineWidth=1+rnd()*1.5;x.beginPath();x.moveTo(px,py);x.lineTo(px+rnd()*3-1.5,py+l);x.stroke();x.fillStyle='rgba(220,235,255,.5)';x.beginPath();x.arc(px,py+l,1.5+rnd(),0,7);x.fill()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
const glassWin=new T.MeshStandardMaterial({color:0xb4cfe8,map:wetTex,transparent:true,roughness:.03,metalness:.9,depthWrite:false});
const tableGlass=new T.MeshStandardMaterial({color:0xaad0e8,transparent:true,opacity:.28,roughness:.02,metalness:.2});
/* ---------- skyline + rain ---------- */
let skyTex;
{const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#05070f');g.addColorStop(1,'#1a2036');x.fillStyle=g;x.fillRect(0,0,512,128);
 for(let i=0;i<70;i++){const w=8+rnd()*22,h=20+rnd()*90,bx=rnd()*512;x.fillStyle='#070a12';x.fillRect(bx,128-h,w,h);for(let k=0;k<h/5;k++){if(rnd()<.35){x.fillStyle=rnd()<.7?'#ffd78a':'#8fd0ff';x.fillRect(bx+2+rnd()*(w-4),128-h+rnd()*h,2,2)}}}
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;skyTex=t;const p=new T.Mesh(new T.PlaneGeometry(170,40),new T.MeshBasicMaterial({map:t,fog:false}));p.position.set(22,12,-42);scene.add(p)}
const RN=380,rg=new T.BufferGeometry(),rp=new Float32Array(RN*6);
for(let i=0;i<RN;i++){const x=rnd()*48-2,y=rnd()*14,z=1-rnd()*16;rp.set([x,y,z,x,y-.7,z],i*6)}
rg.setAttribute('position',new T.BufferAttribute(rp,3).setUsage(T.DynamicDrawUsage));
const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:0xa8c0e0,transparent:true,opacity:.35,fog:false}));rain.frustumCulled=false;scene.add(rain);
try{const pm=new T.PMREMGenerator(R),st=skyTex.clone();st.needsUpdate=true;st.mapping=T.EquirectangularReflectionMapping;scene.environment=pm.fromEquirectangular(st).texture;pm.dispose();
 for(const k in M)M[k].envMapIntensity=.5;tableGlass.envMapIntensity=1.4;glassWin.envMapIntensity=1.4}catch(e){}
/* ---------- audio ---------- */
let AC,master,wet,nb;
function initAudio(){if(AC){AC.resume();return}
 AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.9;const cp=AC.createDynamicsCompressor();master.connect(cp);cp.connect(AC.destination);
 nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;
 const len=AC.sampleRate*1.8|0,ib=AC.createBuffer(2,len,AC.sampleRate);for(let c=0;c<2;c++){const e=ib.getChannelData(c);for(let i=0;i<len;i++)e[i]=(rnd()*2-1)*Math.pow(1-i/len,3)}
 const cv=AC.createConvolver();cv.buffer=ib;wet=AC.createGain();wet.gain.value=.3;wet.connect(cv);cv.connect(master);
 const rs=AC.createBufferSource();rs.buffer=nb;rs.loop=true;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;const g=AC.createGain();g.gain.value=.05;rs.connect(hp);hp.connect(g);g.connect(master);rs.start();
 const o=AC.createOscillator();o.type='triangle';o.frequency.value=46;const og=AC.createGain();og.gain.value=.05;o.connect(og);og.connect(master);o.start()}
function out(n,pos){let t=master;if(pos){const p=AC.createPanner();p.panningModel='HRTF';p.refDistance=2;p.rolloffFactor=1.3;
 if(p.positionX){p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2]}else p.setPosition(...pos);p.connect(master);t=p}n.connect(t);n.connect(wet)}
function sfx(f,v,d,pos,q=1){if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource();s.buffer=nb;s.playbackRate.value=.8+rnd()*.4;const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;
 const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(g);out(g,pos);s.start(t,rnd());s.stop(t+d+.05)}
function tone(f,v,d,pos,type='sine'){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);out(g,pos);o.start(t);o.stop(t+d+.05)}
function listen(){if(!AC)return;const L=AC.listener,f=new V3(0,0,-1).applyQuaternion(cam.quaternion);
 if(L.positionX){L.positionX.value=cam.position.x;L.positionY.value=cam.position.y;L.positionZ.value=cam.position.z;L.forwardX.value=f.x;L.forwardY.value=f.y;L.forwardZ.value=f.z;L.upX.value=0;L.upY.value=1;L.upZ.value=0}
 else{L.setPosition(cam.position.x,cam.position.y,cam.position.z);L.setOrientation(f.x,f.y,f.z,0,1,0)}}
/* ---------- shockwave rings ---------- */
const rings=[];{const g=new T.RingGeometry(.93,1,48).rotateX(-Math.PI/2);for(let i=0;i<8;i++){const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x8fd0ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.life=0;m.visible=false;scene.add(m);rings.push(m)}}
function ring(x,z,r){const m=rings.find(q=>q.life<=0)||rings[0];m.life=m.max=.8;m.rad=Math.min(r,16)*.5;m.position.set(x,.06,z);m.visible=true}
/* ---------- player ---------- */
const P={x:0,z:0,yaw:Math.PI,pitch:0,eye:1.65,bob:0,lean:0,roll:0,dist:0,moving:false,breath:0};
const K={},J={x:0,z:0};let crT=false,spT=false,shiftK=false,leanK=0,tossCd=0,hbT=0;
const crouch=()=>crT,sprint=()=>(spT||shiftK)&&!crT&&P.moving;
function noise(x,z,rad){lvlN=Math.max(lvlN,rad);if(rad>=5)ring(x,z,rad);A.hear(x,z,rad)}
const ray=new T.Raycaster();let floors=[];
function footstep(){ray.set(new V3(P.x,1,P.z),new V3(0,-1,0));const h=ray.intersectObjects(floors)[0],s=h?h.object.userData.surf:'wood';
 const base={rug:2.5,wood:8,marble:10,glass:30}[s],m=crT?.4:sprint()?2:1,pr={rug:[300,.1,.12],wood:[800,.35,.14],marble:[2400,.45,.18],glass:[4500,.9,.3]}[s];
 noise(P.x,P.z,base*m);sfx(pr[0],pr[1]*m*(.6+rnd()*.4),pr[2],null);
 if(s==='glass'){sfx(7000,.7,.15);setTimeout(()=>sfx(3000,.6,.25),70);say('GLASS!')}}
/* ---------- coins ---------- */
let coin=null;const coinMesh=new T.Mesh(new T.CylinderGeometry(.05,.05,.015,12),new T.MeshStandardMaterial({color:0xd9b24a,metalness:1,roughness:.25,emissive:0x221400}));coinMesh.castShadow=true;coinMesh.visible=false;scene.add(coinMesh);
function toss(){if(state!=='play'||coins<=0||tossCd>0||coin)return;coins--;tossCd=.4;const f=new V3(0,0,-1).applyQuaternion(cam.quaternion);
 coin={p:cam.position.clone().addScaledVector(f,.4),v:f.multiplyScalar(10).add(new V3(0,2.5,0)),t:0};coinMesh.visible=true;sfx(1500,.08,.08)}
function coinUpdate(dt){if(!coin)return;const c=coin;c.t+=dt;c.v.y-=14*dt;
 let nx=c.p.x+c.v.x*dt,nz=c.p.z+c.v.z*dt;
 if(solid(ch(Math.floor(nx/CS),Math.floor(c.p.z/CS)))){c.v.x*=-.5;nx=c.p.x;bounce(.3)}
 if(solid(ch(Math.floor(c.p.x/CS),Math.floor(nz/CS)))){c.v.z*=-.5;nz=c.p.z;bounce(.3)}
 c.p.x=nx;c.p.z=nz;c.p.y+=c.v.y*dt;
 if(c.p.y<.05){c.p.y=.05;if(Math.abs(c.v.y)>1.2)bounce(1);c.v.y*=-.45;c.v.x*=.7;c.v.z*=.7}
 coinMesh.position.copy(c.p);coinMesh.rotation.x+=dt*12;if(c.t>3.5){coin=null;coinMesh.visible=false}
 function bounce(s){const f=2000+rnd()*600;tone(f,.3*s,.6,[c.p.x,c.p.y,c.p.z],'triangle');tone(f*2.4,.12*s,.4,[c.p.x,c.p.y,c.p.z]);if(s>=1)noise(c.p.x,c.p.z,14)}}
/* ---------- the blind assassin ---------- */
const A={x:0,z:0,mode:'patrol',path:[],wi:0,t:0,step:0,yaw:0,g:null,head:null,
 hear(x,z,rad){if(state!=='play')return;if(Math.hypot(x-this.x,z-this.z)<rad){this.mode=rad>=12?'hunt':'inv';this.path=bfs(ce(this.x,this.z),ce(x,z));this.t=0}}};
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
function glow(x,y,z,col,sz,op,par){const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,fog:false}));sp.position.set(x,y,z);sp.scale.setScalar(sz);(par||LG).add(sp);return sp}
const PM={book:[0x6b1e1e,0x1e3a5c,0x3b4a2a].map(c=>new T.MeshStandardMaterial({color:c,roughness:.8})),leaf:new T.MeshStandardMaterial({color:0x1d4a2a,roughness:.9}),shade:new T.MeshBasicMaterial({color:0xffb060,side:T.DoubleSide})};
const DN=140,dg=new T.BufferGeometry(),dp=new Float32Array(DN*3);dg.setAttribute('position',new T.BufferAttribute(dp,3).setUsage(T.DynamicDrawUsage));
const dust=new T.Points(dg,new T.PointsMaterial({size:.05,color:0xbcd0ff,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}));dust.frustumCulled=false;scene.add(dust);
(function(){const g=new T.Group(),dk=new T.MeshStandardMaterial({color:0x040404,roughness:.9}),rim=new T.MeshBasicMaterial({color:0x8a1818,side:T.BackSide,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false});
 const add=(geo,x,y,p)=>{const m=new T.Mesh(geo,dk);m.position.set(x,y,0);m.castShadow=true;p.add(m);const r=new T.Mesh(geo,rim);r.position.copy(m.position);r.scale.setScalar(1.1);p.add(r)};
 const limb=(x,y,len,w)=>{const p=new T.Group();p.position.set(x,y,0);g.add(p);add(new T.CylinderGeometry(w,w*.8,len,6),0,-len/2,p);return p};
 add(new T.CylinderGeometry(.2,.52,1.6,12),0,1,g);add(new T.CylinderGeometry(.3,.24,.3,10),0,1.75,g);
 A.legs=[limb(-.13,.45,.9,.08),limb(.13,.45,.9,.08)];A.arms=[limb(-.38,1.7,1.25,.06),limb(.38,1.7,1.25,.06)];
 const h=new T.Group();h.position.y=2;g.add(h);add(new T.SphereGeometry(.15,10,8),0,0,h);add(new T.CylinderGeometry(.36,.36,.02,16),0,.13,h);add(new T.CylinderGeometry(.17,.19,.26,12),0,.26,h);
 const e=new T.Mesh(new T.BoxGeometry(.18,.02,.02),new T.MeshBasicMaterial({color:0xff2020}));e.position.set(0,0,.14);h.add(e);glow(0,0,.15,0xff2020,.45,.8,h);
 scene.add(g);A.g=g;A.head=h})();
function aiUpdate(dt,time){const L=LEVELS[lv];let sp=0;
 if(A.mode==='patrol'){if(!A.path.length){A.wi=(A.wi+1)%L.w.length;A.path=bfs(ce(A.x,A.z),L.w[A.wi])}sp=L.sp}
 else if(A.mode==='search'){A.t-=dt;A.head.rotation.y=Math.sin(time*2.4)*1.2;if(A.t<=0){A.mode='patrol';A.path=[];A.head.rotation.y=0}}
 else sp=A.mode==='hunt'?5.6:3.2;
 if(sp){if(A.path.length){const[i,j]=A.path[0],dx=cc(i)-A.x,dz=cc(j)-A.z,d=Math.hypot(dx,dz);
   if(d<.15)A.path.shift();else{A.x+=dx/d*sp*dt;A.z+=dz/d*sp*dt;const ty=Math.atan2(dx,dz);let df=ty-A.yaw;df=Math.atan2(Math.sin(df),Math.cos(df));A.yaw+=df*Math.min(1,dt*9);
    A.step+=sp*dt;if(A.step>1.5){A.step=0;sfx(sp>4?110:170,sp>4?1.6:.6,.25,[A.x,0,A.z],.8);sfx(900,.25,.1,[A.x,0,A.z])}}}
  else if(A.mode!=='patrol'){A.mode='search';A.t=5.5}}
 A.g.position.set(A.x,Math.sin(time*(sp?9:3))*.02,A.z);A.g.rotation.y=A.yaw;A.ph=(A.ph||0)+sp*dt*2.2;const sw=Math.sin(A.ph)*(sp?.7:.05);A.legs[0].rotation.x=sw;A.legs[1].rotation.x=-sw;A.arms[0].rotation.x=-sw*.7;A.arms[1].rotation.x=sw*.7;
 const d=Math.hypot(P.x-A.x,P.z-A.z);if(d<1.15&&state==='play')die();return d}
/* ---------- level build ---------- */
const D=new T.Object3D(),boxG=new T.BoxGeometry(CS,WH,CS),plG=new T.PlaneGeometry(CS,CS).rotateX(-Math.PI/2),winG=new T.BoxGeometry(CS,WH,.12);
let safe,elev,lamps=[],beams=[];
const coneG=new T.CylinderGeometry(.25,1.5,3.1,16,1,true).translate(0,-1.55,0);
const artMat=[0,1,2].map(k=>{const c=document.createElement('canvas');c.width=128;c.height=96;const x=c.getContext('2d');x.fillStyle=['#10243a','#3a1620','#1f2a1c'][k];x.fillRect(0,0,128,96);
 for(let i=0;i<14;i++){x.fillStyle=`hsla(${[30,200,340][k]+rnd()*40},60%,${35+rnd()*30}%,.7)`;x.beginPath();x.arc(rnd()*128,rnd()*96,6+rnd()*26,0,7);x.fill()}x.strokeStyle='#caa24a';x.lineWidth=8;x.strokeRect(0,0,128,96);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return new T.MeshStandardMaterial({map:t,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22})});
function mkProp(g,t){const add=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m},B=(w,h,d)=>new T.BoxGeometry(w,h,d);
 if(t===0){add(B(1.8,2.3,.4),M.wood,0,1.15,0);for(let k=0;k<3;k++)for(let b=0;b<6;b++)add(B(.18,.4,.3),PM.book[(b+k)%3],-.7+b*.27,.45+k*.7,.06)}
 else if(t===1){add(B(1.8,.4,.8),M.rug,0,.3,0);add(B(1.8,.55,.2),M.rug,0,.7,-.3);add(B(.2,.5,.8),M.rug,-.9,.5,0);add(B(.2,.5,.8),M.rug,.9,.5,0)}
 else if(t===2){add(new T.CylinderGeometry(.22,.17,.4,10),M.concrete,0,.2,0);for(let k=0;k<5;k++)add(new T.SphereGeometry(.22,8,6),PM.leaf,rnd()*.3-.15,.6+k*.15,rnd()*.3-.15)}
 else{add(new T.CylinderGeometry(.02,.02,1.6,6),M.metal,0,.8,0);add(new T.CylinderGeometry(.12,.25,.3,12,1,true),PM.shade,0,1.55,0);glow(0,1.5,0,0xffc070,1.3,.5,g)}}
function props(pos){let s=lv*7+3;const r=()=>(s=s*16807%2147483647)/2147483647,L=LEVELS[lv],keep=[pos.P,pos.S,pos.E,...L.w],ok=()=>keep.every(c=>(c[0]==pos.P[0]&&c[1]==pos.P[1])||bfs(pos.P,c).length);
 const W=[[1,0],[-1,0],[0,1],[0,-1]],cand=[],set=(i,j,c)=>{grid[j]=grid[j].slice(0,i)+c+grid[j].slice(i+1)};
 for(let j=1;j<GH-1;j++)for(let i=1;i<GW-1;i++){if(grid[j][i]!=='.'||keep.some(c=>Math.abs(c[0]-i)<2&&Math.abs(c[1]-j)<2))continue;const w=W.find(d=>ch(i+d[0],j+d[1])==='#'&&j+d[1]>0);if(w)cand.push([i,j,w])}
 cand.sort(()=>r()-.5);let n=0;
 for(const[i,j,w]of cand){if(n>=9)break;set(i,j,'B');if(!ok()){set(i,j,'.');continue}
  const g=new T.Group();mkProp(g,n%4);g.position.set(cc(i)+w[0]*.45,0,cc(j)+w[1]*.45);g.rotation.y=Math.atan2(-w[0],-w[1]);LG.add(g);n++}
 let na=0;for(let j=2;j<GH-1&&na<9;j++)for(let i=1;i<GW-1&&na<9;i++){if(solid(ch(i,j))||rnd()>.18)continue;const w=W.find(d=>ch(i+d[0],j+d[1])==='#'&&j+d[1]>0);if(!w)continue;
  const p=new T.Mesh(new T.PlaneGeometry(1.3,.9),artMat[na%3]);p.position.set(cc(i)+w[0]*(CS/2-.03),1.75,cc(j)+w[1]*(CS/2-.03));p.rotation.y=Math.atan2(-w[0],-w[1]);LG.add(p);na++}
 for(let i=0;i<DN;i++)dp.set([2+rnd()*(GW*CS-4),.3+rnd()*2.6,2+rnd()*(GH*CS-4)],i*3);dg.attributes.position.needsUpdate=true}
function build(n){lv=n;if(LG)scene.remove(LG);LG=new T.Group();scene.add(LG);floors=[];lamps=[];
 const rows=LEVELS[n].m;GW=Math.max(...rows.map(r=>r.length));GH=rows.length;grid=rows.map(r=>r.padEnd(GW,'#'));
 const L={wall:[],win:[],wood:[],marble:[],rug:[],glass:[]},pos={},tabs=[];
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const c=grid[j][i];if(c==='#'){(j===0?L.win:L.wall).push([i,j]);continue}
  if(c==='m')L.marble.push([i,j]);else if(c==='r')L.rug.push([i,j]);else if(c==='g')L.glass.push([i,j]);else L.wood.push([i,j]);
  if('PSE'.includes(c))pos[c]=[i,j];if(c==='T')tabs.push([i,j])}
 const inst=(geo,mat,list,y,surf,cast,dz=0)=>{if(!list.length)return;const m=new T.InstancedMesh(geo,mat,list.length);list.forEach(([i,j],k)=>{D.position.set(cc(i),y,cc(j)+dz);D.updateMatrix();m.setMatrixAt(k,D.matrix)});
  m.receiveShadow=true;m.castShadow=cast;m.userData.surf=surf;LG.add(m);if(surf)floors.push(m)};
 inst(boxG,M.concrete,L.wall,WH/2,null,true);inst(winG,glassWin,L.win,WH/2,null,false,CS/2-.1);
 {const bg=new T.BoxGeometry(CS+.06,.22,CS+.06),trim=y=>{const m=new T.InstancedMesh(bg,M.wood,L.wall.length);L.wall.forEach(([i,j],k)=>{D.position.set(cc(i),y,cc(j));D.updateMatrix();m.setMatrixAt(k,D.matrix)});m.receiveShadow=true;LG.add(m)};if(L.wall.length){trim(.11);trim(WH-.11)}
  const pg=new T.BoxGeometry(.07,WH,.16),pm=new T.InstancedMesh(pg,M.metal,L.win.length+1);L.win.forEach(([i],k)=>{D.position.set(i*CS,WH/2,CS-.1);D.updateMatrix();pm.setMatrixAt(k,D.matrix)});D.position.set(GW*CS,WH/2,CS-.1);D.updateMatrix();pm.setMatrixAt(L.win.length,D.matrix);pm.castShadow=true;LG.add(pm);
  const tm=new T.Mesh(new T.BoxGeometry(GW*CS,.07,.16),M.metal);tm.position.set(GW*CS/2,1.6,CS-.1);tm.castShadow=true;LG.add(tm)}
 inst(plG,M.wood,L.wood,0,'wood');inst(plG,M.marble,L.marble,0,'marble');inst(plG,M.glass,L.glass,0,'glass');
 inst(plG,M.wood,L.rug,0,'wood');inst(plG,M.rug,L.rug,.012,'rug');
 floors=floors.filter(m=>!(m.material===M.wood&&m.count===L.rug.length&&L.rug.length&&m.userData.surf==='wood'&&false));
 const ce2=new T.Mesh(new T.PlaneGeometry(GW*CS,(GH-1)*CS).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x15181c,roughness:1,side:T.DoubleSide}));ce2.position.set(GW*CS/2,WH,CS+(GH-1)*CS/2);ce2.castShadow=true;LG.add(ce2);
 const wx=GW*CS/2,wz=GH*CS/2;moon.target.position.set(wx,0,wz);moon.position.set(wx+6,14,wz-16-GH);
 // bars of moonlight
 L.win.forEach(([i],k)=>{if(i%4===2){const b=new T.Mesh(new T.CylinderGeometry(.5,1.5,6,12,1,true),new T.MeshBasicMaterial({color:0x6e90d8,transparent:true,opacity:.05,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));b.position.set(cc(i),1.4,CS+1.8);b.rotation.x=-.55;LG.add(b)}});
 tabs.forEach(([i,j])=>{const g=new T.Group(),top=new T.Mesh(new T.BoxGeometry(1.7,.06,1.7),tableGlass);top.position.y=.75;g.add(top);
  [[-.75,-.75],[.75,-.75],[-.75,.75],[.75,.75]].forEach(([a,b])=>{const l=new T.Mesh(new T.CylinderGeometry(.03,.03,.75,6),M.metal);l.position.set(a,.37,b);g.add(l)});g.position.set(cc(i),0,cc(j));LG.add(g)});
 props(pos);
 const mk=(w,h,d,mat)=>new T.Mesh(new T.BoxGeometry(w,h,d),mat);
 safe=new T.Group();const sb=mk(1,1,.8,M.metal);sb.position.y=.5;sb.castShadow=true;safe.add(sb);
 const sl=new T.Mesh(new T.BoxGeometry(.5,.35,.05),new T.MeshBasicMaterial({color:0x40ff90}));sl.position.set(0,.6,.43);safe.add(sl);safe.sl=sl;safe.gl=glow(cc(pos.S[0]),.6,cc(pos.S[1])+.5,0x40ff90,1.4,.7);safe.position.set(cc(pos.S[0]),0,cc(pos.S[1]));LG.add(safe);
 elev=new T.Group();const ed=mk(1.8,2.7,.3,M.metal);ed.position.y=1.35;elev.add(ed);const es=new T.Mesh(new T.BoxGeometry(.12,2.4,.05),new T.MeshBasicMaterial({color:0x55d8ff}));es.position.set(0,1.35,.2);elev.add(es);elev.position.set(cc(pos.E[0]),0,cc(pos.E[1]));LG.add(elev);glow(cc(pos.E[0]),1.35,cc(pos.E[1])+.3,0x55d8ff,3,.45);
 const mid=LEVELS[n].w[1],fm=L.marble[0]||mid,lp=[pos.S,pos.E,pos.P,mid,fm];
 lp.forEach((c,k)=>{const l=PL[k];l.position.set(cc(c[0]),2.6,cc(c[1]));l.base=[1.3,1.1,1.1,1.2,1][k];
  const cone=new T.Mesh(coneG,new T.MeshBasicMaterial({color:l.color,transparent:true,opacity:.07,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));cone.position.set(l.position.x,WH,l.position.z);LG.add(cone);
  const lampB=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:l.color}));lampB.position.copy(l.position);LG.add(lampB);glow(l.position.x,2.55,l.position.z,l.color,1.8,.55)});
 P.x=cc(pos.P[0]);P.z=cc(pos.P[1]);P.yaw=Math.PI;P.pitch=0;const w0=LEVELS[n].w[0];A.x=cc(w0[0]);A.z=cc(w0[1]);A.mode='patrol';A.path=[];A.wi=0;
 hasCard=false;coins=6;coin=null;coinMesh.visible=false;crack=0;lvlN=0;if(comp)refreshNOAO();obj();say(`LEVEL ${n+1} — find the safe`)}
const obj=()=>{$('obj').textContent=`FLOOR ${lv+1}/3 — ${hasCard?'REACH THE ELEVATOR':'CRACK THE SAFE'}`;$('inv').textContent=`COINS ${coins}   KEYCARD ${hasCard?'✔':'✘'}`};
function say(t){$('msg').textContent=t;$('msg').style.opacity=1;msgT=2.6}
/* ---------- interaction / flow ---------- */
function use(){if(state!=='play'||crack>0)return;const ds=Math.hypot(P.x-safe.position.x,P.z-safe.position.z),de=Math.hypot(P.x-elev.position.x,P.z-elev.position.z);
 if(!hasCard&&ds<2.4){crack=3;tick=0;say('Cracking...')}
 else if(de<2.4){if(hasCard){if(lv>=2)finish(true);else{build(lv+1)}}else say('Elevator locked — need the keycard')}
 else say('Nothing here')}
function die(){state='dead';crack=0;ov('CAUGHT','He found you.','TRY AGAIN');sfx(200,1.4,.8,null,.5)}
function finish(){state='won';ov('ESCAPED','The doors close on the silence.<br><br>Quiet Floor — created by <b>Rakshit Sati</b>','PLAY AGAIN')}
function ov(h,t,b){$('ov').style.display='flex';$('ov').querySelector('h1').textContent=h;$('ovt').innerHTML=t;$('go').textContent=b;if(document.pointerLockElement)document.exitPointerLock()}
$('go').onclick=()=>{initAudio();resize();setTimeout(resize,300);if(state==='won'){lv=0}if(state==='menu'||state==='won'||state==='dead')build(state==='dead'?lv:lv);state='play';$('ov').style.display='none';if(!coarse)R.domElement.requestPointerLock()};
/* ---------- input ---------- */
addEventListener('keydown',e=>{K[e.code]=1;if(e.code==='ShiftLeft')shiftK=true;if(e.code==='KeyC'){crT=!crT;spT=false}if(e.code==='Space'||e.code==='KeyG'){toss();e.preventDefault()}if(e.code==='KeyE')use();if(e.code==='KeyQ')leanK=-1;if(e.code==='KeyR')leanK=1});
addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='ShiftLeft')shiftK=false;if((e.code==='KeyQ'&&leanK<0)||(e.code==='KeyR'&&leanK>0))leanK=0});
addEventListener('mousemove',e=>{if(document.pointerLockElement){P.yaw-=e.movementX*.0022;P.pitch=Math.max(-1.4,Math.min(1.4,P.pitch-e.movementY*.0022))}});
addEventListener('mousedown',e=>{if(state==='play'&&!coarse){if(!document.pointerLockElement)R.domElement.requestPointerLock();else toss()}});
{const jz=$('jz'),joy=$('joy'),kn=$('knob');let jid=null,o=[0,0];
 jz.onpointerdown=e=>{jid=e.pointerId;jz.setPointerCapture(jid);o=[e.clientX,e.clientY];joy.style.left=o[0]+'px';joy.style.top=o[1]+'px';joy.style.display='block';kn.style.transform='none'};
 jz.onpointermove=e=>{if(e.pointerId!==jid)return;let dx=e.clientX-o[0],dy=e.clientY-o[1];const m=Math.hypot(dx,dy);if(m>50){dx*=50/m;dy*=50/m}kn.style.transform=`translate(${dx}px,${dy}px)`;J.x=dx/50;J.z=-dy/50};
 jz.onpointerup=jz.onpointercancel=e=>{if(e.pointerId!==jid)return;jid=null;J.x=J.z=0;joy.style.display='none'};
 const lk=$('look');let lid=null,lp=[0,0];
 lk.onpointerdown=e=>{lid=e.pointerId;lk.setPointerCapture(lid);lp=[e.clientX,e.clientY]};
 lk.onpointermove=e=>{if(e.pointerId!==lid)return;P.yaw-=(e.clientX-lp[0])*.006;P.pitch=Math.max(-1.3,Math.min(1.3,P.pitch-(e.clientY-lp[1])*.005));lp=[e.clientX,e.clientY]};
 lk.onpointerup=lk.onpointercancel=e=>{if(e.pointerId===lid)lid=null};
 document.querySelectorAll('#btns button').forEach(b=>b.onpointerdown=e=>{e.preventDefault();const k=b.dataset.b;
  if(k==='crouch'){crT=!crT;spT=false}else if(k==='sprint'){spT=!spT;crT=false}else if(k==='toss')toss();else use();
  document.querySelector('[data-b=crouch]').classList.toggle('on',crT);document.querySelector('[data-b=sprint]').classList.toggle('on',spT)})}
/* ---------- HUD: sound radar + stealth status ---------- */
const rd=$('radar').getContext('2d');let lastSt='';
function hudUpdate(){rd.clearRect(0,0,120,120);rd.strokeStyle='rgba(150,200,255,.3)';rd.lineWidth=1;[56,37,18].forEach(r=>{rd.beginPath();rd.arc(60,60,r,0,7);rd.stroke()});
 rd.fillStyle='rgba(127,212,255,.9)';rd.beginPath();rd.moveTo(60,52);rd.lineTo(55,66);rd.lineTo(65,66);rd.fill();if(state!=='play')return;
 const dx=A.x-P.x,dz=A.z-P.z,d=Math.hypot(dx,dz);
 if(d<16||A.mode!=='patrol'){let bx=(dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))*3.4,by=(-dx*Math.sin(P.yaw)-dz*Math.cos(P.yaw))*3.4;const m=Math.hypot(bx,by);if(m>54){bx*=54/m;by*=54/m}
  rd.fillStyle=A.mode==='hunt'?'#ff4a3a':'#ffb45a';rd.beginPath();rd.arc(60+bx,60-by,4.5,0,7);rd.fill()}
 const st=A.mode==='hunt'?['HUNTED','#ff5a4a']:A.mode==='patrol'?(d<9?['NEARBY','#ffb45a']:['HIDDEN','#7fffb0']):['SEARCHING','#ffb45a'];
 if(st[0]!==lastSt){lastSt=st[0];$('stat').textContent=st[0];$('stat').style.color=st[1];$('dot').style.background=st[1]}}
/* ---------- main loop ---------- */
let last=performance.now(),ema=16,flash=0,thT=14,elapsed=0,adaptT=0;
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;elapsed+=dt;ema=ema*.95+dt*1000*.05;
 adaptT+=dt;if(adaptT>3){adaptT=0;if(ema>22){if(comp&&fx>1){fx=1;ssao.enabled=false}else if(comp&&fx===1){fx=0;R.toneMapping=T.ACESFilmicToneMapping}else if(pr>.8){pr=Math.max(.75,pr-.25);R.setPixelRatio(pr);resize()}}}
 const time=elapsed;VM.visible=state==='play';if(HQ){R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=(fc++&1)===0}
 if(state==='play'){
  tossCd-=dt;const mx=(K.KeyD?1:0)-(K.KeyA?1:0)+J.x,mz=(K.KeyW?1:0)-(K.KeyS?1:0)+J.z;let l=Math.hypot(mx,mz);P.moving=l>.08&&crack<=0;
  const sp=crT?1.5:sprint()?5.4:3.1;
  if(P.moving){const n=l>1?1/l:1,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),dx=(rx*mx+fx*mz)*n*sp*dt,dz=(rz*mx+fz*mz)*n*sp*dt;
   if(!blocked(P.x+dx,P.z,.3))P.x+=dx;if(!blocked(P.x,P.z+dz,.3))P.z+=dz;const m=Math.hypot(dx,dz);P.dist+=m;P.bob+=m*(sprint()?2.4:2.1);
   const st=crT?1.1:sprint()?2:1.6;if(P.dist>st){P.dist=0;footstep()}
   if(sprint()){P.breath-=dt;if(P.breath<=0){P.breath=.75;sfx(1100,.14,.4,null,.7);lvlN=Math.max(lvlN,4)}}}
  if(crack>0){crack-=dt;tick-=dt;if(tick<=0){tick=.3;tone(1800+rnd()*200,.12,.05);sfx(3500,.2,.04);noise(P.x,P.z,3.5)}if(crack<=0){hasCard=true;obj();say('KEYCARD ACQUIRED — reach the elevator');tone(880,.3,.6);tone(1320,.2,.8);safe.sl.material.color.set(0x333333);safe.gl.visible=false}}
  P.eye+=((crT?1.0:1.65)-P.eye)*Math.min(1,dt*9);P.lean+=(leanK-P.lean)*Math.min(1,dt*8);
  const strafe=Math.max(-1,Math.min(1,mx));P.roll+=((-strafe*.03)-P.lean*.2-P.roll)*Math.min(1,dt*8);
  const d=aiUpdate(dt,time),threat=Math.max(0,Math.min(1,1-(d-2)/10))*(A.mode==='patrol'?.6:1);
  $('vig').style.opacity=threat*.95;
  if(threat>.25){hbT-=dt;if(hbT<=0){hbT=1-threat*.6;tone(55,.5*threat,.18);setTimeout(()=>tone(48,.35*threat,.2),140)}}
  coinUpdate(dt);
  const shk=threat*.025,bobA=P.moving?(sprint()?.07:crT?.025:.045):0,tf=sprint()?82:72;
  if(Math.abs(cam.fov-tf)>.1){cam.fov+=(tf-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix()}
  cam.position.set(P.x+Math.cos(P.yaw)*P.lean*.35+(rnd()-.5)*shk,P.eye+Math.sin(P.bob*2)*bobA+(rnd()-.5)*shk,P.z-Math.sin(P.yaw)*P.lean*.35+(rnd()-.5)*shk);
  cam.rotation.set(P.pitch+Math.sin(P.bob)*bobA*.25,P.yaw,P.roll);VM.position.set(-.26+Math.sin(P.bob)*bobA*.5,-.24-Math.abs(Math.sin(P.bob))*bobA*.8-(sprint()?.03:0),-.45);VM.scr.material.color.setHSL(Math.max(0,.33-lvlN/30*.33),1,.5);
  if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').style.opacity=0}
  const near=Math.hypot(P.x-safe.position.x,P.z-safe.position.z)<2.4&&!hasCard||Math.hypot(P.x-elev.position.x,P.z-elev.position.z)<2.4;
  if(near&&msgT<=0){$('msg').textContent=coarse?'Tap USE':'Press E';$('msg').style.opacity=.7}
 }else{cam.position.set(GW+Math.sin(time*.1)*3,1.5,5);cam.rotation.set(-.03,Math.sin(time*.07)*.3,0)}
 // lights
 PL.forEach((l,k)=>{const f=k===3?(rnd()<.04?.15:.85+Math.sin(time*13+k)*.1):.95+Math.sin(time*3+k)*.05;l.intensity=(l.base||1)*f*(1+flash)});
 flash*=Math.pow(.02,dt);hemi.intensity=.45+flash*2.5;moon.intensity=1.4+flash*3;
 thT-=dt;if(thT<=0){thT=12+rnd()*20;flash=1;setTimeout(()=>sfx(90,1.2,2.8,null,.4),400+rnd()*800)}
 if(safe&&!hasCard)safe.sl.material.color.setHSL(.38,1,.4+Math.sin(time*4)*.15);
 rings.forEach(m=>{if(m.life>0){m.life-=dt;const k=1-m.life/m.max;m.scale.setScalar(.3+k*m.rad);m.material.opacity=.5*(1-k);if(m.life<=0)m.visible=false}});
 const a=rg.attributes.position.array;for(let i=0;i<RN;i++){let y=a[i*6+1]-28*dt;if(y<0)y=14;a[i*6+1]=y;a[i*6+4]=y-.7}rg.attributes.position.needsUpdate=true;
 for(let i=0;i<DN;i++){dp[i*3]+=Math.sin(time*.4+i)*dt*.06;dp[i*3+1]+=Math.cos(time*.3+i*1.7)*dt*.04}dg.attributes.position.needsUpdate=true;
 wetTex.offset.y-=dt*.25;hudUpdate();
 // HUD meter
 lvlN*=Math.exp(-2.6*dt);const db=Math.round(30+lvlN*2.3);$('db').textContent=db;$('db').style.color=db>70?'#ff6a5a':db>50?'#ffd45a':'#7fffb0';$('bar').style.width=Math.min(100,(db-28)*1.2)+'%';
 if(state==='play')obj();
 listen();if(comp&&fx>0){finP.uniforms.t.value=time%100;comp.render(dt)}else R.render(scene,cam)}
/* ---------- post-processing (desktop / ?hq=1): bloom + SSAO + ACES, medium quality ---------- */
function refreshNOAO(){NOAO=[];scene.traverse(o=>{if(o.isSprite||o.isPoints||o.isLine||(o.material&&o.material.transparent))NOAO.push(o)})}
function initFX(){if(!HQ||!T.EffectComposer||!T.SSAOPass||!T.UnrealBloomPass||!T.RenderPass||!T.ShaderPass||!T.MaskPass)return;
 try{R.toneMapping=T.NoToneMapping;const w=innerWidth*pr|0,h=innerHeight*pr|0;
  comp=new T.EffectComposer(R,new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter}));
  comp.addPass(new T.RenderPass(scene,cam));
  ssao=new T.SSAOPass(scene,cam,w,h);ssao.kernelSize=12;ssao.kernelRadius=.8;ssao.minDistance=.0004;ssao.maxDistance=.02;
  const o=ssao.render.bind(ssao);ssao.render=function(a,b,c,d,e){const v=NOAO.map(x=>x.visible);NOAO.forEach(x=>x.visible=false);o(a,b,c,d,e);NOAO.forEach((x,i)=>x.visible=v[i])};
  comp.addPass(ssao);
  comp.addPass(new T.UnrealBloomPass(new T.Vector2(w/2,h/2),.45,.6,.6));
  const fin=finP=new T.ShaderPass({uniforms:{tDiffuse:{value:null},ex:{value:1.25},t:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform sampler2D tDiffuse;uniform float ex,t;varying vec2 vUv;vec3 aces(vec3 x){x*=ex*.6;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t)*43758.5453);}void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*.018;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);float l=dot(c,vec3(.3,.59,.11));c=mix(c*vec3(.82,.95,1.15),c*vec3(1.12,1.,.88),smoothstep(.05,.6,l));c=pow(aces(c),vec3(1./2.2));c+=(h(vUv*800.)-.5)*.035;c*=1.-r*.9;gl_FragColor=vec4(c,1.);}'});
  fin.renderToScreen=true;comp.addPass(fin);fx=2;refreshNOAO()}catch(e){console.warn('FX disabled',e);comp=null;fx=0;R.toneMapping=T.ACESFilmicToneMapping}}
build(0);initFX();cam.position.set(P.x,1.6,P.z);cam.rotation.set(0,Math.PI,0);requestAnimationFrame(frame);

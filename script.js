import * as THREE from 'three';
import { flowers } from './flowers.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const host = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x050914, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-370,370,650,-650,1,3000);
camera.position.set(0,0,1400); camera.lookAt(0,0,0);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false; controls.enableZoom = false; controls.rotateSpeed = .55; controls.enabled = false;
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .38, .65, .74));
scene.add(new THREE.AmbientLight(0xffd8b4, 1.35));
const key = new THREE.DirectionalLight(0xffe8d0, 2.6); key.position.set(340,660,670); scene.add(key);
const fill = new THREE.DirectionalLight(0xb0c2f0, .7); fill.position.set(-800,200,550); scene.add(fill);
// Keep the far side of the bouquet luminous when the viewer turns it around.
const backFill = new THREE.DirectionalLight(0xffddbd, 1.1); backFill.position.set(-250, 420, -800); scene.add(backFill);
const bouquet = new THREE.Group(); scene.add(bouquet);
const p = (x,y,z=0) => new THREE.Vector3(x-346,688-y,z);
let seed=11; const rand=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }; const range=(a,b)=>a+(b-a)*rand();
const rows = [ [[8,1.20,6,0,.33],[7,.90,20,2.5,.30],[5,.58,40,5,.25]], [[7,1.20,8,0,.37],[6,.88,24,3,.33],[5,.55,46,5,.25]], [[6,1.20,8,0,.44],[5,.76,32,3,.34]] ];
const colors = [[0xe08254,0xffd0ac],[0xeca45c,0xffe0bc],[0xdecfb4,0xfcf8f4]];
const petalMaterials=colors.map(([a,b])=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.72,emissive:new THREE.Color(a),emissiveIntensity:.065}));
const pollenMat = new THREE.MeshStandardMaterial({color:0xffce60,emissive:0xa15b0c,emissiveIntensity:.35,roughness:.7});
const pollenGeo = new THREE.SphereGeometry(1,5,4);
const stemMat = new THREE.MeshStandardMaterial({color:0x536834,roughness:1});
const smooth=(a,b,x)=>{x=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function petal(size,length,rise, lift,wide,curl,ripple,kind){
  const n=16,m=10, verts=[], cols=[], idx=[]; const base=new THREE.Color(colors[kind][0]), edge=new THREE.Color(colors[kind][1]);
  let out=.07*size, up=lift;
  for(let i=0;i<=n;i++) {const u=i/n, bend=THREE.MathUtils.degToRad(rise+curl*Math.pow(u,1.5)); if(i){out+=size*length*Math.cos(bend)/n;up+=size*length*Math.sin(bend)/n;} const tip=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(u-.66)/.34),2.6))); const half=size*wide*(.28+.78*smooth(0,.66,u))*(.12+.88*tip);
    for(let j=0;j<=m;j++){const v=2*j/m-1;const relief=half*(.34*v*v+.045*Math.cos(2.6*Math.PI*v))+.055*size*Math.sin(3.2*v+ripple)*u*u;const rag=.13*size*length*(.5-.5*Math.cos(3*Math.PI*v+.6*Math.sin(ripple)))*Math.pow(u,7); verts.push(out-Math.sin(bend)*relief-Math.cos(bend)*rag,half*v,up+Math.cos(bend)*relief); const c=base.clone().lerp(edge,smooth(.02,.70,u)).multiplyScalar((.91+.09*Math.sin(j*2+ripple))*(1-.2*Math.pow(v,6)));cols.push(c.r,c.g,c.b); if(i<n&&j<m){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1)} }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();return new THREE.Mesh(geo,petalMaterials[kind]);
}
const blooms=[];
function blossom(x,y,size,kind){
  const ax=(x-346)/310, ay=(y-455)/250;const depth=120*Math.sqrt(Math.max(.02,1-ax*ax-ay*ay))+1.1*size+range(-16,16)-60;
  const pos=p(x,y,depth); const group=new THREE.Group();group.position.copy(pos);
  const axis=new THREE.Vector3(.75*ax+range(-.16,.16),-(.62*ay-.2+range(-.16,.16)),.85+range(-.16,.16)).normalize();group.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);
  // Merge each flower's petals into one mesh; copies can then share its geometry.
  const petalGeometries=[];
  for(const [count,length,rise,lift,wide] of rows[kind]){
    const turn=range(0,Math.PI*2);
    for(let i=0;i<count;i++){
      const mesh=petal(size,length*range(.88,1.06),rise+range(-6,6),lift*size/40,wide*range(.9,1.12),-16+range(-14,14),range(0,6.28),kind);
      mesh.geometry.rotateZ(turn+(i+range(-.16,.16))*Math.PI*2/count);
      petalGeometries.push(mesh.geometry);
    }
  }
  const mergedPetals=mergeGeometries(petalGeometries);
  petalGeometries.forEach(geometry=>geometry.dispose());
  group.add(new THREE.Mesh(mergedPetals,petalMaterials[kind]));
  const pollen=new THREE.InstancedMesh(pollenGeo,pollenMat,15);
  const beadTransform=new THREE.Object3D();
  for(let i=0;i<15;i++){
    const r=.17*size*Math.sqrt(rand()),a=i*2.39996;
    beadTransform.position.set(r*Math.cos(a),r*Math.sin(a),size*range(.16,.26));
    beadTransform.scale.setScalar(Math.max(1.4,.052*size));
    beadTransform.updateMatrix(); pollen.setMatrixAt(i,beadTransform.matrix);
  }
  group.add(pollen);
  const foot=THREE.MathUtils.clamp(338-.2*(x-347)+range(-35,35),268,402), tie=p(347+THREE.MathUtils.clamp(.055*(x-347),-13,13),733,range(-9,9));
  const start=p(foot,range(915,1004)-.35*Math.abs(foot-345),range(-9,12));
  const curve=new THREE.CatmullRomCurve3([start,start.clone().lerp(tie,.5),tie,tie.clone().lerp(pos,.55).add(new THREE.Vector3(0,-4,-15)),pos]);
  const stem=new THREE.Mesh(new THREE.TubeGeometry(curve,20,2.5,5,false),stemMat);
  // Distribute complete flowers and stems evenly around the bundle. The
  // rear-facing copy mirrors the front, so turning the bouquet never exposes
  // a sparse patch of stems between the two sides.
  const vertical=new THREE.Vector3(0,1,0);
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*3/2]){
    const head=angle===0?group:group.clone();
    const stalk=angle===0?stem:stem.clone();
    if(angle){
      head.position.applyAxisAngle(vertical,angle);
      head.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(vertical,angle));
      stalk.rotation.y=angle;
    }
    bouquet.add(head,stalk);
    blooms.push({group:head, delay:range(0,2.4)});
  }
}
flowers.forEach(f=>blossom(...f));
bouquet.visible = false; blooms.forEach(({group})=>group.scale.setScalar(.001));
// Ribbon surfaces use the same control points as the source, sampled as a curved 3D sheet.
const sheets=[[[[334,716],[330,729],[334,742]],[[291,668],[283,710],[290,752]],[[248,643],[233,700],[236,763]],[[215,642],[181,694],[190,754]]],[[[360,716],[364,729],[360,744]],[[405,689],[413,730],[407,768]],[[456,670],[470,724],[462,788]],[[500,676],[515,726],[500,784]]],[[[330,744],[337,748],[344,750]],[[284,806],[303,815],[326,820]],[[238,880],[257,885],[280,890]],[[229,950],[249,954],[270,946]],[[262,1014],[279,1000],[296,982]],[[310,1062],[324,1038],[337,1014]]],[[[350,744],[358,747],[366,744]],[[362,812],[382,811],[402,800]],[[392,884],[413,880],[434,868]],[[411,964],[433,960],[456,950]],[[411,1054],[434,1056],[459,1046]],[[386,1146],[408,1154],[430,1161]]]];
const ribbonMat=new THREE.MeshPhysicalMaterial({color:0xf6e0cc,side:THREE.DoubleSide,transparent:true,opacity:.65,roughness:.4,metalness:.12,depthWrite:false});
function ribbon(points,loop){const curves=[0,1,2].map(j=>new THREE.CatmullRomCurve3(points.map(row=>p(row[j][0],row[j][1],0))));const verts=[],idx=[];const n=60,m=18;for(let i=0;i<=n;i++){let u=i/n;const a=curves[0].getPoint(u),b=curves[1].getPoint(u),c=curves[2].getPoint(u);for(let j=0;j<=m;j++){let v=j/m;let q=v<.5?a.clone().lerp(b,v*2):b.clone().lerp(c,(v-.5)*2);q.z=loop?44+20*Math.sin(Math.PI*u)*(1-.75*(2*v-1)**2):34+8*Math.sin(7*u+v);q.z+=3*Math.sin(v*12+u*6);verts.push(q.x,q.y,q.z);if(i<n&&j<m){let k=i*(m+1)+j;idx.push(k,k+m+1,k+1,k+m+1,k+m+2,k+1)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();const mesh=new THREE.Mesh(g,ribbonMat);mesh.renderOrder=2;bouquet.add(mesh)}
sheets.forEach((s,i)=>ribbon(s,i<2));const knot=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshStandardMaterial({color:0xecb07c,roughness:.35,metalness:.15}));knot.position.copy(p(347,733,50));knot.scale.set(17,20,14);bouquet.add(knot);
const wingMat=new THREE.MeshPhysicalMaterial({color:0xffd6a8,emissive:0x95632d,emissiveIntensity:.2,transparent:true,opacity:.55,side:THREE.DoubleSide,roughness:.42,depthWrite:false});
const wingEdge=new THREE.LineBasicMaterial({color:0xffe9cd,transparent:true,opacity:.75});
const fore=[[.04,.10],[.30,.46],[.62,.80],[.86,.97],[.98,.95],[1,.80],[.92,.58],[.83,.36],[.72,.14],[.40,0],[.05,-.03]];
const hind=[[.06,.06],[.38,.16],[.66,.12],[.82,-.08],[.83,-.32],[.70,-.54],[.50,-.67],[.31,-.66],[.15,-.46],[.05,-.12]];
function wing(shape,scale){const s=new THREE.Shape();shape.forEach(([x,y],i)=>i?s.lineTo(x*scale,y*scale):s.moveTo(x*scale,y*scale));s.closePath();const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.ShapeGeometry(s,12),wingMat));const path=shape.map(([x,y])=>new THREE.Vector3(x*scale,y*scale,.5));path.push(path[0]);g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),wingEdge));for(let i=2;i<shape.length-1;i+=2){g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,1),new THREE.Vector3(shape[i][0]*scale,shape[i][1]*scale,1)]),wingEdge))}return g}
const insects=[];function makeButterfly(x,y,z,size,rotation=0){const insect=new THREE.Group();insect.position.copy(p(x,y,z));insect.rotation.z=rotation;for(const side of [-1,1]){const pivot=new THREE.Group();pivot.scale.x=side;pivot.add(wing(fore,size),wing(hind,size));insect.add(pivot);insects.push({pivot,side,phase:range(0,6.28),speed:range(2.5,4.5)})}const body=new THREE.Mesh(new THREE.CapsuleGeometry(size*.035,size*.36,3,6),new THREE.MeshStandardMaterial({color:0x805430,emissive:0x40200b}));insect.add(body);scene.add(insect);return insect}
const large=[[203,297,160,85,-.35],[508,318,170,88,.3],[98,634,160,55,-.3],[612,548,170,42,.3],[66,462,120,36,-.4]];large.forEach(v=>makeButterfly(...v));
const flying=[];for(let i=0;i<11;i++){let b=makeButterfly(range(25,670),range(90,700),range(160,230),range(12,24),range(-.6,.6));flying.push({object:b,base:b.position.clone(),phase:range(0,6.28),speed:range(.2,.5)})}
// Keep the sky in camera space so it fills the viewport even as the bouquet turns.
scene.add(camera);
const starsGeo=new THREE.BufferGeometry(), starsPos=[],starColors=[];for(let i=0;i<650;i++){starsPos.push(range(-.57,.57),range(-.57,.57),range(-2500,-2400));const c=new THREE.Color().setRGB(range(.55,1),range(.45,.85),range(.3,.7));starColors.push(c.r,c.g,c.b)}starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(starsPos,3));starsGeo.setAttribute('color',new THREE.Float32BufferAttribute(starColors,3));const stars=new THREE.Points(starsGeo,new THREE.PointsMaterial({size:2,vertexColors:true,transparent:true,opacity:.8,sizeAttenuation:false,depthWrite:false}));camera.add(stars);
const dustGeo=new THREE.BufferGeometry(),dustPos=[];for(let i=0;i<160;i++)dustPos.push(range(-.57,.57),range(-.57,.57),range(-2300,-2200));dustGeo.setAttribute('position',new THREE.Float32BufferAttribute(dustPos,3));const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffd295,size:2.6,transparent:true,opacity:.65,sizeAttenuation:false,blending:THREE.AdditiveBlending,depthWrite:false}));camera.add(dust);

// A flock of light converges into the bouquet, then drifts around it.
const butterflyCanvas=document.createElement('canvas'); butterflyCanvas.width=64; butterflyCanvas.height=64;
const brush=butterflyCanvas.getContext('2d');
brush.shadowColor='#ffd89c'; brush.shadowBlur=10; brush.fillStyle='#fff0d6';
brush.beginPath(); brush.moveTo(32,31); brush.bezierCurveTo(22,7,4,7,9,25); brush.bezierCurveTo(12,33,23,35,32,34); brush.bezierCurveTo(21,33,12,40,17,48); brush.bezierCurveTo(22,54,29,42,32,35); brush.bezierCurveTo(35,42,42,54,47,48); brush.bezierCurveTo(52,40,43,33,32,34); brush.bezierCurveTo(41,35,52,33,55,25); brush.bezierCurveTo(60,7,42,7,32,31); brush.fill();
const sprite = new THREE.CanvasTexture(butterflyCanvas);
const count = 1000, swarmPositions = new Float32Array(count*3), swarmColors = new Float32Array(count*3), swarmData=[];
for(let i=0;i<count;i++){
  const f=flowers[i%flowers.length], angle=range(0,Math.PI*2), radius=range(280,900);
  const target=p(f[0]+range(-22,22),f[1]+range(-22,22),range(90,180));
  swarmData.push({target, angle, radius, phase:range(0,Math.PI*2), speed:range(.25,1), delay:range(0,2.5)});
  const color=new THREE.Color().setHSL(range(.075,.14),range(.35,.7),range(.55,.95)); color.toArray(swarmColors,i*3);
}
const swarmGeo=new THREE.BufferGeometry();swarmGeo.setAttribute('position',new THREE.BufferAttribute(swarmPositions,3));swarmGeo.setAttribute('color',new THREE.BufferAttribute(swarmColors,3));
const swarmMat=new THREE.PointsMaterial({size:13,map:sprite,transparent:true,opacity:.9,vertexColors:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:false});
const swarm=new THREE.Points(swarmGeo,swarmMat);swarm.frustumCulled=false;swarm.visible=false;scene.add(swarm);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let revealing=false, revealTime=0, last=0, elapsed=0;
function resetBouquet(){
  revealing=false; revealTime=0; swarm.visible=false; bouquet.visible=false;
  controls.enabled=false; controls.reset();
  blooms.forEach(({group})=>group.scale.setScalar(.001));
  renderer.clear();
}
window.addEventListener('reveal-bouquet',()=>{
  resetBouquet();
  revealing=true; revealTime=reduced?10:0; swarm.visible=true; bouquet.visible=true;
  controls.enabled=true;
});
window.addEventListener('reset-bouquet', resetBouquet);
// A restart or navigation away from the final chapter also stops the scene.
new MutationObserver(()=>{
  if (!document.body.classList.contains('final-active') && revealing) resetBouquet();
}).observe(document.body, {attributes:true, attributeFilter:['class']});
function resize(){
  const w=innerWidth,h=innerHeight;renderer.setSize(w,h);composer.setSize(w,h);
  let viewHeight=1300,viewWidth=viewHeight*w/h;
  if(viewWidth<740){viewWidth=740;viewHeight=viewWidth*h/w}
  // Leave room for the title above the bouquet on narrow screens.
  const narrow=w<=800;
  if(narrow){viewWidth*=1.15;viewHeight*=1.15}
  const verticalOffset=narrow?viewHeight*.11:0;
  camera.left=-viewWidth/2;camera.right=viewWidth/2;camera.top=viewHeight/2+verticalOffset;camera.bottom=-viewHeight/2+verticalOffset;camera.updateProjectionMatrix();
  stars.scale.set(viewWidth,viewHeight,1);dust.scale.set(viewWidth,viewHeight,1);
  stars.position.y=verticalOffset;dust.position.y=verticalOffset;
}
function render(now){
  const dt=last?Math.min((now-last)/1000,1):0; last=now; elapsed+=dt;
  if(revealing){
    revealTime+=dt;
    for(const {group,delay} of blooms){const k=smooth(1.4+delay,4.3+delay,revealTime);group.scale.setScalar(Math.max(.001,k));}
    bouquet.scale.setScalar(.25+.75*smooth(.6,3.5,revealTime));
    bouquet.rotation.z=reduced?0:Math.sin(elapsed*.35)*.006;
    insects.forEach(({pivot,side,phase,speed})=>{pivot.rotation.y=side*(.2+.65*(.5+.5*Math.sin(elapsed*speed+phase)))});
    flying.forEach(({object,base,phase,speed})=>{object.position.x=base.x+Math.sin(elapsed*speed+phase)*20;object.position.y=base.y+Math.cos(elapsed*speed+phase)*22});
    for(let i=0;i<count;i++){
      const a=swarmData[i], k=smooth(a.delay,a.delay+3.6,revealTime), drift=smooth(3.5,7,revealTime);
      const angle=a.angle+elapsed*a.speed*.5, radius=a.radius*(1-k)+drift*(25+15*Math.sin(elapsed+a.phase));
      swarmPositions[i*3]=a.target.x+Math.cos(angle)*radius;
      swarmPositions[i*3+1]=a.target.y+Math.sin(angle)*radius*.9+(1-k)*300;
      swarmPositions[i*3+2]=a.target.z+Math.sin(angle*1.4)*radius*.45;
    }
    swarmGeo.attributes.position.needsUpdate=true;
    swarmMat.opacity=.8-.57*smooth(3,8,revealTime);
    stars.material.opacity=.65+.2*Math.sin(elapsed*1.2);dust.rotation.z=Math.sin(elapsed*.12)*.025;
  }
  if(revealing){controls.update();composer.render();} requestAnimationFrame(render);
}
addEventListener('resize',resize);resize();requestAnimationFrame(render);


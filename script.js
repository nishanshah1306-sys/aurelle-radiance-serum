const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- Procedural Three.js bottle: real geometry, materials and pointer rotation ---
const mount = document.getElementById('hero-canvas');
let scene, camera, renderer, bottleGroup, animationId, dragging = false, lastX = 0, lastY = 0;
let targetRotY = -.25, targetRotX = 0, zoom = 1;
function makeFallbackBottle(){
  mount.innerHTML = '<div class="fallback-bottle"><div></div><span>AURELLE</span></div>';
}
async function initBottle(){
  try{
    const THREE = await import('three');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, mount.clientWidth/mount.clientHeight, .1, 100);
    camera.position.set(0, .15, 8.4);
    renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffe8c5,0x211309,2.0));
    const key = new THREE.DirectionalLight(0xffdfaa,4.2); key.position.set(-4,5,5); scene.add(key);
    const rim = new THREE.PointLight(0xc88735,65,12); rim.position.set(3,1,2); scene.add(rim);
    const back = new THREE.PointLight(0xffe3ae,45,10); back.position.set(-2,-1,-3); scene.add(back);
    const floorGlow = new THREE.PointLight(0xb7772d,28,8); floorGlow.position.set(0,-2,2); scene.add(floorGlow);

    bottleGroup = new THREE.Group(); scene.add(bottleGroup);
    const glassMat = new THREE.MeshPhysicalMaterial({color:0xf4e5c8,metalness:0,roughness:.08,transmission:.94,thickness:.55,ior:1.48,transparent:true,opacity:.36,clearcoat:1,clearcoatRoughness:.05});
    const bodyGeo = new THREE.CylinderGeometry(1.05,1.05,3.0,96,1,true);
    const body = new THREE.Mesh(bodyGeo,glassMat); body.position.y=-.15; bottleGroup.add(body);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(1.04,1.04,.18,96),new THREE.MeshPhysicalMaterial({color:0xd9b77d,roughness:.12,metalness:.1,transmission:.5,thickness:.8}));
    bottom.position.y=-1.68; bottleGroup.add(bottom);
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(.55,1.05,.48,96,1,true),glassMat); shoulder.position.y=1.58; bottleGroup.add(shoulder);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.5,64),new THREE.MeshPhysicalMaterial({color:0xe1c58d,metalness:.75,roughness:.18})); neck.position.y=1.98; bottleGroup.add(neck);
    const serumMat = new THREE.MeshPhysicalMaterial({color:0xb66c1d,metalness:.06,roughness:.16,transmission:.16,thickness:.5,clearcoat:1});
    const serum = new THREE.Mesh(new THREE.CylinderGeometry(.97,.97,2.15,96),serumMat); serum.position.y=-.56; bottleGroup.add(serum);
    const capMat = new THREE.MeshStandardMaterial({color:0xc7a263,metalness:.88,roughness:.2});
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.51,.54,1.05,64),capMat); cap.position.y=2.72; bottleGroup.add(cap);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(.51,.51,.06,64),new THREE.MeshStandardMaterial({color:0xf0d39a,metalness:.85,roughness:.16})); capTop.position.y=3.275; bottleGroup.add(capTop);
    const pipette = new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,2.3,24),new THREE.MeshPhysicalMaterial({color:0xf5e8d2,roughness:.12,transmission:.8,transparent:true})); pipette.position.y=1.15; bottleGroup.add(pipette);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.22,.75),new THREE.MeshStandardMaterial({color:0x21170e,metalness:.18,roughness:.6})); label.position.set(0,-.05,1.055); bottleGroup.add(label);
    // Fine metallic label lettering drawn into a canvas texture.
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');
    ctx.fillStyle='#21170e';ctx.fillRect(0,0,512,256);ctx.fillStyle='#e6c78e';ctx.textAlign='center';ctx.font='42px Georgia';ctx.fillText('A U R E L L E',256,112);ctx.font='13px Arial';ctx.fillText('THE RADIANCE SERUM',256,151);ctx.font='11px Arial';ctx.fillText('30 ml  /  1.0 fl oz',256,188);
    const tex=new THREE.CanvasTexture(canvas);label.material=new THREE.MeshBasicMaterial({map:tex,transparent:true});
    // Glass edge highlights and floating serum pearls.
    const edgeMat=new THREE.MeshStandardMaterial({color:0xf6dcae,metalness:.55,roughness:.18});
    for(const x of [-1.035,1.035]){const edge=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,2.85,12),edgeMat);edge.position.set(x,-.15,.1);bottleGroup.add(edge);}
    for(let i=0;i<8;i++){const pearl=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.045,20,16),new THREE.MeshPhysicalMaterial({color:0xe5ad57,metalness:.15,roughness:.08,transmission:.35}));const a=i*2.4;pearl.position.set(Math.cos(a)*(1.5+Math.random()*.6),-1.5+Math.random()*3,Math.sin(a)*.7);scene.add(pearl);pearl.userData={a,baseY:pearl.position.y};}
    bottleGroup.scale.setScalar(.92); bottleGroup.position.y=-.15;
    const floor=new THREE.Mesh(new THREE.CircleGeometry(2.5,64),new THREE.MeshBasicMaterial({color:0x9a642d,transparent:true,opacity:.08}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.1;scene.add(floor);
    const resize=()=>{if(!renderer)return;camera.aspect=mount.clientWidth/mount.clientHeight;camera.updateProjectionMatrix();renderer.setSize(mount.clientWidth,mount.clientHeight);};
    new ResizeObserver(resize).observe(mount);
    const tick=()=>{animationId=requestAnimationFrame(tick);if(!reducedMotion){bottleGroup.rotation.y+=(targetRotY-bottleGroup.rotation.y)*.055;bottleGroup.rotation.x+=(targetRotX-bottleGroup.rotation.x)*.055;bottleGroup.rotation.y+=dragging?0:.0018;}camera.position.z+=(8.4/zoom-camera.position.z)*.08;scene.children.forEach(o=>{if(o.userData?.a!==undefined){o.position.y=o.userData.baseY+Math.sin(Date.now()*.0007+o.userData.a)*.12;}});renderer.render(scene,camera);};
    tick();
    mount.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;mount.setPointerCapture(e.pointerId);});
    mount.addEventListener('pointermove',e=>{if(!dragging)return;targetRotY+=(e.clientX-lastX)*.008;targetRotX=Math.max(-.35,Math.min(.35,targetRotX+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY;});
    mount.addEventListener('pointerup',()=>dragging=false);mount.addEventListener('pointercancel',()=>dragging=false);
    mount.addEventListener('wheel',e=>{zoom=Math.max(.78,Math.min(1.25,zoom-e.deltaY*.0007));},{passive:true});
    mount.addEventListener('dblclick',()=>{targetRotY=0;targetRotX=0;zoom=1;});
  }catch(err){console.warn('3D renderer unavailable; showing visual fallback.',err);makeFallbackBottle();}
}
initBottle();

// Cursor reveal: aligned layers, smooth circular mask, touch drag supported.
const stage=document.getElementById('reveal-stage'), hidden=document.querySelector('.reveal-hidden'), mask=document.getElementById('reveal-mask'), cross=document.getElementById('reveal-crosshair');
let revealX=.5,revealY=.5, revealTargetX=.5,revealTargetY=.5, revealActive=false;
function updateReveal(e){const r=stage.getBoundingClientRect();revealTargetX=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));revealTargetY=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));revealActive=true;}
stage.addEventListener('pointermove',updateReveal);stage.addEventListener('pointerdown',updateReveal);
stage.addEventListener('pointerleave',()=>{if(!matchMedia('(hover: none)').matches)revealActive=false;});
function revealLoop(){revealX+=(revealTargetX-revealX)*.18;revealY+=(revealTargetY-revealY)*.18;const x=revealX*stage.clientWidth,y=revealY*stage.clientHeight;const radius=window.innerWidth<600?105:145;hidden.style.clipPath=`circle(${revealActive?radius:0}px at ${x}px ${y}px)`;mask.style.width=mask.style.height=revealActive?`${radius*2}px`:'0px';mask.style.left=`${x-radius}px`;mask.style.top=`${y-radius}px`;cross.style.left=`${x}px`;cross.style.top=`${y}px`;requestAnimationFrame(revealLoop);}
revealLoop();

// Ingredient atmosphere + editorial copy.
const ingredientContent={
 vitamin:{number:'1',type:'RADIANCE / 01',title:'Vitamin C',copy:'A bright, golden visual note in the AURELLE story — inspired by the clarity and energy of first light.'},
 hyaluronic:{number:'2',type:'HYDRATION / 02',title:'Hyaluronic Acid',copy:'A study of weightless moisture, translated into translucent forms and a fluid, reflective atmosphere.'},
 botanical:{number:'3',type:'BOTANICAL / 03',title:'Botanical Extracts',copy:'Organic silhouettes and quiet green tones bring a softer, nature-inspired counterpoint to the formula.'}
};
const lab=document.getElementById('ingredient-lab');
document.querySelectorAll('.ingredient-tab').forEach(btn=>btn.addEventListener('click',()=>{
  const key=btn.dataset.ingredient, data=ingredientContent[key];lab.dataset.active=key;
  document.querySelectorAll('.ingredient-tab').forEach(b=>{const active=b===btn;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
  document.getElementById('lab-number').textContent=data.number;
  document.getElementById('ingredient-type').textContent=data.type;
  document.getElementById('ingredient-title').textContent=data.title;
  document.getElementById('ingredient-copy').textContent=data.copy;
  document.getElementById('ingredient-count').textContent=`0${data.number} — 03`;
}));

// Gallery lightbox.
const lightbox=document.getElementById('lightbox');
document.querySelectorAll('.gallery-tile').forEach((tile,i)=>tile.addEventListener('click',()=>{
  lightbox.classList.add('open');document.getElementById('lightbox-title').textContent=tile.dataset.title;
  const art=tile.querySelector('.gallery-art');document.querySelector('.lightbox-art').style.background=getComputedStyle(art).background;
}));
function closeLightbox(){lightbox.classList.remove('open');}
document.querySelector('.lightbox-close').addEventListener('click',closeLightbox);
lightbox.addEventListener('click',e=>{if(e.target===lightbox)closeLightbox();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLightbox();});

// Responsive navigation.
const menuButton=document.querySelector('.menu-toggle'), navLinks=document.querySelector('.nav nav');
menuButton.addEventListener('click',()=>{const open=navLinks.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));});
navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{navLinks.classList.remove('open');menuButton.setAttribute('aria-expanded','false');}));

// Subtle pointer dot on devices with a fine pointer.
const dot=document.getElementById('cursor-dot');
if(matchMedia('(hover: hover) and (pointer: fine)').matches){
  dot.style.opacity='1';window.addEventListener('pointermove',e=>{dot.style.left=e.clientX+'px';dot.style.top=e.clientY+'px';});
}

// Scroll-in polish without hiding content if JS/observer is unavailable.
if('IntersectionObserver' in window && !reducedMotion){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}}),{threshold:.12});
  document.querySelectorAll('.manifesto-grid,.essence-visual,.reveal-heading,.reveal-stage,.ingredients-top,.ingredient-lab,.texture-copy,.design-head,.ritual-step,.gallery-header,.gallery-tile,.product-final h2').forEach(el=>observer.observe(el));
  const style=document.createElement('style');style.textContent='.manifesto-grid,.essence-visual,.reveal-heading,.reveal-stage,.ingredients-top,.ingredient-lab,.texture-copy,.design-head,.ritual-step,.gallery-header,.gallery-tile,.product-final h2{opacity:.001;transform:translateY(22px);transition:opacity .9s ease,transform .9s ease}.in-view{opacity:1!important;transform:translateY(0)!important}';document.head.appendChild(style);
}

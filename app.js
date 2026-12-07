/* Horitzó Solar v2 — interfície */
'use strict';
const {D2R,R2D,norm360,wrap180,sunPos,wmmDeclination,buildHorizon,monthly,dayPath}=HC;
const $=id=>document.getElementById(id);
const fmt=(x,d=1)=>(x==null||isNaN(x))?'—':(+x).toFixed(d).replace('.',',');
const sgn=(x,d=1)=>(x>0?'+':'')+fmt(x,d);
const dirName=az=>['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'][Math.round(norm360(az)/22.5)%16];
const MES=['Gener','Febrer','Març','Abril','Maig','Juny','Juliol','Agost','Setembre','Octubre','Novembre','Desembre'];
const MES3=['gen.','febr.','març','abr.','maig','juny','jul.','ag.','set.','oct.','nov.','des.'];
const hhmm=d=>d?String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'):'—';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm=a=>{const m=Math.hypot(...a)||1;return a.map(v=>v/m)};

/* =====================================================================
   ESTAT: diversos projectes + ajustos del dispositiu
   ===================================================================== */
const PDEF={name:'',points:[],lat:null,lon:null,azMode:'decl',declAuto:true,decl:1.5,sunCals:[],elOff:0,compBias:0,
  ref:null,refLast:null,maxGap:30,gapMode:'interp',tilt:30,paz:180,kwp:3,loss:14,treeTransp:50};
const GDEF={smooth:12,pvStep:5,focalW:null,photos:false,chMonths:false,chClock:true,share:false,ar:true,pvOpt:false,pano:true};
const KEY='horitzo2';

/* Converteix un projecte de la v1 (o un .json antic) al format actual */
function fromV1(o){
  const p={...PDEF,id:uid(),created:Date.now()};
  p.points=(o.points||[]).map(q=>({...q,id:q.id||uid()}));
  p.lat=o.lat??null;p.lon=o.lon??null;p.name=o.site||o.name||'';
  p.azMode=o.azMode||'decl';p.decl=o.decl??1.5;p.declAuto=false; // conserva el valor manual que tenia
  if(o.sunAzOff!=null)p.sunCals=[{t:o.sunCalInfo?.t||Date.now(),off:o.sunAzOff,elo:o.elOff||0,sunEl:o.sunCalInfo?.sunEl??null}];
  else p.elOff=o.elOff||0;
  p.maxGap=o.maxGap??30;p.gapMode=o.gapMode||'interp';
  return p;
}
function loadDB(){
  let db=null;try{db=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!db||!db.projects){
    db={cur:null,projects:{},g:{...GDEF}};
    let old=null;try{old=JSON.parse(localStorage.getItem('horitzo'))}catch(e){}
    const p=old?fromV1(old):{...PDEF,id:uid(),created:Date.now()};
    if(old){db.g.smooth=old.smooth||12;db.g.pvStep=old.pvStep||5}
    db.projects[p.id]=p;db.cur=p.id;
  }
  db.g={...GDEF,...db.g};
  for(const id in db.projects)db.projects[id]={...PDEF,...db.projects[id],id};
  if(!db.projects[db.cur])db.cur=Object.keys(db.projects)[0];
  return db;
}
const DB=loadDB(), G=DB.g;
let S=DB.projects[DB.cur];
let ver=0;            // canvia quan canvien els punts
function save(){
  S.updated=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){toast('⚠ No s\'ha pogut desar: la memòria és plena. Exporta i esborra projectes antics.',5000)}
}
function touch(){ver++;save()}

/* ---------- Correccions ---------- */
let _dk='',_dv=0;
function wmmNow(){if(S.lat==null)return null;const k=S.lat+','+S.lon;if(k!==_dk){_dk=k;_dv=wmmDeclination(S.lat,S.lon,0)}return _dv}
const declNow=()=>S.declAuto&&S.lat!=null?wmmNow():(+S.decl||0);
const circMean=a=>{let x=0,y=0;a.forEach(v=>{x+=Math.cos(v*D2R);y+=Math.sin(v*D2R)});return Math.atan2(y,x)*R2D};
const sunCalOn=()=>S.azMode==='sun'&&S.sunCals.length>0;
const azCorr=()=>sunCalOn()?circMean(S.sunCals.map(c=>c.off)):declNow();
const elCorr=()=>sunCalOn()?S.sunCals.reduce((a,c)=>a+c.elo,0)/S.sunCals.length:(+S.elOff||0);
const trueAz=p=>norm360(p.magAz+azCorr());
const corrEl=p=>p.el+elCorr();
function sunSpread(){if(S.sunCals.length<2)return null;const m=circMean(S.sunCals.map(c=>c.off));return Math.max(...S.sunCals.map(c=>Math.abs(wrap180(c.off-m))))}

/* ---------- Perfil (amb memòria cau) ---------- */
let _H=null,_Hk='';
function H(){
  const k=[ver,S.id,azCorr().toFixed(3),elCorr().toFixed(3),S.maxGap,S.gapMode].join('|');
  if(k!==_Hk){_Hk=k;_H=buildHorizon(S.points.map(p=>({az:trueAz(p),el:corrEl(p),tree:p.tree})),{maxGap:S.maxGap,gapMode:S.gapMode})}
  return _H;
}
let _M=null,_Mk='';
function analysis(){
  if(S.lat==null||S.lon==null)return null;
  H();const k=[_Hk,S.lat,S.lon,S.tilt,S.paz,S.treeTransp].join('|');
  if(k!==_Mk){_Mk=k;_M=monthly(H(),{lat:S.lat,lon:S.lon,tilt:+S.tilt,az:+S.paz,treeTransp:(+S.treeTransp||0)/100})}
  return _M;
}

/* ---------- Desfer ---------- */
const undoStack=[];
function pushUndo(label){undoStack.push({pid:S.id,label,pts:JSON.stringify(S.points)});if(undoStack.length>50)undoStack.shift()}
function undo(){
  for(let i=undoStack.length-1;i>=0;i--)if(undoStack[i].pid===S.id){
    const u=undoStack.splice(i,1)[0];S.points=JSON.parse(u.pts);touch();refreshView();toast('↶ Desfet: '+u.label);return}
  toast('No hi ha res per desfer');
}

/* ---------- Fotos (IndexedDB) ---------- */
const IDB={
  _db:null,
  open(){return this._db||(this._db=new Promise((res,rej)=>{const r=indexedDB.open('horitzo-fotos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  async op(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const tx=db.transaction('p',mode);const rq=fn(tx.objectStore('p'));tx.oncomplete=()=>res(rq?rq.result:undefined);tx.onerror=()=>rej(tx.error)})},
  put(k,v){return this.op('readwrite',s=>s.put(v,k))},
  get(k){return this.op('readonly',s=>s.get(k))},
  del(k){return this.op('readwrite',s=>s.delete(k))},
  keys(){return this.op('readonly',s=>s.getAllKeys())}
};
async function grabPhoto(id){
  const v=$('video');if(!v.videoWidth)return false;
  const w=320,h=Math.round(w*v.videoHeight/v.videoWidth),c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.drawImage(v,0,0,w,h);
  g.strokeStyle='#f5b301';g.lineWidth=2;g.beginPath();g.moveTo(w/2-14,h/2);g.lineTo(w/2+14,h/2);g.moveTo(w/2,h/2-14);g.lineTo(w/2,h/2+14);g.stroke();
  const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.7));if(!b)return false;
  try{await IDB.put(id,b);return true}catch(e){return false}
}
async function prunePhotos(){ // esborra fotos de punts que ja no existeixen en cap projecte
  try{const used=new Set();Object.values(DB.projects).forEach(p=>{used.add('pano:'+p.id);p.points.forEach(q=>used.add(q.id))});
    const ks=await IDB.keys();for(const k of ks)if(!used.has(k))await IDB.del(k)}catch(e){}
}
const blobToData=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});

/* =====================================================================
   SENSORS
   ===================================================================== */
let buf=[],sensorAbs=false,lastEvt=0,started=false,stream=null,wakeLock=null,curView='mesura';
function onOri(e){
  if(e.alpha==null)return;
  let a=e.alpha;
  if(e.webkitCompassHeading!=null){a=360-e.webkitCompassHeading;sensorAbs=true}
  else if(e.type==='deviceorientationabsolute'||e.absolute)sensorAbs=true;
  const cA=Math.cos(a*D2R),sA=Math.sin(a*D2R),cB=Math.cos(e.beta*D2R),sB=Math.sin(e.beta*D2R),cG=Math.cos(e.gamma*D2R),sG=Math.sin(e.gamma*D2R);
  // Eixos del dispositiu en coordenades terrestres (x=Est, y=Nord, z=Amunt):
  // f = direcció de la càmera posterior (-Z), u = part de dalt del mòbil (+Y)
  const f=[-cA*sG-sA*sB*cG,-sA*sG+cA*sB*cG,-cB*cG];
  const u=[-sA*cB,cA*cB,sB];
  const t=performance.now();lastEvt=t;
  buf.push({t,f,u});if(buf.length>120)buf.shift();
}
function current(nWant){
  const n=Math.max(1,Math.min(nWant||+G.smooth||12,buf.length));
  const s=buf.slice(-n);if(!s.length)return null;
  let f=[0,0,0],u=[0,0,0];
  s.forEach(v=>{for(let i=0;i<3;i++){f[i]+=v.f[i];u[i]+=v.u[i]}});
  f=nrm(f);
  let spread=0;s.forEach(v=>{const d=Math.acos(Math.min(1,dot(v.f,f)))*R2D;if(d>spread)spread=d});
  const k=dot(u,f);u=nrm([u[0]-k*f[0],u[1]-k*f[1],u[2]-k*f[2]]);
  const raw=norm360(Math.atan2(f[0],f[1])*R2D);
  return {raw,magAz:norm360(raw-(+S.compBias||0)),el:Math.asin(Math.max(-1,Math.min(1,f[2])))*R2D,spread,f,u,n:s.length};
}

async function startCamera(){
  if(stream||!started)return;
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
    if(curView!=='mesura'||document.visibilityState!=='visible'){stopCamera();return}
    $('video').srcObject=stream;
  }catch(e){toast('No s\'ha pogut obrir la càmera: '+e.message,4000)}
}
function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null}}
async function lockScreen(){try{if('wakeLock' in navigator&&!wakeLock){wakeLock=await navigator.wakeLock.request('screen');wakeLock.addEventListener('release',()=>wakeLock=null)}}catch(e){}}

async function start(){
  $('btnStart').disabled=true;
  try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(e){}
  if('ondeviceorientationabsolute' in window)addEventListener('deviceorientationabsolute',onOri);
  else addEventListener('deviceorientation',onOri);
  started=true;
  await startCamera();
  if(S.lat==null)gps(true);
  lockScreen();
  $('start').style.display='none';
  setTimeout(()=>{if(!lastEvt)warn('No arriben dades dels sensors d\'orientació. Fes servir Chrome a Android, amb HTTPS.')},2500);
}
function gps(silent){
  if(!navigator.geolocation){if(!silent)toast('GPS no disponible');return}
  if(!silent)toast('Buscant la ubicació…',8000);
  navigator.geolocation.getCurrentPosition(p=>{
    S.lat=+p.coords.latitude.toFixed(5);S.lon=+p.coords.longitude.toFixed(5);save();fillSettings();
    toast('📍 Ubicació: '+S.lat+', '+S.lon+' (±'+Math.round(p.coords.accuracy)+' m)',2500);
  },e=>{if(!silent)toast('Error de GPS: '+e.message,3000)},{enableHighAccuracy:true,timeout:15000});
}

/* =====================================================================
   AVISOS
   ===================================================================== */
let msgT;
function toast(t,ms=1800,act,fn){
  const m=$('msg');m.innerHTML='';
  const sp=document.createElement('span');sp.textContent=t;m.appendChild(sp);
  if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{m.style.display='none';fn()};m.appendChild(b)}
  m.style.display='block';clearTimeout(msgT);msgT=setTimeout(()=>m.style.display='none',ms);
}
function warn(t){const w=$('warn');w.textContent=t||'';w.style.display=t?'block':'none'}

/* =====================================================================
   PANTALLA DE MESURA
   ===================================================================== */
let treeMode=false, mode=null;
const sweep={on:false,buf:[],timer:null};

function loop(){
  requestAnimationFrame(loop);
  if(curView!=='mesura'||!started)return;
  const c=current();
  $('hN').textContent=S.points.length+' punts';
  $('hCal').textContent=sunCalOn()?'☀ calibrat'+(S.sunCals.length>1?' ×'+S.sunCals.length:''):'decl. '+sgn(declNow())+'°';
  $('hProj').textContent=S.name||'';
  if(!c)return;
  const az=norm360(c.magAz+azCorr()), el=c.el+elCorr();
  $('hAz').textContent=fmt(az)+'°';$('hAzDir').textContent=dirName(az);
  $('hEl').textContent=fmt(el)+'°';
  $('hHor').textContent='perfil: '+fmt(H().at(az))+'°';
  const ok=c.spread<0.6, mid=c.spread<1.5;
  $('stab').style.background=ok?'var(--ok)':mid?'var(--acc)':'var(--bad)';
  $('stabTxt').textContent=sweep.on?'escombrant':ok?'estable':mid?'quasi':'en moviment';
  if(!sensorAbs&&lastEvt)warn('Atenció: el sensor no dona l\'orientació absoluta (nord). Els azimuts no seran fiables.');
  else if(performance.now()-lastEvt>1500&&lastEvt)warn('Els sensors no responen.');
  else warn('');
  if(sweep.on)sweepTick();
  drawStrip(az,el);
  drawAR(current(5));
  if(G.pano&&stream&&!document.hidden)panoTick();
}

/* ---------- Captura i escombrat ---------- */
function capture(){
  const c=current();if(!c){toast('Sense dades dels sensors');return}
  if(c.spread>3){toast('Mantén el mòbil quiet');return}
  pushUndo('captura');
  const p={id:uid(),magAz:+c.magAz.toFixed(2),el:+c.el.toFixed(2),t:Date.now()};
  if(treeMode)p.tree=true;
  S.points.push(p);touch();
  if(navigator.vibrate)navigator.vibrate(35);
  if(G.photos)grabPhoto(p.id).then(ok=>{if(ok){p.photo=true;save()}});
  toast((treeMode?'🌳':'✓')+' Punt '+S.points.length+': '+fmt(trueAz(p))+'° / '+fmt(corrEl(p))+'°',1100);
}
function startSweep(){
  sweep.timer=null;sweep.on=true;sweep.buf=[];
  $('shoot').classList.add('rec');$('shoot').textContent='● REC';
  if(navigator.vibrate)navigator.vibrate(60);
  toast('Escombrant: resegueix la silueta i deixa anar el botó per acabar',2200);
}
function sweepTick(){
  const c=current(4);if(!c||c.spread>6)return;
  const L=sweep.buf[sweep.buf.length-1];
  if(!L||Math.abs(wrap180(c.magAz-L.magAz))>=0.4||Math.abs(c.el-L.el)>=0.8)sweep.buf.push({magAz:c.magAz,el:c.el,t:Date.now()});
}
function endSweep(){
  sweep.on=false;$('shoot').classList.remove('rec');$('shoot').textContent='CAPTURA';
  const b=sweep.buf;sweep.buf=[];
  if(b.length<3){toast('Escombrat massa curt. Mantén premut i mou el mòbil lentament.',2500);return}
  // azimut desplegat (per si es creua el nord)
  const u=[b[0].magAz];for(let i=1;i<b.length;i++)u.push(u[i-1]+wrap180(b[i].magAz-b[i-1].magAz));
  const lo=Math.min(...u),hi=Math.max(...u),span=hi-lo;
  if(span<1){toast('Escombrat massa curt',2000);return}
  pushUndo('escombrat');
  // substitueix els punts antics de l'arc escombrat
  const removed=S.points.length;
  S.points=S.points.filter(p=>span<359&&norm360(p.magAz-lo)>span);
  // un punt per grau: el més alt (la silueta)
  const bins=new Map();
  b.forEach((q,i)=>{const k=Math.floor(u[i]-lo);const cur=bins.get(k);if(!cur||q.el>cur.el)bins.set(k,{magAz:norm360(u[i]),el:q.el,t:q.t})});
  bins.forEach(v=>{const p={id:uid(),magAz:+v.magAz.toFixed(2),el:+v.el.toFixed(2),t:v.t,sweep:true};if(treeMode)p.tree=true;S.points.push(p)});
  touch();
  if(navigator.vibrate)navigator.vibrate([30,40,30]);
  const rep=removed-(S.points.length-bins.size);
  toast(`✓ Escombrat: ${bins.size} punts en ${fmt(span,0)}°`+(rep>0?` (substitueix ${rep} punts antics)`:''),2800,'Desfer',undo);
}
const shoot=$('shoot');
shoot.addEventListener('contextmenu',e=>e.preventDefault());
shoot.addEventListener('pointerdown',e=>{
  e.preventDefault();if(mode)return;
  try{shoot.setPointerCapture(e.pointerId)}catch(_){}
  clearTimeout(sweep.timer);sweep.timer=setTimeout(startSweep,350);
});
const shootUp=()=>{
  if(sweep.timer){clearTimeout(sweep.timer);sweep.timer=null;capture()}
  else if(sweep.on)endSweep();
};
shoot.addEventListener('pointerup',shootUp);
shoot.addEventListener('pointercancel',()=>{clearTimeout(sweep.timer);sweep.timer=null;if(sweep.on)endSweep()});

/* ---------- Franja inferior ---------- */
function drawStrip(az,el){
  const cv=$('strip'),dpr=devicePixelRatio||1,W=cv.clientWidth,Hh=cv.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr)}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,Hh);
  const hz=H(),span=80,yMax=Math.max(40,Math.ceil((el+10)/10)*10),yMin=-5;
  const X=a=>W/2+wrap180(a-az)/span*W, Y=e=>Hh-6-(e-yMin)/(yMax-yMin)*(Hh-14);
  g.strokeStyle='#ffffff22';g.fillStyle='#ccc';g.font='10px sans-serif';g.lineWidth=1;
  for(let a=Math.ceil((az-span/2)/10)*10;a<=az+span/2;a+=10){const x=X(a);g.beginPath();g.moveTo(x,0);g.lineTo(x,Hh);g.stroke();
    const n=norm360(a);g.fillText(n%45===0?dirName(n):n+'',x+2,10)}
  g.strokeStyle='#ffffff55';g.beginPath();g.moveTo(0,Y(0));g.lineTo(W,Y(0));g.stroke();
  const lineOf=(fn)=>{g.beginPath();for(let i=0;i<=W;i+=2){const a=az-span/2+i/W*span;const y=Y(fn(a));i?g.lineTo(i,y):g.moveTo(i,y)}};
  lineOf(a=>hz.at(a));g.lineTo(W,Hh);g.lineTo(0,Hh);g.closePath();g.fillStyle='#8892a055';g.fill();
  if(hz.hasTree){g.save();lineOf(a=>hz.at(a));for(let i=W;i>=0;i-=2){const a=az-span/2+i/W*span;g.lineTo(i,Y(hz.solidAt(a)))}g.closePath();g.fillStyle='#3ccf6e55';g.fill();g.restore()}
  lineOf(a=>hz.at(a));g.strokeStyle='#c7cfd9';g.stroke();
  S.points.forEach(p=>{const ta=trueAz(p);if(Math.abs(wrap180(ta-az))<=span/2){g.fillStyle=p.tree?'#3ccf6e':'#f5b301';g.beginPath();g.arc(X(ta),Y(corrEl(p)),p.sweep?2:3,0,7);g.fill()}});
  if(sweep.on){g.fillStyle='#ff5a5a';sweep.buf.forEach(q=>{const ta=norm360(q.magAz+azCorr());if(Math.abs(wrap180(ta-az))<=span/2){g.beginPath();g.arc(X(ta),Y(q.el+elCorr()),2,0,7);g.fill()}})}
  g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(W/2,Y(el),5,0,7);g.stroke();
  g.beginPath();g.moveTo(W/2,0);g.lineTo(W/2,Hh);g.strokeStyle='#ffffff88';g.stroke();
}

/* ---------- Realitat augmentada: sol i perfil sobre la càmera ---------- */
let arPaths=null,arKey='';
function getArPaths(){
  const y=new Date().getFullYear(),k=[S.lat,S.lon,y].join();
  if(k!==arKey){arKey=k;arPaths=[
    {lab:'21 juny',col:'#ff8c3a',pts:dayPath(y,5,21,S.lat,S.lon,5)},
    {lab:'equinocci',col:'#3ccf6e',pts:dayPath(y,2,20,S.lat,S.lon,5)},
    {lab:'21 des.',col:'#4ea1ff',pts:dayPath(y,11,21,S.lat,S.lon,5)}]}
  return arPaths;
}
function focalPx(W,Hh){
  if(G.focalW)return G.focalW*W;
  const v=$('video'),vw=v.videoWidth,vh=v.videoHeight,fovL=66*D2R; // valor típic de la càmera principal d'un mòbil
  if(vw&&vh){const sc=Math.max(W/vw,Hh/vh);return (Math.max(vw,vh)/2)/Math.tan(fovL/2)*sc}
  return (Math.max(W,Hh)/2)/Math.tan(fovL/2);
}
function drawAR(c){
  const cv=$('ar'),dpr=devicePixelRatio||1,W=cv.clientWidth,Hh=cv.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(Hh*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr)}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,Hh);
  if(!c)return;
  const showSun=mode==='sun', showAll=G.ar;
  if(!showAll&&!showSun)return;
  const Zd=[-c.f[0],-c.f[1],-c.f[2]],Yd=c.u,Xd=cross(Yd,Zd);
  const fp=focalPx(W,Hh);
  const rot=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*D2R, cr=Math.cos(rot), sr=Math.sin(rot);
  const ac=azCorr()-(+S.compBias||0), ec=elCorr();
  // (azimut geogràfic, elevació corregida) → píxel de pantalla
  const P=(A,E)=>{
    const az=(A-ac)*D2R, el=(E-ec)*D2R, ce=Math.cos(el);
    const w=[ce*Math.sin(az),ce*Math.cos(az),Math.sin(el)];
    const dz=dot(w,c.f);if(dz<0.08)return null;
    let sx=dot(w,Xd)/dz, sy=dot(w,Yd)/dz;
    const x=sx*cr-sy*sr, y=sx*sr+sy*cr;
    return [W/2+fp*x,Hh/2-fp*y];
  };
  const poly=(pts)=>{g.beginPath();let pen=false,prev=null;
    for(const [A,E] of pts){const q=P(A,E);
      if(!q||Math.abs(q[0])>3*W||Math.abs(q[1])>3*Hh||(prev&&Math.hypot(q[0]-prev[0],q[1]-prev[1])>W)){pen=false;prev=null;continue}
      pen?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);pen=true;prev=q}
    g.stroke()};
  g.lineJoin='round';g.font='bold 12px sans-serif';g.textAlign='center';
  const label=(t,x,y,col)=>{g.lineWidth=3;g.strokeStyle='#000a';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)};
  if(showAll){
    // horitzó geomètric (0°) i punts cardinals
    g.setLineDash([6,6]);g.strokeStyle='#ffffff70';g.lineWidth=1;
    const h0=[];for(let a=0;a<=360;a+=2)h0.push([a,0]);poly(h0);g.setLineDash([]);
    for(let a=0;a<360;a+=45){const q=P(a,0);if(q)label(dirName(a),q[0],q[1]+16,'#fff')}
    // perfil mesurat
    if(S.points.length>1){const hz=H(),pr=[];for(let a=0;a<=360;a+=1)pr.push([a,hz.at(a)]);g.strokeStyle='#e8ecf1';g.lineWidth=2;poly(pr)}
    S.points.forEach(p=>{const q=P(trueAz(p),corrEl(p));if(q){g.fillStyle=p.tree?'#3ccf6e':'#f5b301';g.beginPath();g.arc(q[0],q[1],p.sweep?2.5:4,0,7);g.fill()}});
    // trajectòries solars amb les hores del rellotge
    if(S.lat!=null)getArPaths().forEach(pa=>{
      g.strokeStyle=pa.col;g.lineWidth=2.5;poly(pa.pts.filter(s=>s.el>-1).map(s=>[s.az,s.el]));
      pa.pts.forEach(s=>{if(s.hourMark==null||s.el<0)return;const q=P(s.az,s.el);if(!q)return;
        g.fillStyle=pa.col;g.beginPath();g.arc(q[0],q[1],3.5,0,7);g.fill();label(s.hourMark+'h',q[0],q[1]-8,pa.col)});
    });
    if(sweep.on&&sweep.buf.length){g.strokeStyle='#ff5a5a';g.lineWidth=3;poly(sweep.buf.map(q=>[norm360(q.magAz+azCorr()),q.el+ec]))}
  }
  // posició del sol ara
  if(S.lat!=null){
    const s=sunPos(new Date(),S.lat,S.lon);
    if(s.el>-2){const q=P(s.az,s.el);if(q){
      const r=Math.max(12,fp*Math.tan(0.6*D2R));
      g.strokeStyle='#ffd400';g.lineWidth=2.5;g.setLineDash(showSun?[5,4]:[]);g.beginPath();g.arc(q[0],q[1],r,0,7);g.stroke();g.setLineDash([]);
      label(showSun?'sol (previst)':'☀ ara',q[0],q[1]-r-6,'#ffd400')}
      else if(showSun){ // fletxa cap al sol si és fora de pantalla
        g.fillStyle='#ffd400';label('☀ el sol és '+(wrap180(s.az-norm360(c.magAz+azCorr()))>0?'a la dreta →':'← a l\'esquerra'),W/2,Hh*0.36,'#ffd400')}
    }
  }
}

/* ---------- Panoràmica: es construeix sola mentre apuntes la càmera ----------
   Projecció equirectangular en coordenades magnètiques (com els punts): columna = azimut magnètic,
   fila = elevació del sensor. Així, si després canvia la correcció d'azimut, la foto es desplaça igual que els punts. */
const PANO={ppd:6,elMin:-20,elMax:75};
PANO.W=360*PANO.ppd;PANO.H=(PANO.elMax-PANO.elMin)*PANO.ppd;
const pano={pid:null,cv:null,g:null,img:null,q:null,has:false,dirty:false,last:0,saveT:null,sc:null,sg:null,rs:null,rc:null,gen:0};
function panoReset(){
  if(!pano.cv){pano.cv=document.createElement('canvas');pano.cv.width=PANO.W;pano.cv.height=PANO.H;pano.g=pano.cv.getContext('2d',{willReadFrequently:true});
    pano.rs=new Float32Array(PANO.H);pano.rc=new Float32Array(PANO.H);
    for(let j=0;j<PANO.H;j++){const e=(PANO.elMax-(j+0.5)/PANO.ppd)*D2R;pano.rs[j]=Math.sin(e);pano.rc[j]=Math.cos(e)}}
  pano.g.clearRect(0,0,PANO.W,PANO.H);pano.img=pano.g.createImageData(PANO.W,PANO.H);pano.q=new Uint8Array(PANO.W*PANO.H);pano.has=false;pano.dirty=false;
}
async function panoLoad(pid){
  panoSave();const gen=++pano.gen;panoReset();pano.pid=pid;
  try{const b=await IDB.get('pano:'+pid);if(!b||gen!==pano.gen)return;
    const bm=await createImageBitmap(b);if(gen!==pano.gen)return;
    pano.g.drawImage(bm,0,0,PANO.W,PANO.H);pano.img=pano.g.getImageData(0,0,PANO.W,PANO.H);
    const d=pano.img.data;for(let k=0;k<pano.q.length;k++)if(d[k*4+3]>0)pano.q[k]=90; // les fotos noves i centrades poden substituir les antigues
    pano.has=true;if(curView==='grafic')renderPano();
  }catch(e){}
}
function panoSave(){
  clearTimeout(pano.saveT);if(!pano.dirty||!pano.pid)return;
  pano.dirty=false;const pid=pano.pid;
  pano.cv.toBlob(b=>{if(b)IDB.put('pano:'+pid,b).catch(()=>{})},'image/webp',0.85);
}
function panoTick(){
  const now=performance.now();if(now-pano.last<220)return;
  const v=$('video'),vw=v.videoWidth,vh=v.videoHeight;if(!vw||!vh||v.readyState<2||!pano.pid)return;
  const c=current(3);if(!c||c.spread>1.2||c.el>58||c.el<-50)return;
  pano.last=now;
  // fotograma reduït (costat llarg 480 px)
  const k=480/Math.max(vw,vh),sw=Math.round(vw*k),sh=Math.round(vh*k);
  if(!pano.sc){pano.sc=document.createElement('canvas');pano.sg=pano.sc.getContext('2d',{willReadFrequently:true})}
  if(pano.sc.width!==sw||pano.sc.height!==sh){pano.sc.width=sw;pano.sc.height=sh}
  pano.sg.drawImage(v,0,0,sw,sh);const src=pano.sg.getImageData(0,0,sw,sh).data;
  // mateix model de càmera que la realitat augmentada
  const Wd=$('ar').clientWidth||vw,Hd=$('ar').clientHeight||vh,scr=Math.max(Wd/vw,Hd/vh);
  const fv=focalPx(Wd,Hd)/scr*k;
  const f=c.f,Yd=c.u,Xd=cross(Yd,[-f[0],-f[1],-f[2]]);
  const rot=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*D2R,cr=Math.cos(rot),sr=Math.sin(rot);
  const bias=+S.compBias||0,camAz=c.magAz;
  // límits del fotograma en azimut/elevació
  let a0=1e9,a1=-1e9,e0=1e9,e1=-1e9;
  for(let t=0;t<=16;t++){const s=t/16;for(const [px,py] of [[s*sw,0],[s*sw,sh],[0,s*sh],[sw,s*sh]]){
    const x=(px-sw/2)/fv,y=(sh/2-py)/fv,sx=x*cr+y*sr,sy=-x*sr+y*cr;
    const d=nrm([f[0]+sx*Xd[0]+sy*Yd[0],f[1]+sx*Xd[1]+sy*Yd[1],f[2]+sx*Xd[2]+sy*Yd[2]]);
    const da=wrap180(Math.atan2(d[0],d[1])*R2D-bias-camAz),el=Math.asin(Math.max(-1,Math.min(1,d[2])))*R2D;
    a0=Math.min(a0,da);a1=Math.max(a1,da);e0=Math.min(e0,el);e1=Math.max(e1,el)}}
  if(a1-a0>170)return;
  const P=PANO.ppd,j0=Math.max(0,Math.floor((PANO.elMax-e1)*P)),j1=Math.min(PANO.H-1,Math.ceil((PANO.elMax-e0)*P));
  if(j1<j0)return;
  const i0=Math.floor((camAz+a0)*P),i1=Math.ceil((camAz+a1)*P),nc=i1-i0+1;
  const cs=new Float32Array(nc),cc=new Float32Array(nc);
  for(let n=0;n<nc;n++){const a=((i0+n+0.5)/P+bias)*D2R;cs[n]=Math.sin(a);cc[n]=Math.cos(a)}
  const D=pano.img.data,Q=pano.q,hw=sw/2,hh=sh/2;
  for(let j=j0;j<=j1;j++){
    const se=pano.rs[j],ce=pano.rc[j],row=j*PANO.W;
    for(let n=0;n<nc;n++){
      const w0=ce*cs[n],w1=ce*cc[n];
      const dz=w0*f[0]+w1*f[1]+se*f[2];if(dz<0.3)continue;
      const sx=(w0*Xd[0]+w1*Xd[1]+se*Xd[2])/dz,sy=(w0*Yd[0]+w1*Yd[1]+se*Yd[2])/dz;
      const px=hw+fv*(sx*cr-sy*sr),py=hh-fv*(sx*sr+sy*cr);
      if(px<0.5||py<0.5||px>sw-1.5||py>sh-1.5)continue;
      const q=255-Math.round(190*Math.max(Math.abs(px-hw)/hw,Math.abs(py-hh)/hh)); // millor com més a prop del centre
      let col=(i0+n)%PANO.W;if(col<0)col+=PANO.W;
      const idx=row+col;if(q<Q[idx])continue;
      Q[idx]=q;
      const x0=px|0,y0=py|0,fx=px-x0,fy=py-y0,s0=(y0*sw+x0)*4,s1=s0+sw*4,o=idx*4;
      for(let ch=0;ch<3;ch++){const t=src[s0+ch]+(src[s0+4+ch]-src[s0+ch])*fx,b=src[s1+ch]+(src[s1+4+ch]-src[s1+ch])*fx;D[o+ch]=t+(b-t)*fy}
      D[o+3]=255;
    }
  }
  // actualitza el canvas només a la zona tocada (pot creuar el nord)
  const dy=j0,dh=j1-j0+1;let s=((i0%PANO.W)+PANO.W)%PANO.W;
  if(nc>=PANO.W)pano.g.putImageData(pano.img,0,0,0,dy,PANO.W,dh);
  else if(s+nc<=PANO.W)pano.g.putImageData(pano.img,0,0,s,dy,nc,dh);
  else{pano.g.putImageData(pano.img,0,0,s,dy,PANO.W-s,dh);pano.g.putImageData(pano.img,0,0,0,dy,s+nc-PANO.W,dh)}
  pano.has=true;pano.dirty=true;clearTimeout(pano.saveT);pano.saveT=setTimeout(panoSave,4000);
}
function panoCoverage(){ // % de l'horitzó (franja de 0° a 10°) amb imatge
  if(!pano.has)return 0;const j0=Math.round((PANO.elMax-10)*PANO.ppd),j1=Math.round(PANO.elMax*PANO.ppd);let n=0;
  for(let i=0;i<PANO.W;i++){for(let j=j0;j<=j1;j+=6)if(pano.q[j*PANO.W+i]){n++;break}}
  return n/PANO.W*100;
}
// Dibuixa la panoràmica amb el perfil, els punts i les trajectòries del sol (azimut geogràfic 0–360°)
function drawPano(cv,opt={}){
  const ppd=opt.ppd||4,dpr=opt.dpr||1,fs=opt.fs||12,top=opt.top||0,bot=opt.bot||0;
  const lat=S.lat!=null?S.lat:41.4,lon=S.lon!=null?S.lon:2.17,clock=G.chClock&&S.lon!=null;
  const paths=chartPaths(lat,lon,clock),hz=H(),ac=azCorr(),ec=elCorr();
  const sunMax=Math.max(...paths.map(p=>Math.max(...p.pts.map(q=>q.el))));
  const elHi=Math.min(90,Math.max(40,Math.ceil((sunMax+10)/5)*5)),elLo=-10;
  const W=360*ppd,Hh=(elHi-elLo)*ppd+top+bot;
  cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);
  if(opt.css!==false){cv.style.width=W+'px';cv.style.height=Hh+'px'}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#0d1014';g.fillRect(0,0,W,Hh);
  const X=a=>norm360(a)*ppd,Y=e=>top+(elHi-e)*ppd;
  g.save();g.beginPath();g.rect(0,top,W,Hh-top-bot);g.clip();
  if(pano.has){ // la foto: azimut geogràfic = magnètic + correcció
    const sc=ppd/PANO.ppd,dx=norm360(ac)*ppd,dy=Y(PANO.elMax+ec);
    g.imageSmoothingQuality='high';
    for(const o of [dx-W,dx])g.drawImage(pano.cv,o,dy,W,PANO.H*sc);
    g.fillStyle='#0000002a';g.fillRect(0,0,W,Hh);
  }
  g.lineWidth=1;g.font=(fs-1)+'px sans-serif';
  for(let a=0;a<360;a+=10){g.strokeStyle=a%90===0?'#ffffff55':'#ffffff1c';g.beginPath();g.moveTo(X(a)+0.5,top);g.lineTo(X(a)+0.5,Hh-bot);g.stroke()}
  for(let e=-10;e<=elHi;e+=10){g.strokeStyle=e===0?'#ffffff66':'#ffffff1c';g.setLineDash(e===0?[6,5]:[]);g.beginPath();g.moveTo(0,Y(e));g.lineTo(W,Y(e));g.stroke()}
  g.setLineDash([]);
  const label=(t,x,y,col,al='center',font)=>{g.font=font||('bold '+fs+'px sans-serif');g.textAlign=al;g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#000b';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)};
  // perfil i punts
  if(S.points.length>1){
    const line=fn=>{g.beginPath();for(let a=0;a<=360;a+=0.5){const x=a*ppd,y=Y(fn(a===360?0:a));a?g.lineTo(x,y):g.moveTo(x,y)}};
    if(!pano.has){line(a=>hz.at(a));g.lineTo(W,Y(elLo));g.lineTo(0,Y(elLo));g.closePath();g.fillStyle='#8892a066';g.fill()}
    line(a=>hz.at(a));g.strokeStyle='#000a';g.lineWidth=4;g.stroke();g.strokeStyle='#e8ecf1';g.lineWidth=1.8;g.stroke();
  }
  S.points.forEach(p=>{const x=X(trueAz(p)),y=Y(corrEl(p));g.fillStyle='#000a';g.beginPath();g.arc(x,y,p.sweep?3:4.5,0,7);g.fill();
    g.fillStyle=p.tree?'#3ccf6e':'#f5b301';g.beginPath();g.arc(x,y,p.sweep?2:3.5,0,7);g.fill()});
  // trajectòries del sol amb les hores
  paths.forEach(pa=>{
    const segs=[];let cur=[];
    pa.pts.forEach(s=>{if(s.el<elLo){if(cur.length)segs.push(cur);cur=[];return}const x=X(s.az);if(cur.length&&Math.abs(x-cur[cur.length-1][0])>W/2){segs.push(cur);cur=[]}cur.push([x,Y(s.el)])});
    if(cur.length)segs.push(cur);
    segs.forEach(sg=>{g.beginPath();sg.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle='#000a';g.lineWidth=4.5;g.stroke();g.strokeStyle=pa.col;g.lineWidth=2.5;g.stroke()});
    pa.pts.forEach(s=>{if(s.hourMark==null||s.el<0)return;const x=X(s.az),y=Y(s.el);
      g.fillStyle=pa.col;g.beginPath();g.arc(x,y,3.5,0,7);g.fill();
      if(pa.labels)label(s.hourMark+'h',x,y-7,pa.col)});
  });
  // orientació de les plaques
  g.setLineDash([5,5]);g.strokeStyle='#ff5a5a';g.lineWidth=1.5;g.beginPath();g.moveTo(X(+S.paz||180),top);g.lineTo(X(+S.paz||180),Hh-bot);g.stroke();g.setLineDash([]);
  // escales
  for(let a=0;a<360;a+=30)label(a%90===0?['N','E','S','O'][a/90]:a+'°',X(a)+(a===0?14:0),top+fs+4,'#fff');
  for(let a=0;a<360;a+=90)for(let e=10;e<elHi-6;e+=10)label(e+'°',X(a)+4,Y(e)-3,'#ffffffb0','left',(fs-2)+'px sans-serif');
  if(!pano.has)label('Encara no hi ha foto: a Mesura, amb 🖼 activat, apunta la càmera a tot l\'horitzó.',W/2,Y(elLo+4),'#ffd400');
  g.restore();
  return {W,Hh,paths,X,Y};
}
function renderPano(){
  const cv=$('panoCv');if(!cv)return;
  drawPano(cv,{ppd:4,dpr:Math.min(2,devicePixelRatio||1)});
  const wrap=$('panoWrap');if(!wrap.dataset.init){wrap.dataset.init=1;wrap.scrollLeft=(cv.clientWidth-wrap.clientWidth)/2}
  $('panoInfo').innerHTML=pano.has?`Hi ha foto del ${fmt(panoCoverage(),0)} % de l'horitzó. Llisca per veure-la sencera. Les corbes són el recorregut del sol i els punts grocs/verds, les teves captures.`:
    'La panoràmica es construeix sola a la pantalla <b>Mesura</b> mentre apuntes la càmera (botó 🖼 activat). Gira lentament per tot l\'horitzó.';
}
function panoExport(){
  const ppd=5,top=110,bot=60,c=document.createElement('canvas');
  const r=drawPano(c,{ppd,fs:15,top,bot,css:false});const g=c.getContext('2d');
  g.fillStyle='#111418';g.fillRect(0,0,r.W,top);g.fillRect(0,r.Hh-bot,r.W,bot);
  g.textAlign='left';g.fillStyle='#f5b301';g.font='bold 36px sans-serif';g.fillText('☀ Panoràmica de l\'horitzó',24,50);
  g.fillStyle='#fff';g.font='21px sans-serif';
  g.fillText((S.name||'Emplaçament sense nom')+' · '+new Date().toLocaleDateString('ca',{day:'numeric',month:'long',year:'numeric'})+(S.lat!=null?` · lat. ${fmt(S.lat,4)}°, lon. ${fmt(S.lon,4)}°`:'')+` · correcció d'azimut ${correctionText()}`,24,88);
  let x=24;const y=r.Hh-bot/2+7;g.font='19px sans-serif';
  const leg=[['#e8ecf1','Perfil mesurat'],['#f5b301','Punts']];
  if(G.chMonths)leg.push(['#62c4c9','Sol el dia 21 de cada mes']);else leg.push(['#ff8c3a','21 juny'],['#3ccf6e','Equinoccis'],['#4ea1ff','21 des.']);
  leg.push(['#ff5a5a','Orientació plaques'],['#aaa','Hores en '+(G.chClock&&S.lon!=null?'hora oficial':'hora solar')]);
  leg.forEach(([col,t])=>{g.fillStyle=col;g.fillRect(x,y-9,26,6);g.fillStyle='#ddd';g.fillText(t,x+34,y);x+=g.measureText(t).width+60});
  return c;
}
$('tPano').onclick=()=>{G.pano=!G.pano;save();updTools();toast(G.pano?'🖼 Panoràmica activada: apunta la càmera a tot l\'horitzó i es construeix sola':'Panoràmica en pausa',2600)};
$('btnPanoShare').onclick=()=>{if(!pano.has&&S.points.length<2){toast('Encara no hi ha panoràmica ni punts');return}panoExport().toBlob(b=>out(fname('jpg','_panoramica'),b),'image/jpeg',0.9)};
$('btnPanoDel').onclick=()=>{if(!pano.has)return;if(!confirm('Vols esborrar la foto panoràmica d\'aquest projecte? Els punts no s\'esborren.'))return;
  pano.gen++;panoReset();IDB.del('pano:'+S.id).catch(()=>{});renderPano();toast('Panoràmica esborrada')};

/* ---------- Barra de modes (calibratges) ---------- */
function setMode(m,html,btns=[]){
  mode=m;$('modeTxt').innerHTML=html;const box=$('modeBtns');box.innerHTML='';
  btns.forEach(([l,fn,cls])=>{const b=document.createElement('button');b.className='b '+(cls||'');b.textContent=l;b.onclick=fn;box.appendChild(b)});
  $('modeBar').style.display=m?'block':'none';$('bottom').style.display=m?'none':'block';
  $('guides').style.display=m&&m.startsWith('fov')?'block':'none';
}
const endMode=()=>setMode(null,'');
function needStarted(){if(!started){show('mesura');toast('Primer prem «Iniciar càmera i sensors»',2500);return false}return true}
function stableReading(max=2){const c=current();if(!c){toast('Sense dades dels sensors');return null}if(c.spread>max){toast('Mantén el mòbil quiet');return null}return c}

/* Calibratge amb el sol */
function openSun(){
  if(S.lat==null){toast('Primer cal la ubicació (GPS o Ajustos)',2500);gps();return}
  const s=sunPos(new Date(),S.lat,S.lon);
  if(s.el<3){toast('El sol és massa baix o ja s\'ha post ('+fmt(s.el)+'°)',2800);return}
  show('mesura');if(!needStarted())return;
  const hi=s.el>45;
  setMode('sun',`☀ Apunta la creu al <b>centre del sol</b> a través de la pantalla. <b>No miris el sol directament.</b> El cercle discontinu mostra on hauria de ser amb la correcció actual.<br><small>Sol ara: azimut ${fmt(s.az)}°, elevació ${fmt(s.el)}° · calibratges fets: ${S.sunCals.length}${hi?'<br>⚠ El sol és alt: el calibratge serà menys precís per a l\'horitzó. Si pots, repeteix-lo quan sigui per sota de 35–40°.':''}</small>`,
    [['Cancel·lar',endMode],['Calibrar',doSunCal,'pri']]);
}
function doSunCal(){
  const c=stableReading(2);if(!c)return;
  const s=sunPos(new Date(),S.lat,S.lon);
  const off=wrap180(s.az-c.magAz), elo=s.el-c.el;
  S.sunCals.push({t:Date.now(),off:+off.toFixed(2),elo:+elo.toFixed(2),sunEl:+s.el.toFixed(1)});S.azMode='sun';
  touch();endMode();fillSettings();
  let t=`☀ Calibratge ${S.sunCals.length}: azimut ${sgn(off)}°, elevació ${sgn(elo)}°`;
  const sp=sunSpread();
  if(sp!=null){t+=` · mitjana ${sgn(azCorr())}° (±${fmt(sp)}°)`;if(sp>3)t+='. ⚠ Els calibratges no coincideixen: revisa\'ls a Ajustos'}
  if(Math.abs(wrap180(off-declNow()))>10)t+='. ⚠ Desviació gran respecte a la declinació: calibra la brúixola (fes un «8») i repeteix';
  if(Math.abs(elo)>5)t+='. ⚠ Error d\'elevació gran: revisa que apuntes bé';
  toast(t,6000);
}

/* Fita de referència: detecta si la brúixola es desvia durant la mesura */
function openRef(){
  show('mesura');if(!needStarted())return;
  if(!S.ref){
    setMode('ref','📍 <b>Fita de referència.</b> Apunta la creu a un detall fix i ben definit (una xemeneia, una antena, una cantonada) i prem «Desar fita».<br><small>Durant la mesura i al final, torna-hi i prem Comprovar: si la brúixola s\'ha desviat, l\'app ho detecta i pot corregir els punts.</small>',
      [['Cancel·lar',endMode],['Desar fita',saveRef,'pri']]);return}
  setMode('ref',`📍 Torna a apuntar a la fita (desada a les ${hhmm(new Date(S.ref.t))}) i prem «Comprovar».`,
    [['Cancel·lar',endMode],['Nova fita',()=>{S.ref=null;save();openRef()}],['Comprovar',checkRef,'pri']]);
}
function saveRef(){
  const c=stableReading(2);if(!c)return;
  S.ref={magAz:+c.magAz.toFixed(2),el:+c.el.toFixed(2),t:Date.now()};S.refLast=S.ref.t;save();endMode();updTools();
  toast('📍 Fita desada. Comprova-la de tant en tant i al final.',3000);
}
function checkRef(){
  const c=stableReading(2);if(!c)return;
  const d=wrap180(c.magAz-S.ref.magAz), de=c.el-S.ref.el;
  if(Math.abs(d)<=1.5){S.refLast=Date.now();save();endMode();toast(`✓ Brúixola estable: desviació ${sgn(d)}° (elevació ${sgn(de)}°)`,3500);return}
  const since=S.refLast||S.ref.t, n=S.points.filter(p=>p.t>since).length;
  setMode('ref',`⚠ La brúixola s'ha desviat <b>${sgn(d)}°</b> des de l'última comprovació (${n} punts capturats des de llavors).<br><small>«Corregir» reparteix la desviació entre aquests punts segons l'hora de captura i compensa les mesures noves. Si l'has recalibrada (fent un «8») just ara, tria «Només d'ara endavant».</small>`,
    [['Ignorar',endMode],['Només d\'ara endavant',()=>applyDrift(d,false)],['Corregir',()=>applyDrift(d,true),'pri']]);
}
function applyDrift(d,past){
  pushUndo('correcció de deriva');
  const now=Date.now(),since=S.refLast||S.ref.t;let n=0;
  if(past)S.points.forEach(p=>{if(p.t>since&&p.t<=now){p.magAz=+norm360(p.magAz-d*(p.t-since)/(now-since)).toFixed(2);n++}});
  S.compBias=+((+S.compBias||0)+d).toFixed(2);S.refLast=now;touch();endMode();
  toast(past?`✓ ${n} punts corregits; les mesures noves es compensen ${sgn(-d)}°`:`✓ Les mesures noves es compensen ${sgn(-d)}°`,3500);
}

/* Camp de visió de la càmera (per a la realitat augmentada) */
let fovA=null;
function openFov(){
  show('mesura');if(!needStarted())return;
  setMode('fov1','📐 Busca una fita llunyana i posa-la just a sobre de la <b>línia lila esquerra</b>. Prem «Següent».<br><small>Mantén el mòbil vertical i a nivell.</small>',[['Cancel·lar',endMode],['Següent',fovStep,'pri']]);
}
function fovStep(){
  const c=stableReading(2);if(!c)return;
  if(mode==='fov1'){fovA=c.magAz;setMode('fov2','📐 Ara gira el mòbil fins que la mateixa fita quedi sobre la <b>línia lila dreta</b> i prem «Desar».',[['Cancel·lar',endMode],['Desar',fovStep,'pri']]);return}
  const d=Math.abs(wrap180(c.magAz-fovA));
  if(d<10||d>140){toast('Mesura estranya ('+fmt(d)+'°). Torna-ho a provar.',3000);openFov();return}
  G.focalW=0.4/Math.tan(d/2*D2R);save();endMode();fillSettings();
  toast('📐 Camp de visió horitzontal: '+fmt(2*Math.atan(0.5/G.focalW)*R2D,0)+'°',3000);
}

/* Botons de l'esquerra/dreta */
function updTools(){
  $('tAr').classList.toggle('on',!!G.ar);
  $('tTree').classList.toggle('on',treeMode);$('cross').classList.toggle('tree',treeMode);
  $('tRef').classList.toggle('on',!!S.ref);
  $('tPano').classList.toggle('on',!!G.pano);
}
$('tAr').onclick=()=>{G.ar=!G.ar;save();updTools();toast(G.ar?'🌞 Recorregut del sol activat':'Recorregut del sol desactivat')};
$('tTree').onclick=()=>{treeMode=!treeMode;updTools();toast(treeMode?'🌳 Les captures es marquen com a arbre caducifoli':'🏠 Les captures es marquen com a obstacle sòlid',2200)};
$('tRef').onclick=openRef;
$('btnSun').onclick=openSun;
$('btnUndo').onclick=undo;

/* =====================================================================
   GRÀFIC
   ===================================================================== */
const PATH_COLS=['#4ea1ff','#5bb0f0','#62c4c9','#5fd59a','#3ccf6e','#9ccc4a','#e6c13a','#f5a832','#ff8c3a'];
function decColor(dec){const t=(dec+23.44)/46.88;return PATH_COLS[Math.max(0,Math.min(8,Math.round(t*8)))]}
function chartPaths(lat,lon,clock){
  const y=new Date().getFullYear();
  const days=G.chMonths?[0,1,2,3,4,5,6,7,8,9,10,11].map(m=>[m,21]):[[5,21],[2,20],[11,21]];
  const fixed=['#ff8c3a','#3ccf6e','#4ea1ff'];
  return days.map(([m,d],i)=>{
    let pts;
    if(clock)pts=dayPath(y,m,d,lat,lon,4);
    else{const doy=Math.floor((Date.UTC(y,m,d)-Date.UTC(y,0,0))/864e5),dec=23.44*Math.sin(2*Math.PI*(284+doy)/365);
      pts=[];for(let ha=-180;ha<=180;ha+=1){const s=HC.altAz(lat,dec,ha);const hr=12+ha/15;pts.push({az:s.az,el:s.el,hourMark:Number.isInteger(hr)?hr:null})}}
    const noon=pts.reduce((a,p)=>p.el>a?p.el:a,-90);
    const dec=lat>=0?noon-(90-lat):(90+lat)-noon;
    return {m,d,pts,col:G.chMonths?decColor(lat>=0?dec:-dec):fixed[i],labels:G.chMonths?(m===5||m===11):true,even:!G.chMonths&&i>0};
  });
}
function drawChart(cv,Wp,Hp,opt={}){
  const dpr=opt.dpr||1;
  const W=Wp||cv.clientWidth,Hh=Hp||cv.clientHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(Hh*dpr);
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
  const L1=opt.light;
  const C=L1?{bg:'#ffffff',grid:'#00000018',txt:'#444',hor:'#7d8794b0',horS:'#222',pt:'#c98a00',frame:'#00000055'}:{bg:'#0d1014',grid:'#ffffff18',txt:'#9aa5b1',hor:'#8892a0aa',horS:'#dfe5ec',pt:'#f5b301',frame:'#ffffff55'};
  g.fillStyle=C.bg;g.fillRect(0,0,W,Hh);
  const lat=S.lat!=null?S.lat:41.4, lon=S.lon!=null?S.lon:2.17, clock=G.chClock&&S.lon!=null;
  const hz=H(), paths=chartPaths(lat,lon,clock);
  const sunMax=Math.max(...paths.map(p=>Math.max(...p.pts.map(q=>q.el))));
  const hMax=Math.max(0,...hz.profile(1).map(p=>p.h));
  const yMax=Math.min(90,Math.ceil(Math.max(sunMax+5,hMax+10,30)/10)*10);
  const fs=opt.fs||11;
  const L=fs*3.2,R=10,T=12,B=fs*2.4,pw=W-L-R,ph=Hh-T-B;
  const X=a=>L+norm360(a)/360*pw, Y=e=>T+ph-e/yMax*ph;
  g.font=fs+'px sans-serif';g.lineWidth=1;
  for(let a=0;a<=360;a+=30){g.strokeStyle=C.grid;g.beginPath();g.moveTo(L+a/360*pw,T);g.lineTo(L+a/360*pw,T+ph);g.stroke();
    g.fillStyle=C.txt;g.textAlign='center';g.fillText(a%90===0?['N','E','S','O','N'][a/90]:a+'°',L+a/360*pw,Hh-fs*0.8)}
  for(let e=0;e<=yMax;e+=10){g.strokeStyle=C.grid;g.beginPath();g.moveTo(L,Y(e));g.lineTo(L+pw,Y(e));g.stroke();g.fillStyle=C.txt;g.textAlign='right';g.fillText(e+'°',L-4,Y(e)+4)}
  // trajectòries solars
  paths.forEach(pa=>{
    g.strokeStyle=pa.col;g.lineWidth=fs/5.5;g.beginPath();let pen=false,prevX=null;
    pa.pts.forEach(s=>{if(s.el<0){pen=false;return}const x=X(s.az);if(pen&&Math.abs(x-prevX)>pw/2)pen=false;pen?g.lineTo(x,Y(s.el)):g.moveTo(x,Y(s.el));pen=true;prevX=x});
    g.stroke();
    g.fillStyle=pa.col;g.textAlign='center';g.font=(fs-1)+'px sans-serif';
    pa.pts.forEach(s=>{if(s.hourMark==null||s.el<1)return;g.beginPath();g.arc(X(s.az),Y(s.el),fs/4.4,0,7);g.fill();
      if(pa.labels&&(!pa.even||s.hourMark%2===0))g.fillText(s.hourMark+'h',X(s.az),Y(s.el)-5)});
  });
  // horitzó
  const horPath=fn=>{for(let a=0;a<=360;a+=0.5)g.lineTo(X(a===360?359.999:a),Y(fn(a)))};
  g.beginPath();g.moveTo(L,Y(0));horPath(a=>hz.at(a));g.lineTo(L+pw,Y(0));g.closePath();g.fillStyle=C.hor;g.fill();
  if(hz.hasTree){g.beginPath();g.moveTo(L,Y(hz.solidAt(0)));horPath(a=>hz.solidAt(a));for(let a=360;a>=0;a-=0.5)g.lineTo(X(a===360?359.999:a),Y(hz.at(a)));g.closePath();g.fillStyle='#3ccf6e88';g.fill()}
  g.beginPath();g.moveTo(L,Y(hz.at(0)));horPath(a=>hz.at(a));g.strokeStyle=C.horS;g.lineWidth=1.5;g.stroke();
  hz.pts.forEach(p=>{g.fillStyle=p.tree?'#2fb35d':C.pt;g.beginPath();g.arc(X(p.az),Y(Math.max(0,p.el)),fs/4.4,0,7);g.fill()});
  // azimut de les plaques
  g.setLineDash([4,4]);g.strokeStyle=L1?'#c00':'#ff5a5a';g.lineWidth=1;g.beginPath();g.moveTo(X(+S.paz||180),T);g.lineTo(X(+S.paz||180),T+ph);g.stroke();g.setLineDash([]);
  g.strokeStyle=C.frame;g.strokeRect(L,T,pw,ph);
  if(S.lat==null){g.fillStyle='#ff5a5a';g.textAlign='left';g.fillText('Sense ubicació: recorregut solar per a lat. 41,4° (posa-la a Ajustos)',L+6,T+14)}
  return paths;
}
function renderLegend(paths){
  const clock=G.chClock&&S.lon!=null;
  let h='<span><b style="background:#8892a0"></b>Horitzó</span>';
  if(H().hasTree)h+='<span><b style="background:#3ccf6e"></b>Arbres caducifolis</span>';
  if(G.chMonths)h+='<span><b style="background:linear-gradient(90deg,#4ea1ff,#3ccf6e,#ff8c3a)"></b>21 de cada mes (des. → juny)</span>';
  else h+='<span><b style="background:#ff8c3a"></b>21 juny</span><span><b style="background:#3ccf6e"></b>Equinoccis</span><span><b style="background:#4ea1ff"></b>21 des.</span>';
  h+='<span><b style="background:#ff5a5a"></b>Orientació plaques</span><span>Hores = '+(clock?'hora oficial':'hora solar')+'</span>';
  $('legend').innerHTML=h;
}
function correctionText(){
  if(sunCalOn()){const sp=sunSpread();return `${sgn(azCorr())}° (sol${S.sunCals.length>1?', '+S.sunCals.length+' calibratges, ±'+fmt(sp)+'°':''})`}
  return `${sgn(declNow())}° (declinació ${S.declAuto&&S.lat!=null?'WMM':'manual'})`;
}
function refText(){
  if(!S.ref)return 'sense fita';
  let t='desada '+hhmm(new Date(S.ref.t));
  if(S.refLast&&S.refLast!==S.ref.t)t+=', comprovada '+hhmm(new Date(S.refLast));
  if(S.compBias)t+=`, compensació ${sgn(-S.compBias)}°`;
  return t;
}
function renderStats(){
  const hz=H(),prof=hz.profile(1),mx=prof.reduce((m,p)=>p.h>m.h?p:m,{h:0,az:0});
  const A=analysis();
  let h='';
  if(A){
    h+=`<div class="big-stat"><div><b style="color:${lossCol(A.year.totLoss)}">${fmt(A.year.totLoss)} %</b><small>pèrdua anual per ombres</small></div>`+
       `<div><b>${fmt(A.months[11].hDir,1)} h</b><small>sol directe el desembre</small></div>`+
       `<div><b>${fmt(A.months[5].hDir,1)} h</b><small>sol directe el juny</small></div></div>`;
  }
  h+=`<div class="stat"><span>Punts</span><b>${S.points.length}</b></div>`+
    `<div class="stat"><span>Cobertura (buits ≤ ${S.maxGap}°)</span><b>${fmt(hz.coverage(),0)} %</b></div>`+
    `<div class="stat"><span>Obstacle més alt</span><b>${fmt(mx.h)}° a ${fmt(mx.az,0)}° (${dirName(mx.az)})</b></div>`;
  if(A)h+=`<div class="stat"><span>Radiació directa perduda (any)</span><b>${fmt(A.year.beamLoss)} %</b></div>`+
    `<div class="stat"><span>Cel tapat (radiació difusa)</span><b>${fmt(A.year.skyBlocked)} %</b></div>`;
  else h+=`<div class="stat"><span>Pèrdues</span><b>cal la ubicació (Ajustos)</b></div>`;
  h+=`<div class="stat"><span>Correcció d'azimut</span><b>${correctionText()}</b></div>`+
    `<div class="stat"><span>Fita de referència</span><b>${refText()}</b></div>`+
    `<div class="note">Estimació amb cel clar sobre el pla de les plaques (${fmt(+S.tilt,0)}°, azimut ${fmt(+S.paz,0)}° ${dirName(+S.paz)}). És orientativa: per a la producció real, fes servir PVGIS amb el fitxer exportat.</div>`;
  $('stats').innerHTML=h;
}
const lossCol=v=>v<5?'var(--ok)':v<15?'var(--acc)':'var(--bad)';
function renderMonthly(){
  const A=analysis();
  if(!A){$('monthWrap').innerHTML='<small>Cal la ubicació (GPS o Ajustos) per calcular les hores de sol.</small>';return}
  const rows=A.months.map(r=>`<tr><td>${MES3[r.m]}${r.leafless&&H().hasTree?' 🍂':''}</td><td><b>${fmt(r.hDir,1)}</b> / ${fmt(r.hPos,1)} h</td><td>${r.first?hhmm(r.first)+'–'+hhmm(r.last):'cap'}</td><td style="min-width:70px"><b style="color:${lossCol(r.totLoss)}">${fmt(r.totLoss,0)} %</b><div class="bar"><i style="width:${Math.min(100,r.totLoss)}%;background:${lossCol(r.totLoss)}"></i></div></td></tr>`).join('');
  $('monthWrap').innerHTML=`<table id="monthTbl"><thead><tr><th>Mes</th><th>Sol directe</th><th>Primer–últim</th><th>Pèrdua</th></tr></thead><tbody>${rows}</tbody></table>`+
    `<div class="note">Hores de sol directe sobre les plaques el dia representatiu de cada mes / hores possibles sense obstacles. «Primer–últim» és en hora oficial i pot tenir interrupcions entremig. Pèrdua: energia (directa + difusa) amb cel clar.${H().hasTree?' 🍂 Mesos sense fulles: els arbres caducifolis deixen passar el '+fmt(+S.treeTransp,0)+' % del sol.':''}</div>`;
}
function renderGraph(){
  $('gTitle').textContent=S.name?'Horitzó · '+S.name:'Perfil d\'horitzó i recorregut solar';
  const paths=drawChart($('chart'),0,0,{dpr:devicePixelRatio||1});renderLegend(paths);
  ['tilt','paz','kwp','loss'].forEach(k=>$(k).value=S[k]);
  document.querySelectorAll('#pazChips button').forEach(b=>b.classList.toggle('on',+b.dataset.a===+S.paz));
  $('chMonths').checked=G.chMonths;$('chClock').checked=G.chClock;
  renderStats();renderMonthly();renderPano();
}
['tilt','paz','kwp','loss'].forEach(k=>$(k).addEventListener('change',()=>{const v=parseFloat($(k).value);if(!isNaN(v)){S[k]=k==='paz'?norm360(v):v;save()}renderGraph()}));
$('pazChips').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.paz=+b.dataset.a;save();renderGraph()};
$('chMonths').onchange=()=>{G.chMonths=$('chMonths').checked;save();renderGraph()};
$('chClock').onchange=()=>{G.chClock=$('chClock').checked;save();renderGraph()};

/* ---------- Informe (imatge A4) ---------- */
function reportCanvas(){
  const W=1240,Hh=1754,c=document.createElement('canvas');c.width=W;c.height=Hh;
  const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,W,Hh);
  const A=analysis(),hz=H(),M=60;
  g.fillStyle='#111418';g.fillRect(0,0,W,150);
  g.fillStyle='#f5b301';g.font='bold 46px sans-serif';g.textAlign='left';g.fillText('☀ Informe d\'horitzó solar',M,72);
  g.fillStyle='#fff';g.font='26px sans-serif';
  g.fillText((S.name||'Emplaçament sense nom')+' · '+new Date().toLocaleDateString('ca',{day:'numeric',month:'long',year:'numeric'}),M,118);
  g.fillStyle='#333';g.font='21px sans-serif';
  const coord=S.lat!=null?`Lat. ${fmt(S.lat,5)}°, lon. ${fmt(S.lon,5)}°`:'Sense coordenades';
  g.fillText(`${coord} · ${S.points.length} punts · cobertura ${fmt(hz.coverage(),0)} % · correcció d'azimut ${correctionText()}`,M,190);
  g.fillText(`Plaques: ${fmt(+S.tilt,0)}° d'inclinació, orientació ${fmt(+S.paz,0)}° (${dirName(+S.paz)}), ${fmt(+S.kwp,1)} kWp · fita: ${refText()}`,M,222);
  const ch=document.createElement('canvas');drawChart(ch,W-2*M,500,{light:true,fs:18});
  g.drawImage(ch,M,250);
  // llegenda
  g.font='19px sans-serif';let lx=M,ly=780;
  const leg=[['#7d8794','Horitzó mesurat']];if(hz.hasTree)leg.push(['#3ccf6e','Arbres caducifolis']);
  if(G.chMonths)leg.push(['#62c4c9','Sol el dia 21 de cada mes']);else leg.push(['#ff8c3a','21 juny'],['#3ccf6e','Equinoccis'],['#4ea1ff','21 des.']);
  leg.push(['#c00','Orientació plaques']);
  leg.forEach(([col,t])=>{g.fillStyle=col;g.fillRect(lx,ly-12,26,6);g.fillStyle='#333';g.fillText(t,lx+34,ly-4);lx+=g.measureText(t).width+52});
  g.fillStyle='#666';g.textAlign='right';g.fillText('Hores en '+(G.chClock&&S.lon!=null?'hora oficial':'hora solar'),W-M,ly+26);g.textAlign='left';
  let y=830;
  if(A){
    const box=(x,w,big,small,col)=>{g.fillStyle='#f3f5f8';g.fillRect(x,y,w,120);g.fillStyle=col;g.font='bold 46px sans-serif';g.textAlign='center';g.fillText(big,x+w/2,y+62);g.fillStyle='#555';g.font='19px sans-serif';g.fillText(small,x+w/2,y+98)};
    const bw=(W-2*M-30)/4,lc=v=>v<5?'#1f9d4c':v<15?'#c98a00':'#d33';
    box(M,bw,fmt(A.year.totLoss)+' %','pèrdua anual per ombres',lc(A.year.totLoss));
    box(M+bw+10,bw,fmt(A.year.beamLoss)+' %','radiació directa perduda','#333');
    box(M+2*(bw+10),bw,fmt(A.months[11].hDir,1)+' h','sol directe el desembre','#333');
    box(M+3*(bw+10),bw,fmt(A.months[5].hDir,1)+' h','sol directe el juny','#333');
    y+=170;g.textAlign='left';
    g.fillStyle='#111';g.font='bold 24px sans-serif';g.fillText('Mes a mes',M,y);y+=16;
    const cols=[M,M+190,M+470,M+700,M+880];
    g.font='bold 18px sans-serif';g.fillStyle='#666';
    ['Mes','Sol directe / possible','Primer–últim sol','Pèrdua','' ].forEach((t,i)=>g.fillText(t,cols[i],y+28));y+=40;
    A.months.forEach((r,i)=>{
      if(i%2===0){g.fillStyle='#f6f7f9';g.fillRect(M-8,y,W-2*M+16,36)}
      g.fillStyle='#222';g.font='19px sans-serif';
      g.fillText(MES[r.m]+(r.leafless&&hz.hasTree?' *':''),cols[0],y+25);
      g.fillText(fmt(r.hDir,1)+' h / '+fmt(r.hPos,1)+' h',cols[1],y+25);
      g.fillText(r.first?hhmm(r.first)+' – '+hhmm(r.last):'cap',cols[2],y+25);
      g.fillStyle=lc(r.totLoss);g.font='bold 19px sans-serif';g.fillText(fmt(r.totLoss,1)+' %',cols[3],y+25);
      g.fillStyle='#e4e7eb';g.fillRect(cols[4],y+11,W-M-cols[4],14);g.fillStyle=lc(r.totLoss);g.fillRect(cols[4],y+11,(W-M-cols[4])*Math.min(100,r.totLoss)/100,14);
      y+=36;
    });
  }else{g.fillStyle='#d33';g.font='22px sans-serif';g.fillText('Afegeix la ubicació per calcular les hores de sol i les pèrdues.',M,y+30);y+=60}
  y+=30;g.fillStyle='#111';g.font='bold 20px sans-serif';g.textAlign='left';g.fillText('Perfil per a PVGIS (alçada en graus cada 10°, des del Nord en sentit horari)',M,y);y+=30;
  g.font='17px monospace';g.fillStyle='#333';
  const pv=hz.profile(10).map(p=>p.h.toFixed(1));
  for(let i=0;i<36;i+=12){g.fillText(pv.slice(i,i+12).map(v=>v.padStart(5)).join(' '),M,y);y+=26}
  y+=14;g.font='16px sans-serif';g.fillStyle='#777';
  const notes=[...(hz.hasTree?['* Mesos sense fulles: els arbres caducifolis deixen passar el '+fmt(+S.treeTransp,0)+' % del sol directe.']:[]),'Estimació amb cel clar (model ASHRAE) sobre el pla de les plaques, el dia representatiu de cada mes. És orientativa.',
    'Per calcular la producció, carrega el fitxer d\'horitzó a PVGIS (re.jrc.ec.europa.eu/pvg_tools). Generat amb Horitzó Solar.'];
  notes.forEach(t=>{g.fillText(t,M,y);y+=24});
  return c;
}
$('btnReport').onclick=()=>{const c=reportCanvas();c.toBlob(b=>out(fname('png','_informe'),b),'image/png')};
$('btnPrint').onclick=()=>{$('printImg').src=reportCanvas().toDataURL('image/png');setTimeout(()=>window.print(),300)};
$('btnPng').onclick=()=>{const c=document.createElement('canvas');drawChart(c,1400,700,{fs:14});c.toBlob(b=>out(fname('png'),b),'image/png')};

/* =====================================================================
   PUNTS
   ===================================================================== */
let thumbURLs=[];
function renderPoints(){
  thumbURLs.forEach(u=>URL.revokeObjectURL(u));thumbURLs=[];
  const rows=S.points.map((p,i)=>({p,i,az:trueAz(p)})).sort((a,b)=>a.az-b.az);
  $('ptBody').innerHTML=rows.map((r,k)=>`<tr><td>${k+1}</td>`+
    `<td><input type="number" step="0.1" inputmode="decimal" data-i="${r.i}" data-f="az" value="${r.az.toFixed(1)}"></td>`+
    `<td><input type="number" step="0.1" inputmode="decimal" data-i="${r.i}" data-f="el" value="${corrEl(r.p).toFixed(1)}"></td>`+
    `<td><button class="typ" data-typ="${r.i}" title="Obstacle sòlid / arbre caducifoli">${r.p.tree?'🌳':'🏠'}</button></td>`+
    `<td>${r.p.photo?`<img data-ph="${esc(r.p.id)}" data-i="${r.i}" alt="foto">`:''}</td>`+
    `<td><button data-del="${r.i}">✕</button></td></tr>`).join('')||'<tr><td colspan="6"><small>Encara no hi ha punts.</small></td></tr>';
  document.querySelectorAll('#ptBody img[data-ph]').forEach(async im=>{try{const b=await IDB.get(im.dataset.ph);if(b){const u=URL.createObjectURL(b);thumbURLs.push(u);im.src=u}}catch(e){}});
}
$('ptBody').addEventListener('change',e=>{
  const t=e.target,i=+t.dataset.i,v=parseFloat(t.value);if(isNaN(v)||!S.points[i])return;
  pushUndo('edició de punt');
  if(t.dataset.f==='az')S.points[i].magAz=norm360(v-azCorr());else S.points[i].el=v-elCorr();
  touch();renderPoints();
});
$('ptBody').addEventListener('click',e=>{
  const t=e.target.closest('button,img');if(!t)return;
  if(t.dataset.del!=null){pushUndo('esborrar punt');S.points.splice(+t.dataset.del,1);touch();renderPoints();toast('Punt esborrat',4000,'Desfer',undo)}
  else if(t.dataset.typ!=null){const p=S.points[+t.dataset.typ];pushUndo('canvi de tipus');if(p.tree)delete p.tree;else p.tree=true;touch();renderPoints()}
  else if(t.dataset.ph){const p=S.points[+t.dataset.i];$('photoImg').src=t.src;$('photoTxt').textContent=`Azimut ${fmt(trueAz(p))}° · elevació ${fmt(corrEl(p))}° · ${new Date(p.t).toLocaleString('ca')}`;$('photoModal').style.display='flex'}
});
$('photoClose').onclick=()=>$('photoModal').style.display='none';
$('btnAddPt').onclick=()=>{
  const a=prompt('Azimut (°, nord geogràfic):');if(a==null)return;const el=prompt('Elevació (°):');if(el==null)return;
  const A=parseFloat(a.replace(',','.')),E=parseFloat(el.replace(',','.'));if(isNaN(A)||isNaN(E)){toast('Valors no vàlids');return}
  pushUndo('punt manual');S.points.push({id:uid(),magAz:norm360(A-azCorr()),el:E-elCorr(),t:Date.now(),manual:true});touch();renderPoints();
};
$('btnUndo2').onclick=undo;
$('btnClear').onclick=()=>{if(!S.points.length)return;if(confirm('Vols esborrar tots els punts d\'aquest projecte?')){pushUndo('esborrar tots els punts');S.points=[];touch();renderPoints();toast('Punts esborrats',5000,'Desfer',undo)}};

/* =====================================================================
   EXPORTACIÓ
   ===================================================================== */
function fname(ext,suf=''){const s=(S.name||'horitzo').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w-]+/g,'_');return s+'_'+new Date().toISOString().slice(0,10)+suf+'.'+ext}
function download(name,blob){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast('Descarregat: '+name);
}
async function out(name,data,type='text/plain'){
  const blob=data instanceof Blob?data:new Blob([data],{type:type+';charset=utf-8'});
  if(G.share&&navigator.canShare){
    const file=new File([blob],name,{type:blob.type.split(';')[0]||type});
    if(navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],title:name});return}catch(e){if(e.name==='AbortError')return}
    }else toast('Aquest tipus de fitxer no es pot compartir; es descarrega',2500);
  }
  download(name,blob);
}
function needPts(){if(S.points.length<2){toast('Calen almenys 2 punts',2500);return false}return true}
const pvValues=()=>H().profile(+G.pvStep||5).map(p=>p.h.toFixed(1));
function pvgisURL(withHor){
  const q=new URLSearchParams({lat:S.lat,lon:S.lon,peakpower:+S.kwp||1,loss:+S.loss||14,outputformat:'basic'});
  if(G.pvOpt)q.set('optimalangles','1');else{q.set('angle',+S.tilt||0);q.set('aspect',wrap180((+S.paz||180)-180).toFixed(0))}
  if(withHor){q.set('usehorizon','1');q.set('userhorizon',pvValues().join(','))}else q.set('usehorizon','0');
  return 'https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?'+q.toString().replace(/%2C/g,',');
}
$('exPvgis').onclick=()=>{if(needPts())out(fname('txt','_pvgis'),pvValues().join('\n')+'\n')};
$('exPvgisCopy').onclick=async()=>{if(!needPts())return;const t=pvValues().join(',');try{await navigator.clipboard.writeText(t);toast('Copiat ('+pvValues().length+' valors)')}catch(e){prompt('Copia aquests valors:',t)}};
$('exPvgisApi').onclick=()=>{if(!needPts())return;if(S.lat==null){toast('Cal la ubicació');return}window.open(pvgisURL(true),'_blank')};
$('exPvgisApi0').onclick=()=>{if(S.lat==null){toast('Cal la ubicació');return}window.open(pvgisURL(false),'_blank')};
$('exPvsyst').onclick=()=>{if(!needPts())return;
  // PVsyst: azimut amb Sud = 0°, Est negatiu, Oest positiu
  const rows=[];for(let a=-180;a<=180;a+=+G.pvStep||5)rows.push(a.toFixed(1)+';'+H().at(a+180).toFixed(1));
  out(fname('csv','_pvsyst'),'Azimuth;Height\n'+rows.join('\n')+'\n','text/csv')};
$('exSam').onclick=()=>{if(!needPts())return;
  // SAM: taula «Azimuth by altitude» de pèrdues de feix (%), azimut N=0 horari, cada 10°
  const hz=H(),az=[];for(let a=0;a<=360;a+=10)az.push(a);
  let o='0,'+az.join(',')+'\n';
  for(let al=90;al>=0;al-=10)o+=al+','+az.map(a=>{const h=Math.max(hz.at(a-5),hz.at(a),hz.at(a+5));return al<h?100:0}).join(',')+'\n';
  out(fname('csv','_sam'),o,'text/csv')};
$('exCsv').onclick=()=>{if(!needPts())return;
  const head=`# Horitzó Solar - perfil d'horitzó\n# Lloc: ${S.name||''} lat=${S.lat??''} lon=${S.lon??''}\n# Azimut: graus des del nord geogràfic, sentit horari (0=N,90=E,180=S,270=O)\n`;
  out(fname('csv'),head+'azimut_deg,elevacio_deg\n'+H().profile(1).map(p=>p.az+','+p.h.toFixed(2)).join('\n')+'\n','text/csv')};
$('exRaw').onclick=()=>{if(!S.points.length)return toast('No hi ha punts');
  out(fname('csv','_punts'),'n,azimut_geo_deg,elevacio_deg,azimut_magnetic_brut_deg,elevacio_brut_deg,tipus,origen,data\n'+
  S.points.map((p,i)=>[i+1,trueAz(p).toFixed(2),corrEl(p).toFixed(2),p.magAz,p.el,p.tree?'arbre':'solid',p.manual?'manual':p.sweep?'escombrat':'captura',new Date(p.t).toISOString()].join(',')).join('\n')+'\n','text/csv')};
$('exJson').onclick=async()=>{
  const photos={};
  for(const p of S.points)if(p.photo){try{const b=await IDB.get(p.id);if(b)photos[p.id]=await blobToData(b)}catch(e){}}
  let panoData=null;panoSave();if(pano.has)try{panoData=await new Promise(r=>pano.cv.toBlob(b=>r(b?blobToData(b):null),'image/webp',0.85))}catch(e){}
  out(fname('json'),JSON.stringify({app:'horitzo-solar',v:2,project:S,photos,pano:panoData}),'application/json');
};
$('imJson').onclick=()=>$('fileIn').click();
$('fileIn').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const j=JSON.parse(await f.text());let p;
    if(j.v===2&&j.project)p={...PDEF,...j.project,id:uid()};
    else if(Array.isArray(j.points))p=fromV1(j);else throw 0;
    p.points=p.points.map(q=>({...q,id:q.id||uid()}));
    if(j.photos)for(const q of p.points){const d=j.photos[q.id];if(d){try{const b=await (await fetch(d)).blob();q.id=uid();await IDB.put(q.id,b);q.photo=true}catch(_){q.photo=false}}else q.photo=false}
    if(j.pano)try{await IDB.put('pano:'+p.id,await (await fetch(j.pano)).blob())}catch(_){}
    p.created=Date.now();DB.projects[p.id]=p;switchProject(p.id);toast('Projecte obert: '+(p.name||'sense nom')+' ('+p.points.length+' punts)',2500);
  }catch(_){toast('Fitxer no vàlid')}
  e.target.value='';
};

/* =====================================================================
   PROJECTES
   ===================================================================== */
function projLabel(p){return (p.name||'Sense nom')+' · '+p.points.length+' punts · '+new Date(p.updated||p.created||Date.now()).toLocaleDateString('ca')}
function fillProjects(){
  const ps=Object.values(DB.projects).sort((a,b)=>(b.updated||0)-(a.updated||0));
  $('projSel').innerHTML=ps.map(p=>`<option value="${esc(p.id)}"${p.id===S.id?' selected':''}>${esc(projLabel(p))}</option>`).join('');
}
function switchProject(id){DB.cur=id;S=DB.projects[id];ver++;save();endMode();panoLoad(id);fillSettings();updTools();refreshView()}
$('projSel').onchange=()=>switchProject($('projSel').value);
$('pNew').onclick=()=>{
  const name=prompt('Nom del nou emplaçament:','');if(name==null)return;
  const p={...PDEF,id:uid(),name:name.trim(),created:Date.now(),declAuto:S.declAuto,tilt:S.tilt,paz:S.paz,kwp:S.kwp,loss:S.loss,treeTransp:S.treeTransp};
  DB.projects[p.id]=p;switchProject(p.id);if(started)gps(true);toast('Projecte nou creat. Recorda calibrar amb el sol.',3000);
};
$('pDup').onclick=async()=>{const p=JSON.parse(JSON.stringify(S));p.id=uid();p.name=(S.name||'Projecte')+' (còpia)';p.created=Date.now();
  p.points.forEach(q=>{if(q.photo)q.photo=false});DB.projects[p.id]=p;panoSave();
  try{const b=await IDB.get('pano:'+S.id);if(b)await IDB.put('pano:'+p.id,b)}catch(e){}
  switchProject(p.id);toast('Projecte duplicat (sense les fotos dels punts)')};
$('pDel').onclick=()=>{
  if(!confirm(`Vols esborrar el projecte «${S.name||'Sense nom'}» i els seus ${S.points.length} punts? No es pot desfer.`))return;
  delete DB.projects[S.id];
  let ids=Object.keys(DB.projects);
  if(!ids.length){const p={...PDEF,id:uid(),created:Date.now()};DB.projects[p.id]=p;ids=[p.id]}
  switchProject(ids[0]);prunePhotos();toast('Projecte esborrat');
};

/* =====================================================================
   AJUSTOS
   ===================================================================== */
function fillSettings(){
  const set=(id,v)=>{const e=$(id);if(e&&document.activeElement!==e)e.value=v??''};
  set('lat',S.lat);set('lon',S.lon);set('name',S.name);set('decl',fmtIn(S.decl));set('azMode',S.azMode);
  set('elOff',S.elOff);set('maxGap',S.maxGap);set('gapMode',S.gapMode);set('smooth',G.smooth);set('pvStep',G.pvStep);set('treeTransp',S.treeTransp);
  $('declAuto').checked=!!S.declAuto;$('decl').disabled=!!S.declAuto&&S.lat!=null;
  $('ar').checked=!!G.ar;$('photos').checked=!!G.photos;$('share').checked=!!G.share;$('pvOpt').checked=!!G.pvOpt;
  const w=wmmNow();
  $('declInfo').innerHTML=(w!=null?`Model WMM2025 per a aquesta ubicació: <b>${sgn(w,2)}°</b>. `:'Posa la ubicació per calcular-la automàticament. ')+
    (sunCalOn()?'Ara s\'aplica el calibratge solar, i la declinació no es fa servir.':'');
  $('sunList').innerHTML=S.sunCals.length?S.sunCals.map((c,i)=>`<div class="calrow"><span>${new Date(c.t).toLocaleString('ca',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · sol a ${c.sunEl!=null?fmt(c.sunEl,0)+'°':'?'}${c.sunEl>45?' ⚠':''} · az. <b>${sgn(c.off)}°</b> · elev. ${sgn(c.elo)}°</span><button data-cal="${i}">✕</button></div>`).join('')+
    (S.sunCals.length>1?`<div class="note">Mitjana: <b>${sgn(azCorr())}°</b> · dispersió ±${fmt(sunSpread())}°${sunSpread()>3?' ⚠ massa gran: esborra el calibratge dolent':''}</div>`:''):'<small>Encara no n\'hi ha cap.</small>';
  $('refInfo').innerHTML=S.ref?`Fita ${refText()}. Elevació de la fita: ${fmt(S.ref.el+elCorr())}°.`:'Sense fita. Desa\'n una abans de començar per poder detectar si la brúixola es desvia.';
  $('fovInfo').innerHTML=G.focalW?`Camp de visió calibrat: <b>${fmt(2*Math.atan(0.5/G.focalW)*R2D,0)}°</b> d'amplada de pantalla. <a href="#" id="fovReset">Restablir</a>`:'Camp de visió estimat (66° el costat llarg de la càmera). Si les línies del sol no coincideixen amb la realitat als costats de la pantalla, calibra\'l.';
  const fr=$('fovReset');if(fr)fr.onclick=e=>{e.preventDefault();G.focalW=null;save();fillSettings()};
  $('mapLink').innerHTML=S.lat!=null?`<a href="https://www.openstreetmap.org/?mlat=${S.lat}&mlon=${S.lon}#map=18/${S.lat}/${S.lon}" target="_blank" rel="noopener">Veure al mapa</a>`:'';
  $('pvPanel').innerHTML=`Plaques: <b>${fmt(+S.kwp,1)} kWp</b>, ${fmt(+S.tilt,0)}°, azimut ${fmt(+S.paz,0)}° (${dirName(+S.paz)}), pèrdues ${fmt(+S.loss,0)} %. Es canvien a la pestanya Gràfic.`;
  fillProjects();
}
const fmtIn=v=>v==null?'':v;
$('sunList').addEventListener('click',e=>{const i=e.target.dataset.cal;if(i==null)return;S.sunCals.splice(+i,1);if(!S.sunCals.length)S.azMode='decl';touch();fillSettings()});
const BIND=[['lat','num','p'],['lon','num','p'],['name','str','p'],['decl','num','p'],['azMode','str','p'],['elOff','num','p'],['maxGap','num','p'],['gapMode','str','p'],['treeTransp','num','p'],
  ['smooth','num','g'],['pvStep','num','g'],['declAuto','bool','p'],['ar','bool','g'],['photos','bool','g'],['share','bool','g'],['pvOpt','bool','g']];
BIND.forEach(([k,t,sc])=>$(k).addEventListener('change',()=>{
  const O=sc==='g'?G:S,el=$(k);let v;
  if(t==='bool')v=el.checked;
  else if(t==='num'){v=el.value===''?null:parseFloat(el.value);if(v==null||isNaN(v))v=(k==='lat'||k==='lon')?null:(PDEF[k]??GDEF[k]??0)}
  else v=el.value;
  O[k]=v;
  if(k==='azMode'&&v==='sun'&&!S.sunCals.length)toast('Encara no hi ha calibratges solars: prem «Calibrar amb el sol ara»',3000);
  touch();fillSettings();updTools();
}));
$('btnGps').onclick=()=>gps(false);
$('btnSun2').onclick=openSun;
$('btnSunReset').onclick=()=>{if(!S.sunCals.length)return;if(!confirm('Vols esborrar tots els calibratges solars?'))return;S.sunCals=[];S.azMode='decl';touch();fillSettings();toast('Calibratges solars esborrats')};
$('btnRef').onclick=openRef;
$('btnRefDel').onclick=()=>{S.ref=null;S.refLast=null;S.compBias=0;touch();fillSettings();updTools();toast('Fita i compensació esborrades')};
$('btnFov').onclick=openFov;

/* =====================================================================
   NAVEGACIÓ I CICLE DE VIDA
   ===================================================================== */
function refreshView(){show(curView)}
function show(v){
  if(v!=='mesura'){if(mode)endMode();if(sweep.on)endSweep();panoSave()}
  curView=v;
  document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  // la càmera només funciona a la pantalla de mesura (estalvia bateria i evita que el mòbil s'escalfi)
  if(v==='mesura'){startCamera();lockScreen()}else stopCamera();
  if(v==='grafic')renderGraph();
  if(v==='punts')renderPoints();
  if(v==='ajustos'||v==='exporta')fillSettings();
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)};
addEventListener('resize',()=>{if(curView==='grafic')drawChart($('chart'),0,0,{dpr:devicePixelRatio||1})});
addEventListener('pagehide',panoSave);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){if(curView==='mesura'){startCamera();lockScreen()}}
  else{stopCamera();if(sweep.on)endSweep();panoSave()}
});
$('btnStart').onclick=start;
if(navigator.canShare)$('shareWrap').style.display='flex';

/* Avís de versió nova */
if('serviceWorker' in navigator){
  const hadCtrl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg=>{
    reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='activated'&&hadCtrl)$('upd').style.display='flex'})});
    reg.update().catch(()=>{});
  }).catch(()=>{});
}
$('updBtn').onclick=()=>location.reload();

panoLoad(S.id);fillSettings();updTools();
requestAnimationFrame(loop);
setTimeout(prunePhotos,4000);

/* Horitzó Solar — càlculs purs (sense DOM): sol, camp magnètic, perfil i anàlisi de cel clar */
(function(G){
'use strict';
const D2R=Math.PI/180, R2D=180/Math.PI;
const norm360=a=>((a%360)+360)%360;
const wrap180=a=>{a=norm360(a);return a>180?a-360:a};

/* ---------- Posició del sol (algorisme NOAA) ---------- */
function sunPos(date,lat,lon){
  const jd=date.getTime()/864e5+2440587.5,T=(jd-2451545)/36525;
  const L0=norm360(280.46646+T*(36000.76983+T*0.0003032));
  const M=357.52911+T*(35999.05029-0.0001537*T), e=0.016708634-T*(0.000042037+0.0000001267*T);
  const C=Math.sin(M*D2R)*(1.914602-T*(0.004817+0.000014*T))+Math.sin(2*M*D2R)*(0.019993-0.000101*T)+Math.sin(3*M*D2R)*0.000289;
  const om=125.04-1934.136*T, lam=L0+C-0.00569-0.00478*Math.sin(om*D2R);
  const eps=23+(26+(21.448-T*(46.815+T*(0.00059-T*0.001813)))/60)/60+0.00256*Math.cos(om*D2R);
  const dec=Math.asin(Math.sin(eps*D2R)*Math.sin(lam*D2R))*R2D;
  const y=Math.tan(eps*D2R/2)**2, l=L0*D2R, m=M*D2R;
  const eot=4*R2D*(y*Math.sin(2*l)-2*e*Math.sin(m)+4*e*y*Math.sin(m)*Math.cos(2*l)-0.5*y*y*Math.sin(4*l)-1.25*e*e*Math.sin(2*m));
  const min=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const ha=norm360((min+eot+4*lon)/4)-180;
  const s=altAz(lat,dec,ha);
  s.elGeo=s.el;
  if(s.el>-1){const r=1.02/Math.tan((s.el+10.3/(s.el+5.11))*D2R)/60;s.el+=r}
  return s;
}
function altAz(lat,dec,ha){
  const la=lat*D2R,de=dec*D2R,h=ha*D2R;
  const el=Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(h))*R2D;
  const az=norm360(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(la)-Math.tan(de)*Math.cos(la))*R2D+180);
  return {el,az};
}

/* ---------- Declinació magnètica: World Magnetic Model WMM2025 (NOAA/BGS), vàlid 2025–2030 ---------- */
const WMM_EPOCH=2025.0;
const WMM_C=[-29351.8,0.0,12.0,0.0,-1410.8,4545.4,9.7,-21.5,-2556.6,0.0,-11.6,0.0,2951.1,-3133.6,-5.2,-27.7,1649.3,-815.1,-8.0,-12.1,1361.0,0.0,-1.3,0.0,-2404.1,-56.6,-4.2,4.0,1243.8,237.5,0.4,-0.3,453.6,-549.5,-15.6,-4.1,895.0,0.0,-1.6,0.0,799.5,278.6,-2.4,-1.1,55.7,-133.9,-6.0,4.1,-281.1,212.0,5.6,1.6,12.1,-375.6,-7.0,-4.4,-233.2,0.0,0.6,0.0,368.9,45.4,1.4,-0.5,187.2,220.2,0.0,2.2,-138.7,-122.9,0.6,0.4,-142.0,43.0,2.2,1.7,20.9,106.1,0.9,1.9,64.4,0.0,-0.2,0.0,63.8,-18.4,-0.4,0.3,76.9,16.8,0.9,-1.6,-115.7,48.8,1.2,-0.4,-40.9,-59.8,-0.9,0.9,14.9,10.9,0.3,0.7,-60.7,72.7,0.9,0.9,79.5,0.0,-0.0,0.0,-77.0,-48.9,-0.1,0.6,-8.8,-14.4,-0.1,0.5,59.3,-1.0,0.5,-0.8,15.8,23.4,-0.1,0.0,2.5,-7.4,-0.8,-1.0,-11.1,-25.1,-0.8,0.6,14.2,-2.3,0.8,-0.2,23.2,0.0,-0.1,0.0,10.8,7.1,0.2,-0.2,-17.5,-12.6,0.0,0.5,2.0,11.4,0.5,-0.4,-21.7,-9.7,-0.1,0.4,16.9,12.7,0.3,-0.5,15.0,0.7,0.2,-0.6,-16.8,-5.2,-0.0,0.3,0.9,3.9,0.2,0.2,4.6,0.0,-0.0,0.0,7.8,-24.8,-0.1,-0.3,3.0,12.2,0.1,0.3,-0.2,8.3,0.3,-0.3,-2.5,-3.3,-0.3,0.3,-13.1,-5.2,0.0,0.2,2.4,7.2,0.3,-0.1,8.6,-0.6,-0.1,-0.2,-8.7,0.8,0.1,0.4,-12.9,10.0,-0.1,0.1,-1.3,0.0,0.1,0.0,-6.4,3.3,0.0,0.0,0.2,0.0,0.1,-0.0,2.0,2.4,0.1,-0.2,-1.0,5.3,-0.0,0.1,-0.6,-9.1,-0.3,-0.1,-0.9,0.4,0.0,0.1,1.5,-4.2,-0.1,0.0,0.9,-3.8,-0.1,-0.1,-2.7,0.9,-0.0,0.2,-3.9,-9.1,-0.0,-0.0,2.9,0.0,0.0,0.0,-1.5,0.0,-0.0,-0.0,-2.5,2.9,0.0,0.1,2.4,-0.6,0.0,-0.0,-0.6,0.2,0.0,0.1,-0.1,0.5,-0.1,-0.0,-0.6,-0.3,0.0,-0.0,-0.1,-1.2,-0.0,0.1,1.1,-1.7,-0.1,-0.0,-1.0,-2.9,-0.1,0.0,-0.2,-1.8,-0.1,0.0,2.6,-2.3,-0.1,0.0,-2.0,0.0,0.0,0.0,-0.2,-1.3,0.0,-0.0,0.3,0.7,-0.0,0.0,1.2,1.0,-0.0,-0.1,-1.3,-1.4,-0.0,0.1,0.6,-0.0,-0.0,-0.0,0.6,0.6,0.1,-0.0,0.5,-0.1,-0.0,-0.0,-0.1,0.8,0.0,0.0,-0.4,0.1,0.0,-0.0,-0.2,-1.0,-0.1,-0.0,-1.3,0.1,-0.0,0.0,-0.7,0.2,-0.1,-0.1];
const NMAX=12;
const decYear=d=>{const y=d.getUTCFullYear(),a=Date.UTC(y,0,1),b=Date.UTC(y+1,0,1);return y+(d.getTime()-a)/(b-a)};
/** Declinació magnètica en graus (positiu = Est). lat/lon geodètics en graus, alt en km. */
function wmmDeclination(lat,lon,altKm=0,date=new Date()){
  const dt=decYear(date)-WMM_EPOCH;
  const a=6371.2, A=6378.137, f=1/298.257223563, e2=f*(2-f);
  const phi=lat*D2R, lam=lon*D2R, sp=Math.sin(phi), cp=Math.cos(phi);
  const Rc=A/Math.sqrt(1-e2*sp*sp), p=(Rc+altKm)*cp, z=(Rc*(1-e2)+altKm)*sp;
  const r=Math.hypot(p,z), phic=Math.asin(z/r);
  const x=Math.sin(phic), s=Math.cos(phic); // cos θ i sin θ (θ = colatitud geocèntrica)
  // Polinomis de Legendre (normalització de Gauss) i derivades respecte a θ
  const P=[],dP=[],S=[];
  for(let n=0;n<=NMAX;n++){P.push(new Array(n+1).fill(0));dP.push(new Array(n+1).fill(0));S.push(new Array(n+1).fill(0))}
  P[0][0]=1;S[0][0]=1;
  for(let n=1;n<=NMAX;n++){
    for(let m=0;m<=n;m++){
      if(n===m){P[n][m]=s*P[n-1][m-1];dP[n][m]=s*dP[n-1][m-1]+x*P[n-1][m-1]}
      else{const K=n===1?0:((n-1)*(n-1)-m*m)/((2*n-1)*(2*n-3));
        P[n][m]=x*P[n-1][m]-(n>=2&&m<=n-2?K*P[n-2][m]:0);
        dP[n][m]=x*dP[n-1][m]-s*P[n-1][m]-(n>=2&&m<=n-2?K*dP[n-2][m]:0)}
    }
    S[n][0]=S[n-1][0]*(2*n-1)/n;
    for(let m=1;m<=n;m++)S[n][m]=S[n][m-1]*Math.sqrt((n-m+1)*(m===1?2:1)/(n+m));
  }
  let X=0,Y=0,Z=0,k=0;
  for(let n=1;n<=NMAX;n++){
    const ar=Math.pow(a/r,n+2);
    for(let m=0;m<=n;m++,k+=4){
      const g=(WMM_C[k]+dt*WMM_C[k+2])*S[n][m], h=(WMM_C[k+1]+dt*WMM_C[k+3])*S[n][m];
      const cm=Math.cos(m*lam), sm=Math.sin(m*lam);
      X+=ar*(g*cm+h*sm)*dP[n][m];
      Y+=ar*m*(g*sm-h*cm)*P[n][m];
      Z+=-(n+1)*ar*(g*cm+h*sm)*P[n][m];
    }
  }
  Y/=(s||1e-9);
  const psi=phic-phi, Xg=X*Math.cos(psi)-Z*Math.sin(psi);
  return Math.atan2(Y,Xg)*R2D;
}

/* ---------- Perfil d'horitzó ----------
   pts: [{az,el,tree}] amb azimut geogràfic. Retorna taules cada 0,1°:
   full  = perfil amb tots els obstacles
   solid = perfil sense els punts marcats com a arbre caducifoli          */
const RES=10, NBIN=360*RES;
function interpTable(P,maxGap,gapMode){
  const out=new Float32Array(NBIN), n=P.length;
  if(!n)return out;
  if(n===1){const i=Math.round(norm360(P[0].az)*RES)%NBIN;for(let d=-4;d<=4;d++)out[(i+d+NBIN)%NBIN]=P[0].el;return out}
  let i=0;
  for(let b=0;b<NBIN;b++){
    const az=b/RES;
    while(i<n&&P[i].az<az)i++;
    let A,B;if(i===0||i===n){A=P[n-1];B=P[0]}else{A=P[i-1];B=P[i]}
    if(B.az===az){out[b]=B.el;continue}
    const gap=norm360(B.az-A.az)||360, d=norm360(az-A.az);
    if(gap>maxGap&&gapMode==='zero'){out[b]=0;continue}
    out[b]=A.el+(B.el-A.el)*(d/gap);
  }
  return out;
}
function buildHorizon(pts,opts={}){
  const maxGap=+opts.maxGap||30, gapMode=opts.gapMode||'interp';
  const all=pts.map(p=>({az:norm360(p.az),el:p.el,tree:!!p.tree})).sort((a,b)=>a.az-b.az);
  const full=interpTable(all,maxGap,gapMode);
  const hasTree=all.some(p=>p.tree);
  const solid=hasTree?interpTable(all.filter(p=>!p.tree),maxGap,gapMode):full;
  if(hasTree)for(let b=0;b<NBIN;b++)if(solid[b]>full[b])solid[b]=full[b];
  const look=(T,az)=>{const x=norm360(az)*RES,i=Math.floor(x)%NBIN,j=(i+1)%NBIN,f=x-Math.floor(x);return Math.max(0,T[i]+(T[j]-T[i])*f)};
  return {
    pts:all, hasTree, full, solid,
    at:az=>look(full,az),
    solidAt:az=>look(solid,az),
    profile(step){const o=[];for(let a=0;a<360-1e-9;a+=step)o.push({az:a,h:look(full,a)});return o},
    coverage(){const P=all;if(P.length<2)return 0;let c=0;for(let i=0;i<P.length;i++){const g=norm360(P[(i+1)%P.length].az-P[i].az);if(g<=maxGap)c+=g}return Math.min(100,c/3.6)}
  };
}

/* ---------- Anàlisi mensual amb cel clar (model ASHRAE) ---------- */
const ASH_A=[1230,1215,1186,1136,1104,1088,1085,1107,1151,1192,1221,1233];
const ASH_B=[0.142,0.144,0.156,0.180,0.196,0.205,0.207,0.201,0.177,0.160,0.149,0.142];
const ASH_C=[0.058,0.060,0.071,0.097,0.121,0.134,0.136,0.122,0.092,0.073,0.063,0.057];
const KLEIN=[17,16,16,15,15,11,17,16,15,15,14,10]; // dia representatiu de cada mes
const MDAYS=[31,28,31,30,31,30,31,31,30,31,30,31];
/* Fracció del cel isotròpic tapada per l'horitzó (vista des d'un pla horitzontal) */
function skyBlocked(H){let s=0;for(let a=0;a<360;a+=1){const h=H.at(a+0.5)*D2R;s+=Math.sin(h)**2}return s/360}
/**
 * opts: {lat,lon,tilt,az (180=S),year,stepMin,treeTransp (0..1),leafless:[mesos sense fulla 0..11],albedo}
 * Retorna per mes: hores de sol possibles / directes, primera i última hora de sol directe (Date),
 * irradiació kWh/m² sobre el pla sense ombres i amb ombres, i pèrdues.
 */
function monthly(H,o){
  const lat=o.lat, lon=o.lon, tilt=(+o.tilt||0)*D2R, paz=(o.az==null?180:+o.az)*D2R;
  const year=o.year||new Date().getFullYear(), step=o.stepMin||10;
  const transp=o.treeTransp==null?0.5:o.treeTransp, leafless=o.leafless||[10,11,0,1,2], alb=o.albedo==null?0.2:o.albedo;
  const skyB=skyBlocked(H), isoF=(1+Math.cos(tilt))/2, gndF=(1-Math.cos(tilt))/2;
  const res=[];
  for(let m=0;m<12;m++){
    const lf=leafless.includes(m);
    let beamF=0,beamS=0,diffF=0,diffS=0,gnd=0,hPos=0,hDir=0,first=null,last=null;
    for(let t=0;t<1440;t+=step){
      const d=new Date(year,m,KLEIN[m],0,t);
      const s=sunPos(d,lat,lon); if(s.elGeo<=0)continue;
      const se=Math.sin(s.elGeo*D2R), ce=Math.cos(s.elGeo*D2R);
      const dni=ASH_A[m]*Math.exp(-ASH_B[m]/Math.max(se,0.03)), dhi=ASH_C[m]*dni, ghi=dni*se+dhi;
      const cosi=se*Math.cos(tilt)+ce*Math.sin(tilt)*Math.cos(s.az*D2R-paz);
      const bp=dni*Math.max(0,cosi);
      const hF=H.at(s.az), hS=H.solidAt(s.az);
      let k=1; // fracció de feix que arriba
      if(s.el<hS)k=0; else if(s.el<hF)k=lf?transp:0;
      beamF+=bp; beamS+=bp*k;
      diffF+=dhi*isoF; diffS+=dhi*isoF*(1-skyB); gnd+=ghi*alb*gndF;
      if(cosi>0){hPos+=step;if(s.el>=hF){hDir+=step;if(!first)first=d;last=new Date(d.getTime()+step*6e4)}}
    }
    const f=step/60/1000*MDAYS[m]; // W·min → kWh/m² al mes
    const tf=(beamF+diffF+gnd)*f, ts=(beamS+diffS+gnd)*f;
    res.push({m,day:KLEIN[m],hPos:hPos/60,hDir:hDir/60,first,last,beamF:beamF*f,beamS:beamS*f,totF:tf,totS:ts,
      beamLoss:beamF?(1-beamS/beamF)*100:0,totLoss:tf?(1-ts/tf)*100:0,leafless:lf});
  }
  const sum=k=>res.reduce((a,r)=>a+r[k],0);
  const yr={beamF:sum('beamF'),beamS:sum('beamS'),totF:sum('totF'),totS:sum('totS')};
  yr.beamLoss=yr.beamF?(1-yr.beamS/yr.beamF)*100:0; yr.totLoss=yr.totF?(1-yr.totS/yr.totF)*100:0;
  yr.skyBlocked=skyB*100;
  return {months:res,year:yr};
}

/* Trajectòria del sol per a una data concreta, en hora oficial del dispositiu */
function dayPath(year,month,day,lat,lon,stepMin=5){
  const o=[];for(let t=0;t<=1440;t+=stepMin){const d=new Date(year,month,day,0,t);const s=sunPos(d,lat,lon);o.push({d,az:s.az,el:s.el,hourMark:t%60===0?t/60:null})}return o;
}

G.HC={D2R,R2D,norm360,wrap180,sunPos,altAz,wmmDeclination,buildHorizon,monthly,dayPath,skyBlocked,MDAYS};
})(typeof globalThis!=='undefined'?globalThis:window);

/* Horitzó Solar — tutorial del primer ús (es pot saltar i tornar a veure des d'Ajustos) */
(function(){
'use strict';
const T=id=>document.getElementById(id);
const ACC='#f5b301', MUT='#9aa5b1', LINE='#2c333d';

const svgAngles=`<svg viewBox="0 0 340 152" aria-label="Azimut i elevació" role="img" font-family="system-ui,sans-serif" font-size="11">
  <circle cx="55" cy="72" r="45" fill="#0d1014" stroke="${LINE}" stroke-width="2"/>
  <g fill="${MUT}" text-anchor="middle"><text x="55" y="22">N</text><text x="108" y="76">E</text><text x="55" y="130">S</text><text x="3" y="76">O</text></g>
  <path d="M55 32 A40 40 0 0 1 83.3 100.3" fill="none" stroke="${ACC}" stroke-width="2" stroke-dasharray="4 3"/>
  <line x1="55" y1="72" x2="83.3" y2="100.3" stroke="${ACC}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="55" cy="72" r="3" fill="#fff"/>
  <text x="55" y="148" fill="#e8ecf1" text-anchor="middle">azimut 135° (SE)</text>
  <line x1="138" y1="117" x2="336" y2="117" stroke="#555" stroke-width="2"/>
  <rect x="265" y="47" width="45" height="70" fill="#8892a0" rx="2"/>
  <line x1="150" y1="107" x2="332" y2="107" stroke="${MUT}" stroke-dasharray="4 4"/>
  <line x1="150" y1="107" x2="265" y2="47" stroke="${ACC}" stroke-width="2"/>
  <path d="M195 107 A45 45 0 0 0 189.9 86.2" fill="none" stroke="#fff" stroke-width="1.5"/>
  <text x="199" y="99" fill="#fff">elevació</text>
  <circle cx="150" cy="107" r="5" fill="${ACC}"/>
  <text x="207" y="132" fill="${MUT}" text-anchor="middle">distància d</text>
  <line x1="316" y1="47" x2="316" y2="107" stroke="${MUT}"/><text x="321" y="81" fill="${MUT}">a</text>
  <text x="237" y="148" fill="#e8ecf1" text-anchor="middle">elevació = atan(a / d)</text>
</svg>`;

const svgSky=`<svg viewBox="0 0 320 156" aria-label="Recorregut del sol" role="img" font-family="system-ui,sans-serif" font-size="11">
  <rect x="0" y="0" width="320" height="128" fill="#0d1014" rx="8"/>
  <path d="M25 125 Q160 -63 295 125" fill="none" stroke="#ff8c3a" stroke-width="2.5"/>
  <path d="M47 125 Q160 -1 273 125" fill="none" stroke="#3ccf6e" stroke-width="2.5"/>
  <path d="M85 125 Q160 60 235 125" fill="none" stroke="#4ea1ff" stroke-width="2.5"/>
  <polygon points="0,125 0,112 60,110 90,100 120,95 140,80 165,88 190,105 215,98 235,85 260,108 320,112 320,128 0,128" fill="#8892a0" opacity=".85"/>
  <circle cx="160" cy="31" r="7" fill="${ACC}"/>
  <text x="10" y="18" fill="#ff8c3a">21 juny · 72°</text>
  <text x="10" y="33" fill="#3ccf6e">equinoccis · 49°</text>
  <text x="10" y="48" fill="#4ea1ff">21 des. · 25°</text>
  <g fill="${MUT}" text-anchor="middle"><text x="47" y="144">E</text><text x="160" y="144">S</text><text x="273" y="144">O</text></g>
  <text x="160" y="155" fill="${MUT}" text-anchor="middle" font-size="10">Barcelona: altura màxima del sol al migdia</text>
</svg>`;

const svgPanel=`<svg viewBox="0 0 320 120" aria-label="Angle d'incidència" role="img" font-family="system-ui,sans-serif" font-size="11">
  <line x1="20" y1="100" x2="300" y2="100" stroke="#555" stroke-width="2"/>
  <polygon points="150,100 230,55 236,62 158,105" fill="#4ea1ff" opacity=".9"/>
  <line x1="190" y1="78" x2="165.5" y2="34.4" stroke="#e8ecf1" stroke-dasharray="3 3"/>
  <line x1="60" y1="18" x2="190" y2="78" stroke="${ACC}" stroke-width="2.5"/>
  <circle cx="52" cy="14" r="9" fill="${ACC}"/>
  <text x="161" y="58" fill="#e8ecf1" font-size="13">θ</text>
  <text x="150" y="28" fill="${MUT}" font-size="10">normal</text>
  <text x="248" y="70" fill="${MUT}">placa (β)</text>
  <text x="40" y="58" fill="${ACC}">raig de sol</text>
  <text x="20" y="116" fill="${MUT}" font-size="10">Com més perpendicular arriba el sol (θ petit), més energia.</text>
</svg>`;

const STEPS=[
`<div class="big">☀️⛰️</div>
<h2>Benvingut a Horitzó Solar</h2>
<p>Abans de posar plaques solars convé saber <b>quant sol els arribarà de debò</b>. Els edificis, els arbres i les muntanyes fan ombra, sobretot a l'hivern, quan el sol va baix.</p>
<p>Amb aquesta app mesures amb el mòbil la «silueta» del que t'envolta. Després l'app calcula, per a cada dia de l'any, on és el sol i si queda amagat. Al final et dona:</p>
<ul>
<li>📅 Les <b>hores de sol directe</b> de cada mes.</li>
<li>📉 El <b>percentatge d'energia</b> que es perd per les ombres.</li>
<li>📄 Un <b>informe</b> per a l'instal·lador i fitxers per a PVGIS.</li>
</ul>
<div class="tip">Et vull explicar com funciona, i també les matemàtiques que hi ha al darrere. Són 2 minuts. Si tens pressa, prem <b>Saltar</b>: el pots tornar a veure a Ajustos.</div>`,

`<h2>📐 Dos angles ho descriuen tot</h2>
<p>Qualsevol punt que miris es pot descriure amb dos angles:</p>
<ul>
<li><b>Azimut</b>: cap a on mires. 0° és el nord, 90° l'est, 180° el sud i 270° l'oest.</li>
<li><b>Elevació</b>: com d'amunt mires respecte a l'horitzontal.</li>
</ul>
${svgAngles}
<p>El <b>perfil d'horitzó</b> és una funció <b>h(azimut)</b>: per a cada direcció, l'elevació de la part més alta dels obstacles.</p>
<div class="eq">elevació = atan(a / d)<small>Exemple: una paret 10 m més alta que tu, a 20 m de distància, tapa fins a atan(10/20) = 26,6°. La mateixa paret a 40 m només tapa fins a 14°.</small></div>`,

`<h2>📱 Com ho mesura el mòbil</h2>
<p>El mòbil porta tres sensors que treballen junts:</p>
<ul>
<li><b>Acceleròmetre</b>: detecta la gravetat, és a dir, on és «avall». D'aquí surt la inclinació.</li>
<li><b>Magnetòmetre</b>: és la brúixola. Detecta el camp magnètic de la Terra, i d'aquí surt el nord.</li>
<li><b>Giroscopi</b>: mesura els girs ràpids i fa que tot vagi més suau.</li>
</ul>
<p>Amb aquests sensors, el telèfon calcula la seva orientació a l'espai. L'app la converteix en el vector <b>f</b> cap on apunta la càmera, en components est, nord i amunt:</p>
<div class="eq">azimut = atan2(f<sub>est</sub>, f<sub>nord</sub>)<br>elevació = asin(f<sub>amunt</sub>)<small>La creu del centre de la pantalla és exactament aquesta direcció.</small></div>
<p>L'app fa la mitjana de les últimes 12 lectures per treure soroll. Si totes queden a menys de 0,6° entre elles, el punt d'estabilitat es posa 🟢 verd i la mesura és bona.</p>`,

`<h2>🧭 El nord de la brúixola no és el nord de veritat</h2>
<p>La brúixola assenyala el <b>nord magnètic</b>, que no coincideix amb el nord geogràfic. La diferència es diu <b>declinació magnètica</b>. A Catalunya ara és d'uns +2° cap a l'est.</p>
<p>L'app la calcula amb el model oficial <b>WMM2025</b>, que descriu el camp magnètic de la Terra com una suma d'ones esfèriques (168 coeficients):</p>
<div class="eq">V = a·Σ<sub>n</sub> (a/r)<sup>n+1</sup> Σ<sub>m</sub> P<sub>n</sub><sup>m</sup>(sin φ)<br>&nbsp;&nbsp;&nbsp;× [g·cos(mλ) + h·sin(mλ)]<small>A partir d'aquest potencial surten les components nord (X) i est (Y) del camp, i la declinació és D = atan2(Y, X).</small></div>
<p>Però la brúixola d'un mòbil sovint s'equivoca 5–10°. Per això hi ha el <b>☀ calibratge amb el sol</b>: l'app sap exactament on és el sol, i quan hi apuntes calcula l'error:</p>
<div class="eq">correcció = azimut<sub>sol calculat</sub> − azimut<sub>brúixola</sub></div>
<p>La <b>📍 fita</b> serveix per vigilar la brúixola: si un punt fix canvia de lectura, és que la brúixola s'ha desviat.</p>`,

`<h2>☀️ On és el sol a cada moment</h2>
<p>L'eix de la Terra està inclinat 23,44°. Per això el sol puja més a l'estiu que a l'hivern. Aquesta inclinació es tradueix en la <b>declinació solar δ</b>: +23,44° el 21 de juny, 0° als equinoccis i −23,44° el 21 de desembre.</p>
<p>Durant el dia, el sol gira 15° per hora. L'<b>angle horari H</b> és la distància al migdia solar. Amb la teva latitud φ:</p>
<div class="eq">sin(elevació) = sin φ·sin δ<br>&nbsp;&nbsp;&nbsp;+ cos φ·cos δ·cos H<small>A Barcelona (φ = 41,4°), al migdia (H = 0): 90 − 41,4 + 23,4 ≈ 72° el juny i 90 − 41,4 − 23,4 ≈ 25° el desembre.</small></div>
${svgSky}
<p>L'app fa servir l'algorisme de la NOAA, que també té en compte la refracció de l'atmosfera i l'hora oficial. Per això a la càmera veuràs les corbes del sol amb les hores del rellotge.</p>`,

`<h2>⚖️ Ombra o sol? I quanta energia?</h2>
<p>Per a cada mes, l'app simula un dia sencer cada 10 minuts. A cada moment fa la mateixa comparació:</p>
<div class="eq">elevació<sub>sol</sub> &lt; h(azimut<sub>sol</sub>) ⇒ ombra<small>Entre dos punts mesurats, el perfil h s'interpola en línia recta.</small></div>
<p>Si hi toca el sol, calcula l'energia directa que rep la placa, amb un model de cel clar (ASHRAE) i l'angle θ amb què arriba el raig:</p>
${svgPanel}
<div class="eq">DNI = A·e<sup>−B / sin(elevació)</sup><br>cos θ = sin(el)·cos β<br>&nbsp;&nbsp;&nbsp;+ cos(el)·sin β·cos(az − az<sub>placa</sub>)<small>β és la inclinació de la placa. La llum difusa del cel es redueix segons la part del cel tapada, ≈ la mitjana de sin²(h).</small></div>
<div class="eq">pèrdua = 1 − E<sub>amb ombres</sub> / E<sub>sense ombres</sub></div>
<div class="tip">És una estimació amb cel clar, molt útil per comparar llocs i veure quins mesos pateixen. Per calcular la producció real, l'app et dona el fitxer per a <b>PVGIS</b>, que fa servir dades de clima de satèl·lit.</div>`,

`<h2>✅ Com fer una bona mesura</h2>
<ul>
<li>📍 Posa't <b>on aniran les plaques</b>.</li>
<li>➰ Fes un <b>«8»</b> amb el mòbil per calibrar la brúixola. Allunya't de cotxes, bigues i baranes de ferro.</li>
<li>☀ Prem <b>Calibrar</b> i apunta al sol a través de la pantalla. <b>No miris mai el sol directament.</b> Si pots, fes-ho 2 o 3 vegades, millor amb el sol baix.</li>
<li>📍 Desa una <b>fita</b> (una xemeneia, una antena) i comprova-la en acabar.</li>
<li>✍️ <b>Mantén premut CAPTURA</b> i resegueix la silueta d'est a oest, passant pel sud. També pots tocar el botó per capturar punts solts.</li>
<li>🌳 Activa el mode arbre abans de capturar arbres de fulla caduca.</li>
<li>🖼 Amb el botó <b>Pano</b> activat, l'app fa sola una <b>foto panoràmica</b> mentre apuntes. Gira a poc a poc per tot l'horitzó i a <b>Gràfic</b> la veuràs amb el sol i els punts a sobre.</li>
<li>📈 Mira <b>Gràfic</b>, posa-hi les dades de les plaques i comparteix l'informe.</li>
</ul>
<div class="tip">Mentre apuntes, veuràs les corbes del sol sobre la càmera. Si una corba passa per darrere d'un edifici, aquell dia, a aquella hora, hi haurà ombra.</div>`
];

let i=0;
function render(){
  T('tutBody').innerHTML=STEPS[i];T('tutBody').scrollTop=0;
  T('tutStep').textContent=(i+1)+' de '+STEPS.length;
  T('tutDots').innerHTML=STEPS.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
  T('tutPrev').style.visibility=i?'visible':'hidden';
  T('tutNext').textContent=i===STEPS.length-1?'Començar ☀':'Següent →';
}
function open(k=0){i=k;render();T('tut').style.display='flex'}
function close(){
  T('tut').style.display='none';
  if(!G.tutDone){G.tutDone=true;save()}
}
T('tutNext').onclick=()=>{if(i<STEPS.length-1){i++;render()}else close()};
T('tutPrev').onclick=()=>{if(i>0){i--;render()}};
T('tutSkip').onclick=close;
// lliscar el dit per canviar de pas
let x0=null;
T('tutBody').addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
T('tutBody').addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;
  if(dx<-60&&i<STEPS.length-1){i++;render()}else if(dx>60&&i>0){i--;render()}},{passive:true});
T('btnTut0').onclick=()=>open(0);
T('btnTut1').onclick=()=>open(0);
window.openTutorial=open;
if(!G.tutDone)setTimeout(()=>open(0),300);
})();

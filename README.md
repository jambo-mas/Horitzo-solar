# ☀️⛰️ Horitzó Solar

Web app per mesurar el **perfil d'horitzó** (ombres d'edificis, arbres i muntanyes) d'una ubicació on vols instal·lar plaques solars, només amb el mòbil. Fa servir la càmera, la brúixola, l'inclinòmetre i el GPS. Et diu **quantes hores de sol directe tindran les plaques cada mes** i quant perdràs per les ombres, i exporta el perfil per a **PVGIS**, **PVsyst**, **SAM** o en **CSV**.

### 👉 [Obrir l'app](https://jambo-mas.github.io/horitzo-solar/)

No cal compte de GitHub ni la Play Store. És gratuïta, funciona sense connexió un cop instal·lada, i les dades es queden al teu mòbil.

---

## ✨ Novetats de la v2

- 🌞 **Recorregut del sol sobre la càmera.** Mentre apuntes, veus les corbes del sol del 21 de juny, dels equinoccis i del 21 de desembre amb les hores del rellotge, la posició del sol ara mateix i la silueta que ja has mesurat.
- ✍️ **Mode escombrat.** Mantén premut **CAPTURA** i resegueix la silueta movent el mòbil: es desa un punt per grau (el més alt). Si toques el botó, captures un punt solt com abans.
- 📅 **Mes a mes:** hores de sol directe sobre les plaques, primera i última hora de sol i pèrdua d'energia per les ombres, segons la inclinació i l'orientació de les plaques.
- 📄 **Informe d'una pàgina** (imatge o PDF) per enviar a l'instal·lador o per WhatsApp.
- 🌳 **Arbres de fulla caduca:** els punts marcats així deixen passar part del sol a l'hivern.
- 📍 **Fita de referència:** detecta si la brúixola s'ha desviat durant la mesura i corregeix els punts.
- ☀ **Calibratge solar millorat.** Ja no tapa la creu, avisa si el sol està massa alt i fa la mitjana de diversos calibratges.
- 🧭 **Declinació magnètica automàtica** amb el model oficial WMM2025 (NOAA/BGS), sense connexió.
- 🗂️ **Diversos projectes** (un per emplaçament). Obrir un .json ja no sobreescriu el projecte actual.
- 📤 **Compartir directament** els fitxers (WhatsApp, correu…) en lloc de descarregar-los.
- 🌐 **PVGIS amb els paràmetres reals** de les plaques, amb horitzó i sense per comparar.
- 🖼️ **Panoràmica automàtica.** Mentre apuntes, l'app enganxa els fotogrames de la càmera en una foto de 360°. A **Gràfic** la veus amb les trajectòries del sol, les hores, el perfil i els punts a sobre, i la pots compartir com a imatge.
- 📷 **Foto opcional** a cada captura per revisar-les després.
- ↶ **Desfer** per a qualsevol canvi: captures, escombrats, esborrats, edicions i correccions.
- 🔋 La càmera s'atura fora de la pantalla de mesura, així gasta menys bateria i el mòbil no s'escalfa.
- 🔔 Avís quan hi ha una versió nova.
- 🎓 **Tutorial** el primer cop que obres l'app: què fa i les matemàtiques que hi ha al darrere. Es pot saltar i tornar a veure des d'Ajustos.

## 📲 Instal·lació (Android)

1. Obre **https://jambo-mas.github.io/horitzo-solar/** amb **Chrome**.
2. Al menú ⋮, tria **«Afegeix a la pantalla d'inici»** (o «Instal·la l'aplicació»).
3. Obre-la i prem **«Iniciar càmera i sensors»**. Accepta els permisos de càmera, moviment i ubicació.

> ⚠️ Fes servir l'enllaç **github.io**. La pàgina `github.com/...` és el codi font i no funciona com a app.

## 📐 Com mesurar

1. Situa't on aniran les plaques.
2. Calibra la brúixola fent un **«8»** amb el mòbil. Allunya't de metalls, bigues i cotxes.
3. Prem **☀ Calibrar** i apunta la creu al centre del sol a través de la pantalla. **No miris el sol directament.** El cercle discontinu t'indica on és. Si pots, fes-ho 2 o 3 vegades, millor amb el sol baix (per sota de 35–40°).
4. Prem **📍 Fita** i desa un detall fix i ben definit (una xemeneia, una antena).
5. **Mantén premut CAPTURA** i resegueix la silueta de l'horitzó d'est a oest, passant pel sud. També pots tocar el botó per capturar punts solts quan l'indicador estigui 🟢 verd.
6. Abans de capturar arbres de fulla caduca, activa **🌳**.
7. En acabar, torna a la fita i prem **Comprovar**. Si la brúixola s'ha desviat, l'app t'ho dirà i pot corregir els punts.
8. A **Gràfic**, posa la inclinació i l'orientació de les plaques. Hi veuràs les hores de sol i les pèrdues de cada mes, i podràs compartir l'informe.

## 🖥️ Pantalles

| Pestanya | Què fa |
|---|---|
| 📷 **Mesura** | Càmera amb una creu de punteria i el recorregut del sol a sobre. Mostra l'azimut i l'elevació en temps real, l'indicador d'estabilitat i una franja amb el perfil capturat. Té els botons 🌞 (sol a la càmera), 🌳 (arbre), 📍 (fita) i 🖼 (panoràmica). |
| 📈 **Gràfic** | Perfil d'horitzó amb el recorregut del sol (3 dates o el 21 de cada mes, en hora oficial o solar), panoràmica amb el sol a sobre, dades de les plaques, resum anual, taula mes a mes i informe. |
| 📋 **Punts** | Llista de punts per editar, canviar de tipus (🏠/🌳), veure'n la foto, esborrar o afegir a mà. |
| ⬇️ **Exporta** | Fitxers per a PVGIS, PVsyst, SAM i CSV, càlcul a PVGIS amb horitzó i sense, i opcions per desar o obrir projectes. |
| ⚙️ **Ajustos** | Projectes, ubicació, declinació (automàtica o manual), calibratges solars, fita, buits, arbres, camp de visió de la càmera, fotos i suavitzat. |

## 📤 Formats d'exportació

| Format | Contingut | Ús |
|---|---|---|
| **PVGIS (.txt)** | Alçada de l'horitzó en graus a azimuts equiespaiats (pas de 1° a 10°), començant pel **Nord** i en sentit horari. Un valor per línia. | [PVGIS](https://re.jrc.ec.europa.eu/pvg_tools/) → *Horitzó calculat* → carregar fitxer |
| **PVGIS userhorizon** | Els mateixos valors separats per comes | Paràmetre `userhorizon` de l'API de PVGIS |
| **🌐 PVGIS amb horitzó i sense** | Obre l'API `PVcalc` amb la potència, la inclinació, l'orientació i les pèrdues de les teves plaques (o angles òptims) | Compara `E_y` per saber quants kWh/any perds |
| **PVsyst (CSV)** | `Azimuth;Height`, amb azimut **Sud = 0°**, Est negatiu i Oest positiu | Horitzó a PVsyst |
| **SAM (CSV)** | Taula de pèrdues del feix directe (%) per azimut × altitud, cada 10° | SAM → Shading → *Azimuth by altitude* |
| **CSV genèric** | `azimut_deg,elevacio_deg` cada 1°, amb **Nord = 0°** | Excel, scripts, altres programes |
| **CSV de punts** | Punts mesurats: valors corregits i en brut, tipus, origen i data | Traçabilitat |
| **Projecte (.json)** | Tots els punts, ajustos, fotos i panoràmica | Continuar la mesura o compartir-la (també obre els .json de la v1) |
| **Panoràmica (JPG)** | Foto de 360° amb les trajectòries del sol, el perfil i els punts | Ensenyar d'un cop d'ull on fa ombra |
| **Informe (PNG / PDF)** | Gràfic, resum, taula mes a mes i perfil per a PVGIS | Enviar a l'instal·lador |

> Convé validar la importació a cada programa la primera vegada que el facis servir. Els fitxers d'exportació fan servir el perfil complet (els arbres amb fulles).

## 🎯 Precisió

- **Elevació:** ±1° aproximadament, si el mòbil es manté quiet.
- **Azimut:** ±5–10° només amb la brúixola. Calibrant amb el sol queda en **±1–2°**. La fita de referència detecta les desviacions durant la mesura.
- **Declinació magnètica:** es calcula amb el model WMM2025 (vàlid fins al 2030), que coincideix amb els valors de prova oficials de la NOAA amb un error de menys de 0,01°. A Barcelona és d'uns +2,1° E. Amb el calibratge solar no cal.
- **Hores de sol i pèrdues:** estimació amb cel clar (model ASHRAE) sobre el pla de les plaques, el dia representatiu de cada mes. És orientativa: per a la producció real, fes servir PVGIS amb el fitxer exportat.
- Entre punts, el perfil s'interpola linealment. Els buits grans (per defecte, més de 30°) es poden tractar com a horitzó lliure (0°).

## 🔧 Requisits

- Android amb **Chrome** i un mòbil que tingui magnetòmetre (brúixola).
- L'app s'ha de servir per **HTTPS**, com ara GitHub Pages, perquè la càmera i els sensors funcionin.
- iOS té un suport bàsic, però no s'hi ha provat.

## 🍴 Tenir la teva pròpia còpia

1. Inicia la sessió a GitHub, obre aquest repositori i prem **Fork**.
2. A la teva còpia, ves a **Settings → Pages** (al mòbil, *Settings* és dins de **More ▾**).
3. A *Source*, tria **Deploy from a branch**, la branca `main` i la carpeta `/ (root)`, i prem **Save**.
4. En 1 o 2 minuts estarà a `https://EL-TEU-USUARI.github.io/horitzo-solar/`.

## 🗂️ Estructura

```
index.html      Interfície (HTML + CSS)
app.js          Lògica de l'app (sensors, mesura, realitat augmentada, gràfics, exportació, projectes)
tutorial.js     Tutorial del primer ús (què fa l'eina i les matemàtiques)
calc.js         Càlculs purs: posició del sol (NOAA), declinació WMM2025, perfil i anàlisi mensual
manifest.json   Manifest PWA (instal·lació)
sw.js           Service worker (funcionament sense connexió)
icon-*.png      Icones
```

Sense dependències ni passos de compilació. Les dades de la v1 es migren automàticament.

---

*Eina orientativa per a estudis de viabilitat solar. Per a projectes professionals, contrasta els resultats amb mesures topogràfiques o eines especialitzades.*

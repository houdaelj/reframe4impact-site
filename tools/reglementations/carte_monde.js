// Génère tools/reglementations/monde.json : fond de carte du monde pour /fr/reglementations/.
// Source : Natural Earth 1:50m via le paquet npm world-atlas (domaine public).
// Le Maroc est dessiné d'un seul tenant, Sahara compris (fusion des deux entités Natural Earth, sans frontière interne).
// Usage : (dans un dossier temporaire) npm i world-atlas@2 topojson-client@3 topojson-simplify@3 d3-geo@3
//         puis NODE_PATH=<ce dossier>/node_modules node tools/reglementations/carte_monde.js (écrit monde.json à côté du script).
const topo=require('topojson-client'),simp=require('topojson-simplify'),d3=require('d3-geo'),fs=require('fs');
let t=JSON.parse(JSON.stringify(require('world-atlas/countries-50m.json')));
let tHi=simp.presimplify(JSON.parse(JSON.stringify(t))); tHi=simp.simplify(tHi, simp.quantile(tHi,0.5)); t=simp.presimplify(t); t=simp.simplify(t, simp.quantile(t,0.12));
const geoms=t.objects.countries.geometries.filter(g=>g.id!=='010');
const EU=['040','056','100','191','196','203','208','233','246','250','276','300','348','372','380','428','440','442','470','528','616','620','642','703','705','724','752'];
const W=1000;
const proj=d3.geoNaturalEarth1();
const all={type:'FeatureCollection',features:geoms.map(g=>topo.feature(t,g))};
proj.fitExtent([[0,0],[W,520]],all);
const path=d3.geoPath(proj).digits(1);
const ma=topo.merge(tHi,tHi.objects.countries.geometries.filter(g=>g.id==='504'||g.id==='732'));
const eu=topo.merge(t,geoms.filter(g=>EU.includes(g.id)));
const others=geoms.filter(g=>g.id!=='504'&&g.id!=='732');
const [[x0,y0],[x1,y1]]=path.bounds(all);
const H=Math.ceil(y1);
let out={w:W,h:H,
 rest: others.filter(g=>!EU.includes(g.id)).map(g=>path(topo.feature(t,g))).filter(Boolean).join(''),
 euC: others.filter(g=>EU.includes(g.id)).map(g=>path(topo.feature(t,g))).filter(Boolean).join(''),
 eu: path(eu), ma: path(ma), maC: path.centroid(ma), euCtr: proj([10,50]), maB: path.bounds(ma)};
fs.writeFileSync(require('path').join(__dirname,'monde.json'),JSON.stringify(out));
console.log(W,H,out.rest.length,out.euC.length,out.ma.length,out.maC,out.maB,out.euCtr);

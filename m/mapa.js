// Mapa de parcelas: satélite + dibujo del KML. index.html lo carga la primera vez que se abre el mapa
// y usa de ahí la lista de lotes (R), los filtros (vis), la ubicación (me) y las Copec con TCT.
// m/datos.json: f = dibujo del KML, b = fichas, a[i] = {p: contorno en f, b: ficha en b} del lote R[i].
const MAPA=(()=>{
const ZONA=[[-35.98,-71.9],[-34.88,-70.88]],LIM=[[-36.6,-72.6],[-34,-70.2]];
// Teselas Sentinel-2 (zoom 11) con parcelas: m/s_x_y.webp
const TS=[[614,1239],[614,1240],[615,1237],[615,1239],[615,1240],[616,1237],[616,1239],[616,1240],[616,1241],[616,1242],[616,1243],[617,1238],[617,1239],[617,1240],[617,1241],[617,1243],[618,1235],[618,1236],[618,1237],[618,1238],[618,1239],[618,1240],[618,1241],[619,1234],[619,1235],[619,1236],[619,1237],[619,1238],[619,1239],[619,1240],[620,1234],[620,1236]];
const S={
P:'<svg width="26" height="26" viewBox="0 0 26 26"><rect x="1" y="1" width="24" height="24" rx="4" fill="#1f5fd6" stroke="#fff" stroke-width="2"/><text x="13" y="19.5" text-anchor="middle" font-size="18" font-weight="700" fill="#fff" font-family="sans-serif">P</text></svg>',
F:'<svg width="26" height="30" viewBox="0 0 26 30"><path d="M5 29V3" stroke="#fff" stroke-width="3"/><path d="M6 3c6-3 9 3 17 0v13c-8 3-11-3-17 0z" fill="#7cc7f5" stroke="#fff" stroke-width="1.5"/></svg>',
i:'<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13" fill="#fff" stroke="#1f5fd6" stroke-width="3"/><circle cx="15" cy="9" r="2" fill="#1f5fd6"/><path d="M15 13v9" stroke="#1f5fd6" stroke-width="3.4"/></svg>',
W:'<svg width="28" height="26" viewBox="0 0 28 26"><path d="M14 2 27 24H1z" fill="#ffd43b" stroke="#222" stroke-width="2"/><path d="M14 9v7m0 3v2" stroke="#222" stroke-width="2.6"/></svg>'};
const caja=$('zm'),ficha=$('fi'),movil=()=>caja.clientWidth<760;
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tesela=(x,y,nx,ny)=>{const la=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/2048)))*180/Math.PI,lo=x=>x/2048*360-180;return[[la(y+ny),lo(x)],[la(y),lo(x+nx)]]};
const tarjeta=i=>cards.find(c=>ix(c)==i);

const map=L.map('lm',{zoomControl:false,minZoom:8,maxZoom:18,zoomSnap:.25,maxBounds:LIM,preferCanvas:true});
L.control.zoom({position:'bottomright',zoomInTitle:'Acercar',zoomOutTitle:'Alejar'}).addTo(map);
map.attributionControl.setPrefix(false).addAttribution('Zona: Copernicus Sentinel-2, nov-dic 2026 · Lotes: Esri, Maxar');
['zona','det','fb','fa'].forEach((n,k)=>map.createPane(n).style.zIndex=201+k);
map.fitBounds(ZONA);
const Z=tesela(614,1233,8,12);
L.imageOverlay('m/mini.webp',Z,{pane:'zona'}).addTo(map);L.imageOverlay('m/zona.webp',Z,{pane:'zona'}).addTo(map);
TOWNS.forEach(([n,la,lo])=>L.marker([la,lo],{interactive:false,keyboard:false,icon:L.divIcon({className:'tw',html:n,iconSize:null})}).addTo(map));

const G={con:L.layerGroup(),cam:L.layerGroup(),ais:L.layerGroup(),ico:L.layerGroup()},ver={con:1,cam:1,ais:1,ico:1,tct:1};
const puntosG=L.layerGroup().addTo(map),tctG=L.layerGroup().addTo(map),yoG=L.layerGroup().addTo(map);
let D=null,sel=-1,resalte=null,dibujado=false,sinBandera=new Set();

// ---- fotos: se bajan sólo las que entran en la pantalla
const puestas={};
function fotos(){const z=map.getZoom(),b=map.getBounds();
 const pon=(k,url,B,pane)=>{if(!puestas[k]&&b.intersects(B)){puestas[k]=1;L.imageOverlay(url,B,{pane}).addTo(map)}};
 if(z>=11.25)TS.forEach(([x,y])=>pon(x+'_'+y,`m/s_${x}_${y}.webp`,tesela(x,y,1,1),'det'));
 if(z>=13.5)R.forEach((r,i)=>['a','b'].forEach((s,k)=>{const v=r.v[k];if(!v||(s=='a'&&z<14.5))return;
  const[la,lo]=r.c,ky=110540,kx=111320*Math.cos(la*RAD);
  pon(i+s,`img/${i}${s}.jpg`,[[la-(v[1]+v[2])/ky,lo+v[0]/kx],[la-v[1]/ky,lo+(v[0]+v[2])/kx]],'f'+s)}))}

// ---- dibujo del KML
function dibuja(){if(dibujado||!D)return;dibujado=true;
 const lote=new Map(D.a.map((a,i)=>[a.p,i]));
 D.f.forEach((f,j)=>{
  if(f.t=='l'||f.t=='p'){const rojo=f.c=='#ff0000',i=lote.get(j),g=f.t=='p'&&(!rojo||i!=null)?G.con:rojo?G.ais:G.cam;
   const o={color:f.c=='#0000ff'?'#2b4dff':f.c,weight:f.w+.5,fill:false,interactive:false};
   L.polyline(f.t=='p'?[...f.g,f.g[0]]:f.g,{...o,color:'#000',opacity:.35,weight:f.w+3}).addTo(g);
   (f.t=='p'?L.polygon:L.polyline)(f.g,o).addTo(g);
   if(i!=null)L.polygon(f.g,{stroke:false,fillOpacity:.01}).on('click',()=>ir(i)).addTo(g);return}
  const n=f.t=='P'?'':(f.n||'')+(f.d&&f.t=='F'?' · '+f.d:'');
  L.marker(f.g,{icon:L.divIcon({className:'ic',html:S[f.t]+(n?`<span class="lb">${esc(n)}</span>`:''),iconSize:[28,30],iconAnchor:f.t=='F'?[5,29]:[14,15]}),keyboard:false,title:n||'Estacionamiento'})
   .on('click',()=>{if(f.b!=null)return acceso(f.b);
    if(f.t=='F'){const q=R.map((r,i)=>[map.distance(r.c,f.g),i]).sort((a,b)=>a[0]-b[0])[0];if(q[0]<700)ir(q[1])}}).addTo(G.ico)})}
function marca(){if(resalte)resalte.remove();resalte=null;
 if(sel>=0&&dibujado)resalte=L.polygon(D.f[D.a[sel].p].g,{color:'#fff',weight:6,opacity:.9,fillColor:'#2b4dff',fillOpacity:.12,interactive:false}).addTo(map).bringToBack()}
function capas(){const z=map.getZoom();if(z>=13)dibuja();marca();
 for(const k in G)z>=13&&ver[k]&&(k!='ico'||z>=13.75)?G[k].addTo(map):G[k].remove()}

// ---- puntos: de lejos se agrupan; de cerca quedan sólo los lotes sin bandera en el KML
function puntos(){puntosG.clearLayers();const z=map.getZoom(),C=[];
 let v=vis().map(ix);if(z>=13.75)v=v.filter(i=>sinBandera.has(i));
 v.forEach(i=>{const q=map.project(R[i].c),c=z<13&&C.find(c=>c.q.distanceTo(q)<30);c?c.a.push(i):C.push({q,a:[i]})});
 C.forEach(({a})=>{const n=a.length,s=n>1?Math.min(40,26+n*1.2):20,cu=new Set(a.map(i=>R[i].cu)),color=cu.size>1?'#1d3557':CC[R[a[0]].cu];
  const la=a.reduce((x,i)=>x+R[i].c[0],0)/n,lo=a.reduce((x,i)=>x+R[i].c[1],0)/n;
  L.marker([la,lo],{title:n>1?n+' lotes':R[a[0]].lote,zIndexOffset:500,icon:L.divIcon({className:'',iconSize:[s,s],html:`<div class="mk" style="width:${s}px;height:${s}px;background:${color}${cu.size==1&&R[a[0]].cu==0?';color:#3a2f00':''}">${n>1?n:''}</div>`})})
   .on('click',()=>n==1?ir(a[0]):vuela(L.latLngBounds(a.map(i=>R[i].c)).pad(.25),{maxZoom:13.5,duration:.9})).addTo(puntosG)})}
function tct(){tctG.clearLayers();if(!ver.tct)return;
 TCT.forEach((s,i)=>{if(L.latLngBounds(LIM).contains([s[0],s[1]]))L.marker([s[0],s[1]],{title:'Copec con TCT, '+s[3],icon:L.divIcon({className:'',iconSize:[14,14],html:'<div class="mk tc3" style="width:14px;height:14px"></div>'})}).on('click',()=>estacion(i)).addTo(tctG)})}
function yo(){yoG.clearLayers();$('myo').style.display=me&&L.latLngBounds(LIM).contains(me)?'':'none';
 if(me)L.marker(me,{interactive:false,keyboard:false,zIndexOffset:2000,icon:L.divIcon({className:'',iconSize:[20,20],html:'<div class="mk yo" style="width:20px;height:20px"></div>'})}).addTo(yoG)}
function leyenda(){$('zlg').innerHTML=CU.map((n,i)=>`<span><i style="background:${CC[i]};border-radius:7px;width:11px;height:11px"></i>${n}</span>`).join('')
 +'<span><i style="background:#fff;border:3px solid #d6001c;border-radius:7px;width:11px;height:11px;box-sizing:border-box"></i>Copec con TCT</span>'
 +(me?'<span><i style="background:#1a73e8;border-radius:7px;width:11px;height:11px"></i>Tú</span>':'')+`<span>${vis().length} lotes (filtros actuales)</span>`}

// ---- movimiento y ficha
function vuela(B,o){quieto?map.fitBounds(B,{...o,animate:false}):map.flyToBounds(B,o)}
function margen(){return movil()?{paddingTopLeft:[24,56],paddingBottomRight:[24,caja.clientHeight*.52+28]}:{paddingTopLeft:[50,50],paddingBottomRight:[430,50]}}
const tabla=r=>r.length?'<table>'+r.map(([a,b])=>`<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')+'</table>':'';
function muestra(t,sub,html){ficha.innerHTML=`<div class="fh"><h3>${esc(t)}</h3><button type="button" aria-label="Cerrar ficha">✕</button></div><div class="fc"><div class="pr">${sub}</div>${html}</div>`;
 ficha.classList.add('on');caja.classList.add('op');ficha.querySelector('button').onclick=cierra}
function cierra(){ficha.classList.remove('on');caja.classList.remove('op');sel=-1;marca()}
const botones=ll=>`<div class="bt"><a class="g" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving">Google Maps</a><a class="w" target="_blank" rel="noopener" href="https://waze.com/ul?ll=${ll}&navigate=yes">Waze</a></div>`;
const tierra=ll=>`<a target="_blank" rel="noopener" href="https://earth.google.com/web/search/${ll}">Google Earth</a>`;
const lejos=p=>me?' · a '+km(hv(me,p))+' de ti':'';
function ir(i){sel=i;const r=R[i],a=D.a[i],c=tarjeta(i),cf=[...c.querySelectorAll('.tg')].map(t=>t.textContent).find(t=>t.startsWith('CF ')),est=[...c.querySelectorAll('.lk a')].find(x=>/estacionamiento/i.test(x.textContent));
 muestra(r.lote,`${esc(c.querySelector('.pr').textContent)}<br>${[CU[r.cu],SUP[r.s],cf].filter(Boolean).map(esc).join(' · ')}${lejos(r.a)}`,
  botones(r.a.join(','))+`<div class="f3">${est?`<a target="_blank" rel="noopener" href="${esc(est.href)}">Estacionamiento</a>`:''}<a href="#" id="fv">Ver foto del lote</a>${tierra(r.c.join(','))}</div>`+(a.b!=null?tabla(D.b[a.b].r):'<p class="pr">El KML de este lote no trae ficha.</p>'));
 $('fv').onclick=e=>{e.preventDefault();show(i,0)};
 marca();const B=L.latLngBounds(D.f[a.p].g);if(map.distance(r.a,r.c)<1500)B.extend(r.a);
 vuela(B,{...margen(),maxZoom:17.5,duration:1.4})}
function acceso(j){const b=D.b[j],ll=b.p.join(',');sel=-1;marca();muestra(b.n,'Acceso'+lejos(b.p),botones(ll)+`<div class="f3">${tierra(ll)}</div>`+tabla(b.r))}
function estacion(i){const s=TCT[i];sel=-1;marca();muestra('Copec '+s[3],esc(s[2])+lejos(s),`<div class="tgs">${tctTags(s)}</div>`+botones(s[0]+','+s[1]))}
function todas(){const v=vis().map(i=>R[ix(i)].c);cierra();if(me&&L.latLngBounds(ZONA).contains(me))v.push(me);
 vuela(v.length?L.latLngBounds(v).pad(.06):L.latLngBounds(ZONA),{maxZoom:14,duration:1,paddingTopLeft:[10,20],paddingBottomRight:[10,10]})}

[['con','Contornos'],['cam','Caminos'],['ais','Aislación'],['ico','Iconos y nombres'],['tct','Copec con TCT']].forEach(([k,n])=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=true;c.onchange=()=>{ver[k]=c.checked;k=='tct'?tct():capas()};l.append(c,n);$('cp').append(l)});
$('mta').onclick=todas;
$('myo').onclick=()=>{cierra();quieto?map.setView(me,14):map.flyTo(me,14,{duration:1.2})};
const mueve=()=>{fotos();capas();puntos()};
map.on('moveend',mueve);
// Lo que cambia desde afuera: filtros y ubicación
function refresca(){puntos();tct();yo();leyenda()}
const listo=fetch('m/datos.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{D=d;
 const F=d.f.filter(f=>f.t=='F');R.forEach((r,i)=>{if(!F.some(f=>map.distance(f.g,r.c)<250))sinBandera.add(i)});refresca();mueve()});
// i: lote al que ir; sin i, muestra todos los lotes del filtro
return{listo,refresca,abre(i){map.invalidateSize();refresca();i==null?todas():ir(i)}};
})();

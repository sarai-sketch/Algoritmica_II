'use strict';

// FRONTIERS: juego local con Segment Tree, TSP (Held-Karp) y Convex Hull.
const BASE_TEMPLATE = [
  { id:0, key:'aster', name:'Aster', type:'CAPITAL', x:170, y:285, owner:'blue', capital:true, defense:22, troops:20, neighbors:[1,2,3] },
  { id:1, key:'northwatch', name:'Northwatch', type:'FORTALEZA', x:305, y:150, owner:'blue', capital:false, defense:14, troops:13, neighbors:[0,3] },
  { id:2, key:'westport', name:'Westport', type:'PUERTO', x:300, y:420, owner:'blue', capital:false, defense:16, troops:14, neighbors:[0,3] },
  { id:3, key:'stonegate', name:'Stonegate', type:'FRONTERA', x:465, y:285, owner:'blue', capital:false, defense:18, troops:17, neighbors:[0,1,2,4] },
  { id:4, key:'frosthold', name:'Frosthold', type:'FRONTERA', x:600, y:150, owner:'red', capital:false, defense:16, troops:15, neighbors:[3,5,6,7] },
  { id:5, key:'eastwatch', name:'Eastwatch', type:'FORTALEZA', x:790, y:150, owner:'red', capital:false, defense:17, troops:14, neighbors:[4,6] },
  { id:6, key:'ironhold', name:'Ironhold', type:'CAPITAL', x:835, y:300, owner:'red', capital:true, defense:24, troops:21, neighbors:[4,5,7] },
  { id:7, key:'emberport', name:'Emberport', type:'PUERTO', x:720, y:420, owner:'red', capital:false, defense:15, troops:13, neighbors:[4,6] }
];

// Peajes de las carreteras del mapa (en billetes). Coinciden con cpp/tsp.cpp.
const ROAD_TOLLS = [
  {a:0,b:1,toll:1},{a:0,b:2,toll:2},{a:0,b:3,toll:12},
  {a:1,b:3,toll:1},{a:2,b:3,toll:2},{a:3,b:4,toll:5},
  {a:4,b:5,toll:2},{a:4,b:6,toll:5},{a:4,b:7,toll:2},
  {a:5,b:6,toll:1},{a:6,b:7,toll:2}
];

// Adaptador WebAssembly: solo convierte entradas y resultados para la interfaz.
// No hay XMLHttpRequest, fetch, servidor ni algoritmos duplicados en JavaScript.
// Adaptador: los tres algoritmos se ejecutan en C++17 compilado a WebAssembly.
// JavaScript solo prepara datos, muestra resultados y anima las acciones.
let motor;
function setOwnerFlags(input){
  for(let i=0;i<8;i++) input[16+i]=bases[i]?.owner==='blue'?1:0;
  input[16]=1;
}
function cpp(command){
  const [op,...args]=command.split(' '), valores=args.map(Number), m=motor;
  const input=new Int32Array(m.memory.buffer,m.obtener_entrada(),32);
  let ok;
  if(op==='init'||op==='hull'){
    input.fill(0);input.set(valores.slice(1));
    ok=m[op==='init'?'inicializar':'convex_hull'](valores[0]);
  }else if(op==='tsp'){
    const modo=valores[0],n=valores[1],ids=valores.slice(2);
    input.fill(0);input.set(ids,0);input[8]=modo;setOwnerFlags(input);
    ok=m.tsp(n);
  }else if(op==='leg'){
    input.fill(0);setOwnerFlags(input);
    ok=m.tramo(valores[0],valores[1],valores[2]);
  }else if(op==='query')ok=m.consultar(...valores);
  else if(op==='update')ok=m.actualizar_base(...valores);
  else if(op==='nodes')ok=m.nodos();
  if(ok!==1) throw new Error('Las bases elegidas no están conectadas por una carretera libre');
  const v=Array.from(new Float64Array(m.memory.buffer,m.obtener_salida(),m.obtener_cantidad()));
  const records=(start,width,fn)=>{const r=[];for(let i=start;i+width<=v.length;i+=width)r.push(fn(...v.slice(i,i+width)));return r;};
  const acciones=['fuera del rango','rango cubierto','dividir segmento','actualizar hoja','descender actualizacion','recalcular ancestro'];
  const seg=(node,l,r,action,sum,min)=>({node,l,r,action:acciones[action],...(action===0?{}:{sum,min})});
  const point=id=>{const {x,y,name}=BASE_TEMPLATE[id];return {id,x,y,name};};
  switch(op){
    case 'init':return {ok:true,engine:'C++17 / WASM'};
    case 'query':return {sum:v[0],min:v[1],trace:records(2,6,seg)};
    case 'update':return {trace:records(0,6,seg)};
    case 'nodes':return records(0,6,(node,l,r,depth,sum,min)=>({node,l,r,depth,sum,min}));
    case 'hull':return {area:v[0],hull:v.slice(2,2+v[1]).map(point),trace:records(10,3,(id,accion,turn)=>({point:point(id),action:['agregar_inferior','retirar_inferior','agregar_superior','retirar_superior'][accion],turn}))};
    case 'tsp':return {score:v[0],route:v.slice(2,2+v[1]),trace:records(11,5,(mask,from,to,cost,improved)=>({mask,from,to,cost,improved:!!improved,action:improved?'mejorar estado':'descartar candidato'}))};
    case 'leg':return {score:v[0],money:v[1],toll:v[2],distance:v[3],path:v.slice(5,5+v[4]).map(Number)};
  }
}

class SegmentTree {
  constructor(values){cpp('init '+values.length+' '+values.join(' '));this.values=values.slice();}
  update(pos,value){const r=cpp(`update ${pos} ${value}`);this.values[pos]=value;lastUpdateTrace=r.trace;if(segLab)segInvalidate();return r.trace;}
  query(l,r){return cpp(`query ${l} ${r}`);}
  visualNodes(){return cpp('nodes');}
}
function convexHull(points){return cpp('hull '+points.length+' '+points.map(p=>p.id).join(' '));}
function solveTSP(points,mode=0){return cpp('tsp '+mode+' '+points.length+' '+points.map(p=>p.id).join(' '));}
function solveLeg(from,to,mode){return cpp(`leg ${from} ${to} ${mode}`);}
// Longitud de cada tramo solamente para interpolar el dibujo del convoy.
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}

let bases=[], tree=null, selectedBaseId=null, sourceId=null, targetId=null, turn=1, supplies=46, enemyMoney=32, actionPoints=2, maxAP=2;
let lastUpdateTrace=[], replayTimer=null, convoyAnimation=0, motionToken=0, busy=false;
let tspLab=null, lastLoadedConvoy=null; // laboratorio TSP: {plan,steps,ids,i,timer}
let segLab=null; // laboratorio Segment Tree: {kind,steps,nodes,i,timer,...}
let hullLab=null; // laboratorio Convex Hull: {steps,result,i,timer,...}
let selectedConvoy=new Set(), currentTab='operations', currentAlgo='segment', lastTsp=null, lastHull=null, lastSegmentTrace=[], lastQuery=null, routeIds=null, showHulls=true, gameOver=false, logItems=[], routePlans=null, chosenRouteMode=0, convoyPlanning=false;
const $=id=>document.getElementById(id);

function resetGame() {
  leavePlanner();stopReplay();convoyAnimation++;motionToken++;busy=false;$('convoyLayer').innerHTML='';$('soldierLayer').innerHTML='';lastUpdateTrace=[];$('battleMessage').textContent='Tu misión: conquista la capital roja.';
  tspLab=null;lastLoadedConvoy=null;hullLab=null;renderTspLab();
  segLab=null;renderSegLab();
  bases=BASE_TEMPLATE.map(b=>({...b})); tree=new SegmentTree(bases.map(b=>b.defense)); selectedBaseId=null;sourceId=null;targetId=null;turn=1;supplies=46;enemyMoney=32;actionPoints=2;lastTsp=null;lastSegmentTrace=[];lastQuery=null;routeIds=null;showHulls=true;gameOver=false;logItems=[];routePlans=null;chosenRouteMode=0;convoyPlanning=false;
  selectedConvoy=new Set([3]);
  addLog('Sistema','La Federación Azul inicia operaciones desde Aster.');
  addLog('Inteligencia','Ironhold es la capital roja. El enemigo atacará y reforzará sus fronteras cada turno.');
  initRangeSelects();renderAll();
}
function addLog(kind,message) { const time=`T${String(turn).padStart(2,'0')}`; logItems.unshift({time,kind,message}); logItems=logItems.slice(0,18); renderLog(); }
function renderLog() {
  $('eventLog').innerHTML=logItems.map(e=>`<div class="log-entry"><time>${e.time}</time><span><b class="${e.kind==='Azul'?'log-blue':e.kind==='Rojo'?'log-red':''}">${escapeHtml(e.kind)}</b> ${escapeHtml(e.message)}</span></div>`).join('');
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function ownerBases(owner){return bases.filter(b=>b.owner===owner);}
function hullFor(owner){return convexHull(ownerBases(owner));}
function hullPath(hull){if(hull.length<3)return '';return `M ${hull.map(p=>`${p.x},${p.y}`).join(' L ')} Z`;}
function syncTree(){bases.forEach((b,i)=>{if(tree.values[i]!==b.defense)tree.update(i,b.defense);});}
function renderAll(){stopReplay();syncTree();renderMap();renderTop();renderSelected();renderConvoyChoices();renderTree();renderDefenseSummary();renderLog();renderControls();renderHullPanel();if(lastTsp)renderTspPanel();if(convoyPlanning)drawConvoyPreview();}
function renderTop(){ $('turnValue').textContent=String(turn).padStart(2,'0');$('supplyValue').textContent=`$ ${supplies}`;$('blueTerritory').innerHTML=`${ownerBases('blue').length} <small>/ 8 bases</small>`;$('redTerritory').innerHTML=`${ownerBases('red').length} <small>/ 8 bases</small>`;$('redStatus').textContent=gameOver?(ownerBases('red').length===0?'DERROTADO':`$ ${enemyMoney}`):`$ ${enemyMoney}`;$('apValue').textContent=`${actionPoints} / ${maxAP}`;$('apDots').innerHTML=Array.from({length:maxAP},(_,i)=>`<i class="ap-dot ${i<actionPoints?'active':''}"></i>`).join('');$('phaseLabel').textContent=gameOver?'PARTIDA FINALIZADA':'TU TURNO';$('turnNote').textContent=gameOver?'La partida ha terminado. Inicia una nueva para volver a jugar.':`Te quedan ${actionPoints} puntos de acción.`;}
function renderMap(){
  const blueHull=hullFor('blue'),redHull=hullFor('red');lastHull={blue:blueHull,red:redHull};
  $('hullLayer').innerHTML=showHulls?`${blueHull.hull.length>=3?`<path class="hull-blue" d="${hullPath(blueHull.hull)}"/>`:''}${redHull.hull.length>=3?`<path class="hull-red" d="${hullPath(redHull.hull)}"/>`:''}`:'';
  const edgeHtml=[];
  for(const road of ROAD_TOLLS){
    const a=bases[road.a],b=bases[road.b];
    const openRoad=a.owner==='blue'&&b.owner==='blue';
    edgeHtml.push(`<path class="edge ${openRoad?'':'blocked-edge'}" d="M ${a.x} ${a.y} L ${b.x} ${b.y}"/>`);
    if(convoyPlanning||routeIds){
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const mx=(a.x+b.x)/2-dy/len*13,my=(a.y+b.y)/2+dx/len*13;
      edgeHtml.push(`<g class="toll-marker ${openRoad?'':'blocked'}" transform="translate(${mx} ${my})"><circle r="13"/><text y="4">${openRoad?'$'+road.toll:'×'}</text></g>`);
    }
  }
  $('edgeLayer').innerHTML=edgeHtml.join('');
  if(routeIds&&routeIds.length>1){const pts=routeIds.map(id=>bases[id]);$('routeLayer').innerHTML=`<polyline class="edge active-route" points="${pts.map(p=>`${p.x},${p.y}`).join(' ')}"/>`;}else $('routeLayer').innerHTML='';
  $('baseLayer').innerHTML=bases.map(b=>{
    const attackable=b.owner==='red'&&sourceId!==null&&bases[sourceId].owner==='blue'&&bases[sourceId].neighbors.includes(b.id);
    const cls=['base-node',b.owner,b.capital?'capital':'',b.id===selectedBaseId?'selected':'',b.id===targetId?'target':'',attackable?'attackable':''].filter(Boolean).join(' ');
    const cap=b.capital?`<circle class="capital-ring" r="39"/><text class="capital-star" x="0" y="8">★</text><text class="capital-tag" x="0" y="-49">CAPITAL</text>`:'<path d="M-11 9V-8H-6V-2H-2V-8H3V-2H7V-8H11V9Z" fill="#f5e4bd" stroke="#1a3545" stroke-width="1.5"/><rect x="-3" y="2" width="6" height="7" fill="#26394a"/>';
    return `<g class="${cls}" data-base="${b.id}" transform="translate(${b.x} ${b.y})" tabindex="0" role="button" aria-label="${b.name}${b.capital?', CAPITAL':''}, ${b.owner==='blue'?'Azul':'Rojo'}, defensa ${b.defense}"><circle class="node-halo" r="32"/><circle class="node-core" r="23"/>${cap}<text class="node-label" x="0" y="48">${b.name}</text><text class="node-defense" x="0" y="65">🛡 ${b.defense} · ⚔ ${b.troops}</text></g>`;
  }).join('');
  document.querySelectorAll('[data-base]').forEach(el=>{el.addEventListener('click',()=>onBaseClick(Number(el.dataset.base)));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onBaseClick(Number(el.dataset.base));}});});
}

function onBaseClick(id){
  if(gameOver||busy)return;
  if(convoyPlanning){
    const base=bases[id];
    if(base.owner==='blue'&&id!==0){if(selectedConvoy.has(id))selectedConvoy.delete(id);else selectedConvoy.add(id);renderConvoyChoices();calculateRoutePlans();}
    else showToast(id===0?'Aster es el depósito: de ahí sale el convoy.':'Solo puedes abastecer bases azules.');
    return;
  }
  stopReplay();const b=bases[id];
  if(b.owner==='blue'){
    selectedBaseId=id;sourceId=id;targetId=null;
    $('selectionReadout').innerHTML=`<span class="readout-dot" style="background:#4da3ff"></span> ORIGEN: ${b.name} · elige una base roja resaltada`;
    message(`Origen seleccionado: ${b.name}. Ahora elige el objetivo rojo que quieres atacar.`);
  }else{
    selectedBaseId=id;
    if(sourceId===null){targetId=null;showToast('Primero selecciona una base azul de origen.');message('Elige primero tu base azul de origen y después el objetivo rojo.');}
    else if(!bases[sourceId].neighbors.includes(id)){targetId=null;showToast(`${b.name} no está conectada directamente con ${bases[sourceId].name}.`);message(`No hay conexión directa entre ${bases[sourceId].name} y ${b.name}. Elige una base roja resaltada.`);}
    else{targetId=id;$('selectionReadout').textContent=`ATAQUE: ${bases[sourceId].name} → ${b.name}`;message(`Objetivo confirmado: ${b.name}. Comprueba sus defensas y pulsa ATACAR.`);}
  }
  renderMap();renderSelected();renderControls();
}
function renderSelected(){
  const b=selectedBaseId===null?null:bases[selectedBaseId];
  if(!b){$('attackSource').textContent='Origen: —';$('attackTarget').textContent='Objetivo: —';$('selectionReadout').textContent='Elige una base azul de origen';$('selectedType').textContent='—';$('selectedDetails').innerHTML='<div class="empty-selection">Selecciona una base del mapa para consultar sus datos.</div>';return;}
  $('selectedType').textContent=b.capital?'CAPITAL':b.type;
  $('selectedDetails').innerHTML=`<div class="detail-owner"><span style="color:${b.owner==='blue'?'#78bdff':'#ff8b8b'}">●</span> ${b.owner==='blue'?'Control azul':'Control rojo'} · ${b.capital?'CAPITAL NACIONAL':'Instalación estratégica'}</div><div class="detail-grid"><div class="detail-metric"><span>DEFENSA</span><strong>${b.defense}</strong></div><div class="detail-metric"><span>TROPAS</span><strong>${b.troops}</strong></div><div class="detail-metric"><span>COORDENADAS</span><strong>${b.x},${b.y}</strong></div></div>`;
  $('attackSource').textContent=`Origen: ${sourceId===null?'—':bases[sourceId].name}`;$('attackTarget').textContent=`Objetivo: ${targetId===null?'—':bases[targetId].name}`;
}
function renderControls(){
  const valid=sourceId!==null&&targetId!==null&&bases[sourceId].owner==='blue'&&bases[targetId].owner==='red'&&bases[sourceId].neighbors.includes(targetId);
  const friendly=selectedBaseId!==null&&bases[selectedBaseId].owner==='blue';const locked=busy||gameOver||actionPoints<=0;
  $('attackButton').disabled=!valid||locked||supplies<8;$('attackButton').textContent=valid?`Atacar ${bases[targetId].name} (8 billetes)`:'Atacar (8 billetes)';
  $('reinforceButton').disabled=!friendly||locked||supplies<7;$('reinforceButton').textContent='Reforzar (7 billetes)';
  $('convoyButton').disabled=locked||ownerBases('blue').length<2;$('endTurnButton').disabled=busy||gameOver;
  $('convoyButton').textContent='Planificar reparto';
  $('attackButton').title=valid?'':'Elige una base azul de origen y una roja adyacente';$('reinforceButton').title=friendly?'':'Elige una base azul para reforzarla';$('convoyButton').title='Abre el planificador de rutas en el panel lateral';
  $('actionTitle').textContent=gameOver?'Partida finalizada':busy?'Operación en curso…':valid?`Objetivo: ${bases[targetId].name}`:friendly?`Origen: ${bases[selectedBaseId].name}`:'Elige origen y objetivo';
  $('actionDescription').textContent=gameOver?'Pulsa Nueva partida para volver a jugar.':busy?'Observa las unidades en el mapa.':actionPoints===0?'Sin acciones. Pulsa Siguiente turno.':valid?`Desde ${bases[sourceId].name} · cuesta 8 billetes y 1 acción`:friendly?'Ahora selecciona una base roja resaltada para atacar. También puedes reforzar esta base.':'Primero selecciona una base azul y luego el objetivo rojo.';
}

function message(text){$('battleMessage').textContent=text;}
function setBusy(value){busy=value;renderControls();}
function updateBaseDefense(b,value){b.defense=Math.max(1,Math.round(value));tree.update(b.id,b.defense);}
function attack(){
  if(busy||gameOver||actionPoints<=0||supplies<8||sourceId===null||targetId===null)return;
  stopReplay();convoyAnimation++;$('convoyLayer').innerHTML='';const s=bases[sourceId],t=bases[targetId];
  if(s.owner!=='blue'||t.owner!=='red'||!s.neighbors.includes(t.id))return;
  const power=s.troops+9,required=t.defense+Math.ceil(t.troops*.30)+2;
  supplies-=8;actionPoints--;setBusy(true);renderTop();message(`Tus soldados salen de ${s.name} rumbo a ${t.name}…`);
  animateSoldiers(s,t,'blue',()=>{
    if(power>=required){
      t.owner='blue';t.troops=Math.max(8,power-required+8);updateBaseDefense(t,Math.max(8,Math.round(t.defense*.65)+3));s.troops=Math.max(4,s.troops-4);
      addLog('Azul',`¡${t.name} conquistada! Convex Hull actualiza la frontera.`);selectedBaseId=t.id;sourceId=t.id;targetId=null;message(`¡${t.name} conquistada! Ahora puedes usarla como nuevo origen.`);
    }else{
      const damage=Math.max(5,Math.floor(power*.27));updateBaseDefense(t,t.defense-damage);s.troops=Math.max(4,s.troops-2);
      addLog('Azul',`Ataque contra ${t.name}: -${damage} defensa. El objetivo sigue bajo control rojo.`);selectedBaseId=t.id;message(`${t.name} resistió. Perdió ${damage} de defensa; puedes volver a atacar desde ${s.name}.`);
    }
    setBusy(false);afterPlayerAction();if(ownerBases('blue').some(b=>b.key==='ironhold'))finishGame(true);
  });
}
function reinforce(){if(busy||gameOver||selectedBaseId===null||actionPoints<=0||supplies<7)return;stopReplay();const b=bases[selectedBaseId];if(b.owner!=='blue')return;supplies-=7;actionPoints--;b.troops=Math.min(48,b.troops+8);updateBaseDefense(b,b.defense+7);addLog('Azul',`${b.name} recibe refuerzos: +8 tropas y +7 defensa.`);message(`${b.name} reforzada: +8 tropas y +7 defensa.`);afterPlayerAction();}

function renderConvoyChoices(){
  const owned=ownerBases('blue').filter(b=>b.id!==0);
  for(const id of selectedConvoy)if(!owned.some(b=>b.id===id))selectedConvoy.delete(id);
  $('convoyDestinations').innerHTML=owned.map(b=>`<label class="destination-choice"><input type="checkbox" data-convoy="${b.id}" ${selectedConvoy.has(b.id)?'checked':''}/><span><strong>${b.name}</strong><small>${b.capital?'Capital':'Base'} · ${b.troops} tropas</small></span><b>+4 tropas</b></label>`).join('')||'<p class="planner-empty">Conquista otra base para habilitar destinos.</p>';
  document.querySelectorAll('[data-convoy]').forEach(input=>input.addEventListener('change',e=>{const id=Number(e.target.dataset.convoy);if(e.target.checked)selectedConvoy.add(id);else selectedConvoy.delete(id);calculateRoutePlans();}));
}
function makeRoutePlan(destinations,mode){
  const points=[bases[0],...destinations.map(id=>bases[id])];
  const result=solveTSP(points,mode);
  const order=result.route.map(pos=>points[pos].id);
  const legs=[];let route=[];
  let totalMoney=0,totalToll=0,totalDistance=0;
  for(let i=0;i<order.length-1;i++){
    const leg=solveLeg(order[i],order[i+1],mode);
    legs.push({from:order[i],to:order[i+1],...leg});
    totalMoney+=leg.money;totalToll+=leg.toll;totalDistance+=leg.distance;
    route=route.concat(route.length?leg.path.slice(1):leg.path);
  }
  return {mode,score:result.score,trace:result.trace,routeOrder:order,routeIds:route,destinationIds:destinations.slice(),legs,moneyCost:Math.round(totalMoney),tollCost:Math.round(totalToll),fuelCost:Math.round(totalMoney-totalToll),distance:totalDistance};
}
function calculateRoutePlans(){
  const destinations=[...selectedConvoy].filter(id=>bases[id]&&bases[id].owner==='blue').sort((a,b)=>a-b);
  if(!destinations.length){routePlans=null;$('routeOptions').innerHTML='<div class="planner-empty">Selecciona al menos una base amiga para repartir provisiones.</div>';$('sendSelectedConvoy').disabled=true;drawConvoyPreview();return;}
  try{
    routePlans={economy:makeRoutePlan(destinations,0),fast:makeRoutePlan(destinations,1)};
    renderRouteOptions();
  }catch(e){routePlans=null;$('routeOptions').innerHTML=`<div class="planner-empty">No existe una ruta terrestre disponible: ${escapeHtml(e.message)}</div>`;$('sendSelectedConvoy').disabled=true;drawConvoyPreview();}
}
function renderRouteOptions(){
  if(!routePlans)return;
  const options=[routePlans.economy,routePlans.fast];
  $('routeOptions').innerHTML=options.map(plan=>{
    const active=chosenRouteMode===plan.mode;
    const label=plan.mode===0?'MÁS ECONÓMICA':'MÁS RÁPIDA';
    const route=plan.routeIds.map(id=>bases[id].name).join(' → ');
    const legs=plan.legs.map(l=>`<span>${bases[l.from].name} → ${bases[l.to].name}: <b>${l.money} billetes</b> (peaje ${l.toll})</span>`).join('');
    return `<button type="button" class="route-option ${active?'chosen':''}" data-route-mode="${plan.mode}"><span class="route-option-head"><b>${label}</b><strong>${plan.moneyCost} billetes</strong></span><span class="route-option-path">${route}</span><span class="route-option-meta">Peajes $${plan.tollCost} · Combustible $${plan.fuelCost} · ${Math.round(plan.distance)} km</span><span class="route-option-legs">${legs}</span><span class="route-pick">${active?'Ruta seleccionada':'Elegir esta ruta'}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-route-mode]').forEach(btn=>btn.addEventListener('click',()=>{chosenRouteMode=Number(btn.dataset.routeMode);renderRouteOptions();renderMap();}));
  const plan=routePlans[chosenRouteMode===0?'economy':'fast'];
  $('sendSelectedConvoy').disabled=!plan||supplies<plan.moneyCost||actionPoints<=0||busy;
  $('plannerWallet').textContent=`Tu dinero: ${supplies} billetes · Costo: ${plan.moneyCost} billetes`;
  $('plannerWallet').classList.toggle('insufficient',supplies<plan.moneyCost);
  drawConvoyPreview();
}
function openConvoyPlanner(){
  if(busy||gameOver||actionPoints<=0||ownerBases('blue').length<2)return;
  stopReplay();if(!convoyPlanning)plannerPrevTab=currentTab==='convoy'?'operations':currentTab;convoyPlanning=true;routeIds=null;const owned=new Set(ownerBases('blue').filter(b=>b.id!==0).map(b=>b.id));selectedConvoy=new Set([...selectedConvoy].filter(id=>owned.has(id)));if(!selectedConvoy.size)selectedConvoy.add(owned.has(3)?3:[...owned][0]);chosenRouteMode=0;
  switchTab('convoy');renderConvoyChoices();renderMap();calculateRoutePlans();
}
function closeConvoyPlanner(){convoyPlanning=false;stopConvoyPreview();switchTab(plannerPrevTab==='algorithms'?'algorithms':'operations');renderMap();}
function leavePlanner(){if(convoyPlanning)closeConvoyPlanner();}

// ===== Planificador en el panel lateral: la ruta elegida se anima en el mapa =====
let plannerPrevTab='operations', previewToken=0, previewActive=false;
function stopConvoyPreview(){
  previewToken++;
  if(previewActive){previewActive=false;$('convoyLayer').innerHTML='';}
  if($('traceLayer'))$('traceLayer').innerHTML='';
}
function drawConvoyPreview(){
  const token=++previewToken,layer=$('traceLayer');
  if(previewActive){previewActive=false;$('convoyLayer').innerHTML='';}
  if(!layer)return;
  if(!convoyPlanning){layer.innerHTML='';return;}
  const plan=routePlans?routePlans[chosenRouteMode===0?'economy':'fast']:null;
  const alt=routePlans?routePlans[chosenRouteMode===0?'fast':'economy']:null;
  const line=ids=>ids.map(id=>`${bases[id].x},${bases[id].y}`).join(' ');
  let out='';
  if(plan&&alt&&alt.routeIds.join()!==plan.routeIds.join())out+=`<polyline class="preview-alt" points="${line(alt.routeIds)}"/>`;
  if(plan)out+=`<polyline class="preview-glow" points="${line(plan.routeIds)}"/><polyline class="preview-route" points="${line(plan.routeIds)}"/>`;
  [...selectedConvoy].filter(id=>bases[id]&&bases[id].owner==='blue').forEach(id=>{out+=`<circle class="preview-ring" cx="${bases[id].x}" cy="${bases[id].y}" r="40"/>`;});
  const specs=[];
  if(plan){
    plan.routeOrder.slice(1,-1).forEach((id,k)=>{const b=bases[id];out+=`<circle cx="${b.x+34}" cy="${b.y-34}" r="12" fill="#09111e" stroke="#ffc663" stroke-width="2.5"/><text x="${b.x+34}" y="${b.y-29}" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">${k+1}</text>`;});
    plan.legs.forEach(l=>{const m=tspPathMid(l.path.map(id=>bases[id]));specs.push({x:m.x,y:m.y,text:`💵 ${l.money}`,color:'#6be0b0'});});
  }
  layer.innerHTML=out+segPlaceTags(specs,true);
  if(plan&&plan.routeIds.length>1)runConvoyPreviewTruck(plan,token);
}
function runConvoyPreviewTruck(plan,token){
  previewActive=true;
  const pts=plan.routeIds.map(id=>bases[id]),seg=[],dests=new Set(plan.destinationIds),layer=$('convoyLayer');
  let total=0;
  for(let i=0;i<pts.length-1;i++){const d=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y);seg.push(d);total+=d;}
  const speed=170,pause=700;let start=null;
  function frame(now){
    if(token!==previewToken)return;
    if(start===null)start=now;
    const t=(now-start)%(total/speed*1000+pause),dist=Math.min(total,t/1000*speed);
    let acc=0,i=0;
    while(i<seg.length-1&&acc+seg[i]<dist){acc+=seg[i];i++;}
    const f=seg[i]?Math.min(1,(dist-acc)/seg[i]):1,a=pts[i],b=pts[i+1],x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
    let html=truckSvg(x,y,b.x>=a.x?1:-1,'VISTA PREVIA');
    for(const id of dests)if(Math.hypot(bases[id].x-x,bases[id].y-y)<42)html+=`<text class="delivery-label" x="${bases[id].x}" y="${bases[id].y-52}">ENTREGA ✓</text>`;
    layer.innerHTML=html;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function sendConvoy(){
  if(busy||gameOver||actionPoints<=0||!routePlans)return;
  const plan=routePlans[chosenRouteMode===0?'economy':'fast'];
  if(!plan||!plan.destinationIds.length)return;
  if(supplies<plan.moneyCost){showToast(`Necesitas ${plan.moneyCost} billetes; tienes ${supplies}.`);return;}
  stopReplay();supplies-=plan.moneyCost;actionPoints--;lastTsp={...plan,distance:plan.distance};routeIds=plan.routeIds.slice();
  const destinations=new Set(plan.destinationIds),delivered=new Set();closeConvoyPlanner();setBusy(true);renderTop();renderTspPanel();renderMap();
  message(`Carrito en camino por la ruta ${plan.mode===0?'económica':'rápida'}: ${plan.moneyCost} billetes (${plan.tollCost} en peajes).`);
  animateConvoy(plan.routeIds,id=>{
    if(!destinations.has(id)||delivered.has(id))return;
    delivered.add(id);const b=bases[id];b.troops=Math.min(45,b.troops+4);updateBaseDefense(b,b.defense+3);renderMap();renderTop();
    message(`${b.name} recibió provisiones: +4 tropas y +3 defensa.`);
  },()=>{addLog('Azul',`Convoy completado: ${delivered.size} entregas · ${plan.mode===0?'ruta económica':'ruta rápida'} · ${plan.moneyCost} billetes.`);setBusy(false);afterPlayerAction();message(`¡Reparto completado! Se gastaron ${plan.moneyCost} billetes, incluidos ${plan.tollCost} billetes de peajes.`);});
}

// Animación visual: los cálculos TSP y las actualizaciones de defensa siguen en C++.
function truckSvg(x,y,dir,label){return `<g transform="translate(${x} ${y})"><ellipse cy="17" rx="29" ry="8" fill="#15241d" opacity=".42"/><g transform="scale(${dir*1.18} 1.18)"><rect x="-26" y="-15" width="33" height="27" rx="4" fill="#cfab5e" stroke="#493923" stroke-width="3"/><path d="M-22 -11H3M-22 -3H3M-13 -14V10" stroke="#8e6738" stroke-width="2"/><path d="M7 -12H18L28 0V12H7Z" fill="#65bd79" stroke="#224b36" stroke-width="3"/><path d="M12 -8H17L23 -1H12Z" fill="#d6f6ff"/><circle cx="-15" cy="13" r="7" fill="#18232c" stroke="#d6dfd1" stroke-width="2"/><circle cx="18" cy="13" r="7" fill="#18232c" stroke="#d6dfd1" stroke-width="2"/><path d="M-15 -10V6M-23 -2H-7" stroke="#fff4cf" stroke-width="3"/></g><text class="unit-caption" y="-25">${label}</text></g>`;}
function animateConvoy(route,onDelivery=()=>{},onDone=()=>{}){const animation=++convoyAnimation;const layer=$('convoyLayer');if(route.length<2){onDone();return;}const pts=route.map(id=>bases[id]);let i=0,start=null;const travel=()=>Math.max(420,Math.min(950,distance(pts[i],pts[i+1])*2.2));function frame(now){if(animation!==convoyAnimation)return;if(start===null)start=now;const a=pts[i],b=pts[i+1],elapsed=now-start,d=travel(),t=Math.min(1,elapsed/d);const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;layer.innerHTML=truckSvg(x,y,b.x>=a.x?1:-1,'PROVISIONES');if(t===1){if(elapsed<d+240){layer.innerHTML+=`<text class="delivery-label" x="${b.x}" y="${b.y-52}">${i===route.length-2?'REGRESO':'ENTREGA ✓'}</text>`;}else{onDelivery(route[i+1]);i++;if(i===route.length-1){layer.innerHTML='';onDone();return;}start=now;}}requestAnimationFrame(frame);}requestAnimationFrame(frame);}
function soldierSvg(x,y,color,dir,phase){const uniform=color==='blue'?'#4aabff':'#f16e66',dark=color==='blue'?'#194b85':'#8b3034';return `<g transform="translate(${x} ${y}) scale(${dir*1.12} 1.12)"><ellipse cy="15" rx="9" ry="3" fill="#17271d" opacity=".5"/><path d="M-3 5L${-5+phase} 14M3 5L${5-phase} 14" stroke="${dark}" stroke-width="5" stroke-linecap="round"/><rect x="-7" y="-7" width="14" height="15" rx="4" fill="${uniform}" stroke="#172b3d" stroke-width="2"/><circle cy="-12" r="6" fill="#edcaa0" stroke="#172b3d" stroke-width="1.5"/><path d="M-8 -12Q-8 -23 0 -23Q8 -23 8 -12Z" fill="${dark}" stroke="#172b3d" stroke-width="1.5"/><path d="M2 -3L12 1" stroke="#edcaa0" stroke-width="4" stroke-linecap="round"/><path d="M7 -3H18" stroke="#263340" stroke-width="4" stroke-linecap="round"/></g>`;}
function animateSoldiers(a,b,color,done){const token=++motionToken,layer=$('soldierLayer'),dir=b.x>=a.x?1:-1;let start=null;function frame(now){if(token!==motionToken)return;if(start===null)start=now;const elapsed=now-start,t=Math.min(1,elapsed/1050),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;let markup='';for(let k=0;k<5;k++){const dx=(k%3-1)*24,dy=(Math.floor(k/3)-.5)*31;markup+=soldierSvg(x+dx,y+dy,color,dir,Math.sin(elapsed/70+k)*4);}if(t===1){const q=Math.min(1,(elapsed-1050)/650);markup+=`<g transform="translate(${b.x} ${b.y})"><circle r="${18+35*q}" fill="none" stroke="#ffe197" stroke-width="${5*(1-q)+1}" opacity="${1-q*.6}"/><path d="M0 -22L5 -7L20 -13L12 0L24 8L8 10L0 24L-6 9L-23 14L-13 0L-22 -12L-7 -8Z" fill="#ffe197" opacity="${1-q}"/></g>`;}layer.innerHTML=markup;if(elapsed<1700)requestAnimationFrame(frame);else{layer.innerHTML='';done();}}requestAnimationFrame(frame);}
function afterPlayerAction(){renderAll();if(actionPoints===0){$('turnNote').textContent='Sin puntos de acción. Finaliza tu turno para continuar.';} }
function chooseEnemyAttack(){
  let candidates=[];
  for(const source of ownerBases('red'))for(const id of source.neighbors){
    const target=bases[id];if(target.owner!=='blue')continue;
    const power=source.troops+5+Math.floor(turn/4);
    const required=target.defense+Math.ceil(target.troops*.35)+5;
    const urgency=target.capital?18:0;
    candidates.push({source,target,power,required,score:(power-required)+urgency});
  }
  candidates.sort((a,b)=>b.score-a.score);
  return candidates[0]||null;
}
function reinforceEnemyFront(){
  const fronts=ownerBases('red').filter(r=>r.neighbors.some(id=>bases[id].owner==='blue'));
  const target=(fronts.length?fronts:ownerBases('red')).sort((a,b)=>{
    const aNear=a.neighbors.some(id=>bases[id].capital&&bases[id].owner==='blue')?1:0;
    const bNear=b.neighbors.some(id=>bases[id].capital&&bases[id].owner==='blue')?1:0;
    return bNear-aNear||a.troops-b.troops;
  })[0];
  if(!target||enemyMoney<6)return;
  enemyMoney-=6;target.troops=Math.min(48,target.troops+5);updateBaseDefense(target,target.defense+2);
  addLog('Rojo',`El Dominio Rojo refuerza ${target.name}: +5 tropas y +2 defensa.`);
}
function enemyTurn(done){
  if(gameOver){done();return;}
  $('phaseLabel').textContent='TURNO ROJO';enemyMoney=Math.min(90,enemyMoney+14);
  const choice=chooseEnemyAttack();
  if(choice&&enemyMoney>=8){
    const {source,target,power,required}=choice;enemyMoney-=8;
    message(`¡Alerta! Tropas rojas de ${source.name} avanzan hacia ${target.name}.`);
    animateSoldiers(source,target,'red',()=>{
      if(power>=required){
        target.owner='red';target.troops=Math.max(8,power-required+9);updateBaseDefense(target,Math.max(8,Math.round(target.defense*.7)+3));source.troops=Math.max(5,source.troops-2);
        addLog('Rojo',`¡${target.name} conquistada! El frente rojo avanza.`);
        if(target.key==='aster'){setBusy(false);finishGame(false);done();return;}
      }else{
        const damage=Math.max(4,Math.floor(power*.22));updateBaseDefense(target,target.defense-damage);source.troops=Math.max(5,source.troops-1);
        addLog('Rojo',`Ataque enemigo contra ${target.name}: -${damage} defensa.`);
      }
      reinforceEnemyFront();
      message(`Turno rojo: ${target.name} ${target.owner==='red'?'cayó':'resistió el ataque'}. El enemigo ha reforzado su frente.`);
      done();
    });
  }else{reinforceEnemyFront();done();}
}

function endTurn(){
  if(busy||gameOver||convoyPlanning)return;
  stopReplay();convoyAnimation++;$('convoyLayer').innerHTML='';setBusy(true);
  enemyTurn(()=>{
    setBusy(false);
    if(gameOver){renderAll();return;}
    turn++;supplies=Math.min(110,supplies+18);actionPoints=maxAP;sourceId=null;targetId=null;selectedBaseId=null;routeIds=null;
    addLog('Sistema',`Comienza el turno ${turn}. Ingresan 18 billetes.`);
    renderAll();message(`Turno ${turn}: recibes 18 billetes. El Dominio Rojo también recibe presupuesto.`);
  });
}
function finishGame(won){gameOver=true;message(won?'¡VICTORIA! Conquistaste Ironhold.':'DERROTA: Aster ha caído.');actionPoints=0;renderAll();$('phaseLabel').textContent=won?'VICTORIA AZUL':'DERROTA AZUL';showToast(won?'¡Victoria! Ironhold ha sido conquistada.':'La capital Aster ha caído.');addLog('Sistema',won?'La Federación Azul domina el archipiélago.':'El Dominio Rojo ha capturado Aster.');renderLog();}
function renderDefenseSummary(){const q=tree.query(0,bases.length-1);$('totalDefense').textContent=q.sum;const min=q.min,idx=bases.findIndex(b=>b.defense===min);$('weakestSector').textContent=idx>=0?bases[idx].name:'—';}
// (renderTree ahora vive en el bloque «Laboratorio Segment Tree» más abajo)
// (querySegment ahora vive en el bloque «Laboratorio Segment Tree» más abajo)
function initRangeSelects(){const opts=bases.map(b=>`<option value="${b.id}">${b.id} · ${b.name}</option>`).join('');$('rangeLeft').innerHTML=opts;$('rangeRight').innerHTML=opts;$('rangeLeft').value='0';$('rangeRight').value='3';$('updatePos').innerHTML=opts;$('updatePos').value='1';}
// (renderTspPanel ahora vive en el bloque «Laboratorio TSP» más abajo)
function renderHullPanel(){const blue=hullFor('blue'),red=hullFor('red');lastHull={blue,red};renderHullLab();}

function stopReplay(){tspPause();segStepper.pause();hullStepper.pause();if(replayTimer!==null){clearInterval(replayTimer);replayTimer=null;}if($('traceLayer'))$('traceLayer').innerHTML='';if(lastHull&&$('hullLayer')&&showHulls){const b=lastHull.blue.hull,r=lastHull.red.hull;$('hullLayer').innerHTML=(b.length>=3?`<path class="hull-blue" d="${hullPath(b)}"/>`:'')+(r.length>=3?`<path class="hull-red" d="${hullPath(r)}"/>`:'');}}
function replaySteps(steps,draw,finish,ms=420){stopReplay();if(!steps.length){showToast('No hay pasos para reproducir.');return;}let i=0;draw(steps[i],i++);replayTimer=setInterval(()=>{if(i<steps.length){draw(steps[i],i++);}else{stopReplay();finish?.();}},ms);}
// ===== Laboratorio Segment Tree: ejemplo, consulta, actualización y pasos explicados =====
// Los pasos (nodo, rango, acción, suma, mínimo) los calcula C++; aquí solo se explican y colorean.
const SEG_INF=2147483647;
function segSpan(l,r){return l===r?`la base ${l} (${bases[l].name})`:`las bases ${l}–${r}`;}
function labStepper(prefix,getLab,render,draw){
  const el=s=>$(prefix+s);
  const api={
    pause(){const L=getLab();if(L&&L.timer){clearInterval(L.timer);L.timer=null;if(el('Play'))el('Play').textContent='Reproducir';}},
    go(i){const L=getLab();if(!L)return;L.i=Math.max(0,Math.min(L.steps.length-1,i));render();draw();},
    play(){
      const L=getLab();if(!L)return;
      if(L.timer){api.pause();return;}
      if(L.i>=L.steps.length-1)api.go(0);
      L.timer=setInterval(()=>{const M=getLab();if(!M||M.i>=M.steps.length-1){api.pause();return;}api.go(M.i+1);},Number(el('Speed').value));
      el('Play').textContent='Pausar';
    },
    wire(){
      el('Play').addEventListener('click',api.play);
      el('Prev').addEventListener('click',()=>{api.pause();api.go(getLab().i-1);});
      el('Next').addEventListener('click',()=>{api.pause();api.go(getLab().i+1);});
      el('Progress').addEventListener('input',e=>{api.pause();api.go(Number(e.target.value));});
      el('Speed').addEventListener('change',()=>{const L=getLab();if(L&&L.timer){api.pause();api.play();}});
    }
  };
  return api;
}
const segStepper=labStepper('seg',()=>segLab,()=>renderSegLab(),()=>{renderTree();drawSegMap();});
// Cada nodo del árbol es un grupo de bases [l,r]: se dibuja sobre el mapa con anillos, líneas al centro y etiquetas.
function segGroup(l,r){
  const ids=[];for(let k=l;k<=r;k++)ids.push(k);
  const cx=ids.reduce((a,k)=>a+bases[k].x,0)/ids.length,cy=ids.reduce((a,k)=>a+bases[k].y,0)/ids.length;
  return l===r?{ids,x:bases[l].x,y:bases[l].y-62}:{ids,x:cx,y:cy};
}
function segMapRing(k,r,color,w,dash){return `<circle cx="${bases[k].x}" cy="${bases[k].y}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''}/>`;}
function segMapTag(x,y,text,color){
  const w=Math.max(46,text.length*9+18);
  return `<rect x="${x-w/2}" y="${y-14}" width="${w}" height="28" rx="9" fill="#09111e" stroke="${color}" stroke-width="2.5"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="16" font-weight="700" fill="#ffffff">${text}</text>`;
}
function segPlaceTags(specs,withTolls){
  // prueba posiciones alternativas y elige la que menos tapa nombres/defensas de bases y otras etiquetas
  const zones=bases.map(b=>({x1:b.x-70,x2:b.x+70,y1:b.y-(b.capital?66:40),y2:b.y+72})),placed=[];
  if(withTolls)for(const road of ROAD_TOLLS){
    const a=bases[road.a],b=bases[road.b],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,mx=(a.x+b.x)/2-dy/len*13,my=(a.y+b.y)/2+dx/len*13;
    zones.push({x1:mx-16,x2:mx+16,y1:my-16,y2:my+16});
  }
  const offsets=[[0,0],[0,-50],[0,50],[-100,0],[100,0],[0,-95],[0,95],[-100,-50],[100,-50],[-100,50],[100,50]];
  const order=specs.map((s,k)=>k).sort((a,b)=>(specs[b].cur?1:0)-(specs[a].cur?1:0));
  const pos=[];
  for(const k of order){
    const s=specs[k],w=Math.max(46,s.text.length*9+18),h=28;let best=null;
    for(const [dx,dy] of offsets){
      const r={x1:s.x+dx-w/2,x2:s.x+dx+w/2,y1:s.y+dy-h/2,y2:s.y+dy+h/2};let sc=0;
      for(const z of zones.concat(placed))sc+=Math.max(0,Math.min(r.x2,z.x2)-Math.max(r.x1,z.x1))*Math.max(0,Math.min(r.y2,z.y2)-Math.max(r.y1,z.y1));
      if(r.x1<55||r.x2>945||r.y1<68||r.y2>508)sc+=1e7;
      if(!best||sc<best.sc)best={sc,dx,dy,r};
    }
    placed.push(best.r);pos[k]={x:s.x+best.dx,y:s.y+best.dy};
  }
  const lines=specs.map((s,k)=>(s.ids||[]).map(b=>`<line x1="${bases[b].x}" y1="${bases[b].y}" x2="${pos[k].x}" y2="${pos[k].y}" stroke="${s.color}" stroke-width="3" opacity="${s.cur?.7:.45}"/>`).join('')).join('');
  return lines+specs.map((s,k)=>segMapTag(pos[k].x,pos[k].y,s.text,s.color)).join('');
}
function drawSegMap(){
  const L=segLab,layer=$('traceLayer');
  if(!L||!layer)return;
  const s=L.steps[L.i],color={'fuera del rango':'#8298ad','rango cubierto':'#70e5af','dividir segmento':'#5da9e8','descender actualizacion':'#5da9e8','actualizar hoja':'#f1c16c','recalcular ancestro':'#f1c16c'};
  const curNode=s.final?null:s.node;
  let rings='';const specs=[];
  // objetivo: rango consultado (consulta) o base que se actualiza (actualización)
  (L.kind==='query'?segGroup(L.l,L.r).ids:[L.pos]).forEach(k=>{rings+=segMapRing(k,46,'#f1c16c',2,'4 6');});
  for(let k=0;k<=L.i;k++){
    const t=L.steps[k];
    if(t.action==='rango cubierto'){
      const gr=segGroup(t.l,t.r);
      gr.ids.forEach(b=>{rings+=segMapRing(b,36,'#70e5af',4);});
      if(t.node!==curNode)specs.push({x:gr.x,y:gr.y,text:`Σ ${t.sum}`,color:'#70e5af',ids:gr.ids});
    }
    if(t.action==='actualizar hoja'&&t.node!==curNode){
      rings+=segMapRing(t.l,36,'#f1c16c',4);
      specs.push({x:bases[t.l].x,y:bases[t.l].y-62,text:L.oldVal!==undefined?`🛡 ${L.oldVal} → ${t.sum}`:`🛡 ${t.sum}`,color:'#f1c16c',ids:[t.l]});
    }
  }
  if(!s.final){
    const gr=segGroup(s.l,s.r),c=color[s.action]||'#ffffff';
    gr.ids.forEach(b=>{
      rings+=segMapRing(b,36,c,5,s.action==='fuera del rango'?'8 6':'')+segMapRing(b,43,'#ffffff',2);
    });
    const node=`[${s.l},${s.r}]`;
    const text={'fuera del rango':`${node} fuera ✗`,'rango cubierto':`${node} usado · Σ ${s.sum}`,'dividir segmento':`${node} dividir`,'descender actualizacion':`${node} bajando`,
      'actualizar hoja':L.oldVal!==undefined?`🛡 ${L.oldVal} → ${s.sum}`:`🛡 ${s.sum}`,'recalcular ancestro':`${node} Σ ${s.sum}`}[s.action];
    specs.push({x:gr.x,y:gr.y,text,color:c,cur:true,ids:gr.ids});
  }
  if($('hullLayer'))$('hullLayer').innerHTML='';
  layer.innerHTML=rings+segPlaceTags(specs);
}
function segInvalidate(){segStepper.pause();segLab=null;renderSegLab();renderTree();if($('traceLayer'))$('traceLayer').innerHTML='';}
function segAccum(L,i){let sum=0,min=SEG_INF,count=0;for(let k=0;k<=i;k++){const s=L.steps[k];if(s.action==='rango cubierto'){sum+=s.sum;min=Math.min(min,s.min);count++;}}return {sum,min,count};}
function segDisplayNodes(L){
  const over=new Map();
  for(let k=0;k<=L.i;k++){const s=L.steps[k];if(s.action==='actualizar hoja'||s.action==='recalcular ancestro')over.set(s.node,s);}
  return L.nodes.map(n=>over.has(n.node)?{...n,sum:over.get(n.node).sum,min:over.get(n.node).min}:n);
}
function segStates(L){
  const cls={'fuera del rango':'sg-out','rango cubierto':'sg-cov','dividir segmento':'sg-split','descender actualizacion':'sg-path','actualizar hoja':'sg-changed','recalcular ancestro':'sg-changed'},map=new Map();
  for(let k=0;k<=L.i;k++){const s=L.steps[k];if(s.action)map.set(s.node,cls[s.action]);}
  return map;
}
function segStepText(L,s){
  const q=L.kind==='query',rng=q?`[${L.l},${L.r}]`:'',name=bases[L.pos??0].name,node=`[${s.l},${s.r}]`;
  if(s.final){
    if(q){const a=segAccum(L,L.i);return `<b>Resultado:</b> suma = <b>${a.sum}</b>, mínimo = <b>${a.min}</b>. Se usaron solo <b>${a.count}</b> nodos ya calculados (hay ${bases.length} bases), sin recorrer base por base.`;}
    const rec=L.steps.filter(x=>x.action==='recalcular ancestro'),root=rec.find(x=>x.node===1),oldRoot=L.nodes.find(n=>n.node===1);
    const rootText=L.source==='demo'&&oldRoot&&root?`La suma total pasó de ${oldRoot.sum} a ${root.sum}. (Demostración: la defensa real de la partida no cambió.)`:(root?`La suma total ahora vale ${root.sum}.`:'');
    return `<b>Listo:</b> solo se recorrió un camino de la raíz a la hoja (${rec.length} nodos recalculados) en vez de reconstruir todo el árbol. ${rootText}`;
  }
  switch(s.action){
    case 'fuera del rango':return `Nodo ${node} (${segSpan(s.l,s.r)}) no toca el rango ${rng}: no aporta nada, lo <b>descarto</b>.`;
    case 'rango cubierto':{const a=segAccum(L,L.i);return `Nodo ${node} (${segSpan(s.l,s.r)}) está <b>completo dentro</b> de ${rng}: uso su suma (${s.sum}) y su mínimo (${s.min}) ya calculados, sin bajar más.<br>Acumulado: suma <b>${a.sum}</b>, mínimo <b>${a.min}</b>.`;}
    case 'dividir segmento':return `Nodo ${node} (${segSpan(s.l,s.r)}) tiene bases dentro y fuera de ${rng}: lo <b>divido</b> y reviso sus dos hijos.`;
    case 'descender actualizacion':return `Busco la hoja de <b>${name}</b>: bajo por el nodo ${node}, que todavía tiene su suma anterior (${s.sum}).`;
    case 'actualizar hoja':return `Llegué a la hoja de <b>${name}</b>: su defensa ${L.oldVal!==undefined?`pasa de ${L.oldVal} a <b>${s.sum}</b>`:`ahora vale <b>${s.sum}</b>`}.`;
    case 'recalcular ancestro':return `Subo: el nodo ${node} recalcula su suma y su mínimo con sus dos hijos → suma <b>${s.sum}</b>, mínimo <b>${s.min}</b>.`;
  }
  return '';
}
function segStepLabel(L,s){
  if(s.final)return L.kind==='query'?'Resultado':'Listo';
  const node=`[${s.l},${s.r}]`;
  switch(s.action){
    case 'fuera del rango':return `${node} fuera`;
    case 'rango cubierto':return `${node} usado · suma ${s.sum}`;
    case 'dividir segmento':return `${node} dividir`;
    case 'descender actualizacion':return `${node} bajar`;
    case 'actualizar hoja':return `hoja ${node} → ${s.sum}`;
    case 'recalcular ancestro':return `${node} recalcular · suma ${s.sum}`;
  }
  return node;
}
function renderSegLab(){
  const L=segLab;
  ['segPrev','segNext','segPlay','segProgress'].forEach(id=>{$(id).disabled=!L;});
  if(!L){
    $('rangeSumLabel').textContent='SUMA DEL RANGO';$('rangeMinLabel').textContent='MÍNIMO';
    $('rangeSum').textContent='—';$('rangeMin').textContent='—';$('segSource').textContent='';
    $('segmentTraceCount').textContent='';$('segmentTrace').innerHTML='';$('segTraceBox').hidden=true;
    $('segPlay').textContent='Reproducir';$('segProgress').max=0;$('segProgress').value=0;
    $('segExplain').innerHTML='';
    return;
  }
  const n=L.steps.length,s=L.steps[L.i];
  if(L.kind==='query'){
    const a=segAccum(L,L.i);
    $('rangeSumLabel').textContent='SUMA DEL RANGO';$('rangeMinLabel').textContent='MÍNIMO';
    $('rangeSum').textContent=a.count?a.sum:'—';$('rangeMin').textContent=a.count?a.min:'—';
    $('segSource').textContent=`Consulta del rango ${L.l}–${L.r} · en el mapa, cada grupo de bases es un nodo del árbol`;
  }else{
    const root=segDisplayNodes(L).find(x=>x.node===1);
    $('rangeSumLabel').textContent='RAÍZ · SUMA TOTAL';$('rangeMinLabel').textContent='RAÍZ · MÍNIMO';
    $('rangeSum').textContent=root?root.sum:'—';$('rangeMin').textContent=root?root.min:'—';
    $('segSource').textContent=L.source==='demo'?`Ejemplo: ${bases[L.pos].name} → defensa ${L.newVal} (no cambia la partida) · mira el mapa y el árbol`:'Última actualización de la partida';
  }
  $('segTraceBox').hidden=false;$('segmentTraceCount').textContent=`Paso ${L.i+1}/${n}`;
  $('segProgress').max=n-1;$('segProgress').value=L.i;
  $('segPlay').textContent=L.timer?'Pausar':'Reproducir';
  $('segPrev').disabled=L.i<=0;$('segNext').disabled=L.i>=n-1;
  $('segExplain').innerHTML=segStepText(L,s);
  $('segmentTrace').innerHTML=L.steps.map((x,k)=>`<li data-step="${k}" class="${k===L.i?'current':''}">${segStepLabel(L,x)}</li>`).join('');
  const cur=$('segmentTrace').querySelector('li.current');
  if(cur)$('segmentTrace').scrollTop=Math.max(0,cur.offsetTop-$('segmentTrace').clientHeight/2);
}
function renderTree(highlight=[]){
  const L=segLab,nodes=L?segDisplayNodes(L):tree.visualNodes(),states=L?segStates(L):new Map();
  const curStep=L&&L.steps[L.i],cur=curStep&&!curStep.final?curStep.node:null;
  const maxDepth=Math.max(...nodes.map(n=>n.depth)),hit=new Set(highlight.map(s=>s.node));
  const inRange=k=>L&&(L.kind==='query'?(k>=L.l&&k<=L.r):k===L.pos);
  let html='';
  for(let d=0;d<=maxDepth;d++){
    const level=nodes.filter(n=>n.depth===d);
    html+=`<div class="tree-level">${level.map(n=>{
      const leaf=n.l===n.r;
      return `<div data-tree-node="${n.node}" title="${leaf?bases[n.l].name:`Nodo ${n.node}`}" class="tree-node ${hit.has(n.node)?'hit':''} ${states.get(n.node)||''} ${n.node===cur?'sg-cur':''} ${leaf&&inRange(n.l)?'sg-in':''}"><strong>${n.sum}</strong><small>[${n.l},${n.r}] · min ${n.min===Infinity||n.min===SEG_INF?'—':n.min}</small>${leaf?`<em>${n.l} · ${bases[n.l].name.slice(0,3).toUpperCase()}</em>`:''}</div>`;
    }).join('')}</div>`;
  }
  $('treeVisual').innerHTML=html;
}
function loadSegLab(kind,steps,meta){
  segStepper.pause();
  segLab={kind,steps:[...steps,{final:true}],nodes:meta.nodes||tree.visualNodes(),i:0,timer:null,...meta};
  renderSegLab();renderTree();
}
function runSegQuery(l,r){
  if(l>r){showToast('El inicio del rango no puede superar el final.');return;}
  const q=tree.query(l,r);
  loadSegLab('query',q.trace,{l,r,source:'query'});
  segStepper.go(0);segStepper.play();
}
function querySegment(){runSegQuery(Number($('rangeLeft').value),Number($('rangeRight').value));}
function startSegDemo(){$('rangeLeft').value='1';$('rangeRight').value='6';runSegQuery(1,6);}
function startSegUpdateDemo(){
  const pos=Number($('updatePos').value),val=Math.round(Number($('updateValue').value));
  if(!Number.isFinite(val)||val<0||val>99){showToast('Escribe una defensa entre 0 y 99.');return;}
  const nodes=tree.visualNodes(),old=tree.values[pos];
  const trace=cpp(`update ${pos} ${val}`).trace;
  cpp(`update ${pos} ${old}`); // solo demostración: se devuelve el valor real de la partida
  loadSegLab('update',trace,{pos,oldVal:old,newVal:val,nodes,source:'demo'});
  segStepper.go(0);segStepper.play();
}
function playGameUpdate(){
  if(!lastUpdateTrace.length){showToast('Todavía no hay una actualización de la partida: refuerza una base o ataca primero.');return;}
  const leaf=lastUpdateTrace.find(s=>s.action==='actualizar hoja');
  loadSegLab('update',lastUpdateTrace,{pos:leaf?leaf.l:0,source:'game'});
  segStepper.go(0);segStepper.play();
}
function wireHelp(){
  document.addEventListener('click',e=>{
    const dot=e.target.closest('.help-dot'),inside=e.target.closest('.help-pop');
    document.querySelectorAll('.help-pop').forEach(pop=>{
      if(dot&&pop.id===dot.dataset.help)pop.hidden=!pop.hidden;
      else if(!inside)pop.hidden=true;
    });
    document.querySelectorAll('.help-dot').forEach(b=>{const pop=$(b.dataset.help);b.setAttribute('aria-expanded',String(!!pop&&!pop.hidden));});
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.help-pop').forEach(pop=>{pop.hidden=true;});});
}
function wireSegLab(){
  $('segDemoButton').addEventListener('click',startSegDemo);
  $('updateDemoButton').addEventListener('click',startSegUpdateDemo);
  $('segmentTrace').addEventListener('click',e=>{const li=e.target.closest('li[data-step]');if(li){segStepper.pause();segStepper.go(Number(li.dataset.step));}});
  segStepper.wire();
}
// ===== Laboratorio Convex Hull: ejemplo, pasos explicados y controles =====
// Los pasos (punto, acción, giro) los calcula C++; aquí solo se explican y se dibujan.
const HULL_COLORS={ida:'#ffc663',vuelta:'#5da9e8'};
function hullSetPoints(kind){return kind==='blue'?ownerBases('blue'):kind==='red'?ownerBases('red'):bases.slice();}
function hullSetLabel(kind){return kind==='blue'?'bases azules':kind==='red'?'bases rojas':'todas las bases';}
function buildHullSteps(result){
  const tr=result.trace,chains={ida:[],vuelta:[]};
  const order=tr.filter(s=>s.action==='agregar_inferior').map(s=>s.point);
  const copy=()=>({ida:chains.ida.slice(),vuelta:chains.vuelta.slice()});
  const steps=[{intro:true,order,snap:copy()}];
  tr.forEach((s,k)=>{
    const part=s.action.endsWith('inferior')?'ida':'vuelta',add=s.action.startsWith('agregar'),st=chains[part];
    const info={...s,part,add};
    if(add){info.prev=st[st.length-1]||null;info.prev2=st[st.length-2]||null;st.push(s.point);}
    else{
      info.prev=st[st.length-2]||null;
      const want='agregar_'+(part==='ida'?'inferior':'superior');
      for(let j=k+1;j<tr.length;j++){if(tr[j].action===want){info.next=tr[j].point;break;}}
      st.pop();
    }
    info.snap=copy();steps.push(info);
  });
  steps.push({final:true,order,snap:copy()});
  return steps;
}
function hullStepText(L,s){
  const names=a=>a.map(p=>p.name).join(', ');
  if(s.intro)return `Primero se <b>ordenan</b> las bases de izquierda a derecha: ${names(s.order)}. Después hay dos barridos: la <b>ida →</b> arma una mitad del borde y la <b>vuelta ←</b> la otra. Antes de agregar un punto se revisa si el último guardado sigue en el borde.`;
  if(s.final){
    const h=L.result.hull;
    if(h.length<3)return `<b>Listo:</b> con menos de 3 puntos no se forma una región (${names(h)||'sin puntos'}).`;
    return `<b>Listo:</b> la envolvente es ${h.map(p=>p.name).join(' → ')} (${h.length} vértices), área <b>${L.result.area.toFixed(0)} u²</b>. Cada punto entra y sale a lo sumo una vez, así que los barridos cuestan O(N); el orden inicial cuesta O(N log N).`;
  }
  const part=s.part==='ida'?'ida →':'vuelta ←',name=s.point.name;
  if(s.add){
    const start=s.prev?'':`Empieza el barrido de <b>${part}</b> (${s.part==='ida'?'izquierda a derecha':'derecha a izquierda'}). `;
    const check=s.prev2?`El giro ${s.prev2.name} → ${s.prev.name} → ${name} es correcto (orientación +1): ${s.prev.name} se queda. `:'';
    return `${start}${check}Agrego <b>${name}</b> a la cadena de ${part}.`;
  }
  const how=s.turn===0?'una línea recta (orientación 0)':'hacia el lado equivocado (orientación −1)';
  return `Pruebo agregar <b>${s.next?s.next.name:'el siguiente punto'}</b>, pero el giro ${s.prev.name} → <b>${name}</b>${s.next?` → ${s.next.name}`:''} es ${how}: ${name} queda dentro del borde y se <b>retira</b>.`;
}
function hullStepLabel(s){
  if(s.intro)return 'Ordenar las bases';
  if(s.final)return 'Envolvente final';
  const part=s.part==='ida'?'ida →':'vuelta ←';
  return s.add?`+ ${s.point.name} (${part})`:`− ${s.point.name} (giro ${s.turn})`;
}
function renderHullLab(){
  const L=hullLab;
  ['hullPrev','hullNext','hullPlay','hullProgress'].forEach(id=>{$(id).disabled=!L;});
  if(!L){
    const blue=lastHull&&lastHull.blue,red=lastHull&&lastHull.red;
    $('hullVerticesLabel').textContent='VÉRTICES AZULES';
    $('hullVertices').textContent=blue?blue.hull.length:'—';$('hullArea').textContent=blue?blue.area.toFixed(0)+' u²':'—';
    
    $('hullTraceCount').textContent='';$('hullTrace').innerHTML='';$('hullTraceBox').hidden=true;
    $('hullPlay').textContent='Reproducir';$('hullProgress').max=0;$('hullProgress').value=0;
    $('hullExplain').innerHTML='';
    return;
  }
  const n=L.steps.length,s=L.steps[L.i];
  $('hullVerticesLabel').textContent='VÉRTICES DE LA ENVOLVENTE';
  $('hullVertices').textContent=s.final?L.result.hull.length:'—';$('hullArea').textContent=s.final?L.result.area.toFixed(0)+' u²':'—';
  
  $('hullTraceBox').hidden=false;$('hullTraceCount').textContent=`Paso ${L.i+1}/${n}`;
  $('hullProgress').max=n-1;$('hullProgress').value=L.i;
  $('hullPlay').textContent=L.timer?'Pausar':'Reproducir';
  $('hullPrev').disabled=L.i<=0;$('hullNext').disabled=L.i>=n-1;
  $('hullExplain').innerHTML=hullStepText(L,s);
  $('hullTrace').innerHTML=L.steps.map((x,k)=>`<li data-step="${k}" class="${k===L.i?'current':''}">${hullStepLabel(x)}</li>`).join('');
  const cur=$('hullTrace').querySelector('li.current');
  if(cur)$('hullTrace').scrollTop=Math.max(0,cur.offsetTop-$('hullTrace').clientHeight/2);
}
function drawHullStep(){
  const L=hullLab,layer=$('traceLayer');
  if(!L||!layer)return;
  const s=L.steps[L.i],line=pts=>pts.map(q=>`${q.x},${q.y}`).join(' ');
  let out='';
  if(s.final&&L.result.hull.length>=3)out+=`<polygon points="${line(L.result.hull)}" fill="#70e5af" fill-opacity=".14" stroke="#70e5af" stroke-width="8" stroke-linejoin="round"/>`;
  else for(const part of ['ida','vuelta'])if(s.snap[part].length>1)out+=`<polyline points="${line(s.snap[part])}" fill="none" stroke="${HULL_COLORS[part]}" stroke-width="6" stroke-linejoin="round"/>`;
  if(!s.intro&&!s.final){
    const color=s.add?'#70e5af':'#ff7869';
    if(!s.add&&s.prev)out+=`<polyline points="${line([s.prev,s.point].concat(s.next?[s.next]:[]))}" fill="none" stroke="#ff7869" stroke-width="6" stroke-dasharray="10 6"/>`;
    if(!s.add&&s.next)out+=`<circle cx="${s.next.x}" cy="${s.next.y}" r="36" fill="none" stroke="#ffffff" stroke-width="4"/>`;
    out+=`<circle cx="${s.point.x}" cy="${s.point.y}" r="30" fill="none" stroke="${color}" stroke-width="5"/>`;
  }
  L.steps[0].order.forEach((q,k)=>{out+=`<circle cx="${q.x-30}" cy="${q.y-30}" r="11" fill="#09111e" stroke="#ffc663" stroke-width="2"/><text x="${q.x-30}" y="${q.y-25}" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">${k+1}</text>`;});
  if($('hullLayer'))$('hullLayer').innerHTML='';
  layer.innerHTML=out;
}
const hullStepper=labStepper('hull',()=>hullLab,()=>renderHullLab(),()=>drawHullStep());
function startHullDemo(){
  const kind=$('hullSet').value,pts=hullSetPoints(kind);
  if(!pts.length){showToast('No hay bases de ese bando para calcular la envolvente.');return;}
  hullStepper.pause();
  const result=convexHull(pts),steps=buildHullSteps(result);
  hullLab={steps,result,label:hullSetLabel(kind),points:pts.length,i:0,timer:null};
  renderHullLab();hullStepper.go(0);hullStepper.play();
}
function wireHullLab(){
  $('hullDemoButton').addEventListener('click',startHullDemo);
  $('hullTrace').addEventListener('click',e=>{const li=e.target.closest('li[data-step]');if(li){hullStepper.pause();hullStepper.go(Number(li.dataset.step));}});
  hullStepper.wire();
}
// ===== Laboratorio TSP: ejemplo, explicación paso a paso y controles =====
// Los pasos (estado, desde, hacia, costo, mejora) los calcula C++; aquí solo se explican y dibujan.
function tspUnit(plan,c,onMap){return Number(c.toFixed(1))+(plan.mode===0?(onMap?' 💵':' billetes'):' km');}
function tspNames(L,mask){return L.ids.map((id,p)=>mask&(1<<p)?bases[id].name:null).filter(Boolean).join(', ');}
function loadTspLab(plan,source){
  tspPause();
  const best=new Map();
  const steps=plan.trace.map(s=>{const key=s.mask+':'+s.to,prev=best.has(key)?best.get(key):null;if(s.improved)best.set(key,s.cost);return {...s,prev};});
  steps.push({final:true});
  const ids=[0,...plan.destinationIds],legs={};
  for(const a of ids)for(const b of ids)if(a!==b){try{legs[a+'-'+b]=solveLeg(a,b,plan.mode);}catch(e){}}
  tspLab={plan,steps,source,ids,legs,i:0,timer:null};
  renderTspLab();
}
function tspStepText(L,s){
  const plan=L.plan,nm=p=>bases[L.ids[p]].name;
  if(s.final)return `<b>Cierre.</b> Con todas las bases visitadas se elige el estado que, al volver a ${nm(0)}, sale más barato.<br><b>Ruta óptima:</b> ${plan.routeOrder.map(id=>bases[id].name).join(' → ')} · total ${tspUnit(plan,plan.score)}.`;
  const before=s.mask^(1<<s.to);
  const leg=L.legs[L.ids[s.from]+'-'+L.ids[s.to]],legCost=leg?(plan.mode===0?leg.money:leg.distance):null;
  const road=leg?` Carretera: ${leg.path.map(id=>bases[id].name).join(' → ')} (tramo <b>${tspUnit(plan,legCost)}</b>${plan.mode===0&&leg.toll?`, con peajes $${leg.toll}`:''}).`:'';
  const head=`<b>Estoy en ${nm(s.from)}</b> y ya visité {${tspNames(L,before)}}. Pruebo ir a <b>${nm(s.to)}</b>:${road} Costo acumulado: <b>${tspUnit(plan,s.cost)}</b>.`;
  const verdict=s.improved
    ?(s.prev===null?`Primera forma de llegar a ${nm(s.to)} habiendo visitado {${tspNames(L,s.mask)}}: se guarda.`:`Mejora el mejor camino conocido (${tspUnit(plan,s.prev)}): se guarda.`)
    :`Ya había un camino mejor (${tspUnit(plan,s.prev)}): se descarta.`;
  return head+'<br>'+verdict;
}
function renderTspMatrix(){
  const L=tspLab,el=$('tspMatrix');
  if(!L){el.innerHTML='';el.hidden=true;$('tspMatrixTitle').hidden=true;return;}
  el.hidden=false;$('tspMatrixTitle').hidden=false;
  const s=L.steps[L.i],cur=s.final?null:[L.ids[s.from],L.ids[s.to]],code=id=>bases[id].name.slice(0,3).toUpperCase();
  const cost=(a,b)=>{const l=L.legs[a+'-'+b];return l?Number((L.plan.mode===0?l.money:l.distance).toFixed(1)):'∞';};
  el.innerHTML=`<table><tr><th></th>${L.ids.map(b=>`<th title="${bases[b].name}">${code(b)}</th>`).join('')}</tr>`+
    L.ids.map(a=>`<tr><th title="${bases[a].name}">${code(a)}</th>${L.ids.map(b=>a===b?'<td class="self">—</td>':`<td class="${cur&&cur[0]===a&&cur[1]===b?'cur '+(s.improved?'':'bad'):''}">${cost(a,b)}</td>`).join('')}</tr>`).join('')+
    `</table>`;
}
function renderTspLab(){
  const L=tspLab;
  ['tspPrev','tspNext','tspPlay','tspProgress'].forEach(id=>{$(id).disabled=!L;});
  renderTspMatrix();
  if(!L){
    $('tspDistance').textContent='—';$('tspRouteText').textContent='';$('tspSource').textContent='';
    $('tspTraceCount').textContent='';$('tspTrace').innerHTML='';$('tspTraceBox').hidden=true;$('tspPlay').textContent='Reproducir';
    $('tspProgress').max=0;$('tspProgress').value=0;
    $('tspExplain').innerHTML='';
    return;
  }
  const plan=L.plan,n=L.steps.length;
  $('tspDistance').textContent=`${plan.moneyCost} billetes`;
  $('tspRouteText').textContent=plan.routeIds.map(id=>bases[id].name).join(' → ')+` · peajes $${plan.tollCost} · ${Math.round(plan.distance)} km`;
  $('tspSource').textContent=(L.source==='demo'?'Ejemplo':'Último convoy enviado')+` · ruta ${plan.mode===0?'económica':'rápida'} · mira el mapa para ver cada paso`;
  $('tspTraceBox').hidden=false;$('tspTraceCount').textContent=`Paso ${L.i+1}/${n}`;
  $('tspProgress').max=n-1;$('tspProgress').value=L.i;
  $('tspPlay').textContent=L.timer?'Pausar':'Reproducir';
  $('tspPrev').disabled=L.i<=0;$('tspNext').disabled=L.i>=n-1;
  $('tspExplain').innerHTML=tspStepText(L,L.steps[L.i]);
  const nm=p=>bases[L.ids[p]].name;
  $('tspTrace').innerHTML=L.steps.map((s,k)=>`<li data-step="${k}" class="${k===L.i?'current':''}">${s.final?'Cierre: ruta óptima':`${nm(s.from)} → ${nm(s.to)} · ${tspUnit(plan,s.cost)} ${s.improved?'mejora':'descartada'}`}</li>`).join('');
  const cur=$('tspTrace').querySelector('li.current');
  if(cur)$('tspTrace').scrollTop=Math.max(0,cur.offsetTop-$('tspTrace').clientHeight/2);
}
function tspRoadsSvg(){
  let out='';
  for(const road of ROAD_TOLLS){
    const a=bases[road.a],b=bases[road.b],open=a.owner==='blue'&&b.owner==='blue';
    if(!open&&a.owner==='red'&&b.owner==='red')continue;
    out+=open?`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#8ec5ff" stroke-width="9" stroke-linecap="round" opacity=".42"/>`
              :`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#ff7869" stroke-width="3" stroke-dasharray="6 8" opacity=".6"/>`;
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,mx=(a.x+b.x)/2-dy/len*13,my=(a.y+b.y)/2+dx/len*13;
    out+=`<g class="toll-marker ${open?'':'blocked'}" transform="translate(${mx} ${my})"><circle r="13"/><text y="4">${open?'$'+road.toll:'×'}</text></g>`;
  }
  return out;
}
function tspPathMid(pts){
  let tot=0;const seg=[];
  for(let i=0;i<pts.length-1;i++){const d=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y);seg.push(d);tot+=d;}
  let acc=0;
  for(let i=0;i<seg.length;i++){if(acc+seg[i]>=tot/2){const t=(tot/2-acc)/(seg[i]||1);return {x:pts[i].x+(pts[i+1].x-pts[i].x)*t,y:pts[i].y+(pts[i+1].y-pts[i].y)*t};}acc+=seg[i];}
  return pts[0];
}
function drawTspStep(){
  const L=tspLab,layer=$('traceLayer');
  if(!L||!layer)return;
  const s=L.steps[L.i];
  if(s.final){
    const pts=L.plan.routeIds.map(id=>bases[id]);
    layer.innerHTML=tspRoadsSvg()+`<polyline points="${pts.map(b=>`${b.x},${b.y}`).join(' ')}" fill="none" stroke="#70e5af" stroke-width="9" stroke-linejoin="round" opacity=".9"/>`
      +L.plan.destinationIds.map(id=>`<circle cx="${bases[id].x}" cy="${bases[id].y}" r="30" fill="none" stroke="#70e5af" stroke-width="5"/>`).join('');
    return;
  }
  const from=bases[L.ids[s.from]],to=bases[L.ids[s.to]],color=s.improved?'#70e5af':'#ff7869';
  let out=tspRoadsSvg();
  const leg=L.legs[L.ids[s.from]+'-'+L.ids[s.to]],path=leg?leg.path.map(id=>bases[id]):[from,to];
  L.ids.forEach((id,p)=>{if(s.mask&(1<<p))out+=`<circle cx="${bases[id].x}" cy="${bases[id].y}" r="24" fill="#ffc663" fill-opacity=".15" stroke="#ffc663" stroke-width="3"/>`;});
  out+=`<polyline points="${path.map(b=>`${b.x},${b.y}`).join(' ')}" fill="none" stroke="${color}" stroke-width="8" stroke-linejoin="round" stroke-dasharray="10 6"/>`
    +`<circle cx="${from.x}" cy="${from.y}" r="34" fill="none" stroke="#ffffff" stroke-width="4"/>`
    +`<circle cx="${to.x}" cy="${to.y}" r="30" fill="none" stroke="${color}" stroke-width="5"/>`
    ;
  const specs=[{x:to.x,y:to.y-62,text:`acum. ${tspUnit(L.plan,s.cost,true)}`,color,cur:true}];
  if(leg){const m=tspPathMid(path);specs.push({x:m.x,y:m.y,text:`tramo +${tspUnit(L.plan,L.plan.mode===0?leg.money:leg.distance,true)}`,color});}
  layer.innerHTML=out+segPlaceTags(specs,true);
}
function tspGo(i){
  if(!tspLab)return;
  tspLab.i=Math.max(0,Math.min(tspLab.steps.length-1,i));
  renderTspLab();drawTspStep();
}
function tspPause(){
  if(tspLab&&tspLab.timer){clearInterval(tspLab.timer);tspLab.timer=null;if($('tspPlay'))$('tspPlay').textContent='Reproducir';}
}
function tspPlay(){
  if(!tspLab)return;
  if(tspLab.timer){tspPause();return;}
  if(tspLab.i>=tspLab.steps.length-1)tspGo(0);
  tspLab.timer=setInterval(()=>{
    if(!tspLab||tspLab.i>=tspLab.steps.length-1){tspPause();return;}
    tspGo(tspLab.i+1);
  },Number($('tspSpeed').value));
  $('tspPlay').textContent='Pausar';
}
function startTspDemo(){
  const dest=ownerBases('blue').filter(b=>b.id!==0).map(b=>b.id).sort((a,b)=>a-b).slice(0,4);
  if(!dest.length){showToast('Necesitas al menos una base amiga para calcular una ruta.');return;}
  try{loadTspLab(makeRoutePlan(dest,Number($('tspDemoMode').value)),'demo');}
  catch(e){showToast('No hay ruta terrestre disponible: '+e.message);return;}
  tspGo(0);tspPlay();
}
function wireTspLab(){
  $('tspDemoButton').addEventListener('click',startTspDemo);
  $('tspPlay').addEventListener('click',tspPlay);
  $('tspPrev').addEventListener('click',()=>{tspPause();tspGo(tspLab.i-1);});
  $('tspNext').addEventListener('click',()=>{tspPause();tspGo(tspLab.i+1);});
  $('tspProgress').addEventListener('input',e=>{tspPause();tspGo(Number(e.target.value));});
  $('tspSpeed').addEventListener('change',()=>{if(tspLab&&tspLab.timer){tspPause();tspPlay();}});
  $('tspTrace').addEventListener('click',e=>{const li=e.target.closest('li[data-step]');if(li){tspPause();tspGo(Number(li.dataset.step));}});
}
function renderTspPanel(){
  if(lastTsp&&lastTsp!==lastLoadedConvoy){lastLoadedConvoy=lastTsp;loadTspLab(lastTsp,'convoy');}
  else renderTspLab();
}

function setupTabs(){document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>switchTab(btn.dataset.tab)));document.querySelectorAll('.algorithm-tab').forEach(btn=>btn.addEventListener('click',()=>switchAlgo(btn.dataset.algo)));}
function switchTab(tab){stopReplay();if(currentTab==='convoy'&&tab!=='convoy'&&convoyPlanning){convoyPlanning=false;stopConvoyPreview();renderMap();}currentTab=tab;$('labColumn').hidden=!(tab==='algorithms'||tab==='convoy');$('labToggle').setAttribute('aria-pressed',tab==='algorithms'?'true':'false');document.querySelector('.main-layout')?.classList.toggle('lab-open',tab==='algorithms'||tab==='convoy');document.querySelectorAll('.tab').forEach(b=>{const active=b.dataset.tab===tab;b.classList.toggle('active',active);b.setAttribute('aria-selected',active?'true':'false');});$('operationsPanel').classList.toggle('active',tab==='operations');$('algorithmsPanel').classList.toggle('active',tab==='algorithms');$('convoyPanel').classList.toggle('active',tab==='convoy');}
function switchAlgo(algo){stopReplay();currentAlgo=algo;document.querySelectorAll('.algorithm-tab').forEach(b=>b.classList.toggle('active',b.dataset.algo===algo));['segment','tsp','hull'].forEach(a=>$(`${a}View`).classList.toggle('active',a===algo));if(algo==='tsp'&&tspLab)drawTspStep();if(algo==='hull'&&hullLab)drawHullStep();if(algo==='segment'&&segLab)drawSegMap();}
function showToast(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),2500);}
function showHelp(){$('helpModal').hidden=false;}function closeHelp(){$('helpModal').hidden=true;}
function wireEvents(){
  $('labToggle').addEventListener('click',()=>switchTab(currentTab==='algorithms'?'operations':'algorithms'));$('replayUpdate').addEventListener('click',playGameUpdate);wireTspLab();wireHullLab();$('stopReplay').addEventListener('click',()=>{stopReplay();renderTree();renderHullPanel();if(lastTsp)renderTspPanel();});
  $('attackButton').addEventListener('click',()=>{leavePlanner();attack();});$('reinforceButton').addEventListener('click',()=>{leavePlanner();reinforce();});$('convoyButton').addEventListener('click',openConvoyPlanner);$('sendSelectedConvoy').addEventListener('click',sendConvoy);$('closeConvoy').addEventListener('click',closeConvoyPlanner);$('endTurnButton').addEventListener('click',()=>{leavePlanner();endTurn();});$('newGameButton').addEventListener('click',()=>{resetGame();showToast('Nueva partida iniciada.');});
  $('queryRangeButton').addEventListener('click',querySegment);wireSegLab();wireHelp();$('goSegmentTree').addEventListener('click',()=>{switchTab('algorithms');switchAlgo('segment');});$('backToOperations').addEventListener('click',()=>switchTab('operations'));$('showHullButton').addEventListener('click',()=>{stopReplay();showHulls=true;renderMap();showToast('Envolventes territoriales visibles en el mapa.');});
  $('helpButton').addEventListener('click',showHelp);$('closeHelp').addEventListener('click',closeHelp);$('startPlaying').addEventListener('click',closeHelp);$('helpModal').addEventListener('click',e=>{if(e.target===$('helpModal'))closeHelp();});
}

async function iniciarJuego(){
  try{
    const bytes=Uint8Array.from(atob(document.getElementById('wasm-data').textContent.trim()),c=>c.charCodeAt(0));
    const {instance}=await WebAssembly.instantiate(bytes,{});motor=instance.exports;
    setupTabs();wireEvents();resetGame();switchTab('operations');switchAlgo('segment');
    document.documentElement.dataset.engine='ready';
  }catch(e){document.documentElement.dataset.engine='error';document.body.innerHTML='<main style="padding:40px;color:white"><h1>No se pudo iniciar el juego</h1><p>Abre el archivo index.html original con Firefox actualizado y asegúrate de que JavaScript y WebAssembly estén habilitados.</p><pre id="errorDetail"></pre></main>';document.getElementById('errorDetail').textContent=String(e);console.error(e);}
}
iniciarJuego();

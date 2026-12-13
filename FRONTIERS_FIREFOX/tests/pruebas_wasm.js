// Pruebas opcionales: node tests/pruebas_wasm.js
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..');
const wasm=fs.readFileSync(path.join(dir,'cpp','algoritmos.wasm'));
const modulo=new WebAssembly.Module(wasm);assert.equal(WebAssembly.Module.imports(modulo).length,0);
const m=new WebAssembly.Instance(modulo).exports;
const input=new Int32Array(m.memory.buffer,m.obtener_entrada(),32);
const out=()=>Array.from(new Float64Array(m.memory.buffer,m.obtener_salida(),m.obtener_cantidad()));
const coords=[[170,285],[305,150],[300,420],[465,285],[600,150],[790,150],[835,300],[720,420]];
const roads=[[0,1,1],[0,2,2],[0,3,12],[1,3,1],[2,3,2],[3,4,5],[4,5,2],[4,6,5],[4,7,2],[5,6,1],[6,7,2]];
let values=[22,14,16,18,16,17,24,15];input.set(values);assert.equal(m.inicializar(8),1);
function reviewRanges(){for(let a=0;a<8;a++)for(let b=a;b<8;b++){m.consultar(a,b);const r=values.slice(a,b+1);assert.deepEqual(out().slice(0,2),[r.reduce((x,y)=>x+y,0),Math.min(...r)]);}}
reviewRanges();for(let i=0;i<8;i++){values[i]=i*7;m.actualizar_base(i,values[i]);reviewRanges();}
m.nodos();assert.equal(out().length,15*6);
function setupOwners(ids){input.fill(0);input.set(ids);for(let i=0;i<8;i++)input[16+i]=ids.includes(i)?1:0;input[16]=1;}
function leg(a,b,mode){setupOwners([0,1,2,3,4,5,6,7]);assert.equal(m.tramo(a,b,mode),1);const v=out(),n=v[4];return {score:v[0],money:v[1],toll:v[2],distance:v[3],path:v.slice(5,5+n)};}
const economy=leg(0,3,0),fast=leg(0,3,1);
assert.deepEqual(economy.path,[0,1,3]);
assert.deepEqual(fast.path,[0,3]);
assert(economy.money<fast.money,'la ruta económica debe cobrar menos que la rápida en el puente caro');
assert.equal(economy.toll,2);assert.equal(fast.toll,12);
function edgeCost(a,b,mode){const road=roads.find(e=>(e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a));if(!road)return Infinity;const d=Math.hypot(coords[a][0]-coords[b][0],coords[a][1]-coords[b][1]);const money=road[2]+Math.ceil(d/100);return mode===0?money:d;}
function shortest(mode){const d=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>i===j?0:edgeCost(i,j,mode)));for(let k=0;k<8;k++)for(let i=0;i<8;i++)for(let j=0;j<8;j++)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);return d;}
for(let mask=1;mask<256;mask++){
 const ids=Array.from({length:8},(_,i)=>i).filter(i=>mask&(1<<i));
 setupOwners(ids);m.convex_hull(ids.length);let h=out(),hull=h.slice(2,2+h[1]);assert.equal(new Set(hull).size,hull.length);assert(hull.every(i=>ids.includes(i)));
 if(ids.length<=2)assert.equal(hull.length,ids.length);else assert(hull.length>=2);
 // Las pruebas TSP usan el mapa completo como aliado, y verifican el recorrido/costo con fuerza bruta.
 setupOwners(ids);for(let i=0;i<8;i++)input[16+i]=1;
 for(let mode=0;mode<=1;mode++){
   input[8]=mode;assert.equal(m.tsp(ids.length),1);const r=out(),route=r.slice(2,2+r[1]);
   assert.equal(route[0],0);assert.equal(route.at(-1),0);assert.equal(new Set(route.slice(0,-1)).size,ids.length);assert.equal(route.length,ids.length+1);
   const d=shortest(mode);let best=Infinity;
   function brute(at,remaining,cost){if(!remaining.length){best=Math.min(best,cost+d[ids[at]][ids[0]]);return;}for(let i=0;i<remaining.length;i++)brute(remaining[i],remaining.filter((_,j)=>j!==i),cost+d[ids[at]][ids[remaining[i]]]);}
   if(ids.length===1)best=0;else brute(0,Array.from({length:ids.length-1},(_,i)=>i+1),0);
   assert(Math.abs(r[0]-best)<1e-6,`TSP modo ${mode} no óptimo para ${ids}`);
 }
}
// Si una base del camino es enemiga, el convoy no puede atravesarla.
setupOwners([0,1,2,3]);assert.equal(m.tramo(0,6,0),0);
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');assert(Buffer.from(html.match(/id="wasm-data" type="application\/octet-stream">([^<]+)/)[1],'base64').equals(wasm));assert(!/<script\s+src=|<link\s+rel="stylesheet"/.test(html));
console.log('OK: Segment Tree, 510 casos TSP (económico/rápido) contra fuerza bruta, rutas con peajes, bloqueo de carreteras enemigas, Convex Hull y HTML autónomo.');
